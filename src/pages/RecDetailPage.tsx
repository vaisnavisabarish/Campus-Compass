import { BadgeCheck, MapPin, MessageSquarePlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/client'
import type { Rec, Review } from '../api/types'
import { PageHeading } from '../components/common/GameUI'
import { Stars, VegDot } from '../components/recs/RecParts'
import { useAuth } from '../data/auth'

const MATCH: Record<string, string> = { yes: 'Spot on', mostly: 'Mostly matched', no: 'Not really' }

export default function RecDetailPage() {
  const { id } = useParams()
  const { meta } = useAuth()
  const navigate = useNavigate()
  const [rec, setRec] = useState<Rec | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [error, setError] = useState('')
  useEffect(() => { api.rec(Number(id)).then(r => { setRec(r.recommendation); setReviews(r.reviews) }).catch(e => setError(e.message)) }, [id])
  if (error) return <section className="screen"><p className="rc-banner bad" role="alert">{error}</p><Link className="soft-button" to="/discover">Back to Discover</Link></section>
  if (!rec) return <section className="screen"><p className="rc-count" role="status">Loading…</p></section>
  const reviewed = reviews.some(r => r.mine)
  const go = () => navigate(`/recommendation/${rec.id}/review`)
  return <section className="screen detail-screen">
    <PageHeading eyebrow="STUDENT RECOMMENDATION" title={rec.restaurant.name} description={`${rec.restaurant.area}${rec.distanceKm != null ? ` · ${rec.distanceKm} km away` : ''}`} aside={<Link className="soft-button" to="/discover">All picks</Link>} />
    <article className="game-panel rc-detail">
      <div className="rc-detailtop"><Stars value={rec.rating} size={20} /><span className="rc-tag price">{rec.priceLabel} per person</span><span className="rc-tag">{rec.bestForLabel}</span><span className="rc-proofbadge"><BadgeCheck size={14} /> Bill verified</span></div>
      <p className="rc-dishes"><b>Recommended dishes:</b> {rec.dishes.map(d => <span key={d.id} className="rc-pill"><VegDot veg={d.isVeg} />{d.name}</span>)}</p>
      <p className="rc-text full">{rec.text}</p>
      <footer><span className="rc-author"><i>{rec.author.handle.slice(0, 1)}</i><span><b>{rec.author.handle}</b><small>{rec.author.college}</small></span></span><span className="rc-meta"><MapPin size={13} /> {rec.reviewCount} {rec.reviewCount === 1 ? 'review' : 'reviews'}{rec.agreePct != null && <> · <b>{rec.agreePct}%</b> say it lived up</>}</span></footer>
      {rec.mine ? <p className="rc-hint">This is your recommendation. You earn +{meta?.rewards.recommenderBonus ?? 30} coins each time a student reviews it.</p>
        : reviewed ? <p className="rc-hint">You've already reviewed this pick. Thanks!</p>
        : <button className="primary-button" onClick={go}><MessageSquarePlus size={16} /> Been here? Post a review (+{meta?.rewards.review ?? 10} coins)</button>}
    </article>
    <div className="reward-section-heading"><h2>Reviews from students who followed this pick</h2><span>{reviews.length}</span></div>
    {!reviews.length && <div className="empty-collection"><h3>No reviews yet.</h3><p>Be the first to try it and tell others how it really was.</p></div>}
    <div className="rc-reviews">{reviews.map(v => <article className="game-panel rc-review" key={v.id}>
      <header><span className="rc-author"><i>{v.author.handle.slice(0, 1)}</i><span><b>{v.author.handle}</b><small>{v.author.college}</small></span></span><Stars value={v.rating} /></header>
      <div className="rc-tags"><span className={`rc-tag match-${v.matchedRec}`}>{MATCH[v.matchedRec]}</span><span className="rc-tag price">{v.priceLabel} pp</span>{v.dishes.map(d => <span className="rc-tag" key={d.id}>{d.name}</span>)}<span className="rc-proofbadge"><BadgeCheck size={14} /> Bill verified</span></div>
      <p className="rc-text full">{v.text}</p></article>)}</div>
  </section>
}
