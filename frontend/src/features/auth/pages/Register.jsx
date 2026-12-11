import React, { useState } from "react"
import "../auth.form.scss"
import { useNavigate, Link } from "react-router"
import { useAuth } from "../hooks/useAuth"
import {
    validateEmail,
    validateRegisterForm,
    validateRegisterPassword,
    validateUsername
} from "../utils/authValidation"

const Register = () => {
    const navigate = useNavigate()
    const [ username, setUsername ] = useState("")
    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")
    const [ showPassword, setShowPassword ] = useState(false)
    const [ fieldErrors, setFieldErrors ] = useState({})
    const [ serverError, setServerError ] = useState("")
    const [ submitting, setSubmitting ] = useState(false)

    const { loading, handleRegister } = useAuth()

    const handleUsernameChange = (e) => {
        const value = e.target.value
        setUsername(value)
        setServerError("")
        if (fieldErrors.username) {
            setFieldErrors(prev => ({ ...prev, username: validateUsername(value) }))
        }
    }

    const handleEmailChange = (e) => {
        const value = e.target.value
        setEmail(value)
        setServerError("")
        if (fieldErrors.email) {
            setFieldErrors(prev => ({ ...prev, email: validateEmail(value) }))
        }
    }

    const handlePasswordChange = (e) => {
        const value = e.target.value
        setPassword(value)
        setServerError("")
        if (fieldErrors.password) {
            setFieldErrors(prev => ({ ...prev, password: validateRegisterPassword(value) }))
        }
    }

    const handleBlur = (field) => {
        if (field === "username") {
            setFieldErrors(prev => ({ ...prev, username: validateUsername(username) }))
        } else if (field === "email") {
            setFieldErrors(prev => ({ ...prev, email: validateEmail(email) }))
        } else if (field === "password") {
            setFieldErrors(prev => ({ ...prev, password: validateRegisterPassword(password) }))
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setServerError("")

        const errors = validateRegisterForm({ username, email, password })
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors)
            return
        }

        setFieldErrors({})
        setSubmitting(true)
        try {
            const result = await handleRegister({
                username: username.trim(),
                email: email.trim(),
                password
            })

            if (result.ok) {
                navigate("/", { replace: true })
                return
            }

            if (result.errors && Object.keys(result.errors).length > 0) {
                setFieldErrors(result.errors)
            }
            setServerError(result.message || "Registration failed. Please try again.")
        } finally {
            setSubmitting(false)
        }
    }

    const passwordChecks = [
        { label: "8+ characters", met: password.length >= 8 },
        { label: "Uppercase", met: /[A-Z]/.test(password) },
        { label: "Lowercase", met: /[a-z]/.test(password) },
        { label: "Number", met: /\d/.test(password) }
    ]

    if (loading) {
        return <main><h1>Loading.....</h1></main>
    }

    return (
        <main className="auth-page">
            <div className="form-container">
                <h1>Register</h1>
                <form onSubmit={handleSubmit} noValidate>

                    {serverError && (
                        <div className="auth-error-banner" role="alert">
                            {serverError}
                        </div>
                    )}

                    <div className="input-group">
                        <label htmlFor="username">Username</label>
                        <input
                            value={username}
                            onChange={handleUsernameChange}
                            onBlur={() => handleBlur("username")}
                            className={fieldErrors.username ? "input-error" : ""}
                            type="text"
                            id="username"
                            name="username"
                            autoComplete="username"
                            placeholder="Enter username"
                            aria-invalid={Boolean(fieldErrors.username)}
                        />
                        {fieldErrors.username && <span className="field-error">{fieldErrors.username}</span>}
                    </div>

                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input
                            value={email}
                            onChange={handleEmailChange}
                            onBlur={() => handleBlur("email")}
                            className={fieldErrors.email ? "input-error" : ""}
                            type="email"
                            id="email"
                            name="email"
                            autoComplete="email"
                            placeholder="Enter email address"
                            aria-invalid={Boolean(fieldErrors.email)}
                        />
                        {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
                    </div>

                    <div className="input-group">
                        <label htmlFor="password">Password</label>
                        <div className="password-input-wrapper">
                            <input
                                value={password}
                                onChange={handlePasswordChange}
                                onBlur={() => handleBlur("password")}
                                className={fieldErrors.password ? "input-error" : ""}
                                type={showPassword ? "text" : "password"}
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                placeholder="Enter password"
                                aria-invalid={Boolean(fieldErrors.password)}
                            />
                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(prev => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                        <ul className="password-rules" aria-label="Password requirements">
                            {passwordChecks.map(rule => (
                                <li key={rule.label} className={rule.met ? "rule--met" : ""}>
                                    {rule.label}
                                </li>
                            ))}
                        </ul>
                        {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
                    </div>

                    <button type="submit" className="button primery-button" disabled={submitting}>
                        {submitting ? "Creating account..." : "Register"}
                    </button>
                </form>
                <p>Already have an account? <Link to={"/login"}>Login</Link></p>
            </div>
        </main>
    )
}

export default Register