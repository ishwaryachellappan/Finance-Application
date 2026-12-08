import { PIN_LENGTH } from '../lib/pin'

export default function PinDots({ filled }: { filled: number }) {
  return (
    <div className="flex justify-center gap-4" aria-label={`${filled} digits entered`}>
      {Array.from({ length: PIN_LENGTH }).map((_, i) => (
        <span
          key={i}
          className={`h-3.5 w-3.5 rounded-full border-2 ${
            i < filled ? 'border-accent bg-accent' : 'border-gray-300'
          }`}
        />
      ))}
    </div>
  )
}