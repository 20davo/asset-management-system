import { useCallback, useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { Icon } from './Icon'

interface FeedbackMessageProps {
  message: string
  type: 'error' | 'success' | 'info'
  title?: string
  onDismiss?: () => void
  persistent?: boolean
}

const FLOATING_MESSAGE_TIMEOUT_MS = 5000

function DismissButton({ dismiss }: { dismiss: () => void }) {
  const { t } = useLanguage()
  return (
    <button className="feedback-close" type="button" onClick={dismiss} aria-label={t.common.close}>
      <Icon kind="close" />
    </button>
  )
}

export function FeedbackMessage(props: FeedbackMessageProps) {
  return <Notice key={props.type + props.message} {...props} />
}

function Notice({ message, type, title, persistent, onDismiss }: FeedbackMessageProps) {
  const [dismissed, setDismissed] = useState(false)
  const messageRef = useRef<HTMLParagraphElement>(null)
  const timeoutRef = useRef<number | null>(null)
  const [showFloatingMessage, setShowFloatingMessage] = useState(false)

  function dismiss() {
    setDismissed(true)
    onDismiss?.()
  }

  const isOriginalMessageVisible = useCallback((reveal = false) => {
    const element = messageRef.current

    if (!element) {
      return true
    }

    const rect = element.getBoundingClientRect()

    const panel = element.closest('dialog')
    const header = panel
      ? panel.querySelector('.panel-head')
      : document.querySelector('.navbar-wrap')
    const top = header?.getBoundingClientRect().bottom ?? panel?.getBoundingClientRect().top ?? 0
    const bottom = panel?.getBoundingClientRect().bottom ?? window.innerHeight

    if (reveal && rect.top >= 0 && rect.top < top && rect.bottom > top) {
      const offset = rect.top - top - 12
      if (panel) panel.scrollTop += offset
      else window.scrollBy(0, offset)
      return true
    }

    return rect.top >= top && rect.bottom <= bottom
  }, [])

  useEffect(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }

    if (!message || dismissed) {
      return
    }

    const updateFloatingMessage = () => {
      if (isOriginalMessageVisible(true)) {
        setShowFloatingMessage(false)
        return
      }

      setShowFloatingMessage(true)
      timeoutRef.current = window.setTimeout(() => {
        setShowFloatingMessage(false)
        timeoutRef.current = null
      }, FLOATING_MESSAGE_TIMEOUT_MS)
    }

    const animationFrameId = window.requestAnimationFrame(updateFloatingMessage)

    const handleViewportChange = (event: Event) => {
      if (isOriginalMessageVisible(event.type === 'resize')) {
        setShowFloatingMessage(false)
      }
    }

    window.addEventListener('scroll', handleViewportChange, { passive: true, capture: true })
    window.addEventListener('resize', handleViewportChange)

    return () => {
      window.cancelAnimationFrame(animationFrameId)
      window.removeEventListener('scroll', handleViewportChange, true)
      window.removeEventListener('resize', handleViewportChange)

      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
    }
  }, [isOriginalMessageVisible, message, dismissed])

  if (dismissed || !message) return null

  const content = (
    <>
      <svg
        className="feedback-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path
          d={
            type === 'success'
              ? 'M8 12l3 3 5-6'
              : type === 'info'
                ? 'M12 11v5M12 7.5v.1'
                : 'M12 7v6M12 16.5v.1'
          }
        />
      </svg>
      {title && <strong>{title}</strong>}
      {message}
      {!persistent && <DismissButton dismiss={dismiss} />}
    </>
  )

  return (
    <>
      <p
        ref={messageRef}
        className={`feedback form-${type}`}
        style={showFloatingMessage ? { visibility: 'hidden' } : undefined}
        aria-live={type === 'error' ? 'assertive' : 'polite'}
      >
        {content}
      </p>
      {showFloatingMessage && (
        <div className="floating-feedback" role="status" aria-live="polite">
          <p className={`feedback form-${type}`}>{content}</p>
        </div>
      )}
    </>
  )
}
