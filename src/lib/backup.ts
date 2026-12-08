import { db } from '../db/db'

const VERSION = 1
const TABLES = [
  'fds', 'funds', 'categories', 'expenses', 'incomes', 'goals',
  'cash', 'loans', 'pf', 'holdingTypes', 'items',
] as const
const SKIP_SETTINGS = ['pin', 'pinLock']

type Row = Record<string, unknown>
export type Parsed = {
  tables: Record<string, Row[]>
  settings: { key: string; value: unknown }[]
  exportedAt?: string
}

export async function buildBackup() {
  const tables: Record<string, unknown[]> = {}
  for (const t of TABLES) tables[t] = await db.table(t).toArray()
  const settings = (await db.settings.toArray()).filter((s) => !SKIP_SETTINGS.includes(s.key))
  return {
    app: 'money-matter',
    version: VERSION,
    exportedAt: new Date().toISOString(),
    tables,
    settings,
  }
}

export function parseBackup(text: string): Parsed {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error("That file isn't a valid backup.")
  }
  if (typeof raw !== 'object' || raw === null) throw new Error("That file isn't a valid backup.")

  const r = raw as Record<string, unknown>
  if (r.app !== 'money-matter' || typeof r.version !== 'number') {
    throw new Error("That isn't a Money Matter backup.")
  }
  if (r.version > VERSION) throw new Error('This backup is from a newer version of the app.')

  const tablesIn = (typeof r.tables === 'object' && r.tables !== null ? r.tables : {}) as Record<string, unknown>
  const tables: Record<string, Row[]> = {}
  for (const t of TABLES) {
    const rows = tablesIn[t]
    if (rows === undefined) {
      tables[t] = []
      continue
    }
    if (!Array.isArray(rows)) throw new Error(`The backup's ${t} data is damaged.`)
    for (const row of rows) {
      if (typeof row !== 'object' || row === null || typeof (row as { id?: unknown }).id !== 'number') {
        throw new Error(`The backup's ${t} data is damaged.`)
      }
    }
    tables[t] = rows as Row[]
  }

  const settingsIn = Array.isArray(r.settings) ? r.settings : []
  const settings = settingsIn.filter(
    (s): s is { key: string; value: unknown } =>
      typeof s === 'object' && s !== null && typeof (s as { key?: unknown }).key === 'string',
  )

  return {
    tables,
    settings,
    exportedAt: typeof r.exportedAt === 'string' ? r.exportedAt : undefined,
  }
}

export function describeBackup(p: Parsed) {
  const t = p.tables
  return `${t.funds.length} funds, ${t.fds.length} FDs, ${t.expenses.length} expenses`
}

export async function restoreBackup(p: Parsed) {
  await db.transaction('rw', db.tables, async () => {
    for (const t of TABLES) {
      await db.table(t).clear()
      if (p.tables[t].length > 0) await db.table(t).bulkPut(p.tables[t])
    }
    const oldKeys = (await db.settings.toArray())
      .map((s) => s.key)
      .filter((k) => !SKIP_SETTINGS.includes(k))
    await db.settings.bulkDelete(oldKeys)
    await db.settings.bulkPut(p.settings.filter((s) => !SKIP_SETTINGS.includes(s.key)))
  })
}

export async function saveFile(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}