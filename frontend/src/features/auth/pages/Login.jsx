import React, { useState } from "react"
import "../auth.form.scss"
import { useNavigate, Link } from "react-router"
import { useAuth } from "../hooks/useAuth"
import { validateEmail, validateLoginForm, validateLoginPassword } from "../utils/authValidation"

const Login = () => {
    const { loading, handleLogin } = useAuth()
    const navigate = useNavigate()

    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")
    const [ showPassword, setShowPassword ] = useState(false)
    const [ fieldErrors, setFieldErrors ] = useState({})
    const [ serverError, setServerError ] = useState("")
    const [ submitting, setSubmitting ] = useState(false)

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
            setFieldErrors(prev => ({ ...prev, password: validateLoginPassword(value) }))
        }
    }

    const handleBlur = (field) => {
        if (field === "email") {
            setFieldErrors(prev => ({ ...prev, email: validateEmail(email) }))
        } else if (field === "password") {
            setFieldErrors(prev => ({ ...prev, password: validateLoginPassword(password) }))
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setServerError("")

        const errors = validateLoginForm({ email, password })
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors)
            return
        }

        setFieldErrors({})
        setSubmitting(true)
        try {
            const result = await handleLogin({ email: email.trim(), password })
            if (result.ok) {
                navigate("/", { replace: true })
                return
            }

            if (result.errors && Object.keys(result.errors).length > 0) {
                setFieldErrors(result.errors)
            }
            setServerError(result.message || "Invalid email or password.")
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) {
        return (<main><h1>Loading.......</h1></main>)
    }

    return (
        <main className="auth-page">
            <div className="form-container">
                <h1>Login</h1>
                <form onSubmit={handleSubmit} noValidate>

                    {serverError && (
                        <div className="auth-error-banner" role="alert">
                            {serverError}
                        </div>
                    )}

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
                                autoComplete="current-password"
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
                        {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
                    </div>

                    <button type="submit" className="button primery-button" disabled={submitting}>
                        {submitting ? "Logging in..." : "Login"}
                    </button>
                </form>
                <p>Don't have an account? <Link to={"/register"}>Register</Link></p>
            </div>
        </main>
    )
}

export default Login