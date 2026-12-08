import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type HoldingType } from '../db/db'
import Sheet from './Sheet'
import { useToast } from './Toast'

const presets: { name: string; nature: HoldingType['nature'] }[] = [
  { name: 'Credit card', nature: 'liability' },
  { name: 'Food card', nature: 'asset' },
  { name: 'Money lent', nature: 'asset' },
  { name: 'Money borrowed', nature: 'liability' },
]

export default function TypeSheet({
  type,
  onClose,
}: {
  type?: HoldingType
  onClose: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState(type?.name ?? '')
  const [nature, setNature] = useState<HoldingType['nature']>(type?.nature ?? 'asset')
  const [error, setError] = useState('')

  const count = useLiveQuery(
    () => (type ? db.items.where('typeId').equals(type.id).count() : 0),
    [type?.id],
    0,
  )

  const save = async () => {
    const n = name.trim()
    if (!n) return setError('Enter a name')
    if (type) {
      await db.holdingTypes.update(type.id, { name: n, nature })
    } else {
      await db.holdingTypes.add({ name: n, nature, sort: await db.holdingTypes.count() })
    }
    onClose()
  }

  const remove = async () => {
    if (!type) return
    const removed = await db.items.where('typeId').equals(type.id).toArray()
    await db.transaction('rw', db.holdingTypes, db.items, async () => {
      await db.items.where('typeId').equals(type.id).delete()
      await db.holdingTypes.delete(type.id)
    })
    onClose()
    toast.show(`${type.name} deleted`, () => {
      void db.transaction('rw', db.holdingTypes, db.items, async () => {
        await db.holdingTypes.put(type)
        await db.items.bulkPut(removed)
      })
    })
  }

  const choice = (active: boolean) =>
    `rounded-lg py-2 text-sm ${active ? 'bg-white font-medium shadow-sm' : 'text-gray-500'}`

  return (
    <Sheet title={type ? 'Edit type' : 'New type'} onClose={onClose}>
      {!type && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {presets.map((p) => (
            <button
              key={p.name}
              onClick={() => {
                setName(p.name)
                setNature(p.nature)
                setError('')
              }}
              className="shrink-0 rounded-full bg-gray-100 px-4 py-2 text-sm text-gray-700"
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      <label className="mt-4 block">
        <span className="text-xs text-gray-500">Type name</span>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          placeholder="Food card"
          className="mt-1 h-11 w-full rounded-xl bg-gray-100 px-3 text-base outline-none focus:ring-2 focus:ring-accent"
        />
      </label>

      <p className="mt-4 text-xs text-gray-500">What is it?</p>
      <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
        <button className={choice(nature === 'asset')} onClick={() => setNature('asset')}>
          Money I have
        </button>
        <button className={choice(nature === 'liability')} onClick={() => setNature('liability')}>
          Money I owe
        </button>
      </div>
      <p className="mt-2 text-xs text-gray-500">
        {nature === 'asset'
          ? 'Adds to your net worth.'
          : 'Subtracts from your net worth.'}
      </p>

      <p className="mt-2 h-5 text-sm text-red-600">{error}</p>

      <button
        onClick={save}
        className="mt-1 h-12 w-full rounded-xl bg-accent font-medium text-white"
      >
        {type ? 'Save changes' : 'Create type'}
      </button>

      {type && (
        <>
          <button onClick={remove} className="mt-3 w-full py-2 text-sm text-red-600">
            Delete type
          </button>
          {count > 0 && (
            <p className="text-center text-xs text-gray-500">
              This also deletes its {count} item{count === 1 ? '' : 's'}. You can undo right after.
            </p>
          )}
        </>
      )}
    </Sheet>
  )
}