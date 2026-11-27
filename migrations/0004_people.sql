-- For the contributors' pages (src/lib/server/people.ts): entries by who reviewed them,
-- so counting and listing someone's reviews does not read every entry's JSON.
CREATE INDEX words_review_by ON words (json_extract(doc, '$.review.by'))
  WHERE json_extract(doc, '$.review.by') IS NOT NULL;
