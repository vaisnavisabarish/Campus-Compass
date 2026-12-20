import { Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAdventure } from '../../data/adventure'
import { useAuth } from '../../data/auth'
import { CurrencyPill } from '../common/GameUI'
import { BrandMark, Wordmark } from '../common/Brand'

export default function TopBar({ navOpen, onToggleNav }: { navOpen: boolean; onToggleNav: () => void }) {
  const { player } = useAdventure()
  const { me } = useAuth()
  const level = 1 + Math.floor((player.totalDigs + player.fish.reduce((a, b) => a + b, 0)) / 10)
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-button hamburger" aria-label={navOpen ? 'Close menu' : 'Open menu'} aria-expanded={navOpen} aria-controls="main-menu" onClick={onToggleNav}>{navOpen ? <X size={22} /> : <Menu size={22} />}</button>
        <Link to="/activity" className="brand-lockup" aria-label="Plate Quest home"><BrandMark /><Wordmark /></Link>
      </div>
      <div className="topbar-right">
        {<div className="level-chip"><span className="level-star">{level}</span><span><small>EXPLORER</small><strong>Level {level}</strong></span></div>}
        <CurrencyPill kind="coins" value={String(player.coins)} />
        <CurrencyPill kind="points" value={String(player.points)} />
        <Link to="/activity" className="user-chip" aria-label="My profile"><span>{(me?.user.handle ?? '?').slice(0, 1)}</span><b>{me?.user.handle ?? 'Finish setup'}</b></Link>
      </div>
    </header>
  )
}
