import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { db, type Goal } from '../db/db'
import GoalSheet, { monthsUntil } from '../components/GoalSheet'
import { EMERGENCY_GOAL_MONTHS, useEmergencyFund } from '../lib/emergency'
import { fmtDate, inr } from '../lib/money'

function neededText(g: Goal) {
  if (g.saved >= g.target) return 'Goal reached'
  const months = monthsUntil(g.targetDate)
  if (months < 1) return 'Target date has passed'
  return `${inr((g.target - g.saved) / months)} / month needed`
}

export default function Goals() {
  const [editing, setEditing] = useState<Goal | 'new' | null>(null)
  const goals = useLiveQuery(() => db.goals.toArray(), [], [] as Goal[])
  const ef = useEmergencyFund()

  const sorted = [...goals].sort((a, b) => a.targetDate.localeCompare(b.targetDate))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Goals</h1>
        <button
          aria-label="New goal"
          onClick={() => setEditing('new')}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-accent"
        >
          <Plus size={20} />
        </button>
      </div>

      <div className="rounded-2xl border border-gray-200 p-4">
        <p className="text-xs text-gray-500">Emergency fund</p>
        {ef.basis > 0 ? (
          <>
            <p className="mt-1 text-lg font-semibold">
              {ef.monthsCovered.toFixed(1)} of {EMERGENCY_GOAL_MONTHS} months
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full bg-blue-600"
                style={{ width: `${Math.min((ef.monthsCovered / EMERGENCY_GOAL_MONTHS) * 100, 100)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {ef.shortfall > 0 ? `${inr(ef.shortfall)} more to go` : "You're covered"} · based on
              your {ef.usesBudget ? 'monthly budget' : "this month's spending"}
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-gray-500">
            Set a monthly budget or add an expense on Money to see this.
          </p>
        )}
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-center">
          <h2 className="text-lg font-semibold">Set your first goal</h2>
          <p className="mt-1 text-sm text-gray-500">
            A trip, a down payment, anything with a target and a date.
          </p>
          <button
            onClick={() => setEditing('new')}
            className="mt-4 h-11 w-full rounded-xl bg-accent font-medium text-white"
          >
            New goal
          </button>
        </div>
      ) : (
        sorted.map((g) => {
          const pct = Math.min(Math.round((g.saved / g.target) * 100), 100)
          return (
            <button
              key={g.id}
              onClick={() => setEditing(g)}
              className="block w-full rounded-2xl border border-gray-200 p-4 text-left"
            >
              <p className="font-medium">{g.name}</p>
              <p className="text-xs text-gray-500">
                Target {inr(g.target)} · {fmtDate(g.targetDate)}
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full bg-green-600" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-xs">
                <span className="font-medium text-green-700">{pct}%</span>
                <span className="text-gray-500">{neededText(g)}</span>
              </div>
            </button>
          )
        })
      )}

      {editing && (
        <GoalSheet
          key={editing === 'new' ? 'new' : editing.id}
          goal={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}