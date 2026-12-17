import { Outlet, useLocation } from 'react-router-dom'
import { BottomNavigation, SideNavigation } from './Navigation'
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
  return <div className="reward-notice-host" role="status" aria-live="polite"><AnimatePresence>{notice && <motion.div key={notice.id} className={`reward-notice ${notice.amount > 0 ? 'notice-earned' : 'notice-purchase'}`} initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -8 }}><span>{notice.amount > 0 ? <Coins size={20}/> : <ShoppingBag size={20}/>}</span><div><strong>{notice.title}</strong><small>{notice.amount > 0 ? 'Added to demo rewards' : 'Demo inventory updated'}</small></div><b>{notice.amount > 0 ? '+' : ''}{notice.amount} {notice.currency}</b></motion.div>}</AnimatePresence></div>
}

export default function AppShell() {
  const { storageError } = useAdventure()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }) }, [pathname])
  return <div className="app-shell"><TopBar /><RewardNotice/>{storageError && <p role="alert" className="storage-warning">Browser storage is unavailable. Progress will last only this session.</p>}<div className="app-body"><SideNavigation /><main className="main-content"><Outlet /></main></div><BottomNavigation /><div className="demo-ribbon">{storageError ? 'Storage unavailable; progress lasts this session only' : 'DEMO ADVENTURE / ALL REWARDS SIMULATED'}</div></div>
}
