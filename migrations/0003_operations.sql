CREATE INDEX removal_expiry ON removal_log(recorded_utc);
CREATE INDEX follow_up_status ON follow_up(status);
CREATE TABLE landing_installation (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16))))
) STRICT;
INSERT INTO landing_installation DEFAULT VALUES;

-- A single UTC budget across isolates. Conversions never use this budget.
CREATE TABLE event_budget (
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  day TEXT NOT NULL,
  used INTEGER NOT NULL CHECK(used>=0),
  event TEXT,
  paused_until INTEGER NOT NULL DEFAULT 0
) STRICT;
INSERT INTO event_budget(singleton,day,used) VALUES(1,date('now'),0);
CREATE TRIGGER count_browser_event AFTER UPDATE OF used ON event_budget BEGIN
  INSERT INTO pilot_counts(name,total) VALUES(NEW.event,1)
    ON CONFLICT(name) DO UPDATE SET total=total+1;
END;
