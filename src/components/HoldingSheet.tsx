import { useState } from 'react'
import { db, type Cash, type FD, type Fund, type Loan, type PF } from '../db/db'
import Sheet from './Sheet'
import { useToast } from './Toast'

export type Editing =
  | { kind: 'fd'; item?: FD }
  | { kind: 'fund'; item?: Fund }
  | { kind: 'pf'; item?: PF }
  | { kind: 'cash'; item?: Cash }
  | { kind: 'loan'; item?: Loan }

type Kind = Editing['kind']
type Spec = { key: string; label: string; type: 'text' | 'number' | 'date' | 'select'; optional?: boolean }

const kinds: [Kind, string][] = [
  ['fd', 'FD'],
  ['fund', 'Mutual fund'],
  ['pf', 'PF'],
  ['cash', 'Cash'],
  ['loan', 'Loan'],
]

const tables: Record<Kind, string> = {
  fd: 'fds', fund: 'funds', pf: 'pf', cash: 'cash', loan: 'loans',
}

const categories: [string, string][] = [
  ['gold', 'Gold'], ['large', 'Large cap'], ['flexi', 'Flexi cap'], ['mid', 'Mid cap'],
  ['small', 'Small cap'], ['liquid', 'Liquid'], ['other', 'Other'],
]

const specs: Record<Kind, Spec[]> = {
  fd: [
    { key: 'bank', label: 'Bank name', type: 'text' },
    { key: 'principal', label: 'Principal amount', type: 'number' },
    { key: 'rate', label: 'Interest rate (%)', type: 'number' },
    { key: 'startDate', label: 'Start date', type: 'date', optional: true },
    { key: 'maturityDate', label: 'Maturity date', type: 'date' },
    { key: 'maturityAmount', label: 'Maturity amount (from your FD receipt)', type: 'number', optional: true },
  ],
  fund: [
    { key: 'name', label: 'Fund name', type: 'text' },
    { key: 'category', label: 'Category', type: 'select' },
    { key: 'invested', label: 'Amount invested', type: 'number' },
    { key: 'currentValue', label: 'Current value (optional)', type: 'number', optional: true },
    { key: 'sipAmount', label: 'Monthly SIP amount (optional)', type: 'number', optional: true },
    { key: 'sipDay', label: 'SIP date (day of month)', type: 'number', optional: true },
  ],
  pf: [
    { key: 'balance', label: 'Current EPF balance', type: 'number' },
    { key: 'asOf', label: 'Balance as of', type: 'date' },
    { key: 'employee', label: 'Employee contribution per month', type: 'number', optional: true },
    { key: 'employer', label: 'Employer contribution per month', type: 'number', optional: true },
  ],
  cash: [
    { key: 'name', label: 'Account name', type: 'text' },
    { key: 'balance', label: 'Current balance', type: 'number' },
  ],
  loan: [
    { key: 'lender', label: 'Lender', type: 'text' },
    { key: 'outstanding', label: 'Outstanding amount', type: 'number' },
    { key: 'rate', label: 'Interest rate (%)', type: 'number' },
    { key: 'emi', label: 'Monthly EMI', type: 'number' },
    { key: 'endDate', label: 'End date', type: 'date', optional: true },
  ],
}

const today = () => new Date().toISOString().slice(0, 10)
const num = (s: string) => Number(s.replace(/,/g, ''))

function initialValues(kind: Kind, item?: Record<string, unknown>) {
  const v: Record<string, string> = {}
  for (const s of specs[kind]) v[s.key] = item?.[s.key] != null ? String(item[s.key]) : ''
  if (!item) {
    if (kind === 'pf') v.asOf = today()
    if (kind === 'fund') v.category = 'large'
  }
  return v
}

const input =
  'mt-1 h-11 w-full rounded-xl bg-gray-100 px-3 text-base outline-none focus:ring-2 focus:ring-accent'

export default function HoldingSheet({
  editing,
  onClose,
}: {
  editing: Editing
  onClose: () => void
}) {
  const toast = useToast()
  const item = editing.item as unknown as Record<string, unknown> | undefined
  const [kind, setKind] = useState<Kind>(editing.kind)
  const [values, setValues] = useState(() => initialValues(editing.kind, item))
  const [error, setError] = useState('')

  const pick = (k: Kind) => {
    setKind(k)
    setValues(initialValues(k))
    setError('')
  }

  const save = async () => {
    const out: Record<string, unknown> = {}
    for (const s of specs[kind]) {
      const raw = (values[s.key] ?? '').trim()
      if (!raw) {
        if (s.optional) continue
        return setError(`Enter ${s.label.toLowerCase()}`)
      }
      if (s.type === 'number') {
        const n = num(raw)
        if (!Number.isFinite(n) || n < 0) return setError(`${s.label} isn't a valid number`)
        out[s.key] = n
      } else {
        out[s.key] = raw
      }
    }

    const table = db.table(tables[kind])
    if (item) {
      await table.put({ ...out, id: item.id })
    } else if (kind === 'pf') {
      const existing = await db.pf.toCollection().first()
      if (existing) await table.put({ ...out, id: existing.id })
      else await table.add(out)
    } else {
      await table.add(out)
    }
    onClose()
  }

   const remove = async () => {
    if (!item) return
    const table = db.table(tables[kind])
    const id = item.id as number
    await table.delete(id)
    onClose()
    toast.show('Deleted', () => {
      void table.put(item)
    })
  }

  return (
    <Sheet title={item ? 'Edit holding' : 'Add holding'} onClose={onClose}>
      {!item && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {kinds.map(([k, label]) => (
            <button
              key={k}
              onClick={() => pick(k)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm ${
                kind === k ? 'bg-accent text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 space-y-3">
        {specs[kind].map((s) => (
          <label key={s.key} className="block">
            <span className="text-xs text-gray-500">{s.label}</span>
            {s.type === 'select' ? (
              <select
                className={input}
                value={values[s.key]}
                onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
              >
                {categories.map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            ) : (
              <input
                className={input}
                type={s.type === 'date' ? 'date' : 'text'}
                inputMode={s.type === 'number' ? 'decimal' : undefined}
                value={values[s.key]}
                onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
              />
            )}
          </label>
        ))}
      </div>

      <p className="mt-3 h-5 text-sm text-red-600">{error}</p>

      <button
        onClick={save}
        className="mt-2 h-12 w-full rounded-xl bg-accent font-medium text-white"
      >
        {item ? 'Save changes' : 'Save'}
      </button>
      {item && (
        <button onClick={remove} className="mt-3 w-full py-2 text-sm text-red-600">
          Delete
        </button>
      )}
    </Sheet>
  )
}