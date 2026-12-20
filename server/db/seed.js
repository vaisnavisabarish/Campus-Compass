import { hmac } from '../src/auth.js'
import { config } from '../src/config.js'

// name, area, lat, lng, vegType, cuisine, dishes ("Name" = veg, "!Name" = non-veg)
const RESTAURANTS = [
  ['Dosa Docks', 'Adyar', 13.0067, 80.2573, 'veg', 'South Indian', ['Masala Dosa', 'Ghee Podi Idli', 'Mysore Masala Dosa', 'Medu Vada', 'Rava Onion Dosa', 'Filter Coffee', 'Pongal', 'Set Dosa']],
  ['Biryani Bhai Junction', 'T. Nagar', 13.0418, 80.2341, 'nonveg', 'Biryani', ['!Chicken Dum Biryani', '!Mutton Biryani', 'Paneer Biryani', '!Chicken 65', 'Mirchi Ka Salan', 'Raita', 'Double Ka Meetha', '!Egg Biryani']],
  ['The Chai Lab', 'Velachery', 12.9815, 80.218, 'veg', 'Cafe & Snacks', ['Masala Chai', 'Irani Chai', 'Bun Maska', 'Vada Pav', 'Cheese Maggi', 'Samosa', 'Cutting Chai', 'Veg Sandwich']],
  ['Tandoor Tales', 'Besant Nagar', 13.0002, 80.2668, 'both', 'North Indian', ['Paneer Tikka', '!Butter Chicken', 'Dal Makhani', 'Garlic Naan', '!Chicken Tikka', 'Jeera Rice', 'Rumali Roti', 'Gulab Jamun', '!Seekh Kebab']],
  ['Green Leaf Meals', 'Mylapore', 13.0368, 80.2676, 'veg', 'Thali', ['Unlimited Thali', 'Mini Meals', 'Curd Rice', 'Rasam Rice', 'Payasam', 'Poori Sagu', 'Bisi Bele Bath', 'Buttermilk']],
  ['Momo Mantra', 'Nungambakkam', 13.0569, 80.2425, 'both', 'Tibetan', ['Veg Steamed Momos', '!Chicken Steamed Momos', 'Paneer Fried Momos', '!Chicken Kurkure Momos', 'Thukpa', '!Chicken Thukpa', 'Schezwan Chutney', 'Hot Garlic Noodles']],
  ['Pizza Pehelwan', 'Guindy', 13.0067, 80.2206, 'both', 'Pizza', ['Margherita Pizza', 'Farmhouse Pizza', '!Chicken Peri Peri Pizza', 'Garlic Bread', 'Cheese Burst Pizza', '!BBQ Chicken Pizza', 'Pasta Alfredo', 'Choco Lava Cake']],
  ['Filter Kaapi Co', 'Triplicane', 13.0583, 80.2767, 'veg', 'Cafe', ['Filter Coffee', 'Benne Dosa', 'Khara Bath', 'Kesari Bath', 'Maddur Vada', 'Thatte Idli', 'Rava Idli', 'Badam Milk']],
  ['Roll Express Kathi House', 'Kotturpuram', 13.0178, 80.243, 'both', 'Rolls', ['Paneer Kathi Roll', '!Chicken Kathi Roll', '!Egg Roll', 'Veg Frankie', '!Mutton Seekh Roll', 'Aloo Tikki Roll', 'Cold Coffee', 'Peri Peri Fries']],
  ['Sizzle and Dip', 'Anna Nagar', 13.085, 80.2101, 'nonveg', 'Grill', ['!Grilled Chicken Platter', '!Peri Peri Wings', '!Fish Fingers', 'Loaded Nachos', '!Chicken Burger', 'Coleslaw', 'Fries', 'Brownie Sizzler']],
  ['Thali Tiffins', 'Mandaveli', 13.027, 80.265, 'veg', 'Tiffin', ['Poori Bhaji', 'Masala Dosa', 'Uddina Vada', 'Kharabath', 'Rice Bath', 'Filter Coffee', 'Chow Chow Bath', 'Akki Roti']],
  ['Noodle Nukkad', 'Porur', 13.0382, 80.1565, 'both', 'Indo-Chinese', ['Veg Hakka Noodles', '!Chicken Hakka Noodles', 'Gobi Manchurian', 'Veg Fried Rice', '!Chilli Chicken', 'Paneer Chilli Dry', '!Egg Fried Rice', 'Spring Rolls']],
  ['Kulfi and Chaat Corner', 'Sowcarpet', 13.0937, 80.287, 'veg', 'Chaat & Desserts', ['Pani Puri', 'Sev Puri', 'Dahi Papdi Chaat', 'Malai Kulfi', 'Falooda', 'Bhel Puri', 'Ragda Pattice', 'Rabri Jalebi']],
]
const COLLEGES = ['IIT Madras', 'Anna University', 'SRM Institute of Science and Technology', 'VIT Chennai', 'Loyola College', 'Madras Christian College', 'SSN College of Engineering', 'Sathyabama Institute']
const USERS = ['CrispySamosa42', 'SpicyPanda07', 'CheesyMomo19', 'ZestyChaat33', 'ToastyWaffle58', 'SmokyBiryani21', 'GoldenJalebi76', 'FluffyIdli64']
// rec: [user, restaurant, price, bestFor, rating, [dishes], text]
const RECS = [
  [0, 0, 'p1', 'budget', 5, ['Masala Dosa', 'Filter Coffee'], 'Dosa comes out paper thin and properly crisp, with a spicy potato filling that is not too dry. The coffee is strong and cheap. Gets crowded around 9 am so reach before 8:45.'],
  [1, 1, 'p3', 'friends', 4, ['Chicken Dum Biryani', 'Mirchi Ka Salan'], 'The dum biryani has real layers of rice and the chicken pieces are big and well marinated. Salan is tangy and goes well with it. One plate is enough for two if you add a starter.'],
  [2, 2, 'p1', 'study', 5, ['Masala Chai', 'Bun Maska'], 'Chai is ginger heavy and served in small glasses, perfect for a long study session. Bun maska is soft with a thick layer of butter. Seating is limited and the wifi is patchy.'],
  [3, 3, 'p3', 'date', 4, ['Paneer Tikka', 'Dal Makhani'], 'The paneer tikka was smoky and soft inside, and the dal makhani tasted slow cooked and creamy. Lights are dim and music is low so you can actually talk. Service was a bit slow on Saturday night.'],
  [4, 4, 'p2', 'friends', 5, ['Unlimited Thali', 'Payasam'], 'Unlimited thali with refills on rice, sambar and two sabzis. Everything is fresh and home style. The payasam at the end is worth saving space for. Lunch queue starts at 12:45.'],
  [5, 5, 'p1', 'quick', 4, ['Veg Steamed Momos', 'Schezwan Chutney'], 'Steamed momos have a thin wrapper and juicy cabbage and carrot filling. Red chutney is properly fiery. Eight pieces for under a hundred rupees, great between classes.'],
  [6, 6, 'p3', 'friends', 3, ['Margherita Pizza', 'Garlic Bread'], 'Margherita has a thin crust and plenty of mozzarella but the sauce is on the sweet side. Garlic bread was good and buttery. Decent for a group of four but not the best pizza I have had.'],
  [7, 7, 'p1', 'quick', 5, ['Filter Coffee', 'Thatte Idli'], 'Thatte idli is as soft as cotton with a generous dollop of butter and a spicy chutney. The filter coffee is frothy and strong. Standing tables only, you finish fast and leave.'],
  [0, 8, 'p2', 'late', 4, ['Paneer Kathi Roll', 'Peri Peri Fries'], 'Open till 2 am which saves hostel nights. The paneer roll is wrapped in a flaky paratha with onion and green chutney. Fries were hot but slightly under seasoned.'],
  [1, 9, 'p4', 'date', 4, ['Grilled Chicken Platter', 'Loaded Nachos'], 'Platter is big enough for two, chicken is juicy with a nice char. Nachos came loaded with jalapeno and cheese sauce. A bit pricey for students but fine for a birthday treat.'],
  [2, 10, 'p1', 'budget', 4, ['Poori Bhaji', 'Filter Coffee'], 'Two pooris with bhaji and a coffee came to less than eighty rupees. Pooris are puffed and not oily. Old school place with plain seating, nothing fancy but very filling.'],
  [3, 11, 'p2', 'friends', 4, ['Veg Hakka Noodles', 'Gobi Manchurian'], 'Noodles are smoky from the wok and the gobi manchurian stays crunchy even with the gravy. Portions are big enough to share between two. Chilli level is adjustable if you ask.'],
  [4, 12, 'p1', 'quick', 5, ['Pani Puri', 'Malai Kulfi'], 'Pani puri water has a strong mint and tamarind kick and the puris are crisp. Malai kulfi is dense with real cream and pistachio bits. Perfect evening stop after tuition.'],
  [5, 0, 'p1', 'quick', 4, ['Ghee Podi Idli', 'Medu Vada'], 'Ghee podi idli is a must, the gunpowder is nutty and spicy. Vada was crispy outside and fluffy inside. Sambar could be hotter but the chutneys make up for it.'],
  [6, 2, 'p1', 'late', 4, ['Cheese Maggi', 'Cutting Chai'], 'Cheese maggi is gooey with a pinch of chilli flakes and it is exactly what you want at midnight. Cutting chai is small but strong. Roadside tables, so carry a mosquito patch.'],
]
// review: [recIdx, user, price, rating, match, [dishes], text]
const REVIEWS = [
  [0, 1, 'p1', 5, 'yes', ['Masala Dosa'], 'Went at 8 am as suggested and walked straight in. The dosa was crisp and the potato masala had a good kick. Paid sixty rupees for dosa and coffee together.'],
  [0, 2, 'p1', 4, 'mostly', ['Masala Dosa', 'Filter Coffee'], 'Dosa was great, coffee was a little too sweet for me. The staff move fast even when the queue is long, which I did not expect.'],
  [0, 3, 'p2', 5, 'yes', ['Masala Dosa'], 'Ordered one dosa and a second one because the first disappeared too quickly. Chutney was fresh coconut and sambar was lightly sweet, southern style.'],
  [1, 0, 'p3', 4, 'yes', ['Chicken Dum Biryani'], 'The biryani is generous with chicken and the rice is fragrant but not oily. We split one plate between two and added raita. Wait time was twenty minutes on a Friday.'],
  [1, 4, 'p3', 3, 'mostly', ['Chicken Dum Biryani', 'Mirchi Ka Salan'], 'Rice was great but my chicken pieces were a little dry. The salan was lovely. Slightly salty overall, so ask for extra raita.'],
  [1, 7, 'p3', 5, 'yes', ['Chicken Dum Biryani'], 'Best biryani near campus for the price. The seal of dough on the handi and the steam when it opened made it feel special. Portion is huge.'],
  [2, 0, 'p1', 5, 'yes', ['Masala Chai', 'Bun Maska'], 'Studied here for three hours with just two chais. Nobody rushed us. The bun maska is soft and the butter is not stingy at all.'],
  [2, 3, 'p1', 4, 'mostly', ['Irani Chai', 'Bun Maska'], 'Chai was good but the place was packed and noisy in the evening, so go in the afternoon to study. Bun was fresh and warm.'],
  [3, 5, 'p3', 4, 'yes', ['Paneer Tikka', 'Garlic Naan'], 'Paneer tikka had proper tandoor char and the mint chutney with it was excellent. Naan came hot and brushed with garlic butter. Service was slow like you said.'],
  [3, 6, 'p3', 4, 'yes', ['Dal Makhani'], 'Rich and creamy dal that tasted like it had simmered for hours. Went on a weekday and the place was quiet, a nice spot to talk.'],
  [4, 1, 'p2', 5, 'yes', ['Unlimited Thali', 'Payasam'], 'Four refills of rice and sambar, no one counted. The beans palya and the kosambari were fresh. The payasam made the day, thick and cardamom scented.'],
  [4, 2, 'p2', 4, 'yes', ['Unlimited Thali'], 'Great value for a hundred and sixty rupees. Reached at 12:30 and still waited ten minutes. Food is simple, balanced and not too spicy.'],
  [4, 7, 'p2', 4, 'mostly', ['Mini Meals', 'Buttermilk'], 'Tried the mini meals instead and it was enough for lunch. Buttermilk was cool with curry leaf and ginger. The thali is better value if you are hungry.'],
  [5, 3, 'p1', 5, 'yes', ['Veg Steamed Momos'], 'The chutney really is fiery, I needed a glass of water. Momos were hot, juicy and the wrapper was thin. Cheap and quick, which is a combination hard to find.'],
  [5, 4, 'p2', 4, 'mostly', ['Veg Steamed Momos', 'Thukpa'], 'Momos were as good as described. The thukpa was a nice warm soup for a rainy evening but a bit bland until I added the chutney.'],
  [6, 0, 'p3', 3, 'yes', ['Margherita Pizza'], 'Agree with the sweet sauce. Crust was thin and crisp at the edges though. Four of us shared two pizzas and garlic bread for about four hundred each.'],
  [6, 5, 'p3', 2, 'no', ['Farmhouse Pizza'], 'The pizza arrived lukewarm and the vegetables on top tasted overcooked. I expected better after reading the recommendation. Delivery packaging was good at least.'],
  [7, 1, 'p1', 5, 'yes', ['Thatte Idli', 'Filter Coffee'], 'Idli was soft, butter melted over it, and the coffee was frothy and strong. Stood at the counter and finished in ten minutes flat.'],
  [7, 2, 'p1', 5, 'yes', ['Thatte Idli', 'Kesari Bath'], 'Also tried the kesari bath and it was not too sweet, with plenty of ghee. The idli lived up to the hype, honestly the softest idli I have had.'],
  [8, 3, 'p2', 4, 'yes', ['Paneer Kathi Roll'], 'Came in at 1 am and they were still serving hot rolls. Paneer was soft, the paratha was flaky and the onion rings inside added crunch.'],
  [8, 6, 'p2', 3, 'mostly', ['Veg Frankie', 'Peri Peri Fries'], 'Fries were underseasoned like the review said but the peri peri mix on the side fixed it. Frankie was ok, a bit more sauce would have helped.'],
  [9, 2, 'p4', 4, 'yes', ['Grilled Chicken Platter'], 'Booked for a friend\'s birthday. The platter fed two of us comfortably and the chicken was smoky. About six hundred and fifty each with a drink.'],
  [10, 1, 'p1', 4, 'yes', ['Poori Bhaji'], 'Pooris puffed up perfectly and were not greasy, bhaji was mildly spiced. Seventy rupees with coffee. Plain place but very filling.'],
  [11, 0, 'p2', 4, 'yes', ['Veg Hakka Noodles', 'Gobi Manchurian'], 'Wok flavour in the noodles was strong and the gobi stayed crunchy. Shared one portion of each between two and it was plenty.'],
  [12, 2, 'p1', 5, 'yes', ['Pani Puri', 'Malai Kulfi'], 'Mint water was very punchy and the puris stayed crisp. Kulfi was thick and creamy with crushed pistachio. Went after class and it was not crowded yet.'],
  [14, 1, 'p1', 4, 'yes', ['Cheese Maggi'], 'Midnight maggi with extra cheese hit the spot. Chai was small but strong. Plastic chairs by the road but nobody minds at that hour.'],
]

export async function seed(pool, { force = false, samplePosts = true } = {}) {
  const { rows } = await pool.query('SELECT count(*)::int AS c FROM restaurants')
  if (rows[0].c && !force) { console.log('restaurants already present, skipping seed (use --force to wipe and reseed)'); return }
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    if (force) await c.query('TRUNCATE users, restaurants, ledger, wallets, proofs RESTART IDENTITY CASCADE')
    const rid = [], dishIds = []
    for (const [name, area, lat, lng, veg, cuisine, dishes] of RESTAURANTS) {
      const id = (await c.query('INSERT INTO restaurants(name,area,lat,lng,veg_type,cuisine) VALUES($1,$2,$3,$4,$5,$6) RETURNING id', [name, area, lat, lng, veg, cuisine])).rows[0].id
      rid.push(id)
      const map = {}
      for (const d of dishes) { const nv = d.startsWith('!'); const nm = nv ? d.slice(1) : d; map[nm] = (await c.query('INSERT INTO dishes(restaurant_id,name,is_veg) VALUES($1,$2,$3) RETURNING id', [id, nm, !nv])).rows[0].id }
      dishIds.push(map)
    }
    if (!samplePosts) { await c.query('COMMIT'); console.log(`seeded ${RESTAURANTS.length} restaurants (catalogue only)`); return }
    const uid = []
    for (let i = 0; i < USERS.length; i++) {
      const col = COLLEGES[i % COLLEGES.length]
      uid.push((await c.query(
        `INSERT INTO users(email_hash,email_domain,college,roll_hash,handle,onboarded,is_seed) VALUES($1,'seed.local',$2,$3,$4,true,true) RETURNING id`,
        [hmac(`seed-${i}@seed.local`), col, hmac(`${col}|SEED${i}`), USERS[i]])).rows[0].id)
    }
    const earn = uid.map(() => [])
    const ledger = (u, delta, reason, label, at) => earn[u].push([delta, reason, label, at])
    const recId = [], recRest = []
    let t = Date.now() - 12 * 86400000
    for (const [u, r, price, bestFor, rating, dishes, text] of RECS) {
      const veg = dishes.every((d) => { const n = RESTAURANTS[r][6].find((x) => x.replace('!', '') === d); return !n.startsWith('!') })
      t += 6 * 3600000
      const id = (await c.query(
        `INSERT INTO recommendations(user_id,restaurant_id,price_bucket,best_for,rating,text,is_veg,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [uid[u], rid[r], price, bestFor, rating, text, veg, new Date(t)])).rows[0].id
      for (const d of dishes) await c.query('INSERT INTO recommendation_dishes VALUES($1,$2)', [id, dishIds[r][d]])
      recId.push(id); recRest.push(r)
      ledger(u, config.rewards.recommendation, 'rec_posted', `Recommended ${RESTAURANTS[r][0]}`, new Date(t))
    }
    const bonusCount = {}
    for (const [ri, u, price, rating, match, dishes, text] of REVIEWS) {
      t += 3 * 3600000
      const r = recRest[ri]
      const id = (await c.query(
        `INSERT INTO reviews(rec_id,user_id,price_bucket,rating,matched_rec,text,bonus_paid,created_at) VALUES($1,$2,$3,$4,$5,$6,true,$7) RETURNING id`,
        [recId[ri], uid[u], price, rating, match, text, new Date(t)])).rows[0].id
      for (const d of dishes) await c.query('INSERT INTO review_dishes VALUES($1,$2)', [id, dishIds[r][d]])
      ledger(u, config.rewards.review, 'review_posted', `Reviewed ${RESTAURANTS[r][0]}`, new Date(t))
      const owner = RECS[ri][0]
      bonusCount[ri] = (bonusCount[ri] || 0) + 1
      ledger(owner, config.rewards.recommenderBonus, 'rec_reviewed', `Someone reviewed your ${RESTAURANTS[r][0]} recommendation`, new Date(t))
    }
    for (let u = 0; u < uid.length; u++) {
      const rows = [[config.rewards.welcome, 'welcome', 'Welcome bonus', new Date(Date.now() - 13 * 86400000)], ...earn[u]]
      const total = rows.reduce((s, x) => s + x[0], 0)
      await c.query('INSERT INTO wallets(user_id,balance,lifetime_earned) VALUES($1,$2,$2)', [uid[u], total])
      for (const [d, reason, label, at] of rows) await c.query('INSERT INTO ledger(user_id,delta,reason,label,created_at) VALUES($1,$2,$3,$4,$5)', [uid[u], d, reason, label, at])
    }
    await c.query('COMMIT')
    console.log(`seeded ${RESTAURANTS.length} restaurants, ${uid.length} students, ${RECS.length} recommendations, ${REVIEWS.length} reviews`)
  } catch (e) { await c.query('ROLLBACK'); throw e } finally { c.release() }
}
