import {
  Anchor,
  BadgeIndianRupee,
  Gift,
  ShoppingBasket,
  Compass,
  Utensils,
  PenLine,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export type Section = {
  label: string
  path: string
  icon: LucideIcon
}
export type NavGroup = { caption: string; items: Section[] }

export const navGroups: NavGroup[] = [
  { caption: 'MY WALLET', items: [{ label: 'My Activity', path: '/activity', icon: Wallet }] },
  { caption: 'EARN COINS', items: [
    { label: 'Discover', path: '/discover', icon: Utensils },
    { label: 'Recommend', path: '/recommend', icon: PenLine },
  ] },
  { caption: 'PLAY & SPEND', items: [
    { label: 'Game Home', path: '/home', icon: Compass },
    { label: 'Fishing', path: '/fishing', icon: Anchor },
    { label: 'Treasure Hunt', path: '/treasure', icon: BadgeIndianRupee },
    { label: 'Game Shop', path: '/market', icon: ShoppingBasket },
    { label: 'My Rewards', path: '/rewards', icon: Gift },
  ] },
]
