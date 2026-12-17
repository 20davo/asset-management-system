import type { UserRole } from '../../types/auth'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import type { ReactNode } from 'react'

interface ProtectedRouteProps {
  children: ReactNode
  role?: UserRole
}

function ProtectedRoute({ children, role }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuth()
  const { path } = useLanguage()

  if (!isAuthenticated) {
    return <Navigate to={path('/login')} replace />
  }

  if (role && user?.role !== role) {
    if (user?.role === 'Admin') return <Navigate to={path('/')} replace />
    return <Navigate to={path('/?reason=forbidden')} replace />
  }

  return children
}

export default ProtectedRoute
