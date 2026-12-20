import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, Check, ChevronDown, FileImage, Loader2, MapPin, ScanLine, ShieldAlert, ShieldCheck, Star, UploadCloud, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../../api/client'
import type { Authenticity, Dish, Option, Proof, Rec } from '../../api/types'

/* ---------- small atoms ---------- */
export function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return <span className="rc-stars" role="img" aria-label={`${value} out of 5 stars`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} className={n <= Math.round(value) ? 'on' : ''} />)}</span>
}
export function StarInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const [hover, setHover] = useState(0)
  const words = ['', 'Not good', 'Meh', 'Good', 'Great', 'Loved it']
  return <div className="rc-starinput" role="radiogroup" aria-label={label}>
    {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= (hover || value) ? 'on' : ''} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => onChange(n)}><Star size={28} /></button>)}
    <span className="rc-starword">{words[hover || value] ?? ''}</span>
  </div>
}
export function VegDot({ veg }: { veg: boolean }) { return <span className={`rc-vegdot ${veg ? 'veg' : 'nonveg'}`} role="img" aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'}><i /></span> }

export function ChipGroup({ options, value, onChange, label }: { options: Option[]; value: string; onChange: (id: string) => void; label: string }) {
  return <div className="rc-chips" role="radiogroup" aria-label={label}>{options.map(o => <button type="button" role="radio" aria-checked={value === o.id} key={o.id} className={`rc-chip ${value === o.id ? 'active' : ''}`} onClick={() => onChange(o.id)}>{value === o.id && <Check size={14} />}{o.label}</button>)}</div>
}

export function Field({ step, title, hint, children, error }: { step?: number; title: string; hint?: string; children: ReactNode; error?: string }) {
  return <fieldset className="rc-field"><legend>{step != null && <b>{step}</b>}{title}</legend>{hint && <p className="rc-hint">{hint}</p>}{children}{error && <p className="rc-error" role="alert">{error}</p>}</fieldset>
}

/* ---------- dish dropdown (multi-select) ---------- */
export function DishPicker({ dishes, value, onChange, max = 3, placeholder = 'Select dishes' }: { dishes: Dish[]; value: number[]; onChange: (ids: number[]) => void; max?: number; placeholder?: string }) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()
  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])
  const shown = useMemo(() => dishes.filter(d => d.name.toLowerCase().includes(filter.toLowerCase())), [dishes, filter])
  const picked = dishes.filter(d => value.includes(d.id))
  const toggle = (id: number) => onChange(value.includes(id) ? value.filter(v => v !== id) : value.length >= max ? value : [...value, id])
  return <div className="rc-dish" ref={root}>
    <button type="button" className="rc-select" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(o => !o)} disabled={!dishes.length}>
      <span className={picked.length ? '' : 'placeholder'}>{dishes.length ? (picked.length ? `${picked.length} of ${max} selected` : placeholder) : 'Choose a restaurant first'}</span><ChevronDown size={18} className={open ? 'flip' : ''} />
    </button>
    {picked.length > 0 && <div className="rc-picked">{picked.map(d => <span className="rc-pill" key={d.id}><VegDot veg={d.isVeg} />{d.name}<button type="button" aria-label={`Remove ${d.name}`} onClick={() => toggle(d.id)}><X size={13} /></button></span>)}</div>}
    <AnimatePresence>{open && <motion.div className="rc-popover" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .15 }}>
      {dishes.length > 7 && <input className="rc-input rc-popsearch" placeholder="Search dishes" value={filter} onChange={e => setFilter(e.target.value)} aria-label="Search dishes" />}
      <ul id={listId} role="listbox" aria-multiselectable="true" aria-label="Dishes">
        {shown.map(d => { const on = value.includes(d.id), full = !on && value.length >= max
          return <li key={d.id} role="option" aria-selected={on} aria-disabled={full}><button type="button" disabled={full} className={on ? 'on' : ''} onClick={() => toggle(d.id)}><span className="rc-check">{on && <Check size={13} />}</span><VegDot veg={d.isVeg} /><span>{d.name}</span></button></li> })}
        {!shown.length && <li className="rc-none">No dish matches “{filter}”.</li>}
      </ul>
      <p className="rc-popfoot">Pick up to {max}. {value.length}/{max} chosen.</p>
    </motion.div>}</AnimatePresence>
  </div>
}

/* ---------- proof of visit: upload + OCR ---------- */
const ISSUE_TEXT: Record<string, string> = {
  restaurant_name_unclear: 'We could only partly read the restaurant name. Retake the photo with the bill header in view.',
  restaurant_name_mismatch: 'This bill does not look like it is from the restaurant you picked.',
  bill_too_old: 'This bill is older than 14 days. Only recent visits count.',
  bill_date_in_future: 'The date on this bill is in the future.',
  date_not_found: "We couldn't read a date on this bill, so it was accepted without a date check.",
}
export function ProofUpload({ restaurantId, proof, onProof }: { restaurantId: number | null; proof: Proof | null; onProof: (p: Proof | null) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  useEffect(() => { setPreview(null); setError('') }, [restaurantId])

  async function pick(file: File | undefined) {
    if (!file || !restaurantId) return
    setError(''); onProof(null)
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setError('Please choose a JPEG, PNG or WebP photo.'); return }
    if (file.size > 6 * 1024 * 1024) { setError('That photo is over 6 MB. Try a smaller one.'); return }
    setPreview(URL.createObjectURL(file)); setBusy(true)
    try { onProof(await api.uploadProof(restaurantId, file)) }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not read the bill. Try again.') }
    finally { setBusy(false); if (input.current) input.current.value = '' }
  }
  const ok = proof?.usable
  return <div className="rc-proof">
    <div className={`rc-drop ${drag ? 'drag' : ''} ${!restaurantId ? 'disabled' : ''}`} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files[0]) }}>
      {preview ? <div className="rc-thumb"><img src={preview} alt="Your bill, for verification only" />{busy && <span className="rc-scan"><ScanLine size={28} /></span>}</div> : <span className="rc-dropicon"><UploadCloud size={30} /></span>}
      <div className="rc-dropcopy">
        <strong>{busy ? 'Reading your bill…' : preview ? 'Bill uploaded' : 'Upload your bill or receipt'}</strong>
        <small>{restaurantId ? 'A clear photo of the bill with the restaurant name and date. It is read once, then deleted.' : 'Pick a restaurant first.'}</small>
        <button type="button" className="soft-button" disabled={!restaurantId || busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="spin" size={15} /> : <FileImage size={15} />}&nbsp;{preview ? 'Use a different photo' : 'Choose photo'}</button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => void pick(e.target.files?.[0])} />
      </div>
    </div>
    <AnimatePresence mode="wait">
      {error && <motion.p key="err" className="rc-banner bad" role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><ShieldAlert size={18} /><span>{error}</span></motion.p>}
      {proof && <motion.div key="proof" className={`rc-banner ${ok ? 'good' : 'bad'}`} role="status" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        {ok ? <BadgeCheck size={20} /> : <ShieldAlert size={20} />}
        <div><strong>{ok ? `Bill matched ${proof.restaurantName}` : 'We could not verify this bill'}</strong>
          <small>{ok ? `Match ${Math.round(proof.score * 100)}%${proof.extracted.total != null ? ` · total ₹${proof.extracted.total}` : ''}${proof.extracted.date ? ` · ${proof.extracted.date}` : ''}` : 'Retake the photo and make sure the restaurant name and date are visible.'}</small>
          {proof.issues.map(i => ISSUE_TEXT[i] && <small key={i}>• {ISSUE_TEXT[i]}</small>)}</div>
      </motion.div>}
    </AnimatePresence>
  </div>
}

/* ---------- fake-review check ---------- */
export function AuthenticityCheck({ kind, restaurantId, text, rating, dishIds, minLength }: { kind: 'rec' | 'review'; restaurantId: number | null; text: string; rating: number; dishIds: number[]; minLength: number }) {
  const [result, setResult] = useState<Authenticity | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const snapshot = useRef('')
  const key = `${restaurantId}|${text}|${rating}|${dishIds.join()}`
  useEffect(() => { if (result && snapshot.current !== key) setResult(null) }, [key, result])
  const ready = !!restaurantId && text.trim().length >= minLength && rating > 0
  async function run() {
    setBusy(true); setError('')
    try { const r = await api.authenticity({ kind, restaurantId: restaurantId!, text, rating, dishIds }); snapshot.current = key; setResult(r) }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Check failed. Try again.') }
    finally { setBusy(false) }
  }
  const pass = result?.verdict === 'pass'
  return <div className="rc-auth">
    <div className="rc-authrow"><button type="button" className="soft-button" disabled={!ready || busy} onClick={run}>{busy ? <Loader2 className="spin" size={15} /> : <ShieldCheck size={15} />}&nbsp;Check my review is genuine</button><small>{ready ? 'Optional preview. We also check when you post.' : 'Add a rating and at least ' + minLength + ' characters first.'}</small></div>
    {error && <p className="rc-error" role="alert">{error}</p>}
    {result && <motion.div className={`rc-banner ${pass ? 'good' : 'bad'}`} role="status" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
      <div className="rc-meter" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" /><circle cx="18" cy="18" r="15.5" strokeDasharray={`${result.score * .974} 100`} /></svg><b>{Math.round(result.score)}</b></div>
      <div><strong>{pass ? 'Reads like a genuine review' : 'This looks like a fake or low-effort review'}</strong>
        <small>Authenticity score {Math.round(result.score)}/100 · {result.engine === 'heuristic' ? 'pattern checks' : 'pattern checks + AI reviewer'}</small>
        {result.flags.map(f => <small key={f.code} className={`sev-${f.severity}`}>• {f.label}</small>)}</div>
    </motion.div>}
  </div>
}

/* ---------- recommendation card ---------- */
export function RecCard({ rec }: { rec: Rec }) {
  return <article className="rc-card">
    <header>
      <div><h3><Link to={`/recommendation/${rec.id}`}>{rec.restaurant.name}</Link></h3>
        <p className="rc-meta"><MapPin size={13} />{rec.restaurant.area}{rec.distanceKm != null && <b> · {rec.distanceKm} km</b>}</p></div>
      <div className="rc-score"><Stars value={rec.rating} /><small>{rec.rating}.0</small></div>
    </header>
    <div className="rc-tags"><span className="rc-tag price">{rec.priceLabel} per person</span><span className={`rc-tag ${rec.isVeg ? 'veg' : ''}`}>{rec.isVeg ? <><VegDot veg /> Veg dishes</> : 'Non-veg available'}</span><span className="rc-tag">{rec.bestForLabel}</span></div>
    <p className="rc-dishes"><b>Try:</b> {rec.dishes.map(d => d.name).join(' · ')}</p>
    <p className="rc-text">{rec.text}</p>
    <footer>
      <span className="rc-author"><i>{rec.author.handle.slice(0, 1)}</i><span><b>{rec.author.handle}</b><small>{rec.author.college}</small></span></span>
      <span className="rc-proofbadge"><BadgeCheck size={14} /> Bill verified</span>
    </footer>
    <div className="rc-cardlinks">
      <span>{rec.reviewCount} {rec.reviewCount === 1 ? 'review' : 'reviews'}{rec.agreePct != null && <> · <b>{rec.agreePct}%</b> agree</>}</span>
      <Link className="primary-button" to={`/recommendation/${rec.id}`}>{rec.mine ? 'See reviews' : 'Read & review'}</Link>
    </div>
  </article>
}
