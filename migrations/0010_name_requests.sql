-- An editor whose name has been checked changes it only with proof. The new name waits here for
-- another editor with a photo or a PDF of a document, which is in R2 as `proofs/<id>` until it is
-- decided. Not public. An accepted one goes, and users.verified says who checked the new name.
CREATE TABLE name_requests (
  id         TEXT PRIMARY KEY,                -- random
  user_id    INTEGER NOT NULL UNIQUE,         -- one at a time
  name       TEXT NOT NULL,                   -- the name asked for, JSON as in users.name
  type       TEXT NOT NULL,                   -- the file's media type
  created_at TEXT NOT NULL,
  closed_at  TEXT,                            -- declined; or nobody decided in time, and then
  closed_by  INTEGER,                         -- these two are NULL
  reason     TEXT                             -- why, for the person to read
);
