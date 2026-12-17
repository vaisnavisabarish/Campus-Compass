import {
  Anchor,
  BadgeIndianRupee,
  Gift,
  ShoppingBasket,
  Sprout,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'

export type Section = {
  label: string
  path: string
  icon: LucideIcon
}

export const sections: Section[] = [
  { label: 'My Farm', path: '/', icon: Sprout },
  { label: 'Animals', path: '/animals', icon: Warehouse },
  { label: 'Production', path: '/production', icon: BadgeIndianRupee },
  { label: 'Fishing', path: '/fishing', icon: Anchor },
  { label: 'Market', path: '/market', icon: ShoppingBasket },
  { label: 'Rewards', path: '/rewards', icon: Gift },
]

export type Supply = {
  name: string
  detail: string
  price: number
  currency: 'points' | 'coins'
  kind: 'wheat' | 'soy' | 'plot' | 'watering'
}

export const supplies: Supply[] = [
  { name: 'Wheat seeds', detail: 'A golden little beginning', price: 20, currency: 'points', kind: 'wheat' },
  { name: 'Soybean seeds', detail: 'Good things grow here', price: 35, currency: 'points', kind: 'soy' },
  { name: 'Farm plot', detail: 'A little more room to grow', price: 120, currency: 'coins', kind: 'plot' },
  { name: 'Watering can', detail: 'For future farm upgrades', price: 80, currency: 'coins', kind: 'watering' },
]

export const produce = [
  { name: 'Wheat', value: 12, inventory: 'Ready to grow' },
  { name: 'Soybeans', value: 18, inventory: 'Ready to grow' },
  { name: 'Fresh eggs', value: 24, inventory: 'A little collection' },
  { name: 'Creamy milk', value: 32, inventory: 'A little collection' },
  { name: 'River fish', value: 45, inventory: 'Coming soon' },
]