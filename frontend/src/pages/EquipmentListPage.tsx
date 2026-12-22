import { Panel } from '../components/shared/Panel'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  createEquipment,
  deleteEquipment,
  getEquipments,
  markEquipmentAvailable,
  markEquipmentMaintenance,
  updateEquipment,
} from '../api/equipmentApi'
import { getMyCheckouts } from '../api/checkoutApi'
import { useAuth } from '../context/AuthContext'
import type { EquipmentListItem } from '../types/equipment'
import { getCheckoutWarning, WARNING_FILTERS } from '../utils/checkoutDeadlines'
import { DateTimeValue } from '../components/shared/DateTimeValue'
import { getStatusLabel } from '../utils/labels'
import { getApiErrorMessage } from '../utils/apiErrors'
import { getApiMessage } from '../utils/apiMessages'
import {
  getEnumSearchParam,
  getTextSearchParam,
  setMergedSearchParams,
  toggleSortSearchParams,
} from '../utils/searchParams'
import { useLanguage } from '../context/LanguageContext'
import { EquipmentForm } from '../components/equipment/EquipmentForm'
import { EquipmentCard } from '../components/equipment/EquipmentCard'
import { EquipmentListRow } from '../components/equipment/EquipmentListRow'
import { EquipmentActions } from '../components/equipment/EquipmentActions'
import { FeedbackMessage } from '../components/shared/FeedbackMessage'
import { FilterPanel } from '../components/shared/FilterPanel'
import { SortableHeading } from '../components/shared/SortableHeading'
import { ViewSwitch } from '../components/shared/ViewSwitch'
import { WarningFilterSelect } from '../components/shared/WarningFilterSelect'
import {
  emptyEquipmentForm,
  getUniqueCategories,
  useEquipmentForm,
} from '../hooks/useEquipmentForm'

const CATEGORY_DATALIST_ID = 'equipment-category-suggestions'
const MOBILE_QUERY = '(max-width: 780px)'

type EquipmentSortField = 'asset' | 'assignee' | 'serial' | 'status' | 'recorded' | 'due'

function EquipmentListPage() {
  const { user } = useAuth()
  const { language, t } = useLanguage()
  const isAdmin = user?.role === 'Admin'
  const [searchParams, setSearchParams] = useSearchParams()
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches)
  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY)
    const update = () => setMobile(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(timer)
  }, [])

  const [equipments, setEquipments] = useState<EquipmentListItem[]>([])
  const [myAssets, setMyAssets] = useState<Set<number>>(new Set())
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const categories = useMemo(
    () =>
      getUniqueCategories(
        equipments.map((equipment) => equipment.category),
        language,
      ),
    [equipments, language],
  )
  const createForm = useEquipmentForm({
    categories,
    onClearMessages: clearMessages,
    onError: setErrorMessage,
  })
  const [editingEquipmentId, setEditingEquipmentId] = useState<number | null>(null)
  const editForm = useEquipmentForm({
    categories,
    onClearMessages: clearMessages,
    onError: setErrorMessage,
  })

  const [isLoaded, setIsLoaded] = useState(false)
  const latestLoad = useRef(0)
  const [isCreating, setIsCreating] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [deletingEquipmentId, setDeletingEquipmentId] = useState<number | null>(null)
  const [statusChangingEquipmentId, setStatusChangingEquipmentId] = useState<number | null>(null)
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false)
  const addButtonRef = useRef<HTMLButtonElement | null>(null)
  const createPanelRef = useRef<HTMLElement | null>(null)
  const restoreAddFocus = useRef(false)
  const inventoryView = getEnumSearchParam(searchParams, 'view', ['cards', 'list'] as const, 'list')
  const searchQuery = getTextSearchParam(searchParams, 'search')
  const statusFilter = getEnumSearchParam(
    searchParams,
    'status',
    ['all', 'Available', 'CheckedOut', 'Maintenance'] as const,
    'all',
  )
  const categoryFilter = searchParams.get('category') ?? 'all'
  const warningFilter =
    !isAdmin || statusFilter !== 'CheckedOut'
      ? 'all'
      : getEnumSearchParam(searchParams, 'warning', WARNING_FILTERS, 'all')
  const sortField = getEnumSearchParam(
    searchParams,
    'sort',
    ['asset', 'assignee', 'serial', 'status', 'recorded', 'due'] as const,
    'asset',
  )
  const sortDirection = getEnumSearchParam(searchParams, 'dir', ['asc', 'desc'] as const, 'asc')

  const loadEquipments = useCallback(async () => {
    const load = ++latestLoad.current

    try {
      setErrorMessage('')
      const [data, assignments] = await Promise.all([
        getEquipments(),
        isAdmin ? [] : getMyCheckouts().catch(() => []),
      ])
      if (load !== latestLoad.current) return

      // Names can be shared. Only mark an asset as mine if my active assignments confirm it.
      setMyAssets(
        new Set(assignments.filter((item) => !item.returnedAt).map((item) => item.equipment.id)),
      )
      setEquipments(data)
      setIsLoaded(true)
      setIsLoading(false)
    } catch (error: unknown) {
      if (load !== latestLoad.current) return

      setErrorMessage(getApiErrorMessage(error, t.inventory.loadError, language))
      setIsLoading(false)
    }
  }, [isAdmin, language, t.inventory.loadError])

  useEffect(() => {
    void loadEquipments()
  }, [loadEquipments])

  // The add button hides while the form is open, so focus moves into the form and back.
  useEffect(() => {
    if (isCreatePanelOpen) {
      createPanelRef.current?.querySelector('input')?.focus({ preventScroll: true })
    } else if (restoreAddFocus.current) {
      restoreAddFocus.current = false
      addButtonRef.current?.focus()
    }
  }, [isCreatePanelOpen])

  function clearMessages() {
    setErrorMessage('')
    setSuccessMessage('')
  }

  function closeCreate() {
    createForm.setForm(emptyEquipmentForm)
    setIsCreatePanelOpen(false)
  }

  function cancelCreate() {
    setErrorMessage('')
    restoreAddFocus.current = true
    closeCreate()
  }

  function openCreate() {
    clearMessages()
    cancelEdit()
    setIsCreatePanelOpen(true)
  }

  function startEdit(equipment: EquipmentListItem) {
    clearMessages()
    closeCreate()
    setEditingEquipmentId(equipment.id)
    editForm.setForm({
      name: equipment.name,
      category: equipment.category,
      description: equipment.description ?? '',
      image: null,
      imagePreviewUrl: equipment.imageUrl ?? '',
      removeImage: false,
      serialNumber: equipment.serialNumber,
    })
  }

  function cancelEdit() {
    setErrorMessage('')
    setEditingEquipmentId(null)
    editForm.setForm(emptyEquipmentForm)
  }

  async function handleCreateSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearMessages()
    setIsCreating(true)

    try {
      const payload = createForm.getPayload()
      const response = await createEquipment({
        name: payload.name,
        category: payload.category,
        description: payload.description,
        image: payload.image,
        serialNumber: payload.serialNumber,
      })

      setSuccessMessage(getApiMessage(response.code, language) ?? t.inventory.createSuccess)
      restoreAddFocus.current = true
      closeCreate()
      await loadEquipments()
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, t.inventory.createError, language))
    } finally {
      setIsCreating(false)
    }
  }

  async function handleEditSubmit(event: React.FormEvent<HTMLFormElement>, equipmentId: number) {
    event.preventDefault()
    clearMessages()
    setIsUpdating(true)

    try {
      const response = await updateEquipment(equipmentId, editForm.getPayload())

      setSuccessMessage(getApiMessage(response.code, language) ?? t.inventory.updateSuccess)
      setEditingEquipmentId(null)
      editForm.setForm(emptyEquipmentForm)
      await loadEquipments()
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, t.inventory.updateError, language))
    } finally {
      setIsUpdating(false)
    }
  }

  async function handleDelete(equipmentId: number) {
    const confirmed = window.confirm(t.inventory.deleteConfirm)

    if (!confirmed) {
      return
    }

    clearMessages()
    setDeletingEquipmentId(equipmentId)

    try {
      const response = await deleteEquipment(equipmentId)
      setSuccessMessage(getApiMessage(response.code, language) ?? t.inventory.deleteSuccess)

      if (editingEquipmentId === equipmentId) {
        cancelEdit()
      }

      await loadEquipments()
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, t.inventory.deleteError, language))
    } finally {
      setDeletingEquipmentId(null)
    }
  }

  async function handleMarkMaintenance(equipmentId: number) {
    clearMessages()
    setStatusChangingEquipmentId(equipmentId)

    try {
      const response = await markEquipmentMaintenance(equipmentId)
      setSuccessMessage(getApiMessage(response.code, language) ?? t.inventory.maintenanceSuccess)
      await loadEquipments()
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, t.inventory.maintenanceError, language))
    } finally {
      setStatusChangingEquipmentId(null)
    }
  }

  async function handleMarkAvailable(equipmentId: number) {
    clearMessages()
    setStatusChangingEquipmentId(equipmentId)

    try {
      const response = await markEquipmentAvailable(equipmentId)
      setSuccessMessage(getApiMessage(response.code, language) ?? t.inventory.availableSuccess)
      await loadEquipments()
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, t.inventory.availableError, language))
    } finally {
      setStatusChangingEquipmentId(null)
    }
  }

  const availableCount = equipments.filter((equipment) => equipment.status === 'Available').length
  const checkedOutCount = equipments.filter((equipment) => equipment.status === 'CheckedOut').length
  const maintenanceCount = equipments.filter(
    (equipment) => equipment.status === 'Maintenance',
  ).length
  const overdueCount = equipments.filter((item) => getVisibleWarning(item) === 'overdue').length
  const editing = equipments.find((item) => item.id === editingEquipmentId)
  const recorded = searchParams.get('date') === 'recorded' || sortField === 'recorded'
  const newestEquipment = equipments.reduce<EquipmentListItem | undefined>(
    (newest, equipment) =>
      !newest || new Date(equipment.createdAt) > new Date(newest.createdAt) ? equipment : newest,
    undefined,
  )
  const filteredEquipments = (() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()

    const result = equipments.filter((equipment) => {
      const warning = getVisibleWarning(equipment) ?? 'none'
      const matchesSearch =
        normalizedQuery.length === 0
          ? true
          : [
              equipment.name,
              equipment.category,
              equipment.serialNumber,
              equipment.description ?? '',
              equipment.activeCheckoutUserName ?? '',
              equipment.maintenanceByUserName ?? '',
            ]
              .join(' ')
              .toLowerCase()
              .includes(normalizedQuery)

      const matchesStatus = statusFilter === 'all' ? true : equipment.status === statusFilter
      const matchesCategory =
        categoryFilter === 'all' ? true : equipment.category === categoryFilter
      const matchesWarning = warningFilter === 'all' || warning === warningFilter

      return matchesSearch && matchesStatus && matchesCategory && matchesWarning
    })

    result.sort((left, right) => {
      const multiplier = sortDirection === 'asc' ? 1 : -1

      switch (sortField) {
        case 'assignee': {
          const leftValue = getSortAssigneeValue(left)
          const rightValue = getSortAssigneeValue(right)

          // Rows without a person stay at the end in both directions.
          if (!leftValue || !rightValue) {
            return Number(!leftValue) - Number(!rightValue)
          }

          return (
            leftValue.localeCompare(rightValue, language) * multiplier ||
            compareVisibleDueDates(left, right) ||
            left.name.localeCompare(right.name, language)
          )
        }
        case 'serial':
          return (
            left.serialNumber.localeCompare(right.serialNumber, language, { numeric: true }) *
            multiplier
          )
        case 'status':
          return (
            getStatusLabel(left.status, language).localeCompare(
              getStatusLabel(right.status, language),
              language,
            ) * multiplier
          )
        case 'due':
          return (
            compareVisibleDueDates(left, right) *
            (canSeeCheckoutDetails(left) &&
            left.activeCheckoutDueAt &&
            canSeeCheckoutDetails(right) &&
            right.activeCheckoutDueAt
              ? multiplier
              : 1)
          )
        case 'recorded':
          return (
            (new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()) * multiplier
          )
        case 'asset':
        default:
          return left.name.localeCompare(right.name, language) * multiplier
      }
    })

    return result
  })()

  function resetFilters() {
    setMergedSearchParams(setSearchParams, {
      search: null,
      status: null,
      category: null,
      warning: null,
      sort: null,
      dir: null,
      view: null,
      date: null,
    })
  }

  function getStatusContext(equipment: EquipmentListItem) {
    if (equipment.status === 'CheckedOut') {
      return {
        label: t.inventory.checkedOutBy,
        value: myAssets.has(equipment.id)
          ? t.common.me
          : equipment.activeCheckoutUserName || t.inventory.actorUnknown,
      }
    }

    if (isAdmin && equipment.status === 'Maintenance') {
      return {
        label: t.inventory.maintenanceBy,
        value: equipment.maintenanceByUserName || t.inventory.actorUnknown,
      }
    }

    return null
  }

  function getSortAssigneeValue(equipment: EquipmentListItem) {
    const context = getStatusContext(equipment)
    return context?.value ?? ''
  }

  function compareVisibleDueDates(left: EquipmentListItem, right: EquipmentListItem) {
    const leftDue = canSeeCheckoutDetails(left) ? left.activeCheckoutDueAt : null
    const rightDue = canSeeCheckoutDetails(right) ? right.activeCheckoutDueAt : null

    if (!leftDue || !rightDue) {
      return Number(!leftDue) - Number(!rightDue)
    }

    return new Date(leftDue).getTime() - new Date(rightDue).getTime()
  }

  function canSeeCheckoutDetails(equipment: EquipmentListItem) {
    if (isAdmin) {
      return true
    }

    return equipment.status === 'CheckedOut' && myAssets.has(equipment.id)
  }

  function getVisibleWarning(equipment: EquipmentListItem) {
    return isAdmin ? getCheckoutWarning(equipment.activeCheckoutDueAt, null) : null
  }

  function renderSortableHeading(field: EquipmentSortField, label: string) {
    return (
      <SortableHeading
        direction={sortDirection}
        isActive={sortField === field}
        label={label}
        onSort={() => toggleSortSearchParams(setSearchParams, 'sort', 'dir', field)}
      />
    )
  }

  function renderEquipmentActions(equipment: EquipmentListItem) {
    return (
      <EquipmentActions
        deletingEquipmentId={deletingEquipmentId}
        equipment={equipment}
        onDelete={handleDelete}
        onEdit={startEdit}
        onMarkAvailable={handleMarkAvailable}
        onMarkMaintenance={handleMarkMaintenance}
        statusChangingEquipmentId={statusChangingEquipmentId}
      />
    )
  }

  function renderEquipmentCard(equipment: EquipmentListItem) {
    const statusContext = getStatusContext(equipment)
    const canSeeDueState = canSeeCheckoutDetails(equipment)
    const warning = getVisibleWarning(equipment)

    return (
      <EquipmentCard
        key={equipment.id}
        actions={isAdmin ? renderEquipmentActions(equipment) : null}
        canSeeDueState={canSeeDueState}
        equipment={equipment}
        statusContext={statusContext}
        warning={warning}
      />
    )
  }

  if (isLoading) {
    return <div className="loading-state">{t.inventory.loading}</div>
  }

  if (!isLoaded) {
    return <FeedbackMessage persistent type="error" message={errorMessage} />
  }

  const showSummary =
    !!searchQuery ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    warningFilter !== 'all' ||
    searchParams.has('sort') ||
    sortDirection !== 'asc' ||
    recorded
  const overdueButton = (
    <button
      type="button"
      className="overdue-filter"
      aria-pressed={warningFilter === 'overdue'}
      onClick={() =>
        setMergedSearchParams(
          setSearchParams,
          warningFilter === 'overdue'
            ? { status: null, warning: null }
            : { status: 'CheckedOut', warning: 'overdue' },
        )
      }
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 2" />
      </svg>
      {overdueCount} {t.common.warningOverdue.toLowerCase()}
    </button>
  )

  return (
    <div className="page-shell">
      <section className="page-hero">
        <div className="page-hero__content">
          <h1 className="page-title">{t.inventory.heroTitle}</h1>
        </div>

        {isAdmin && !isCreatePanelOpen && (
          <button
            ref={addButtonRef}
            type="button"
            className="page-hero__action"
            onClick={openCreate}
          >
            <span aria-hidden="true">+</span>
            {t.inventory.addAsset}
          </button>
        )}
      </section>

      {errorMessage && !isCreatePanelOpen && !editing && (
        <FeedbackMessage
          type="error"
          message={errorMessage}
          onDismiss={() => setErrorMessage('')}
        />
      )}
      {successMessage && (
        <FeedbackMessage
          type="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage('')}
        />
      )}

      <datalist id={CATEGORY_DATALIST_ID}>
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      {isAdmin && editing && (
        <Panel form title={t.inventory.editingTitle} dismiss={cancelEdit}>
          {errorMessage && (
            <FeedbackMessage
              type="error"
              message={errorMessage}
              onDismiss={() => setErrorMessage('')}
            />
          )}
          <EquipmentForm
            categoryDatalistId={CATEGORY_DATALIST_ID}
            form={editForm.form}
            idPrefix={`edit-${editing.id}`}
            isSubmitting={isUpdating}
            mediaFallbackName={editing.name}
            onCancel={cancelEdit}
            onCategoryBlur={editForm.normalizeCategory}
            onCategoryChange={editForm.updateCategory}
            onImageChange={editForm.handleImageChange}
            onRemoveImage={editForm.removeImage}
            onSubmit={(event) => handleEditSubmit(event, editing.id)}
            setForm={editForm.setForm}
            submitLabel={t.inventory.saveChanges}
            submittingLabel={t.inventory.saving}
            title={t.inventory.editingTitle}
          />
        </Panel>
      )}
      {isAdmin && isCreatePanelOpen && (
        <Panel form title={t.inventory.adminTitle} dismiss={cancelCreate}>
          {errorMessage && (
            <FeedbackMessage
              type="error"
              message={errorMessage}
              onDismiss={() => setErrorMessage('')}
            />
          )}
          <section
            ref={createPanelRef}
            className="section-card admin-panel"
            aria-labelledby="create-form-title"
          >
            <EquipmentForm
              categoryDatalistId={CATEGORY_DATALIST_ID}
              form={createForm.form}
              idPrefix="create"
              isSubmitting={isCreating}
              mediaFallbackName={t.inventory.name}
              onCancel={cancelCreate}
              onCategoryBlur={createForm.normalizeCategory}
              onCategoryChange={createForm.updateCategory}
              onImageChange={createForm.handleImageChange}
              onRemoveImage={createForm.removeImage}
              onSubmit={handleCreateSubmit}
              setForm={createForm.setForm}
              submitLabel={t.inventory.saveItem}
              submittingLabel={t.inventory.saving}
              title={t.inventory.adminTitle}
            />
          </section>
        </Panel>
      )}

      <section className="inventory-stack inventory-board">
        <div className="inventory-tabs" aria-label={t.inventory.statusFilterLabel}>
          {(
            [
              ['all', mobile ? t.common.allShort : t.inventory.allAssets, equipments.length],
              ['Available', t.inventory.available, availableCount],
              ['CheckedOut', t.inventory.checkedOut, checkedOutCount],
              ['Maintenance', t.inventory.maintenance, maintenanceCount],
            ] as const
          ).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              aria-pressed={statusFilter === key}
              onClick={() =>
                setMergedSearchParams(setSearchParams, {
                  status: key === 'all' ? null : key,
                  warning: null,
                })
              }
            >
              {label}
              <b>{count}</b>
            </button>
          ))}
          {isAdmin && !mobile && overdueButton}
        </div>
        <FilterPanel
          filteredCount={filteredEquipments.length}
          active={showSummary}
          panelLabel={mobile ? t.common.filtersAndSort : undefined}
          filterCount={Number(categoryFilter !== 'all') + Number(warningFilter !== 'all')}
          layout="inventory"
          onReset={resetFilters}
          onSearchChange={(value) =>
            setMergedSearchParams(setSearchParams, { search: value.trim() ? value : null })
          }
          searchId="inventory-search"
          searchPlaceholder={t.inventory.searchPlaceholder}
          searchValue={searchQuery}
          totalCount={equipments.length}
          viewSwitch={
            <ViewSwitch
              value={inventoryView}
              onChange={(view) =>
                setMergedSearchParams(setSearchParams, { view: view === 'cards' ? view : null })
              }
            />
          }
        >
          {isAdmin && statusFilter === 'CheckedOut' && (
            <WarningFilterSelect
              id="inventory-warning-filter"
              value={warningFilter}
              onChange={(value) =>
                setMergedSearchParams(setSearchParams, { warning: value === 'all' ? null : value })
              }
            />
          )}

          <div className="form-field">
            <label htmlFor="inventory-category-filter">{t.inventory.categoryFilterLabel}</label>
            <select
              id="inventory-category-filter"
              value={categoryFilter}
              onChange={(event) =>
                setMergedSearchParams(setSearchParams, {
                  category: event.target.value === 'all' ? null : event.target.value,
                })
              }
            >
              <option value="all">{t.inventory.allCategories}</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          {mobile && (
            <div className="form-field inventory-sort">
              <label htmlFor="inventory-sort">{t.common.sortBy}</label>
              <select
                id="inventory-sort"
                value={sortField}
                onChange={({ target: { value } }) =>
                  setMergedSearchParams(setSearchParams, {
                    sort: value,
                    dir: 'asc',
                    date: value === 'recorded' ? 'recorded' : null,
                  })
                }
              >
                <option value="asset">{t.common.asset}</option>
                <option value="assignee">{t.common.user}</option>
                <option value="serial">{t.inventory.serial}</option>
                <option value="status">{t.common.status}</option>
                <option value="due">{t.details.dueAt}</option>
                <option value="recorded">{t.inventory.recordedAt}</option>
              </select>
              <div className="sort-direction" role="group" aria-label={t.common.sortBy}>
                {(['asc', 'desc'] as const).map((dir) => (
                  <button
                    type="button"
                    key={dir}
                    aria-pressed={sortDirection === dir}
                    title={dir === 'asc' ? t.common.ascending : t.common.descending}
                    aria-label={dir === 'asc' ? t.common.ascending : t.common.descending}
                    onClick={() => setMergedSearchParams(setSearchParams, { sort: sortField, dir })}
                  >
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path
                        d={
                          dir === 'asc'
                            ? 'M6 20V4m-4 4 4-4 4 4M13 6h2m-2 6h5m-5 6h8'
                            : 'M6 4v16m-4-4 4 4 4-4M13 6h8m-8 6h5m-5 6h2'
                        }
                      />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}
        </FilterPanel>

        {equipments.length === 0 ? (
          <div className="empty-state">
            <h3>{t.inventory.emptyTitle}</h3>
            <p>{t.inventory.emptyText}</p>
          </div>
        ) : filteredEquipments.length === 0 ? (
          <div className="empty-state">
            <h3>{t.inventory.noResultsTitle}</h3>
            <p>{t.inventory.noResultsText}</p>
          </div>
        ) : inventoryView === 'list' ? (
          <div
            className={`data-list data-list--inventory${
              isAdmin ? ' data-list--inventory-admin' : ' data-list--inventory-user'
            }`}
          >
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
                {renderSortableHeading('assignee', t.inventory.checkedOutBy)}
              </span>
              <span className="data-list__heading date-heading">
                {renderSortableHeading(
                  recorded ? 'recorded' : 'due',
                  recorded ? t.inventory.recordedAt : t.inventory.dueDate,
                )}
                <button
                  className="date-flip"
                  type="button"
                  aria-label={recorded ? t.details.dueAt : t.inventory.recordedAt}
                  title={recorded ? t.details.dueAt : t.inventory.recordedAt}
                  onClick={() =>
                    setMergedSearchParams(setSearchParams, {
                      date: recorded ? null : 'recorded',
                      sort: ['recorded', 'due'].includes(sortField)
                        ? recorded
                          ? 'due'
                          : 'recorded'
                        : searchParams.get('sort'),
                    })
                  }
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <path d="M3 7h17l-4-4M21 17H4l4 4" />
                  </svg>
                </button>
              </span>
              {isAdmin && <span className="visually-hidden">{t.common.actions}</span>}
            </div>

            <div className="data-list__body">
              {filteredEquipments.map((equipment) => {
                const statusContext = getStatusContext(equipment)
                const isEditing = editingEquipmentId === equipment.id

                return (
                  <EquipmentListRow
                    key={equipment.id}
                    actions={isAdmin ? renderEquipmentActions(equipment) : null}
                    equipment={equipment}
                    isEditing={isEditing}
                    statusContext={statusContext}
                    recorded={recorded}
                    now={now}
                    dueAt={canSeeCheckoutDetails(equipment) ? equipment.activeCheckoutDueAt : null}
                    warning={getVisibleWarning(equipment)}
                  />
                )
              })}
            </div>
          </div>
        ) : (
          <div className="equipment-list">{filteredEquipments.map(renderEquipmentCard)}</div>
        )}
      </section>
      <p className="page-hero__meta">
        {newestEquipment ? (
          <>
            {t.inventory.latestRecorded}: {newestEquipment.name}{' '}
            <DateTimeValue value={newestEquipment.createdAt} />
          </>
        ) : (
          t.inventory.noRecorded
        )}
      </p>
    </div>
  )
}

export default EquipmentListPage
