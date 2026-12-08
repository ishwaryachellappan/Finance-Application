import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle } from 'lucide-react'
import {
  db,
  type Cash,
  type Category,
  type CustomItem,
  type Expense,
  type FD,
  type Fund,
  type HoldingType,
  type Income,
  type Loan,
  type PF,
} from '../db/db'
import BalanceSheet from '../components/BalanceSheet'
import HoldingSheet from '../components/HoldingSheet'
import { currentMonth, monthStart, nextMonth } from '../lib/dates'
import { fmtDate, inr } from '../lib/money'
import { summarize } from '../lib/portfolio'
import { seedMyData } from '../lib/seed'

const GOLD_LIMIT = 15
const EMERGENCY_GOAL_MONTHS = 6
const STALE_DAYS = 7

const barColor: Record<string, string> = {
  Debt: 'bg-blue-600',
  Equity: 'bg-green-600',
  Gold: 'bg-amber-600',
  Cash: 'bg-gray-400',
  Other: 'bg-purple-500',
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

function daysSince(iso: string) {
  const then = new Date(`${iso}T00:00:00`).getTime()
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.max(Math.round((today - then) / 86_400_000), 0)
}

export default function Home() {
  const [adding, setAdding] = useState(false)
  const [balanceOpen, setBalanceOpen] = useState(false)

  const month = currentMonth()
  const start = monthStart(month)
  const end = monthStart(nextMonth(month))

  const fds = useLiveQuery(() => db.fds.toArray(), [], [] as FD[])
  const funds = useLiveQuery(() => db.funds.toArray(), [], [] as Fund[])
  const cash = useLiveQuery(() => db.cash.toArray(), [], [] as Cash[])
  const loans = useLiveQuery(() => db.loans.toArray(), [], [] as Loan[])
  const pf = useLiveQuery(() => db.pf.toArray(), [], [] as PF[])
  const types = useLiveQuery(() => db.holdingTypes.toArray(), [], [] as HoldingType[])
  const items = useLiveQuery(() => db.items.toArray(), [], [] as CustomItem[])
  const categories = useLiveQuery(() => db.categories.toArray(), [], [] as Category[])
  const expenses = useLiveQuery(
    () => db.expenses.where('date').between(start, end, true, false).toArray(),
    [start, end],
    [] as Expense[],
  )
  const incomes = useLiveQuery(
    () => db.incomes.where('date').between(start, end, true, false).toArray(),
    [start, end],
    [] as Income[],
  )

  const s = summarize(fds, funds, cash, loans, pf, types, items)

  const sorted = [...fds].sort((a, b) => a.maturityDate.localeCompare(b.maturityDate))
  const next = sorted[0]
  const sameDay = next ? fds.filter((f) => f.maturityDate === next.maturityDate) : []
  const sameRate = sameDay.length > 0 && sameDay.every((f) => f.rate === sameDay[0].rate)

  const spent = sum(expenses.map((e) => e.amount))
  const received = sum(incomes.map((i) => i.amount))
  const saved = received - spent
  const savingsRate = received > 0 ? Math.round((saved / received) * 100) : null

  const totalBudget = sum(categories.map((c) => c.budget))
  const expenseBasis = totalBudget > 0 ? totalBudget : spent
  const liquid = sum(
    funds.filter((f) => f.category === 'liquid').map((f) => f.currentValue ?? f.invested),
  )
  const safety = sum(fds.map((f) => f.principal)) + sum(cash.map((c) => c.balance)) + liquid
  const monthsCovered = expenseBasis > 0 ? safety / expenseBasis : 0

  const cashBalance = sum(cash.map((c) => c.balance))
  const dates = cash.map((c) => c.updatedAt).filter((d): d is string => !!d)
  const lastUpdated = dates.length > 0 ? dates.reduce((a, b) => (a > b ? a : b)) : null
  const age = lastUpdated ? daysSince(lastUpdated) : null
  const stale = age === null || age >= STALE_DAYS
  const updatedText =
    age === null
      ? 'Not updated yet'
      : age === 0
        ? 'Updated today'
        : `Updated ${age} day${age === 1 ? '' : 's'} ago`

  if (s.isEmpty) {
    return (
      <div>
        <h1 className="text-xl font-semibold">Home</h1>
        <div className="mt-16 rounded-2xl border border-gray-200 p-6 text-center">
          <h2 className="text-lg font-semibold">Add your first holding</h2>
          <p className="mt-1 text-sm text-gray-500">
            Start with an FD, a fund, or your cash balance.
          </p>
          <button
            onClick={() => setAdding(true)}
            className="mt-4 h-11 w-full rounded-xl bg-accent font-medium text-white"
          >
            Add holding
          </button>
          {import.meta.env.DEV && (
            <button onClick={seedMyData} className="mt-3 text-sm text-accent underline">
              Load my data (temporary)
            </button>
          )}
        </div>
        {adding && (
          <HoldingSheet editing={{ kind: 'fd' }} onClose={() => setAdding(false)} />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Home</h1>

      <div>
        <p className="text-xs text-gray-500">Net worth</p>
        <p className="text-4xl font-bold">{inr(s.netWorth)}</p>
        <p className="text-xs text-gray-500">
          Assets {inr(s.assets)} · Liabilities {inr(s.liabilities)}
        </p>
        {pf.length === 0 && <p className="text-xs text-gray-400">PF not added yet</p>}
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-gray-200 p-4">
        <div>
          <p className="text-xs text-gray-500">Balance today</p>
          <p className="text-2xl font-bold">{inr(cashBalance)}</p>
          <p className={`text-xs ${stale ? 'text-amber-700' : 'text-gray-500'}`}>
            {updatedText}
          </p>
        </div>
        <button
          onClick={() => setBalanceOpen(true)}
          className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-medium"
        >
          {cash.length > 0 ? 'Update' : 'Add balance'}
        </button>
      </div>

      <div className="rounded-2xl border border-gray-200 p-4">
        <p className="text-xs text-gray-500">Allocation</p>
        <div className="mt-2 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
          {s.allocation.map((a) => (
            <div key={a.label} className={barColor[a.label]} style={{ width: `${a.pct}%` }} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
          {s.allocation.map((a) => (
            <div key={a.label} className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-gray-600">
                <span className={`h-2.5 w-2.5 rounded-full ${barColor[a.label]}`} />
                {a.label}
              </span>
              <span className="font-medium">{Math.round(a.pct)}%</span>
            </div>
          ))}
        </div>
      </div>

      {s.goldShareOfFunds > GOLD_LIMIT && (
        <div className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium">
              Gold is {Math.round(s.goldShareOfFunds)}% of your funds
            </p>
            <p className="text-xs">Target is 10-15%. Send new money elsewhere.</p>
          </div>
        </div>
      )}

      {expenseBasis > 0 && (
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Emergency fund</p>
          <p className="mt-1 flex items-baseline justify-between text-lg font-semibold">
            <span>{monthsCovered.toFixed(1)} months covered</span>
            <span className="text-xs font-normal text-gray-500">
              {EMERGENCY_GOAL_MONTHS} mo goal
            </span>
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full bg-blue-600"
              style={{ width: `${Math.min((monthsCovered / EMERGENCY_GOAL_MONTHS) * 100, 100)}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-gray-500">
            FDs and cash ÷ monthly {totalBudget > 0 ? 'budget' : 'spending so far'}
          </p>
        </div>
      )}

      {next && (
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Next maturity</p>
          <p className="mt-1 text-lg font-semibold">
            {inr(sameDay.reduce((t, f) => t + f.principal, 0))}
            {sameRate ? ` at ${sameDay[0].rate}%` : ''}
          </p>
          <p className="text-sm text-gray-500">
            {sameDay.length} FD{sameDay.length > 1 ? 's' : ''} · {fmtDate(next.maturityDate)}
          </p>
        </div>
      )}

      <Link to="/money" className="block rounded-2xl border border-gray-200 p-4">
        <p className="text-xs text-gray-500">This month</p>
        <div className="mt-2 grid grid-cols-2 gap-y-3 text-sm">
          <div>
            <p className="text-gray-500">Income</p>
            <p className="text-lg font-semibold">{inr(received)}</p>
          </div>
          <div>
            <p className="text-gray-500">Spent</p>
            <p className="text-lg font-semibold">{inr(spent)}</p>
          </div>
          <div>
            <p className="text-gray-500">Saved</p>
            <p className={`text-lg font-semibold ${saved >= 0 ? 'text-green-700' : 'text-red-600'}`}>
              {inr(saved)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Savings rate</p>
            <p className="text-lg font-semibold">
              {savingsRate === null ? '–' : `${savingsRate}%`}
            </p>
          </div>
        </div>
      </Link>

      {balanceOpen && <BalanceSheet cash={cash} onClose={() => setBalanceOpen(false)} />}
    </div>
  )
}