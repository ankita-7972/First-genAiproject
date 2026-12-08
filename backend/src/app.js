const express = require ('express')
const cookieParser = require("cookie-parser")
const cors = require("cors")



const app = express()
// midleware to read the data
app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin:"http://localhost:5173",
    credentials: true
}))
// require all the routers here
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")

// using all the routes here 
app.use("/api/auth",authRouter)
app.use("/api/interview",interviewRouter)

app.use((err, req, res, next) => {
    console.error("Unhandled error:", err)
    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Resume file size must be 5MB or less." })
    }
    res.status(err.status || 500).json({
        message: err.message || "Internal server error"
    })
})

module.exports = app