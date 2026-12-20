import { NavLink } from 'react-router-dom'
import { navGroups } from '../../data/demoData'

export function SideNavigation({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  return <>
    <button type="button" className={`nav-scrim ${open ? 'show' : ''}`} aria-label="Close menu" tabIndex={open ? 0 : -1} onClick={onNavigate} />
    <aside id="main-menu" className={`side-nav ${open ? 'is-open' : 'is-closed'}`} aria-label="Main navigation" aria-hidden={!open}>
      {navGroups.map(group => <div className="nav-group" key={group.caption}>
        <p className="nav-caption">{group.caption}</p>
        {group.items.map(({ label, path, icon: Icon }) => <NavLink key={path} to={path} end={path === '/'} tabIndex={open ? 0 : -1} onClick={() => { if (window.matchMedia('(max-width: 1023px)').matches) onNavigate() }} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={20} strokeWidth={2.1} /><span>{label}</span>{label === 'My Rewards' && <i className="nav-spark" />}</NavLink>)}
      </div>)}
      <div className="side-note"><div className="side-note-art"><span /><span /><span /></div><strong>Eat. Recommend. Earn.</strong><p>Real visits, real bills, real rewards.</p></div>
    </aside>
  </>
}
