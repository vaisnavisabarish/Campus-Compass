import { Outlet, useLocation } from 'react-router-dom'
import { SideNavigation } from './Navigation'
import { useAdventure } from '../../data/adventure'
import TopBar from './TopBar'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Coins, ShoppingBag } from 'lucide-react'

function RewardNotice() {
  const { player } = useAdventure()
  const entry = player.history[0]
  const previous = useRef(entry?.id)
  const [notice, setNotice] = useState<typeof entry | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!entry || previous.current === entry.id) return
    previous.current = entry.id
    queueMicrotask(() => setNotice(entry))
    const timer = setTimeout(() => setNotice(null), 3300)
    return () => clearTimeout(timer)
  }, [entry])
  return <div className="reward-notice-host" role="status" aria-live="polite"><AnimatePresence>{notice && <motion.div key={notice.id} className={`reward-notice ${notice.amount > 0 ? 'notice-earned' : 'notice-purchase'}`} initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -8 }}><span>{notice.amount > 0 ? <Coins size={20}/> : <ShoppingBag size={20}/>}</span><div><strong>{notice.title}</strong><small>{notice.amount > 0 ? 'Added to your wallet' : 'Inventory updated'}</small></div><b>{notice.amount > 0 ? '+' : ''}{notice.amount} {notice.currency}</b></motion.div>}</AnimatePresence></div>
}

export default function AppShell() {
  const { storageError } = useAdventure()
  const { pathname } = useLocation()
  const [navOpen, setNavOpen] = useState(() => typeof window === 'undefined' || window.matchMedia('(min-width: 1024px)').matches)
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }) }, [pathname])
  useEffect(() => {
    if (!navOpen || !window.matchMedia('(max-width: 1023px)').matches) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setNavOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navOpen])
  return <div className={`app-shell ${navOpen ? 'nav-open' : 'nav-collapsed'}`}><TopBar navOpen={navOpen} onToggleNav={() => setNavOpen(o => !o)} /><RewardNotice/>{storageError && <p role="alert" className="storage-warning">Browser storage is unavailable. Game progress will last only this session.</p>}<div className="app-body"><SideNavigation open={navOpen} onNavigate={() => setNavOpen(false)} /><main className="main-content"><Outlet /></main></div></div>
}
