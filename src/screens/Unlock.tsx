import { useEffect, useState } from 'react'
import Keypad from '../components/Keypad'
import Logo from '../components/Logo'
import PinDots from '../components/PinDots'
import { PIN_LENGTH, verifyPin } from '../lib/pin'

export default function Unlock({ onUnlock }: { onUnlock: () => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  useEffect(() => {
    if (value.length !== PIN_LENGTH) return
    verifyPin(value).then(({ ok, waitSeconds }) => {
      if (ok) return onUnlock()
      setValue('')
      setWait(waitSeconds)
      setError(waitSeconds > 0 ? 'Too many tries.' : 'Wrong PIN. Try again.')
    })
  }, [value])

  const press = (d: string) => {
    if (wait > 0) return
    setError('')
    setValue((v) => (v.length < PIN_LENGTH ? v + d : v))
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-linear-to-b from-white to-indigo-50 px-6 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="text-center">
        <Logo />
        <h1 className="mt-4 text-3xl font-bold">Welcome back</h1>
        <div className="mt-6">
          <PinDots filled={value.length} />
        </div>
        <p className="mt-3 h-5 text-sm text-red-600">
          {wait > 0 ? `${error} Try again in ${wait}s.` : error}
        </p>
      </div>

      <div className="mt-6">
        <Keypad onDigit={press} onDelete={() => setValue((v) => v.slice(0, -1))} />
      </div>
    </div>
  )
}