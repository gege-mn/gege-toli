CREATE TABLE users (
  id         INTEGER PRIMARY KEY,            -- the contributor number, from 1
  email      TEXT UNIQUE,                    -- lowercased; never public
  role       TEXT NOT NULL DEFAULT 'contributor', -- contributor | reviewer | editor | owner
  name       TEXT,                           -- JSON: Contributor['name'] (src/lib/contributors.ts)
  display    TEXT NOT NULL DEFAULT 'named',  -- named | numbered
  verified   TEXT,                           -- when an editor checked their legal name, and who: JSON
  terms_at   TEXT,
  created_at TEXT NOT NULL,
  blocked_at TEXT,
  blocked_reason TEXT
);
CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,              -- SHA-256 of the cookie's token, hex
  user_id     INTEGER NOT NULL,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  seen_at     TEXT NOT NULL,
  passkey_at  TEXT                           -- last passkey check in this session
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE TABLE login_tokens (
  id         TEXT PRIMARY KEY,               -- SHA-256 of the emailed token, hex
  email      TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,                  -- 15 minutes
  used_at    TEXT
);
CREATE TABLE passkeys (
  id          TEXT PRIMARY KEY,              -- credential id, base64url
  user_id     INTEGER NOT NULL,
  public_key  TEXT NOT NULL,                 -- base64url
  counter     INTEGER NOT NULL,
  transports  TEXT,                          -- JSON array
  name        TEXT,
  created_at  TEXT NOT NULL,
  used_at     TEXT
);
CREATE INDEX passkeys_user ON passkeys (user_id);
CREATE TABLE challenges (
  id         TEXT PRIMARY KEY,               -- random, in a short-lived cookie
  user_id    INTEGER,
  challenge  TEXT NOT NULL,
  purpose    TEXT NOT NULL,                  -- register | authenticate
  expires_at TEXT NOT NULL
);
CREATE TABLE limits (                        -- fixed-window rate limits
  key        TEXT PRIMARY KEY,               -- e.g. 'signin:ip:1.2.3.4:2026-11-28T10'
  count      INTEGER NOT NULL,
  expires_at TEXT NOT NULL
);
