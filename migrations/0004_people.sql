-- Which editors confirmed or rejected each entry, from its `reviews`: for the contributors' pages
-- (src/lib/server/people.ts) and the reviews the dictionary began with (src/lib/server/history.ts).
CREATE TABLE reviews (
  word_id INTEGER NOT NULL,
  actor   INTEGER NOT NULL,                   -- users.id
  date    TEXT NOT NULL,                      -- YYYY-MM-DD
  PRIMARY KEY (word_id, actor)
) WITHOUT ROWID;
CREATE INDEX reviews_actor ON reviews (actor, date, word_id);
CREATE INDEX reviews_date ON reviews (date, actor);
