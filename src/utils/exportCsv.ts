export function downloadCsv(filename: string, headers: readonly string[], rows: readonly (readonly (string | number | null | undefined)[])[]): void {
  const escapeCell = (value: string | number | null | undefined): string => { const text = value == null ? '' : String(value); return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text }
  const content = `\uFEFF${[headers, ...rows].map(row => row.map(escapeCell).join(';')).join('\r\n')}`
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }))
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url)
}
