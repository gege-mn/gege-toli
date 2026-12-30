# Gege Toli

An open dictionary of Mongol bichig, the traditional Mongolian script. It holds
words, phrases, idioms and proverbs; proper names of every kind, from people,
rivers and countries to books, feasts and stars; and what abbreviations are short
for. Each has its Cyrillic spellings, its romanization, what it is, how many
editors have confirmed it and the misspellings people commonly type.

- **Data** (`data/`): [CC BY 4.0](data/LICENSE). Credit "Gege Toli contributors"
  and link here; see [ATTRIBUTION.md](ATTRIBUTION.md). How many people bear a
  name is from the National Statistics Office of Mongolia
  ([1212.mn](https://www.1212.mn), CC BY 4.0).
- **Definitions** (`definitions/`): not part of the data. Those from
  [toli.query.mn](https://toli.query.mn), changed here or not, are under
  [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/): credit
  it, share alike, no commercial use. Those contributors wrote are CC BY 4.0.
  The exports and downloads of the words leave both out; see
  [definitions/README.md](definitions/README.md).
- **Code**: [MIT](LICENSE). The typefaces in `static/fonts/` have licences of their own:
  see [the note beside them](static/fonts/README.md).
- **Site**: [toli.gege.mn](https://toli.gege.mn), where anyone can suggest a word
  or a fix and trusted editors decide.
- **Downloads**: [monthly snapshots](https://toli.gege.mn/download) (JSONL, CSV,
  SQLite). Or clone this repository, or download it as a zip.

## The data

`data/words/<letter>.jsonl` holds one entry per line, sorted by script and then
by `id`, split by the first letter (`qa` holds both q- and k- words, `ga` both
γ- and g-, because each pair is one letter in the script). Words that share a
spelling are separate entries with their own numbers; an entry with several
Cyrillic headwords may still hold more than one word, and editors split those
as they review them. A proper name (`kind` is `name`) keeps the capitals of its
Cyrillic, and several Cyrillic spellings are ways to write the one name.

```jsonl
{
	"id": 3230,
	"lang": "mn",
	"bichig": "ᠡᠢᠮᠦ",
	"roman": "eimü",
	"cyrillic": [
		"ийм"
	],
	"kind": "word",
	"pos": [
		"pronoun"
	],
	"status": "checked",
	"misspellings": [
		{
			"roman": "eyimü",
			"bichig": "ᠡᠶᠢᠮᠦ"
		},
		{
			"roman": "iimü",
			"bichig": "ᠢᠢᠮᠦ"
		}
	],
	"reviews": [
		{
			"by": 1,
			"date": "2026-11-27",
			"basis": "reviewed"
		}
	]
}
```

| field          |           |                                                                                                   |
| -------------- | --------- | ------------------------------------------------------------------------------------------------- |
| `id`           | always    | The entry's permanent number. It never changes, whatever happens to the spelling. Some go unused. |
| `lang`         | always    | The entry's language, `mn`. Each entry is one word, phrase or name in one language.               |
| `bichig`       | always    | The word in Unicode Mongolian script (U+1800–18AF), the words of a phrase a space apart.          |
| `roman`        | always    | Its romanization.                                                                                 |
| `cyrillic`     | always    | Cyrillic spellings, headword first. Several words can share one Cyrillic spelling.                |
| `short`        | sometimes | Its abbreviations in Cyrillic: `ХХК`.                                                             |
| `en`           | sometimes | Its name in English, for a place, a state body or a term.                                         |
| `kind`         | always    | What the entry is, below.                                                                         |
| `pos`          | sometimes | Its parts of speech, the main one first, where someone has said. A name or a proverb has none.    |
| `names`        | sometimes | What a proper name is the name of, below.                                                         |
| `code`         | sometimes | A country's ISO 3166-1 code. Entries that share one name the same country.                        |
| `within`       | sometimes | On a place: the `id`s of the places it lies in, by what it is there, below.                       |
| `origin`       | sometimes | On a person's name: the languages it comes from (BCP 47; `trk` is Turkic).                        |
| `bearers`      | sometimes | On a person's name: how many people in Mongolia bear it.                                          |
| `status`       | always    | `verified`, `checked`, `unchecked` or `rejected`, below.                                          |
| `misspellings` | sometimes | Wrong spellings people type that should be corrected to this word.                                |
| `unstableN`    | sometimes | `true` when the word has a тогтворгүй н (an н that appears only before some endings).             |
| `variantOf`    | sometimes | On another right spelling of a word: the `id` of the entry of its leading spelling.               |
| `reviews`      | sometimes | The editors who confirmed it, or who rejected it, below.                                          |
| `replacedBy`   | sometimes | On a `rejected` entry: the `id` of the entry that replaced it.                                    |

### Kinds, parts of speech and names

Every entry says what it is:

| `kind`    | in Mongolian  | meaning                                                        |
| --------- | ------------- | -------------------------------------------------------------- |
| `word`    | үг            | One word.                                                      |
| `form`    | үгийн хэлбэр  | An inflected form of a word, listed for its spelling: `усанд`. |
| `pair`    | хоршоо үг     | Two words of like meaning that stand as one: `ах дүү`.         |
| `phrase`  | холбоо үг     | Words that go together and mean what they say: `төмөр зам`.    |
| `idiom`   | хэлц үг       | Words that together mean something else: `гар татах`.          |
| `proverb` | зүйр цэцэн үг | A proverb or a saying.                                         |
| `name`    | оноосон нэр   | A proper name.                                                 |

All but names and proverbs may have parts of speech in `pos`, up to three:
`noun`, `verb`, `adjective`, `adverb`, `pronoun`, `numeral`, `postposition`,
`particle`, `conjunction`, `interjection` and `mimetic` (дуурайх үг, a word of a
sound or a look). Where nobody has said, or it is in doubt, there is none. They
were given to thousands of words at a time, so like the spellings they are a good
guess until an entry is `checked`.

A name says in `names` what it is the name of, several where one name is of
several things, such as an aimag and a soum:

|               | `names`                                                                                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| People        | `person`, `clan`, `figure` (a person of history)                                                                                                                                                                   |
| Countries     | `country`, `realm` (a state of the past)                                                                                                                                                                           |
| Places        | `continent`, `region` (a land without borders of its own), `capital`, `city`, `province` (a province, an autonomous region), `aimag`, `district`, `soum`, `banner` (a хошуу), `village`, `place` (any other place) |
| Waters        | `ocean`, `sea` (a sea, a gulf), `lake`, `river`, `spring` (a spring), `water` (a strait, a canal, a waterfall)                                                                                                     |
| Lands         | `mountain`, `range`, `pass`, `valley`, `plain`, `desert`, `island` (an island, a peninsula), `cave`                                                                                                                |
| Sites         | `temple` (a monastery, a temple, a church), `monument` (a monument, a ruin, a famous building), `park` (a protected area), `street` (a street, a square)                                                           |
| Organizations | `body` (a state body), `company`, `party`, `school` (a school, a university), `organization` (any other organization)                                                                                              |
| Culture       | `holiday`, `event` (a war, a battle, a revolution), `book`, `press` (a newspaper, a broadcaster), `work` (a song, a film, an opera), `award`                                                                       |
| The sky       | `planet` (a planet, a moon), `star`, `constellation`                                                                                                                                                               |
| Myths         | `deity`, `legend`                                                                                                                                                                                                  |

Peoples and languages are not proper names in Mongolian, which writes them in
lower case: `монгол` is a `word` with parts of speech, and has `nation` and
`language` in its `names`.

`within` says where a place lies, by what it is there. Булган is an aimag, and a
soum in several others:

```json
{ "soum": [100001, 100002] }
```

### Status

| status      | meaning                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------ |
| `verified`  | At least three editors checked it and confirmed it.                                              |
| `checked`   | One or two editors checked it and confirmed it.                                                  |
| `unchecked` | Nobody has checked it yet. Usually right; treat it as a good guess, not an authority.            |
| `rejected`  | A spelling an editor found wrong, kept so old links resolve; `replacedBy` says what replaced it. |

Most entries are still `unchecked`.

`reviews` lists who confirmed the entry, each editor once, the earliest first;
on a `rejected` entry, who rejected it. In each, `by` is a number in
`data/contributors.jsonl`, `date` the day in Ulaanbaatar, and `basis` is
`reviewed` when the editor checked the word itself, or `rule` when a general
rule decided it along with others. When a word's spelling changes, earlier
confirmations go: they were of another spelling.

### Contributors

`data/contributors.jsonl` holds one person per line, numbered from 1. Each name
is written in bichig, and optionally also in Cyrillic and Latin, with the same
parts in each: a given name, an optional middle name, and a father's name or a
family name or both. Someone who chose to be shown by their number alone
is listed as `{"id": 7}`.

```jsonl
{
	"id": 1,
	"name": {
		"bichig": {
			"given": "…",
			"father": "…"
		},
		"cyrillic": {
			"given": "…",
			"father": "…"
		},
		"latin": {
			"given": "…",
			"father": "…"
		}
	}
}
```

### The event log

Every change made on the site is an event, and `data/events/` (from the first
export) holds them, one per line in the order they happened, 50,000 to a file.
A file is named for the number of its first event, `0000001.jsonl`,
`0050001.jsonl` and so on; once full it never changes again. Events are never
changed or removed, and each carries the hash of the one before it, so the log
is a chain anyone can check: change, drop or reorder one event and every hash
after it stops matching.

| field        |           |                                                                                    |
| ------------ | --------- | ---------------------------------------------------------------------------------- |
| `id`         | always    | The event's number, rising from 1.                                                 |
| `at`         | always    | When it happened, in UTC to the millisecond (`2026-11-27T00:00:00.000Z`).          |
| `actor`      | always    | Who did it: a number in `data/contributors.jsonl`.                                 |
| `type`       | always    | What happened: `word.import`, `word.edit`, `suggestion.accept`, `role.change`, ... |
| `word`       | sometimes | The entry it changed or concerns.                                                  |
| `suggestion` | sometimes | The suggestion it belongs to.                                                      |
| `subject`    | sometimes | The contributor it is about, for a change of role.                                 |
| `data`       | always    | What changed, by type; for a change to an entry, the whole entry after it.         |
| `reason`     | sometimes | The words given with it.                                                           |
| `prev`       | always    | The `hash` of the event before; 64 zeros for the first.                            |
| `hash`       | always    | SHA-256 (hex) of the event, below.                                                 |

An event's `hash` is the SHA-256 of these values joined by newlines (`\n`),
an absent one as an empty string, in UTF-8: `prev`, `id`, `at`, `actor`,
`type`, `word`, `suggestion`, `subject`, `data` written back with
`JSON.stringify` (no spaces, keys in the order they appear), `reason`.

`data/head.json` (from the first export) names the last event and its hash, the counts, and every file
with its size in bytes and SHA-256, so a copy can be checked against it.

### Snapshots

On the 1st of each month the site also keeps a snapshot, compressed with gzip
and listed with SHA-256 sums: all entries as one JSONL file, as CSV, and as a
SQLite database (entries and contributors, with a table for each list an entry
has). The event log is not in it, being in the files above, and nor are any
indexes: add those your queries need, such as
`CREATE INDEX words_bichig ON words (bichig)`. The CSV has a header row and the
columns `id`, `lang`, `bichig`, `roman`, `cyrillic`, `short`, `en`, `kind`,
`pos`, `names`, `code`, `within`, `origin`, `bearers`, `status`,
`misspellings` (in bichig), `unstableN`, `variantOf`, `review_by`,
`review_date`, `review_basis` and `replacedBy`; the items of a list are joined
with `; `, and `within` says before each place what the entry is there
(`soum 100001; river 100002`). Unlike the JSONL files, the CSV and SQLite keep the invisible
characters as real characters, not escapes, so text can be matched against them
directly.

### Invisible characters

Mongol bichig uses invisible characters: the free variation selectors FVS1–4
(U+180B–180D, U+180F) pick a letter's shape, and the vowel separator MVS
(U+180E) joins a suffix. In the files they are written as JSON escapes
(`\u180B`), so diffs stay readable; any JSON parser turns them back into the
characters. Never strip or normalize them: they are part of the spelling.

`pnpm run check:data` checks every line: its form, its spelling, its place and
order, and that every reference resolves; and every event's place in the chain
and its hash. CI runs it on every change.

## Contributing

Sign in at [toli.gege.mn](https://toli.gege.mn) and suggest a new word or a
change to one, with where you have seen it written. Editors decide, and every
change is credited to the person who made it and kept in the word's history.
For the code, the format of the data or the site itself, open an issue.
