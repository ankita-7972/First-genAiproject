const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")

async function resolveUserFromRequest(req) {
    const token = req.cookies.token

    if (!token) {
        return { errorStatus: 401, errorMessage: "Token not provided." }
    }

    const isTokenBlacklisted = await tokenBlacklistModel.findOne({ token })

    if (isTokenBlacklisted) {
        return { errorStatus: 401, errorMessage: "token is invalid" }
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        return { user: decoded }
    } catch (err) {
        return { errorStatus: 401, errorMessage: "Invalid token." }
    }
}

async function authUser(req, res, next) {
    const { user, errorStatus, errorMessage } = await resolveUserFromRequest(req)

    if (!user) {
        return res.status(errorStatus).json({
            message: errorMessage
        })
    }

    req.user = user
    next()
}

async function optionalAuthUser(req, res, next) {
    const { user } = await resolveUserFromRequest(req)
    req.user = user || null
    next()
}

module.exports = { authUser, optionalAuthUser }