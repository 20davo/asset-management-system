import type { Language } from '../context/LanguageContext'
import type { copy } from '../locales/copy'
import type { CheckoutItem } from '../types/checkout'
import { getCheckoutWarning } from './checkoutDeadlines'
import { matchesCheckoutSearch } from './checkoutList'
import { getStatusLabel } from './labels'
import { getUniqueCategories } from './categories'

type Copy = (typeof copy)[Language]
type Option = { value: string; label: string; icon?: 'overdue' | 'dueSoon' | 'none' }

export interface FilterGroup {
  key: string
  label: string
  selected: string[]
  options: (Option & { count: number })[]
}

interface Definition<T> {
  key: string
  label: string
  options: Option[]
  value: (item: T) => string
  normalize?: (value: string) => string
}

export function filterList<T>(items: T[], params: URLSearchParams, definitions: Definition<T>[]) {
  const groups = definitions.map(({ key, label, options, value, normalize = (v: string) => v }) => {
    const requested = new Set(params.getAll(key).map(normalize))
    const selected = options
      .filter((option) => requested.has(normalize(option.value)))
      .map((option) => option.value)
    const keys = new Set(selected.map(normalize))
    const counts = new Map<string, number>()
    return { key, label, selected, options, counts, normalize, keys, value }
  })

  const results = items.filter((item) => {
    const values = groups.map((group) => group.normalize(group.value(item)))
    const matches = groups.map(({ keys }, i) => !keys.size || keys.has(values[i]))
    // Count each option with the other groups applied.
    groups.forEach(({ counts }, i) => {
      if (matches.every((match, j) => i === j || match)) {
        counts.set(values[i], (counts.get(values[i]) ?? 0) + 1)
      }
    })
    return matches.every(Boolean)
  })

  const filters: FilterGroup[] = groups.map(
    ({ key, label, selected, options, counts, normalize }) => ({
      key,
      label,
      selected,
      options: options.map((option) => ({
        ...option,
        count: counts.get(normalize(option.value)) ?? 0,
      })),
    }),
  )
  return { results, groups: filters }
}

export function categoryFilter<T>(
  categories: string[],
  language: Language,
  t: Copy,
  value: (item: T) => string,
  prefix = '',
): Definition<T> {
  return {
    key: prefix + 'category',
    label: t.inventory.categoryFilterLabel,
    options: categories.map((value) => ({ value, label: value })),
    value,
    normalize: (category) => category.trim().toLocaleLowerCase(language),
  }
}

export function warningFilter<T>(
  t: Copy,
  dueAt: (item: T) => string | null,
  prefix = '',
): Definition<T> {
  return {
    key: prefix + 'warning',
    label: t.inventory.dueDate,
    options: [
      { value: 'overdue', label: t.common.warningOverdue, icon: 'overdue' },
      { value: 'dueSoon', label: t.common.warningDueSoon, icon: 'dueSoon' },
      { value: 'none', label: t.common.noWarning, icon: 'none' },
    ],
    value: (item) => getCheckoutWarning(dueAt(item), null) ?? 'none',
  }
}

export function filterCheckouts(
  items: CheckoutItem[],
  params: URLSearchParams,
  language: Language,
  t: Copy,
  mode: 'active' | 'history' | 'all',
  prefix = '',
) {
  const categories = getUniqueCategories(
    items.map((item) => item.equipment.category),
    language,
  )
  const groups: Definition<CheckoutItem>[] = [
    categoryFilter<CheckoutItem>(
      categories,
      language,
      t,
      (item) => item.equipment.category,
      prefix,
    ),
  ]
  if (mode === 'active') groups.push(warningFilter(t, (item) => item.dueAt, prefix))
  if (mode === 'history')
    groups.push({
      key: prefix + 'status',
      label: t.common.status,
      options: ['Available', 'CheckedOut', 'Maintenance'].map((value) => ({
        value,
        label: getStatusLabel(value, language),
      })),
      value: (item) => item.equipment.status,
    })
  const query = params.get(prefix + 'search') ?? ''
  return filterList(
    items.filter((item) => matchesCheckoutSearch(item, query)),
    params,
    groups,
  )
}
