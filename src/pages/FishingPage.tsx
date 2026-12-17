import { motion } from 'framer-motion'
import { Anchor, Fish, Sparkles, Waves } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdventure } from '../data/adventure'
import { Modal, PageHeading } from '../components/common/GameUI'

function PondIllustration() {
  return <svg viewBox="0 0 700 360" className="fishing-pond-svg" role="img" aria-label="Illustrated blue fishing pond with a small wooden dock"><defs><linearGradient id="fishingWater" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#9bdae0" /><stop offset="1" stopColor="#50a7ba" /></linearGradient><pattern id="fishingRipples" width="90" height="45" patternUnits="userSpaceOnUse"><path d="M9 22q19-12 39 0t39 0" fill="none" stroke="#ddfbef" strokeWidth="3" opacity=".75"><animateTransform attributeName="transform" type="translate" values="0 0;14 0;0 0" dur="5s" repeatCount="indefinite" /></path></pattern></defs><ellipse cx="352" cy="290" rx="290" ry="37" fill="#557a49" opacity=".17" /><path d="M67 184q38-103 184-128t282 60q94 75 29 155t-256 56Q131 311 81 247q-29-33-14-63" fill="#d5cb8e" /><path d="M84 178q31-84 171-104t250 53q83 63 26 132t-226 46Q137 287 98 234q-25-30-14-56" fill="url(#fishingWater)" /><path d="M84 178q31-84 171-104t250 53q83 63 26 132t-226 46Q137 287 98 234q-25-30-14-56" fill="url(#fishingRipples)" /><path d="m338 100 80-31 152 39-82 31z" fill="#cf9560" stroke="#9b6946" strokeWidth="4" /><path d="m343 104 3 49m28-38 3 50m29-39 3 49m29-39 3 48m29-38 3 48" stroke="#e9bb80" strokeWidth="5" /><path d="m557 117 25-71m-25 71-32 9m32-9 32 10" fill="none" stroke="#895c3d" strokeWidth="5" strokeLinecap="round" /><path d="M582 46q24 24 11 57" fill="none" stroke="#fff6db" strokeWidth="3" /><circle cx="595" cy="107" r="5" fill="#f2d47d" /><ellipse cx="239" cy="193" rx="35" ry="14" fill="#56a4ad" opacity=".7" /><path d="M204 193q35-25 69 0-34 25-69 0m69 0 19-14v28z" fill="#edc86f" /><circle cx="220" cy="190" r="2.5" fill="#483f35" /><path d="M152 158q25-13 51 0m-68 45q22-10 45 0m217-77q23-12 45 0" fill="none" stroke="#effff1" strokeWidth="3" strokeLinecap="round" opacity=".9" /><circle cx="124" cy="126" r="5" fill="#fff3c9"><animate attributeName="cy" values="126;119;126" dur="3s" repeatCount="indefinite" /></circle><circle cx="508" cy="230" r="4" fill="#fff3c9"><animate attributeName="cy" values="230;225;230" dur="4s" repeatCount="indefinite" /></circle></svg>
}

export default function FishingPage() {
  const { player, catchFish } = useAdventure()
  const [casting, setCasting] = useState(false)
  const [premium, setPremium] = useState(false)
  const [caught, setCaught] = useState<number | null>(null)
  const locked = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const varieties = ['Goldfish', 'Blue Tang', 'Koi', 'Golden Fish']
  const rewards = [10, 20, 50, 100]
  const available = premium ? player.premiumBait : player.bait
  function cast() {
    if (locked.current || available < 1) return
    locked.current = true
    const roll = Math.random()
    const index = roll < (premium ? .3 : .5) ? 0 : roll < (premium ? .6 : .8) ? 1 : roll < (premium ? .88 : .96) ? 2 : 3
    catchFish(index, premium)
    setCasting(true)
    timer.current = setTimeout(() => { setCaught(index); setCasting(false); locked.current = false }, 1800)
  }
  return <section className="screen">
    <PageHeading eyebrow="THE QUIET POND" title="Fishing Adventure" description="Cast a line, catch a little wonder. Four fish are waiting to be discovered." aside={<span className="soft-tag bait-count"><Anchor size={15} /> {player.bait + player.premiumBait} bait</span>} />
    <article className="fishing-feature"><div className={`fishing-art-wrap ${casting ? 'casting' : ''}`}><div className="pond-sun"><Sparkles size={17} /></div><PondIllustration /><span className="pond-caption"><Waves size={16} /> {casting ? 'A ripple... a nibble... reel it in!' : 'A peaceful spot by the water'}</span></div><div className="fishing-action-panel"><p className="eyebrow">THE FISHING SPOT</p><h2>{casting ? 'Something is nibbling!' : 'A whole pond of possibilities.'}</h2><p className="fishing-description">Each cast uses one bait. Fish earn Adventure Coins, and your collection stays with you.</p><div className="bait-inventory"><span className="bait-icon"><Anchor size={18} /></span><span><small>YOUR BAIT INVENTORY</small><strong>{player.bait} basic / {player.premiumBait} premium</strong></span></div><label className="fish-choice">Cast with <select value={premium ? 'premium' : 'basic'} disabled={casting} onChange={e => setPremium(e.target.value === 'premium')}><option value="basic">Basic bait</option><option value="premium">Premium bait</option></select></label><motion.button type="button" className="primary-button" whileTap={{ scale: .97 }} disabled={casting || available < 1} onClick={cast}><Fish size={18} />{casting ? 'Reeling in...' : available ? 'Cast a line' : 'No bait of this type'}</motion.button><p><Link className="method-link" to="/market">Get bait & upgrade your rod</Link></p><small className="fishing-disclaimer">Rod level {player.rod} / +{player.rod * 5} AC per catch. All rewards are simulated.</small></div></article>
    <div className="fish-collection"><div><span className="collection-fish-icon"><Fish size={19} /></span><span><strong>Your fish collection</strong><small>{player.fish.reduce((a, b) => a + b, 0)} fish caught / permanent collection</small></span></div><div className="fish-slots">{varieties.map((name, i) => <span className="caught-fish" key={name}><Fish size={22} style={{ color: ['#e9a052', '#4f9ab9', '#d37d71', '#c7a13b'][i], opacity: player.fish[i] ? 1 : .35 }} /><b>{name}</b><small>{rewards[i]} AC / caught: {player.fish[i]}</small></span>)}</div></div>
    {caught !== null && <Modal title="A lovely catch!" onClose={() => setCaught(null)}><div className="catch-reveal"><Fish/><h3>{varieties[caught]}</h3><strong>+{rewards[caught]! + player.rod * 5} Adventure Coins</strong><p>Added to your simulated fish collection.</p></div><button type="button" className="primary-button full-button" onClick={() => setCaught(null)}>Back to the pond</button></Modal>}
  </section>
}
