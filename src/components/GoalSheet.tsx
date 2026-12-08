import { useState } from 'react'
import { db, type Goal } from '../db/db'
import { inr } from '../lib/money'
import Sheet from './Sheet'
import { useToast } from './Toast'

const num = (s: string) => Number(s.replace(/,/g, ''))

export function monthsUntil(iso: string) {
  const t = new Date(`${iso}T00:00:00`)
  const n = new Date()
  return (t.getFullYear() - n.getFullYear()) * 12 + (t.getMonth() - n.getMonth())
}

const field =
  'mt-1 h-11 w-full rounded-xl bg-gray-100 px-3 text-base outline-none focus:ring-2 focus:ring-accent'

export default function GoalSheet({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const toast = useToast()
  const [name, setName] = useState(goal?.name ?? '')
  const [target, setTarget] = useState(goal ? String(goal.target) : '')
  const [date, setDate] = useState(goal?.targetDate ?? '')
  const [saved, setSaved] = useState(goal ? String(goal.saved) : '')
  const [error, setError] = useState('')

  const t = num(target)
  const s = saved.trim() ? num(saved) : 0
  const months = date ? monthsUntil(date) : 0
  const preview =
    Number.isFinite(t) && t > s && months >= 1
      ? `You need ${inr((t - s) / months)} a month to reach this.`
      : null

  const save = async () => {
    if (!name.trim()) return setError('Enter a goal name')
    if (!target.trim() || !Number.isFinite(t) || t <= 0) return setError('Enter a target amount')
    if (!date) return setError('Pick a target date')
    if (!Number.isFinite(s) || s < 0) return setError("Amount saved isn't a valid number")

    const data = { name: name.trim(), target: t, targetDate: date, saved: s }
    if (goal) await db.goals.put({ ...data, id: goal.id })
    else await db.goals.add(data)
    onClose()
  }

  const remove = async () => {
    if (!goal) return
    await db.goals.delete(goal.id)
    onClose()
    toast.show('Goal deleted', () => {
      void db.goals.put(goal)
    })
  }

  return (
    <Sheet title={goal ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="text-xs text-gray-500">Goal name</span>
          <input
            className={field}
            value={name}
            placeholder="Europe trip"
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-gray-500">Target amount</span>
            <input
              className={field}
              inputMode="decimal"
              value={target}
              onChange={(e) => {
                setTarget(e.target.value)
                setError('')
              }}
            />
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">Target date</span>
            <input
              className={field}
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                setError('')
              }}
            />
          </label>
        </div>
        <label className="block">
          <span className="text-xs text-gray-500">Amount saved so far</span>
          <input
            className={field}
            inputMode="decimal"
            value={saved}
            placeholder="0"
            onChange={(e) => {
              setSaved(e.target.value)
              setError('')
            }}
          />
        </label>
      </div>

      <p className="mt-3 text-sm text-gray-500">{preview ?? ' '}</p>
      <p className="h-5 text-sm text-red-600">{error}</p>

      <button
        onClick={save}
        className="mt-2 h-12 w-full rounded-xl bg-accent font-medium text-white"
      >
        {goal ? 'Save changes' : 'Save goal'}
      </button>
      {goal && (
        <button onClick={remove} className="mt-3 w-full py-2 text-sm text-red-600">
          Delete goal
        </button>
      )}
    </Sheet>
  )
}