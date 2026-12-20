import { motion } from 'framer-motion'
import { Coins, TicketCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdventure } from '../data/adventure'
import { GameArt } from '../components/common/GameArt'
import { AnimatedNumber } from '../components/common/GameEffects'
import { PageHeading } from '../components/common/GameUI'

export default function RewardsPage() {
  const { player, redeem } = useAdventure()
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer) }, [])
  const wins = player.history.filter(e => e.currency === 'AC' && e.amount > 0)
  return <section className="screen rewards-screen">
    <PageHeading eyebrow="YOUR GAME PRIZES" title="My Rewards" description="Coupons you uncover in the Treasure Hunt and everything you've won so far. Coins and rupees live in My Activity." />
    <div className="collection-summary"><Coins size={25}/><div><strong><AnimatedNumber value={player.coins}/> coins in your wallet</strong><p>Convert them to Swiggy Points and rupees any time in <Link to="/activity">My Activity</Link>.</p></div></div>
    <div className="reward-section-heading"><h2>Your coupons</h2><span>{player.coupons.length} found</span></div>
    {player.coupons.length === 0 && <div className="empty-collection"><GameArt kind="treasure"/><h3>Your next treasure is waiting.</h3><p>Find a special chest in the Treasure Hunt to win a coupon. Each one shows its expiry here.</p><Link className="primary-button" to="/treasure">Explore the daily dig</Link></div>}
    <div className="coupon-list">{player.coupons.map(c => { const expired = Date.parse(c.expiry) <= now; return <motion.article initial={{ opacity: 0, y: 12, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: .3 }} className={`coupon-card ${c.redeemed ? "coupon-used" : expired ? "coupon-expired" : "coupon-available"}`} key={c.id}><span className="ticket-decoration" aria-hidden="true"><TicketCheck size={48}/></span><p className="ticket-kicker">YOUR GOLDEN FIND</p><h3>₹{c.value} <em>off</em></h3><p>Expires {new Date(c.expiry).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST<br/>Status: {c.redeemed ? 'Used' : expired ? 'Expired' : 'Available'}</p><p>One use before expiry.</p><button className="soft-button" disabled={c.redeemed || expired} onClick={() => redeem(c.id)}>{c.redeemed ? 'Used' : expired ? 'Expired' : 'Mark as used'}</button></motion.article> })}</div>
    <div className="reward-section-heading"><h2>Game winnings</h2><span>{wins.length} wins</span></div>
    <article className="game-panel"><div className="history-list rewards-history-scroll">{wins.map(({ id, title, amount }) => <div className="history-row" key={id}><span className="history-icon"><Coins size={17} /></span><span className="history-copy"><strong>{title}</strong><small>Added to your coins</small></span><strong className="history-points">+{amount} coins</strong></div>)}{!wins.length && <p className="rc-hint">No wins yet. Try fishing or the treasure hunt.</p>}</div></article>
  </section>
}
