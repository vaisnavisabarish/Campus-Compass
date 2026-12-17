import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import TreasurePage from './pages/TreasurePage'
import HomePage from './pages/HomePage'
import { AdventureProvider } from './data/adventure'
import FishingPage from './pages/FishingPage'
import MarketPage from './pages/MarketPage'
import RewardsPage from './pages/RewardsPage'

export default function App() {
  return (
    <AdventureProvider><Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="treasure" element={<TreasurePage />} />
        <Route path="fishing" element={<FishingPage />} />
        <Route path="market" element={<MarketPage />} />
        <Route path="rewards" element={<RewardsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes></AdventureProvider>
  )
}
