-- The parts of the dictionary (src/lib/sets.ts), each with a shelf of its own in the order of the
-- script: words, people's names, places, organizations and the other names. An entry that names
-- something is found by what it says of itself, and the definitions stand by the entries they define.

ALTER TABLE words ADD COLUMN shelf TEXT NOT NULL DEFAULT 'words'; -- a WordSet
ALTER TABLE words ADD COLUMN weight INTEGER NOT NULL DEFAULT 0;   -- how many people bear a name, else 0

-- A shelf in its order, and how many entries of each standing it has. Entries spelled alike stand
-- by number: an index ends with its row's.
CREATE INDEX words_shelf ON words (shelf, bichig);
CREATE INDEX words_tally ON words (shelf, status);

-- People's names, the most borne first: all of them, and those of one Cyrillic letter.
CREATE INDEX words_borne ON words (weight DESC)
  WHERE json_extract(doc, '$.names[0]') = 'person';
CREATE INDEX words_initial ON words (substr(json_extract(doc, '$.cyrillic[0]'), 1, 1), weight DESC)
  WHERE json_extract(doc, '$.names[0]') = 'person';

-- What names anything but a person, and what is more than one word, by its Cyrillic letter.
CREATE INDEX words_named ON words (id) WHERE json_extract(doc, '$.names[0]') <> 'person';
CREATE INDEX words_kind ON words (json_extract(doc, '$.kind'), substr(json_extract(doc, '$.cyrillic[0]'), 1, 1))
  WHERE json_extract(doc, '$.kind') IN ('pair', 'idiom', 'proverb');

-- The other right spellings of a word, the names of a country, what lies in a place, and what has
-- an abbreviation.
CREATE INDEX words_variant_of ON words (json_extract(doc, '$.variantOf'))
  WHERE json_extract(doc, '$.variantOf') IS NOT NULL;
CREATE INDEX words_code ON words (json_extract(doc, '$.code'))
  WHERE json_extract(doc, '$.code') IS NOT NULL;
CREATE INDEX words_within ON words (id) WHERE json_extract(doc, '$.within') IS NOT NULL;
CREATE INDEX words_short ON words (id) WHERE json_extract(doc, '$.short') IS NOT NULL;

-- An entry's keys say how it stands among entries matched equally well (src/lib/search/standing.ts),
-- so that a search puts its matches in order without reading the entries, and its text is numbered
-- so that the best stand first. Both tables start empty again: the seed fills them.
DROP TABLE search_keys;
CREATE TABLE search_keys (                   -- folded keys, see "Search"
  key      TEXT NOT NULL,
  word_id  INTEGER NOT NULL,
  rank     INTEGER NOT NULL,                 -- lower is a better match
  standing INTEGER NOT NULL,
  PRIMARY KEY (key, word_id, rank)
) WITHOUT ROWID;
CREATE INDEX search_keys_word ON search_keys (word_id);
-- Short keys alone, for prefixes of one or two letters (SHORT_KEY in src/lib/search/sql.ts). An
-- index of this table holds its primary key too, so this one holds whole rows.
CREATE INDEX search_keys_short ON search_keys (key, standing) WHERE length(key) <= 6;
DROP TABLE search_text;
CREATE VIRTUAL TABLE search_text USING fts5 (text, tokenize = 'trigram'); -- rowid: textNumber()

-- definitions/definitions.jsonl, each line under every entry it defines.
CREATE TABLE definitions (
  word_id INTEGER NOT NULL,
  n       INTEGER NOT NULL,                  -- its number in the set
  doc     TEXT NOT NULL,                     -- JSON.stringify(Definition) without `words`
  PRIMARY KEY (word_id, n)
) WITHOUT ROWID;

-- The words fit to be the word of the day, in the order of their days; the seed fills it.
CREATE TABLE day_words (
  n       INTEGER PRIMARY KEY,               -- from 0
  word_id INTEGER NOT NULL
);
