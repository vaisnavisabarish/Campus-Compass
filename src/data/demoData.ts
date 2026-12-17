import {
  Anchor,
  BadgeIndianRupee,
  Gift,
  ShoppingBasket,
  Compass,
  type LucideIcon,
} from 'lucide-react'

export type Section = {
  label: string
  path: string
  icon: LucideIcon
}

export const sections: Section[] = [
  { label: 'Home', path: '/', icon: Compass },
  { label: 'Fishing', path: '/fishing', icon: Anchor },
  { label: 'Treasure Hunt', path: '/treasure', icon: BadgeIndianRupee },
  { label: 'Game Shop', path: '/market', icon: ShoppingBasket },
  { label: 'My Rewards', path: '/rewards', icon: Gift },
]
