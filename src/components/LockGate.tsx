import { useEffect, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import Welcome from '../screens/Welcome'
import CreatePin from '../screens/CreatePin'
import Unlock from '../screens/Unlock'

export default function LockGate({ children }: { children: ReactNode }) {
  const pinRecord = useLiveQuery(async () => (await db.settings.get('pin')) ?? null)
  const [unlocked, setUnlocked] = useState(false)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.hidden) hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > 60_000) setUnlocked(false)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  if (!window.crypto?.subtle) {
    return (
      <p className="p-6 text-sm text-gray-600">
        The lock screen needs a secure page. Open the app at localhost on your
        Mac, or from the HTTPS address once it's deployed.
      </p>
    )
  }

  if (pinRecord === undefined) return null

  if (pinRecord === null) {
    return started ? (
      <CreatePin onBack={() => setStarted(false)} onDone={() => setUnlocked(true)} />
    ) : (
      <Welcome onStart={() => setStarted(true)} />
    )
  }

  return unlocked ? <>{children}</> : <Unlock onUnlock={() => setUnlocked(true)} />
}