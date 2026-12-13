PRAGMA foreign_keys = ON;

CREATE TABLE profiles (
  id TEXT PRIMARY KEY NOT NULL CHECK(length(id) BETWEEN 1 AND 128 AND instr(id, '/') = 0),
  email TEXT NOT NULL,
  display_name TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE dentists (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 2 AND 120),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1))
);

CREATE TABLE team (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES profiles(id),
  role TEXT NOT NULL CHECK(role IN ('admin', 'dentist')),
  dentist_id TEXT REFERENCES dentists(id),
  CHECK(role = 'admin' OR dentist_id IS NOT NULL)
);

CREATE TABLE slots (
  id TEXT PRIMARY KEY NOT NULL,
  dentist_id TEXT NOT NULL REFERENCES dentists(id),
  starts_at TEXT NOT NULL,
  UNIQUE(dentist_id, starts_at)
);

CREATE TABLE appointments (
  id TEXT PRIMARY KEY NOT NULL,
  patient_id TEXT NOT NULL REFERENCES profiles(id),
  slot_id TEXT NOT NULL REFERENCES slots(id),
  patient_name TEXT NOT NULL CHECK(length(trim(patient_name)) BETWEEN 2 AND 100),
  mobile TEXT NOT NULL CHECK(length(mobile) BETWEEN 9 AND 16 AND substr(mobile, 1, 1) = '+'),
  treatment TEXT NOT NULL CHECK(length(trim(treatment)) BETWEEN 2 AND 120),
  status TEXT NOT NULL DEFAULT 'booked' CHECK(status IN ('booked', 'cancelled', 'completed')),
  whatsapp INTEGER NOT NULL DEFAULT 0 CHECK(whatsapp IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX appointment_slot
  ON appointments(slot_id) WHERE status <> 'cancelled';
CREATE INDEX patient_appointments ON appointments(patient_id, created_at DESC);
CREATE INDEX appointment_schedule ON appointments(status, slot_id);

CREATE TABLE care_team (
  patient_id TEXT NOT NULL REFERENCES profiles(id),
  dentist_id TEXT NOT NULL REFERENCES dentists(id),
  PRIMARY KEY(patient_id, dentist_id)
);

CREATE TABLE records (
  id TEXT PRIMARY KEY NOT NULL,
  patient_id TEXT NOT NULL REFERENCES profiles(id),
  kind TEXT NOT NULL CHECK(kind IN ('Note', 'Plan', 'Chart', 'Progress', 'Aftercare', 'Bill', 'Receipt', 'Report')),
  title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 200),
  body TEXT NOT NULL DEFAULT '',
  tooth INTEGER CHECK(tooth IS NULL OR (tooth / 10 BETWEEN 1 AND 4 AND tooth % 10 BETWEEN 1 AND 8)),
  amount REAL CHECK(amount IS NULL OR amount >= 0),
  file_path TEXT CHECK(file_path IS NULL OR substr(file_path, 1, length(patient_id) + 1) = patient_id || '/'),
  created_by TEXT NOT NULL REFERENCES profiles(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX patient_records ON records(patient_id, created_at DESC);

CREATE TABLE content (
  id TEXT PRIMARY KEY NOT NULL,
  section TEXT NOT NULL,
  title TEXT NOT NULL CHECK(length(trim(title)) > 0),
  body TEXT NOT NULL,
  url TEXT CHECK(url IS NULL OR url LIKE 'https://%'),
  published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0, 1))
);

CREATE TABLE aftercare (
  procedure_id TEXT PRIMARY KEY NOT NULL,
  instructions TEXT NOT NULL CHECK(length(trim(instructions)) > 0),
  reviewer TEXT NOT NULL REFERENCES profiles(id),
  reviewed_at TEXT NOT NULL
);

CREATE TABLE audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  resource_id TEXT,
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX audit_recent ON audit(id DESC);

CREATE TABLE outbox (
  id TEXT PRIMARY KEY NOT NULL,
  appointment_id TEXT NOT NULL REFERENCES appointments(id),
  event TEXT NOT NULL,
  channel TEXT NOT NULL CHECK(channel IN ('email', 'whatsapp')),
  destination TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending'
    CHECK(state IN ('pending', 'sending', 'sent', 'failed', 'uncertain')),
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX outbox_pending ON outbox(channel, state, created_at);

CREATE TABLE assistant_limits (
  key TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  hits INTEGER NOT NULL
);
