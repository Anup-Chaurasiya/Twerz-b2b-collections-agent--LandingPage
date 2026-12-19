CREATE TABLE IF NOT EXISTS requests (
  contact TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  blocker TEXT,
  created_utc TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE IF NOT EXISTS pilot_jobs (
  id TEXT PRIMARY KEY,
  contact TEXT NOT NULL REFERENCES requests(contact) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('founder','ack','phone')),
  production INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','sending','accepted','review','open','done')),
  attempts INTEGER NOT NULL DEFAULT 0,
  first_attempt INTEGER,
  due INTEGER NOT NULL DEFAULT 0,
  reason TEXT,
  provider_id TEXT,
  UNIQUE(contact, kind)
) STRICT;
CREATE INDEX IF NOT EXISTS pilot_due ON pilot_jobs(production, state, due);
CREATE TABLE IF NOT EXISTS pilot_counts (
  name TEXT PRIMARY KEY CHECK(name IN
    ('page_view','demo_started','pricing_view','booking_click','pilot_request_saved')),
  total INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS follow_up (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  contact TEXT UNIQUE NOT NULL REFERENCES requests(contact) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN
    ('new','contacted','booked','attended','pilot-agreed','closed','do-not-contact')),
  booked INTEGER NOT NULL DEFAULT 0,
  attended INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TRIGGER IF NOT EXISTS new_follow_up AFTER INSERT ON requests BEGIN
  INSERT INTO follow_up(contact) VALUES (NEW.contact);
END;
CREATE TRIGGER IF NOT EXISTS stop_follow_up AFTER UPDATE OF status ON follow_up
  WHEN NEW.status='do-not-contact' BEGIN
    UPDATE pilot_jobs SET state='done', reason='suppressed'
      WHERE contact=NEW.contact AND state IN ('open','pending','review','sending');
END;
INSERT OR IGNORE INTO follow_up(contact) SELECT contact FROM requests;
