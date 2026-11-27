-- Owned by the admin pages.

CREATE TABLE passkey_resets (                 -- who cleared whose passkeys, and why; not public
  id      INTEGER PRIMARY KEY,
  subject INTEGER NOT NULL,
  actor   INTEGER NOT NULL,                   -- the editor, or the subject themselves from owner:recover
  reason  TEXT NOT NULL,
  removed INTEGER NOT NULL,                   -- how many passkeys there were
  at      TEXT NOT NULL
);
CREATE INDEX passkey_resets_subject ON passkey_resets (subject, id);
