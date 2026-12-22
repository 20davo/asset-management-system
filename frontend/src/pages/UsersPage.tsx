import { Person } from '../components/shared/Person'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { getAllCheckouts } from '../api/checkoutApi'
import { getUsers } from '../api/userApi'
import { FeedbackMessage } from '../components/shared/FeedbackMessage'
import { ListSearch } from '../components/shared/ListSearch'
import { SortableHeading } from '../components/shared/SortableHeading'
import { useLanguage } from '../context/LanguageContext'
import { useNow } from '../hooks/useNow'
import type { CheckoutItem } from '../types/checkout'
import type { ManagedUser } from '../types/user'
import { getApiErrorMessage } from '../utils/apiErrors'
import { isCheckoutOverdue } from '../utils/checkoutDeadlines'
import { getRoleLabel } from '../utils/labels'
import {
  getEnumSearchParam,
  getTextSearchParam,
  setMergedSearchParams,
  getListSort,
} from '../utils/searchParams'

interface UserSummary extends ManagedUser {
  totalCheckouts: number
  activeCheckouts: number
  overdueCheckouts: number
  closedCheckouts: number
}

interface UsersLocationState {
  successMessage?: string
}

type UserSortField =
  'name' | 'role' | 'activeCheckouts' | 'overdueCheckouts' | 'totalCheckouts' | 'closedCheckouts'

function UsersPage() {
  const { language, t, path } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [accounts, setAccounts] = useState<ManagedUser[]>([])
  const [checkouts, setCheckouts] = useState<CheckoutItem[]>([])
  const now = useNow()
  const users = useMemo(
    () => accounts.map((account) => buildUserSummary(account, checkouts, now)),
    [accounts, checkouts, now],
  )
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const nextSuccessMessage = (location.state as UsersLocationState | null)?.successMessage
  const [successMessage, setSuccessMessage] = useState(nextSuccessMessage ?? '')
  const searchQuery = getTextSearchParam(searchParams, 'search')
  const roleFilter = getEnumSearchParam(
    searchParams,
    'role',
    ['all', 'Admin', 'User'] as const,
    'all',
  )
  const sort = getListSort<UserSortField>(
    searchParams,
    setSearchParams,
    {
      name: t.common.user,
      role: t.profile.roleLabel,
      activeCheckouts: t.users.activeCheckoutsLabel,
      overdueCheckouts: t.users.overdueCheckoutsLabel,
      totalCheckouts: t.users.totalCheckoutsLabel,
      closedCheckouts: t.users.closedCheckoutsLabel,
    },
    'name',
    'asc',
  )
  const { field: sortField, direction: sortDirection } = sort

  // The page can already be open behind the panel of the deleted user.
  if (nextSuccessMessage && nextSuccessMessage !== successMessage) {
    setSuccessMessage(nextSuccessMessage)
  }

  useEffect(() => {
    if (nextSuccessMessage) {
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
  }, [location.pathname, location.search, navigate, nextSuccessMessage])

  useEffect(() => {
    async function loadUsers() {
      try {
        setErrorMessage('')
        const [allUsers, allCheckouts] = await Promise.all([getUsers(), getAllCheckouts()])

        setAccounts(allUsers)
        setCheckouts(allCheckouts)
      } catch (error: unknown) {
        setErrorMessage(getApiErrorMessage(error, t.users.loadError, language))
      } finally {
        setIsLoading(false)
      }
    }

    void loadUsers()
  }, [language, t.users.loadError])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredUsers = users.filter((candidate) => {
    const matchesRole = roleFilter === 'all' ? true : candidate.role === roleFilter

    if (normalizedQuery.length === 0) {
      return matchesRole
    }

    return (
      matchesRole &&
      [candidate.name, candidate.email].join(' ').toLowerCase().includes(normalizedQuery)
    )
  })

  filteredUsers.sort((left, right) => {
    const multiplier = sortDirection === 'asc' ? 1 : -1

    switch (sortField) {
      case 'role':
        return (
          getRoleLabel(left.role, language).localeCompare(getRoleLabel(right.role, language)) *
          multiplier
        )
      case 'activeCheckouts':
        return (
          (left.activeCheckouts - right.activeCheckouts) * multiplier ||
          left.name.localeCompare(right.name, language)
        )
      case 'overdueCheckouts':
        return (
          (left.overdueCheckouts - right.overdueCheckouts) * multiplier ||
          left.name.localeCompare(right.name, language)
        )
      case 'totalCheckouts':
        return (
          (left.totalCheckouts - right.totalCheckouts) * multiplier ||
          left.name.localeCompare(right.name, language)
        )
      case 'closedCheckouts':
        return (
          (left.closedCheckouts - right.closedCheckouts) * multiplier ||
          left.name.localeCompare(right.name, language)
        )
      case 'name':
      default:
        return left.name.localeCompare(right.name, language) * multiplier
    }
  })

  const adminCount = users.filter((candidate) => candidate.role === 'Admin').length

  function renderSortableHeading(field: UserSortField, label: string) {
    return (
      <SortableHeading
        direction={sortDirection}
        isActive={sortField === field}
        label={label}
        onSort={() => sort.toggle(field)}
      />
    )
  }

  if (isLoading) {
    return <div className="loading-state">{t.users.loading}</div>
  }

  if (errorMessage) {
    return <FeedbackMessage persistent type="error" message={errorMessage} />
  }

  return (
    <div className="page-shell">
      {successMessage && <FeedbackMessage type="success" message={successMessage} />}

      <section className="page-hero">
        <div className="page-hero__content">
          <h1 className="page-title">{t.users.heroTitle}</h1>
        </div>
      </section>

      <section className="inventory-stack directory">
        <div className="inventory-tabs" aria-label={t.common.roleFilterLabel}>
          {(
            [
              ['all', t.users.totalUsersLabel, t.common.allShort, users.length],
              ['Admin', t.users.adminUsersLabel, t.users.adminsShort, adminCount],
              [
                'User',
                getRoleLabel('User', language),
                t.users.usersShort,
                users.length - adminCount,
              ],
            ] as const
          ).map(([role, label, shortLabel, count]) => (
            <button
              type="button"
              key={role}
              aria-pressed={roleFilter === role}
              onClick={() =>
                setMergedSearchParams(setSearchParams, { role: role === 'all' ? null : role })
              }
            >
              <span className="tab-long">{label}</span>
              <span className="tab-short">{shortLabel}</span>
              <b>{count}</b>
            </button>
          ))}
        </div>
        <section className="section-card section-card--compact filter-panel">
          <ListSearch
            searchId="users-search"
            searchPlaceholder={t.users.searchPlaceholder}
            searchValue={searchQuery}
            onSearchChange={(value) =>
              setMergedSearchParams(setSearchParams, { search: value.trim() ? value : null })
            }
          />
        </section>

        {users.length === 0 ? (
          <div className="empty-state">
            <h3>{t.users.emptyTitle}</h3>
            <p>{t.users.emptyText}</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="empty-state">
            <h3>{t.users.noResultsTitle}</h3>
            <p>{t.users.noResultsText}</p>
          </div>
        ) : (
          <div className="data-list data-list--users">
            <div className="data-list__header">
              <span className="data-list__heading">
                {renderSortableHeading('name', t.common.user)}
              </span>
              <span className="data-list__heading">
                {renderSortableHeading('role', t.profile.roleLabel)}
              </span>
              <span className="data-list__heading">
                {renderSortableHeading('activeCheckouts', t.users.activeCheckoutsLabel)}
              </span>
              <span className="data-list__heading">
                {renderSortableHeading('overdueCheckouts', t.users.overdueCheckoutsLabel)}
              </span>
              <span className="data-list__heading">
                {renderSortableHeading('totalCheckouts', t.users.totalCheckoutsLabel)}
              </span>
              <span className="data-list__heading">
                {renderSortableHeading('closedCheckouts', t.users.closedCheckoutsLabel)}
              </span>
            </div>

            <div className="data-list__body">
              {filteredUsers.map((candidate) => (
                <article key={candidate.id} className="data-list__row">
                  <div className="data-list__cell data-list__cell--primary">
                    <Person name={candidate.name}>
                      <Link
                        state={{ list: location.pathname + location.search }}
                        to={path(`/users/${candidate.id}`)}
                        className="context-link context-link--stack"
                      >
                        <strong className="data-list__context-name context-link__primary">
                          {candidate.name}
                        </strong>
                      </Link>
                      <span className="data-list__context-value">{candidate.email}</span>
                    </Person>
                  </div>

                  <div className="data-list__cell">
                    <span className="data-list__mobile-label">{t.profile.roleLabel}</span>
                    <span className="data-list__value">
                      {getRoleLabel(candidate.role, language)}
                    </span>
                  </div>

                  <div className="data-list__cell">
                    <span className="data-list__mobile-label">{t.users.activeCheckoutsLabel}</span>
                    <span className="data-list__value">{candidate.activeCheckouts}</span>
                  </div>

                  <div className="data-list__cell">
                    <span className="data-list__mobile-label">{t.users.overdueCheckoutsLabel}</span>
                    <span className="data-list__value">{candidate.overdueCheckouts}</span>
                  </div>

                  <div className="data-list__cell">
                    <span className="data-list__mobile-label">{t.users.totalCheckoutsLabel}</span>
                    <span className="data-list__value">{candidate.totalCheckouts}</span>
                  </div>

                  <div className="data-list__cell">
                    <span className="data-list__mobile-label">{t.users.closedCheckoutsLabel}</span>
                    <span className="data-list__value">{candidate.closedCheckouts}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

function buildUserSummary(
  user: ManagedUser,
  allCheckouts: CheckoutItem[],
  now: number,
): UserSummary {
  const userCheckouts = allCheckouts.filter((checkout) => checkout.user.id === user.id)
  const activeCheckouts = userCheckouts.filter((checkout) => !checkout.returnedAt).length
  const overdueCheckouts = userCheckouts.filter((checkout) =>
    isCheckoutOverdue(checkout.dueAt, checkout.returnedAt, now),
  ).length
  const closedCheckouts = userCheckouts.filter((checkout) => !!checkout.returnedAt).length

  return {
    ...user,
    totalCheckouts: userCheckouts.length,
    activeCheckouts,
    overdueCheckouts,
    closedCheckouts,
  }
}

export default UsersPage
