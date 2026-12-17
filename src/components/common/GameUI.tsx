import { AnimatePresence, motion } from 'framer-motion'
import { Coins, Sparkles, X } from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'
import { AnimatedNumber } from './GameEffects'
import { createPortal } from 'react-dom'

export function CurrencyPill({ kind, value }: { kind: 'points' | 'coins'; value: string }) {
  return (
    <div className={`currency-pill currency-${kind}`} aria-label={`${kind === 'points' ? 'Swiggy Points' : 'Adventure Coins'}: ${value}`}>
      <span className="currency-icon">{kind === 'points' ? <Sparkles size={16} /> : <Coins size={16} />}</span>
      <span className="currency-copy"><small>{kind === 'points' ? 'SWIGGY POINTS' : 'ADVENTURE COINS'}</small><strong><AnimatedNumber value={Number(value)} /></strong></span>
      <span className="currency-add" aria-hidden="true">+</span>
    </div>
  )
}

export function PageHeading({ eyebrow, title, description, aside }: { eyebrow: string; title: string; description: string; aside?: ReactNode }) {
  return (
    <div className="page-heading">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>
      {aside && <div className="heading-aside">{aside}</div>}
    </div>
  )
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return <div className="progress-wrap"><div className="progress-label"><span>{label}</span><strong>{value}%</strong></div><div className="progress-track"><motion.div className="progress-fill" initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.9, ease: 'easeOut' }} /></div></div>
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const panel = useRef<HTMLElement>(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current()
      if (event.key !== 'Tab') return
      const controls = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], select:not(:disabled), [tabindex="0"]')
      if (!controls?.length) { event.preventDefault(); return }
      const first = controls[0]!, last = controls[controls.length - 1]!
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', handleKey)
    return () => { window.removeEventListener('keydown', handleKey); document.body.style.overflow = oldOverflow; previous?.focus() }
  }, [])

  if (typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence propagate>
      <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <motion.section ref={panel} tabIndex={-1} className="modal-panel" role="dialog" aria-modal="true" aria-label={title} initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }}>
          <button type="button" className="icon-button modal-close" aria-label="Close preview" onClick={onClose}><X size={19} /></button>
          <p className="eyebrow">SWIGGY ADVENTURES</p><h2>{title}</h2>{children}
        </motion.section>
      </motion.div>
    </AnimatePresence>, document.body
  )
}
