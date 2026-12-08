import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { db, type Category, type Expense, type Income } from '../db/db'
import AddSheet, { type EntryEditing } from '../components/AddSheet'
import BudgetsSheet from '../components/BudgetsSheet'
import {
  currentMonth, daysLeftInMonth, monthLabel, monthStart, nextMonth, prevMonth, sameMonth, shortDate,
} from '../lib/dates'
import { inr } from '../lib/money'

type Tab = 'expenses' | 'income'

const sourceLabel: Record<Income['source'], string> = {
  salary: 'Salary', freelance: 'Freelance', interest: 'Interest', other: 'Other',
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const card = 'rounded-2xl border border-gray-200 px-4'

function barClass(ratio: number) {
  if (ratio > 1) return 'bg-red-600'
  if (ratio > 0.9) return 'bg-amber-500'
  return 'bg-blue-600'
}

export default function Money() {
  const [tab, setTab] = useState<Tab>('expenses')
  const [month, setMonth] = useState(currentMonth)
  const [editing, setEditing] = useState<EntryEditing | null>(null)
  const [budgetsOpen, setBudgetsOpen] = useState(false)

  const start = monthStart(month)
  const end = monthStart(nextMonth(month))

  const categories = useLiveQuery(
    () => db.categories.orderBy('sort').toArray(),
    [],
    [] as Category[],
  )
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

  const isCurrent = sameMonth(month, currentMonth())
  const catName = new Map(categories.map((c) => [c.id, c.name]))
  const spent = sum(expenses.map((e) => e.amount))
  const totalBudget = sum(categories.map((c) => c.budget))
  const received = sum(incomes.map((i) => i.amount))

  const byDate = <T extends { date: string; id: number }>(list: T[]) =>
    [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Money</h1>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
        {(['expenses', 'income'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg py-2 text-sm capitalize ${
              tab === t ? 'bg-white font-medium shadow-sm' : 'text-gray-500'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <button aria-label="Previous month" className="p-2" onClick={() => setMonth(prevMonth(month))}>
          <ChevronLeft size={20} />
        </button>
        <span className="text-sm font-medium">{monthLabel(month)}</span>
        <button aria-label="Next month" className="p-2" onClick={() => setMonth(nextMonth(month))}>
          <ChevronRight size={20} />
        </button>
      </div>

      {tab === 'expenses' && (
        <>
          <div className="rounded-2xl border border-gray-200 p-4">
            {totalBudget > 0 ? (
              <>
                <p className="text-lg font-semibold">
                  Spent {inr(spent)} of {inr(totalBudget)} budget
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full ${barClass(spent / totalBudget)}`}
                    style={{ width: `${Math.min((spent / totalBudget) * 100, 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  {spent <= totalBudget
                    ? `${inr(totalBudget - spent)} left`
                    : `${inr(spent - totalBudget)} over budget`}
                  {isCurrent && ` · ${daysLeftInMonth()} days to go`}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-semibold">Spent {inr(spent)}</p>
                <p className="mt-1 text-xs text-gray-500">No budget set yet.</p>
              </>
            )}
          </div>

          {expenses.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 p-6 text-center">
              <h2 className="text-lg font-semibold">Track your first expense</h2>
              <p className="mt-1 text-sm text-gray-500">Tap + to add one.</p>
            </div>
          ) : (
            <>
              <div className={card}>
                {categories.map((c) => {
                  const cs = sum(expenses.filter((e) => e.categoryId === c.id).map((e) => e.amount))
                  const ratio = c.budget > 0 ? cs / c.budget : 0
                  return (
                    <div key={c.id} className="border-t border-gray-100 py-3 first:border-t-0">
                      <div className="flex justify-between text-sm">
                        <span>{c.name}</span>
                        <span className={ratio > 1 ? 'font-medium text-red-600' : ''}>
                          {inr(cs)}
                          {c.budget > 0 && ` / ${inr(c.budget)}`}
                        </span>
                      </div>
                      {c.budget > 0 && (
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className={`h-full ${barClass(ratio)}`}
                            style={{ width: `${Math.min(ratio * 100, 100)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <p className="text-xs text-gray-500">Recent expenses</p>
              <div className={card}>
                {byDate(expenses).map((e) => (
                  <button
                    key={e.id}
                    onClick={() => setEditing({ kind: 'expense', item: e })}
                    className="flex w-full items-center justify-between gap-3 border-t border-gray-100 py-3 text-left first:border-t-0"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {e.note || catName.get(e.categoryId) || 'Other'}
                      </span>
                      <span className="block text-xs text-gray-500">
                        {shortDate(e.date)} · {catName.get(e.categoryId) ?? 'Other'}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold">{inr(e.amount)}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          <button
            onClick={() => setBudgetsOpen(true)}
            className="w-full py-2 text-sm text-accent"
          >
            Set budgets
          </button>
        </>
      )}

      {tab === 'income' && (
        <>
          <div className="rounded-2xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500">Received</p>
            <p className="text-2xl font-bold">{inr(received)}</p>
          </div>

          {incomes.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 p-6 text-center">
              <h2 className="text-lg font-semibold">No income this month</h2>
              <p className="mt-1 text-sm text-gray-500">Tap + and choose Income.</p>
            </div>
          ) : (
            <div className={card}>
              {byDate(incomes).map((i) => (
                <button
                  key={i.id}
                  onClick={() => setEditing({ kind: 'income', item: i })}
                  className="flex w-full items-center justify-between gap-3 border-t border-gray-100 py-3 text-left first:border-t-0"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {i.note || sourceLabel[i.source]}
                    </span>
                    <span className="block text-xs text-gray-500">
                      {shortDate(i.date)} · {sourceLabel[i.source]}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-green-700">
                    {inr(i.amount)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {editing && (
        <AddSheet
          key={`${editing.kind}-${editing.item.id}`}
          editing={editing}
          onClose={() => setEditing(null)}
        />
      )}
      {budgetsOpen && (
        <BudgetsSheet categories={categories} onClose={() => setBudgetsOpen(false)} />
      )}
    </div>
  )
}