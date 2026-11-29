const gradients = [
  ['#eef4ff', '#2563eb'],
  ['#ecfdf5', '#059669'],
  ['#fff7ed', '#ea580c'],
  ['#f5f3ff', '#7c3aed'],
  ['#fdf2f8', '#db2777'],
  ['#ecfeff', '#0891b2']
]

export function appTheme(key: string): { background: string; color: string } {
  const hash = Array.from(key).reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const [background, color] = gradients[hash % gradients.length]
  return { background, color }
}

export function initials(name: string): string {
  return name.trim().slice(0, 1).toUpperCase() || 'U'
}
