const TONE_COUNT = 8

export function getInitials(name: string) {
  const words = name.trim().split(/\s+/)
  return (
    words[0].slice(0, 1) + (words.length > 1 ? words.at(-1)!.slice(0, 1) : '')
  ).toUpperCase()
}

export function getTone(name: string) {
  let hash = 0
  for (const character of name.trim()) {
    hash = (hash * 37 + character.codePointAt(0)!) % 9973
  }
  return hash % TONE_COUNT
}
