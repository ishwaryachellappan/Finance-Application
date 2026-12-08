import { useState } from 'react'
import { Plus } from 'lucide-react'
import { db, type Cash } from '../db/db'
import { localISO } from '../lib/dates'
import Sheet from './Sheet'

type Draft = { id?: number; name: string; balance: string }

const num = (s: string) => Number(s.replace(/,/g, ''))

export default function BalanceSheet({
  cash,
  onClose,
}: {
  cash: Cash[]
  onClose: () => void
}) {
  const [rows, setRows] = useState<Draft[]>(() =>
    cash.length > 0
      ? cash.map((c) => ({ id: c.id, name: c.name, balance: String(c.balance) }))
      : [{ name: 'Cash in hand', balance: '' }],
  )
  const [error, setError] = useState('')

  const update = (i: number, patch: Partial<Draft>) => {
    setError('')
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  }

  const save = async () => {
    const filled = rows.filter((r) => r.name.trim() || r.balance.trim())
    for (const r of filled) {
      if (!r.name.trim()) return setError('Give each account a name')
      const n = num(r.balance)
      if (!r.balance.trim() || !Number.isFinite(n) || n < 0) {
        return setError(`Enter a valid balance for ${r.name.trim()}`)
      }
    }

    const today = localISO()
    await db.transaction('rw', db.cash, async () => {
      for (const r of filled) {
        const data = { name: r.name.trim(), balance: num(r.balance), updatedAt: today }
        if (r.id != null) await db.cash.update(r.id, data)
        else await db.cash.add(data)
      }
    })
    onClose()
  }

  return (
    <Sheet title="Update balance" onClose={onClose}>
      <p className="mt-1 text-sm text-gray-500">Enter what you have in each account right now.</p>

      <div className="mt-4 space-y-3">
        {rows.map((r, i) => (
          <div key={r.id ?? `new-${i}`} className="flex gap-2">
            <input
              value={r.name}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder="Account name"
              className="h-11 min-w-0 flex-1 rounded-xl bg-gray-100 px-3 text-base outline-none focus:ring-2 focus:ring-accent"
            />
            <div className="flex h-11 w-36 items-center rounded-xl bg-gray-100 px-3">
              <span className="text-gray-500">₹</span>
              <input
                value={r.balance}
                inputMode="decimal"
                onChange={(e) => update(i, { balance: e.target.value })}
                placeholder="0"
                className="ml-1 w-full bg-transparent text-base outline-none"
              />
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => setRows((rs) => [...rs, { name: '', balance: '' }])}
        className="mt-3 flex items-center gap-1 py-2 text-sm text-accent"
      >
        <Plus size={16} />
        Add account
      </button>

      <p className="mt-1 h-5 text-sm text-red-600">{error}</p>

      <button
        onClick={save}
        className="mt-2 h-12 w-full rounded-xl bg-accent font-medium text-white"
      >
        Save balance
      </button>
    </Sheet>
  )
}