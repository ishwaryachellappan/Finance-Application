import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Delete } from 'lucide-react'
import { db, type Category, type Expense, type Income } from '../db/db'
import { localISO } from '../lib/dates'
import Sheet from './Sheet'
import { useToast } from './Toast'

export type EntryEditing =
  | { kind: 'expense'; item: Expense }
  | { kind: 'income'; item: Income }

const sources: [Income['source'], string][] = [
  ['salary', 'Salary'],
  ['freelance', 'Freelance'],
  ['interest', 'Interest'],
  ['other', 'Other'],
]

const field =
  'h-11 rounded-xl bg-gray-100 px-3 text-base outline-none focus:ring-2 focus:ring-accent'

export default function AddSheet({
  editing,
  onClose,
  onHolding,
}: {
  editing?: EntryEditing
  onClose: () => void
  onHolding?: () => void
}) {
  const toast = useToast()
  const categories = useLiveQuery(
    () => db.categories.orderBy('sort').toArray(),
    [],
    [] as Category[],
  )

  const item = editing?.item
  const [mode, setMode] = useState<'expense' | 'income'>(editing?.kind ?? 'expense')
  const [amount, setAmount] = useState(item ? String(item.amount) : '')
  const [categoryId, setCategoryId] = useState<number | null>(
    editing?.kind === 'expense' ? editing.item.categoryId : null,
  )
  const [source, setSource] = useState<Income['source']>(
    editing?.kind === 'income' ? editing.item.source : 'salary',
  )
  const [date, setDate] = useState(item ? item.date : localISO())
  const [note, setNote] = useState(item?.note ?? '')
  const [error, setError] = useState('')

  const selectedCat = categoryId ?? categories[0]?.id

  const press = (d: string) => {
    setError('')
    setAmount((a) => {
      if (d === '.') return a.includes('.') ? a : a === '' ? '0.' : a + '.'
      if (a === '0') return d
      const dec = a.split('.')[1]
      if (dec !== undefined && dec.length >= 2) return a
      if (a.replace('.', '').length >= 9) return a
      return a + d
    })
  }

  const [whole, dec] = amount.split('.')
  const shown =
    (whole ? Number(whole).toLocaleString('en-IN') : '0') + (dec !== undefined ? `.${dec}` : '')

  const save = async () => {
    const n = Number(amount)
    if (!Number.isFinite(n) || n <= 0) return setError('Enter an amount')
    if (!date) return setError('Pick a date')

    if (mode === 'expense') {
      if (selectedCat == null) return setError('Pick a category')
      const data = { amount: n, categoryId: selectedCat, date, note: note.trim() }
      if (editing?.kind === 'expense') await db.expenses.put({ ...data, id: editing.item.id })
      else await db.expenses.add(data)
    } else {
      const data = { amount: n, source, date, note: note.trim() }
      if (editing?.kind === 'income') await db.incomes.put({ ...data, id: editing.item.id })
      else await db.incomes.add(data)
    }
    onClose()
  }

  const remove = async () => {
    if (!editing) return
    onClose()
    if (editing.kind === 'expense') {
      const it = editing.item
      await db.expenses.delete(it.id)
      toast.show('Expense deleted', () => {
        void db.expenses.put(it)
      })
    } else {
      const it = editing.item
      await db.incomes.delete(it.id)
      toast.show('Income deleted', () => {
        void db.incomes.put(it)
      })
    }
  }

  const title = editing ? (editing.kind === 'expense' ? 'Edit expense' : 'Edit income') : 'Add'
  const keyClass = 'h-12 rounded-xl bg-gray-100 text-xl font-medium active:bg-gray-200'

  return (
    <Sheet title={title} onClose={onClose}>
      {!editing && (
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">
          {(['expense', 'income', 'holding'] as const).map((t) => (
            <button
              key={t}
              onClick={() => (t === 'holding' ? onHolding?.() : setMode(t))}
              className={`rounded-lg py-2 text-sm capitalize ${
                mode === t ? 'bg-white font-medium shadow-sm' : 'text-gray-500'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <p className="mt-4 text-center text-4xl font-bold">₹{shown}</p>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {mode === 'expense'
          ? categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryId(c.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm ${
                  selectedCat === c.id ? 'bg-accent text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                {c.name}
              </button>
            ))
          : sources.map(([v, label]) => (
              <button
                key={v}
                onClick={() => setSource(v)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm ${
                  source === v ? 'bg-accent text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={`${field} w-40 shrink-0`}
        />
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note"
          className={`${field} min-w-0 flex-1`}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map((d) => (
          <button key={d} className={keyClass} onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button
          aria-label="Delete"
          className="flex h-12 items-center justify-center text-gray-500"
          onClick={() => setAmount((a) => a.slice(0, -1))}
        >
          <Delete size={22} />
        </button>
      </div>

      <p className="mt-2 h-5 text-sm text-red-600">{error}</p>

      <button
        onClick={save}
        className="mt-1 h-12 w-full rounded-xl bg-accent font-medium text-white"
      >
        {editing ? 'Save changes' : mode === 'expense' ? 'Save expense' : 'Save income'}
      </button>
      {editing && (
        <button onClick={remove} className="mt-3 w-full py-2 text-sm text-red-600">
          Delete {editing.kind}
        </button>
      )}
    </Sheet>
  )
}