import type { ReactNode } from 'react'

export function Person({ name, children }: { name: string; children?: ReactNode }) {
  const words = name.trim().split(/\s+/)
  const initials = (
    words[0].slice(0, 1) + (words.length > 1 ? words.at(-1)!.slice(0, 1) : '')
  ).toUpperCase()
  const tone = (name.codePointAt(0) ?? 0) % 4
  return (
    <span className="person">
      <span aria-hidden="true" className={'initials tone-' + tone}>
        {initials}
      </span>
      <span className="person-copy">{children ?? name}</span>
    </span>
  )
}
