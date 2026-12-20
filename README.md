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

---

# Plate Quest (Swiggy Food for Thought 2.0)

Eat. Recommend. Earn. Students post bill-verified restaurant picks and reviews and earn **coins**. Games pay coins too. Coins buy gear in the Game Shop, and can be converted (manually) to **Swiggy Points** (1 coin = 5 points), and points to **rupees** (200 points = ₹1) for use in the Swiggy app. Everything is behind login; the first screen is the login page and the landing page after login is My Activity.

## Run locally
1. Create an empty Postgres database (pgAdmin) and put its URL in `server/.env` (copy `server/.env.example`).
2. `npm install && npm run setup:server` (tables + restaurants + sample posts), then `npm run dev:all`. Open http://localhost:5173.
3. With no `SMTP_URL`, the login code is printed in the API terminal instead of emailed.
4. Install `tesseract` for bill OCR (`brew install tesseract` / `apt install tesseract-ocr`). API tests: `npm --prefix server test`.

## Deploy (one server)
`npm run build` makes `dist/`; the Express server serves it together with `/api`. The included `Dockerfile` does this and installs tesseract; `render.yaml` is a ready Render blueprint (web service + Postgres).
- Set `DATABASE_URL`, `SECRET_PEPPER` (long random, never change), `SMTP_URL` (Gmail app password, Brevo, SendGrid or Resend SMTP), `MAIL_FROM`, `ALLOWED_ORIGIN` (your site URL).
- `NODE_ENV=production` only accepts college emails (`.edu`, `.ac.in`, `.edu.in` ... override with `ALLOWED_EMAIL_SUFFIXES`), refuses to start without SMTP and a real pepper, and seeds only the restaurant catalogue (no sample posts).
- Add restaurants by inserting into `restaurants` / `dishes`. Put the official Swiggy logo at `public/swiggy-logo.svg` to replace the placeholder pin.

## Rules (`server/src/config.js`)
Review +10 coins, recommendation +20, +30 to the recommender per review of their pick (max 10 per pick, 150/day), welcome +20. Game winnings are credited to the wallet (max 250 per win, 1500/day). Bills must OCR-match the restaurant, be under 14 days old, and unused. Only college, a scrambled email/roll number and a fun name are stored; bill photos are deleted after reading.
