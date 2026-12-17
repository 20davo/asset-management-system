import { usePanelState } from '../../hooks/usePanelState'
import type { ReactNode } from 'react'
import { Person } from '../shared/Person'
import { Link, useNavigate } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import type { EquipmentListItem } from '../../types/equipment'
import type { CheckoutWarning } from '../../utils/checkoutDeadlines'
import { DateTimeValue } from '../shared/DateTimeValue'
import { getStatusBadgeClass, getStatusLabel } from '../../utils/labels'
import { ProtectedAssetImage } from '../media/ProtectedAssetImage'
import { DeadlineFlag } from '../shared/DeadlineFlag'

export interface EquipmentStatusMeta {
  label: string
  value: string
}

interface EquipmentCardProps {
  actions?: ReactNode
  canSeeDueState: boolean
  equipment: EquipmentListItem
  statusContext: EquipmentStatusMeta | null
  warning: CheckoutWarning | null
}

export function EquipmentCard({
  actions,
  canSeeDueState,
  equipment,
  statusContext,
  warning,
}: EquipmentCardProps) {
  const { language, t, path } = useLanguage()
  const state = usePanelState()
  const navigate = useNavigate()
  const personLabel =
    equipment.status === 'Maintenance' && statusContext
      ? t.inventory.maintenanceByShort
      : t.details.activeUserLabel
  return (
    <article
      onClick={(event) => {
        if (
          !(event.target as Element).closest('a,button,dialog') &&
          !window.getSelection()?.toString()
        ) {
          navigate(path('/equipment/' + equipment.id), { state })
        }
      }}
      className="section-card details-identity details-identity--with-aside asset-card inventory-card"
    >
      {actions && <div className="card-tools">{actions}</div>}
      <div className="details-identity__media">
        <ProtectedAssetImage
          imageUrl={equipment.imageUrl}
          alt={equipment.name}
          className="details-identity__image"
          placeholderClassName="asset-image-placeholder"
          placeholderText={t.common.noImage}
        />
      </div>

      <div className="details-identity__body">
        <div className="details-identity__top">
          <div className="details-identity__heading">
            <div className="details-identity__title-row">
              <Link state={state} to={path(`/equipment/${equipment.id}`)} className="context-link">
                <h3 className="asset-card__title context-link__primary">{equipment.name}</h3>
              </Link>
            </div>
          </div>

          <div className="details-identity__side">
            <span className={getStatusBadgeClass(equipment.status)}>
              {getStatusLabel(equipment.status, language)}
            </span>
          </div>
        </div>

        {equipment.description && (
          <p
            className="details-identity__description asset-card__description"
            title={equipment.description}
          >
            {equipment.description}
          </p>
        )}
      </div>

      <div className="details-identity__props">
        <dl className="details-props__list">
          <div>
            <dt>{personLabel}</dt>
            <dd>{statusContext ? <Person name={statusContext.value} /> : t.details.unassigned}</dd>
          </div>
          <div>
            <dt>{t.details.category}</dt>
            <dd>{equipment.category}</dd>
          </div>
          <div>
            <dt>{t.details.serial}</dt>
            <dd className="asset-serial">{equipment.serialNumber}</dd>
          </div>
          {canSeeDueState && equipment.activeCheckoutDueAt && (
            <div>
              <dt>{warning ? <DeadlineFlag warning={warning} /> : t.details.dueAt}</dt>
              <dd>
                <DateTimeValue value={equipment.activeCheckoutDueAt} />
              </dd>
            </div>
          )}
          <div>
            <dt>{t.inventory.recordedAt}</dt>
            <dd>
              <DateTimeValue value={equipment.createdAt} />
            </dd>
          </div>
        </dl>
      </div>
    </article>
  )
}
