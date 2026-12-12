-- D1 schema for ALGO ACADEMY API
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 password_hash TEXT NOT NULL,
 password_salt TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS user_progress (
 user_id TEXT NOT NULL,
 track_id TEXT NOT NULL,
 lesson_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'not_started',
 score REAL DEFAULT 0,
 xp INTEGER DEFAULT 0,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (user_id, track_id, lesson_id),
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS attempts (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 question_id TEXT NOT NULL,
 answer_json TEXT,
 is_correct INTEGER NOT NULL DEFAULT 0,
 elapsed_ms INTEGER DEFAULT 0,
 attempted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id, attempted_at);
CREATE TABLE IF NOT EXISTS user_notes (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 lesson_id TEXT NOT NULL,
 content TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS user_settings (
 user_id TEXT PRIMARY KEY,
 settings_json TEXT NOT NULL DEFAULT '{}',
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS sync_meta (
 user_id TEXT PRIMARY KEY,
 revision INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- امکانات اجتماعی، رقابت چندنفره، پنل مدیریت و محدودسازی درخواست‌ها
CREATE TABLE IF NOT EXISTS user_profiles (
 user_id TEXT PRIMARY KEY,
 display_name TEXT NOT NULL DEFAULT 'دانشجو',
 avatar TEXT NOT NULL DEFAULT '🧠',
 bio TEXT NOT NULL DEFAULT '',
 total_xp INTEGER NOT NULL DEFAULT 0,
 is_banned INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_profiles_xp ON user_profiles(total_xp DESC);
CREATE TABLE IF NOT EXISTS auth_attempts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 identifier TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_attempts ON auth_attempts(identifier,created_at);
CREATE TABLE IF NOT EXISTS friend_requests (
 requester_id TEXT NOT NULL,
 addressee_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(requester_id,addressee_id),
 FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
 FOREIGN KEY (addressee_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_friend_addressee ON friend_requests(addressee_id,status);
CREATE TABLE IF NOT EXISTS notifications (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 kind TEXT NOT NULL,
 payload_json TEXT NOT NULL DEFAULT '{}',
 read_at TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS rooms (
 id TEXT PRIMARY KEY,
 join_code TEXT NOT NULL UNIQUE,
 title TEXT NOT NULL,
 owner_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'waiting',
 questions_json TEXT NOT NULL,
 duration_seconds INTEGER NOT NULL DEFAULT 300,
 created_at INTEGER NOT NULL,
 ends_at INTEGER NOT NULL DEFAULT 0,
 FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status,created_at);
CREATE TABLE IF NOT EXISTS room_members (
 room_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 score INTEGER NOT NULL DEFAULT 0,
 answered_count INTEGER NOT NULL DEFAULT 0,
 joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 finished_at TEXT,
 PRIMARY KEY(room_id,user_id),
 FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_room_members_user ON room_members(user_id);
CREATE TABLE IF NOT EXISTS room_answers (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 room_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 question_index INTEGER NOT NULL,
 selected_index INTEGER NOT NULL,
 is_correct INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL,
 UNIQUE(room_id,user_id,question_index),
 FOREIGN KEY (room_id,user_id) REFERENCES room_members(room_id,user_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS custom_content (
 id TEXT PRIMARY KEY,
 kind TEXT NOT NULL,
 chapter_key TEXT,
 title TEXT NOT NULL,
 body TEXT NOT NULL,
 metadata_json TEXT NOT NULL DEFAULT '{}',
 published INTEGER NOT NULL DEFAULT 1,
 created_by TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_custom_content ON custom_content(kind,published,updated_at);
CREATE TABLE IF NOT EXISTS reports (
 id TEXT PRIMARY KEY,
 reporter_id TEXT NOT NULL,
 target_user_id TEXT,
 room_id TEXT,
 reason TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'open',
 created_at INTEGER NOT NULL,
 closed_at INTEGER,
 FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
 FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status,created_at);


-- گروه‌های مطالعه و رتبه‌بندی تیمی
CREATE TABLE IF NOT EXISTS teams (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 join_code TEXT NOT NULL UNIQUE,
 owner_id TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS team_members (
 team_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 role TEXT NOT NULL DEFAULT 'member',
 joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(team_id,user_id),
 FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);


-- کد بازیابی یک‌بارمصرف حساب (هش کد ذخیره می‌شود؛ متن کد فقط هنگام ساخت نمایش داده می‌شود)
CREATE TABLE IF NOT EXISTS account_recovery (
 user_id TEXT PRIMARY KEY,
 code_hash TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_account_recovery_expiry ON account_recovery(expires_at);

-- رقابت زمان‌دار بین دو گروه مطالعه
CREATE TABLE IF NOT EXISTS team_matches (
 id TEXT PRIMARY KEY,
 join_code TEXT NOT NULL UNIQUE,
 title TEXT NOT NULL,
 owner_team_id TEXT NOT NULL,
 opponent_team_id TEXT,
 owner_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'waiting',
 questions_json TEXT NOT NULL,
 duration_seconds INTEGER NOT NULL DEFAULT 300,
 created_at INTEGER NOT NULL,
 ends_at INTEGER NOT NULL DEFAULT 0,
 FOREIGN KEY (owner_team_id) REFERENCES teams(id) ON DELETE CASCADE,
 FOREIGN KEY (opponent_team_id) REFERENCES teams(id) ON DELETE CASCADE,
 FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_team_matches_status ON team_matches(status,created_at);
CREATE TABLE IF NOT EXISTS team_match_members (
 match_id TEXT NOT NULL,
 team_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 score INTEGER NOT NULL DEFAULT 0,
 answered_count INTEGER NOT NULL DEFAULT 0,
 joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(match_id,user_id),
 FOREIGN KEY (match_id) REFERENCES team_matches(id) ON DELETE CASCADE,
 FOREIGN KEY (team_id,user_id) REFERENCES team_members(team_id,user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_team_match_members_team ON team_match_members(match_id,team_id);
CREATE TABLE IF NOT EXISTS team_match_answers (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 match_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 question_index INTEGER NOT NULL,
 selected_index INTEGER NOT NULL,
 is_correct INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL,
 UNIQUE(match_id,user_id,question_index),
 FOREIGN KEY (match_id,user_id) REFERENCES team_match_members(match_id,user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_team_match_answers_member ON team_match_answers(match_id,user_id);
