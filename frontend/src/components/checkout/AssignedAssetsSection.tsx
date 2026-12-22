import { usePanelSearch } from '../../hooks/usePanelSearch'

import { useLanguage } from '../../context/LanguageContext'
import type { CheckoutItem } from '../../types/checkout'
import { getCheckoutWarning } from '../../utils/checkoutDeadlines'
import { sortCheckouts } from '../../utils/checkoutList'
import { filterCheckouts } from '../../utils/listFilters'
import { getEnumSearchParam, getListSort } from '../../utils/searchParams'
import { CheckoutCard } from './CheckoutCard'
import { AssetCell } from '../shared/AssetCell'
import { AssignmentActivity } from './AssignmentActivity'
import { FilterPanel } from '../shared/FilterPanel'
import { SortableHeading } from '../shared/SortableHeading'

interface AssignedAssetsSectionProps {
  items: CheckoutItem[]
  emptyTitle: string
  emptyText: string
  searchPlaceholder: string
  title?: string
  queryKeyPrefix: string
  enableWarningFilter?: boolean
}

type AssignedAssetSortField = 'asset' | 'serial' | 'status' | 'checkedOutAt' | 'dueAt'

export function AssignedAssetsSection({
  items,
  emptyTitle,
  emptyText,
  searchPlaceholder,
  title,
  queryKeyPrefix,
  enableWarningFilter = false,
}: AssignedAssetsSectionProps) {
  const { language, t } = useLanguage()
  const [searchParams, setSearchParams] = usePanelSearch()
  const assetView = getEnumSearchParam(
    searchParams,
    `${queryKeyPrefix}-view`,
    ['cards', 'list'] as const,
    'list',
  )
  const prefix = queryKeyPrefix + '-'
  const sort = getListSort<AssignedAssetSortField>(
    searchParams,
    setSearchParams,
    {
      asset: t.inventory.sortName,
      serial: t.inventory.serial,
      status: t.common.status,
      checkedOutAt: t.checkouts.checkedOutAt,
      dueAt: t.checkouts.dueAt,
    },
    'dueAt',
    'asc',
    prefix,
  )
  const { field: sortField, direction: sortDirection } = sort
  const { groups, results } = filterCheckouts(
    items,
    searchParams,
    language,
    t,
    enableWarningFilter ? 'active' : 'all',
    prefix,
  )
  const filteredItems = sortCheckouts(results, sortField, sortDirection, language)

  function renderSortableHeading(field: AssignedAssetSortField, label: string) {
    return (
      <SortableHeading
        direction={sortDirection}
        isActive={sortField === field}
        label={label}
        onSort={() => sort.toggle(field)}
      />
    )
  }

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <h3>{emptyTitle}</h3>
        <p>{emptyText}</p>
      </div>
    )
  }

  return (
    <section className="inventory-stack">
      {title && (
        <div className="section-heading section-heading--toolbar">
          <div>
            <h2 className="section-heading__title">{title}</h2>
          </div>
        </div>
      )}

      <FilterPanel
        groups={groups}
        filteredCount={filteredItems.length}
        sort={sort}
        searchId={`${queryKeyPrefix}-assets-search`}
        searchPlaceholder={searchPlaceholder}
        prefix={prefix}
        view={assetView}
      />

      {filteredItems.length === 0 ? (
        <div className="empty-state">
          <h3>{t.checkouts.noResultsTitle}</h3>
          <p>{t.checkouts.noResultsText}</p>
        </div>
      ) : assetView === 'list' ? (
        <div className="data-list data-list--assigned-assets">
          <div className="data-list__header">
            <span className="data-list__heading">
              {renderSortableHeading('asset', t.common.asset)}
            </span>
            <span className="data-list__heading">
              {renderSortableHeading('serial', t.inventory.serial)}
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
          </div>

          <div className="data-list__body">
            {filteredItems.map((checkout) => {
              const warning = getCheckoutWarning(checkout.dueAt, checkout.returnedAt)

              return (
                <article
                  key={checkout.id}
                  className={`data-list__row ${
                    warning === 'overdue' ? 'data-list__row--overdue' : ''
                  }`}
                >
                  <AssetCell
                    asset={checkout.equipment}
                    tertiaryText={checkout.note}
                    warning={warning}
                  />

                  <div className="data-list__cell assignment-serial">
                    <span className="data-list__mobile-label">{t.inventory.serial}</span>
                    <span className="data-list__value">{checkout.equipment.serialNumber}</span>
                  </div>

                  <AssignmentActivity checkout={checkout} overdue={warning === 'overdue'} />
                </article>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="equipment-list">
          {filteredItems.map((checkout) => (
            <CheckoutCard key={checkout.id} checkout={checkout} />
          ))}
        </div>
      )}
    </section>
  )
}
