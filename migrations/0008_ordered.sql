-- The entries of a status, and those a person reviewed, by review date from the
-- index itself: home's latest rulings and a person's reviews read only the rows
-- they show. And the sitemap index from an index, not from every entry's text.

DROP INDEX words_status;
CREATE INDEX words_status ON words (status, json_extract(doc, '$.review.date'));

DROP INDEX words_review_by;
CREATE INDEX words_review_by ON words (json_extract(doc, '$.review.by'), json_extract(doc, '$.review.date'))
  WHERE json_extract(doc, '$.review.by') IS NOT NULL;

CREATE INDEX words_updated ON words (updated_at, status);
