export function ensureFollowUp(db) {
  db.exec(`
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
  `)
  // Upgrade pre-existing requests without creating mail jobs.
  db.exec(`INSERT OR IGNORE INTO follow_up(contact) SELECT contact FROM requests`)
}

export function updateStatus(db, id, status, evidence, now = Date.now()) {
  if (!/^[a-f0-9]{32}$/.test(id)) throw new Error()
  const required = status === 'booked' ? 'provider-confirmed'
    : status === 'attended' ? 'attendance-verified' : undefined
  if (evidence !== required) throw new Error()
  db.exec('BEGIN IMMEDIATE')
  try {
    const row = db.prepare(`UPDATE follow_up SET status=?1,
        booked=max(booked, ?1='booked'), attended=max(attended, ?1='attended')
      WHERE id=?2 AND status!='do-not-contact'
        AND (?1!='attended' OR booked=1)
      RETURNING contact`).get({ 1: status, 2: id })
    if (!row) throw new Error()
    if (status === 'do-not-contact') {
      db.prepare('INSERT OR REPLACE INTO vault.stops VALUES (fingerprint(?), ?)').run(row.contact, now)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
