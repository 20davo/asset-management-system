import { describe, expect, it } from 'vitest'
import { localizedPath, pathLanguage, withoutLanguage } from './languagePath'

describe('language paths', () => {
  it('only accepts full hu or en path segments', () => {
    expect(pathLanguage('/hu')).toBe('hu')
    expect(pathLanguage('/en/users')).toBe('en')
    expect(pathLanguage('/equipment/3?search=hu')).toBeUndefined()
    expect(pathLanguage('/enquiries')).toBeUndefined()
    expect(pathLanguage('/de/login')).toBeUndefined()
  })

  it('keeps queries and anchors when adding or replacing the language', () => {
    const target = '/equipment/7?action=1&search=a%2Bb#history'
    expect(localizedPath(target, 'en')).toBe('/en' + target)
    expect(localizedPath('/en' + target, 'hu')).toBe('/hu' + target)
    expect(localizedPath('/hu' + target, 'hu')).toBe('/hu' + target)
    expect(withoutLanguage('/hu')).toBe('/')
    expect(localizedPath('/', 'en')).toBe('/en/')
  })
})
