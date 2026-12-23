import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import { useNavigate, useParams } from 'react-router-dom'
import { DetailsCrumbs } from '../components/shared/DetailsCrumbs'
import { getUserCheckouts } from '../api/checkoutApi'
import { deleteUser, getUser, updateUser as updateUserRequest } from '../api/userApi'
import { UserCheckoutList } from '../components/checkout/UserCheckoutList'
import { FeedbackMessage } from '../components/shared/FeedbackMessage'
import { Identity } from '../components/shared/Identity'
import { Icon } from '../components/shared/Icon'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import type { CheckoutItem } from '../types/checkout'
import type { ManagedUser } from '../types/user'
import { getApiErrorMessage } from '../utils/apiErrors'
import { getApiMessage } from '../utils/apiMessages'
import { getRoleLabel } from '../utils/labels'

interface UserFormState {
  name: string
  email: string
  role: 'Admin' | 'User'
}

function UserDetailsPage({ onDataChange }: { onDataChange?: () => void }) {
  const { user, updateUser } = useAuth()
  const { userId } = useParams()
  const navigate = useNavigate()
  const { language, t, path } = useLanguage()
  const [checkouts, setCheckouts] = useState<CheckoutItem[]>([])
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null)
  const [formState, setFormState] = useState<UserFormState>({
    name: '',
    email: '',
    role: 'User',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isDeleted, setIsDeleted] = useState(false)
  const [loadError, setLoadError] = useState<unknown>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    async function loadData() {
      if (!userId) {
        setIsLoading(false)
        return
      }

      try {
        setLoadError(null)
        const numericUserId = Number(userId)
        const [targetUser, userCheckouts] = await Promise.all([
          getUser(numericUserId),
          getUserCheckouts(numericUserId),
        ])

        setSelectedUser(targetUser)
        setFormState({
          name: targetUser.name,
          email: targetUser.email,
          role: targetUser.role,
        })
        setCheckouts(userCheckouts)
      } catch (error: unknown) {
        setLoadError(error)
      } finally {
        setIsLoading(false)
      }
    }

    void loadData()
  }, [userId])

  const isSelf = !!selectedUser && !!user && selectedUser.id === user.id
  const isSelfRoleLocked = isSelf && selectedUser?.role === 'Admin'
  const deleteBlocked = isSelf
  const activeCount = checkouts.filter((checkout) => !checkout.returnedAt).length
  const changed =
    !!selectedUser &&
    (selectedUser.name !== formState.name ||
      selectedUser.email !== formState.email ||
      selectedUser.role !== formState.role)
  const isBusy = isSaving || isDeleting
  const confirmDiscard = useUnsavedChanges(changed && !isDeleted)

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedUser) {
      return
    }

    try {
      setIsSaving(true)
      setErrorMessage('')
      setSuccessMessage('')

      const updatedUser = await updateUserRequest(selectedUser.id, formState)
      onDataChange?.()
      setSelectedUser(updatedUser)
      setFormState({
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
      })

      if (user && updatedUser.id === user.id) {
        updateUser({
          ...user,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
        })
      }

      setSuccessMessage(t.users.updateSuccess)
      setEditing(false)
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, t.users.updateError, language))
      setSuccessMessage('')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!selectedUser) {
      return
    }

    const confirmed = window.confirm(t.users.deleteConfirm(selectedUser.name))

    if (!confirmed) {
      return
    }

    try {
      setIsDeleting(true)
      setErrorMessage('')
      const response = await deleteUser(selectedUser.id)
      const deleteSuccessMessage =
        getApiMessage(response.code, language) ?? response.message ?? t.users.deleteSuccess

      // The draft guard must be off before the redirect.
      flushSync(() => setIsDeleted(true))
      onDataChange?.()
      navigate(path('/users'), {
        replace: true,
        state: { successMessage: deleteSuccessMessage },
      })
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, t.users.deleteError, language))
    } finally {
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return <div className="loading-state">{t.users.loading}</div>
  }

  if (!selectedUser) {
    const message = !userId
      ? t.checkouts.userMissing
      : loadError
        ? getApiErrorMessage(loadError, t.checkouts.userLoadError, language)
        : t.checkouts.userNotFound

    return <FeedbackMessage persistent type="error" message={message} />
  }

  function cancelEdit() {
    if (!selectedUser || isBusy) return
    const { name, email, role } = selectedUser
    confirmDiscard(() => {
      setFormState({ name, email, role })
      setErrorMessage('')
      setEditing(false)
    })
  }

  const error = errorMessage && (
    <FeedbackMessage type="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
  )
  const editor = (
    <section className="details-layout">
      <article className="section-card">
        <form className="auth-form" onSubmit={handleSave}>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="managed-user-name">{t.profile.nameLabel}</label>
              <input
                id="managed-user-name"
                type="text"
                value={formState.name}
                onChange={(event) =>
                  setFormState((current) => ({ ...current, name: event.target.value }))
                }
                disabled={isBusy}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="managed-user-email">{t.profile.emailLabel}</label>
              <input
                id="managed-user-email"
                type="email"
                value={formState.email}
                onChange={(event) =>
                  setFormState((current) => ({ ...current, email: event.target.value }))
                }
                disabled={isBusy}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="managed-user-role">{t.profile.roleLabel}</label>
            <select
              id="managed-user-role"
              value={formState.role}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  role: event.target.value as UserFormState['role'],
                }))
              }
              disabled={isSelfRoleLocked || isBusy}
            >
              <option value="User">{getRoleLabel('User', language)}</option>
              <option value="Admin">{getRoleLabel('Admin', language)}</option>
            </select>
          </div>

          {isSelfRoleLocked && <FeedbackMessage type="info" message={t.users.selfRoleLockNotice} />}

          <div className="form-actions">
            <button type="submit" className="form-submit" disabled={isBusy}>
              {isSaving ? t.common.saveInProgress : t.inventory.saveChanges}
            </button>
            <button
              type="button"
              className="button-secondary button-form"
              disabled={isBusy}
              onClick={cancelEdit}
            >
              {t.inventory.cancel}
            </button>
          </div>
        </form>
      </article>
      <aside className="section-card section-card--compact">
        <div className="user-delete">
          <span className="user-delete__icon">
            <Icon kind="warning" />
          </span>
          <span className="user-delete__label">{t.users.deleteUserLabel}</span>
          {deleteBlocked ? (
            <p className="user-delete__text">{t.users.selfDeleteBlocked}</p>
          ) : (
            <ul className="user-delete__effects">
              {activeCount > 0 && (
                <li>
                  <strong>{t.users.deleteAssetCount(activeCount)}</strong> {t.users.deleteAssetText}
                </li>
              )}
              {checkouts.length > 0 && (
                <li>
                  <strong>{t.users.deleteAssignmentCount(checkouts.length)}</strong>{' '}
                  {t.users.deleteAssignmentText}
                </li>
              )}
              <li>{t.users.deleteFinalText}</li>
            </ul>
          )}
          <div className="profile-actions profile-actions--compact">
            <button
              type="button"
              className="button-danger button-form"
              onClick={handleDelete}
              disabled={isBusy || deleteBlocked}
            >
              {isDeleting ? t.users.deletingUser : t.users.deleteUserAction}
            </button>
          </div>
        </div>
      </aside>
    </section>
  )

  const assignments = (
    <UserCheckoutList
      items={checkouts}
      scope={selectedUser.role === 'Admin' ? 'admin' : 'user'}
      title={t.users.assignmentsTitle}
    />
  )
  const success = successMessage && (
    <FeedbackMessage
      type="success"
      message={successMessage}
      onDismiss={() => setSuccessMessage('')}
    />
  )
  const managing = editing || changed
  const edit = () => {
    setSuccessMessage('')
    setEditing(true)
  }
  return (
    <div className="page-shell managed-user">
      <DetailsCrumbs name={selectedUser.name} users />
      <div className="account-overview">
        <Identity
          name={selectedUser.name}
          email={selectedUser.email}
          role={getRoleLabel(selectedUser.role, language)}
          action={
            !managing && (
              <button
                type="button"
                className="account-edit"
                onClick={edit}
                aria-label={t.inventory.edit}
                title={t.inventory.edit}
              >
                <Icon kind="edit" /> <span>{t.inventory.edit}</span>
              </button>
            )
          }
        />
      </div>
      <div className="account-workspace">
        {success}
        {error}
        {managing && editor}
        {assignments}
      </div>
    </div>
  )
}

export default UserDetailsPage
