-- Definitions are changed on the site. Each version of one that was added or changed there, never
-- its text in the event log: the log is under CC BY 4.0, and some of these texts are not.
CREATE TABLE definition_versions (
  n       INTEGER NOT NULL,                  -- its number in the set; from 100001 for those written here
  version INTEGER NOT NULL,                  -- from 1
  event   INTEGER UNIQUE,                    -- the definition.* event that made it; NULL for one from before this log
  writers TEXT NOT NULL,                     -- JSON array of contributor numbers, in the order they first wrote
  doc     TEXT NOT NULL,                     -- JSON: words, cyrillic, homonym, senses; no senses once taken out
  PRIMARY KEY (n, version)
) WITHOUT ROWID;

ALTER TABLE definitions ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE definitions ADD COLUMN writers TEXT NOT NULL DEFAULT '[]';
CREATE INDEX definitions_n ON definitions (n);
