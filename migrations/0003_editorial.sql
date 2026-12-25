CREATE TABLE suggestions (
  id            INTEGER PRIMARY KEY,
  word_id       INTEGER,                      -- NULL for a new entry until it is accepted
  kind          TEXT NOT NULL,                -- new | edit | split
  actor         INTEGER NOT NULL,
  base_version  INTEGER,                      -- words.version it was written, or last accepted, against
  proposal      TEXT NOT NULL,                -- JSON: the proposed Word without id, status and reviews; split: { keep, into }
  evidence      TEXT,                         -- where the spelling is attested
  comment       TEXT,
  state         TEXT NOT NULL DEFAULT 'open', -- open | proposed | pending | accepted | rejected | withdrawn
  reason_code   TEXT,                         -- on rejection, from a fixed list
  decided_by    INTEGER,
  decided_at    TEXT,
  decision      TEXT,                         -- the decider's words
  verdict       TEXT,                         -- checked | unchecked | rejected: what who accepted it says of the entry
  second_by     INTEGER,                      -- the second editor, for changes to entries others confirmed
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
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
CREATE INDEX votes_actor ON votes (actor);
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
CREATE INDEX comments_actor ON comments (actor, id);
CREATE TABLE role_requests (                  -- an editor's request that waits for a second editor
  id         INTEGER PRIMARY KEY,
  subject    INTEGER NOT NULL,
  action     TEXT NOT NULL,                   -- make-editor | demote | block | unblock
  from_role  TEXT NOT NULL,                   -- the subject's role when asked; a change since voids it
  to_role    TEXT,                            -- the role asked for; NULL for block and unblock
  reason     TEXT,
  first_by   INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  state      TEXT NOT NULL DEFAULT 'open',    -- open | done | cancelled
  second_by  INTEGER,                         -- who agreed (done) or cancelled it
  closed_at  TEXT
);
CREATE UNIQUE INDEX role_requests_open ON role_requests (subject) WHERE state = 'open';
CREATE TABLE blocks (                         -- who blocked and unblocked whom; not public
  id      INTEGER PRIMARY KEY,
  subject INTEGER NOT NULL,
  action  TEXT NOT NULL,                      -- block | unblock
  actor   INTEGER NOT NULL,
  first_by INTEGER,                           -- the editor whose request this agreed to
  reason  TEXT,
  at      TEXT NOT NULL
);
CREATE INDEX blocks_subject ON blocks (subject, id);
