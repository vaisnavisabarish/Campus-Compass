<div align="center">

# 🍽️ Plate Quest

### **Eat. Recommend. Earn.**

A student-only restaurant recommendation platform built for the *Swiggy Food for Thought Hackathon 2.0*.
Students share verified picks of places they have actually eaten at, earn coins for it, play small games with those coins, and convert what is left into Swiggy Points and rupees.

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

**Verified by bill · Anonymous by design · Rewarded by coins**

</div>

---

## 📑 Table of Contents

1. [Why we built this](#1-why-we-built-this)
2. [The core idea: reviews that build on reviews](#2-the-core-idea-reviews-that-build-on-reviews)
3. [What is in the app](#3-what-is-in-the-app)
4. [Use cases](#4-use-cases)
5. [Tech stack](#5-tech-stack)
6. [How it is built to protect students](#6-how-it-is-built-to-protect-students)
7. [Project structure](#7-project-structure)
8. [Run it locally](#8-run-it-locally)
9. [Deploying](#9-deploying)
10. [Known limits and what comes next](#10-known-limits-and-what-comes-next)

---

## 1. Why we built this

Restaurant reviews online have three problems, and students feel all of them:

1. **They are easy to fake.** Anyone can post a five-star review without ever visiting the place, and paid or copy-pasted reviews drown out honest ones.
2. **They are not written for students.** A student wants to know what to order, what it costs per head, and whether it is a good place to hang out on a budget. A generic star rating does not say that.
3. **There is no reason to write one.** Writing a useful review takes effort, and nobody rewards it.

Plate Quest answers all three:

- A post only counts if the student **proves the visit** with their bill, and the bill is read automatically.
- Every recommendation asks the **same fixed questions** (price per person, which dishes, what it is best for), so posts are easy to compare and filter.
- Every honest post **earns coins**, and the person who made the original recommendation earns again each time someone else follows it and reviews it.
- Students stay **anonymous**: other students see only a fun spin-wheel name and the college, never a real name, email or roll number.

## 2. The core idea: reviews that build on reviews

The main feature is the **recommendation → review chain**.

```mermaid
flowchart LR
    A["🧑‍🎓 Student 1<br/>eats and posts a recommendation<br/>with bill"] --> B["🧑‍🎓 Student 2<br/>reads it, visits, and reviews<br/>with own bill"]
    B --> C["🪙 Student 1 earns a fixed bonus"]
    B --> D["🪙 Student 2 earns a smaller reward"]
```

1. **Student 1** eats at a restaurant and posts a *recommendation* with their bill.
2. **Student 2** reads it, goes to the same restaurant, and posts a *review of that recommendation*, also with their own bill. Student 2 says whether it lived up to the pick, what they paid, which dishes they tried, and their own rating.
3. **Student 1 earns a fixed bonus** for helping someone find a good meal. **Student 2 earns a smaller reward** for their review.

Each recommendation shows how many students followed it and the percentage who said it lived up to the hype, so a pick earns trust over time.

## 3. What is in the app

### 🔐 Login and privacy

- The first screen is the **login page**. Nothing else is visible until a student has signed in.
- Sign in with a **college email and a one-time code** emailed to them.
- First-time students give only: **college name** and **roll number**.
- Every student gets a **fun username from a spin wheel** (for example `GoldenChai75`). They can spin again or change it at any time from My Activity. Names always follow an approved *adjective + food word + number* pattern, so no one can use a name that identifies them.
- After sign-in, the landing page is **My Activity**.

### 🔎 Discover

A feed of every verified recommendation, with filters:

- **Near me**, using the browser location with a chosen radius (2, 5, 10 or 25 km). If location is blocked, there is a one-click fallback to Adyar, Chennai.
- **Veg only**, meaning every recommended dish is vegetarian.
- **Price per person**, with multiple ranges selectable at once.
- **Minimum star rating**.
- Search (restaurant, dish or area) and sorting (newest, top rated, most reviewed, nearest).

### ✍️ Recommend a place

A short fixed form, designed so answers can be compared:

1. Pick the restaurant.
2. **How much per person?** ₹0–100, ₹100–300, ₹300–600, ₹600+.
3. **Which dishes do you recommend?** A dropdown of that restaurant's menu (up to 3, with veg and non-veg markers).
4. **Best for…** quick bite, hanging out with friends, date, late night, budget meal, study session.
5. A **star rating**.
6. **One open text box** to describe the experience (40 to 600 characters).
7. **Upload proof of visit** (the bill).

### ⭐ Review a recommendation

Opened from any recommendation. The original post is shown at the top. The student answers how much they paid, which dishes they tried, **did it live up to the recommendation** (spot on, mostly, not really), a star rating, an honest write-up, and uploads their own bill.

### 🧾 Proof of visit (bill OCR)

- The bill photo is read with **OCR** (Tesseract).
- The restaurant name on the bill is **fuzzy-matched** against the restaurant chosen, so small misreads still pass, but a bill from another restaurant is rejected.
- The bill **date** must be within the last 14 days, so old bills cannot be reused as proof of a new visit.
- The same bill **cannot be used twice**, whether it is the same image or the same restaurant, bill number and date.
- The total amount and date are read and shown back to the student.
- **The photo is deleted immediately after reading.** Only a fingerprint, the match score, the total and the date are kept.

### 🕵️ Fake review detector

Every recommendation and review is checked before it is published, and students can preview the result with a "Check my review is genuine" button. It returns a score out of 100 and a plain-language list of reasons. It looks for:

- Text that is too short or too repetitive.
- Hype with no detail ("best ever!!! must visit!!!").
- Keyboard mashing, gibberish, ALL CAPS and excessive exclamation marks.
- Phone numbers, links and promotional words.
- No concrete detail (no dish, taste, price or experience mentioned).
- Near-duplicates of existing reviews.
- A star rating that contradicts the tone of the text.
- Posting too many reviews in a short time.

If an Anthropic API key is configured, an AI reviewer adds its own judgement on top of these pattern checks. Without a key, the pattern checks work on their own.

### 🪙 Coins, points and rupees

| Currency | How you get it | What it does |
|---|---|---|
| **Coins** | Posting reviews and recommendations, someone reviewing your pick, and playing the games | Buy things in the Game Shop, or convert to points |
| **Swiggy Points** | Converting coins (1 coin = 5 points) | Convert to rupees |
| **Rupees** | Converting points (200 points = ₹1) | Can be used on orders in the Swiggy app |

Both conversions are **manual**: nothing converts until the student presses the button.

Default earning amounts:

| Action | Coins |
|---|---|
| Finish sign-up (welcome bonus) | 20 |
| Verified recommendation | 20 |
| Verified review | 10 |
| Someone reviews **your** recommendation | 30 (fixed) |

The recommender bonus is capped at 10 rewarded reviews per recommendation and 150 coins per day, to limit abuse. All of these numbers live in one file, `server/src/config.js`.

### 🏠 My Activity

The student's home screen: balances for coins, points and rupees; the two conversion panels; their fun name; a full wallet history; and all their own recommendations and reviews.

### 🎮 The games

Games are what coins are spent on and earned from.

- **Fishing:** cast a line using bait, catch four kinds of fish worth different coins. Rod upgrades add coins per catch.
- **Treasure Hunt:** a daily dig for coins, with rare coupons hidden in the grid.
- **Game Shop:** buy pickaxes, bait and rod upgrades with coins.
- **My Rewards:** coupons won in the games and a history of winnings.

### 🧭 Navigation

A sidebar opened with a hamburger icon (a slide-in drawer on phones, collapsible on desktop), plus a top bar that always shows the student's coins, points and name.

## 4. Use cases

| Who | What happens |
|---|---|
| **A fresher new to the city** | Opens Discover, turns on *Near me* and *₹100–300*, and finds three student-approved places within 2 km. |
| **A vegetarian student** | Switches on *Veg only* and sees only picks where every recommended dish is vegetarian. |
| **A student who ate somewhere great** | Posts a recommendation, earns 20 coins straight away, and earns 30 more each time another student follows the tip. |
| **A student following a tip** | Reviews it afterwards, confirms whether it lived up to the pick, and earns coins too. |
| **A restaurant partner or Swiggy** | Gets a source of real, bill-verified reviews tied to actual visits and actual spend per person. |
| **Someone trying to game the system** | A fake bill, an old bill, a reused bill, a copy-pasted review or a self-review is rejected and earns nothing. |

## 5. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS (plus hand-written CSS for the game theme), Framer Motion for animation, React Router, Lucide icons |
| Backend | Node.js with Express, Helmet, CORS, express-rate-limit, Multer for uploads |
| Database | PostgreSQL (managed with pgAdmin), using the `pg` driver with transactions for all wallet changes |
| OCR | Tesseract (the `tesseract` command, with `tesseract.js` as a fallback) |
| Email | Nodemailer over SMTP for the login codes |
| Fake-review AI | Pattern-based scoring in JavaScript, with an optional Anthropic Claude model on top |
| Deployment | A single `Dockerfile` (Express serves the built React app and the API), plus a `render.yaml` blueprint |

## 6. How it is built to protect students

- **Anonymous by design.** The database holds only the college name, a **scrambled (HMAC) copy of the email and roll number**, and the fun name. Public responses never include a user id, email or roll number.
- **The roll number cannot be read back.** It exists only to stop one person from creating many accounts.
- **Bill photos are never stored.** They are read in a temporary file and deleted straight away.
- **Safe uploads.** File types are checked by their real contents, not just the file name, with a size limit.
- **Safe money handling.** Spending and conversions are atomic database updates, so a balance can never go below zero, even with many requests at once.
- **Rate limits** on login, uploads and posting.
- **College emails only in production**, and login codes are hashed, expire after 10 minutes and allow a limited number of attempts.

## 7. Project structure

```
src/                       React app
  pages/                   Login, Activity, Discover, Recommend, Review, games...
  components/recs/         Dish dropdown, bill upload, spin wheel, cards
  components/layout/       Top bar, sidebar, app shell
  data/                    Login state, game state
  api/                     Typed API client
server/
  src/config.js            All reward amounts and limits
  src/routes/              Accounts, catalogue, proofs, recommendations, wallet
  src/services/            OCR, fake-review detector, rewards, mail, names
  db/schema.sql            Tables
  db/seed.js               Chennai restaurants, dishes, colleges
  test/                    API tests and sample bills
  API.md                   Full API reference
Dockerfile, render.yaml    Deployment
```

## 8. Run it locally

1. Create an empty PostgreSQL database named `swiggy_recs` (pgAdmin: right-click Databases, then Create).
2. Copy `server/.env.example` to `server/.env` and set:
   ```
   DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/swiggy_recs
   SECRET_PEPPER=any-long-random-string
   ```
3. Install Tesseract: `brew install tesseract` on Mac, `sudo apt install tesseract-ocr` on Linux, or the Windows installer from the UB Mannheim build.
4. From the project folder:
   ```
   npm install
   npm run setup:server
   npm run dev:all
   ```
5. Open http://localhost:5173. With no `SMTP_URL` set, the **login code is printed in the terminal** that is running the API.
6. Try the upload with the sample bills in `server/test/fixtures/`. Each bill works only once. Make more with `server/test/make-bill-photo.py`.

To run the API tests: `npm --prefix server test`.

## 9. Deploying

`npm run build` creates the website, and the Express server then serves both the site and the API from one address. The included Dockerfile installs Tesseract. It runs on Railway, Render, Fly.io or any server that runs Docker. Set `DATABASE_URL`, `SECRET_PEPPER`, `SMTP_URL`, `MAIL_FROM` and `ALLOWED_ORIGIN`. In production only college email addresses are accepted, and only the restaurant list is loaded (no sample posts).

## 10. Known limits and what comes next

- **Rupees are a balance, not yet real Swiggy credit.** Turning them into real credit needs Swiggy's own systems. In this project the wallet is the source of truth.
- **Game results are decided in the browser.** The server limits how many coins a game can pay out per win and per day, but a determined cheater could still reach those limits. A production version would run the games on the server.
- **OCR depends on photo quality.** Blurry or very dark bills may be rejected, and the student is asked to retake the photo.
- **The restaurant list is seeded.** A real launch would use Swiggy's restaurant catalogue.
- **The fake-review detector is a strong filter, not a guarantee.** Next steps are a moderation queue and reporting.
- **Ideas for later:** photo reviews, reporting posts, college leaderboards, restaurant response, and real Swiggy order matching in place of bill photos.
