import { useEffect, useState } from 'react'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/authApi'
import { AuthIllustration } from '../components/shared/AuthIllustration'
import { FeedbackMessage } from '../components/shared/FeedbackMessage'
import { DEMO_MODE } from '../config/featureFlags'
import { useLanguage } from '../context/LanguageContext'
import { getApiErrorMessage } from '../utils/apiErrors'
import { getApiMessage } from '../utils/apiMessages'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function RegisterPage() {
  const navigate = useNavigate()
  const { language, t, path } = useLanguage()

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  })

  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const isRegistered = Boolean(successMessage)
  useUnsavedChanges(
    !isRegistered && Boolean(formData.name || formData.email || formData.password),
  )

  useEffect(() => {
    if (!isRegistered) return
    const timeout = window.setTimeout(() => navigate(path('/login')), 1000)
    return () => window.clearTimeout(timeout)
  }, [isRegistered, navigate, path])

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    const normalizedEmail = formData.email.trim().toLowerCase()

    if (!isValidEmail(normalizedEmail)) {
      setErrorMessage(t.auth.invalidEmail)
      return
    }

    setIsSubmitting(true)

    try {
      const response = await register({
        ...formData,
        email: normalizedEmail,
      })
      setSuccessMessage(getApiMessage(response.code, language) ?? response.message)
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, t.auth.registerError, language))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-aside">
        <div className="auth-aside__heading auth-aside__heading--register">
          <h1 className="page-title">{t.auth.registerHeroTitle}</h1>
          <p className="page-subtitle">{t.auth.registerHeroText}</p>
        </div>
        <AuthIllustration register />
      </section>

      <section className="auth-page">
        <div className="section-heading section-heading--tight">
          <h2 className="section-heading__title">{t.auth.registerTitle}</h2>
          <p className="section-heading__text">{t.auth.registerText}</p>
        </div>

        {DEMO_MODE && (
          <FeedbackMessage type="info" title={t.auth.demoTitle} message={t.auth.demoRegisterNote} />
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="name">{t.auth.name}</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              value={formData.name}
              onChange={handleChange}
              placeholder={t.auth.fullNamePlaceholder}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="email">{t.auth.email}</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder={t.auth.emailPlaceholder}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">{t.auth.password}</label>
            <div className="password-input">
              <input
                id="password"
                name="password"
                type={isPasswordVisible ? 'text' : 'password'}
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={6}
                placeholder={t.auth.minPasswordPlaceholder}
              />
              <button
                type="button"
                className="password-input__toggle"
                onClick={() => setIsPasswordVisible((prev) => !prev)}
                aria-label={isPasswordVisible ? t.auth.hidePassword : t.auth.showPassword}
                title={isPasswordVisible ? t.auth.hidePassword : t.auth.showPassword}
              >
                {isPasswordVisible ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M8 10V7.8a4 4 0 1 1 8 0V10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M7.5 10h9a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 16.5 19h-9A1.5 1.5 0 0 1 6 17.5v-6A1.5 1.5 0 0 1 7.5 10Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M13.2 13.8 18.8 8.2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="m16.7 7.5 2.1-.2-.2 2.1"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M8 10V7.8a4 4 0 1 1 8 0V10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M7.5 10h9a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 16.5 19h-9A1.5 1.5 0 0 1 6 17.5v-6A1.5 1.5 0 0 1 7.5 10Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                    <circle cx="12" cy="14.5" r="1.2" fill="currentColor" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {errorMessage && (
            <FeedbackMessage
              type="error"
              message={errorMessage}
              onDismiss={() => setErrorMessage('')}
            />
          )}
          {successMessage && <FeedbackMessage type="success" message={successMessage} />}

          <button
            type="submit"
            className="form-submit form-submit--full"
            disabled={isSubmitting || isRegistered}
          >
            {isSubmitting ? t.auth.registerSubmitting : t.auth.registerSubmit}
          </button>
        </form>

        <p className="auth-page__footer">
          {t.auth.hasAccount} <Link to={path('/login')}>{t.auth.loginHere}</Link>
        </p>
      </section>
    </div>
  )
}

export default RegisterPage
