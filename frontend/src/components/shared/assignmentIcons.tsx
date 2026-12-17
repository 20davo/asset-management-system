import type { ReactNode } from 'react'

function icon(children: ReactNode) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const outIcon = icon(
  <>
    <path d="M5 11 11 5" />
    <path d="M6 5h5v5" />
  </>,
)

const dueIcon = icon(
  <>
    <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
    <path d="M2.5 6.5h11" />
    <path d="M5.5 2v3M10.5 2v3" />
  </>,
)

const returnedIcon = icon(
  <>
    <path d="M11 5 5 11" />
    <path d="M10 11H5V6" />
  </>,
)

export const assignmentIcons = { checkedOutAt: outIcon, dueAt: dueIcon, returnedAt: returnedIcon }
