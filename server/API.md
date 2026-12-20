# Swiggy Adventures – Recommendations API contract

Base path `/api`. JSON in/out except `POST /proofs` (multipart). Auth = `Authorization: Bearer <token>`.
Errors: HTTP 4xx with `{ "error": "<code>", "message": "<human text>" , ...extra }`.

Currency: **Swiggy Points (SP)** – the same SP the game spends in the Game Shop.

## Reward rules (single source of truth: `server/src/config.js`)
| Event | Who | SP |
|---|---|---|
| Welcome (finish onboarding) | new student | 20 |
| Verified recommendation published | recommender | 20 |
| Verified review published | reviewer | 10 (lesser) |
| Someone reviews **your** recommendation | recommender | 30 fixed (max 10 rewarded reviews per rec; daily cap 150 SP from this source) |
Rewards are granted only when: bill OCR matched the restaurant (verified), bill not seen before, authenticity check passed, reviewer != recommender, one review per user per recommendation.

## Privacy rules
* Stored about a student: college name, college email domain, HMAC(email), HMAC(college+roll no), fun handle. Nothing else.
* Public responses never contain user id / email / roll no. Only `handle` + `college`.
* Bill images are processed in a temp file and **deleted immediately**; only sha256 of the image, an HMAC of bill-no, total, date and match score are kept. Raw OCR text is never stored.

## Auth / profile
* `POST /auth/request-otp {email}` → `{ok:true, devOtp?}` (`devOtp` only when `DEMO_MODE=true`). Email must end with an allowed college domain (`.edu`, `.ac.in`, `.edu.in`, `.ac.uk`, `.edu.au` …; any domain in DEMO_MODE).
* `POST /auth/verify-otp {email, otp}` → `{token, isNew, user}`
* `POST /auth/logout` → `{ok:true}`
* `GET /me` → `{user:{handle, college, onboarded}, wallet:{balance, lifetimeEarned}, stats:{recommendations, reviews}}`
* `GET /colleges` → `{colleges:[string]}` (public)
* `GET /handles/wheel` → `{candidates:[string x8]}` fun names `"<Adjective><FoodNoun><2 digits>"`, e.g. `CrispySamosa42`, guaranteed unused.
* `POST /me/onboard {college, rollNo, handle}` → `{user, wallet}` (grants welcome SP once; handle must follow vocabulary pattern and be free; 409 if roll no already registered for that college)
* `PUT /me/handle {handle}` → `{user}` (same validation – lets the user re-spin any time)

## Catalog
* `GET /meta` → `{priceBuckets:[{id,label,min,max}], bestFor:[{id,label}], matchOptions:[{id,label}], rewards:{welcome,recommendation,review,recommenderBonus}}`
  priceBuckets ids: `p1` ₹0–100, `p2` ₹100–300, `p3` ₹300–600, `p4` ₹600+. bestFor ids: `quick`, `friends`, `date`, `late`, `budget`, `study`. matchOptions: `yes`,`mostly`,`no`.
* `GET /restaurants?q=` → `{items:[Restaurant]}` ; `Restaurant = {id,name,area,city,lat,lng,vegType:'veg'|'nonveg'|'both',cuisine,recCount,avgRating}`
* `GET /restaurants/:id` → `{...Restaurant, dishes:[{id,name,isVeg}]}`

## Proof of visit
* `POST /proofs` multipart: `image` (jpeg/png/webp ≤ 6MB, magic bytes checked), `restaurantId` → 201
  `{proofId, status:'verified'|'weak'|'mismatch', score:0..1, restaurantName, extracted:{total:number|null, date:'YYYY-MM-DD'|null, billAgeDays:number|null}, issues:[string], usable:boolean}`
  * `verified` (score ≥ 0.6) → `usable:true`. `weak`/`mismatch` → `usable:false`, ask user to retake.
  * Bill older than 14 days → issue `bill_too_old`, `usable:false`.
  * Same image hash or same (restaurant, bill-no, date) already used → 409 `duplicate_bill`.
  * A proof can be consumed once, by its owner, for the same restaurant, within 1 hour.

## Fake-review detector
* `POST /authenticity {kind:'rec'|'review', restaurantId, text, rating, dishIds:[id]}` → `{score:0..100, verdict:'pass'|'fail', flags:[{code,label,severity:'low'|'med'|'high'}], engine:'heuristic'|'heuristic+llm'}`
  Pass threshold 45. Heuristic signals: too short, low lexical variety, repeated phrases, generic hype phrases, exclamation/CAPS spam, keyboard-mash/gibberish, links/phone numbers/promo words, no concrete detail (never mentions a dish or taste/price word), near-duplicate of existing text (shingle Jaccard), rating–sentiment mismatch, posting velocity. If `ANTHROPIC_API_KEY` set, blend in an LLM judgement (`heuristic+llm`).
  Publishing endpoints run this check themselves and reject with `422 {error:'fake_review', authenticity}`.

## Recommendations
`Rec = {id, restaurant:{id,name,area,lat,lng}, distanceKm:number|null, author:{handle,college}, priceBucket, priceLabel, dishes:[{id,name,isVeg}], isVeg, bestFor, bestForLabel, rating, text, verified:true, reviewCount, agreePct:number|null, createdAt, mine:boolean}`
* `POST /recommendations {restaurantId, priceBucket, dishIds:[1..3], bestFor, rating:1..5, text(40..600 chars), proofId}` → 201 `{recommendation, reward:{amount}, wallet:{balance}}`; 409 `already_recommended` (one per user per restaurant).
* `GET /recommendations?lat&lng&radiusKm&veg=1&priceBucket=p1,p2&minRating=4&q&sort=new|rating|near|reviewed&limit=20&offset=0` → `{items:[Rec], total}`. `radiusKm` only applies when lat/lng given (default 5). `veg=1` = every recommended dish is veg. Public (auth optional; auth sets `mine`).
* `GET /recommendations/mine` → `{items:[Rec]}`
* `GET /recommendations/:id` → `{recommendation:Rec, restaurantDishes:[{id,name,isVeg}], reviews:[Review]}`

## Reviews (based on a previous recommendation)
`Review = {id, recId, author:{handle,college}, priceBucket, priceLabel, dishes:[{id,name,isVeg}], rating, matchedRec:'yes'|'mostly'|'no', text, createdAt, mine}`
* `POST /recommendations/:id/reviews {priceBucket, dishIds:[0..3], rating, matchedRec, text(30..500), proofId}` → 201 `{review, reward:{reviewer, recommenderBonus}, wallet:{balance}}`
  Errors: 403 `own_recommendation`, 409 `already_reviewed`.
  Recommender is credited 30 SP (ledger reason `rec_reviewed`) in the same DB transaction.
* `GET /reviews/mine` → `{items:[Review & {restaurant:{id,name}}]}`

## Wallet (SP) – shared with the game
* `GET /wallet` → `{balance, lifetimeEarned, ledger:[{id, delta, reason, label, createdAt}]}` newest first, limit 50.
* `POST /wallet/spend {amount:int>0, item:string}` → `{balance}`; 400 `insufficient_funds`. Atomic (`UPDATE … WHERE balance >= amount`).
