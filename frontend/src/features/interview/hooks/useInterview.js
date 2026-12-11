import { generateInterviewReport, getInterviewReportById, getAllInterviewReports, generateResumePdf } from "../services/interview.api";
import { useContext, useEffect, useState } from "react";
import { useParams } from "react-router";
import { InterviewContext } from "../interview.context";

export const useInterview = () => {
    const context = useContext(InterviewContext)
    const { interviewId } = useParams()
    const [error, setError] = useState("")
    const [downloadingResume, setDownloadingResume] = useState(false)

    if(!context){
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const {loading, setLoading, report, setReport, reports, setReports} = context

    const generateReport = async ({ jobDescription, selfDescription, resumeFile}) =>{
        setLoading(true)
        setError("")
        let response = null

        try{
            response = await generateInterviewReport({jobDescription, selfDescription, resumeFile})
            if (response?.interviewReport) {
                setReport(response.interviewReport)
            }
        }catch(err){
            console.log(err)
            const msg = err?.response?.data?.message || err?.message || "Failed to generate interview report."
            setError(msg)
        }finally{
            setLoading(false)
        }

        return response?.interviewReport
    }


    const getReportById = async (interviewId) => {
        setLoading(true)
        let response = null
        try {
            response = await getInterviewReportById(interviewId)
            if (response?.interviewReport) {
                setReport(response.interviewReport)
            }
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }
        return response?.interviewReport
    }

    const getReports = async () => {
        setLoading(true)
        let response = null
        try {
            response = await getAllInterviewReports()
            if (response?.interviewReports) {
                setReports(response.interviewReports)
            }
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }

        return response?.interviewReports ?? []
    }

    const getResumePdf = async (interviewReportId) => {
        setDownloadingResume(true)
        setError("")
        try {
            const response = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([ response ], { type: "application/pdf" }))
            const link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
        }
        catch (err) {
            console.log(err)
            let msg = err?.response?.data?.message || err?.message || "Failed to download resume."
            if (err?.response?.data instanceof Blob) {
                try {
                    const parsed = JSON.parse(await err.response.data.text())
                    if (parsed?.message) msg = parsed.message
                } catch {
                    // ignore non-JSON blob error
                }
            }
            setError(msg)
        } finally {
            setDownloadingResume(false)
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        } else {
            getReports()
        }
    }, [ interviewId ])

    return { loading, downloadingResume, error, setError, report, reports, generateReport, getReportById, getReports, getResumePdf }



}