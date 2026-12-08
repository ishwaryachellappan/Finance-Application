import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import LockGate from './components/LockGate'
import Placeholder from './components/Placeholder'
import { ToastProvider } from './components/Toast'
import Home from './screens/Home'
import Investments from './screens/Investments'

export default function App() {
  return (
    <LockGate>
      <ToastProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/investments" element={<Investments />} />
            <Route path="/money" element={<Placeholder title="Money" />} />
            <Route path="/goals" element={<Placeholder title="Goals" />} />
          </Route>
        </Routes>
      </ToastProvider>
    </LockGate>
  )
}