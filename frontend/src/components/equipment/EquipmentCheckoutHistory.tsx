import { FeedbackMessage } from '../shared/FeedbackMessage'
import type { ReactNode } from 'react'
import { DetailHint } from '../shared/DetailHint'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { usePanelState } from '../../hooks/usePanelState'
import type { CheckoutHistoryItem } from '../../types/equipment'
import { isCheckoutDueSoon, isCheckoutOverdue } from '../../utils/checkoutDeadlines'
import { DateTimeValue } from '../shared/DateTimeValue'
import { AssignmentNote } from '../shared/AssignmentNote'
import { assignmentIcons } from '../shared/assignmentIcons'

interface EquipmentCheckoutHistoryProps {
  checkouts: CheckoutHistoryItem[]
  emptyText?: string
  errorMessage?: string
  showUser?: boolean
  title?: string
}

type EntryState = 'overdue' | 'due-soon' | 'active' | 'late' | 'returned'
type DateTone = 'danger' | 'warn'

function getEntryState(checkout: CheckoutHistoryItem): EntryState {
  if (checkout.returnedAt) {
    return new Date(checkout.returnedAt) > new Date(checkout.dueAt) ? 'late' : 'returned'
  }

  if (isCheckoutOverdue(checkout.dueAt, null)) {
    return 'overdue'
  }

  return isCheckoutDueSoon(checkout.dueAt, null) ? 'due-soon' : 'active'
}

function getDueTone(state: EntryState): DateTone | undefined {
  if (state === 'overdue' || state === 'late') {
    return 'danger'
  }

  return state === 'due-soon' ? 'warn' : undefined
}

interface TimelineDateProps {
  icon: ReactNode
  label: string
  tone?: DateTone
  dateTime: string
}

function TimelineDate({ icon, label, tone, dateTime }: TimelineDateProps) {
  return (
    <span className={`details-timeline__date${tone ? ` details-timeline__date--${tone}` : ''}`}>
      <DetailHint className="details-timeline__icon" label={label}>
        {icon}
      </DetailHint>
      <DateTimeValue value={dateTime} />
    </span>
  )
}

export function EquipmentCheckoutHistory({
  checkouts,
  emptyText,
  errorMessage,
  showUser = true,
  title,
}: EquipmentCheckoutHistoryProps) {
  const { t, path } = useLanguage()
  const panelState = usePanelState()
  const stateLabels: Record<EntryState, string> = {
    overdue: t.checkouts.overdueBadge,
    'due-soon': t.checkouts.dueSoonBadge,
    active: t.details.active,
    late: t.details.returnedLate,
    returned: t.details.closed,
  }

  return (
    <section className="section-card details-history">
      <h2 className="section-heading__title details-history__title">
        {title ?? t.details.historyTitle}
        {checkouts.length > 0 && <span>{checkouts.length}</span>}
      </h2>

      {errorMessage ? (
        <FeedbackMessage persistent type="error" message={errorMessage} />
      ) : checkouts.length === 0 ? (
        <ol className="details-timeline">
          <li className="details-timeline__item details-timeline__item--empty">
            <div className="details-timeline__head">
              <strong>{t.details.noHistoryTitle}</strong>
            </div>
            <p className="details-timeline__dates">{emptyText ?? t.details.noHistoryText}</p>
          </li>
        </ol>
      ) : (
        <ol
          className={showUser ? 'details-timeline' : 'details-timeline details-timeline--personal'}
        >
          {checkouts.map((checkout) => {
            const state = getEntryState(checkout)
            return (
              <li
                key={checkout.id}
                className={`details-timeline__item details-timeline__item--${state}`}
              >
                <div className="details-timeline__head">
                  {showUser && (
                    <Link
                      to={path(`/users/${checkout.userId}`)}
                      state={panelState}
                      className="context-link"
                    >
                      <strong>{checkout.userName}</strong>
                    </Link>
                  )}
                  <span className={`details-timeline__tag details-timeline__tag--${state}`}>
                    <svg
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <circle cx="8" cy="8" r="6.25" />
                      <path d={checkout.returnedAt ? 'M5 8l2 2 4-4' : 'M8 4v4l2.5 1.5'} />
                    </svg>
                    {stateLabels[state]}
                  </span>
                </div>

                <p className="details-timeline__dates">
                  <TimelineDate
                    icon={assignmentIcons.checkedOutAt}
                    label={t.details.outLabel}
                    dateTime={checkout.checkedOutAt}
                  />
                  <TimelineDate
                    icon={assignmentIcons.dueAt}
                    label={t.details.dueAt}
                    tone={getDueTone(state)}
                    dateTime={checkout.dueAt}
                  />
                  {checkout.returnedAt && (
                    <TimelineDate
                      icon={assignmentIcons.returnedAt}
                      label={t.details.closed}
                      dateTime={checkout.returnedAt}
                    />
                  )}
                </p>

                {checkout.note && <AssignmentNote text={checkout.note} />}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
