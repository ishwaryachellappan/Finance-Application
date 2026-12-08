import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import TabBar from './TabBar'

export default function Layout() {
  const [addOpen, setAddOpen] = useState(false)

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-white">
      <main className="flex-1 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-28">
        <Outlet />
      </main>

      <TabBar onAdd={() => setAddOpen(true)} />

      {addOpen && (
        <div
          className="fixed inset-0 z-20 flex items-end justify-center bg-black/40"
          onClick={() => setAddOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl bg-white p-6 pb-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-gray-300" />
            <h2 className="text-lg font-semibold">Add</h2>
            <p className="mt-2 text-gray-500">The Add sheet comes in a later step.</p>
          </div>
        </div>
      )}
    </div>
  )
}