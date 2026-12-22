export function getUniqueCategories(categories: string[], language: string) {
  const unique = new Map<string, string>()

  for (const category of categories) {
    const trimmedCategory = category.trim()
    const normalizedKey = trimmedCategory.toLocaleLowerCase(language)

    if (trimmedCategory && !unique.has(normalizedKey)) {
      unique.set(normalizedKey, trimmedCategory)
    }
  }

  return Array.from(unique.values()).sort((left, right) => left.localeCompare(right, language))
}
