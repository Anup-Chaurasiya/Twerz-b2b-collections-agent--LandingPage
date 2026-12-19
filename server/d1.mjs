// A per-attempt nonce gates all dependent writes inside one D1 transaction.
// A conflict never changes the original nonce, even after a lost response.
export function d1Store(db, measure) {
  return {
    count: measure ? name => db.prepare(`UPDATE event_budget
      SET day=date('now'), used=CASE WHEN day=date('now') THEN used+1 ELSE 1 END, event=?
      WHERE singleton=1 AND paused_until<=unixepoch() AND (day!=date('now') OR used<5000)`)
      .bind(name).run() : undefined,
    async save({ firstName, businessName, contact, blocker }) {
      const nonce = crypto.randomUUID()
      const statements = [
        // The cleanup sweep may not have reached an expired contact yet.
        db.prepare("DELETE FROM requests WHERE contact=? AND created_utc<=datetime('now','-90 days')")
          .bind(contact),
        db.prepare(`INSERT INTO requests(contact,first_name,business_name,blocker,submission_id)
          VALUES(?,?,?,?,?) ON CONFLICT(contact) DO NOTHING RETURNING 1 AS inserted`)
          .bind(contact, firstName, businessName, blocker || null, nonce),
      ]
      for (const kind of ['founder', contact.includes('@') ? 'ack' : 'phone']) {
        statements.push(db.prepare(`INSERT INTO pilot_jobs(id,contact,kind,production,state,dispatch)
          SELECT ?,contact,?,1,?,1 FROM requests WHERE contact=? AND submission_id=?`)
          .bind(crypto.randomUUID(), kind, kind === 'phone' ? 'open' : 'pending', contact, nonce))
      }
      if (measure && !contact.endsWith('.test')) {
        statements.push(db.prepare(`INSERT INTO pilot_counts(name,total)
          SELECT 'pilot_request_saved',1 FROM requests WHERE contact=? AND submission_id=?
          ON CONFLICT(name) DO UPDATE SET total=total+1`).bind(contact, nonce))
      }
      const [, insert] = await db.batch(statements)
      return insert.results.length === 1
    },
  }
}
