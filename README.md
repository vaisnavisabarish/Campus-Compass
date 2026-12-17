# Swiggy Adventures

An existing React / TypeScript / Vite game transformed into daily treasure hunting and fishing. The shared navigation, responsive shell, modal, currency components, reward cards and original fishing pond are preserved.

## Run

```sh
npm install
npm run dev
```

`npm run build` runs TypeScript checks and creates the production build. `npm run lint` checks source code. `node scripts/verify-adventure.mjs` verifies the economy and daily board rules.

## Prototype rules

- Home, Fishing, Treasure Hunt, Game Shop and My Rewards use the existing router and shell.
- Starter demo balances: 500 Swiggy Points (SP), 250 Adventure Coins (AC), five pickaxes and three basic bait.
- SP buys bait and pickaxes; AC buys permanent rod upgrades. Purchases and gameplay never generate real SP or coupons.
- One deterministic board per Asia/Kolkata calendar day. Dimensions and themes cycle daily; tile outlines and rewards use a date seed. Midnight resets discoveries only. Unused tools, balances, fish, earned coupons and permanent progress remain.
- Treasure stones can be empty, hold a single treasure, or cover half of a shared chest. Every broken stone costs one pickaxe. Shared chests award their reward only after both adjacent stones are broken, with a persistent claim flag preventing repeat awards.
- Content weights and reward denominations live in `src/data/treasureBoard.ts`. The default content weights are 65 empty / 25 single / 9 large / 1 special; paired contents occupy two stones. Small boards retain a paired discovery and a majority of empty stones, so exact percentages vary by day. Existing demo rewards remain 10/25 AC for singles, 60/120 AC for large chests, and 80 AC plus a simulated INR 50 coupon for special chests.
- The generated layout, discovered stones, revealed treasure halves, completion flags and claim flags are saved together. Midnight clears partial progress and creates a new board while retaining inventory and earned rewards. Upgrading a legacy save keeps its already-cleared stones empty and reserves those positions from new treasure placement; the migrated layout then remains stable on reload.
- Progress is saved under `swiggy-adventures-v1` in this browser's LocalStorage. Clearing browser data resets the prototype. Device time determines the demo day; no backend anti-cheat is provided.
- Fishing consumes bait immediately and credits the catch before its reveal animation, so navigating away cannot lose the reward. Premium bait improves rare-fish odds. Rod upgrades add 5 AC per catch per level, up to level 3.
- Coupons show value, seven-day expiry, terms and simulated redemption status. They have no real redemption or cash value.
- Pending recommendation history is illustrative and does not credit the spendable balance.
- Real rewards require an authorized Swiggy backend and eligibility checks. This prototype has no account synchronization or production reward integration.

The verification script includes 365-day placement and economy checks, both digging orders for horizontal and vertical pairs, irregular layouts, empty discoveries, duplicate claims, partial/completed reloads, midnight resets and legacy-save migration. Its Vite cache is separate from the running app.
