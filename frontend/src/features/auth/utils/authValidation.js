const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,30}$/

export function validateUsername(username) {
    const clean = typeof username === "string" ? username.trim() : ""
    if (!clean) return "Username is required."
    if (!USERNAME_REGEX.test(clean)) {
        return "Username must be 3-30 characters using only letters, numbers, underscores, or hyphens."
    }
    return ""
}

export function validateEmail(email) {
    const clean = typeof email === "string" ? email.trim() : ""
    if (!clean) return "Email address is required."
    if (!EMAIL_REGEX.test(clean)) return "Please enter a valid email address."
    return ""
}

export function validateLoginPassword(password) {
    const raw = typeof password === "string" ? password : ""
    if (!raw.trim()) return "Password is required."
    return ""
}

export function validateRegisterPassword(password) {
    const raw = typeof password === "string" ? password : ""
    if (!raw) return "Password is required."
    if (raw.length < 8) return "Password must be at least 8 characters long."
    if (raw.length > 128) return "Password must be 128 characters or fewer."
    if (!/[a-z]/.test(raw) || !/[A-Z]/.test(raw) || !/\d/.test(raw)) {
        return "Password must include at least one uppercase letter, one lowercase letter, and one number."
    }
    return ""
}

export function validateLoginForm({ email, password }) {
    const errors = {}
    const emailError = validateEmail(email)
    const passwordError = validateLoginPassword(password)

    if (emailError) errors.email = emailError
    if (passwordError) errors.password = passwordError

    return errors
}

export function validateRegisterForm({ username, email, password }) {
    const errors = {}
    const usernameError = validateUsername(username)
    const emailError = validateEmail(email)
    const passwordError = validateRegisterPassword(password)

    if (usernameError) errors.username = usernameError
    if (emailError) errors.email = emailError
    if (passwordError) errors.password = passwordError

    return errors
}
