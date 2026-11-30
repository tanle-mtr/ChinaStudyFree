-- 云端存档表：一个身份对应一份最新存档
-- identity_hash 来源：
--   匿名同步码 = SHA256(同步码)
--   GitHub OAuth = SHA256("gh:" + github_id)
-- 两者共用一张表，登录前后数据可通过「绑定同步码」打通。
CREATE TABLE IF NOT EXISTS snapshots (
  identity_hash TEXT PRIMARY KEY,
  envelope      TEXT NOT NULL,        -- BackupEnvelope v1 JSON
  updated_at    INTEGER NOT NULL,     -- 毫秒时间戳，用于乐观锁
  byte_size     INTEGER NOT NULL,     -- 存档字节数（配额控制）
  created_at    INTEGER NOT NULL
);

-- GitHub 账号表：github_id → 显示名（仅存公开信息，不存 token）
CREATE TABLE IF NOT EXISTS github_users (
  github_id   TEXT PRIMARY KEY,
  login       TEXT NOT NULL,
  avatar_url  TEXT NOT NULL DEFAULT '',
  first_seen  INTEGER NOT NULL,
  last_seen   INTEGER NOT NULL
);

-- 班级表：老师创建班级得到 join_code
CREATE TABLE IF NOT EXISTS classes (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  join_code     TEXT UNIQUE NOT NULL,  -- 6 位班级码
  teacher_hash  TEXT NOT NULL,         -- 创建者的 identity_hash
  title         TEXT NOT NULL DEFAULT '',
  created_at    INTEGER NOT NULL
);

-- 班级成员：一个身份可加入多个班
CREATE TABLE IF NOT EXISTS class_members (
  class_id      INTEGER NOT NULL,
  identity_hash TEXT NOT NULL,
  joined_at     INTEGER NOT NULL,
  PRIMARY KEY (class_id, identity_hash)
);

CREATE INDEX IF NOT EXISTS idx_members_identity ON class_members(identity_hash);
