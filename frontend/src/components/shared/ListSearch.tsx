import { useEffect } from 'react'
import { useLanguage } from '../../context/LanguageContext'

interface ListSearchProps {
  searchId: string
  searchPlaceholder: string
  searchValue: string
  onSearchChange: (value: string) => void
}

export function ListSearch({
  searchId,
  searchPlaceholder,
  searchValue,
  onSearchChange,
}: ListSearchProps) {
  const { t } = useLanguage()
  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      const panel = document.querySelector('dialog[open]')
      if (panel && !panel.contains(document.getElementById(searchId))) return
      if (
        e.key !== '/' ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as Element).closest('input,textarea,select,dialog') ||
        e.defaultPrevented
      )
        return
      e.preventDefault()
      document.getElementById(searchId)?.focus()
    }
    document.addEventListener('keydown', focusSearch)
    return () => document.removeEventListener('keydown', focusSearch)
  }, [searchId])

  return (
    <div className="form-field find">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="7" />
        <path d="M15 15l6 6" />
      </svg>
      <kbd>/</kbd>
      <label className="visually-hidden" htmlFor={searchId}>
        {t.common.search}
      </label>
      <input
        id={searchId}
        type="search"
        value={searchValue}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={searchPlaceholder}
      />
    </div>
  )
}
