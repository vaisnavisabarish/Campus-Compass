import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { verifyTreasureGameplay } from './treasure-regressions.mjs'
import { MemoryRouter } from 'react-router-dom'

const server = await createServer({ cacheDir: 'node_modules/.vite-verification', server: { middlewareMode: true }, appType: 'custom' })
try {
  const model = await server.ssrLoadModule('/src/data/adventureModel.ts')
  const { dayKey, makeBoard, refreshDay, readPlayer, buy, dig, catchFish } = model
  const storage = new Map()
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  assert.equal(dayKey(new Date('2026-12-17T18:29:59Z')), '2026-12-17')
  assert.equal(dayKey(new Date('2026-12-17T18:30:00Z')), '2026-12-18')
  const themes = new Set(), sizes = new Set()
  let previous
  for (let i = 0; i < 365; i++) {
    const date = new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10)
    const board = makeBoard(date)
    assert.deepEqual(board, makeBoard(date), 'same day must produce the same board')
    assert.equal(board.tiles.length, board.cols * board.rows)
    assert.ok(board.treasures.every(t => t.reward.coins > 0))
    if (previous) assert.notEqual(board.theme, previous.theme, 'theme changes daily')
    themes.add(board.theme); sizes.add(`${board.cols}x${board.rows}`); previous = board
  }
  assert.equal(themes.size, 5); assert.equal(sizes.size, 5)
  const initial = readPlayer()
  assert.equal(initial.points, 500); assert.equal(initial.coins, 250)
  let p = buy(initial, 'axe5')
  assert.equal(p.points, 455); assert.equal(p.pickaxes, 10); assert.equal(p.coins, 250)
  assert.deepEqual(buy({ ...p, points: 0 }, 'axe1'), { ...p, points: 0 })
  assert.deepEqual(buy({ ...p, rod: 3 }, 'rod'), { ...p, rod: 3 })
  const upgraded = buy(p, 'rod')
  assert.equal(upgraded.coins, 100); assert.equal(upgraded.points, 455); assert.equal(upgraded.rod, 1)
  const board = p.board, single = board.treasures.find(t => t.type === 'single'), index = single.tileIds[0], reward = single.reward
  const opened = dig(p, index, p.day)
  assert.equal(opened.pickaxes, 9); assert.equal(opened.coins, 250 + reward.coins); assert.equal(opened.points, p.points)
  assert.equal(opened.totalDigs, 1); assert.deepEqual(dig(opened, index, p.day), opened)
  assert.deepEqual(dig({ ...p, pickaxes: 0 }, index, p.day), { ...p, pickaxes: 0 })
  assert.deepEqual(dig(p, index, '1999-01-01'), p)
  const missing = board.tiles.indexOf(null)
  if (missing !== -1) assert.deepEqual(dig(p, missing, p.day), p)
  const reset = refreshDay({ ...opened, coupons: [{ id: 'test', value: 50, expiry: '2030-01-01', redeemed: false }] }, '2030-01-01')
  assert.deepEqual(reset.dug, []); assert.equal(reset.pickaxes, opened.pickaxes); assert.equal(reset.totalDigs, 1)
  for (const field of ['points', 'coins', 'bait', 'rod', 'history', 'fish']) assert.deepEqual(reset[field], opened[field])
  assert.equal(reset.coupons.length, 1)
  for (let i = 0; i < 4; i++) {
    const caught = catchFish(upgraded, i, false)
    assert.equal(caught.coins, upgraded.coins + [10, 20, 50, 100][i] + 5)
    assert.equal(caught.bait, upgraded.bait - 1); assert.equal(caught.fish[i], 1); assert.equal(caught.points, upgraded.points)
  }
  assert.deepEqual(catchFish({ ...p, bait: 0 }, 0, false), { ...p, bait: 0 })
  const premium = buy(p, 'premium'), rare = catchFish(premium, 3, true)
  assert.equal(rare.premiumBait, 2); assert.equal(rare.bait, premium.bait)
  const special = board.treasures.find(t => t.type === 'special')
  if (special) {
    let found = p
    for (const id of special.tileIds) found = dig(found, id, p.day)
    assert.equal(found.coupons.length, 1); assert.ok(Date.parse(found.coupons[0].expiry) > Date.now())
    assert.equal(dig(found, special.tileIds[0], p.day).coupons.length, 1)
  }
  verifyTreasureGameplay(model)
  localStorage.setItem('swiggy-adventures-v1', JSON.stringify(opened))
  assert.deepEqual(readPlayer(), opened, 'reload preserves discoveries and economy')
  localStorage.setItem('swiggy-adventures-v1', 'broken json')
  assert.equal(readPlayer().points, 500)
  const { default: App } = await server.ssrLoadModule('/src/App.tsx')
  for (const [route, expected] of [['/', 'Your next adventure'], ['/treasure', 'Daily Treasure Hunt'], ['/fishing', 'Fishing Adventure'], ['/market', 'Game Shop'], ['/rewards', 'My Rewards']]) {
    const html = renderToString(createElement(MemoryRouter, { initialEntries: [route] }, createElement(App)))
    assert.ok(html.includes(expected), `${route} renders its screen`)
    assert.ok(!html.includes('My Farm') && !html.includes('WORM WORKSHOP'))
  }
  console.log('Passed: all five routes render through the preserved app shell.')
  console.log('Passed: 365 daily boards, IST midnight, reward coverage, purchases, currency isolation, dig guards, inventory carryover, fish rewards, and persistence.')
} finally { await server.close() }
