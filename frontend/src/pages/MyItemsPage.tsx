import { FeedbackMessage } from '../components/shared/FeedbackMessage'
import { useEffect, useState } from 'react'
import { getMyCheckouts } from '../api/checkoutApi'
import { UserCheckoutList } from '../components/checkout/UserCheckoutList'
import { useLanguage } from '../context/LanguageContext'
import type { CheckoutItem } from '../types/checkout'
import { getApiErrorMessage } from '../utils/apiErrors'

function MyItemsPage() {
  const { language, t } = useLanguage()
  const [checkouts, setCheckouts] = useState<CheckoutItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    async function loadCheckouts() {
      try {
        setErrorMessage('')
        const data = await getMyCheckouts()
        setCheckouts(data)
      } catch (error: unknown) {
        setErrorMessage(getApiErrorMessage(error, t.checkouts.loadError, language))
      } finally {
        setIsLoading(false)
      }
    }

    void loadCheckouts()
  }, [language, t.checkouts.loadError])

  if (isLoading) {
    return <div className="loading-state">{t.checkouts.loading}</div>
  }

  if (errorMessage) {
    return <FeedbackMessage persistent type="error" message={errorMessage} />
  }

  return (
    <div className="page-shell">
      <section className="page-hero">
        <div className="page-hero__content">
          <h1 className="page-title">{t.myItems.heroTitle}</h1>
        </div>
      </section>

      <UserCheckoutList items={checkouts} scope="personal" />
    </div>
  )
}

export default MyItemsPage
