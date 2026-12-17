import { usePanelState } from '../../hooks/usePanelState'
import { Link, useNavigate } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import type { CheckoutItem } from '../../types/checkout'
import { getCheckoutWarning } from '../../utils/checkoutDeadlines'
import { DateTimeValue } from '../shared/DateTimeValue'
import { getStatusBadgeClass, getStatusLabel } from '../../utils/labels'
import { AssignmentNote } from '../shared/AssignmentNote'
import { ProtectedAssetImage } from '../media/ProtectedAssetImage'
import { DeadlineFlag } from '../shared/DeadlineFlag'

interface CheckoutCardProps {
  checkout: CheckoutItem
  showReturned?: boolean
  showUser?: boolean
}

export function CheckoutCard({
  checkout,
  showReturned = false,
  showUser = false,
}: CheckoutCardProps) {
  const { language, t, path } = useLanguage()
  const state = usePanelState()
  const navigate = useNavigate()
  const { equipment } = checkout
  const warning = getCheckoutWarning(checkout.dueAt, checkout.returnedAt)
  return (
    <article
      onClick={(event) => {
        if (!(event.target as Element).closest('a,button') && !window.getSelection()?.toString()) {
          navigate(path('/equipment/' + equipment.id), { state })
        }
      }}
      className="section-card details-identity details-identity--with-aside asset-card"
    >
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

        {checkout.note && <AssignmentNote text={checkout.note} />}
      </div>

      <div className="details-identity__props">
        <dl className="details-props__list">
          {showUser && (
            <div>
              <dt>{t.details.activeUserLabel}</dt>
              <dd>
                <Link
                  state={state}
                  to={path(`/users/${checkout.user.id}`)}
                  className="context-link"
                >
                  {checkout.user.name}
                </Link>
              </dd>
            </div>
          )}
          <div>
            <dt>{t.details.category}</dt>
            <dd>{equipment.category}</dd>
          </div>
          <div>
            <dt>{t.details.serial}</dt>
            <dd className="asset-serial">{equipment.serialNumber}</dd>
          </div>
          <div>
            <dt>{t.checkouts.checkedOutAt}</dt>
            <dd>
              <DateTimeValue value={checkout.checkedOutAt} />
            </dd>
          </div>
          <div>
            <dt>{warning ? <DeadlineFlag warning={warning} /> : t.checkouts.dueAt}</dt>
            <dd>
              <DateTimeValue value={checkout.dueAt} />
            </dd>
          </div>
          {showReturned && (
            <div
              className={showUser && !checkout.returnedAt ? 'assignment-not-returned' : undefined}
            >
              <dt>{t.checkouts.returnedAt}</dt>
              <dd>
                {checkout.returnedAt ? (
                  <DateTimeValue value={checkout.returnedAt} />
                ) : (
                  t.checkouts.notClosed
                )}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </article>
  )
}
