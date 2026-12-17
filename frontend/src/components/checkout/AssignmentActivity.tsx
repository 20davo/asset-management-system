import { useLanguage } from '../../context/LanguageContext'
import type { CheckoutItem } from '../../types/checkout'
import { getStatusBadgeClass, getStatusLabel } from '../../utils/labels'
import { DateTimeValue } from '../shared/DateTimeValue'

interface AssignmentActivityProps {
  checkout: CheckoutItem
  overdue?: boolean
  showReturn?: boolean
}

export function AssignmentActivity({ checkout, overdue, showReturn }: AssignmentActivityProps) {
  const { t, language } = useLanguage()
  const { equipment, checkedOutAt, dueAt, returnedAt } = checkout

  function dateCell(event: 'checkedOutAt' | 'dueAt' | 'returnedAt', value: string | null) {
    const danger = event === 'dueAt' && overdue
    return (
      <div className={`data-list__cell${value ? '' : ' assignment-not-returned'}`}>
        <span className="data-list__mobile-label">{t.checkouts[event]}</span>
        <span className={`data-list__value${danger ? ' data-list__value--danger' : ''}`}>
          {value ? <DateTimeValue event={event} value={value} /> : t.checkouts.notClosed}
        </span>
      </div>
    )
  }

  return (
    <div className="assignment-activity">
      <div className="data-list__cell assignment-status">
        <span className="data-list__mobile-label">{t.common.status}</span>
        <div className="data-list__status-stack">
          <span className={getStatusBadgeClass(equipment.status)}>
            {getStatusLabel(equipment.status, language)}
          </span>
        </div>
      </div>
      <div className="assignment-dates">
        {dateCell('checkedOutAt', checkedOutAt)}
        {dateCell('dueAt', dueAt)}
        {showReturn && dateCell('returnedAt', returnedAt)}
      </div>
    </div>
  )
}
