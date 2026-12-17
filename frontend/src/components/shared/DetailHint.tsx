import { useState, type ReactNode } from 'react'

interface DetailHintProps {
  className: string
  label: string
  text?: ReactNode
  children: ReactNode
}

export function DetailHint({ className, label, text = label, children }: DetailHintProps) {
  const [hint, setHint] = useState<'preview' | 'open' | null>(null)
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHint('preview')
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setHint(null)
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) setHint('preview')
      }}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true })
        setHint((current) => (current === 'open' ? null : 'open'))
      }}
      onBlur={() => setHint(null)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setHint(null)
      }}
    >
      {children}
      {hint && (
        <span className="detail-hint" aria-hidden="true">
          {text}
        </span>
      )}
    </button>
  )
}
