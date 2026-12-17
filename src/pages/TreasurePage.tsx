import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Coins, Gem, Pickaxe, Sparkles, Ticket, Trophy } from 'lucide-react'
import { Modal, PageHeading, ProgressBar } from '../components/common/GameUI'
import { useAdventure } from '../data/adventure'
import { dayKey, type Treasure } from '../data/adventureModel'
import { discoveryAt, treasureAt, type Discovery } from '../data/treasureBoard'
import { GameArt } from '../components/common/GameArt'
import { AnimatedNumber, RewardBurst } from '../components/common/GameEffects'

function DailyBoardStatus({ day, theme, fresh }: { day: string; theme: number; fresh: boolean }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const interval = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(interval) }, [])
  const remaining = Math.max(0, Math.floor((Date.parse(`${day}T00:00:00+05:30`) + 86400000 - now) / 1000))
  const countdown = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60].map(n => String(n).padStart(2, '0')).join(':')
  return <div className="daily-board-status"><span className="theme-badge"><i/>{['Ocean teal', 'Lavender skies', 'Coral & gold', 'Seafoam shores', 'Deep ocean'][theme]}{fresh && <b>NEW BOARD</b>}</span><span className="reset-clock">Next board in <strong>{countdown}</strong><small>Midnight IST</small></span></div>
}

function ChestArt({ special = false, spanning = false }: { special?: boolean; spanning?: boolean }) {
  return <svg viewBox="0 0 100 90" preserveAspectRatio={spanning ? "none" : "xMidYMid meet"} aria-hidden="true"><ellipse cx="50" cy="78" rx="40" ry="7" fill="#4c3776" opacity=".2"/><rect x="13" y="34" width="74" height="43" rx="8" fill={special ? '#9b68ce' : '#b67232'} stroke="#ffdf88" strokeWidth="4"/><path d="M13 45V29Q13 8 50 8T87 29V45Z" fill={special ? '#bd8ce5' : '#efb44d'} stroke="#ffdf88" strokeWidth="4"/><path d="M29 13V76M72 13V76" stroke="#ffdc80" strokeWidth="7"/><rect x="42" y="37" width="17" height="23" rx="4" fill="#fff2be"/><circle cx="50" cy="46" r="3" fill="#a17037"/></svg>
}
export default function TreasurePage() {
  const { player, dig } = useAdventure()
  const reduced = useReducedMotion()
  const board = player.board
  const total = board.tiles.filter(Boolean).length
  const unfinished = board.treasures.some(t => t.tileIds.length === 2 && t.tileIds.some(id => player.dug.includes(id)) && !player.treasureProgress[t.id]?.completed)
  const [impact, setImpact] = useState<number | null>(null)
  const [result, setResult] = useState<Treasure | null>(null)
  const [feedback, setFeedback] = useState<Discovery | null>(null)
  const [combinedReveal, setCombinedReveal] = useState<string | null>(null)
  const lock = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  useEffect(() => { if (timer.current) clearTimeout(timer.current); queueMicrotask(() => { setResult(null); setImpact(null); setFeedback(null); setCombinedReveal(null); lock.current = false }) }, [player.day])
  function discover(index: number) {
    if (lock.current || player.pickaxes < 1 || player.dug.includes(index) || dayKey() !== player.day) return
    if (!board.tiles[index]) return
    const outcome = discoveryAt(board, player.dug, player.treasureProgress, index)
    lock.current = true
    setImpact(index)
    setFeedback(null)
    setCombinedReveal(null)
    dig(index, player.day)
    const day = player.day
    timer.current = setTimeout(() => {
      setImpact(null); lock.current = false
      if (dayKey() !== day) return
      setFeedback(outcome)
      if (outcome.type === 'reward') {
        if (outcome.treasure.tileIds.length === 2) {
          lock.current = true
          setCombinedReveal(outcome.treasure.id)
          timer.current = setTimeout(() => { lock.current = false; if (dayKey() === day) setResult(outcome.treasure.reward) }, 450)
        } else setResult(outcome.treasure.reward)
      }
    }, 700)
  }
  return <section className="screen treasure-screen"><PageHeading eyebrow="ONE BOARD. A NEW DISCOVERY EVERY DAY." title="Daily Treasure Hunt" description="A little swing. A golden surprise. Your next discovery is just below the surface." />
    <DailyBoardStatus day={player.day} theme={board.theme} fresh={player.dug.length === 0}/>
    <div className={`treasure-land theme-${board.theme}`}><div className="island-cloud cloud-one"/><div className="island-cloud cloud-two"/><span className="island-sun"/><div className="land-hills"/><div className="environment-palm palm-left" aria-hidden="true"/><div className="environment-palm palm-right" aria-hidden="true"/><motion.div key={player.day} className="treasure-machine" initial={reduced ? false : { opacity: 0, y: 18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: .4 }}>
      <div className="machine-cap"><Sparkles size={20}/><span>THE DAILY DIG</span><Sparkles size={20}/></div>
      <div className="machine-header"><span><small>EXPLORER PROGRESS</small><strong>{player.dug.length} / {total} discoveries</strong></span><Trophy size={30}/></div><ProgressBar value={Math.round(player.dug.length / total * 100)} label={player.dug.length === total ? 'Board complete! Come back tomorrow.' : 'Break stones. Find hidden treasures.'} />
      <div className="board-frame"><i className="frame-bolt bolt-one"/><i className="frame-bolt bolt-two"/><i className="frame-bolt bolt-three"/><i className="frame-bolt bolt-four"/><div className="dig-board" style={{ '--columns': board.cols } as CSSProperties}>{board.tiles.map((tile, index) => {
        const position = { gridColumn: index % board.cols + 1, gridRow: Math.floor(index / board.cols) + 1 }
        if (!tile) return <div className="missing-tile" key={index} style={position}/>
        const treasure = treasureAt(board, index)
        const revealed = player.dug.includes(index) && impact !== index
        const paired = treasure && treasure.tileIds.length === 2
        const connected = paired && treasure.tileIds.some(id => id !== index && player.dug.includes(id))
        const highlight = !revealed && connected && impact === null
        const completed = treasure && player.treasureProgress[treasure.id]?.completed
        const label = !revealed ? `Dig tile ${index + 1}, costs one pickaxe${highlight ? ', connected treasure half' : ''}` : !treasure ? `Tile ${index + 1}: Nothing here` : paired ? `Tile ${index + 1}: ${completed ? treasure.reward.kind + ', completed' : 'Treasure half, find the other half'}` : `Tile ${index + 1}: ${treasure.reward.kind}, ${treasure.reward.coins} AC`
        return <motion.button type="button" key={`${player.day}-${index}`} style={position} className={`dig-tile ${revealed ? 'discovered' : ''} ${revealed && !treasure ? 'empty-stone' : ''} ${revealed && paired ? 'paired-stone' : ''} ${highlight ? 'connected-stone' : ''} ${treasure?.id === combinedReveal ? 'pair-celebrate' : ''} ${impact === index ? 'impact' : ''}`} disabled={player.dug.includes(index) || player.pickaxes < 1 || impact !== null} onClick={() => discover(index)} aria-label={label} animate={!reduced && impact === index ? { rotate: [0, 0, -5, 4, -2, 0], y: [0, 0, 2, 0, 4, 5], scaleY: [1, 1, .88, 1, .96, .96] } : { rotate: 0, y: revealed ? 4 : 0, scaleY: 1 }} transition={{ duration: .65, times: [0, .3, .42, .54, .75, 1] }}>
          {revealed ? !treasure ? <span className="empty-ground" aria-hidden="true"><i/><i/><i/></span> : paired ? <span className="half-marker">{completed ? 'FOUND' : '1/2'}</span> : <><span className="tile-reward"><Coins/></span><small>{treasure.reward.coins} AC</small></> : <><span className="tile-spark"><Gem size={19}/></span>{highlight && <span className="connection-marker" aria-hidden="true"><Sparkles size={13}/></span>}{impact === index && <><Pickaxe className="swing-pickaxe"/><span className="tile-crack"/>{[0, 1, 2, 3, 4].map(i => <i key={i} className={`dust dust-${i}`}/>)}</>}</>}
        </motion.button>
      })}
      {board.treasures.filter(t => t.tileIds.length === 2).map(treasure => {
        const visible = treasure.tileIds.filter(id => player.dug.includes(id) && impact !== id)
        if (!visible.length) return null
        const [a, b] = treasure.tileIds.map(id => board.tiles[id]!)
        const vertical = a!.col === b!.col
        const complete = visible.length === 2
        const firstVisible = visible.includes(treasure.tileIds[0]!)
        const clipPath = complete ? 'none' : vertical ? firstVisible ? 'inset(0 0 50% 0)' : 'inset(50% 0 0 0)' : firstVisible ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)'
        return <div key={treasure.id} aria-hidden="true" className={`treasure-span ${vertical ? 'span-vertical' : 'span-horizontal'} ${complete ? 'span-complete' : 'span-partial'} ${combinedReveal === treasure.id ? 'combined-reveal' : ''}`} style={{ gridColumn: `${Math.min(a!.col, b!.col) + 1} / span ${vertical ? 1 : 2}`, gridRow: `${Math.min(a!.row, b!.row) + 1} / span ${vertical ? 2 : 1}`, clipPath }}><ChestArt special={treasure.type === 'special'} spanning/>{complete && <span className="spanning-reward">{treasure.reward.coins} AC</span>}</div>
      })}</div></div>
      <div className={`dig-feedback feedback-${feedback?.type || 'idle'}`} role="status" aria-live="polite">{feedback?.type === 'empty' ? 'Nothing here! Keep exploring.' : feedback?.type === 'partial' ? 'Something valuable is buried here! Find the other half!' : feedback?.type === 'reward' ? feedback.treasure.tileIds.length === 2 ? 'Both halves uncovered. Treasure complete!' : 'A little golden discovery!' : feedback?.type === 'claimed' ? 'This treasure has already been collected.' : unfinished ? 'Find the other half! Follow the glowing stone to finish your treasure.' : 'Hidden treasures may stretch across two stones.'}</div>
      <div className="pickaxe-tray"><span className="inventory-pick"><Pickaxe size={32}/></span><span><small>YOUR PICKAXES</small><strong>{player.pickaxes} ready to dig</strong></span><Link to="/market" className="primary-button">Get more</Link></div>
      <p className="machine-note">One pickaxe per tile · unused pickaxes carry forward</p>
    </motion.div><div className="treasure-footer"><ChestArt/><span><b>A fresh adventure at midnight IST</b><small>{player.day} · {board.cols} × {board.rows} · rewards and inventory stay yours</small></span></div></div>
    <p className="demo-notice" role="status">{player.pickaxes === 0 ? 'Out of pickaxes. Visit the Game Shop to spend demo Swiggy Points.' : 'Many stones are empty. Larger treasures need two stones. All rewards are simulated.'}</p>
    <AnimatePresence>{result && <Modal title={result.coupon ? 'A very special discovery!' : 'You struck gold!'} onClose={() => setResult(null)}><div className={`treasure-result reward-stage ${result.kind.includes('chest') ? 'rare-reveal' : ''}`}><RewardBurst rare={result.kind.includes('chest')}/><span className="reveal-kicker">{result.coupon ? 'SPECIAL TREASURE' : result.kind.includes('chest') ? 'GOLDEN DISCOVERY' : 'A LITTLE GOLDEN JOY'}</span>{result.kind.includes('chest') ? <ChestArt special={!!result.coupon}/> : <GameArt kind="coins"/>}<h3>{result.kind}</h3><strong className="reward-amount">+<AnimatedNumber value={result.coins}/></strong><span className="reward-unit">ADVENTURE COINS</span>{result.coupon && <p className="coupon-discovery"><Ticket size={18}/> Plus a ₹{result.coupon} simulated coupon!</p>}<p>Safely tucked into My Rewards. All rewards are simulated.</p></div><button className="primary-button full-button" onClick={() => setResult(null)}>Continue exploring <Sparkles size={16}/></button></Modal>}</AnimatePresence>
  </section>
}
