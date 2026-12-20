import { useState } from 'react'

export const SITE_NAME = 'Plate Quest'

/**
 * Drop the official Swiggy logo SVG at public/swiggy-logo.svg to replace this mark everywhere.
 * If the file is missing the orange pin below is drawn instead.
 */
export function BrandMark({ size = 43 }: { size?: number }) {
  const [broken, setBroken] = useState(false)
  if (!broken) return <img className="brand-logo" src="/swiggy-logo.svg" width={size} height={size} alt="Swiggy" onError={() => setBroken(true)} />
  return <span className="brand-mark" style={{ width: size, height: size }} aria-label="Swiggy" role="img">S</span>
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return <span className={`brand-wordmark ${light ? 'light' : ''}`}><strong>swiggy</strong><span>PLATE QUEST</span></span>
}
