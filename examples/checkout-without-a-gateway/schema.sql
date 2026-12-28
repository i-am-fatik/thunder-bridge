CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL,
  amount_msat INTEGER NOT NULL,
  paid_with_hash TEXT,
  paid_at_ms INTEGER,
  locked_until_ms INTEGER NOT NULL DEFAULT 0,
  to_deliver INTEGER NOT NULL DEFAULT 0,
  tried_at_ms INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS invoices (
  payment_hash TEXT PRIMARY KEY,
  order_id TEXT,
  printed_code_id TEXT,
  bolt11 TEXT NOT NULL,
  verify_url TEXT NOT NULL,
  amount_msat INTEGER NOT NULL,
  expires_at_secs INTEGER NOT NULL,
  nostr_receipt_request TEXT,
  state TEXT NOT NULL,
  added_at_ms INTEGER NOT NULL,
  checked_at_ms INTEGER NOT NULL DEFAULT 0,
  closed_at_ms INTEGER
);

CREATE INDEX IF NOT EXISTS invoices_by_order ON invoices (order_id);
CREATE INDEX IF NOT EXISTS invoices_to_check ON invoices (state, checked_at_ms);

CREATE TABLE IF NOT EXISTS relays (
  url TEXT PRIMARY KEY,
  since_secs INTEGER NOT NULL,
  until_secs INTEGER,
  next_since_secs INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS problems (
  payment_hash TEXT NOT NULL,
  kind TEXT NOT NULL,
  order_id TEXT,
  PRIMARY KEY (payment_hash, kind)
);

CREATE VIEW IF NOT EXISTS takings AS
  SELECT paid_at_ms AS at_ms, reference AS what, amount_msat / 1000 AS sats, 'paid' AS standing
  FROM orders WHERE paid_with_hash IS NOT NULL
  UNION ALL
  SELECT closed_at_ms, printed_code_id, amount_msat / 1000, 'reported by a phone'
  FROM invoices WHERE order_id IS NULL AND state = 'settled';
