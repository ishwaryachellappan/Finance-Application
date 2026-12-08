import { useEffect, useState } from 'react'
import Keypad from './Keypad'
import PinDots from './PinDots'
import Sheet from './Sheet'
import { useToast } from './Toast'
import { PIN_LENGTH, savePin, verifyPin } from '../lib/pin'

type Stage = 'current' | 'new' | 'confirm'

const titles: Record<Stage, string> = {
  current: 'Enter your current PIN',
  new: 'Enter a new PIN',
  confirm: 'Confirm your new PIN',
}

export default function ChangePinSheet({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const [stage, setStage] = useState<Stage>('current')
  const [value, setValue] = useState('')
  const [first, setFirst] = useState('')
  const [error, setError] = useState('')
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  useEffect(() => {
    if (value.length !== PIN_LENGTH) return

    if (stage === 'current') {
      verifyPin(value).then(({ ok, waitSeconds }) => {
        setValue('')
        if (ok) {
          setStage('new')
        } else {
          setWait(waitSeconds)
          setError(waitSeconds > 0 ? 'Too many tries.' : 'Wrong PIN. Try again.')
        }
      })
    } else if (stage === 'new') {
      setFirst(value)
      setValue('')
      setStage('confirm')
    } else if (value === first) {
      savePin(value).then(() => {
        toast.show('PIN changed')
        onClose()
      })
    } else {
      setError("PINs didn't match. Try again.")
      setFirst('')
      setValue('')
      setStage('new')
    }
  }, [value])

  const press = (d: string) => {
    if (wait > 0) return
    setError('')
    setValue((v) => (v.length < PIN_LENGTH ? v + d : v))
  }

  return (
    <Sheet title="Change PIN" onClose={onClose}>
      <div className="mt-4 text-center">
        <p className="text-sm text-gray-600">{titles[stage]}</p>
        <div className="mt-4">
          <PinDots filled={value.length} />
        </div>
        <p className="mt-3 h-5 text-sm text-red-600">
          {wait > 0 ? `${error} Try again in ${wait}s.` : error}
        </p>
      </div>
      <div className="mt-4">
        <Keypad onDigit={press} onDelete={() => setValue((v) => v.slice(0, -1))} />
      </div>
    </Sheet>
  )
}