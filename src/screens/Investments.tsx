import { useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, Plus } from 'lucide-react'
import {
  db,
  type Cash,
  type CustomItem,
  type FD,
  type Fund,
  type HoldingType,
  type Loan,
  type PF,
} from '../db/db'
import HoldingSheet, { type Editing } from '../components/HoldingSheet'
import TypeSheet from '../components/TypeSheet'
import { fmtDate, inr } from '../lib/money'

type Tab = 'fds' | 'funds' | 'pf' | 'other'

const tabs: [Tab, string][] = [
  ['fds', 'FDs'], ['funds', 'Funds'], ['pf', 'PF'], ['other', 'Other'],
]

const groups: [Fund['category'], string][] = [
  ['gold', 'Gold'], ['large', 'Large cap'], ['flexi', 'Flexi cap'], ['mid', 'Mid cap'],
  ['small', 'Small cap'], ['liquid', 'Liquid'], ['other', 'Other'],
]

const fundValue = (f: Fund) => f.currentValue ?? f.invested
const daysLeft = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

function Row({
  title, sub, right, onClick,
}: { title: string; sub?: string; right?: ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 border-t border-gray-100 py-3 text-left first:border-t-0"
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{title}</span>
        {sub && <span className="block text-xs text-gray-500">{sub}</span>}
      </span>
      <span className="shrink-0 text-sm font-semibold">{right}</span>
    </button>
  )
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="mt-3 flex w-full items-center justify-center gap-1 py-2 text-sm text-accent"
    >
      <Plus size={16} />
      {label}
    </button>
  )
}

function Summary({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  )
}

const card = 'rounded-2xl border border-gray-200 px-4'

export default function Investments() {
  const [tab, setTab] = useState<Tab>('fds')
  const [editing, setEditing] = useState<Editing | null>(null)
  const [typeEditing, setTypeEditing] = useState<HoldingType | 'new' | null>(null)

  const fds = useLiveQuery(() => db.fds.orderBy('maturityDate').toArray(), [], [] as FD[])
  const funds = useLiveQuery(() => db.funds.toArray(), [], [] as Fund[])
  const pf = useLiveQuery(() => db.pf.toArray(), [], [] as PF[])
  const cash = useLiveQuery(() => db.cash.toArray(), [], [] as Cash[])
  const loans = useLiveQuery(() => db.loans.toArray(), [], [] as Loan[])
  const types = useLiveQuery(
    () => db.holdingTypes.orderBy('sort').toArray(),
    [],
    [] as HoldingType[],
  )
  const items = useLiveQuery(() => db.items.toArray(), [], [] as CustomItem[])

  const fundsTotal = sum(funds.map(fundValue))
  const goldShare =
    fundsTotal > 0
      ? (sum(funds.filter((f) => f.category === 'gold').map(fundValue)) / fundsTotal) * 100
      : 0

  const pfRecord = pf[0]

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Investments</h1>

      <div className="grid grid-cols-4 gap-1 rounded-xl bg-gray-100 p-1">
        {tabs.map(([t, label]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg py-2 text-sm ${
              tab === t ? 'bg-white font-medium shadow-sm' : 'text-gray-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'fds' && (
        <>
          <Summary
            label="Fixed deposits"
            value={inr(sum(fds.map((f) => f.principal)))}
            sub={`${fds.length} FD${fds.length === 1 ? '' : 's'}`}
          />
          {fds.length > 0 && (
            <div className={card}>
              {fds.map((f) => (
                <Row
                  key={f.id}
                  title={f.bank}
                  sub={`${inr(f.principal)} · ${f.rate}% · ${fmtDate(f.maturityDate)}`}
                  right={`${Math.max(daysLeft(f.maturityDate), 0)}d left`}
                  onClick={() => setEditing({ kind: 'fd', item: f })}
                />
              ))}
            </div>
          )}
          <AddButton label="Add FD" onClick={() => setEditing({ kind: 'fd' })} />
        </>
      )}

      {tab === 'funds' && (
        <>
          <Summary
            label="Mutual funds"
            value={inr(fundsTotal)}
            sub={`${funds.length} fund${funds.length === 1 ? '' : 's'}`}
          />
          {groups.map(([cat, label]) => {
            const list = funds.filter((f) => f.category === cat)
            if (list.length === 0) return null
            return (
              <div key={cat}>
                <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
                  <span>{label}</span>
                  {cat === 'gold' && goldShare > 15 && (
                    <span className="flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-amber-900">
                      <AlertTriangle size={12} />
                      Gold {Math.round(goldShare)}%
                    </span>
                  )}
                </div>
                <div className={card}>
                  {list.map((f) => (
                    <Row
                      key={f.id}
                      title={f.name}
                      sub={
                        f.sipAmount
                          ? `SIP ${inr(f.sipAmount)}${f.sipDay ? ` on day ${f.sipDay}` : ''}`
                          : undefined
                      }
                      right={inr(fundValue(f))}
                      onClick={() => setEditing({ kind: 'fund', item: f })}
                    />
                  ))}
                </div>
              </div>
            )
          })}
          <AddButton label="Add fund" onClick={() => setEditing({ kind: 'fund' })} />
        </>
      )}

      {tab === 'pf' && (
        <>
          {pfRecord ? (
            <div className="rounded-2xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Provident fund</p>
              <p className="text-3xl font-bold">{inr(pfRecord.balance)}</p>
              <p className="text-xs text-gray-500">Balance as of {fmtDate(pfRecord.asOf)}</p>
              {(pfRecord.employee != null || pfRecord.employer != null) && (
                <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
                  {pfRecord.employee != null && (
                    <p className="flex justify-between">
                      <span className="text-gray-500">Employee</span>
                      <span>{inr(pfRecord.employee)}/month</span>
                    </p>
                  )}
                  {pfRecord.employer != null && (
                    <p className="flex justify-between">
                      <span className="text-gray-500">Employer</span>
                      <span>{inr(pfRecord.employer)}/month</span>
                    </p>
                  )}
                </div>
              )}
              <button
                onClick={() => setEditing({ kind: 'pf', item: pfRecord })}
                className="mt-4 h-11 w-full rounded-xl bg-accent font-medium text-white"
              >
                Update balance
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Provident fund</p>
              <p className="text-3xl font-bold">₹0</p>
              <p className="text-xs text-gray-500">Add your EPF balance</p>
              <button
                onClick={() => setEditing({ kind: 'pf' })}
                className="mt-4 h-11 w-full rounded-xl bg-accent font-medium text-white"
              >
                Add balance
              </button>
            </div>
          )}
          <p className="text-xs text-gray-500">
            Check your EPF passbook for the latest balance.
          </p>
        </>
      )}

      {tab === 'other' && (
        <>
          <div>
            <p className="mb-1 text-xs text-gray-500">Cash</p>
            {cash.length > 0 && (
              <div className={card}>
                {cash.map((c) => (
                  <Row
                    key={c.id}
                    title={c.name}
                    right={inr(c.balance)}
                    onClick={() => setEditing({ kind: 'cash', item: c })}
                  />
                ))}
              </div>
            )}
            <AddButton label="Add cash" onClick={() => setEditing({ kind: 'cash' })} />
          </div>

          <div>
            <p className="mb-1 text-xs text-gray-500">Loans</p>
            {loans.length > 0 && (
              <div className={card}>
                {loans.map((l) => (
                  <Row
                    key={l.id}
                    title={l.lender}
                    sub={`${l.rate}% · EMI ${inr(l.emi)}`}
                    right={inr(l.outstanding)}
                    onClick={() => setEditing({ kind: 'loan', item: l })}
                  />
                ))}
              </div>
            )}
            <AddButton label="Add loan" onClick={() => setEditing({ kind: 'loan' })} />
          </div>

          {types.map((t) => {
            const list = items.filter((i) => i.typeId === t.id)
            return (
              <div key={t.id}>
                <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
                  <span>
                    {t.name} · {t.nature === 'liability' ? 'you owe' : 'you have'}
                  </span>
                  <button className="text-accent" onClick={() => setTypeEditing(t)}>
                    Edit type
                  </button>
                </div>
                {list.length > 0 && (
                  <div className={card}>
                    {list.map((i) => (
                      <Row
                        key={i.id}
                        title={i.name}
                        sub={i.note}
                        right={inr(i.amount)}
                        onClick={() => setEditing({ kind: 'item', item: i })}
                      />
                    ))}
                  </div>
                )}
                <AddButton
                  label={`Add ${t.name}`}
                  onClick={() => setEditing({ kind: 'item', typeId: t.id })}
                />
              </div>
            )
          })}

          <button
            onClick={() => setTypeEditing('new')}
            className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-gray-300 py-3 text-sm text-accent"
          >
            <Plus size={16} />
            New type
          </button>
        </>
      )}

      {editing && (
        <HoldingSheet
          key={`${editing.kind}-${editing.item?.id ?? 'new'}-${editing.kind === 'item' ? (editing.typeId ?? '') : ''}`}
          editing={editing}
          onClose={() => setEditing(null)}
        />
      )}

      {typeEditing && (
        <TypeSheet
          key={typeEditing === 'new' ? 'new' : typeEditing.id}
          type={typeEditing === 'new' ? undefined : typeEditing}
          onClose={() => setTypeEditing(null)}
        />
      )}
    </div>
  )
}