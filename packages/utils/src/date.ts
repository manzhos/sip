export function formatDate(date: Date, locale = 'ru-RU'): string {
  return date.toLocaleDateString(locale)
}

export function formatDateTime(date: Date, locale = 'ru-RU'): string {
  return date.toLocaleString(locale)
}
