import { useEffect, useState } from 'react'

// Renders the page again every minute, so the due date warnings stay correct.
export function useNow() {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(timer)
  }, [])

  return now
}
