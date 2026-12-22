import { useContext, useEffect, useRef, useState } from 'react'
import { DraftContext } from '../../hooks/useUnsavedChanges'
import { NavLink, useLocation } from 'react-router-dom'
import { REGISTRATION_ENABLED } from '../../config/featureFlags'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { getRoleLabel } from '../../utils/labels'

interface NavItemProps {
  end?: boolean
  label: string
  to: string
}

function NavItem({ end, label, to }: NavItemProps) {
  const { path } = useLanguage()
  const symbols: Record<string, string> = {
    '/': 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
    '/users':
      'M3 20v-1a5 5 0 015-5h3a5 5 0 015 5v1 M13 7a3.6 3.6 0 11-7.2 0 3.6 3.6 0 017.2 0 M17 4q6 3 0 6M18 14q4 1 4 6',
    '/all-checkouts': 'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 13l3 3 5-5',
    '/my-items': 'M4 4h16v16H4zM8 12l3 3 5-6',
  }
  return (
    <NavLink
      to={path(to)}
      end={end}
      data-text={label}
      className={({ isActive }) => `navbar__link ${isActive ? 'navbar__link--active' : ''}`}
    >
      {symbols[to] && (
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
          fill="none"
          aria-hidden="true"
        >
          <path d={symbols[to]} />
        </svg>
      )}
      {label}
    </NavLink>
  )
}

const personIcon = (
  <svg viewBox="0 0 24 24">
    <path
      d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <path
      d="M5 20a7 7 0 0 1 14 0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
)

function Navbar() {
  const drafts = useContext(DraftContext)
  const route = useLocation()
  const [openedAt, setOpenedAt] = useState<string | null>(null)
  const open = openedAt === route.key
  const menuButton = useRef<HTMLButtonElement>(null)
  const menuLinks = useRef<HTMLDivElement>(null)
  const { isAuthenticated, user, logout } = useAuth()
  const { language, t, path } = useLanguage()
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (![menuButton, menuLinks].some((ref) => ref.current?.contains(target))) setOpenedAt(null)
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpenedAt(null)
      menuButton.current?.focus()
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  useEffect(() => {
    if (!isUserMenuOpen) {
      return
    }

    function handlePointerDown(event: MouseEvent) {
      if (!userMenuRef.current?.contains(event.target as Node)) {
        setIsUserMenuOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isUserMenuOpen])

  function closeUserMenu() {
    setIsUserMenuOpen(false)
  }

  return (
    <header className="navbar-wrap">
      <nav className="navbar">
        <NavLink to={path(isAuthenticated ? '/' : '/login')} className="navbar__brand">
          <img src="/favicon.svg" alt="" width={34} height={34} className="navbar__brand-mark" />
          <span className="navbar__brand-copy">
            <span className="navbar__brand-title">{t.appName}</span>
            <span className="navbar__brand-subtitle">{t.brandSubtitle}</span>
          </span>
        </NavLink>

        <div className="navbar__cluster">
          {isAuthenticated && (
            <button
              type="button"
              ref={menuButton}
              className="mobile-nav"
              aria-controls="app-navigation"
              aria-expanded={open}
              aria-label={t.nav.menu}
              onClick={() => {
                closeUserMenu()
                setOpenedAt(open ? null : route.key)
              }}
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d={open ? 'M5 5l14 14M19 5 5 19' : 'M3 6h18M3 12h18M3 18h18'} />
              </svg>
            </button>
          )}
          <div
            id="app-navigation"
            ref={menuLinks}
            className={
              'navbar__links' + (open ? ' opened' : '') + (isAuthenticated ? ' signed' : '')
            }
            onClick={() => setOpenedAt(null)}
          >
            {isAuthenticated && user ? (
              <>
                <NavItem to="/" end label={t.nav.inventory} />
                {user.role === 'Admin' ? (
                  <>
                    <NavItem to="/users" label={t.nav.users} />
                    <NavItem to="/all-checkouts" label={t.nav.allCheckouts} />
                  </>
                ) : (
                  <NavItem to="/my-items" label={t.nav.myItems} />
                )}
              </>
            ) : (
              REGISTRATION_ENABLED && <NavItem to="/login" label={t.nav.login} />
            )}
          </div>

          {isAuthenticated && user && (
            <div className="navbar__session">
              <div className="navbar__user-menu" ref={userMenuRef}>
                <button
                  type="button"
                  className={`navbar__user-trigger ${
                    isUserMenuOpen ? 'navbar__user-trigger--open' : ''
                  }`}
                  onClick={() => {
                    setOpenedAt(null)
                    setIsUserMenuOpen((current) => !current)
                  }}
                  aria-expanded={isUserMenuOpen}
                  aria-label={isUserMenuOpen ? t.nav.closeUserMenu : t.nav.openUserMenu}
                >
                  <span className="navbar__user-icon" aria-hidden="true">
                    {user.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase() || personIcon}
                  </span>
                  <span className="account-name">{user.name}</span>
                </button>

                {isUserMenuOpen && (
                  <div
                    className="navbar__dropdown navbar__dropdown--open"
                    role="group"
                    aria-label={t.nav.accountMenu}
                  >
                    <div className="navbar__menu-head">
                      <strong className="navbar__menu-name">
                        {user.name}
                        {user.role === 'Admin' && (
                          <span className="navbar__menu-role">
                            {' '}
                            ({getRoleLabel(user.role, language)})
                          </span>
                        )}
                      </strong>
                      <span className="navbar__menu-email">{user.email}</span>
                    </div>

                    <div className="navbar__menu-links">
                      <NavLink
                        to={path('/profile')}
                        state={{ list: route.pathname + route.search }}
                        className={({ isActive }) =>
                          `navbar__menu-link ${isActive ? 'navbar__menu-link--active' : ''}`
                        }
                        onClick={closeUserMenu}
                      >
                        <span className="navbar__menu-link-icon" aria-hidden="true">
                          {personIcon}
                        </span>
                        <span className="navbar__menu-link-title">{t.nav.profile}</span>
                      </NavLink>

                      <NavLink
                        to={path('/settings')}
                        state={{ list: route.pathname + route.search, returnKey: route.key }}
                        className={({ isActive }) =>
                          `navbar__menu-link ${isActive ? 'navbar__menu-link--active' : ''}`
                        }
                        onClick={closeUserMenu}
                      >
                        <span className="navbar__menu-link-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24">
                            <path
                              d="M12 9.2A2.8 2.8 0 1 0 12 14.8 2.8 2.8 0 0 0 12 9.2Z"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                            />
                            <path
                              d="M19.4 13.5v-3l-2-.5a5.9 5.9 0 0 0-.7-1.6l1.1-1.7-2.1-2.1-1.7 1.1a5.9 5.9 0 0 0-1.6-.7l-.5-2h-3l-.5 2a5.9 5.9 0 0 0-1.6.7L5.8 4.6 3.7 6.7l1.1 1.7a5.9 5.9 0 0 0-.7 1.6l-2 .5v3l2 .5c.1.6.4 1.1.7 1.6l-1.1 1.7 2.1 2.1 1.7-1.1c.5.3 1 .6 1.6.7l.5 2h3l.5-2c.6-.1 1.1-.4 1.6-.7l1.7 1.1 2.1-2.1-1.1-1.7c.3-.5.6-1 .7-1.6l2-.5Z"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                        <span className="navbar__menu-link-title">{t.nav.settings}</span>
                      </NavLink>
                    </div>

                    <button
                      type="button"
                      className="navbar__dropdown-logout"
                      onClick={() => {
                        closeUserMenu()
                        if (drafts?.count) drafts.ask(logout)
                        else logout()
                      }}
                    >
                      <span className="navbar__dropdown-logout-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <path
                            d="M14 7V5.5A1.5 1.5 0 0 0 12.5 4h-6A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20h6a1.5 1.5 0 0 0 1.5-1.5V17"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M10 12h9"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                          <path
                            d="m16 8 4 4-4 4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                      {t.nav.logout}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}

export default Navbar
