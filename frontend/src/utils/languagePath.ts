import type { Language } from '../context/LanguageContext'

export const languageStorageKey = 'asset-management-language'

export function storedLanguage(): Language {
  return localStorage.getItem(languageStorageKey) === 'hu' ? 'hu' : 'en'
}

export function pathLanguage(path: string): Language | undefined {
  const first = path.split(/[/?#]/, 2)[1]
  return first === 'hu' || first === 'en' ? first : undefined
}

export function withoutLanguage(path: string) {
  return pathLanguage(path) ? path.slice(3) || '/' : path
}

export function localizedPath(path: string, language: Language) {
  return '/' + language + withoutLanguage(path)
}
