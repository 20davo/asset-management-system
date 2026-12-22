import { useMemo } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { useNow } from '../../hooks/useNow'
import { usePanelSearch } from '../../hooks/usePanelSearch'
import type { CheckoutItem } from '../../types/checkout'
import { isCheckoutOverdue } from '../../utils/checkoutDeadlines'
import { setMergedSearchParams } from '../../utils/searchParams'
import { AssignedAssetsSection } from './AssignedAssetsSection'
import { CheckoutHistorySection } from './CheckoutHistorySection'

interface UserCheckoutListProps {
  items: CheckoutItem[]
  scope: 'personal' | 'user' | 'admin'
  title?: string
}

export function UserCheckoutList({ items, scope, title }: UserCheckoutListProps) {
  useNow()
  const { t } = useLanguage()
  const [params, setParams] = usePanelSearch()
  const copy = scope === 'personal' ? t.myItems : t.users
  const prefix = scope === 'personal' ? 'current' : 'assigned'
  const warningKey = `${prefix}-warning`
  const active = useMemo(() => items.filter((item) => !item.returnedAt), [items])
  const returned = useMemo(() => items.filter((item) => item.returnedAt), [items])
  const overdue = active.filter((item) => isCheckoutOverdue(item.dueAt, item.returnedAt)).length

  // Admin accounts can only have assignments from an earlier role.
  const showActive = scope !== 'admin' || active.length > 0
  const showReturned = scope !== 'admin' || returned.length > 0
  if (!showActive && !showReturned) return null

  const keys = Array.from(params.keys())
  const historyOnly =
    keys.some((key) => key.startsWith('history-')) &&
    !keys.some((key) => key.startsWith(`${prefix}-`))
  const section = params.get('section') ?? (historyOnly ? 'history' : 'current')
  const history = showReturned && (!showActive || section === 'history')
  const warnings = params.getAll(warningKey)
  const late = !history && warnings.length === 1 && warnings[0] === 'overdue'

  function showCurrent(warning: string | null) {
    setMergedSearchParams(setParams, { section: 'current', [warningKey]: warning })
  }

  return (
    <section
      className="directory personal assignment-list"
      aria-label={title ?? t.nav.allCheckouts}
    >
      {title && <h2 className="assignments-title">{title}</h2>}
      <div className="inventory-tabs">
        {showActive && (
          <button type="button" aria-pressed={!history} onClick={() => showCurrent(null)}>
            {t.myItems.activeLabel}
            <b>{active.length}</b>
          </button>
        )}
        {showReturned && (
          <button
            type="button"
            aria-pressed={history}
            onClick={() => setMergedSearchParams(setParams, { section: 'history' })}
          >
            {t.myItems.historyLabel}
            <b>{returned.length}</b>
          </button>
        )}
        {showActive && (
          <button
            type="button"
            className="overdue-filter"
            aria-pressed={late}
            disabled={!overdue && !late}
            onClick={() => showCurrent(late ? null : 'overdue')}
          >
            {overdue} {t.checkouts.overdue.toLowerCase()}
          </button>
        )}
      </div>
      {history ? (
        <CheckoutHistorySection
          items={returned}
          emptyTitle={copy.historyEmptyTitle}
          emptyText={copy.historyEmptyText}
          searchPlaceholder={copy.historySearchPlaceholder}
          title={copy.historyTitle}
          queryKeyPrefix="history"
        />
      ) : (
        <AssignedAssetsSection
          items={active}
          emptyTitle={copy.currentEmptyTitle}
          emptyText={copy.currentEmptyText}
          searchPlaceholder={copy.currentSearchPlaceholder}
          queryKeyPrefix={prefix}
          enableWarningFilter
        />
      )}
    </section>
  )
}
