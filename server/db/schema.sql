CREATE TABLE IF NOT EXISTS colleges (id serial PRIMARY KEY, name text UNIQUE NOT NULL);
INSERT INTO colleges(name) VALUES
 ('IIT Madras'),('Anna University'),('SRM Institute of Science and Technology'),('VIT Chennai'),
 ('Loyola College'),('Madras Christian College'),('SSN College of Engineering'),('Sathyabama Institute'),
 ('Stella Maris College'),('Women''s Christian College'),('Presidency College Chennai'),('Hindustan Institute of Technology'),
 ('Saveetha Engineering College'),('Sri Sairam Engineering College'),('Chennai Institute of Technology'),('Other')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  email_hash text UNIQUE NOT NULL,       -- HMAC(email); the address itself is never stored
  email_domain text NOT NULL,
  college text,
  roll_hash text UNIQUE,                 -- HMAC(college|roll)
  handle text UNIQUE,
  onboarded boolean NOT NULL DEFAULT false,
  is_seed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, user_id int NOT NULL REFERENCES users ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS otps (email_hash text PRIMARY KEY, code_hash text NOT NULL, expires_at timestamptz NOT NULL, attempts int NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS wallets (
  user_id int PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  balance int NOT NULL DEFAULT 0 CHECK (balance >= 0),
  lifetime_earned int NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ledger (
  id bigserial PRIMARY KEY,
  user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
  delta int NOT NULL,
  reason text NOT NULL,
  label text NOT NULL,
  ref_type text, ref_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ledger_user_idx ON ledger(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS restaurants (
  id serial PRIMARY KEY,
  name text NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}',
  area text NOT NULL, city text NOT NULL DEFAULT 'Chennai',
  lat double precision NOT NULL, lng double precision NOT NULL,
  veg_type text NOT NULL CHECK (veg_type IN ('veg','nonveg','both')),
  cuisine text NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS dishes (id serial PRIMARY KEY, restaurant_id int NOT NULL REFERENCES restaurants ON DELETE CASCADE, name text NOT NULL, is_veg boolean NOT NULL DEFAULT true);
CREATE INDEX IF NOT EXISTS dishes_rest_idx ON dishes(restaurant_id);

CREATE TABLE IF NOT EXISTS proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
  restaurant_id int NOT NULL REFERENCES restaurants,
  image_hash text NOT NULL,
  bill_key_hash text,
  status text NOT NULL, score real NOT NULL,
  total numeric, bill_date date,
  usable boolean NOT NULL DEFAULT false,
  consumed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS proofs_img_idx ON proofs(image_hash) WHERE usable;
CREATE UNIQUE INDEX IF NOT EXISTS proofs_bill_key_uq ON proofs(bill_key_hash) WHERE usable AND bill_key_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS recommendations (
  id serial PRIMARY KEY,
  user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
  restaurant_id int NOT NULL REFERENCES restaurants,
  price_bucket text NOT NULL CHECK (price_bucket IN ('p1','p2','p3','p4')),
  best_for text NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text text NOT NULL,
  is_veg boolean NOT NULL,
  proof_id uuid REFERENCES proofs,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, restaurant_id)
);
CREATE INDEX IF NOT EXISTS rec_rest_idx ON recommendations(restaurant_id);
CREATE INDEX IF NOT EXISTS rec_filter_idx ON recommendations(price_bucket, rating, is_veg);
CREATE TABLE IF NOT EXISTS recommendation_dishes (rec_id int REFERENCES recommendations ON DELETE CASCADE, dish_id int REFERENCES dishes, PRIMARY KEY (rec_id, dish_id));

CREATE TABLE IF NOT EXISTS reviews (
  id serial PRIMARY KEY,
  rec_id int NOT NULL REFERENCES recommendations ON DELETE CASCADE,
  user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
  price_bucket text NOT NULL CHECK (price_bucket IN ('p1','p2','p3','p4')),
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  matched_rec text NOT NULL CHECK (matched_rec IN ('yes','mostly','no')),
  text text NOT NULL,
  bonus_paid boolean NOT NULL DEFAULT false,
  proof_id uuid REFERENCES proofs,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (rec_id, user_id)
);
CREATE INDEX IF NOT EXISTS reviews_rec_idx ON reviews(rec_id);
CREATE TABLE IF NOT EXISTS review_dishes (review_id int REFERENCES reviews ON DELETE CASCADE, dish_id int REFERENCES dishes, PRIMARY KEY (review_id, dish_id));

-- Coins (wallets.balance) are earned by reviews and games; coins convert to points; points convert to rupees.
ALTER TABLE wallets ADD COLUMN IF NOT EXISTS points int NOT NULL DEFAULT 0 CHECK (points >= 0);
ALTER TABLE wallets ADD COLUMN IF NOT EXISTS rupees int NOT NULL DEFAULT 0 CHECK (rupees >= 0);
ALTER TABLE wallets ADD COLUMN IF NOT EXISTS lifetime_points int NOT NULL DEFAULT 0;
ALTER TABLE ledger ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'coins';
