const paths = {
  filters: 'M3 6h18M6 12h12M9 18h6',
  close: 'M6 6l12 12M18 6 6 18',
  tick: 'm4 12 5 5L20 6',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  overdue: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5m0 4v.1',
  dueSoon: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  none: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-13 0 3 3 5-6',
  asset: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  serial: 'M5 9h15M4 15h15M10 4 7 20M17 4l-3 16',
  status: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',
  assignee: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 20a8 6 0 0 1 16 0',
  due: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4M16 3v4M8 15h3',
  recorded: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  right: 'm9 6 6 6-6 6',
  back: 'm14 6-6 6 6 6',
  asc: 'M6 20V4m-4 4 4-4 4 4M13 6h2m-2 6h5m-5 6h8',
  desc: 'M6 4v16m-4-4 4 4 4-4M13 6h8m-8 6h5m-5 6h2',
}

const sortIcons: Record<string, keyof typeof paths> = {
  user: 'assignee',
  checkedOutAt: 'recorded',
  dueAt: 'due',
  returnedAt: 'none',
}

export function FilterIcon({ name }: { name: string }) {
  const key = sortIcons[name] ?? name
  const size = ['filters', 'close', 'overdue', 'dueSoon', 'none', 'reset'].includes(name) ? 17 : 18
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[key as keyof typeof paths]} />
    </svg>
  )
}
