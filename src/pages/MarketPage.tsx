import { useState } from 'react'
import { motion } from 'framer-motion'
import { Anchor, Pickaxe, Fish, ShoppingBag, Sparkles, Coins } from 'lucide-react'
import { PageHeading } from '../components/common/GameUI'
import { useAdventure } from '../data/adventure'
import { products } from '../data/adventureModel'

export default function MarketPage() {
  const { player, buy } = useAdventure()
  const [category, setCategory] = useState('Treasure Hunt')
  const [message, setMessage] = useState('')
  return <section className="screen adventure-shop"><PageHeading eyebrow="A LITTLE GEAR. A LOT OF POSSIBILITY." title="Game Shop" description="Spend Swiggy Points on consumables. Use Adventure Coins for permanent equipment upgrades." aside={<span className="soft-tag"><ShoppingBag size={16}/> Demo purchases</span>}/>
    <div className="market-tabs" role="tablist" aria-label="Shop categories">{['Treasure Hunt', 'Fishing'].map(c => <button key={c} role="tab" aria-selected={category === c} className={category === c ? 'active' : ''} onClick={() => { setCategory(c); setMessage('') }}>{c === 'Fishing' ? <Fish size={18}/> : <Pickaxe size={18}/>} {c}</button>)}</div>
    <p className="shop-status" role="status">{message || `Inventory: ${player.pickaxes} pickaxes / ${player.bait} basic bait / ${player.premiumBait} premium bait / rod level ${player.rod}/3`}</p>
    <div className="supply-grid">{products.filter(p => p.category === category).map(item => {
      const affordable = (item.currency === 'SP' ? player.points : player.coins) >= item.price
      const max = item.field === 'rod' && player.rod >= 3
      const Icon = item.category === 'Treasure Hunt' ? Pickaxe : item.field === 'rod' ? Anchor : Fish
      return <motion.article className="supply-card" key={item.id} whileHover={{ y: -3 }}><div className="supply-art-bg"><Icon/><span className="item-ribbon">{item.currency === 'SP' ? 'CONSUMABLE' : 'PERMANENT UPGRADE'}</span></div><div className="supply-details"><h2>{item.name}</h2><p>{item.detail}</p><div className="price-line"><span className={`price-currency ${item.currency === 'SP' ? 'points' : 'coins'}`}>{item.currency === 'SP' ? <Sparkles size={16}/> : <Coins size={16}/>} {item.price} {item.currency}</span><button className="primary-button" disabled={!affordable || max} onClick={() => { buy(item.id); setMessage(`${item.name} purchased for ${item.price} ${item.currency}. Demo inventory updated.`) }}>{max ? 'Max level' : affordable ? 'Buy' : `Need ${item.currency}`}</button></div></div></motion.article>
    })}</div><p className="demo-notice">Simulated purchases only. Swiggy Points come from eligible purchases and approved recommendations. No real payment or reward issuance takes place.</p>
  </section>
}
