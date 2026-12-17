import { useLanguage } from '../../context/LanguageContext'
import type { CheckoutWarning } from '../../utils/checkoutDeadlines'

export function DeadlineFlag({ warning }: { warning: CheckoutWarning }) {
  const { t } = useLanguage()

  const overdue = warning === 'overdue'

  return (
    <span
      className={
        overdue ? 'deadline-flag deadline-flag--danger' : 'deadline-flag deadline-flag--warning'
      }
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <circle cx="8" cy="8" r="6.25" />
        <path d="M8 4v4l2.5 1.5" />
      </svg>
      {overdue ? t.checkouts.overdueBadge : t.checkouts.dueSoonBadge}
    </span>
  )
}
