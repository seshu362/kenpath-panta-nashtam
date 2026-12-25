CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name_te TEXT NOT NULL,
  name_en TEXT NOT NULL,
  role TEXT NOT NULL,       -- 'vaa' = village agriculture assistant, 'mao' = mandal agriculture officer
  village_en TEXT           -- a vaa can only see this village, empty for mao
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  -- where the application is now: documents, visit, decision, farmer or done
  step TEXT NOT NULL DEFAULT 'documents',
  result TEXT,              -- approved or rejected, only when step is done
  sent_back BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,

  -- what the farmer wrote in the form
  farmer_te TEXT NOT NULL,
  farmer_en TEXT NOT NULL,
  phone TEXT NOT NULL,
  village_te TEXT NOT NULL,
  village_en TEXT NOT NULL,
  survey_no TEXT NOT NULL,
  crop TEXT NOT NULL,
  area REAL NOT NULL,
  is_tenant BOOLEAN NOT NULL DEFAULT false,

  -- what the e-Crop and bank records say
  ecrop_name TEXT NOT NULL,
  ecrop_crop TEXT NOT NULL,
  ecrop_area REAL NOT NULL,
  bank_name TEXT NOT NULL,

  -- step 1
  has_land BOOLEAN NOT NULL DEFAULT false,
  has_bank BOOLEAN NOT NULL DEFAULT false,
  has_aadhaar BOOLEAN NOT NULL DEFAULT false,

  -- step 2
  damage_percent REAL,
  damaged_area REAL,
  visit_notes TEXT,
  visit_report TEXT,
  photo TEXT,

  -- step 3
  amount INTEGER
);

-- we only add rows here, we never change or delete them
CREATE TABLE IF NOT EXISTS history (
  id SERIAL PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES applications(id),
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  note TEXT,
  letter TEXT,
  ai_used TEXT NOT NULL DEFAULT 'no',   -- no, same (used as it is) or edited
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_logs (
  id SERIAL PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES applications(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  task TEXT NOT NULL,
  worked BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
