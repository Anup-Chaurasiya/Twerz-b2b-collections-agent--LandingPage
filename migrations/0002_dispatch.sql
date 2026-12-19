-- Only newly submitted jobs receive a dispatch marker. Legacy and restored
-- rows default to held, without rewriting their state or provider history.
ALTER TABLE requests ADD COLUMN submission_id TEXT;
ALTER TABLE pilot_jobs ADD COLUMN dispatch INTEGER NOT NULL DEFAULT 0;
CREATE INDEX dispatch_due ON pilot_jobs(dispatch, production, state, due);
CREATE INDEX dispatch_window ON pilot_jobs(dispatch, production, state, first_attempt);
CREATE INDEX request_expiry ON requests(created_utc);
CREATE TABLE removal_log (
  lead_id TEXT NOT NULL,
  action TEXT NOT NULL,
  recorded_utc TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (lead_id, action)
) STRICT;
CREATE TRIGGER record_stop AFTER UPDATE OF status ON follow_up
WHEN NEW.status='do-not-contact' BEGIN
  INSERT OR REPLACE INTO removal_log(lead_id, action) VALUES(NEW.id, 'stop');
END;
CREATE TRIGGER record_delete BEFORE DELETE ON requests BEGIN
  INSERT OR REPLACE INTO removal_log(lead_id, action)
    SELECT id, 'delete' FROM follow_up WHERE contact=OLD.contact;
END;
