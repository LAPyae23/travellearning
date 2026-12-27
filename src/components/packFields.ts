export function entries(value: unknown): unknown[] {
  return Array.isArray(value)
    ? value
    : value && typeof value === 'object'
      ? Object.values(value)
      : []
}
export function field(value: unknown, ...keys: string[]): string {
  if (typeof value === 'string') return value
  const obj = value as Record<string, unknown> | undefined
  for (const key of keys) {
    const v = obj?.[key]
    if (typeof v === 'string') return v
    if (Array.isArray(v))
      return v.map((line) => field(line, 'text', 'line', 'sentence')).join(' ')
  }
  return ''
}
