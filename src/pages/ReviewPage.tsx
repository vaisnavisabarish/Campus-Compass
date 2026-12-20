import { AnimatePresence } from 'framer-motion'
import { Check, Loader2, MessageSquareQuote } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import type { Authenticity, Dish, Proof, Rec } from '../api/types'
import { RewardBurst } from '../components/common/GameEffects'
import { Modal, PageHeading } from '../components/common/GameUI'
import { AuthenticityCheck, ChipGroup, DishPicker, Field, ProofUpload, Stars, StarInput } from '../components/recs/RecParts'
import { useAuth } from '../data/auth'
import { EarnPanel } from './RecommendPage'

const MIN = 30, MAX = 500

export default function ReviewPage() {
  const { id } = useParams()
  const recId = Number(id)
  const { meta, setBalance, refresh } = useAuth()
  const navigate = useNavigate()
  const [rec, setRec] = useState<Rec | null>(null)
  const [dishes, setDishes] = useState<Dish[]>([])
  const [loadError, setLoadError] = useState('')
  const [price, setPrice] = useState('')
  const [dishIds, setDishIds] = useState<number[]>([])
  const [matched, setMatched] = useState('')
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [proof, setProof] = useState<Proof | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rejected, setRejected] = useState<Authenticity | null>(null)
  const [done, setDone] = useState<{ mine: number; bonus: number } | null>(null)

  useEffect(() => { api.rec(recId).then(r => { setRec(r.recommendation); setDishes(r.restaurantDishes) }).catch(e => setLoadError(e.message)) }, [recId])
  if (!Number.isInteger(recId)) return <Navigate to="/discover" replace />
  if (loadError) return <section className="screen"><p className="rc-banner bad" role="alert">{loadError}</p><Link className="soft-button" to="/discover">Back to Discover</Link></section>
  if (!rec) return <section className="screen"><p className="rc-count" role="status">Loading…</p></section>
  if (rec.mine) return <Navigate to={`/recommendation/${rec.id}`} replace />

  const len = text.trim().length
  const missing = !price ? 'Tell us what you paid per person' : !matched ? 'Say whether it lived up to the recommendation' : !rating ? 'Give a star rating' : len < MIN ? `Write at least ${MIN} characters` : !proof?.usable ? 'Upload a bill that matches the restaurant' : ''

  async function submit() {
    if (missing || !proof || !rec) return
    setBusy(true); setError(''); setRejected(null)
    try {
      const r = await api.postReview(rec.id, { priceBucket: price, dishIds, rating, matchedRec: matched, text: text.trim(), proofId: proof.proofId })
      setBalance(r.wallet.balance); void refresh()
      setDone({ mine: r.reward.reviewer, bonus: r.reward.recommenderBonus })
    } catch (e) {
      if (e instanceof ApiError && e.code === 'fake_review') setRejected(e.data.authenticity as Authenticity)
      else if (e instanceof ApiError && e.code === 'invalid_proof') { setProof(null); setError(e.message) }
      else setError(e instanceof ApiError ? e.message : 'Could not post. Try again.')
    } finally { setBusy(false) }
  }

  return <section className="screen review-screen">
    <PageHeading eyebrow="BASED ON A STUDENT'S RECOMMENDATION" title={`Review ${rec.restaurant.name}`} description="Ate there after reading this pick? Tell the next student how it really was." aside={<span className="soft-tag">+{meta?.rewards.review ?? 10} coins for you</span>} />
    <div className="rc-form-grid">
      <form className="game-panel rc-form" onSubmit={e => { e.preventDefault(); void submit() }} noValidate>
        <blockquote className="rc-quote"><MessageSquareQuote size={20} />
          <div><small>RECOMMENDED BY <b>{rec.author.handle}</b> · {rec.author.college}</small>
            <p>{rec.text}</p>
            <span className="rc-quote-meta"><Stars value={rec.rating} size={13} /> {rec.priceLabel} pp · Try: {rec.dishes.map(d => d.name).join(', ')}</span></div></blockquote>
        <Field step={1} title="What did you pay per person?"><ChipGroup label="Price per person" options={(meta?.priceBuckets ?? []).map(b => ({ id: b.id, label: b.label }))} value={price} onChange={setPrice} /></Field>
        <Field step={2} title="Which dishes did you try?" hint="Optional. Pick up to 3."><DishPicker dishes={dishes} value={dishIds} onChange={setDishIds} max={3} placeholder="Select dishes you tried" /></Field>
        <Field step={3} title="Did it live up to the recommendation?"><ChipGroup label="Matched the recommendation" options={meta?.matchOptions ?? []} value={matched} onChange={setMatched} /></Field>
        <Field step={4} title="Your rating"><StarInput label="Rating" value={rating} onChange={setRating} /></Field>
        <Field step={5} title="Your honest take" hint="Agree or disagree. What would you tell the next student?">
          <textarea className="rc-input rc-textarea" rows={4} maxLength={MAX} value={text} onChange={e => setText(e.target.value)} aria-label="Your review" placeholder="e.g. Tried the paneer tikka. Smoky and soft, but the wait was around 25 minutes at 8pm…" />
          <p className={`rc-count-line ${len > 0 && len < MIN ? 'low' : ''}`}>{len}/{MAX} · minimum {MIN}</p>
          <AuthenticityCheck kind="review" restaurantId={rec.restaurant.id} text={text} rating={rating} dishIds={dishIds} minLength={MIN} />
        </Field>
        <Field step={6} title="Proof you were there" hint="Upload your own bill from this restaurant."><ProofUpload restaurantId={rec.restaurant.id} proof={proof} onProof={setProof} /></Field>
        {rejected && <div className="rc-banner bad" role="alert"><div><strong>We couldn't publish this, it looks fake or low-effort.</strong>{rejected.flags.map(f => <small key={f.code}>• {f.label}</small>)}</div></div>}
        {error && <p className="rc-banner bad" role="alert"><span>{error}</span></p>}
        <div className="rc-submitrow">
          <button className="primary-button rc-wide" disabled={!!missing || busy}>{busy ? <Loader2 className="spin" size={16} /> : <Check size={16} />} Post review & earn {meta?.rewards.review ?? 10} coins</button>
          {missing && <small className="rc-hint" role="status">Next: {missing}.</small>}
        </div>
      </form>
      <EarnPanel />
    </div>
    <AnimatePresence>{done && <Modal title="Review posted!" onClose={() => navigate(`/recommendation/${rec.id}`)}>
      <div className="purchase-result reward-stage"><RewardBurst /><span className="reveal-kicker">BILL VERIFIED</span><h3>+{done.mine} coins</h3><p>added to your wallet.{done.bonus > 0 && <> <b>{rec.author.handle}</b> earned <b>+{done.bonus} coins</b> for the pick that led you there.</>}</p></div>
      <div className="rc-row"><Link className="primary-button" to={`/recommendation/${rec.id}`}>See the thread</Link><Link className="soft-button" to="/market">Open Game Shop</Link></div>
    </Modal>}</AnimatePresence>
  </section>
}
