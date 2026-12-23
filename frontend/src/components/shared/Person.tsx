import type { ReactNode } from 'react'
import { getInitials, getTone } from '../../utils/person'

export function Person({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <span className="person">
      <span aria-hidden="true" className={'initials tone-' + getTone(name)}>
        {getInitials(name)}
      </span>
      <span className="person-copy">{children ?? name}</span>
    </span>
  )
}
