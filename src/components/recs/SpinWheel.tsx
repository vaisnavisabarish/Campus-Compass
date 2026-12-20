import { animate, useMotionValue, useReducedMotion } from 'framer-motion'
import { Dices, Loader2, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../../api/client'

const COLORS = ['#fde3c4', '#dcebc8', '#fbe7a6', '#f9d3c1', '#d4e8e0', '#f3dcb3', '#e6e9b8', '#f7cfa4']
const SEG = 45
const point = (deg: number, r: number) => `${150 + r * Math.sin(deg * Math.PI / 180)} ${150 - r * Math.cos(deg * Math.PI / 180)}`

export function SpinWheel({ names, spinning, rotation, onSpin }: { names: string[]; spinning: boolean; rotation: ReturnType<typeof useMotionValue<number>>; onSpin: () => void }) {
  const group = useRef<SVGGElement>(null)
  useEffect(() => {
    const apply = (v: number) => group.current?.setAttribute('transform', `rotate(${v} 150 150)`)
    apply(rotation.get())
    return rotation.on('change', apply)
  }, [rotation])
  return <div className="rc-wheelwrap">
    <svg viewBox="0 0 300 300" className="rc-wheel" role="img" aria-label={`Name wheel with ${names.length} fun usernames`}>
      <circle cx="150" cy="150" r="146" fill="#e9b56b" />
      <g ref={group}>
        {names.map((n, i) => { const a = i * SEG
          return <g key={n}>
            <path d={`M150 150 L${point(a - SEG / 2, 138)} A138 138 0 0 1 ${point(a + SEG / 2, 138)} Z`} fill={COLORS[i % COLORS.length]} stroke="#fff8ec" strokeWidth="2" />
            <text transform={`rotate(${a - 90} 150 150)`} x="235" y="154" textAnchor="middle" className="rc-wheeltext">{n}</text>
          </g> })}
      </g>
      <circle cx="150" cy="150" r="24" fill="#fc8019" stroke="#fff8ec" strokeWidth="4" />
      <path d="M137 2 L163 2 L150 32 Z" fill="#493b2b" stroke="#fff8ec" strokeWidth="2" strokeLinejoin="round" />
    </svg>
    <button type="button" className="rc-spinbtn" onClick={onSpin} disabled={spinning || !names.length} aria-label="Spin the wheel"><Dices size={22} /></button>
  </div>
}

/** Fetches names, spins, lets the student keep the result. Used at sign-up and when changing the name later. */
export function NamePicker({ current, onKeep, keepLabel = 'Keep this name' }: { current?: string | null; onKeep: (handle: string) => Promise<void> | void; keepLabel?: string }) {
  const [names, setNames] = useState<string[]>([])
  const [landed, setLanded] = useState<string | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const rotation = useMotionValue(0)
  const reduced = useReducedMotion()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  async function load() {
    setError(''); setLanded(null)
    try { setNames((await api.wheel()).candidates) } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not load names.') }
  }
  useEffect(() => { void load(); return () => clearTimeout(timer.current) }, [])

  function spin() {
    if (spinning || !names.length) return
    setLanded(null); setError(''); setSpinning(true)
    const pick = crypto.getRandomValues(new Uint32Array(2))
    const k = pick[0]! % names.length
    const jitter = (pick[1]! % 21) - 10
    const now = ((rotation.get() % 360) + 360) % 360
    const delta = ((-(k * SEG) - jitter - now) % 360 + 360) % 360
    const target = rotation.get() + (reduced ? 0 : 360 * 4) + delta
    animate(rotation, target, { duration: reduced ? 0.3 : 4.4, ease: [0.12, 0.7, 0.1, 1] })
    timer.current = setTimeout(() => { setLanded(names[k]!); setSpinning(false) }, (reduced ? 0.3 : 4.4) * 1000 + 60)
  }
  async function keep() {
    if (!landed) return
    setBusy(true); setError('')
    try { await onKeep(landed) }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save that name.'); if (e instanceof ApiError && e.code === 'handle_taken') void load() }
    finally { setBusy(false) }
  }
  return <div className="rc-namepicker">
    <SpinWheel names={names} spinning={spinning} rotation={rotation} onSpin={spin} />
    <div className="rc-namecopy" aria-live="polite">
      {landed ? <><small>YOUR NAME IS</small><strong className="rc-landed">{landed}</strong></> : <><small>{current ? 'CURRENT NAME' : 'SPIN TO GET A NAME'}</small><strong className="rc-landed muted">{spinning ? 'Spinning…' : current ?? 'Tap the wheel'}</strong></>}
      <p>Only this fun name is shown on your posts. Never your real name or email.</p>
      <div className="rc-namebtns">
        <button type="button" className="primary-button" disabled={!landed || busy || spinning} onClick={keep}>{busy ? <Loader2 className="spin" size={15} /> : null}{keepLabel}</button>
        <button type="button" className="soft-button" disabled={spinning} onClick={spin}><Dices size={15} />&nbsp;{landed || current ? 'Spin again' : 'Spin'}</button>
        <button type="button" className="rc-linkbtn" disabled={spinning} onClick={() => void load()}><RefreshCw size={13} /> New names</button>
      </div>
      {error && <p className="rc-error" role="alert">{error}</p>}
    </div>
  </div>
}
