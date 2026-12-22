import { Footer } from './components/layout/Footer'
import { FeedbackMessage } from './components/shared/FeedbackMessage'
import { useContext, useState, type ReactNode } from 'react'
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { DraftGuard } from './components/shared/DraftGuard'
import { Panel } from './components/shared/Panel'
import { useAuth } from './context/AuthContext'
import { DraftContext } from './hooks/useUnsavedChanges'
import { LanguageProvider, useLanguage, type Language } from './context/LanguageContext'
import { localizedPath, pathLanguage, storedLanguage, withoutLanguage } from './utils/languagePath'
import { setMergedSearchParams } from './utils/searchParams'
import Navbar from './components/layout/Navbar'
import { ConnectionNotice } from './components/shared/ConnectionNotice'
import ProtectedRoute from './components/routing/ProtectedRoute'
import AllCheckoutsPage from './pages/AllCheckoutsPage'
import EquipmentDetailsPage from './pages/EquipmentDetailsPage'
import EquipmentListPage from './pages/EquipmentListPage'
import LoginPage from './pages/LoginPage'
import MyItemsPage from './pages/MyItemsPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import SettingsPage from './pages/SettingsPage'
import UserDetailsPage from './pages/UserDetailsPage'
import UsersPage from './pages/UsersPage'
import { REGISTRATION_ENABLED } from './config/featureFlags'

interface AuthPageRouteProps {
  children: ReactNode
}

function AuthPageRoute({ children }: AuthPageRouteProps) {
  const { isAuthenticated } = useAuth()
  const { path } = useLanguage()

  if (isAuthenticated) {
    return <Navigate to={path('/')} replace />
  }

  return children
}

function AppNotice() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { t } = useLanguage()

  if (searchParams.get('reason') !== 'forbidden') {
    return null
  }

  return (
    <FeedbackMessage
      type="error"
      message={t.common.forbidden}
      onDismiss={() => setMergedSearchParams(setSearchParams, { reason: null })}
    />
  )
}

function AppRoutes({
  background,
  onDataChange,
}: {
  background?: string
  onDataChange?: () => void
}) {
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const { path } = useLanguage()

  function renderFallbackRoute() {
    if (!isAuthenticated) {
      return <Navigate to={path('/')} replace />
    }

    return <NotFoundPage />
  }

  return (
    <Routes location={background ?? location}>
      <Route
        path="/:language"
        element={
          <ProtectedRoute>
            <EquipmentListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/:language/equipment/:id"
        element={
          <ProtectedRoute>
            <EquipmentDetailsPage onDataChange={onDataChange} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/:language/all-checkouts"
        element={
          <ProtectedRoute role="Admin">
            <AllCheckoutsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/:language/users"
        element={
          <ProtectedRoute role="Admin">
            <UsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/:language/my-items"
        element={
          <ProtectedRoute role="User">
            <MyItemsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/:language/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/:language/settings"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/:language/profile/security"
        element={<Navigate to={path('/profile')} replace />}
      />
      <Route path="/:language/my-checkouts" element={<Navigate to={path('/my-items')} replace />} />
      <Route
        path="/:language/users/:userId"
        element={
          <ProtectedRoute role="Admin">
            <UserDetailsPage onDataChange={onDataChange} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/:language/users/:userId/checkouts"
        element={<Navigate to=".." relative="path" replace />}
      />
      <Route
        path="/:language/login"
        element={
          <AuthPageRoute>
            <LoginPage />
          </AuthPageRoute>
        }
      />
      <Route
        path="/:language/register"
        element={
          <AuthPageRoute>
            {REGISTRATION_ENABLED ? <RegisterPage /> : <Navigate to={path('/')} replace />}
          </AuthPageRoute>
        }
      />
      <Route path="*" element={renderFallbackRoute()} />
    </Routes>
  )
}

function Workspace() {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { t, path } = useLanguage()
  const pathname = withoutLanguage(location.pathname)
  const equipment = /^\/equipment\/\d+$/.test(pathname)
  const person = /^\/users\/\d+$/.test(pathname)
  const account = pathname === '/settings' || pathname === '/profile'
  const panelRoute = account || equipment || person
  const openedFrom = location.state?.list
  // Profile and Settings are always panels, also when they are opened by their address.
  const list = isAuthenticated && panelRoute && (openedFrom ?? (account ? '/' : undefined))
  const [revision, setRevision] = useState(0)
  const discards = useContext(DraftContext)?.discards
  return (
    <>
      {/* Keep the filtered list mounted until a successful change requires fresh data. */}
      <AppRoutes
        key={`${user?.id}-${revision}-${discards}`}
        background={list ? path(list) : undefined}
      />
      {list && (
        <Panel
          key={`${user?.id}-${pathname}`}
          allowDismiss={account}
          title={
            equipment
              ? t.inventory.details
              : person
                ? t.nav.users
                : pathname === '/settings'
                  ? t.nav.settings
                  : t.nav.profile
          }
          dismiss={() => (openedFrom ? navigate(-1) : navigate(path('/'), { replace: true }))}
        >
          <AppRoutes onDataChange={() => setRevision((value) => value + 1)} />
        </Panel>
      )}
    </>
  )
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const language = pathLanguage(location.pathname)
  const [returnTo, setReturnTo] = useState<{ key: string; language: Language }>()

  // Closing Settings goes back to the existing list entry, including its filters.
  const returning = returnTo?.key === location.key ? returnTo.language : undefined
  if (!language || (returning && returning !== language)) {
    const pathname = localizedPath(location.pathname, returning ?? storedLanguage())
    return <Navigate replace to={{ ...location, pathname }} state={location.state} />
  }

  function changeLanguage(next: Language) {
    if (next === language) return
    const key = location.state?.returnKey
    setReturnTo(key ? { key, language: next } : undefined)
    navigate(
      { ...location, pathname: localizedPath(location.pathname, next) },
      { replace: true, state: location.state },
    )
  }

  return (
    <LanguageProvider routeLanguage={language} onLanguageChange={changeLanguage}>
      <div className="app-shell">
        <DraftGuard>
          <Navbar />

          <main className="app">
            <ConnectionNotice />
            <AppNotice />
            <Workspace />
          </main>
          <Footer />
        </DraftGuard>
      </div>
    </LanguageProvider>
  )
}
