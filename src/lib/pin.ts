import { db } from '../db/db'

export const PIN_LENGTH = 4

type StoredPin = { salt: string; hash: string; iterations: number }
type PinLock = { fails: number; until: number }

const toHex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')

const fromHex = (hex: string) =>
  new Uint8Array(hex.match(/.{2}/g)!.map((h) => parseInt(h, 16)))

async function derive(pin: string, salt: BufferSource, iterations: number) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256,
  )
  return toHex(bits)
}

export async function savePin(pin: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iterations = 200_000
  const hash = await derive(pin, salt, iterations)
  const value: StoredPin = { salt: toHex(salt.buffer), hash, iterations }
  await db.settings.put({ key: 'pin', value })
  await db.settings.delete('pinLock')
}

export async function verifyPin(pin: string) {
  const now = Date.now()
  const lock = (await db.settings.get('pinLock'))?.value as PinLock | undefined
  if (lock && lock.until > now) {
    return { ok: false, waitSeconds: Math.ceil((lock.until - now) / 1000) }
  }

  const stored = (await db.settings.get('pin'))?.value as StoredPin | undefined
  if (!stored) return { ok: false, waitSeconds: 0 }

  const hash = await derive(pin, fromHex(stored.salt), stored.iterations)
  if (hash === stored.hash) {
    await db.settings.delete('pinLock')
    return { ok: true, waitSeconds: 0 }
  }

  const fails = (lock?.fails ?? 0) + 1
  const waitSeconds = fails >= 5 ? Math.min(30 * 2 ** (fails - 5), 900) : 0
  await db.settings.put({
    key: 'pinLock',
    value: { fails, until: now + waitSeconds * 1000 },
  })
  return { ok: false, waitSeconds }
}