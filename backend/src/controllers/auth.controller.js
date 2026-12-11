const userModel = require("../models/user.model")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,30}$/

function validateRegisterInput({ username, email, password }) {
    const errors = {}
    const cleanUsername = typeof username === "string" ? username.trim() : ""
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : ""
    const rawPassword = typeof password === "string" ? password : ""

    if (!cleanUsername) {
        errors.username = "Username is required."
    } else if (!USERNAME_REGEX.test(cleanUsername)) {
        errors.username = "Username must be 3-30 characters using only letters, numbers, underscores, or hyphens."
    }

    if (!cleanEmail) {
        errors.email = "Email address is required."
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
        errors.email = "Please enter a valid email address."
    }

    if (!rawPassword) {
        errors.password = "Password is required."
    } else if (rawPassword.length < 8) {
        errors.password = "Password must be at least 8 characters long."
    } else if (rawPassword.length > 128) {
        errors.password = "Password must be 128 characters or fewer."
    } else if (!/[a-z]/.test(rawPassword) || !/[A-Z]/.test(rawPassword) || !/\d/.test(rawPassword)) {
        errors.password = "Password must include at least one uppercase letter, one lowercase letter, and one number."
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
        cleanUsername,
        cleanEmail,
        rawPassword
    }
}

function validateLoginInput({ email, password }) {
    const errors = {}
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : ""
    const rawPassword = typeof password === "string" ? password : ""

    if (!cleanEmail) {
        errors.email = "Email address is required."
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
        errors.email = "Please enter a valid email address."
    }

    if (!rawPassword.trim()) {
        errors.password = "Password is required."
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
        cleanEmail,
        rawPassword
    }
}

/**
 * @name registerUserController
 * @description register a new user, expects username, email and password in the request body
 * @access Public
 */
async function registerUserController(req, res) {
    try {
        const { isValid, errors, cleanUsername, cleanEmail, rawPassword } = validateRegisterInput(req.body || {})

        if (!isValid) {
            const firstMessage = Object.values(errors)[0]
            return res.status(400).json({
                message: firstMessage,
                errors
            })
        }

        const existingUser = await userModel.findOne({
            $or: [ { username: cleanUsername }, { email: cleanEmail } ]
        })

        if (existingUser) {
            const duplicateEmail = existingUser.email === cleanEmail
            return res.status(400).json({
                message: duplicateEmail
                    ? "An account already exists with this email address."
                    : "This username is already taken.",
                errors: duplicateEmail
                    ? { email: "An account already exists with this email address." }
                    : { username: "This username is already taken." }
            })
        }

        const hash = await bcrypt.hash(rawPassword, 10)

        const user = await userModel.create({
            username: cleanUsername,
            email: cleanEmail,
            password: hash
        })

        const token = jwt.sign(
            { id: user._id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        )

        res.cookie("token", token)

        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        })
    } catch (error) {
        console.error("registerUserController error:", error)
        return res.status(500).json({
            message: "Registration failed. Please try again."
        })
    }
}


/**
 * @name loginUserController
 * @description login a user, expects email and password in the request body
 * @access Public
 */
async function loginUserController(req, res) {
    try {
        const { isValid, errors, cleanEmail, rawPassword } = validateLoginInput(req.body || {})

        if (!isValid) {
            const firstMessage = Object.values(errors)[0]
            return res.status(400).json({
                message: firstMessage,
                errors
            })
        }

        const user = await userModel.findOne({ email: cleanEmail })

        if (!user) {
            return res.status(400).json({
                message: "Invalid email or password"
            })
        }

        const isPasswordValid = await bcrypt.compare(rawPassword, user.password)

        if (!isPasswordValid) {
            return res.status(400).json({
                message: "Invalid email or password"
            })
        }

        const token = jwt.sign(
            { id: user._id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        )

        res.cookie("token", token)
        return res.status(200).json({
            message: "User loggedIn successfully.",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        })
    } catch (error) {
        console.error("loginUserController error:", error)
        return res.status(500).json({
            message: "Login failed. Please try again."
        })
    }
}


/**
 * @name logoutUserController
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
async function logoutUserController(req, res) {
    try {
        const token = req.cookies.token

        if (token) {
            await tokenBlacklistModel.create({ token })
        }

        res.clearCookie("token")

        return res.status(200).json({
            message: "User logged out successfully"
        })
    } catch (error) {
        res.clearCookie("token")
        return res.status(500).json({
            message: "Failed to logout"
        })
    }
}

/**
 * @name getMeController
 * @description get the current logged in user details.
 * @access private
 */
async function getMeController(req, res) {
    if (!req.user) {
        return res.status(200).json({
            message: "No active session",
            user: null
        })
    }

    const user = await userModel.findById(req.user.id)

    if (!user) {
        return res.status(200).json({
            message: "User not found",
            user: null
        })
    }

    res.status(200).json({
        message: "User details fetched successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })
}



module.exports = {
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController
}