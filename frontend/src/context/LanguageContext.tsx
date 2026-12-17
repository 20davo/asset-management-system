import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { copy } from '../locales/copy'
import { languageStorageKey, localizedPath, storedLanguage } from '../utils/languagePath'

export type Language = 'hu' | 'en'

type Copy = (typeof copy)[Language]

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  path: (path: string) => string
  t: Copy
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

interface LanguageProviderProps {
  children: ReactNode
  routeLanguage?: Language
  onLanguageChange?: (language: Language) => void
}

export function LanguageProvider({
  children,
  routeLanguage,
  onLanguageChange,
}: LanguageProviderProps) {
  const [localLanguage, setLocalLanguage] = useState(storedLanguage)
  const language = routeLanguage ?? localLanguage
  const setLanguage = onLanguageChange ?? setLocalLanguage

  useEffect(() => {
    localStorage.setItem(languageStorageKey, language)
    document.documentElement.lang = language
  }, [language])

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      path: (path: string) => localizedPath(path, language),
      t: copy[language],
    }),
    [language, setLanguage],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)

  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider')
  }

  return context
}
