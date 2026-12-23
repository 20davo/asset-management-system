import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useBlocker, useLocation } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { DraftContext } from '../../hooks/useUnsavedChanges'
import { withoutLanguage } from '../../utils/languagePath'

function DiscardDialog({ stay, discard }: { stay: () => void; discard: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const keepButton = useRef<HTMLButtonElement>(null)
  const { t } = useLanguage()
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    keepButton.current?.focus()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="discard-dialog"
      aria-labelledby="discard-title"
      aria-describedby="discard-text"
      onCancel={(event) => {
        event.preventDefault()
        stay()
      }}
    >
      <h2 id="discard-title">{t.common.discardTitle}</h2>
      <p id="discard-text">{t.common.discardText}</p>
      <div>
        <button type="button" className="button-danger" onClick={discard}>
          {t.common.discard}
        </button>
        <button ref={keepButton} type="button" className="button-secondary" onClick={stay}>
          {t.common.keepEditing}
        </button>
      </div>
    </dialog>
  )
}

export function DraftGuard({ children }: { children: ReactNode }) {
  const location = useLocation()
  const drafts = useRef(0)
  const [count, setCount] = useState(0)
  const [discards, setDiscards] = useState(0)
  const [pending, setPending] = useState<() => void>()
  const dirty = count > 0
  const change = useCallback((delta: number) => {
    drafts.current += delta
    setCount(drafts.current)
  }, [])
  // Filtering the assignments in a user panel or switching the language keeps the editor mounted.
  // The ref is current even when a form unmounts in the same render as a redirect.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      drafts.current > 0 &&
      withoutLanguage(currentLocation.pathname) !== withoutLanguage(nextLocation.pathname),
  )

  useEffect(() => {
    if (!dirty) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function resolve(discard: boolean) {
    setPending(undefined)
    if (blocker.state === 'blocked') {
      if (discard) {
        // A page that stays open behind the new panel must be rebuilt to drop its draft.
        if (blocker.location.state?.list === location.pathname + location.search) {
          setDiscards((value) => value + 1)
        }
        blocker.proceed()
      } else blocker.reset()
    } else if (discard) pending?.()
  }

  return (
    <DraftContext.Provider
      value={{ count, discards, change, ask: (action) => setPending(() => action) }}
    >
      {children}
      {(pending || blocker.state === 'blocked') && (
        <DiscardDialog stay={() => resolve(false)} discard={() => resolve(true)} />
      )}
    </DraftContext.Provider>
  )
}
