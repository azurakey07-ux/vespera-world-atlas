-- Cincin Vespera World Atlas — Cloudflare D1 Schema
CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT 'Kartografer',
  updated_at TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS world_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT 'Kartografer',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS edit_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  location_id TEXT NOT NULL,
  editor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_history_location ON edit_history (location_id, id DESC);
