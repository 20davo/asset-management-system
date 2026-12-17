import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { Icon } from './Icon'

interface PanelProps {
  title: string
  children: ReactNode
  dismiss: () => void
  form?: boolean
  allowDismiss?: boolean
}

export function Panel({
  title,
  children,
  dismiss,
  form = false,
  allowDismiss = false,
}: PanelProps) {
  const panel = useRef<HTMLDialogElement>(null)
  const { t } = useLanguage()

  useLayoutEffect(() => {
    const element = panel.current!
    const scrollY = window.scrollY
    element.showModal()
    if (form) element.querySelector('input')?.focus({ preventScroll: true })
    return () => {
      element.close()
      if (scrollY) window.requestAnimationFrame(() => window.scrollTo(0, scrollY))
    }
  }, [form])

  return (
    <dialog
      ref={panel}
      className={form ? 'work-panel form-panel' : 'work-panel detail-panel'}
      aria-label={title}
      closedby={allowDismiss ? 'closerequest' : 'none'}
      onCancel={(event) => {
        event.preventDefault()
        if (allowDismiss) dismiss()
      }}
      onKeyDown={(event) => {
        if (!allowDismiss && event.key === 'Escape' && !('closedBy' in event.currentTarget)) {
          event.preventDefault()
        }
      }}
      onClick={(e) => {
        if (!allowDismiss || e.target !== panel.current) return
        const box = panel.current.getBoundingClientRect()
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          dismiss()
      }}
    >
      {!form && (
        <div className="panel-head">
          <strong>{title}</strong>
          <button
            type="button"
            className="panel-close"
            aria-label={t.common.close}
            onClick={dismiss}
          >
            <Icon kind="close" />
          </button>
        </div>
      )}
      <div className="panel-body">{children}</div>
    </dialog>
  )
}
