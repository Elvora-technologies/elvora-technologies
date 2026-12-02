CREATE SCHEMA IF NOT EXISTS elvora;
REVOKE ALL ON SCHEMA elvora FROM PUBLIC, anon, authenticated;
SET search_path TO elvora;

            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
                role TEXT NOT NULL, person_id TEXT, password_hash TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, csrf TEXT NOT NULL,
                expires INTEGER NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS staff (
                id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, payload TEXT NOT NULL
            , rowid BIGINT GENERATED ALWAYS AS IDENTITY);
            CREATE TABLE IF NOT EXISTS enquiries (
                id TEXT PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL
            );
        

        CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, kind TEXT NOT NULL, owner TEXT NOT NULL, payload TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS records_owner_kind ON records(owner,kind);
        CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, payload TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS account_policy(user_id TEXT PRIMARY KEY, payload TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS uploads(id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, content BYTEA NOT NULL, at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS reset_tokens(digest TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS assessments(id TEXT PRIMARY KEY, owner TEXT NOT NULL, course TEXT NOT NULL, module INTEGER NOT NULL, payload TEXT NOT NULL, rowid BIGINT GENERATED ALWAYS AS IDENTITY);
        CREATE INDEX IF NOT EXISTS assessments_owner ON assessments(owner,course,module);
        
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_policy ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA elvora FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS sessions_user_id ON sessions(user_id);
