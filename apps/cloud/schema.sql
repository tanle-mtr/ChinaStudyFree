-- 云端存档表：一个同步码对应一份最新存档
CREATE TABLE IF NOT EXISTS snapshots (
  code_hash   TEXT PRIMARY KEY,        -- 同步码的 SHA-256（不明文存储）
  envelope    TEXT NOT NULL,           -- BackupEnvelope v1 JSON
  updated_at  INTEGER NOT NULL,        -- 毫秒时间戳，用于乐观锁
  byte_size   INTEGER NOT NULL,        -- 存档字节数（配额控制）
  created_at  INTEGER NOT NULL
);

-- 班级表：老师创建班级得到 join_code，学生用同步码加入
CREATE TABLE IF NOT EXISTS classes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  join_code   TEXT UNIQUE NOT NULL,    -- 6 位班级码
  teacher_hash TEXT NOT NULL,          -- 创建者的同步码哈希
  title       TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL
);

-- 班级成员：一个同步码可加入多个班
CREATE TABLE IF NOT EXISTS class_members (
  class_id    INTEGER NOT NULL,
  code_hash   TEXT NOT NULL,
  joined_at   INTEGER NOT NULL,
  PRIMARY KEY (class_id, code_hash)
);

CREATE INDEX IF NOT EXISTS idx_members_code ON class_members(code_hash);
