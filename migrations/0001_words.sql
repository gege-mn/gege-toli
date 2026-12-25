CREATE TABLE words (
  id          INTEGER PRIMARY KEY,          -- the permanent number
  doc         TEXT NOT NULL,                -- JSON.stringify(Word), canonical field order
  bichig      TEXT NOT NULL,
  status      TEXT NOT NULL,                -- verified | checked | unchecked | rejected
  needs_split INTEGER NOT NULL DEFAULT 0,   -- 1 when it has several Cyrillic headwords and is unchecked
  version     INTEGER NOT NULL DEFAULT 1,   -- bumped on every change; optimistic locking
  last_event  INTEGER NOT NULL,             -- events.id of its latest change
  updated_at  TEXT NOT NULL
);
CREATE INDEX words_bichig ON words (bichig, id);
CREATE INDEX words_status ON words (status);
CREATE INDEX words_needs_split ON words (id) WHERE needs_split = 1;

CREATE TABLE search_keys (                   -- folded keys, see "Search"
  key     TEXT NOT NULL,
  word_id INTEGER NOT NULL,
  rank    INTEGER NOT NULL,                  -- lower is a better match
  PRIMARY KEY (key, word_id, rank)
) WITHOUT ROWID;
CREATE INDEX search_keys_word ON search_keys (word_id);
-- Short keys alone, for prefixes of one or two letters (SHORT_KEY in src/lib/search/sql.ts).
CREATE INDEX search_keys_short ON search_keys (key) WHERE length(key) <= 6;

-- rowid is the word id, so an entry's row is replaced without scanning the table.
CREATE VIRTUAL TABLE search_text USING fts5 (word_id UNINDEXED, text, tokenize = 'trigram');

CREATE TABLE events (
  id            INTEGER PRIMARY KEY,
  at            TEXT NOT NULL,               -- ISO 8601 UTC, ms precision
  actor         INTEGER NOT NULL,            -- users.id
  type          TEXT NOT NULL,
  word_id       INTEGER,
  suggestion_id INTEGER,
  subject       INTEGER,                     -- a user an event is about (roles)
  data          TEXT NOT NULL,               -- JSON, by type
  reason        TEXT,
  prev_hash     TEXT NOT NULL UNIQUE,        -- one successor per hash: the chain cannot fork
  hash          TEXT NOT NULL UNIQUE
);
CREATE INDEX events_word ON events (word_id, id);
CREATE INDEX events_actor ON events (actor, id);
CREATE INDEX events_suggestion ON events (suggestion_id, id);
CREATE INDEX events_subject ON events (subject, id);
CREATE INDEX events_type ON events (type, id);
