import { Outlet } from 'react-router-dom'
import { BottomNavigation, SideNavigation } from './Navigation'
import { useAdventure } from '../../data/adventure'
import TopBar from './TopBar'

export default function AppShell() {
  const { storageError } = useAdventure()
  return <div className="app-shell"><TopBar />{storageError && <p role="alert" className="storage-warning">Browser storage is unavailable. Progress will last only this session.</p>}<div className="app-body"><SideNavigation /><main className="main-content"><Outlet /></main></div><BottomNavigation /><div className="demo-ribbon">{storageError ? 'Storage unavailable; progress lasts this session only' : 'DEMO ADVENTURE / ALL REWARDS SIMULATED'}</div></div>
}
