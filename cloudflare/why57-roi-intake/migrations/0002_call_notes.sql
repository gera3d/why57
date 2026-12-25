-- One private row per call note. The alert state lives beside the note, so a
-- saved note whose email failed can never look delivered.
CREATE TABLE IF NOT EXISTS call_notes (
  number INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL UNIQUE,
  received_at TEXT NOT NULL,
  email TEXT NOT NULL,
  note TEXT NOT NULL,
  page_path TEXT NOT NULL,
  found_through TEXT NOT NULL,
  alert TEXT NOT NULL CHECK (alert IN ('pending', 'sent', 'failed', 'over_limit')),
  alert_code TEXT,
  checked_at TEXT,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS call_notes_expiry_idx ON call_notes (expires_at);

-- What Gera opens in the Cloudflare dashboard: saved notes with no confirmed alert.
-- A note still "pending" after five minutes means its result was never recorded.
CREATE VIEW IF NOT EXISTS call_notes_to_check AS
SELECT
  number,
  received_at AS received_utc,
  email,
  note,
  CASE alert
    WHEN 'over_limit' THEN 'Alert limit reached'
    WHEN 'failed' THEN 'Email failed (' || COALESCE(alert_code, 'unknown') || ')'
    ELSE 'Alert not confirmed'
  END AS reason,
  page_path AS page,
  found_through
FROM call_notes
WHERE checked_at IS NULL
  AND expires_at > CAST(strftime('%s', 'now') AS INTEGER) * 1000
  AND (alert IN ('failed', 'over_limit')
    OR (alert = 'pending' AND received_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 minutes')))
ORDER BY number;
