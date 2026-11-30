DROP TABLE IF EXISTS class_members;
DROP TABLE IF EXISTS classes;
DROP TABLE IF EXISTS snapshots;
CREATE TABLE IF NOT EXISTS snapshots (
  identity_hash TEXT PRIMARY KEY,
  envelope      TEXT NOT NULL,
  updated_at    INTEGER NOT NULL,
  byte_size     INTEGER NOT NULL,
  created_at    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS github_users (
  github_id   TEXT PRIMARY KEY,
  login       TEXT NOT NULL,
  avatar_url  TEXT NOT NULL DEFAULT '',
  first_seen  INTEGER NOT NULL,
  last_seen   INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS classes (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  join_code     TEXT UNIQUE NOT NULL,
  teacher_hash  TEXT NOT NULL,
  title         TEXT NOT NULL DEFAULT '',
  created_at    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS class_members (
  class_id      INTEGER NOT NULL,
  identity_hash TEXT NOT NULL,
  joined_at     INTEGER NOT NULL,
  PRIMARY KEY (class_id, identity_hash)
);
CREATE INDEX IF NOT EXISTS idx_members_identity ON class_members(identity_hash);
