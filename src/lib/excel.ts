import { db } from '../db/db'
import { localISO } from './dates'
import { summarize } from './portfolio'

export type SheetKey =
  | 'summary' | 'fds' | 'funds' | 'pf' | 'cashloans'
  | 'others' | 'expenses' | 'income' | 'budgets' | 'goals'

export type Bounds = { start: string | null; end: string | null }

type X = typeof import('xlsx')
type Cell = string | number | null

const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const categoryLabel: Record<string, string> = {
  gold: 'Gold', large: 'Large cap', flexi: 'Flexi cap', mid: 'Mid cap',
  small: 'Small cap', liquid: 'Liquid', other: 'Other',
}
const sourceLabel: Record<string, string> = {
  salary: 'Salary', freelance: 'Freelance', interest: 'Interest', other: 'Other',
}

export const inRange = (date: string, b: Bounds) =>
  (!b.start || date >= b.start) && (!b.end || date < b.end)

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const round1 = (n: number) => Math.round(n * 10) / 10

function monthsUntil(iso: string) {
  const t = new Date(`${iso}T00:00:00`)
  const n = new Date()
  return (t.getFullYear() - n.getFullYear()) * 12 + (t.getMonth() - n.getMonth())
}

function makeSheet(XLSX: X, rows: Cell[][], widths: number[], money: number[]) {
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = widths.map((wch) => ({ wch }))
  const ref = ws['!ref']
  if (ref) {
    const range = XLSX.utils.decode_range(ref)
    for (let r = range.s.r; r <= range.e.r; r++) {
      for (const c of money) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })]
        if (cell && cell.t === 'n') cell.z = '#,##0.00'
      }
    }
  }
  return ws
}

export async function buildExcelFile(keys: SheetKey[], bounds: Bounds) {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()

  const [fds, funds, pf, cash, loans, types, items, categories, expenses, incomes, goals] =
    await Promise.all([
      db.fds.orderBy('maturityDate').toArray(),
      db.funds.toArray(),
      db.pf.toArray(),
      db.cash.toArray(),
      db.loans.toArray(),
      db.holdingTypes.orderBy('sort').toArray(),
      db.items.toArray(),
      db.categories.orderBy('sort').toArray(),
      db.expenses.toArray(),
      db.incomes.toArray(),
      db.goals.toArray(),
    ])

  const fundValue = (f: (typeof funds)[number]) => f.currentValue ?? f.invested
  const catName = new Map(categories.map((c) => [c.id, c.name]))
  const typeById = new Map(types.map((t) => [t.id, t]))

  const builders: Record<SheetKey, () => { name: string; ws: ReturnType<typeof makeSheet> }> = {
    summary: () => {
      const s = summarize(fds, funds, cash, loans, pf, types, items)
      const rows: Cell[][] = [
        ['Net worth summary', null, null],
        ['Generated on', localISO(), null],
        [null, null, null],
        ['Net worth', s.netWorth, null],
        ['Assets', s.assets, null],
        ['Liabilities', s.liabilities, null],
        [null, null, null],
        ['Allocation', 'Amount', 'Share (%)'],
        ...s.allocation.map((a): Cell[] => [a.label, a.value, round1(a.pct)]),
        [null, null, null],
        ['Debt = FDs + PF. Cash includes liquid funds.', null, null],
      ]
      return { name: 'Net worth', ws: makeSheet(XLSX, rows, [24, 16, 12], [1]) }
    },

    fds: () => {
      const rows: Cell[][] = [
        ['Bank', 'Principal', 'Rate (%)', 'Start date', 'Maturity date', 'Maturity amount'],
        ...fds.map((f): Cell[] => [
          f.bank, f.principal, f.rate, f.startDate ?? null, f.maturityDate, f.maturityAmount ?? null,
        ]),
        ['Total', sum(fds.map((f) => f.principal)), null, null, null, null],
      ]
      return { name: 'Fixed deposits', ws: makeSheet(XLSX, rows, [22, 14, 10, 12, 14, 16], [1, 5]) }
    },

    funds: () => {
      const order = Object.keys(categoryLabel)
      const sorted = [...funds].sort(
        (a, b) =>
          order.indexOf(a.category) - order.indexOf(b.category) || a.name.localeCompare(b.name),
      )
      const rows: Cell[][] = [
        ['Fund', 'Category', 'Invested', 'Current value', 'Value counted', 'Monthly SIP', 'SIP day'],
        ...sorted.map((f): Cell[] => [
          f.name, categoryLabel[f.category] ?? f.category, f.invested,
          f.currentValue ?? null, fundValue(f), f.sipAmount ?? null, f.sipDay ?? null,
        ]),
        [
          'Total', null, sum(funds.map((f) => f.invested)), null,
          sum(funds.map(fundValue)), sum(funds.map((f) => f.sipAmount ?? 0)), null,
        ],
      ]
      return { name: 'Mutual funds', ws: makeSheet(XLSX, rows, [28, 14, 14, 14, 14, 14, 9], [2, 3, 4, 5]) }
    },

    pf: () => {
      const rows: Cell[][] = [
        ['Balance', 'As of', 'Employee / month', 'Employer / month'],
        ...pf.map((p): Cell[] => [p.balance, p.asOf, p.employee ?? null, p.employer ?? null]),
      ]
      return { name: 'Provident fund', ws: makeSheet(XLSX, rows, [16, 12, 18, 18], [0, 2, 3]) }
    },

    cashloans: () => {
      const rows: Cell[][] = [
        ['Cash', null, null, null, null],
        ['Account', 'Balance', 'Updated', null, null],
        ...cash.map((c): Cell[] => [c.name, c.balance, c.updatedAt ?? null, null, null]),
        ['Total cash', sum(cash.map((c) => c.balance)), null, null, null],
        [null, null, null, null, null],
        ['Loans', null, null, null, null],
        ['Lender', 'Outstanding', 'Rate (%)', 'Monthly EMI', 'End date'],
        ...loans.map((l): Cell[] => [l.lender, l.outstanding, l.rate, l.emi, l.endDate ?? null]),
        ['Total outstanding', sum(loans.map((l) => l.outstanding)), null, null, null],
      ]
      return { name: 'Cash and loans', ws: makeSheet(XLSX, rows, [24, 16, 12, 14, 12], [1, 3]) }
    },

    others: () => {
      const sorted = [...items].sort(
        (a, b) =>
          (typeById.get(a.typeId)?.sort ?? 0) - (typeById.get(b.typeId)?.sort ?? 0) ||
          a.name.localeCompare(b.name),
      )
      const isDebt = (typeId: number) => typeById.get(typeId)?.nature === 'liability'
      const rows: Cell[][] = [
        ['Type', 'You have or owe', 'Name', 'Amount', 'Note'],
        ...sorted.map((i): Cell[] => [
          typeById.get(i.typeId)?.name ?? 'Unknown',
          isDebt(i.typeId) ? 'You owe' : 'You have',
          i.name, i.amount, i.note ?? null,
        ]),
        ['Total you have', null, null, sum(items.filter((i) => !isDebt(i.typeId)).map((i) => i.amount)), null],
        ['Total you owe', null, null, sum(items.filter((i) => isDebt(i.typeId)).map((i) => i.amount)), null],
      ]
      return { name: 'Other holdings', ws: makeSheet(XLSX, rows, [20, 16, 24, 14, 28], [3]) }
    },

    expenses: () => {
      const list = expenses
        .filter((e) => inRange(e.date, bounds))
        .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
      const rows: Cell[][] = [
        ['Date', 'Category', 'Note', 'Amount'],
        ...list.map((e): Cell[] => [e.date, catName.get(e.categoryId) ?? 'Unknown', e.note || null, e.amount]),
        ['Total', null, null, sum(list.map((e) => e.amount))],
      ]
      return { name: 'Expenses', ws: makeSheet(XLSX, rows, [12, 16, 30, 14], [3]) }
    },

    income: () => {
      const list = incomes
        .filter((i) => inRange(i.date, bounds))
        .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
      const rows: Cell[][] = [
        ['Date', 'Source', 'Note', 'Amount'],
        ...list.map((i): Cell[] => [i.date, sourceLabel[i.source] ?? i.source, i.note || null, i.amount]),
        ['Total', null, null, sum(list.map((i) => i.amount))],
      ]
      return { name: 'Income', ws: makeSheet(XLSX, rows, [12, 16, 30, 14], [3]) }
    },

    budgets: () => {
      const rows: Cell[][] = [
        ['Category', 'Monthly budget'],
        ...categories.map((c): Cell[] => [c.name, c.budget]),
        ['Total', sum(categories.map((c) => c.budget))],
      ]
      return { name: 'Budgets', ws: makeSheet(XLSX, rows, [22, 16], [1]) }
    },

    goals: () => {
      const sorted = [...goals].sort((a, b) => a.targetDate.localeCompare(b.targetDate))
      const rows: Cell[][] = [
        ['Goal', 'Target', 'Target date', 'Saved', 'Progress (%)', 'Months left', 'Monthly needed'],
        ...sorted.map((g): Cell[] => {
          const months = monthsUntil(g.targetDate)
          const needed = g.saved < g.target && months >= 1 ? (g.target - g.saved) / months : null
          return [
            g.name, g.target, g.targetDate, g.saved,
            round1(Math.min((g.saved / g.target) * 100, 100)),
            Math.max(months, 0), needed,
          ]
        }),
      ]
      return { name: 'Goals', ws: makeSheet(XLSX, rows, [24, 14, 12, 14, 12, 12, 16], [1, 3, 6]) }
    },
  }

  for (const key of keys) {
    const { name, ws } = builders[key]()
    XLSX.utils.book_append_sheet(wb, ws, name)
  }

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  return {
    file: new File([out], `MoneyMatter-${localISO()}.xlsx`, { type: MIME }),
    sheets: keys.length,
  }
}