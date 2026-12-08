import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Placeholder from './components/Placeholder'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Placeholder title="Home" />} />
        <Route path="/investments" element={<Placeholder title="Investments" />} />
        <Route path="/money" element={<Placeholder title="Money" />} />
        <Route path="/goals" element={<Placeholder title="Goals" />} />
      </Route>
    </Routes>
  )
}