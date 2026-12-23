import { describe, expect, it } from 'vitest'
import { getInitials, getTone } from './person'

describe('name badges', () => {
  it('uses the whole name for the tone, not only the first letter', () => {
    expect(getTone('Demo Admin')).not.toBe(getTone('Demo User'))
    expect(getTone(' Demo Admin ')).toBe(getTone('Demo Admin'))
  })

  it('handles accents, one-word names and an empty name', () => {
    expect(getInitials('  Éva Mária  Őri ')).toBe('ÉŐ')
    expect(getInitials('Anna')).toBe('A')
    expect(getInitials('')).toBe('')
    expect(getTone('')).toBe(0)
  })
})
