import { AnimatePresence, motion } from 'framer-motion'
import { Coins, Sparkles, X } from 'lucide-react'
import { type ReactNode, useEffect } from 'react'

export function CurrencyPill({ kind, value }: { kind: 'points' | 'coins'; value: string }) {
  return (
    <div className={`currency-pill currency-${kind}`} aria-label={`${kind === 'points' ? 'Swiggy Points' : 'Farm Coins'}: ${value}`}>
      <span className="currency-icon">{kind === 'points' ? <Sparkles size={16} /> : <Coins size={16} />}</span>
      <span className="currency-copy"><small>{kind === 'points' ? 'SWIGGY POINTS' : 'FARM COINS'}</small><strong>{value}</strong></span>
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
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <AnimatePresence>
      <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <motion.section className="modal-panel" role="dialog" aria-modal="true" aria-label={title} initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }}>
          <button type="button" className="icon-button modal-close" aria-label="Close preview" onClick={onClose}><X size={19} /></button>
          <p className="eyebrow">A LITTLE PREVIEW</p><h2>{title}</h2>{children}
        </motion.section>
      </motion.div>
    </AnimatePresence>
  )
}