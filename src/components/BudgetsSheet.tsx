import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { db, type Category } from '../db/db'
import { inr } from '../lib/money'
import Sheet from './Sheet'

type Draft = { id?: number; name: string; budget: string }

const num = (s: string) => Number(s.replace(/,/g, '')) || 0

export default function BudgetsSheet({
  categories,
  onClose,
}: {
  categories: Category[]
  onClose: () => void
}) {
  const [rows, setRows] = useState<Draft[]>(() =>
    categories.map((c) => ({ id: c.id, name: c.name, budget: c.budget ? String(c.budget) : '' })),
  )

  const total = rows.reduce((t, r) => t + num(r.budget), 0)
  const update = (i: number, patch: Partial<Draft>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)))

  const save = async () => {
    const clean = rows.filter((r) => r.name.trim())
    if (clean.length === 0) return

    await db.transaction('rw', db.categories, db.expenses, async () => {
      const ids: number[] = []
      for (let i = 0; i < clean.length; i++) {
        const r = clean[i]
        const data = { name: r.name.trim(), budget: num(r.budget), sort: i }
        if (r.id != null) {
          await db.categories.update(r.id, data)
          ids.push(r.id)
        } else {
          ids.push((await db.categories.add(data)) as number)
        }
      }

      const otherIdx = clean.findIndex((r) => r.name.trim().toLowerCase() === 'other')
      const fallback = ids[otherIdx >= 0 ? otherIdx : 0]

      for (const c of categories) {
        if (ids.includes(c.id)) continue
        await db.expenses.where('categoryId').equals(c.id).modify({ categoryId: fallback })
        await db.categories.delete(c.id)
      }
    })
    onClose()
  }

  return (
    <Sheet title="Budgets" onClose={onClose}>
      <p className="mt-1 text-sm text-gray-500">Monthly total {inr(total)}</p>

      <div className="mt-4 space-y-2">
        {rows.map((r, i) => (
          <div key={r.id ?? `new-${i}`} className="flex items-center gap-2">
            <input
              value={r.name}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder="Category"
              className="h-11 min-w-0 flex-1 rounded-xl bg-gray-100 px-3 text-base outline-none"
            />
            <div className="flex h-11 w-32 items-center rounded-xl bg-gray-100 px-3">
              <span className="text-gray-500">₹</span>
              <input
                value={r.budget}
                inputMode="numeric"
                onChange={(e) => update(i, { budget: e.target.value })}
                placeholder="0"
                className="ml-1 w-full bg-transparent text-base outline-none"
              />
            </div>
            <button
              aria-label={`Delete ${r.name || 'category'}`}
              disabled={rows.length <= 1}
              onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
              className="p-2 text-gray-400 disabled:opacity-30"
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={() => setRows((rs) => [...rs, { name: '', budget: '' }])}
        className="mt-3 flex items-center gap-1 py-2 text-sm text-accent"
      >
        <Plus size={16} />
        Add category
      </button>

      <p className="mt-1 text-xs text-gray-500">
        Deleting a category moves its expenses to Other.
      </p>

      <button
        onClick={save}
        className="mt-4 h-12 w-full rounded-xl bg-accent font-medium text-white"
      >
        Save budgets
      </button>
    </Sheet>
  )
}