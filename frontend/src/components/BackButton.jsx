import React from 'react'
import { useNavigate } from 'react-router'
import './back-button.scss'

/**
 * Reusable top-left back navigation button.
 * Navigates back in React Router history when available, or falls back to a safe route.
 */
const BackButton = ({ fallbackTo = '/', label = 'Back', className = '' }) => {
    const navigate = useNavigate()

    const handleBack = () => {
        const routerIdx = window.history.state?.idx
        const hasPreviousRoute = typeof routerIdx === 'number'
            ? routerIdx > 0
            : window.history.length > 1

        if (hasPreviousRoute) {
            navigate(-1)
            return
        }

        navigate(fallbackTo, { replace: true })
    }

    return (
        <button
            type='button'
            onClick={handleBack}
            className={`back-button ${className}`.trim()}
            aria-label={label}
        >
            <svg
                className='back-button__icon'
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
                <line x1='19' y1='12' x2='5' y2='12' />
                <polyline points='12 19 5 12 12 5' />
            </svg>
            <span className='back-button__label'>{label}</span>
        </button>
    )
}

export default BackButton
