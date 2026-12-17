import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { useEffect, type CSSProperties } from 'react'

export function AnimatedNumber({ value }: { value: number }) {
  const target = useMotionValue(value)
  const spring = useSpring(target, { stiffness: 170, damping: 25 })
  const display = useTransform(spring, n => Math.round(n).toLocaleString('en-IN'))
  const reduced = useReducedMotion()
  useEffect(() => { target.set(value) }, [value, target])
  return reduced ? <span>{value.toLocaleString('en-IN')}</span> : <motion.span>{display}</motion.span>
}

export function RewardBurst({ rare = false }: { rare?: boolean }) {
  return <div className={`reward-burst ${rare ? 'rare-burst' : ''}`} aria-hidden="true">{Array.from({ length: rare ? 16 : 10 }, (_, i) => {
    const angle = i * 2.399
    return <i key={i} style={{ '--dx': `${Math.cos(angle) * (65 + i * 5)}px`, '--dy': `${Math.sin(angle) * (65 + i * 5)}px`, '--delay': `${i * 25}ms` } as CSSProperties}>{i % 3 === 0 ? '✦' : ''}</i>
  })}</div>
}
