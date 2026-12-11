const zlib = require("zlib")
const mongoose = require("mongoose")
const pdfParse = require("pdf-parse")
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service");
const interviewReportModel = require("../models/interviewReport.model")

function createHttpError(status, message) {
    const err = new Error(message)
    err.status = status
    return err
}

function extractDocxText(buffer) {
    // Find End of Central Directory (EOCD) signature 0x06054b50 from the end of the buffer
    let eocdOffset = -1
    for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
        if (buffer.readUInt32LE(i) === 0x06054b50) {
            eocdOffset = i
            break
        }
    }

    if (eocdOffset === -1) {
        throw createHttpError(400, "Invalid DOCX file: ZIP archive structure not found.")
    }

    const centralDirSize = buffer.readUInt32LE(eocdOffset + 12)
    const centralDirOffset = buffer.readUInt32LE(eocdOffset + 16)
    const centralDirEnd = Math.min(buffer.length, centralDirOffset + centralDirSize)

    let offset = centralDirOffset
    while (offset + 46 <= centralDirEnd) {
        if (buffer.readUInt32LE(offset) !== 0x02014b50) break

        const compression = buffer.readUInt16LE(offset + 10)
        const compressedSize = buffer.readUInt32LE(offset + 20)
        const fileNameLength = buffer.readUInt16LE(offset + 28)
        const extraLength = buffer.readUInt16LE(offset + 30)
        const commentLength = buffer.readUInt16LE(offset + 32)
        const localHeaderOffset = buffer.readUInt32LE(offset + 42)
        const fileName = buffer.toString("utf8", offset + 46, offset + 46 + fileNameLength)

        if (fileName === "word/document.xml") {
            if (localHeaderOffset + 30 > buffer.length || buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
                throw createHttpError(400, "Corrupted DOCX local file header.")
            }

            const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26)
            const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28)
            const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen
            const payload = buffer.subarray(dataStart, dataStart + compressedSize)

            const xmlBuffer = compression === 0
                ? payload
                : compression === 8
                    ? zlib.inflateRawSync(payload)
                    : null

            if (!xmlBuffer) {
                throw createHttpError(400, "Unsupported DOCX compression format.")
            }

            return xmlBuffer
                .toString("utf8")
                .replace(/<\/w:p>/g, "\n")
                .replace(/<w:tab\/>/g, "\t")
                .replace(/<[^>]+>/g, " ")
                .replace(/&amp;/g, "&")
                .replace(/&lt;/g, "<")
                .replace(/&gt;/g, ">")
                .replace(/&quot;/g, "\"")
                .replace(/&apos;/g, "'")
                .replace(/[ \t]+/g, " ")
                .replace(/\n\s+/g, "\n")
                .trim()
        }

        offset += 46 + fileNameLength + extraLength + commentLength
    }

    throw createHttpError(400, "Could not read text from the uploaded DOCX file.")
}

async function extractResumeText(file) {
    if (!file) return ""

    const lowerName = (file.originalname || "").toLowerCase()
    const isPdf = file.mimetype === "application/pdf" || lowerName.endsWith(".pdf")
    const isDocx = file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || lowerName.endsWith(".docx")

    if (isPdf) {
        try {
            const parsed = await (new pdfParse.PDFParse(Uint8Array.from(file.buffer))).getText()
            return parsed?.text || ""
        } catch (err) {
            throw createHttpError(400, "Unable to parse the uploaded PDF file. Please ensure it is a valid, unencrypted PDF.")
        }
    }

    if (isDocx) {
        try {
            return extractDocxText(file.buffer)
        } catch (err) {
            if (err.status) throw err
            throw createHttpError(400, "Unable to parse the uploaded DOCX file. Please ensure it is a valid DOCX document.")
        }
    }

    throw createHttpError(400, "Only PDF and DOCX resume files are supported.")
}

function formatControllerError(error, fallbackMessage) {
    if (error?.status && error.status >= 400 && error.status < 500 && !error?.message?.includes("PERMISSION_DENIED")) {
        return { status: error.status, message: error.message }
    }

    const rawMessage = error?.message || ""
    try {
        const parsed = JSON.parse(rawMessage)
        const apiMessage = parsed?.error?.message
        if (apiMessage) {
            const isKeyError = apiMessage.toLowerCase().includes("api key")
            return {
                status: 502,
                message: isKeyError
                    ? `AI service configuration error: ${apiMessage} Check GOOGLE_GENAI_API_KEY in backend/.env.`
                    : `AI service error: ${apiMessage}`
            }
        }
    } catch {
        // Not a JSON error message
    }

    if (error?.status === 403 || error?.status === 401 || rawMessage.toLowerCase().includes("api key")) {
        return {
            status: 502,
            message: "AI service authentication failed. Please check GOOGLE_GENAI_API_KEY in backend/.env."
        }
    }

    return {
        status: error?.status && error.status >= 400 && error.status < 600 ? error.status : 500,
        message: fallbackMessage
    }
}

/**
 * @description Controller to generate the interview report based on user self description , resume and job description.
 */
async function generateInterviewReportController(req, res) {
    try {
        const { selfDescription = "", jobDescription = "" } = req.body

        if (!jobDescription.trim()) {
            return res.status(400).json({
                message: "Job description is required."
            })
        }

        if (!req.file && !selfDescription.trim()) {
            return res.status(400).json({
                message: "Either a resume PDF/DOCX or a self-description is required."
            })
        }

        const resumeText = await extractResumeText(req.file)

        if (!resumeText.trim() && !selfDescription.trim()) {
            return res.status(400).json({
                message: "No readable text was found in the uploaded resume. Please upload a text-based PDF/DOCX or enter a self-description."
            })
        }

        const result = await generateInterviewReport({
            resume: resumeText,
            selfDescription,
            jobDescription
        })

        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeText,
            selfDescription,
            jobDescription,
            ...result
        })

        return res.status(201).json({
            message: "Interview report generated successfully.",
            interviewReport
        })
    } catch (error) {
        console.error("generateInterviewReportController error:", error)
        const formatted = formatControllerError(error, "Failed to generate interview report.")
        return res.status(formatted.status).json({
            message: formatted.message,
            error: error.message
        })
    }
}

/**
 * @description controller to get the report by interviewId
 */
async function getInterviewReportByIdController(req, res) {
    try {
        const { interviewId } = req.params

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            })
        }

        const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found."
            })
        }

        return res.status(200).json({
            message: "Interview report fatched successfully.",
            interviewReport
        })
    } catch (error) {
        console.error("getInterviewReportByIdController error:", error)
        return res.status(500).json({
            message: "Failed to fetch interview report.",
            error: error.message
        })
    }
}

/**
 * @description controller to get the all report by logged in user 
 */
async function getAllInterviewReport(req, res) {
    try {
        const interviewReports = await interviewReportModel
            .find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan")

        return res.status(200).json({
            message: "Interview report fatched successfully.",
            interviewReports
        })
    } catch (error) {
        console.error("getAllInterviewReport error:", error)
        return res.status(500).json({
            message: "Failed to fetch interview reports.",
            error: error.message
        })
    }
}

/**
 * @description controller to generate tailored resume pdf from an interview report
 */
async function generateResumePdfController(req, res) {
    try {
        const { interviewReportId } = req.params

        if (!mongoose.Types.ObjectId.isValid(interviewReportId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            })
        }

        const interviewReport = await interviewReportModel.findOne({
            _id: interviewReportId,
            user: req.user.id
        })

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found."
            })
        }

        const pdfBuffer = await generateResumePdf({
            resume: interviewReport.resume || "",
            selfDescription: interviewReport.selfDescription || "",
            jobDescription: interviewReport.jobDescription || ""
        })

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="resume_${interviewReportId}.pdf"`
        })

        return res.send(pdfBuffer)
    } catch (error) {
        console.error("generateResumePdfController error:", error)
        const formatted = formatControllerError(error, "Failed to generate resume PDF.")
        return res.status(formatted.status).json({
            message: formatted.message,
            error: error.message
        })
    }
}

module.exports = { generateInterviewReportController, getInterviewReportByIdController, getAllInterviewReport, generateResumePdfController };





// const pdfParseImport = require("pdf-parse");
// const pdfParse = pdfParseImport.default || pdfParseImport;
// const generateInterviewReport = require("../services/ai.service");
// const interviewReportModel = require("../models/interviewReport.model");

// async function generateInterviewReportController(req, res) {
//   try {
//     // ✅ 1. Check file
  

//     // ✅ 2. Parse PDF correctly
//     const data = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText()
//     const resumeText = data.text;

//     const { selfDescription, jobDescription } = req.body;

//     // ✅ 3. Call AI
//     const result = await generateInterviewReport({
//       resume: resumeText,
//       selfDescription,
//       jobDescription
//     });

//     console.log("FULL RESULT:", JSON.stringify(result, null, 2)); // DEBUG

//     // ✅ 4. Validate AI output
//     if (!result || !result.technicalQuestions?.length) {
//       return res.status(400).json({
//         message: "AI failed to generate interview data",
//         result
//       });
//     }

//     // ✅ 5. Save to DB (safe order)
//     const interviewReport = await interviewReportModel.create({
//       ...result,
//       user: req.user.id,
//       resume: resumeText,
//       selfDescription,
//       jobDescription
//     });

//     // ✅ 6. Send response
//     res.status(201).json({
//       message: "Interview report generated successfully.",
//       interviewReport
//     });

//   } catch (error) {
//     console.error("ERROR:", error);
//     res.status(500).json({
//       message: "Something went wrong",
//       error: error.message
//     });
//   }

//   return JSON.parse(text);
// }

// module.exports = { generateInterviewReportController };