import type { Cash, FD, Fund, Loan, PF } from '../db/db'

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const fundValue = (f: Fund) => f.currentValue ?? f.invested

export function summarize(fds: FD[], funds: Fund[], cash: Cash[], loans: Loan[], pf: PF[]) {
  const debt = sum(fds.map((f) => f.principal)) + sum(pf.map((p) => p.balance))
  const gold = sum(funds.filter((f) => f.category === 'gold').map(fundValue))
  const liquid = sum(funds.filter((f) => f.category === 'liquid').map(fundValue))
  const equity = sum(
    funds.filter((f) => f.category !== 'gold' && f.category !== 'liquid').map(fundValue),
  )
  const cashTotal = sum(cash.map((c) => c.balance)) + liquid

  const assets = debt + gold + equity + cashTotal
  const liabilities = sum(loans.map((l) => l.outstanding))
  const fundsTotal = gold + equity + liquid

  const allocation = [
    { label: 'Debt', value: debt },
    { label: 'Equity', value: equity },
    { label: 'Gold', value: gold },
    { label: 'Cash', value: cashTotal },
  ].map((a) => ({ ...a, pct: assets > 0 ? (a.value / assets) * 100 : 0 }))

  return {
    assets,
    liabilities,
    netWorth: assets - liabilities,
    allocation,
    goldShareOfFunds: fundsTotal > 0 ? (gold / fundsTotal) * 100 : 0,
    isEmpty: fds.length + funds.length + cash.length + pf.length === 0,
  }
}