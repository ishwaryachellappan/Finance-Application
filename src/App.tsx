import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import LockGate from './components/LockGate'
import { ToastProvider } from './components/Toast'
import Export from './screens/Export'
import Goals from './screens/Goals'
import Home from './screens/Home'
import Investments from './screens/Investments'
import Money from './screens/Money'
import Settings from './screens/Settings'

export default function App() {
  return (
    <LockGate>
      <ToastProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/investments" element={<Investments />} />
            <Route path="/money" element={<Money />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/export" element={<Export />} />
          </Route>
        </Routes>
      </ToastProvider>
    </LockGate>
  )
}