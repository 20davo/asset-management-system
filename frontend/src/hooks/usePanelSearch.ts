import { useLocation, useSearchParams, type SetURLSearchParams } from 'react-router-dom'

// Keep the originating list when a filter changes inside a user panel.
export function usePanelSearch() {
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const update: SetURLSearchParams = (next, options) => setParams(next, { state, ...options })
  return [params, update] as const
}
