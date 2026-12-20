import { Leaf, LocateFixed, Loader2, PenLine, Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { Rec } from '../api/types'
import { PageHeading } from '../components/common/GameUI'
import { RecCard } from '../components/recs/RecParts'
import { useAuth } from '../data/auth'
import { useGeo } from '../data/useGeo'

const RATINGS = [{ v: 0, l: 'Any rating' }, { v: 3, l: '3★ & up' }, { v: 4, l: '4★ & up' }, { v: 4.5, l: '4.5★ & up' }]
const PAGE = 12

export default function DiscoverPage() {
  const { meta } = useAuth()
  const geo = useGeo()
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [veg, setVeg] = useState(false)
  const [near, setNear] = useState(false)
  const [radius, setRadius] = useState(5)
  const [prices, setPrices] = useState<string[]>([])
  const [minRating, setMinRating] = useState(0)
  const [sort, setSort] = useState<'new' | 'rating' | 'near' | 'reviewed'>('new')
  const [items, setItems] = useState<Rec[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const seq = useRef(0)

  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 300); return () => clearTimeout(t) }, [q])
  useEffect(() => { if (near && !geo.coords && geo.state === 'idle') geo.ask() }, [near, geo])

  const location = near ? geo.coords : null
  const filterKey = JSON.stringify([debounced, veg, location, radius, prices, minRating, sort])
  const load = async (offset: number) => {
    const id = ++seq.current
    setLoading(true); setError('')
    try {
      const r = await api.recs({ q: debounced || undefined, veg, priceBucket: prices, minRating: minRating || undefined, sort: near && sort === 'new' ? 'near' : sort, lat: location?.lat, lng: location?.lng, radiusKm: radius, limit: PAGE, offset })
      if (id !== seq.current) return
      setItems(prev => offset ? [...prev, ...r.items] : r.items); setTotal(r.total)
    } catch (e) { if (id === seq.current) setError((e as Error).message) }
    finally { if (id === seq.current) setLoading(false) }
  }
  useEffect(() => { void load(0) }, [filterKey]) // eslint-disable-line

  const waitingForGeo = near && !geo.coords
  const active = [veg, near, prices.length > 0, minRating > 0].filter(Boolean).length
  const reset = () => { setVeg(false); setNear(false); setPrices([]); setMinRating(0); setQ(''); setSort('new'); geo.clear() }

  return <section className="screen discover-screen">
    <PageHeading eyebrow="STUDENT-VERIFIED PICKS" title="Discover" description="Real recommendations from students who actually ate there. Every post is backed by a verified bill." aside={<Link className="primary-button" to="/recommend"><PenLine size={16} /> Recommend a place</Link>} />

    <div className="rc-filterbar" role="search">
      <label className="rc-search"><Search size={17} /><input type="search" placeholder="Search restaurant, dish or area" value={q} onChange={e => setQ(e.target.value)} aria-label="Search recommendations" /></label>
      <button type="button" className="rc-filtertoggle soft-button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(o => !o)}><SlidersHorizontal size={15} />&nbsp;Filters{active ? ` (${active})` : ''}</button>
      <div className={`rc-filters ${filtersOpen ? 'open' : ''}`}>
        <button type="button" className={`rc-toggle ${near ? 'on' : ''}`} aria-pressed={near} onClick={() => setNear(n => !n)}><LocateFixed size={15} /> Near me</button>
        {near && <select className="rc-mini" value={radius} onChange={e => setRadius(Number(e.target.value))} aria-label="Search radius">{[2, 5, 10, 25].map(r => <option key={r} value={r}>within {r} km</option>)}</select>}
        <button type="button" className={`rc-toggle veg ${veg ? 'on' : ''}`} aria-pressed={veg} onClick={() => setVeg(v => !v)}><Leaf size={15} /> Veg only</button>
        <div className="rc-pricefilter" role="group" aria-label="Price per person">{meta?.priceBuckets.map(b => <button type="button" key={b.id} aria-pressed={prices.includes(b.id)} className={`rc-chip small ${prices.includes(b.id) ? 'active' : ''}`} onClick={() => setPrices(p => p.includes(b.id) ? p.filter(x => x !== b.id) : [...p, b.id])}>{b.label}</button>)}</div>
        <select className="rc-mini" value={minRating} onChange={e => setMinRating(Number(e.target.value))} aria-label="Minimum star rating">{RATINGS.map(r => <option key={r.v} value={r.v}>{r.l}</option>)}</select>
        <select className="rc-mini" value={sort} onChange={e => setSort(e.target.value as typeof sort)} aria-label="Sort by"><option value="new">Newest</option><option value="rating">Top rated</option><option value="reviewed">Most reviewed</option><option value="near" disabled={!location}>Nearest</option></select>
        {(active > 0 || q) && <button type="button" className="rc-linkbtn" onClick={reset}><X size={13} /> Clear</button>}
      </div>
    </div>

    {near && geo.state === 'asking' && <p className="rc-banner info" role="status"><Loader2 className="spin" size={16} /><span>Finding your location…</span></p>}
    {near && geo.state === 'denied' && <p className="rc-banner bad" role="status"><span>We couldn't get your location. Allow location access in your browser, or <button type="button" className="rc-linkbtn inline" onClick={geo.useDemo}>browse near Adyar, Chennai instead</button>.</span></p>}
    {near && geo.coords?.demo && <p className="rc-banner info" role="status"><span>Showing places near Adyar, Chennai.</span></p>}

    <p className="rc-count" role="status" aria-live="polite">{loading && !items.length ? 'Loading…' : waitingForGeo ? 'Waiting for location…' : `${total} recommendation${total === 1 ? '' : 's'}`}</p>
    {error && <p className="rc-banner bad" role="alert"><span>{error}</span><button type="button" className="soft-button" onClick={() => void load(0)}>Retry</button></p>}
    <div className="rc-grid">{items.map(r => <RecCard key={r.id} rec={r} />)}</div>
    {!loading && !items.length && !error && !waitingForGeo && <div className="empty-collection"><h3>Nothing matches yet.</h3><p>Try widening your filters, or be the first to recommend a place.</p><div className="rc-row"><button className="soft-button" onClick={reset}>Clear filters</button><Link className="primary-button" to="/recommend">Recommend a place</Link></div></div>}
    {items.length < total && <div className="rc-more"><button className="soft-button" disabled={loading} onClick={() => void load(items.length)}>{loading ? <Loader2 className="spin" size={15} /> : null} Show more</button></div>}
  </section>
}
