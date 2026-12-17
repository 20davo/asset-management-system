import type { EquipmentListItem } from '../../types/equipment'
import { usePanelState } from '../../hooks/usePanelState'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import type { CheckoutWarning } from '../../utils/checkoutDeadlines'
import { ProtectedAssetImage } from '../media/ProtectedAssetImage'
import { DeadlineFlag } from './DeadlineFlag'

interface AssetCellProps {
  asset: Pick<EquipmentListItem, 'id' | 'imageUrl' | 'name' | 'category' | 'serialNumber'>
  tertiaryText?: string | null
  warning: CheckoutWarning | null
}

export function AssetCell({ asset, tertiaryText, warning }: AssetCellProps) {
  const { t, path } = useLanguage()
  const state = usePanelState()

  return (
    <div className="data-list__cell data-list__cell--primary">
      <div className="data-list__asset">
        <div className="data-list__thumb">
          <ProtectedAssetImage
            imageUrl={asset.imageUrl}
            alt={asset.name}
            className="data-list__thumb-image"
            placeholderClassName="data-list__thumb-placeholder"
            placeholderText={t.common.noImage}
          />
        </div>

        <div className="data-list__asset-copy">
          <div className="data-list__title-row">
            <Link state={state} to={path(`/equipment/${asset.id}`)} className="context-link">
              <strong className="data-list__primary-text context-link__primary">
                {asset.name}
              </strong>
            </Link>
            {warning && <DeadlineFlag warning={warning} />}
          </div>
          <span className="data-list__secondary-text">
            {asset.category} <span className="inline-serial">SN {asset.serialNumber}</span>
          </span>
          {tertiaryText && (
            <span title={tertiaryText} className="data-list__tertiary-text">
              {tertiaryText}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
