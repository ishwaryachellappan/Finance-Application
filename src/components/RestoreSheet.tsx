import { useState, type ChangeEvent } from 'react'
import { AlertTriangle, Upload } from 'lucide-react'
import { describeBackup, parseBackup, restoreBackup, type Parsed } from '../lib/backup'
import Sheet from './Sheet'
import { useToast } from './Toast'

export default function RestoreSheet({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const [parsed, setParsed] = useState<Parsed | null>(null)
  const [error, setError] = useState('')

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 20_000_000) {
      setParsed(null)
      return setError('That file is too large to be a backup.')
    }
    try {
      setParsed(parseBackup(await f.text()))
      setError('')
    } catch (err) {
      setParsed(null)
      setError(err instanceof Error ? err.message : "Couldn't read that file.")
    }
  }

  const confirm = async () => {
    if (!parsed) return
    try {
      await restoreBackup(parsed)
      toast.show('Backup restored')
      onClose()
    } catch {
      setError("Restore failed. Your current data wasn't changed.")
    }
  }

  const when = parsed?.exportedAt
    ? new Date(parsed.exportedAt).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : null

  return (
    <Sheet title="Restore from backup" onClose={onClose}>
      <label className="mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-300 p-6 text-center">
        <Upload size={22} className="text-accent" />
        <span className="text-sm font-medium">Choose a backup file</span>
        <span className="text-xs text-gray-500">A .json file from Export backup</span>
        <input type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
      </label>

      <div className="mt-3 flex gap-3 rounded-2xl bg-amber-50 p-4 text-amber-900">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
        <p className="text-sm">Restoring replaces everything currently in the app.</p>
      </div>

      {parsed && (
        <p className="mt-3 text-sm text-gray-600">
          Backup{when ? ` from ${when}` : ''} · {describeBackup(parsed)}
        </p>
      )}

      <p className="mt-2 min-h-5 text-sm text-red-600">{error}</p>

      {parsed && (
        <button
          onClick={confirm}
          className="mt-2 h-12 w-full rounded-xl bg-red-600 font-medium text-white"
        >
          Replace my data
        </button>
      )}
      <button onClick={onClose} className="mt-3 w-full py-2 text-sm text-gray-500">
        Cancel
      </button>
    </Sheet>
  )
}