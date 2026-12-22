import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { localizedPath, pathLanguage, storedLanguage, withoutLanguage } from '../utils/languagePath'
import { login as loginRequest } from '../api/authApi'
import type { AuthUser, LoginRequest } from '../types/auth'
import { setForbiddenHandler, setUnauthorizedHandler } from '../api/client'
import {
  getStoredUser,
  getToken,
  isSessionKey,
  removeStoredUser,
  removeToken,
  setStoredUser,
  setToken,
} from '../utils/tokenStorage'

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  login: (data: LoginRequest) => Promise<void>
  logout: () => void
  updateUser: (nextUser: AuthUser) => void
  updateToken: (nextToken: string) => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setTokenState] = useState<string | null>(getToken())
  const [user, setUser] = useState<AuthUser | null>(getStoredUser())

  const clearSession = useCallback(() => {
    removeToken()
    removeStoredUser()

    setTokenState(null)
    setUser(null)
  }, [])

  async function login(data: LoginRequest) {
    const response = await loginRequest(data)

    setToken(response.token)
    setStoredUser(response.user)

    setTokenState(response.token)
    setUser(response.user)
  }

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const updateUser = useCallback((nextUser: AuthUser) => {
    setStoredUser(nextUser)
    setUser(nextUser)
  }, [])

  const updateToken = useCallback((nextToken: string) => {
    setToken(nextToken)
    setTokenState(nextToken)
  }, [])

  // The storage event only fires when another tab changes the session.
  useEffect(() => {
    function syncSession(event: StorageEvent) {
      if (!isSessionKey(event.key)) return
      setTokenState(getToken())
      setUser(getStoredUser())
    }
    window.addEventListener('storage', syncSession)
    return () => window.removeEventListener('storage', syncSession)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()

      if (typeof window === 'undefined' || withoutLanguage(window.location.pathname) === '/login') {
        return
      }

      const language = pathLanguage(window.location.pathname) ?? storedLanguage()
      window.location.replace(localizedPath('/login?reason=session-expired', language))
    })

    return () => {
      setUnauthorizedHandler(null)
    }
  }, [clearSession])

  useEffect(() => {
    setForbiddenHandler(() => {
      if (typeof window === 'undefined') {
        return
      }

      const language = pathLanguage(window.location.pathname) ?? storedLanguage()
      window.location.replace(localizedPath('/?reason=forbidden', language))
    })

    return () => {
      setForbiddenHandler(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: !!token,
      login,
      logout,
      updateUser,
      updateToken,
    }),
    [logout, token, updateToken, updateUser, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
