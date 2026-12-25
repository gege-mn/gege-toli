# Gege Toli

An open dictionary of Mongol bichig, the traditional Mongolian script. It holds
words and phrases; the names of people, countries, places in Mongolia and state
bodies; and what abbreviations are short for. Each has its Cyrillic spellings,
its romanization, how many editors have confirmed it and the misspellings people
commonly type.

- **Data** (`data/`): [CC BY 4.0](data/LICENSE). Credit "Gege Toli contributors"
  and link here; see [ATTRIBUTION.md](ATTRIBUTION.md). How many people bear a
  name is from the National Statistics Office of Mongolia
  ([1212.mn](https://www.1212.mn), CC BY 4.0).
- **Definitions** (`definitions/`): not part of the data. They are from
  [toli.query.mn](https://toli.query.mn), under
  [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/): credit
  it, share alike, no commercial use. The exports and downloads leave them out.
- **Code**: [MIT](LICENSE). The typefaces in `static/fonts/` have licences of their own:
  see [the note beside them](static/fonts/README.md).
- **Site**: toli.gege.mn, where anyone will be able to suggest a word or a fix
  and trusted editors decide. Coming soon.
- **Downloads**: monthly snapshots (JSONL, CSV, SQLite) will be served from the
  site. Until then, clone this repository or download it as a zip.

## The data

`data/words/<letter>.jsonl` holds one entry per line, sorted by script and then
by `id`, split by the first letter (`qa` holds both q- and k- words, `ga` both
γ- and g-, because each pair is one letter in the script). Words that share a
spelling are separate entries with their own numbers; an entry with several
Cyrillic headwords may still hold more than one word, and editors split those
as they review them. An entry with `names` is a proper name: its Cyrillic keeps
its capitals, and several Cyrillic spellings are ways to write the one name.

```jsonl
{
	"id": 3230,
	"lang": "mn",
	"bichig": "ᠡᠢᠮᠦ",
	"roman": "eimü",
	"cyrillic": [
		"ийм"
	],
	"kind": "stem",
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
| `kind`         | always    | `stem`, or `form` (an inflected or suffixed form).                                                |
| `pos`          | sometimes | Part of speech, only where known.                                                                 |
| `names`        | sometimes | What a proper name is the name of, below. An ordinary word or phrase has none.                    |
| `code`         | sometimes | A country's ISO 3166-1 code. Entries that share one name the same country.                        |
| `within`       | sometimes | On a place: the `id`s of the places it lies in; its own, if it names an aimag and a soum in it.   |
| `origin`       | sometimes | On a person's name: the languages it comes from (BCP 47; `trk` is Turkic).                        |
| `bearers`      | sometimes | On a person's name: how many people in Mongolia bear it.                                          |
| `status`       | always    | `verified`, `checked`, `unchecked` or `rejected`, below.                                          |
| `misspellings` | sometimes | Wrong spellings people type that should be corrected to this word.                                |
| `unstableN`    | sometimes | `true` when the word has a тогтворгүй н (an н that appears only before some endings).             |
| `variantOf`    | sometimes | On another right spelling of a word: the `id` of the entry of its leading spelling.               |
| `reviews`      | sometimes | The editors who confirmed it, or who rejected it, below.                                          |
| `replacedBy`   | sometimes | On a `rejected` entry: the `id` of the entry that replaced it.                                    |

`names` is a list of `person`, `country`, `capital`, `city`, `aimag`,
`district`, `soum`, `region`, `mountain`, `river`, `lake`, `place` and `body`
(a state body): several where one name is of several places, such as an aimag
and a soum.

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
with `; `. Unlike the JSONL files, the CSV and SQLite keep the invisible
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

Suggestions will go through the site, where every change is credited to the
person who made it and kept in each word's history. Until it opens, open an
issue with the word, the spelling you expect, and where you have seen it
written.
