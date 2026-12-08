import { Link } from 'react-router-dom'
import { Settings } from 'lucide-react'

export default function HomeHeader() {
  return (
    <div className="flex items-center justify-between">
      <h1 className="text-xl font-semibold">Home</h1>
      <Link to="/settings" aria-label="Settings" className="p-1 text-gray-500">
        <Settings size={20} />
      </Link>
    </div>
  )
}