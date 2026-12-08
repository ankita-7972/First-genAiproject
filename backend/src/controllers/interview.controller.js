const pdfParse = require("pdf-parse")
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service");
const interviewReportModel = require("../models/interviewReport.model")

/**
 * @description Controller to generate the interview report based on user self description , resume and job description.
 */
async function generateInterviewReportController(req,res){
    try {
        const { selfDescription = "", jobDescription = "" } = req.body

        if (!jobDescription.trim()) {
            return res.status(400).json({
                message: "Job description is required."
            })
        }

        if (!req.file && !selfDescription.trim()) {
            return res.status(400).json({
                message: "Either a resume PDF or a self-description is required."
            })
        }

        const resumeContent = req.file
            ? await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText()
            : { text: "" }

        const result = await generateInterviewReport({
            resume: resumeContent.text,
            selfDescription,
            jobDescription
        })

        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeContent.text,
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
        return res.status(500).json({
            message: "Failed to generate interview report.",
            error: error.message
        })
    }
}

/**
 * @description controller to get the report by interviewId
 */
async function getInterviewReportByIdController(req, res){
  const {interviewId} = req.params

  const interviewReport = await interviewReportModel.findOne({_id :interviewId , user: req.user.id})

  if(!interviewReport){
    return res.status(404).json({
      message : "Interview report not found."
    })

  }

  res.status(200).json({
    message: "Interview report fatched successfully.",
    interviewReport
  })

}

/**
 * @description controller to get the all report by logged in user 
 */

async function getAllInterviewReport (req, res){
     const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan")

     res.status(200).json({
      message: "Interview report fatched successfully.",
      interviewReports
     })

  

}

/**
 * @description controller to generate tailored resume pdf from an interview report
 */
async function generateResumePdfController(req, res) {
  try {
    const { interviewReportId } = req.params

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
    return res.status(500).json({
      message: "Failed to generate resume PDF.",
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