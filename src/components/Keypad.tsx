import { Delete } from 'lucide-react'

export default function Keypad({
  onDigit,
  onDelete,
}: {
  onDigit: (d: string) => void
  onDelete: () => void
}) {
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
  const key =
    'h-16 rounded-full bg-gray-100 text-2xl font-medium active:bg-gray-200'
  return (
    <div className="mx-auto grid w-full max-w-xs grid-cols-3 gap-4">
      {digits.map((d) => (
        <button key={d} className={key} onClick={() => onDigit(d)}>
          {d}
        </button>
      ))}
      <span />
      <button className={key} onClick={() => onDigit('0')}>
        0
      </button>
      <button
        aria-label="Delete"
        onClick={onDelete}
        className="flex h-16 items-center justify-center text-gray-500"
      >
        <Delete size={24} />
      </button>
    </div>
  )
}