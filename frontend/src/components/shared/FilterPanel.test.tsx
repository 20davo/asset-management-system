import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation, useSearchParams } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider, useLanguage } from '../../context/LanguageContext'
import { en } from '../../locales/en'
import { filterCheckouts } from '../../utils/listFilters'
import { getListSort } from '../../utils/searchParams'
import { FilterPanel } from './FilterPanel'

const items = ['Monitor', 'Phone', 'MONITOR'].map((category, index) => ({
  id: index,
  checkedOutAt: '2025-01-01',
  dueAt: index === 2 ? '2099-01-01' : '2025-01-02',
  returnedAt: null,
  note: null,
  user: { id: 1, name: 'Alex', email: 'alex@example.org' },
  equipment: {
    id: index,
    name: 'Test ' + index,
    category,
    serialNumber: String(index),
    imageUrl: null,
    status: 'CheckedOut' as const,
  },
}))

function Example() {
  const { language, t } = useLanguage()
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const sort = getListSort<'asset' | 'dueAt'>(
    params,
    setParams,
    { asset: 'Asset name', dueAt: 'Due date' },
    'dueAt',
    'asc',
    'current-',
  )
  const { results, groups } = filterCheckouts(items, params, language, t, 'active', 'current-')
  return (
    <>
      <FilterPanel
        groups={groups}
        filteredCount={results.length}
        sort={sort}
        prefix="current-"
        view="cards"
        searchId="search"
        searchPlaceholder="Search assets"
      />
      <output>
        {location.search} {location.state?.from}
      </output>
    </>
  )
}

function setup(mobile = false, search = '') {
  vi.stubGlobal('matchMedia', () => ({
    matches: mobile,
    addEventListener() {},
    removeEventListener() {},
  }))
  // jsdom does not implement ResizeObserver.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  render(
    <MemoryRouter initialEntries={[{ pathname: '/', search, state: { from: 'users' } }]}>
      <LanguageProvider routeLanguage="en">
        <Example />
      </LanguageProvider>
    </MemoryRouter>,
  )
  const trigger = screen.getByRole('button', { name: mobile ? 'Filters and sorting' : 'Filters' })
  fireEvent.click(trigger)
  return trigger
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('FilterPanel', () => {
  it('keeps returned status filters separate from the active list', () => {
    const params = new URLSearchParams(
      'current-warning=overdue&history-status=Available&history-status=Maintenance&history-category=monitor',
    )
    const returned = items.map((item, index) => ({
      ...item,
      returnedAt: '2025-01-03',
      equipment: {
        ...item.equipment,
        status: (['Available', 'CheckedOut', 'Maintenance'] as const)[index],
      },
    }))
    const { groups, results } = filterCheckouts(returned, params, 'en', en, 'history', 'history-')
    expect(results.map((item) => item.id)).toEqual([0, 2])
    expect(groups.map((group) => group.key)).toEqual(['history-category', 'history-status'])
    expect(groups[1].selected).toEqual(['Available', 'Maintenance'])
    expect(groups[1].options.map((option) => option.count)).toEqual([1, 0, 1])
  })

  it('ignores unknown values and only uses deadline filters on active assignments', () => {
    const params = new URLSearchParams('warning=overdue&category=missing')
    expect(filterCheckouts(items, params, 'en', en, 'all').results).toHaveLength(3)
    expect(filterCheckouts(items, params, 'en', en, 'active').results).toHaveLength(2)
  })

  it('combines categories and warnings, counts each group and keeps the list state', () => {
    const trigger = setup(
      false,
      '?current-search=Test&current-category=monitor&current-view=cards&history-sort=dueAt',
    )
    const checkbox = (name: string) => screen.getByRole('checkbox', { name })
    expect(screen.queryByText('Sort by')).not.toBeInTheDocument()
    expect(checkbox('Monitor')).toBeChecked()
    expect(checkbox('Overdue').closest('label')).toHaveTextContent('1')
    fireEvent.click(checkbox('Phone'))
    expect(checkbox('Overdue').closest('label')).toHaveTextContent('2')
    fireEvent.click(checkbox('Overdue'))
    expect(checkbox('Monitor').closest('label')).toHaveTextContent('1')
    expect(screen.getByText('2 results')).toBeVisible()
    fireEvent.click(checkbox('No warning'))
    expect(screen.getByText('3 results')).toBeVisible()
    expect(within(trigger).getByText('4')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent(
      'current-warning=overdue&current-warning=none',
    )
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Remove filter Phone' }))
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.pointerDown(document.body)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Phone' }))
    fireEvent.click(trigger)
    expect(checkbox('Phone')).not.toBeChecked()
    expect(checkbox('Monitor')).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByRole('status')).toHaveTextContent(
      '?current-search=Test&current-view=cards&history-sort=dueAt users',
    )
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0)
  })

  it('consumes Escape before it closes an outer panel and returns focus', () => {
    const outer = vi.fn()
    window.addEventListener('keydown', outer)
    try {
      const trigger = setup()
      const option = screen.getByRole('checkbox', { name: 'Monitor' })
      option.focus()
      fireEvent.keyDown(option, { key: 'Escape' })
      expect(trigger).toHaveFocus()
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(outer).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener('keydown', outer)
    }
  })

  it('shows the mobile field picker and direction, then resets only the sort', () => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
    setup(true, '?current-warning=overdue')
    const button = (name: string) => screen.getByRole('button', { name })
    expect(screen.getByRole('dialog')).toBeVisible()
    fireEvent.click(screen.getByTitle('Ascending'))
    expect(screen.getByTitle('Descending')).toBeVisible()
    fireEvent.click(button('Sort by Due date'))
    expect(button('Due date')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button('Asset name'))
    expect(screen.getByRole('status')).toHaveTextContent('current-sort=asset&current-dir=desc')
    fireEvent.click(button('Sort by Asset name'))
    fireEvent.click(button('Reset sort'))
    expect(button('Due date')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button('Sort by'))
    expect(screen.getByTitle('Ascending')).toBeVisible()
    expect(screen.getByRole('checkbox', { name: 'Overdue' })).toBeChecked()
    fireEvent.click(button('Show 2 results'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
