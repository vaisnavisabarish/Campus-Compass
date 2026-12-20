import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import TreasurePage from './pages/TreasurePage'
import HomePage from './pages/HomePage'
import { AdventureProvider } from './data/adventure'
import { AuthProvider, useAuth } from './data/auth'
import FishingPage from './pages/FishingPage'
import MarketPage from './pages/MarketPage'
import RewardsPage from './pages/RewardsPage'
import WelcomePage from './pages/WelcomePage'
import DiscoverPage from './pages/DiscoverPage'
import RecDetailPage from './pages/RecDetailPage'
import RecommendPage from './pages/RecommendPage'
import ReviewPage from './pages/ReviewPage'
import ActivityPage from './pages/ActivityPage'
import { BrandMark, Wordmark } from './components/common/Brand'

/** Nothing but the login page exists until a student has signed in and finished setup. */
function Gate() {
  const { loading, signedIn, onboarded } = useAuth()
  if (loading) return <div className="splash" role="status" aria-label="Loading"><BrandMark size={64} /><Wordmark /></div>
  if (!signedIn || !onboarded) return <WelcomePage />
  return <AdventureProvider><Routes>
    <Route element={<AppShell />}>
      <Route index element={<Navigate to="/activity" replace />} />
      <Route path="activity" element={<ActivityPage />} />
      <Route path="discover" element={<DiscoverPage />} />
      <Route path="recommendation/:id" element={<RecDetailPage />} />
      <Route path="recommendation/:id/review" element={<ReviewPage />} />
      <Route path="recommend" element={<RecommendPage />} />
      <Route path="home" element={<HomePage />} />
      <Route path="treasure" element={<TreasurePage />} />
      <Route path="fishing" element={<FishingPage />} />
      <Route path="market" element={<MarketPage />} />
      <Route path="rewards" element={<RewardsPage />} />
      <Route path="*" element={<Navigate to="/activity" replace />} />
    </Route>
  </Routes></AdventureProvider>
}

export default function App() { return <AuthProvider><Gate /></AuthProvider> }
