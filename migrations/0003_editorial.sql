CREATE TABLE suggestions (
  id           INTEGER PRIMARY KEY,
  word_id      INTEGER,                      -- NULL for a new entry
  kind         TEXT NOT NULL,                -- new | edit
  actor        INTEGER NOT NULL,
  base_version INTEGER,                      -- words.version it was written against
  proposal     TEXT NOT NULL,                -- JSON: the proposed Word, without id, status and review
  evidence     TEXT,                         -- where the spelling is attested
  comment      TEXT,
  state        TEXT NOT NULL DEFAULT 'open', -- open | proposed | accepted | rejected | withdrawn
  reason_code  TEXT,                         -- on rejection, from a fixed list
  decided_by   INTEGER,
  decided_at   TEXT,
  decision     TEXT,                         -- the decider's words
  second_by    INTEGER,                      -- the second editor, for changes to ruled entries
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX suggestions_state ON suggestions (state, created_at);
CREATE INDEX suggestions_word ON suggestions (word_id, created_at);
CREATE INDEX suggestions_actor ON suggestions (actor, created_at);
CREATE TABLE votes (
  suggestion_id INTEGER NOT NULL,
  actor         INTEGER NOT NULL,
  value         INTEGER NOT NULL CHECK (value IN (-1, 1)),
  created_at    TEXT NOT NULL,
  PRIMARY KEY (suggestion_id, actor)
) WITHOUT ROWID;
CREATE TABLE comments (
  id            INTEGER PRIMARY KEY,
  suggestion_id INTEGER NOT NULL,
  actor         INTEGER NOT NULL,
  body          TEXT NOT NULL,
  created_at    TEXT NOT NULL,
  hidden_at     TEXT,
  hidden_by     INTEGER
);
CREATE INDEX comments_suggestion ON comments (suggestion_id, id);
