export type Month = { y: number; m: number }

const pad = (n: number) => String(n).padStart(2, '0')

export function localISO(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const currentMonth = (): Month => {
  const d = new Date()
  return { y: d.getFullYear(), m: d.getMonth() }
}

export const monthStart = ({ y, m }: Month) => `${y}-${pad(m + 1)}-01`

export const nextMonth = ({ y, m }: Month): Month =>
  m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }

export const prevMonth = ({ y, m }: Month): Month =>
  m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }

export const sameMonth = (a: Month, b: Month) => a.y === b.y && a.m === b.m

export const monthLabel = ({ y, m }: Month) =>
  new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

export function daysLeftInMonth() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate()
}

export const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })