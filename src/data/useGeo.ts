import { useState } from 'react'

export type Coords = { lat: number; lng: number; demo?: boolean }
/** Browser location for the "Near me" filter. Falls back to a demo spot so the filter can be shown anywhere. */
export function useGeo() {
  const [coords, setCoords] = useState<Coords | null>(null)
  const [state, setState] = useState<'idle' | 'asking' | 'denied'>('idle')
  const ask = () => {
    if (!navigator.geolocation) { setState('denied'); return }
    setState('asking')
    navigator.geolocation.getCurrentPosition(p => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); setState('idle') }, () => setState('denied'), { timeout: 8000, maximumAge: 300000 })
  }
  const useDemo = () => { setCoords({ lat: 13.0067, lng: 80.2573, demo: true }); setState('idle') }
  return { coords, state, ask, useDemo, clear: () => { setCoords(null); setState('idle') } }
}
