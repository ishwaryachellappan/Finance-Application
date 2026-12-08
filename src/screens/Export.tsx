import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Check, FileSpreadsheet, Minus } from 'lucide-react'
import { db } from '../db/db'
import Sheet from '../components/Sheet'
import { useToast } from '../components/Toast'
import { saveFile } from '../lib/backup'
import { currentMonth, localISO, monthStart, nextMonth, prevMonth } from '../lib/dates'
import { buildExcelFile, inRange, type Bounds, type SheetKey } from '../lib/excel'

type Range = 'month' | 'fy' | '12m' | 'all' | 'custom'

const options: [SheetKey, string][] = [
  ['summary', 'Net worth summary'],
  ['fds', 'Fixed deposits'],
  ['funds', 'Mutual funds and SIPs'],
  ['pf', 'Provident fund'],
  ['cashloans', 'Cash and loans'],
  ['others', 'Other holdings'],
  ['expenses', 'Expenses'],
  ['income', 'Income'],
  ['budgets', 'Budgets'],
  ['goals', 'Goals'],
]

const ranges: [Range, string][] = [
  ['month', 'This month'],
  ['fy', 'This FY'],
  ['12m', 'Last 12 months'],
  ['all', 'All time'],
  ['custom', 'Custom'],
]

function addDay(iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() + 1)
  return localISO(d)
}

function boundsFor(r: Range, from: string, to: string): Bounds {
  const now = new Date()
  const m = currentMonth()
  if (r === 'month') return { start: monthStart(m), end: monthStart(nextMonth(m)) }
  if (r === 'fy') {
    const y = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
    return { start: `${y}-04-01`, end: `${y + 1}-04-01` }
  }
  if (r === '12m') {
    let p = m
    for (let i = 0; i < 11; i++) p = prevMonth(p)
    return { start: monthStart(p), end: null }
  }
  if (r === 'custom') return { start: from || null, end: to ? addDay(to) : null }
  return { start: null, end: null }
}

function Box({ state }: { state: 'on' | 'off' | 'partial' }) {
  return (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
        state === 'off' ? 'border-gray-300 bg-white' : 'border-accent bg-accent text-white'
      }`}
    >
      {state === 'on' && <Check size={14} />}
      {state === 'partial' && <Minus size={14} />}
    </span>
  )
}

export default function Export() {
  const navigate = useNavigate()
  const toast = useToast()

  const [selected, setSelected] = useState<Set<SheetKey>>(new Set(options.map(([k]) => k)))
  const [range, setRange] = useState<Range>('fy')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ file: File; sheets: number } | null>(null)

  const bounds = boundsFor(range, from, to)

  const counts = useLiveQuery(
    async () => {
      const [fds, funds, pf, cash, loans, items, exp, inc, cats, goals] = await Promise.all([
        db.fds.count(), db.funds.count(), db.pf.count(), db.cash.count(), db.loans.count(),
        db.items.count(), db.expenses.toArray(), db.incomes.toArray(), db.categories.count(),
        db.goals.count(),
      ])
      const c: Partial<Record<SheetKey, number>> = {
        fds, funds, pf, cashloans: cash + loans, others: items, budgets: cats, goals,
        expenses: exp.filter((e) => inRange(e.date, bounds)).length,
        income: inc.filter((i) => inRange(i.date, bounds)).length,
      }
      return c
    },
    [bounds.start, bounds.end],
    {} as Partial<Record<SheetKey, number>>,
  )

  const all = selected.size === options.length
  const none = selected.size === 0

  const toggle = (k: SheetKey) => {
    setError('')
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(k)) n.delete(k)
      else n.add(k)
      return n
    })
  }

  const toggleAll = () => {
    setError('')
    setSelected(all ? new Set() : new Set(options.map(([k]) => k)))
  }

  const run = async () => {
    if (none) return setError('Pick at least one item')
    if (range === 'custom' && from && to && from > to) {
      return setError('The start date is after the end date')
    }
    setBusy(true)
    setError('')
    try {
      const keys = options.map(([k]) => k).filter((k) => selected.has(k))
      setResult(await buildExcelFile(keys, bounds))
    } catch {
      setError("Couldn't create the file. Try again.")
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!result) return
    const outcome = await saveFile(result.file)
    if (outcome === 'cancelled') return
    toast.show('Export saved')
    setResult(null)
  }

  const n = selected.size

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button aria-label="Back" onClick={() => navigate(-1)} className="-ml-1 p-1">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-semibold">Export to Excel</h1>
      </div>
      <p className="-mt-2 text-sm text-gray-500">One file, one sheet per item you choose.</p>

      <button onClick={toggleAll} className="flex w-full items-center justify-between py-1">
        <span className="flex items-center gap-3 text-sm font-medium">
          <Box state={all ? 'on' : none ? 'off' : 'partial'} />
          Select all
        </span>
        <span className="text-xs text-gray-500">{n} of {options.length} selected</span>
      </button>

      <div className="rounded-2xl border border-gray-200 px-4">
        {options.map(([k, label]) => (
          <button
            key={k}
            onClick={() => toggle(k)}
            className="flex w-full items-center justify-between gap-3 border-t border-gray-100 py-3 text-left first:border-t-0"
          >
            <span className="flex items-center gap-3 text-sm">
              <Box state={selected.has(k) ? 'on' : 'off'} />
              {label}
            </span>
            <span className="text-xs text-gray-500">{counts[k] ?? ''}</span>
          </button>
        ))}
      </div>

      <div>
        <p className="mb-2 text-xs text-gray-500">Date range (Expenses and Income)</p>
        <div className="flex flex-wrap gap-2">
          {ranges.map(([r, label]) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-full px-4 py-2 text-sm ${
                range === r ? 'bg-accent text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {range === 'custom' && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[
              ['From', from, setFrom],
              ['To', to, setTo],
            ].map(([label, value, set]) => (
              <label key={label as string} className="block">
                <span className="text-xs text-gray-500">{label as string}</span>
                <input
                  type="date"
                  value={value as string}
                  onChange={(e) => (set as (v: string) => void)(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl bg-gray-100 px-3 text-base outline-none"
                />
              </label>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-500">
        The file isn't password protected. Share it only with people you trust.
      </p>
      <p className="h-5 text-sm text-red-600">{error}</p>

      <button
        onClick={run}
        className="h-12 w-full rounded-xl bg-accent font-medium text-white"
      >
        {busy ? 'Creating…' : `Export ${n} sheet${n === 1 ? '' : 's'}`}
      </button>

      {result && (
        <Sheet title="Export ready" onClose={() => setResult(null)}>
          <div className="mt-4 flex flex-col items-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700">
              <FileSpreadsheet size={22} />
            </span>
            <p className="mt-3 text-sm font-medium">{result.file.name}</p>
            <p className="text-xs text-gray-500">
              {result.sheets} sheet{result.sheets === 1 ? '' : 's'} ·{' '}
              {Math.max(Math.round(result.file.size / 1024), 1)} KB
            </p>
          </div>
          <button
            onClick={save}
            className="mt-6 h-12 w-full rounded-xl bg-accent font-medium text-white"
          >
            Save to Files or share
          </button>
          <button onClick={() => setResult(null)} className="mt-3 w-full py-2 text-sm text-gray-500">
            Done
          </button>
        </Sheet>
      )}
    </div>
  )
}