-- The sitemap index from an index, not from every entry's text.
CREATE INDEX words_updated ON words (updated_at, status);
