import { useLocation } from 'react-router-dom'

export function usePanelState() {
  const { pathname, search, state } = useLocation()
  // Keep the original list behind linked detail panels.
  return { list: state?.list ?? pathname + search }
}
