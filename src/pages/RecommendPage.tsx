import { AnimatePresence } from 'framer-motion'
import { Check, ChevronRight, Loader2, MapPin, Search, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import type { Authenticity, Proof, Restaurant, RestaurantDetail } from '../api/types'
import { RewardBurst } from '../components/common/GameEffects'
import { Modal, PageHeading } from '../components/common/GameUI'
import { AuthenticityCheck, ChipGroup, DishPicker, Field, ProofUpload, StarInput } from '../components/recs/RecParts'
import { useAuth } from '../data/auth'

const MIN = 40, MAX = 600

export function EarnPanel() {
  const { meta } = useAuth()
  const r = meta?.rewards
  return <aside className="game-panel rc-earn">
    <div className="panel-title"><h2>How you earn coins</h2><span>FIXED REWARDS</span></div>
    <ul>
      <li><b>+{r?.recommendation ?? 20}</b><span>Post a verified recommendation</span></li>
      <li><b>+{r?.review ?? 10}</b><span>Review someone's recommendation</span></li>
      <li className="hot"><b>+{r?.recommenderBonus ?? 30}</b><span>Each time a student reviews <em>your</em> pick</span></li>
    </ul>
    <p className="rc-hint">Points are paid only for real visits: your bill must match the restaurant, be recent and never used before, and your text must read as genuine.</p>
  </aside>
}

export default function RecommendPage() {
  const { meta, setBalance, refresh } = useAuth()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [list, setList] = useState<Restaurant[]>([])
  const [restaurant, setRestaurant] = useState<RestaurantDetail | null>(null)
  const [price, setPrice] = useState('')
  const [dishIds, setDishIds] = useState<number[]>([])
  const [bestFor, setBestFor] = useState('')
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [proof, setProof] = useState<Proof | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rejected, setRejected] = useState<Authenticity | null>(null)
  const [done, setDone] = useState<{ amount: number; id: number } | null>(null)

  useEffect(() => { const t = setTimeout(() => api.restaurants(q).then(r => setList(r.items)).catch(() => setList([])), 200); return () => clearTimeout(t) }, [q])
  async function choose(r: Restaurant) {
    setProof(null); setDishIds([]); setError('')
    setRestaurant(await api.restaurant(r.id))
  }

  const len = text.trim().length
  const missing = !restaurant ? 'Pick the restaurant' : !price ? 'Choose a price range' : !dishIds.length ? 'Choose at least one dish' : !bestFor ? 'Choose what it is best for' : !rating ? 'Give a star rating' : len < MIN ? `Write at least ${MIN} characters` : !proof?.usable ? 'Upload a bill that matches the restaurant' : ''

  async function submit() {
    if (missing || !restaurant || !proof) return
    setBusy(true); setError(''); setRejected(null)
    try {
      const r = await api.postRec({ restaurantId: restaurant.id, priceBucket: price, dishIds, bestFor, rating, text: text.trim(), proofId: proof.proofId })
      setBalance(r.wallet.balance); void refresh()
      setDone({ amount: r.reward.amount, id: r.recommendation.id })
    } catch (e) {
      if (e instanceof ApiError && e.code === 'fake_review') setRejected(e.data.authenticity as Authenticity)
      else if (e instanceof ApiError && e.code === 'invalid_proof') { setProof(null); setError(e.message) }
      else setError(e instanceof ApiError ? e.message : 'Could not post. Try again.')
    } finally { setBusy(false) }
  }

  return <section className="screen recommend-screen">
    <PageHeading eyebrow="HELP A FELLOW STUDENT EAT WELL" title="Recommend a place" description="Answer a few quick questions, add your bill as proof, and earn coins." aside={<span className="soft-tag"><Sparkles size={16} /> +{meta?.rewards.recommendation ?? 20} coins</span>} />
    <div className="rc-form-grid">
      <form className="game-panel rc-form" onSubmit={e => { e.preventDefault(); void submit() }} noValidate>
        <Field step={1} title="Where did you eat?" hint="You can only recommend places you've visited recently.">
          {restaurant ? <div className="rc-selected"><span><b>{restaurant.name}</b><small><MapPin size={12} /> {restaurant.area} · {restaurant.cuisine}</small></span><button type="button" className="rc-linkbtn" onClick={() => { setRestaurant(null); setProof(null); setDishIds([]) }}>Change</button></div>
          : <><label className="rc-search"><Search size={17} /><input placeholder="Search restaurants" value={q} onChange={e => setQ(e.target.value)} aria-label="Search restaurants" /></label>
            <ul className="rc-restlist" aria-label="Restaurants">{list.map(r => <li key={r.id}><button type="button" onClick={() => void choose(r)}><span><b>{r.name}</b><small>{r.area} · {r.cuisine}</small></span><ChevronRight size={16} /></button></li>)}{!list.length && <li className="rc-none">No restaurant found.</li>}</ul></>}
        </Field>
        <Field step={2} title="How much per person?"><ChipGroup label="Price per person" options={(meta?.priceBuckets ?? []).map(b => ({ id: b.id, label: b.label }))} value={price} onChange={setPrice} /></Field>
        <Field step={3} title="What dishes do you recommend?" hint="Choose up to 3 from the menu."><DishPicker dishes={restaurant?.dishes ?? []} value={dishIds} onChange={setDishIds} max={3} placeholder="Select dishes" /></Field>
        <Field step={4} title="Best for…"><ChipGroup label="Best for" options={meta?.bestFor ?? []} value={bestFor} onChange={setBestFor} /></Field>
        <Field step={5} title="Your rating"><StarInput label="Rating" value={rating} onChange={setRating} /></Field>
        <Field step={6} title="Tell others what to expect" hint="What stood out? Taste, portion, queue, vibe, value for money.">
          <textarea className="rc-input rc-textarea" rows={5} maxLength={MAX} value={text} onChange={e => setText(e.target.value)} placeholder="e.g. The ghee roast was crisp at the edges and the sambar was properly tangy. Portions are big enough to share…" aria-label="Your recommendation" />
          <p className={`rc-count-line ${len > 0 && len < MIN ? 'low' : ''}`}>{len}/{MAX} · minimum {MIN}</p>
          <AuthenticityCheck kind="rec" restaurantId={restaurant?.id ?? null} text={text} rating={rating} dishIds={dishIds} minLength={MIN} />
        </Field>
        <Field step={7} title="Proof you were there" hint="Your bill is checked against the restaurant name and date, then deleted."><ProofUpload restaurantId={restaurant?.id ?? null} proof={proof} onProof={setProof} /></Field>

        {rejected && <div className="rc-banner bad" role="alert"><div><strong>We couldn't publish this, it looks fake or low-effort.</strong>{rejected.flags.map(f => <small key={f.code}>• {f.label}</small>)}<small>Rewrite it in your own words with specifics, then post again.</small></div></div>}
        {error && <p className="rc-banner bad" role="alert"><span>{error}</span></p>}
        <div className="rc-submitrow">
          <button className="primary-button rc-wide" disabled={!!missing || busy}>{busy ? <Loader2 className="spin" size={16} /> : <Check size={16} />} Post & earn {meta?.rewards.recommendation ?? 20} coins</button>
          {missing && <small className="rc-hint" role="status">Next: {missing}.</small>}
        </div>
      </form>
      <EarnPanel />
    </div>
    <AnimatePresence>{done && <Modal title="Recommendation posted!" onClose={() => navigate('/discover')}>
      <div className="purchase-result reward-stage"><RewardBurst /><span className="reveal-kicker">BILL VERIFIED</span><h3>+{done.amount} coins</h3><p>added to your wallet. You'll earn <b>+{meta?.rewards.recommenderBonus ?? 30} coins</b> every time a student reviews your pick.</p></div>
      <div className="rc-row"><Link className="primary-button" to={`/recommendation/${done.id}`}>See my post</Link><Link className="soft-button" to="/market">Open Game Shop</Link></div>
    </Modal>}</AnimatePresence>
  </section>
}
