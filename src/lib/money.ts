export function inr(n: number) {
  const a = Math.abs(n)
  const s = n < 0 ? '-' : ''
  if (a >= 10_000_000) return `${s}₹${(a / 10_000_000).toFixed(2)}Cr`
  if (a >= 100_000) return `${s}₹${(a / 100_000).toFixed(2)}L`
  if (a >= 1_000) return `${s}₹${(a / 1_000).toFixed(1)}k`
  return `${s}₹${Math.round(a)}`
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}