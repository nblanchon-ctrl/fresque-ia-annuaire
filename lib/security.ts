// N'autorise que les liens web : bloque notamment « javascript: ».
export function safeUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  try {
    const { protocol } = new URL(url)
    return protocol === 'https:' || protocol === 'http:' ? url : undefined
  } catch {
    return undefined
  }
}

// Cellule CSV : échappe les guillemets et neutralise les formules Excel.
export function csvCell(value: unknown): string {
  const text = String(value ?? '')
  const safe = /^\s*[=+\-@]|^[\t\r\n]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}
