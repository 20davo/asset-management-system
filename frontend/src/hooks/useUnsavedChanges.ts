import { createContext, useContext, useLayoutEffect } from 'react'

export const DraftContext = createContext<{
  count: number
  discards: number
  change: (delta: number) => void
  ask: (discard: () => void) => void
} | null>(null)

export function useUnsavedChanges(changed: boolean) {
  const guard = useContext(DraftContext)
  const change = guard?.change

  useLayoutEffect(() => {
    if (!changed || !change) return
    change(1)
    return () => change(-1)
  }, [changed, change])

  return (discard: () => void) => {
    if (changed && guard) guard.ask(discard)
    else discard()
  }
}
