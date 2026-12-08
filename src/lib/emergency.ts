import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Cash, type Category, type Expense, type FD, type Fund } from '../db/db'
import { currentMonth, monthStart, nextMonth } from './dates'

export const EMERGENCY_GOAL_MONTHS = 6

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export function useEmergencyFund() {
  const m = currentMonth()
  const start = monthStart(m)
  const end = monthStart(nextMonth(m))

  const fds = useLiveQuery(() => db.fds.toArray(), [], [] as FD[])
  const cash = useLiveQuery(() => db.cash.toArray(), [], [] as Cash[])
  const funds = useLiveQuery(() => db.funds.toArray(), [], [] as Fund[])
  const categories = useLiveQuery(() => db.categories.toArray(), [], [] as Category[])
  const expenses = useLiveQuery(
    () => db.expenses.where('date').between(start, end, true, false).toArray(),
    [start, end],
    [] as Expense[],
  )

  const budget = sum(categories.map((c) => c.budget))
  const basis = budget > 0 ? budget : sum(expenses.map((e) => e.amount))
  const liquid = sum(
    funds.filter((f) => f.category === 'liquid').map((f) => f.currentValue ?? f.invested),
  )
  const safety = sum(fds.map((f) => f.principal)) + sum(cash.map((c) => c.balance)) + liquid

  return {
    safety,
    basis,
    usesBudget: budget > 0,
    monthsCovered: basis > 0 ? safety / basis : 0,
    shortfall: Math.max(basis * EMERGENCY_GOAL_MONTHS - safety, 0),
  }
}