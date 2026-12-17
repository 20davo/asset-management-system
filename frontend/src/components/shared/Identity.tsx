import type { ReactNode } from 'react'
import { Person } from './Person'

export function Identity({
  name,
  email,
  role,
  action,
}: {
  name: string
  email: string
  role: string
  action?: ReactNode
}) {
  return (
    <header className="account-identity">
      <Person name={name}>
        <strong>{name}</strong>
        <span className="account-role">{role}</span>
        <span className="account-email">{email}</span>
      </Person>
      {action}
    </header>
  )
}
