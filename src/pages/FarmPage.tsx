import { ArrowRight, CloudSun, Leaf, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import FarmEnvironment from '../components/farm/FarmEnvironment'
import { PageHeading } from '../components/common/GameUI'

export default function FarmPage() {
  return <section className="screen screen-farm">
    <PageHeading eyebrow="TUESDAY, 12 MAY · YOUR LITTLE CORNER OF THE WORLD" title="My Farm" description="A fresh new day, and plenty of room to grow." aside={<div className="streak-chip"><CloudSun size={18} /><span><b>Day 1</b><small>of your story</small></span></div>} />
    <FarmEnvironment />
    <div className="farm-below-grid">
      <article className="daily-note"><span className="note-icon"><Sparkles size={18} /></span><div><strong>Today feels full of promise</strong><p>Your first little harvest is ready when you are.</p></div><Link to="/market" aria-label="Visit the market"><ArrowRight size={19} /></Link></article>
      <div className="farm-quick-links"><Link to="/animals"><span className="quick-icon quick-green"><Leaf size={17} /></span><span><b>Care for the animals</b><small>Eggs & milk are waiting</small></span><ArrowRight size={17} /></Link><Link to="/production"><span className="quick-icon quick-orange"><Sparkles size={17} /></span><span><b>Visit the workshop</b><small>Your bait processor is ready</small></span><ArrowRight size={17} /></Link></div>
    </div>
  </section>
}