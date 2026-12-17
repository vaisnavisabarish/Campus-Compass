import { Bell, ChevronDown, Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CurrencyPill } from '../common/GameUI'

export default function TopBar() {
  return (
    <header className="topbar">
      <Link to="/" className="brand-lockup" aria-label="Swiggy Harvest home">
        <span className="brand-mark"><Sprout size={24} strokeWidth={2.6} /></span>
        <span className="brand-wordmark"><strong>swiggy</strong><span>HARVEST</span></span>
      </Link>
      <div className="topbar-right">
        <div className="level-chip"><span className="level-star">1</span><span><small>FARMER</small><strong>Level 1</strong></span><ChevronDown size={14} /></div>
        <CurrencyPill kind="points" value="500" />
        <CurrencyPill kind="coins" value="250" />
        <button type="button" className="icon-button notification-button" aria-label="Notifications"><Bell size={19} /><i /></button>
        <button type="button" className="avatar-button" aria-label="Player profile">A</button>
      </div>
    </header>
  )
}