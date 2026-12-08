import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import AddSheet from './AddSheet'
import HoldingSheet from './HoldingSheet'
import TabBar from './TabBar'
import { ensureCategories } from '../lib/categories'

export default function Layout() {
  const [sheet, setSheet] = useState<'none' | 'add' | 'holding'>('none')

  useEffect(() => {
    void ensureCategories()
  }, [])

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-white">
      <main className="flex-1 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-28">
        <Outlet />
      </main>

      <TabBar onAdd={() => setSheet('add')} />

      {sheet === 'add' && (
        <AddSheet onClose={() => setSheet('none')} onHolding={() => setSheet('holding')} />
      )}
      {sheet === 'holding' && (
        <HoldingSheet editing={{ kind: 'fd' }} onClose={() => setSheet('none')} />
      )}
    </div>
  )
}