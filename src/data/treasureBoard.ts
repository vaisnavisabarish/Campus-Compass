export type TreasureReward = { kind: string; coins: number; coupon?: number }
export type BoardTile = { id: number; row: number; col: number; treasureId: string | null }
export type PlacedTreasure = { id: string; type: 'single' | 'large' | 'special'; tileIds: number[]; reward: TreasureReward }
export type TreasureBoard = { version: 2; day: string; cols: number; rows: number; theme: number; tiles: (BoardTile | null)[]; treasures: PlacedTreasure[] }
export type TreasureProgress = { revealedTileIds: number[]; completed: boolean; claimed: boolean }

// Weights describe CONTENTS, not tile rolls. Each large/special content costs two spaces.
export const DISCOVERY_WEIGHTS = { empty: 65, single: 25, large: 9, special: 1 } as const
// Existing demo reward denominations are retained and centralized here.
export const TREASURE_REWARDS = {
  small: { kind: 'Small coin pile', coins: 10 },
  medium: { kind: 'Medium coin pile', coins: 25 },
  large: { kind: 'Large chest', coins: 60 },
  gold: { kind: 'Gold chest', coins: 120 },
  special: { kind: 'Special chest', coins: 80, coupon: 50 },
} satisfies Record<string, TreasureReward>

export function makeBoard(day: string, previouslyDug: number[] = []): TreasureBoard {
  let seed = Array.from(day).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const theme = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000) % 5
  const [cols, rows] = [[4, 4], [5, 4], [5, 5], [6, 5], [6, 6]][theme]!
  const irregular = random() > .4
  const tiles: (BoardTile | null)[] = Array.from({ length: cols * rows }, (_, id) => irregular && [0, cols - 1, cols * (rows - 1)].includes(id) ? null : { id, row: Math.floor(id / cols), col: id % cols, treasureId: null })
  const reserved = new Set(previouslyDug)
  const available = new Set(tiles.filter((t): t is BoardTile => !!t && !reserved.has(t.id)).map(t => t.id))
  const counts = { empty: 0, single: 0, large: 0, special: 0 }
  const weighted = Object.entries(DISCOVERY_WEIGHTS) as [keyof typeof counts, number][]
  const weightSum = weighted.reduce((sum, [, weight]) => sum + weight, 0)
  // Draw content records against a space budget; a pair is one draw with a cost of two.
  for (let remaining = available.size; remaining > 0;) {
    let roll = random() * weightSum
    let type: keyof typeof counts = 'empty'
    for (const [kind, weight] of weighted) { roll -= weight; if (roll < 0) { type = kind; break } }
    const cost = type === 'large' || type === 'special' ? 2 : 1
    if (cost > remaining) type = 'empty'
    counts[type]++
    remaining -= type === 'large' || type === 'special' ? 2 : 1
  }
  // Small demo boards still offer a paired discovery, with a majority of stones empty.
  if (available.size >= 6 && counts.large + counts.special === 0) counts.large = 1
  if (available.size >= 3) counts.single = Math.max(1, counts.single)
  const occupied = () => counts.single + 2 * (counts.large + counts.special)
  while (occupied() > Math.floor(available.size / 2)) {
    if (counts.single > 1) counts.single--
    else if (counts.large > 0) counts.large--
    else if (counts.special > 0) counts.special--
    else { counts.single = 0; break }
  }
  const shuffle = <T,>(items: T[]) => {
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [items[i], items[j]] = [items[j]!, items[i]!] }
    return items
  }
  const edges: [number, number][] = []
  for (const id of available) {
    if (id % cols < cols - 1 && available.has(id + 1)) edges.push([id, id + 1])
    if (available.has(id + cols)) edges.push([id, id + cols])
  }
  shuffle(edges)
  const treasures: PlacedTreasure[] = []
  const place = (type: PlacedTreasure['type'], tileIds: number[], reward: TreasureReward) => {
    const id = `${day}:${type}:${tileIds.join('-')}`
    treasures.push({ id, type, tileIds, reward: { ...reward } })
    for (const tileId of tileIds) { tiles[tileId]!.treasureId = id; available.delete(tileId) }
  }
  // Reserve pairs before allocating any singles. Failed pair placement simply leaves empty stones.
  for (const type of ['special', 'large'] as const) {
    for (let i = 0; i < counts[type]; i++) {
      const pair = edges.find(([a, b]) => available.has(a) && available.has(b))
      if (!pair) break
      place(type, pair, type === 'special' ? TREASURE_REWARDS.special : random() < .5 ? TREASURE_REWARDS.large : TREASURE_REWARDS.gold)
    }
  }
  for (const id of shuffle([...available]).slice(0, counts.single)) place('single', [id], random() < .65 ? TREASURE_REWARDS.small : TREASURE_REWARDS.medium)
  return { version: 2, day, cols, rows, theme, tiles, treasures }
}

export function treasureAt(board: TreasureBoard, tileId: number) {
  const id = board.tiles[tileId]?.treasureId
  return id ? board.treasures.find(t => t.id === id) : undefined
}

export type Discovery = { type: 'empty'; tileId: number } | { type: 'partial' | 'reward' | 'claimed'; tileId: number; treasure: PlacedTreasure }
export function discoveryAt(board: TreasureBoard, dug: number[], progress: Record<string, TreasureProgress>, tileId: number): Discovery {
  const treasure = treasureAt(board, tileId)
  if (!treasure) return { type: 'empty', tileId }
  if (!treasure.tileIds.every(id => id === tileId || dug.includes(id))) return { type: 'partial', tileId, treasure }
  return { type: progress[treasure.id]?.claimed ? 'claimed' : 'reward', tileId, treasure }
}
