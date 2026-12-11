const {GoogleGenAI} = require("@google/genai")
const {z} = require("zod")
const PDFDocument = require("pdfkit")

const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
})

const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {
    if (!process.env.GOOGLE_GENAI_API_KEY) {
        const err = new Error("GOOGLE_GENAI_API_KEY is not configured in backend/.env.")
        err.status = 502
        throw err
    }

    const prompt = `Generate an interview report for a candidate with the following details:

    
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}`


    const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: z.toJSONSchema(interviewReportSchema),
        }
    })

    if (!response?.text) {
        throw new Error("Empty response received from AI model.")
    }

    return JSON.parse(response.text)
}

const resumePdfSchema = z.object({
    name: z.string().describe("Candidate full name"),
    title: z.string().describe("Target role headline tailored to the job description"),
    contact: z.array(z.string()).describe("Contact items such as email, phone, location, GitHub, portfolio"),
    summary: z.string().describe("Concise 2-3 sentence professional summary tailored to the job description"),
    skills: z.array(z.object({
        category: z.string().describe("Skill category such as Languages, Frameworks, Databases, Tools"),
        items: z.array(z.string()).describe("Relevant skills in this category")
    })).describe("Grouped technical and relevant skills"),
    experience: z.array(z.object({
        role: z.string(),
        organization: z.string(),
        duration: z.string(),
        highlights: z.array(z.string())
    })).describe("Work or internship experience entries, empty array if none"),
    projects: z.array(z.object({
        name: z.string(),
        tech: z.string(),
        highlights: z.array(z.string())
    })).describe("Relevant projects tailored to highlight alignment with the job"),
    education: z.array(z.object({
        degree: z.string(),
        institution: z.string(),
        year: z.string(),
        score: z.string()
    })).describe("Education entries")
})

function renderResumePdfBuffer(data) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 46, size: "A4" })
        const chunks = []

        doc.on("data", (chunk) => chunks.push(chunk))
        doc.on("end", () => resolve(Buffer.concat(chunks)))
        doc.on("error", reject)

        const addSectionHeading = (label) => {
            doc.moveDown(0.5)
            doc.font("Helvetica-Bold").fontSize(11).fillColor("#111827").text(label.toUpperCase())
            doc.moveTo(doc.page.margins.left, doc.y + 2)
                .lineTo(doc.page.width - doc.page.margins.right, doc.y + 2)
                .strokeColor("#d1d5db")
                .lineWidth(0.8)
                .stroke()
            doc.moveDown(0.4)
        }

        doc.font("Helvetica-Bold").fontSize(20).fillColor("#111827").text(data.name || "Candidate Resume")
        if (data.title) {
            doc.font("Helvetica").fontSize(11).fillColor("#374151").text(data.title)
        }
        if (data.contact?.length) {
            doc.moveDown(0.2)
            doc.font("Helvetica").fontSize(9.5).fillColor("#4b5563").text(data.contact.join("  |  "))
        }

        if (data.summary) {
            addSectionHeading("Professional Summary")
            doc.font("Helvetica").fontSize(10).fillColor("#1f2937").text(data.summary, { lineGap: 2 })
        }

        if (data.skills?.length) {
            addSectionHeading("Technical Skills")
            for (const group of data.skills) {
                doc.font("Helvetica-Bold").fontSize(10).fillColor("#111827").text(`${group.category}: `, { continued: true })
                doc.font("Helvetica").fillColor("#1f2937").text((group.items || []).join(", "), { lineGap: 2 })
            }
        }

        if (data.experience?.length) {
            addSectionHeading("Experience")
            for (const item of data.experience) {
                doc.font("Helvetica-Bold").fontSize(10.5).fillColor("#111827")
                    .text(`${item.role}${item.organization ? ` — ${item.organization}` : ""}${item.duration ? ` (${item.duration})` : ""}`)
                for (const bullet of item.highlights || []) {
                    doc.font("Helvetica").fontSize(9.8).fillColor("#1f2937").text(`• ${bullet}`, { indent: 10, lineGap: 1.5 })
                }
                doc.moveDown(0.3)
            }
        }

        if (data.projects?.length) {
            addSectionHeading("Projects")
            for (const proj of data.projects) {
                doc.font("Helvetica-Bold").fontSize(10.5).fillColor("#111827")
                    .text(`${proj.name}${proj.tech ? ` (${proj.tech})` : ""}`)
                for (const bullet of proj.highlights || []) {
                    doc.font("Helvetica").fontSize(9.8).fillColor("#1f2937").text(`• ${bullet}`, { indent: 10, lineGap: 1.5 })
                }
                doc.moveDown(0.3)
            }
        }

        if (data.education?.length) {
            addSectionHeading("Education")
            for (const edu of data.education) {
                const details = [ edu.institution, edu.year, edu.score ].filter(Boolean).join(" | ")
                doc.font("Helvetica-Bold").fontSize(10).fillColor("#111827").text(edu.degree)
                if (details) {
                    doc.font("Helvetica").fontSize(9.5).fillColor("#374151").text(details)
                }
                doc.moveDown(0.25)
            }
        }

        doc.end()
    })
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
    if (!process.env.GOOGLE_GENAI_API_KEY) {
        const err = new Error("GOOGLE_GENAI_API_KEY is not configured in backend/.env.")
        err.status = 502
        throw err
    }

    const prompt = `Create a tailored, ATS-friendly resume JSON based strictly on the candidate's real background and aligned with the target job description. Do not invent fake companies, degrees, or skills not supported by the candidate's details.

Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}`

    const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: z.toJSONSchema(resumePdfSchema),
        }
    })

    if (!response?.text) {
        throw new Error("Empty response received from AI model.")
    }

    const resumeData = JSON.parse(response.text)
    return renderResumePdfBuffer(resumeData)
}

module.exports = { generateInterviewReport, generateResumePdf };





