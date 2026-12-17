import { fireEvent, render, screen, within, cleanup } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '../../context/LanguageContext'
import { FilterPanel } from './FilterPanel'
import { WarningFilterSelect } from './WarningFilterSelect'

afterEach(cleanup)

function Example({ withFilters = true }: { withFilters?: boolean }) {
  const [category, setCategory] = useState('all')
  return (
    <LanguageProvider>
      <FilterPanel
        filteredCount={category === 'all' ? 2 : 1}
        totalCount={2}
        active={category !== 'all'}
        filterCount={Number(category !== 'all')}
        layout="inventory"
        searchId="search"
        searchPlaceholder="Search assets"
        searchValue=""
        onSearchChange={() => {}}
        onReset={() => setCategory('all')}
      >
        {withFilters && (
          <label>
            Category
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              <option value="Monitor">Monitor</option>
            </select>
          </label>
        )}
      </FilterPanel>
    </LanguageProvider>
  )
}

describe('FilterPanel', () => {
  it('lets the user switch directly between the four warning levels', () => {
    const change = vi.fn()
    render(
      <LanguageProvider>
        <WarningFilterSelect id="warnings" value="dueSoon" onChange={change} />
      </LanguageProvider>,
    )
    const options = within(screen.getByRole('group', { name: 'Warning' }))
    expect(options.getAllByRole('radio')).toHaveLength(4)
    expect(options.getByRole('radio', { name: 'Due soon' })).toBeChecked()
    fireEvent.click(options.getByText('Overdue'))
    expect(change).toHaveBeenLastCalledWith('overdue')
    fireEvent.click(options.getByText('No warning'))
    expect(change).toHaveBeenLastCalledWith('none')
    fireEvent.click(options.getByText('All'))
    expect(change).toHaveBeenLastCalledWith('all')
  })

  it('keeps the selection and active count when the panel is closed and reopened', () => {
    render(<Example />)
    const trigger = screen.getByRole('button', { name: 'Filters' })
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    fireEvent.click(trigger)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Monitor' } })
    expect(within(trigger).getByText('1')).toBeVisible()
    fireEvent.pointerDown(document.body)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(trigger)
    expect(screen.getByRole('combobox')).toHaveValue('Monitor')
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByRole('combobox')).toHaveValue('all')
    expect(within(trigger).queryByText('1')).not.toBeInTheDocument()
  })

  it('returns focus to the trigger and consumes Escape before it closes an outer panel', () => {
    render(<Example />)
    const outer = vi.fn()
    window.addEventListener('keydown', outer)
    try {
      const trigger = screen.getByRole('button', { name: 'Filters' })
      fireEvent.click(trigger)
      screen.getByRole('combobox').focus()
      fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
      expect(trigger).toHaveFocus()
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(outer).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener('keydown', outer)
    }
  })

  it('does not show an empty filter button on a list without extra filters', () => {
    render(<Example withFilters={false} />)
    expect(screen.queryByRole('button', { name: 'Filters' })).not.toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeVisible()
  })
})
