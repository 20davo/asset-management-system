import type { SetURLSearchParams } from 'react-router-dom'

export function getEnumSearchParam<T extends string>(
  searchParams: URLSearchParams,
  key: string,
  allowedValues: readonly T[],
  fallbackValue: T,
) {
  const value = searchParams.get(key)

  if (value && allowedValues.includes(value as T)) {
    return value as T
  }

  return fallbackValue
}

export function getTextSearchParam(searchParams: URLSearchParams, key: string) {
  return searchParams.get(key) ?? ''
}

export function setMergedSearchParams(
  setSearchParams: SetURLSearchParams,
  updates: Record<string, string | string[] | null | undefined>,
) {
  setSearchParams(
    (previous) => {
      const next = new URLSearchParams(previous)

      Object.entries(updates).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          next.delete(key)
          for (const option of value) next.append(key, option)
          return
        }
        if (!value) {
          next.delete(key)
          return
        }

        next.set(key, value)
      })

      return next
    },
    { replace: true },
  )
}

type Direction = 'asc' | 'desc'

export function getListSort<T extends string>(
  params: URLSearchParams,
  setParams: SetURLSearchParams,
  labels: Record<T, string>,
  defaultField: T,
  defaultDirection: Direction,
  prefix = '',
) {
  const fields = Object.keys(labels) as T[]
  const field = getEnumSearchParam(params, prefix + 'sort', fields, defaultField)
  const direction = getEnumSearchParam(
    params,
    prefix + 'dir',
    ['asc', 'desc'] as const,
    defaultDirection,
  )

  function change(next: T, dir: Direction) {
    setMergedSearchParams(setParams, {
      [prefix + 'sort']: next,
      [prefix + 'dir']: dir,
      ...(next === 'recorded' || next === 'due'
        ? { date: next === 'recorded' ? 'recorded' : null }
        : {}),
    })
  }
  return {
    field,
    direction,
    label: labels[field],
    options: fields.map((value) => ({
      value,
      label: labels[value],
      select: () => change(value, direction),
    })),
    flip: () => change(field, direction === 'asc' ? 'desc' : 'asc'),
    isDefault: field === defaultField && direction === defaultDirection,
    reset: () => change(defaultField, defaultDirection),
    toggle(next: T) {
      const initial = next === 'checkedOutAt' ? 'desc' : 'asc'
      change(next, next === field ? (direction === 'asc' ? 'desc' : 'asc') : initial)
    },
  }
}
