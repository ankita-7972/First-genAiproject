import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../features/auth/hooks/useAuth'
import { InterviewContext } from '../features/interview/interview.context'
import './logout-button.scss'

/**
 * Reusable Logout button with confirmation dialog.
 * Clears server session, local auth/interview state, and redirects to /login.
 */
const LogoutButton = ({ className = '', showUser = true }) => {
    const { user, handleLogout } = useAuth()
    const interviewContext = useContext(InterviewContext)
    const navigate = useNavigate()
    const [ confirmOpen, setConfirmOpen ] = useState(false)
    const [ isLoggingOut, setIsLoggingOut ] = useState(false)

    useEffect(() => {
        if (!confirmOpen) return

        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !isLoggingOut) {
                setConfirmOpen(false)
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [ confirmOpen, isLoggingOut ])

    const handleConfirmLogout = async () => {
        setIsLoggingOut(true)
        try {
            await handleLogout()
            if (interviewContext) {
                interviewContext.setReport(null)
                interviewContext.setReports([])
            }
            setConfirmOpen(false)
            navigate('/login', { replace: true })
        } finally {
            setIsLoggingOut(false)
        }
    }

    return (
        <>
            <div className={`logout-control ${className}`.trim()}>
                {showUser && user?.username && (
                    <span className='logout-control__user' title={user.email || user.username}>
                        <span className='logout-control__avatar' aria-hidden='true'>
                            {user.username.charAt(0).toUpperCase()}
                        </span>
                        <span className='logout-control__username'>{user.username}</span>
                    </span>
                )}

                <button
                    type='button'
                    className='logout-button'
                    onClick={() => setConfirmOpen(true)}
                    aria-label='Logout'
                >
                    <svg
                        className='logout-button__icon'
                        xmlns='http://www.w3.org/2000/svg'
                        width='16'
                        height='16'
                        viewBox='0 0 24 24'
                        fill='none'
                        stroke='currentColor'
                        strokeWidth='2'
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        aria-hidden='true'
                    >
                        <path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' />
                        <polyline points='16 17 21 12 16 7' />
                        <line x1='21' y1='12' x2='9' y2='12' />
                    </svg>
                    <span>Logout</span>
                </button>
            </div>

            {confirmOpen && (
                <div
                    className='logout-modal-backdrop'
                    role='presentation'
                    onClick={() => {
                        if (!isLoggingOut) setConfirmOpen(false)
                    }}
                >
                    <div
                        className='logout-modal'
                        role='dialog'
                        aria-modal='true'
                        aria-labelledby='logout-dialog-title'
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 id='logout-dialog-title' className='logout-modal__title'>
                            Are you sure you want to logout?
                        </h2>
                        <div className='logout-modal__actions'>
                            <button
                                type='button'
                                className='logout-modal__btn logout-modal__btn--cancel'
                                disabled={isLoggingOut}
                                onClick={() => setConfirmOpen(false)}
                            >
                                Cancel
                            </button>
                            <button
                                type='button'
                                className='logout-modal__btn logout-modal__btn--confirm'
                                disabled={isLoggingOut}
                                onClick={handleConfirmLogout}
                            >
                                {isLoggingOut ? 'Logging out...' : 'Logout'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

export default LogoutButton
