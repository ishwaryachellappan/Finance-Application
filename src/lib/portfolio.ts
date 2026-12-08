import type { Cash, CustomItem, FD, Fund, HoldingType, Loan, PF } from '../db/db'

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const fundValue = (f: Fund) => f.currentValue ?? f.invested

export function summarize(
  fds: FD[],
  funds: Fund[],
  cash: Cash[],
  loans: Loan[],
  pf: PF[],
  types: HoldingType[] = [],
  items: CustomItem[] = [],
) {
  const nature = new Map(types.map((t) => [t.id, t.nature]))
  const customAssets = sum(items.filter((i) => nature.get(i.typeId) === 'asset').map((i) => i.amount))
  const customDebts = sum(items.filter((i) => nature.get(i.typeId) === 'liability').map((i) => i.amount))

  const debt = sum(fds.map((f) => f.principal)) + sum(pf.map((p) => p.balance))
  const gold = sum(funds.filter((f) => f.category === 'gold').map(fundValue))
  const liquid = sum(funds.filter((f) => f.category === 'liquid').map(fundValue))
  const equity = sum(
    funds.filter((f) => f.category !== 'gold' && f.category !== 'liquid').map(fundValue),
  )
  const cashTotal = sum(cash.map((c) => c.balance)) + liquid

  const assets = debt + gold + equity + cashTotal + customAssets
  const liabilities = sum(loans.map((l) => l.outstanding)) + customDebts
  const fundsTotal = gold + equity + liquid

  const buckets = [
    { label: 'Debt', value: debt },
    { label: 'Equity', value: equity },
    { label: 'Gold', value: gold },
    { label: 'Cash', value: cashTotal },
  ]
  if (customAssets > 0) buckets.push({ label: 'Other', value: customAssets })

  const allocation = buckets.map((a) => ({
    ...a,
    pct: assets > 0 ? (a.value / assets) * 100 : 0,
  }))

  return {
    assets,
    liabilities,
    netWorth: assets - liabilities,
    allocation,
    goldShareOfFunds: fundsTotal > 0 ? (gold / fundsTotal) * 100 : 0,
    isEmpty: fds.length + funds.length + cash.length + pf.length + items.length === 0,
  }
}