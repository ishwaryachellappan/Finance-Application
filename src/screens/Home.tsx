import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle } from 'lucide-react'
import { db, type Cash, type FD, type Fund, type Loan, type PF } from '../db/db'
import HoldingSheet from '../components/HoldingSheet'
import { fmtDate, inr } from '../lib/money'
import { summarize } from '../lib/portfolio'
import { seedMyData } from '../lib/seed'

const GOLD_LIMIT = 15

const barColor: Record<string, string> = {
  Debt: 'bg-blue-600',
  Equity: 'bg-green-600',
  Gold: 'bg-amber-600',
  Cash: 'bg-gray-400',
}

export default function Home() {
  const [adding, setAdding] = useState(false)

  const fds = useLiveQuery(() => db.fds.toArray(), [], [] as FD[])
  const funds = useLiveQuery(() => db.funds.toArray(), [], [] as Fund[])
  const cash = useLiveQuery(() => db.cash.toArray(), [], [] as Cash[])
  const loans = useLiveQuery(() => db.loans.toArray(), [], [] as Loan[])
  const pf = useLiveQuery(() => db.pf.toArray(), [], [] as PF[])

  const s = summarize(fds, funds, cash, loans, pf)

  const sorted = [...fds].sort((a, b) => a.maturityDate.localeCompare(b.maturityDate))
  const next = sorted[0]
  const sameDay = next ? fds.filter((f) => f.maturityDate === next.maturityDate) : []
  const sameRate = sameDay.length > 0 && sameDay.every((f) => f.rate === sameDay[0].rate)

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
            <button
              onClick={seedMyData}
              className="mt-3 text-sm text-accent underline"
            >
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

      <div className="rounded-2xl border border-gray-200 p-4">
        <p className="text-xs text-gray-500">Allocation</p>
        <div className="mt-2 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
          {s.allocation.map((a) => (
            <div
              key={a.label}
              className={barColor[a.label]}
              style={{ width: `${a.pct}%` }}
            />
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
    </div>
  )
}