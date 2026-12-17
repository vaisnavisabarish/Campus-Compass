import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Coins, Gem, Pickaxe, Sparkles, Ticket, Trophy } from 'lucide-react'
import { Modal, PageHeading, ProgressBar } from '../components/common/GameUI'
import { useAdventure } from '../data/adventure'
import { dayKey, makeBoard, type Treasure } from '../data/adventureModel'

function ChestArt({ special = false }: { special?: boolean }) {
  return <svg viewBox="0 0 100 90" aria-hidden="true"><ellipse cx="50" cy="78" rx="40" ry="7" fill="#4c3776" opacity=".2"/><rect x="13" y="34" width="74" height="43" rx="8" fill={special ? '#9b68ce' : '#b67232'} stroke="#ffdf88" strokeWidth="4"/><path d="M13 45V29Q13 8 50 8T87 29V45Z" fill={special ? '#bd8ce5' : '#efb44d'} stroke="#ffdf88" strokeWidth="4"/><path d="M29 13V76M72 13V76" stroke="#ffdc80" strokeWidth="7"/><rect x="42" y="37" width="17" height="23" rx="4" fill="#fff2be"/><circle cx="50" cy="46" r="3" fill="#a17037"/></svg>
}
export default function TreasurePage() {
  const { player, dig } = useAdventure()
  const board = makeBoard(player.day)
  const total = board.tiles.filter(Boolean).length
  const [impact, setImpact] = useState<number | null>(null)
  const [result, setResult] = useState<Treasure | null>(null)
  const lock = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  useEffect(() => { queueMicrotask(() => { setResult(null); setImpact(null); lock.current = false }) }, [player.day])
  function discover(index: number) {
    if (lock.current || player.pickaxes < 1 || player.dug.includes(index) || dayKey() !== player.day) return
    const reward = board.tiles[index]; if (!reward) return
    lock.current = true
    setImpact(index)
    dig(index, player.day)
    const day = player.day
    timer.current = setTimeout(() => { setImpact(null); lock.current = false; if (dayKey() === day) setResult(reward) }, 700)
  }
  return <section className="screen treasure-screen"><PageHeading eyebrow="ONE BOARD. A NEW DISCOVERY EVERY DAY." title="Daily Treasure Hunt" description="A little swing. A golden surprise. Your next discovery is just below the surface." />
    <div className={`treasure-land theme-${board.theme}`}><div className="island-cloud cloud-one"/><div className="island-cloud cloud-two"/><span className="island-sun"/><div className="land-hills"/><div className="treasure-machine">
      <div className="machine-cap"><Sparkles size={20}/><span>THE DAILY DIG</span><Sparkles size={20}/></div>
      <div className="machine-header"><span><small>EXPLORER PROGRESS</small><strong>{player.dug.length} / {total} discoveries</strong></span><Trophy size={30}/></div><ProgressBar value={Math.round(player.dug.length / total * 100)} label={player.dug.length === total ? 'Board complete! Come back tomorrow.' : 'Every tile holds a reward'} />
      <div className="board-frame"><i className="frame-bolt bolt-one"/><i className="frame-bolt bolt-two"/><i className="frame-bolt bolt-three"/><i className="frame-bolt bolt-four"/><div className="dig-board" style={{ '--columns': board.cols } as CSSProperties}>{board.tiles.map((reward, index) => {
        if (!reward) return <div className="missing-tile" key={index}/>
        const revealed = player.dug.includes(index) && impact !== index
        return <motion.button type="button" key={`${player.day}-${index}`} className={`dig-tile ${revealed ? 'discovered' : ''} ${impact === index ? 'impact' : ''}`} disabled={player.dug.includes(index) || player.pickaxes < 1 || impact !== null} onClick={() => discover(index)} aria-label={revealed ? `Tile ${index + 1}: ${reward.kind}, ${reward.coins} AC${reward.coupon ? ' and demo coupon' : ''}` : `Dig tile ${index + 1}, costs one pickaxe`} animate={impact === index ? { rotate: [0, -6, 5, -3, 0], y: [0, 2, 0, 5] } : { rotate: 0 }}>
          {revealed ? <><span className="tile-reward">{reward.kind.includes('chest') ? <ChestArt special={!!reward.coupon}/> : <Coins/>}</span><small>{reward.coins} AC</small>{reward.coupon && <Ticket className="tile-coupon" size={13}/>}</> : <><span className="tile-spark"><Gem size={19}/></span>{impact === index && <><Pickaxe className="swing-pickaxe"/><span className="tile-crack"/>{[0, 1, 2, 3, 4].map(i => <i key={i} className={`dust dust-${i}`}/>)}</>}</>}
        </motion.button>
      })}</div></div>
      <div className="pickaxe-tray"><span className="inventory-pick"><Pickaxe size={32}/></span><span><small>YOUR PICKAXES</small><strong>{player.pickaxes} ready to dig</strong></span><Link to="/market" className="primary-button">Get more</Link></div>
      <p className="machine-note">One pickaxe per tile · unused pickaxes carry forward</p>
    </div><div className="treasure-footer"><ChestArt/><span><b>A fresh adventure at midnight IST</b><small>{player.day} · {board.cols} × {board.rows} · rewards and inventory stay yours</small></span></div></div>
    <p className="demo-notice" role="status">{player.pickaxes === 0 ? 'Out of pickaxes. Visit the Game Shop to spend demo Swiggy Points.' : 'Tap any unopened tile to dig. All rewards are simulated.'}</p>
    {result && <Modal title={result.coupon ? 'A very special discovery!' : 'You struck gold!'} onClose={() => setResult(null)}><div className="treasure-result"><ChestArt special={!!result.coupon}/><h3>{result.kind}</h3><strong>+{result.coins} Adventure Coins</strong>{result.coupon && <p>Plus a ₹{result.coupon} simulated Swiggy coupon! View its expiry and terms in My Rewards.</p>}<p>Added to your demo rewards.</p></div><button className="primary-button full-button" onClick={() => setResult(null)}>Keep exploring</button></Modal>}
  </section>
}
