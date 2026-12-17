import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import AnimalsPage from './pages/AnimalsPage'
import FarmPage from './pages/FarmPage'
import FishingPage from './pages/FishingPage'
import MarketPage from './pages/MarketPage'
import ProductionPage from './pages/ProductionPage'
import RewardsPage from './pages/RewardsPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<FarmPage />} />
        <Route path="animals" element={<AnimalsPage />} />
        <Route path="production" element={<ProductionPage />} />
        <Route path="fishing" element={<FishingPage />} />
        <Route path="market" element={<MarketPage />} />
        <Route path="rewards" element={<RewardsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
