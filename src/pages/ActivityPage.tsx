import { AnimatePresence } from 'framer-motion'
import { ArrowRight, Coins, IndianRupee, Loader2, LogOut, Pencil, Sparkles, UserRound } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import type { LedgerEntry, Rec, Review } from '../api/types'
import { AnimatedNumber } from '../components/common/GameEffects'
import { Modal, PageHeading } from '../components/common/GameUI'
import { RecCard } from '../components/recs/RecParts'
import { NamePicker } from '../components/recs/SpinWheel'
import { useAuth } from '../data/auth'

const UNIT = { coins: 'coins', points: 'points', rupees: '₹' } as const
const fmt = (e: LedgerEntry) => e.currency === 'rupees' ? `${e.delta > 0 ? '+' : '−'}₹${Math.abs(e.delta)}` : `${e.delta > 0 ? '+' : ''}${e.delta} ${UNIT[e.currency]}`

function Converter({ icon, title, rate, unit, max, step, preview, action, note, onConvert }: {
  icon: ReactNode; title: string; rate: string; unit: string; max: number; step: number
  preview: (n: number) => string; action: string; note: ReactNode; onConvert: (n: number) => Promise<void>
}) {
  const [n, setN] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const value = Number(n)
  const valid = Number.isInteger(value) && value > 0 && value * step <= max
  async function go() {
    setBusy(true); setMsg(null)
    try { await onConvert(value * step); setMsg({ ok: true, text: `Done. ${preview(value)}.` }); setN('') }
    catch (e) { setMsg({ ok: false, text: e instanceof ApiError ? e.message : 'Could not convert. Try again.' }) }
    finally { setBusy(false) }
  }
  return <article className="game-panel rc-convert">
    <div className="rc-convert-head"><span className="rc-convert-icon">{icon}</span><div><h3>{title}</h3><small>{rate}</small></div></div>
    <label className="rc-label" htmlFor={`conv-${title}`}>How many {unit}?</label>
    <div className="rc-convert-row">
      <input id={`conv-${title}`} className="rc-input" inputMode="numeric" placeholder="0" value={n} onChange={e => setN(e.target.value.replace(/\D/g, '').slice(0, 7))} />
      <button type="button" className="soft-button" disabled={max < step} onClick={() => setN(String(Math.floor(max / step)))}>Max</button>
    </div>
    <p className="rc-convert-preview" aria-live="polite">{valid ? preview(value) : n ? `You only have enough for ${Math.floor(max / step)}.` : `Enter an amount to see what you get.`}</p>
    <button type="button" className="primary-button rc-wide" disabled={!valid || busy} onClick={go}>{busy ? <Loader2 className="spin" size={16} /> : null}{action} <ArrowRight size={16} /></button>
    {msg && <p className={msg.ok ? 'rc-ok' : 'rc-error'} role="status">{msg.text}</p>}
    <p className="rc-hint">{note}</p>
  </article>
}

export default function ActivityPage() {
  const { me, refresh, signOut, meta, coins, points, rupees, setWallet } = useAuth()
  const [ledger, setLedger] = useState<LedgerEntry[]>([])
  const [recs, setRecs] = useState<Rec[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [editing, setEditing] = useState(false)
  const perCoin = meta?.economy.pointsPerCoin ?? 5
  const perRupee = meta?.economy.pointsPerRupee ?? 200
  useEffect(() => {
    api.wallet().then(w => setLedger(w.ledger)).catch(() => undefined)
    api.myRecs().then(r => setRecs(r.items)).catch(() => undefined)
    api.myReviews().then(r => setReviews(r.items)).catch(() => undefined)
  }, [coins, points, rupees])
  if (!me) return null
  const convert = (from: 'coins' | 'points') => async (amount: number) => { const w = await api.convert(from, amount); setWallet(w); setLedger(w.ledger) }
  return <section className="screen activity-screen">
    <PageHeading eyebrow={`WELCOME BACK, ${me.user.handle?.toUpperCase()}`} title="My Activity" description="Your coins, points and rupees, and everything you've posted." aside={<button className="soft-button" onClick={() => void signOut()}><LogOut size={15} />&nbsp;Sign out</button>} />

    <div className="rc-wallet3" aria-label="Your balances">
      <article className="rc-bal coins"><span><Coins size={22} /></span><div><small>COINS</small><strong><AnimatedNumber value={coins} /></strong><p>Earned by reviews and games. Spend them in the Game Shop or convert them.</p></div></article>
      <article className="rc-bal points"><span><Sparkles size={22} /></span><div><small>SWIGGY POINTS</small><strong><AnimatedNumber value={points} /></strong><p>{perRupee} points = ₹1</p></div></article>
      <article className="rc-bal rupees"><span><IndianRupee size={22} /></span><div><small>RUPEES</small><strong>₹<AnimatedNumber value={rupees} /></strong><p>Can be used on orders in the Swiggy app.</p></div></article>
    </div>

    <div className="rc-flow" aria-label="How it works"><b>Review or play</b><ArrowRight size={16} /><b>Coins</b><ArrowRight size={16} /><b>Points</b><ArrowRight size={16} /><b>₹ for Swiggy</b></div>
    <div className="rc-earnstrip">
      <span><b>+{meta?.rewards.review ?? 10}</b> coins per review</span>
      <span><b>+{meta?.rewards.recommendation ?? 20}</b> coins per recommendation</span>
      <span><b>+{meta?.rewards.recommenderBonus ?? 30}</b> coins when someone reviews your pick</span>
      <span><b>+ coins</b> from fishing and treasure hunts</span>
    </div>

    <div className="reward-section-heading"><div><p className="eyebrow">CONVERT WHEN YOU'RE READY</p><h2>Coins, points and rupees</h2></div><Link className="rc-linkbtn" to="/market">Spend coins in the Game Shop <ArrowRight size={13} /></Link></div>
    <div className="rc-converters">
      <Converter icon={<Coins size={20} />} title="Coins → Swiggy Points" rate={`1 coin = ${perCoin} points`} unit="coins" max={coins} step={1} action="Convert to points"
        preview={n => `${n} coin${n > 1 ? 's' : ''} → ${n * perCoin} points`} note="Coins can also buy pickaxes, bait and upgrades in the Game Shop. Conversion only happens when you press the button." onConvert={convert('coins')} />
      <Converter icon={<IndianRupee size={20} />} title="Points → Rupees" rate={`${perRupee} points = ₹1`} unit="rupees" max={points} step={perRupee} action="Convert to rupees"
        preview={n => `${n * perRupee} points → ₹${n}`} note="Rupees can be used on orders in the Swiggy app. Points convert in whole rupees only." onConvert={convert('points')} />
    </div>

    <article className="game-panel rc-idcard"><span className="rc-avatar"><UserRound size={28} /></span><div><small>YOU APPEAR AS</small><h2>{me.user.handle}</h2><p>{me.user.college}</p></div><button className="soft-button" onClick={() => setEditing(true)}><Pencil size={14} />&nbsp;Change name</button></article>

    <div className="reward-section-heading"><h2>Wallet history</h2><span>{me.stats.recommendations} recommendations · {me.stats.reviews} reviews</span></div>
    <div className="game-panel"><div className="history-list rewards-history-scroll">{ledger.map(l => <div className="history-row" key={l.id}><span className="history-icon"><Sparkles size={18} /></span><span className="history-copy"><strong>{l.label}</strong><small>{new Date(l.createdAt).toLocaleString('en-IN')}</small></span><strong className={`history-points ${l.delta < 0 ? 'neg' : ''}`}>{fmt(l)}</strong></div>)}{!ledger.length && <p className="rc-hint">Nothing yet. Post your first review to start earning.</p>}</div></div>

    <div className="reward-section-heading"><h2>My recommendations</h2><span>{recs.length}</span></div>
    {!recs.length && <div className="empty-collection"><h3>No recommendations yet.</h3><Link className="primary-button" to="/recommend">Recommend a place</Link></div>}
    <div className="rc-grid">{recs.map(r => <RecCard key={r.id} rec={r} />)}</div>
    <div className="reward-section-heading"><h2>My reviews</h2><span>{reviews.length}</span></div>
    <div className="rc-reviews">{reviews.map(v => <article className="game-panel rc-review" key={v.id}><header><b>{v.restaurant?.name}</b><Link className="rc-linkbtn" to={`/recommendation/${v.recId}`}>View thread</Link></header><p className="rc-text full">{v.text}</p></article>)}</div>
    <AnimatePresence>{editing && <Modal title="Change your name" onClose={() => setEditing(false)}><NamePicker current={me.user.handle} keepLabel="Use this name" onKeep={async h => { await api.setHandle(h); await refresh(); setEditing(false) }} /></Modal>}</AnimatePresence>
  </section>
}
