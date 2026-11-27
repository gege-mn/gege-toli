-- For the contributors' pages (src/lib/server/people.ts): a person's events by type, so their
-- counts and their list of work read only the index, never the imports one by one.
CREATE INDEX events_actor_type ON events (actor, type, id);

-- For the entry page (src/lib/server/history.ts) and the checks across entries
-- (src/lib/server/entries.ts): the rejected entries an entry replaced.
CREATE INDEX words_replaced_by ON words (json_extract(doc, '$.replacedBy'))
  WHERE json_extract(doc, '$.replacedBy') IS NOT NULL;
