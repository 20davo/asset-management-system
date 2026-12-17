import { Children, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLanguage } from '../../context/LanguageContext'

interface FilterPanelProps {
  children?: ReactNode
  filteredCount: number
  layout: 'checkout' | 'checkout-log' | 'inventory' | 'users'
  onReset: () => void
  onSearchChange: (value: string) => void
  searchId: string
  searchPlaceholder: string
  searchValue: string
  active?: boolean
  filterCount?: number
  panelLabel?: string
  totalCount: number
  viewSwitch?: ReactNode
}

export function FilterPanel({
  children,
  filteredCount,
  layout,
  onReset,
  onSearchChange,
  searchId,
  searchPlaceholder,
  searchValue,
  totalCount,
  active = true,
  filterCount = 0,
  panelLabel,
  viewSwitch,
}: FilterPanelProps) {
  const { t } = useLanguage()
  const label = panelLabel ?? t.common.filters
  const [filtersOpen, setFiltersOpen] = useState(false)
  const controls = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const hasFilters = Children.toArray(children).length > 0
  useEffect(() => {
    if (!filtersOpen) return
    function dismiss(event: PointerEvent) {
      if (!controls.current?.contains(event.target as Node)) setFiltersOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setFiltersOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape, true)
    }
  }, [filtersOpen])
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
    <section className={`section-card section-card--compact filter-panel filter-panel--${layout}`}>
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

      <div className="filter-tools" ref={controls}>
        {hasFilters && (
          <>
            <button
              type="button"
              ref={trigger}
              className={`filter-trigger${filterCount ? ' filter-trigger--active' : ''}`}
              aria-label={label}
              title={label}
              aria-expanded={filtersOpen}
              aria-controls={searchId + '-filters'}
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
              {filterCount > 0 && <span className="filter-count">{filterCount}</span>}
            </button>
            <div
              className="filter-options"
              id={searchId + '-filters'}
              hidden={!filtersOpen}
              role="group"
              aria-label={label}
            >
              <div className="filter-options__heading">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M3 7h3m5 0h10M3 17h10m5 0h3" />
                  <circle cx="8.5" cy="7" r="2.5" />
                  <circle cx="15.5" cy="17" r="2.5" />
                </svg>
                <strong>{label}</strong>
                <button
                  type="button"
                  className="filter-options__close"
                  aria-label={t.common.close}
                  onClick={() => {
                    setFiltersOpen(false)
                    trigger.current?.focus()
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
              <div className="filter-options__fields">{children}</div>
            </div>
          </>
        )}
        {viewSwitch}
      </div>
      <div className="filter-panel__footer">
        {active && (
          <p className="filter-panel__summary">
            {filteredCount} / {totalCount}
            <span aria-hidden="true">·</span>
            <button type="button" className="filter-panel__clear" onClick={onReset}>
              {t.common.clearFilters}
            </button>
          </p>
        )}
      </div>
    </section>
  )
}
