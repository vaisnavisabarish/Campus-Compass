import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAdventure } from '../../data/adventure'
import { CurrencyPill } from '../common/GameUI'

export default function TopBar() {
  const { player } = useAdventure()
  const level = 1 + Math.floor((player.totalDigs + player.fish.reduce((a, b) => a + b, 0)) / 10)
  return (
    <header className="topbar">
      <Link to="/" className="brand-lockup" aria-label="Swiggy Adventures home">
        <span className="brand-mark"><Compass size={24} strokeWidth={2.6} /></span>
        <span className="brand-wordmark"><strong>swiggy</strong><span>ADVENTURES</span></span>
      </Link>
      <div className="topbar-right">
        <div className="level-chip"><span className="level-star">{level}</span><span><small>EXPLORER</small><strong>Level {level}</strong></span></div>
        <CurrencyPill kind="points" value={String(player.points)} />
        <CurrencyPill kind="coins" value={String(player.coins)} />


      </div>
    </header>
  )
}