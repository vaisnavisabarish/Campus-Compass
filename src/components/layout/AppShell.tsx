import { Outlet } from 'react-router-dom'
import { BottomNavigation, SideNavigation } from './Navigation'
import TopBar from './TopBar'

export default function AppShell() {
  return <div className="app-shell"><TopBar /><div className="app-body"><SideNavigation /><main className="main-content"><Outlet /></main></div><BottomNavigation /><div className="demo-ribbon">DEMO FARM · BALANCES ARE SIMULATED</div></div>
}