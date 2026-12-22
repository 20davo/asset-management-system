import { useEffect, useState } from 'react'

const mobileQuery = '(max-width: 780px)'

export function useMobile() {
  const [mobile, setMobile] = useState(() => window.matchMedia(mobileQuery).matches)
  useEffect(() => {
    const query = window.matchMedia(mobileQuery)
    const update = () => setMobile(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return mobile
}
