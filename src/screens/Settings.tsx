import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ChevronRight, Download, FileSpreadsheet, Lock, Trash2, Upload } from 'lucide-react'
import { db } from '../db/db'
import { setSetting } from '../lib/settings'
import BackupSheet from '../components/BackupSheet'
import ChangePinSheet from '../components/ChangePinSheet'
import RestoreSheet from '../components/RestoreSheet'
import Sheet from '../components/Sheet'

type Dialog = 'backup' | 'restore' | 'pin' | 'erase' | null

const slabs = [0, 5, 10, 15, 20, 25, 30]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs text-gray-500">{title}</p>
      <div className="rounded-2xl border border-gray-200 px-4">{children}</div>
    </div>
  )
}

function Row({
  icon, title, sub, subWarn, danger, onClick,
}: {
  icon: ReactNode
  title: string
  sub?: string
  subWarn?: boolean
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 border-t border-gray-100 py-3 text-left first:border-t-0"
    >
      <span className={danger ? 'text-red-600' : 'text-gray-500'}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm ${danger ? 'text-red-600' : 'font-medium'}`}>{title}</span>
        {sub && (
          <span className={`block text-xs ${subWarn ? 'text-amber-700' : 'text-gray-500'}`}>
            {sub}
          </span>
        )}
      </span>
      {!danger && <ChevronRight size={16} className="text-gray-400" />}
    </button>
  )
}

export default function Settings() {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<Dialog>(null)

  const lastBackup = useLiveQuery(async () => (await db.settings.get('lastBackup'))?.value as
    | string
    | undefined)
  const slabSetting = useLiveQuery(async () => (await db.settings.get('taxSlab'))?.value as
    | number
    | undefined)
  const slab = slabSetting ?? 15

  const days =
    lastBackup != null
      ? Math.floor((Date.now() - new Date(lastBackup).getTime()) / 86_400_000)
      : null
  const backupText =
    days === null
      ? 'Last backup: never'
      : days <= 0
        ? 'Last backup: today'
        : `Last backup: ${days} day${days === 1 ? '' : 's'} ago`
  const backupWarn = days === null || days >= 30

  const erase = async () => {
    await db.delete()
    window.location.assign('/')
  }

  const close = () => setDialog(null)

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <button aria-label="Back" onClick={() => navigate(-1)} className="-ml-1 p-1">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-semibold">Settings</h1>
      </div>


      <Section title="Your data">

                <Row
          icon={<FileSpreadsheet size={20} />}
          title="Export to Excel"
          sub="Choose what to include"
          onClick={() => navigate('/export')}
        />
        
        <Row
          icon={<Download size={20} />}
          title="Export backup"
          sub={backupText}
          subWarn={backupWarn}
          onClick={() => setDialog('backup')}
        />
        <Row
          icon={<Upload size={20} />}
          title="Restore from backup"
          onClick={() => setDialog('restore')}
        />
        <Row
          icon={<Trash2 size={20} />}
          title="Erase all data"
          danger
          onClick={() => setDialog('erase')}
        />
      </Section>

      <Section title="Security">
        <Row icon={<Lock size={20} />} title="Change PIN" onClick={() => setDialog('pin')} />
      </Section>

      <Section title="Preferences">
        <label className="flex items-center justify-between py-3 text-sm">
          <span className="font-medium">Tax slab</span>
          <select
            value={slab}
            onChange={(e) => void setSetting('taxSlab', Number(e.target.value))}
            className="rounded-lg bg-gray-100 px-3 py-1.5 text-base"
          >
            {slabs.map((s) => (
              <option key={s} value={s}>{s}%</option>
            ))}
          </select>
        </label>
      </Section>

      <p className="pt-2 text-center text-xs text-gray-400">
        All data is stored on this phone only.
      </p>

      {dialog === 'backup' && <BackupSheet onClose={close} />}
      {dialog === 'restore' && <RestoreSheet onClose={close} />}
      {dialog === 'pin' && <ChangePinSheet onClose={close} />}
      {dialog === 'erase' && (
        <Sheet title="Erase all data?" onClose={close}>
          <p className="mt-3 text-sm text-gray-600">
            This deletes everything in the app, including your PIN, and can't be undone. Export a
            backup first if you want to keep your data.
          </p>
          <button
            onClick={erase}
            className="mt-5 h-12 w-full rounded-xl bg-red-600 font-medium text-white"
          >
            Erase everything
          </button>
          <button onClick={close} className="mt-3 w-full py-2 text-sm text-gray-500">
            Cancel
          </button>
        </Sheet>
      )}
    </div>
  )
}