import { NavLink } from 'react-router-dom'
import { sections } from '../../data/demoData'

export function SideNavigation() {
  return <aside className="side-nav"><p className="nav-caption">YOUR ADVENTURE</p>{sections.map(({ label, path, icon: Icon }) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={20} strokeWidth={2.1} /><span>{label}</span>{label === 'My Rewards' && <i className="nav-spark" />}</NavLink>)}<div className="side-note"><div className="side-note-art"><span /><span /><span /></div><strong>A little wonder, every day.</strong><p>Discover treasures. Collect memories.</p></div></aside>
}

export function BottomNavigation() {
  return <nav className="bottom-nav" aria-label="Main navigation">{sections.map(({ label, path, icon: Icon }) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `bottom-link ${isActive ? 'active' : ''}`}><Icon size={21} strokeWidth={2.1} /><span>{label}</span></NavLink>)}</nav>
}