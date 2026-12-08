import { useState } from 'react'
import { Download } from 'lucide-react'
import { buildBackup, saveFile } from '../lib/backup'
import { localISO } from '../lib/dates'
import { setSetting } from '../lib/settings'
import Sheet from './Sheet'
import { useToast } from './Toast'

export default function BackupSheet({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')

  const create = async () => {
    try {
      const backup = await buildBackup()
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' })
      setFile(new File([blob], `MoneyMatter-backup-${localISO()}.json`, { type: 'application/json' }))
      setError('')
    } catch {
      setError("Couldn't create the backup. Try again.")
    }
  }

  const save = async () => {
    if (!file) return
    const result = await saveFile(file)
    if (result === 'cancelled') return
    await setSetting('lastBackup', new Date().toISOString())
    toast.show('Backup saved')
    onClose()
  }

  return (
    <Sheet title={file ? 'Backup ready' : 'Back up your data'} onClose={onClose}>
      <div className="mt-4 flex flex-col items-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-accent">
          <Download size={22} />
        </span>
        {file ? (
          <>
            <p className="mt-3 text-sm font-medium">{file.name}</p>
            <p className="text-xs text-gray-500">{Math.max(Math.round(file.size / 1024), 1)} KB</p>
          </>
        ) : (
          <p className="mt-3 text-sm text-gray-500">
            Saves one file with everything. Keep a copy in iCloud Drive.
          </p>
        )}
        <p className="mt-3 text-xs text-gray-500">
          The file isn't password protected and doesn't include your PIN. Keep it somewhere private.
        </p>
      </div>

      <p className="mt-3 h-5 text-center text-sm text-red-600">{error}</p>

      {file ? (
        <button onClick={save} className="mt-2 h-12 w-full rounded-xl bg-accent font-medium text-white">
          Save to Files or share
        </button>
      ) : (
        <button onClick={create} className="mt-2 h-12 w-full rounded-xl bg-accent font-medium text-white">
          Create backup
        </button>
      )}
      <button onClick={onClose} className="mt-3 w-full py-2 text-sm text-gray-500">
        Cancel
      </button>
    </Sheet>
  )
}