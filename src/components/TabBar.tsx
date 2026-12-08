import { NavLink } from 'react-router-dom'
import { Home, TrendingUp, Receipt, Flag, Plus } from 'lucide-react'

const left = [
  { to: '/', label: 'Home', Icon: Home },
  { to: '/investments', label: 'Investments', Icon: TrendingUp },
]
const right = [
  { to: '/money', label: 'Money', Icon: Receipt },
  { to: '/goals', label: 'Goals', Icon: Flag },
]

function Tab({ to, label, Icon }: (typeof left)[number]) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex flex-1 flex-col items-center gap-1 py-2 text-[11px] ${
          isActive ? 'text-accent' : 'text-gray-500'
        }`
      }
    >
      <Icon size={22} />
      {label}
    </NavLink>
  )
}

export default function TabBar({ onAdd }: { onAdd: () => void }) {
  return (
    <nav className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-md -translate-x-1/2 items-center border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]">
      {left.map((t) => <Tab key={t.to} {...t} />)}
      <button
        onClick={onAdd}
        aria-label="Add"
        className="mx-2 -mt-1 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white"
      >
        <Plus size={24} />
      </button>
      {right.map((t) => <Tab key={t.to} {...t} />)}
    </nav>
  )
}