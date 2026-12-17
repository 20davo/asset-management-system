import { useAppearance } from '../../context/AppearanceContext'
import { useLanguage } from '../../context/LanguageContext'

const repository = 'https://github.com/20davo/asset-management-system'

export function Footer() {
  const { t, language, setLanguage } = useLanguage()
  const { appearance, toggleAppearance } = useAppearance()
  const dark = appearance === 'dark'

  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <small className="footer-credit">
          © {new Date().getFullYear()} David Szauter. {t.footer.rights}
        </small>
        <a className="footer-repo" href={repository} target="_blank" rel="noopener noreferrer">
          GitHub
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12l8-8M5 4h7v7" />
          </svg>
        </a>
        <div className="footer-options">
          <div role="group" aria-label={t.nav.language}>
            <button
              type="button"
              lang="en"
              aria-pressed={language === 'en'}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
            <button
              type="button"
              lang="hu"
              aria-pressed={language === 'hu'}
              onClick={() => setLanguage('hu')}
            >
              HU
            </button>
          </div>
          <button type="button" onClick={toggleAppearance}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {dark ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                </>
              ) : (
                <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />
              )}
            </svg>
            {dark ? t.nav.lightMode : t.nav.darkMode}
          </button>
        </div>
      </div>
    </footer>
  )
}
