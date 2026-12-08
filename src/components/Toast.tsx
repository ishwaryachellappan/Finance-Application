import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

type ToastState = { message: string; onUndo?: () => void } | null

const Ctx = createContext<{ show: (message: string, onUndo?: () => void) => void }>({
  show: () => {},
})

export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null)
  const timer = useRef(0)

  const show = useCallback((message: string, onUndo?: () => void) => {
    window.clearTimeout(timer.current)
    setToast({ message, onUndo })
    timer.current = window.setTimeout(() => setToast(null), 5000)
  }, [])

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between rounded-xl bg-gray-900 px-4 py-3 text-sm text-white">
          <span>{toast.message}</span>
          {toast.onUndo && (
            <button
              className="font-medium text-blue-300"
              onClick={() => {
                toast.onUndo?.()
                setToast(null)
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </Ctx.Provider>
  )
}