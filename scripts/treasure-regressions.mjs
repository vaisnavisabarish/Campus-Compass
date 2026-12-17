import assert from 'node:assert/strict'

export function verifyTreasureGameplay(model) {
  const { makeBoard, readPlayer, refreshDay, dig, dayKey } = model
  const NativeDate = Date
  let stamp = NativeDate.now()
  const saved = localStorage.getItem('swiggy-adventures-v1')
  const storageKey = 'swiggy-adventures-v1'
  globalThis.Date = class extends NativeDate {
    constructor(value) { super(value === undefined ? stamp : value) }
    static now() { return stamp }
  }
  let horizontal = 0, vertical = 0, irregular = 0, specials = 0
  const totals = { empty: 0, single: 0, large: 0, special: 0 }
  try {
    localStorage.setItem(storageKey, 'null')
    const base = readPlayer()
    for (let i = 0; i < 365; i++) {
      const day = new NativeDate(NativeDate.UTC(2026, 0, i + 1)).toISOString().slice(0, 10)
      stamp = NativeDate.parse(`${day}T06:00:00Z`)
      assert.equal(dayKey(), day)
      const board = makeBoard(day)
      const snapshot = JSON.stringify(board)
      const active = board.tiles.filter(Boolean)
      const empty = active.filter(t => !t.treasureId)
      totals.empty += empty.length
      assert.ok(empty.length >= Math.ceil(active.length / 2), 'most stones are empty')
      assert.deepEqual(board, makeBoard(day), 'date-seeded placements are deterministic')
      assert.ok(board.treasures.some(t => t.type === 'single'))
      assert.ok(board.treasures.some(t => t.tileIds.length === 2))
      if (board.tiles.some(t => !t)) irregular++
      const occupied = new Set(), ids = new Set()
      for (const treasure of board.treasures) {
        totals[treasure.type]++
        assert.ok(!ids.has(treasure.id)); ids.add(treasure.id)
        assert.equal(treasure.tileIds.length, treasure.type === 'single' ? 1 : 2)
        assert.ok(treasure.reward.coins > 0)
        for (const id of treasure.tileIds) {
          assert.ok(board.tiles[id], 'treasures never occupy holes or extend past edges')
          assert.ok(!occupied.has(id), 'no overlapping placements')
          occupied.add(id)
          assert.equal(board.tiles[id].treasureId, treasure.id)
          assert.equal(board.tiles[id].row, Math.floor(id / board.cols))
          assert.equal(board.tiles[id].col, id % board.cols)
        }
        if (treasure.tileIds.length === 2) {
          const [a, b] = treasure.tileIds.map(id => board.tiles[id])
          assert.equal(Math.abs(a.row - b.row) + Math.abs(a.col - b.col), 1, 'pairs are orthogonally adjacent without row wrapping')
          if (a.row === b.row) horizontal++; else vertical++
        }
      }
      for (const tile of active) if (tile.treasureId) assert.ok(ids.has(tile.treasureId), 'no orphaned references')
      const initial = { ...base, day, board, dug: [], treasureProgress: {}, pickaxes: active.length + 5 }
      const hole = board.tiles.indexOf(null)
      if (hole !== -1) assert.deepEqual(dig(initial, hole, day), initial)
      for (const invalid of [-1, board.tiles.length, 1.5, NaN]) assert.deepEqual(dig(initial, invalid, day), initial)
      const emptyResult = dig(initial, empty[0].id, day)
      assert.equal(emptyResult.pickaxes, initial.pickaxes - 1)
      assert.equal(emptyResult.coins, initial.coins)
      assert.deepEqual(emptyResult.history, initial.history)
      assert.deepEqual(emptyResult.coupons, initial.coupons)
      assert.ok(emptyResult.dug.includes(empty[0].id))
      assert.deepEqual(dig(emptyResult, empty[0].id, day), emptyResult, 'empty stones cannot be dug twice')
      for (const treasure of board.treasures) {
        for (const order of treasure.tileIds.length === 2 ? [treasure.tileIds, [...treasure.tileIds].reverse()] : [treasure.tileIds]) {
          let current = initial
          for (let part = 0; part < order.length; part++) {
            const before = current
            current = dig(current, order[part], day)
            assert.equal(current.pickaxes, before.pickaxes - 1)
            assert.equal(current.points, initial.points)
            assert.deepEqual(dig(current, order[part], day), current, 'double clicks never consume tools or issue duplicate rewards')
            const progress = current.treasureProgress[treasure.id]
            assert.deepEqual(new Set(progress.revealedTileIds), new Set(order.slice(0, part + 1)))
            if (part < order.length - 1) {
              assert.equal(current.coins, initial.coins, 'first half awards nothing')
              assert.deepEqual(current.coupons, initial.coupons)
              assert.deepEqual(current.history, initial.history)
              assert.equal(progress.completed, false); assert.equal(progress.claimed, false)
              localStorage.setItem(storageKey, JSON.stringify(current))
              assert.deepEqual(readPlayer(), current, 'refresh retains snapshot, partial progress and consumed tool')
              const tomorrow = new NativeDate(stamp + 86400000).toISOString().slice(0, 10)
              const reset = refreshDay(current, tomorrow)
              assert.deepEqual(reset.dug, []); assert.deepEqual(reset.treasureProgress, {})
              assert.equal(reset.board.day, tomorrow)
              for (const field of ['points', 'coins', 'pickaxes', 'bait', 'premiumBait', 'rod', 'fish', 'coupons', 'history', 'totalDigs']) assert.deepEqual(reset[field], current[field], `reset preserves ${field}`)
              current = readPlayer()
            } else {
              assert.equal(current.coins, initial.coins + treasure.reward.coins)
              assert.equal(current.pickaxes, initial.pickaxes - treasure.tileIds.length)
              assert.equal(progress.completed, true); assert.equal(progress.claimed, true)
              assert.equal(current.history.length, initial.history.length + 1)
              localStorage.setItem(storageKey, JSON.stringify(current))
              const restored = readPlayer()
              assert.deepEqual(restored, current, 'refresh retains completed claim')
              for (const id of order) assert.deepEqual(dig(restored, id, day), restored)
              const replay = { ...restored, dug: restored.dug.filter(id => id !== order[part]) }
              const replayed = dig(replay, order[part], day)
              assert.equal(replayed.coins, current.coins, 'claim flag independently prevents repeat issuance')
              assert.deepEqual(replayed.coupons, current.coupons)
              assert.deepEqual(replayed.history, current.history)
              if (treasure.reward.coupon) {
                specials++
                assert.equal(current.coupons.length, initial.coupons.length + 1)
                assert.equal(current.coupons.at(-1).id, treasure.id)
                assert.ok(NativeDate.parse(current.coupons.at(-1).expiry) > stamp)
              }
            }
          }
        }
      }
      let cleared = initial
      for (const tile of active) cleared = dig(cleared, tile.id, day)
      assert.equal(cleared.coins, initial.coins + board.treasures.reduce((sum, t) => sum + t.reward.coins, 0))
      assert.equal(cleared.pickaxes, 5)
      assert.equal(cleared.totalDigs, initial.totalDigs + active.length)
      assert.ok(Object.values(cleared.treasureProgress).every(p => p.completed && p.claimed))
      assert.equal(JSON.stringify(board), snapshot, 'digging never mutates the board layout')
      // Upgrade an existing save without clearing earned rewards or reopening old stones.
      const legacy = { ...initial, dug: active.slice(0, 3).map(t => t.id), coins: 777, pickaxes: 2 }
      delete legacy.board; delete legacy.treasureProgress
      localStorage.setItem(storageKey, JSON.stringify(legacy))
      const migrated = readPlayer()
      assert.equal(migrated.coins, 777); assert.equal(migrated.pickaxes, 2)
      assert.deepEqual(migrated.dug, legacy.dug)
      for (const id of legacy.dug) {
        assert.equal(migrated.board.tiles[id].treasureId, null)
        assert.deepEqual(dig(migrated, id, day), migrated)
      }
      localStorage.setItem(storageKey, JSON.stringify(migrated))
      assert.deepEqual(readPlayer(), migrated, 'migrated layout stays stable on the next reload')
    }
    assert.ok(horizontal > 0 && vertical > 0 && irregular > 0 && specials > 0)
    console.log(`Passed: 365 upgraded boards; ${horizontal} horizontal and ${vertical} vertical pairs; ${irregular} irregular boards; ${specials} coupon-claim cases. Empty, single, partial, completed, replay, refresh, migration and reset checks passed.`)
    console.log('Generated content counts:', totals)
  } finally {
    globalThis.Date = NativeDate
    localStorage.setItem(storageKey, saved ?? 'null')
  }
}
