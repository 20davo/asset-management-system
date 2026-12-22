import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { useMobile } from '../../hooks/useMobile'
import { usePanelSearch } from '../../hooks/usePanelSearch'
import type { FilterGroup } from '../../utils/listFilters'
import { type getListSort, setMergedSearchParams } from '../../utils/searchParams'
import { FilterIcon } from './FilterIcon'
import { ListSearch } from './ListSearch'
import { ViewSwitch } from './ViewSwitch'

interface FilterPanelProps {
  groups: FilterGroup[]
  filteredCount: number
  formatCount?: (count: number) => string
  sort: ReturnType<typeof getListSort>
  searchId: string
  searchPlaceholder: string
  prefix?: string
  view?: 'cards' | 'list'
}

export function FilterPanel({
  groups,
  filteredCount,
  formatCount,
  sort,
  searchId,
  searchPlaceholder,
  prefix = '',
  view,
}: FilterPanelProps) {
  const { t } = useLanguage()
  const [params, setParams] = usePanelSearch()
  const query = params.get(prefix + 'search') ?? ''
  const mobile = useMobile()
  const title = mobile ? t.common.filtersAndSort : t.common.filters
  const [open, setOpen] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const showFields = mobile && choosing
  const trigger = useRef<HTMLButtonElement>(null)
  const applied = useRef<HTMLDivElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
  const popover = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDialogElement>(null)
  const picker = useRef<HTMLButtonElement>(null)
  const total = groups.reduce((count, group) => count + group.selected.length, 0)
  const results = (formatCount ?? t.common.resultCount)(filteredCount)
  const direction = sort.direction === 'asc' ? t.common.ascending : t.common.descending
  const id = searchId + '-filters'

  function toggle(group: FilterGroup, value: string) {
    const next = group.selected.includes(value)
      ? group.selected.filter((current) => current !== value)
      : [...group.selected, value]
    setMergedSearchParams(setParams, { [group.key]: next })
  }

  function clear() {
    setMergedSearchParams(setParams, Object.fromEntries(groups.map((group) => [group.key, null])))
  }

  function close() {
    setOpen(false)
    setChoosing(false)
    trigger.current?.focus({ preventScroll: true })
  }

  function changePage(next: boolean) {
    setChoosing(next)
    requestAnimationFrame(() => {
      if (next) sheet.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
      else picker.current?.focus()
    })
  }

  useLayoutEffect(() => {
    if (!open) return
    const dialog = sheet.current
    if (dialog) {
      dialog.showModal()
      return () => dialog.close()
    }
    const panel = popover.current!
    const frame = panel.closest('dialog')
    // The fixed position keeps a user panel from cutting off the popup.
    function fit() {
      const { left, top, width } = anchor.current!.getBoundingClientRect()
      const box = frame?.getBoundingClientRect()
      const y = Math.min(top, window.innerHeight - 267)
      Object.assign(panel.style, {
        left: left + 'px',
        top: y + 'px',
        width: width + 'px',
        maxHeight: window.innerHeight - y - 12 + 'px',
        visibility: box && (top < box.top || top > box.bottom) ? 'hidden' : '',
      })
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(frame ?? document.body)
    window.addEventListener('resize', fit)
    window.addEventListener('scroll', fit, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', fit)
      window.removeEventListener('scroll', fit, true)
    }
  }, [open, mobile])

  useEffect(() => {
    if (!open || mobile) return
    function outside(event: PointerEvent) {
      const target = event.target as Node
      if (![popover, trigger, applied].some((ref) => ref.current?.contains(target))) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open, mobile])

  const content = open && (
    <>
      <div className="filter-heading">
        {showFields ? (
          <button type="button" className="sort-back" onClick={() => changePage(false)}>
            <FilterIcon name="back" />
            {t.common.sortBy}
          </button>
        ) : (
          <strong>{title}</strong>
        )}
        <button type="button" className="filter-close" aria-label={t.common.close} onClick={close}>
          <FilterIcon name="close" />
        </button>
      </div>
      {mobile && !showFields && (
        <div className="sort-line">
          <button
            type="button"
            ref={picker}
            className="sort-pick"
            aria-label={t.common.sortBy + ' ' + sort.label}
            onClick={() => changePage(true)}
          >
            <span>{t.common.sortBy}</span>
            <strong>{sort.label}</strong>
            <FilterIcon name="right" />
          </button>
          <button
            type="button"
            className="sort-flip"
            title={direction}
            aria-label={t.common.reverseSort + ' · ' + direction}
            onClick={sort.flip}
          >
            <FilterIcon name={sort.direction} />
          </button>
        </div>
      )}
      <div className="filter-scroll" key={showFields ? 'sort' : 'filters'}>
        {showFields ? (
          <div className="sort-choices" role="group" aria-label={t.common.sortBy}>
            {sort.options.map((option) => (
              <button
                type="button"
                key={option.value}
                className="sort-field"
                aria-pressed={option.value === sort.field}
                onClick={() => {
                  option.select()
                  changePage(false)
                }}
              >
                <FilterIcon name={option.value} />
                <span>{option.label}</span>
                {option.value === sort.field && <FilterIcon name="tick" />}
              </button>
            ))}
          </div>
        ) : (
          <div className="filter-groups">
            {groups.map((group) => (
              <fieldset key={group.key}>
                <legend>{group.label}</legend>
                <div className="filter-options">
                  {group.options.map(({ value, label, count, icon }) => {
                    const checked = group.selected.includes(value)
                    return (
                      <label
                        className="filter-choice"
                        key={value}
                        data-selected={checked}
                        data-kind={icon}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          value={value}
                          onChange={() => toggle(group, value)}
                        />
                        <span className="filter-box">
                          <FilterIcon name="tick" />
                        </span>
                        {icon && (
                          <span className="filter-glyph">
                            <FilterIcon name={icon} />
                          </span>
                        )}
                        <span className="filter-name">{label}</span>
                        <span className="filter-num" aria-hidden="true">
                          {count}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        )}
      </div>
      <div className="filter-bottom">
        <button
          className="filter-reset"
          type="button"
          disabled={showFields ? sort.isDefault : !total}
          onClick={showFields ? sort.reset : clear}
        >
          <FilterIcon name="reset" />
          {showFields ? t.common.resetSort : t.common.clearFilters}
        </button>
        {mobile && (
          <button className="filter-done" type="button" onClick={close}>
            <span aria-live="polite">{t.common.showResults(results)}</span>
          </button>
        )}
      </div>
    </>
  )

  return (
    <section className="section-card section-card--compact filter-panel">
      <ListSearch
        searchId={searchId}
        searchPlaceholder={searchPlaceholder}
        searchValue={query}
        onSearchChange={(value) =>
          setMergedSearchParams(setParams, { [prefix + 'search']: value.trim() ? value : null })
        }
      />
      <div className="filter-tools">
        <button
          type="button"
          ref={trigger}
          className={'filter-trigger' + (total ? ' filter-trigger--active' : '')}
          aria-label={title}
          title={title}
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => {
            setChoosing(false)
            setOpen(!open)
          }}
        >
          <FilterIcon name="filters" />
          {total > 0 && <span className="filter-count">{total}</span>}
        </button>
        {view && (
          <ViewSwitch
            value={view}
            onChange={(value) =>
              setMergedSearchParams(setParams, {
                [prefix + 'view']: value === 'cards' ? value : null,
              })
            }
          />
        )}
      </div>
      {(total > 0 || query) && (
        <div className="filter-applied" ref={applied}>
          {groups.map((group) =>
            group.options
              .filter((option) => group.selected.includes(option.value))
              .map(({ value, label }) => (
                <button
                  key={group.key + ':' + value}
                  type="button"
                  aria-label={t.common.removeFilter(label)}
                  onClick={() => toggle(group, value)}
                >
                  {label}
                  <FilterIcon name="close" />
                </button>
              )),
          )}
          {!(open && mobile) && <span aria-live="polite">{results}</span>}
          {!open && total > 0 && (
            <button type="button" className="filter-clear" onClick={clear}>
              {t.common.clearFilters}
            </button>
          )}
        </div>
      )}
      {open &&
        (mobile ? (
          <dialog
            id={id}
            ref={sheet}
            className="filter-popup"
            aria-label={showFields ? t.common.sortBy : title}
            onCancel={(e) => {
              e.preventDefault()
              if (showFields) changePage(false)
              else close()
            }}
            onClick={(e) => {
              if (
                e.target === e.currentTarget &&
                e.clientY < e.currentTarget.getBoundingClientRect().top
              )
                close()
            }}
          >
            {content}
          </dialog>
        ) : (
          <div ref={anchor} className="filter-anchor">
            <div id={id} ref={popover} className="filter-popup" role="group" aria-label={title}>
              {content}
            </div>
          </div>
        ))}
    </section>
  )
}
