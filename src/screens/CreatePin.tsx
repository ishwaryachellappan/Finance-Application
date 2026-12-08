import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import Keypad from '../components/Keypad'
import PinDots from '../components/PinDots'
import { PIN_LENGTH, savePin } from '../lib/pin'

export default function CreatePin({
  onBack,
  onDone,
}: {
  onBack: () => void
  onDone: () => void
}) {
  const [value, setValue] = useState('')
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (value.length !== PIN_LENGTH) return
    if (first === null) {
      setFirst(value)
      setValue('')
      return
    }
    if (value === first) {
      savePin(value).then(onDone)
    } else {
      setError("PINs didn't match. Try again.")
      setFirst(null)
      setValue('')
    }
  }, [value])

  const press = (d: string) => {
    setError('')
    setValue((v) => (v.length < PIN_LENGTH ? v + d : v))
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-linear-to-b from-white to-indigo-50 px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <button onClick={onBack} aria-label="Back" className="w-fit p-1">
        <ArrowLeft size={22} />
      </button>

      <div className="mt-10 text-center">
        <h1 className="text-3xl font-bold">
          {first === null ? 'Create a PIN' : 'Confirm your PIN'}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {first === null ? "You'll use this to open the app." : 'Enter it once more.'}
        </p>
        <div className="mt-6">
          <PinDots filled={value.length} />
        </div>
        <p className="mt-3 h-5 text-sm text-red-600">{error}</p>
      </div>

      <div className="mt-6">
        <Keypad onDigit={press} onDelete={() => setValue((v) => v.slice(0, -1))} />
      </div>
    </div>
  )
}