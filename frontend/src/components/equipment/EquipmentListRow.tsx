import { useNavigate } from 'react-router-dom'
import { usePanelState } from '../../hooks/usePanelState'
import { Person } from '../shared/Person'
import type { ReactNode } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import type { EquipmentListItem } from '../../types/equipment'
import type { CheckoutWarning } from '../../utils/checkoutDeadlines'
import { DateTimeValue } from '../shared/DateTimeValue'
import { getStatusBadgeClass, getStatusLabel } from '../../utils/labels'
import { AssetCell } from '../shared/AssetCell'
import type { EquipmentStatusMeta } from './EquipmentCard'

interface EquipmentListRowProps {
  actions?: ReactNode
  equipment: EquipmentListItem
  isEditing?: boolean
  statusContext: EquipmentStatusMeta | null
  dueAt: string | null
  now: number
  recorded: boolean
  warning: CheckoutWarning | null
}

export function EquipmentListRow({
  actions,
  equipment,
  isEditing = false,
  statusContext,
  dueAt,
  now,
  recorded,
  warning,
}: EquipmentListRowProps) {
  const navigate = useNavigate()
  const state = usePanelState()
  const daysLate = dueAt ? Math.floor((now - Date.parse(dueAt)) / 86400000) : 0
  const { language, t, path } = useLanguage()

  return (
    <article
      onClick={(event) => {
        if (
          !(event.target as Element).closest('a,button,dialog,select,input,textarea') &&
          !window.getSelection()?.toString()
        ) {
          navigate(path('/equipment/' + equipment.id), { state })
        }
      }}
      className={`data-list__row ${
        isEditing
          ? 'data-list__row--editing'
          : warning === 'overdue'
            ? 'data-list__row--overdue'
            : warning === 'dueSoon'
              ? 'data-list__row--due-soon'
              : ''
      }`}
    >
      <AssetCell
        asset={equipment}
        tertiaryText={equipment.description}
        warning={recorded ? warning : null}
      />

      <div className="data-list__cell serial-cell">
        <span className="data-list__mobile-label">{t.inventory.serial}</span>
        <span className="data-list__value">{equipment.serialNumber}</span>
      </div>

      <div className="data-list__cell status-cell">
        <span className="data-list__mobile-label">{t.common.status}</span>
        <div className="data-list__status-stack">
          <span className={getStatusBadgeClass(equipment.status)}>
            {getStatusLabel(equipment.status, language)}
          </span>
        </div>
      </div>

      <div className="data-list__cell data-list__cell--context">
        <span className="data-list__mobile-label">{t.inventory.assignee}</span>
        {statusContext ? (
          <Person
            name={
              equipment.status === 'CheckedOut'
                ? equipment.activeCheckoutUserName || statusContext.value
                : statusContext.value
            }
          >
            <span
              className={equipment.status === 'Maintenance' ? 'maintenance-by' : 'visually-hidden'}
            >
              {equipment.status === 'Maintenance'
                ? t.inventory.maintenanceByShort
                : statusContext.label}{' '}
            </span>
            {statusContext.value}
          </Person>
        ) : (
          <span className="data-list__context-placeholder">—</span>
        )}
      </div>

      {!recorded && (
        <div className={'data-list__cell due-cell ' + (warning || '') + (!dueAt ? ' no-date' : '')}>
          <span className="data-list__mobile-label">{t.details.dueAt}</span>
          <span>{dueAt ? <DateTimeValue value={dueAt} /> : '—'}</span>
          {dueAt && warning === 'overdue' && (
            <small>{t.inventory.daysLate(daysLate)}</small>
          )}
          {warning === 'dueSoon' && (
            <small className="mobile-soon">{t.checkouts.dueSoonBadge}</small>
          )}
        </div>
      )}
      {recorded && (
        <div className="data-list__cell recorded">
          <span className="data-list__mobile-label">{t.inventory.recordedAt}</span>
          <span className="data-list__value">
            <DateTimeValue value={equipment.createdAt} />
          </span>
        </div>
      )}

      {actions && (
        <div className="data-list__cell data-list__cell--actions">
          <div className="data-list__action-row">{actions}</div>
        </div>
      )}
    </article>
  )
}
