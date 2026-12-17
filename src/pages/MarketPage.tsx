import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Pickaxe, Fish, ShoppingBag, Sparkles, Coins, Check } from 'lucide-react'
import { Modal, PageHeading } from '../components/common/GameUI'
import { GameArt } from '../components/common/GameArt'
import { RewardBurst } from '../components/common/GameEffects'
import { useAdventure } from '../data/adventure'
import { products } from '../data/adventureModel'

export default function MarketPage() {
  const { player, buy } = useAdventure()
  const [category, setCategory] = useState('Treasure Hunt')
  const [message, setMessage] = useState('')
  const [purchased, setPurchased] = useState<typeof products[number] | null>(null)
  return <section className="screen adventure-shop"><PageHeading eyebrow="A LITTLE GEAR. A LOT OF POSSIBILITY." title="Game Shop" description="Spend Swiggy Points on consumables. Use Adventure Coins for permanent equipment upgrades." aside={<span className="soft-tag"><ShoppingBag size={16}/> Demo purchases</span>}/>
    <div className="market-tabs" role="tablist" aria-label="Shop categories">{['Treasure Hunt', 'Fishing'].map(c => <button key={c} role="tab" aria-selected={category === c} className={category === c ? 'active' : ''} onClick={() => { setCategory(c); setMessage('') }}>{c === 'Fishing' ? <Fish size={18}/> : <Pickaxe size={18}/>} {c}</button>)}</div>
    <p className="shop-status" role="status">{message || `Inventory: ${player.pickaxes} pickaxes / ${player.bait} basic bait / ${player.premiumBait} premium bait / rod level ${player.rod}/3`}</p>
    <div className="supply-grid">{products.filter(p => p.category === category).map(item => {
      const affordable = (item.currency === 'SP' ? player.points : player.coins) >= item.price
      const max = item.field === 'rod' && player.rod >= 3
      const art = item.category === 'Treasure Hunt' ? 'pickaxe' : item.field === 'rod' ? 'rod' : item.id === 'premium' ? 'premium' : 'bait'
      return <motion.article className={`supply-card shop-${item.category === 'Fishing' ? 'fishing' : 'treasure'}`} key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }}><div className="supply-art-bg"><GameArt kind={art}/><span className="item-ribbon">{item.currency === 'SP' ? 'CONSUMABLE' : 'PERMANENT UPGRADE'}</span><span className="product-quantity">{item.field === 'rod' ? `LEVEL ${player.rod}/3` : `×${item.quantity}`}</span></div><div className="supply-details"><h2>{item.name}</h2><p>{item.detail}</p><div className="price-line"><span className={`price-currency ${item.currency === 'SP' ? 'points' : 'coins'}`}>{item.currency === 'SP' ? <Sparkles size={16}/> : <Coins size={16}/>} {item.price} {item.currency}</span><button className="primary-button" disabled={!affordable || max} onClick={() => { buy(item.id); setMessage(`${item.name} purchased for ${item.price} ${item.currency}. Demo inventory updated.`); setPurchased(item) }}>{max ? 'Max level' : affordable ? 'Buy' : `Need ${item.currency}`}</button></div></div></motion.article>
    })}</div><p className="demo-notice">Simulated purchases only. Swiggy Points come from eligible purchases and approved recommendations. No real payment or reward issuance takes place.</p>
    <AnimatePresence>{purchased && <Modal title="All packed for adventure!" onClose={() => setPurchased(null)}><div className="purchase-result reward-stage"><RewardBurst/><span className="reveal-kicker">DEMO PURCHASE COMPLETE</span><GameArt kind={purchased.category === 'Treasure Hunt' ? 'pickaxe' : purchased.field === 'rod' ? 'rod' : purchased.id === 'premium' ? 'premium' : 'bait'}/><h3>{purchased.name}</h3><p><Check size={16}/> Added to your {purchased.field === 'rod' ? 'equipment' : 'inventory'}</p><div className={`purchase-receipt receipt-${purchased.currency}`}><span>Paid with {purchased.currency === 'SP' ? 'Swiggy Points' : 'Adventure Coins'}</span><strong>−{purchased.price} {purchased.currency}</strong></div><small>Simulated purchase. Your updated balance is shown above.</small></div><button className="primary-button full-button" onClick={() => setPurchased(null)}>Ready to explore</button></Modal>}</AnimatePresence>
  </section>
}
