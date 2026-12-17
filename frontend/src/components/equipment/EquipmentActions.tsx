import { usePanelState } from '../../hooks/usePanelState'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import type { EquipmentListItem } from '../../types/equipment'
import { Icon } from '../shared/Icon'
import { EquipmentStatusButton } from './EquipmentStatusButton'

interface EquipmentActionsProps {
  deletingEquipmentId: number | null
  equipment: EquipmentListItem
  onDelete: (equipmentId: number) => void
  onEdit: (equipment: EquipmentListItem) => void
  onMarkAvailable: (equipmentId: number) => void
  onMarkMaintenance: (equipmentId: number) => void
  statusChangingEquipmentId: number | null
}

export function EquipmentActions({
  deletingEquipmentId,
  equipment,
  onDelete,
  onEdit,
  onMarkAvailable,
  onMarkMaintenance,
  statusChangingEquipmentId,
}: EquipmentActionsProps) {
  const { t, path } = useLanguage()
  const state = usePanelState()
  const menu = useRef<HTMLDialogElement>(null)

  return (
    <>
      <button
        type="button"
        className="row-menu-trigger"
        aria-label={t.common.actions + ' · ' + equipment.name}
        onClick={(e) => {
          const el = menu.current!
          const rect = e.currentTarget.getBoundingClientRect()
          el.showModal()
          el.style.left = Math.max(8, rect.right - el.offsetWidth) + 'px'
          el.style.top =
            Math.max(8, Math.min(innerHeight - el.offsetHeight - 8, rect.bottom + 3)) + 'px'
        }}
      >
        •••
      </button>
      <dialog
        ref={menu}
        className="row-menu"
        aria-label={equipment.name}
        onClick={(e) => {
          if ((e.target as Element).closest('button,a') || e.target === menu.current)
            menu.current?.close()
        }}
      >
        <strong>{equipment.name}</strong>
        <Link
          state={state}
          to={path(`/equipment/${equipment.id}`)}
          className="button-link button-secondary button-compact-label"
          title={t.inventory.details}
          aria-label={t.inventory.details}
        >
          <Icon kind="details" />
          <span className="button-compact-label__text">{t.inventory.details}</span>
        </Link>
        {equipment.status !== 'Maintenance' && (
          <Link
            state={state}
            className="button-link"
            to={path('/equipment/' + equipment.id + '?action=1')}
          >
            <svg
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d={
                  equipment.status === 'Available'
                    ? 'M3 12h18M14 5l7 7-7 7'
                    : 'M21 12H3M10 5l-7 7 7 7'
                }
              />
            </svg>
            {equipment.status === 'Available' ? t.details.assignTitle : t.details.returnTitle}
          </Link>
        )}

        <button
          type="button"
          className="button-icon"
          onClick={() => onEdit(equipment)}
          title={t.inventory.edit}
          aria-label={t.inventory.edit}
        >
          <Icon kind="edit" />
        </button>

        <EquipmentStatusButton
          isBusy={statusChangingEquipmentId === equipment.id}
          onMarkAvailable={() => onMarkAvailable(equipment.id)}
          onMarkMaintenance={() => onMarkMaintenance(equipment.id)}
          status={equipment.status}
        />

        <button
          type="button"
          className="button-danger button-icon"
          onClick={() => onDelete(equipment.id)}
          disabled={deletingEquipmentId === equipment.id}
          title={t.inventory.delete}
          aria-label={t.inventory.delete}
        >
          {deletingEquipmentId === equipment.id ? '...' : <Icon kind="delete" />}
        </button>
      </dialog>
    </>
  )
}
