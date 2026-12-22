import { usePanelSearch } from '../../hooks/usePanelSearch'

import { useLanguage } from '../../context/LanguageContext'
import type { CheckoutItem } from '../../types/checkout'
import { sortCheckouts } from '../../utils/checkoutList'
import { filterCheckouts } from '../../utils/listFilters'
import { getEnumSearchParam, getListSort } from '../../utils/searchParams'
import { CheckoutCard } from './CheckoutCard'
import { AssetCell } from '../shared/AssetCell'
import { AssignmentActivity } from './AssignmentActivity'
import { FilterPanel } from '../shared/FilterPanel'
import { SortableHeading } from '../shared/SortableHeading'

type CheckoutHistorySortField = 'asset' | 'status' | 'checkedOutAt' | 'dueAt' | 'returnedAt'

interface CheckoutHistorySectionProps {
  items: CheckoutItem[]
  emptyTitle: string
  emptyText: string
  searchPlaceholder: string
  title: string
  queryKeyPrefix: string
}

export function CheckoutHistorySection({
  items,
  emptyTitle,
  emptyText,
  searchPlaceholder,
  title,
  queryKeyPrefix,
}: CheckoutHistorySectionProps) {
  const { language, t } = useLanguage()
  const [searchParams, setSearchParams] = usePanelSearch()
  const checkoutView = getEnumSearchParam(
    searchParams,
    `${queryKeyPrefix}-view`,
    ['cards', 'list'] as const,
    'list',
  )
  const prefix = queryKeyPrefix + '-'
  const sort = getListSort<CheckoutHistorySortField>(
    searchParams,
    setSearchParams,
    {
      asset: t.inventory.sortName,
      status: t.common.status,
      checkedOutAt: t.checkouts.checkedOutAt,
      dueAt: t.checkouts.dueAt,
      returnedAt: t.checkouts.returnedAt,
    },
    'checkedOutAt',
    'desc',
    prefix,
  )
  const { field: sortField, direction: sortDirection } = sort
  const { groups, results } = filterCheckouts(items, searchParams, language, t, 'history', prefix)
  const filteredCheckouts = sortCheckouts(results, sortField, sortDirection, language)

  function renderSortableHeading(field: CheckoutHistorySortField, label: string) {
    return (
      <SortableHeading
        direction={sortDirection}
        isActive={sortField === field}
        label={label}
        onSort={() => sort.toggle(field)}
      />
    )
  }

  return (
    <>
      {items.length === 0 ? (
        <div className="empty-state">
          <h3>{emptyTitle}</h3>
          <p>{emptyText}</p>
        </div>
      ) : (
        <section className="inventory-stack" aria-label={title}>
          <FilterPanel
            groups={groups}
            filteredCount={filteredCheckouts.length}
            sort={sort}
            searchId={`${queryKeyPrefix}-search`}
            searchPlaceholder={searchPlaceholder}
            prefix={prefix}
            view={checkoutView}
          />

          {filteredCheckouts.length === 0 ? (
            <div className="empty-state">
              <h3>{t.checkouts.noResultsTitle}</h3>
              <p>{t.checkouts.noResultsText}</p>
            </div>
          ) : checkoutView === 'list' ? (
            <div className="data-list data-list--checkout-history">
              <div className="data-list__header">
                <span className="data-list__heading">
                  {renderSortableHeading('asset', t.common.asset)}
                </span>
                <span className="data-list__heading">
                  {renderSortableHeading('status', t.common.status)}
                </span>
                <span className="data-list__heading">
                  {renderSortableHeading('checkedOutAt', t.checkouts.checkedOutAt)}
                </span>
                <span className="data-list__heading">
                  {renderSortableHeading('dueAt', t.checkouts.dueAt)}
                </span>
                <span className="data-list__heading">
                  {renderSortableHeading('returnedAt', t.checkouts.returnedAt)}
                </span>
              </div>

              <div className="data-list__body">
                {filteredCheckouts.map((checkout) => (
                  <article key={checkout.id} className="data-list__row">
                    <AssetCell
                      asset={checkout.equipment}
                      tertiaryText={checkout.note}
                      warning={null}
                    />

                    <AssignmentActivity checkout={checkout} showReturn />
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="equipment-list">
              {filteredCheckouts.map((checkout) => (
                <CheckoutCard key={checkout.id} checkout={checkout} showReturned />
              ))}
            </div>
          )}
        </section>
      )}
    </>
  )
}
