import { Wallet, Receipt, Lock } from 'lucide-react'
import Logo from '../components/Logo'

const features = [
  { Icon: Wallet, text: 'See your net worth across FDs, funds, and PF' },
  { Icon: Receipt, text: 'Track what you spend each month' },
  { Icon: Lock, text: 'Your data stays on this phone. Nothing is uploaded.' },
]

export default function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-linear-to-b from-white to-indigo-50 px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-1 flex-col justify-center">
        <Logo />
        <h1 className="mt-4 text-center text-3xl font-bold">Money Matter</h1>
        <p className="mt-1 text-center text-gray-500">Your money, all in one place.</p>

        <div className="mt-8 space-y-4 rounded-2xl border border-gray-200 bg-white/70 p-4">
          {features.map(({ Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-accent">
                <Icon size={18} />
              </span>
              <p className="text-sm">{text}</p>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={onStart}
        className="h-[52px] w-full rounded-2xl bg-accent font-medium text-white"
      >
        Get started
      </button>
      <p className="mt-3 text-center text-xs text-gray-500">You'll set a PIN next.</p>
    </div>
  )
}