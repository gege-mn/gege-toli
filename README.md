# Gege Toli

An open dictionary of Mongol bichig, the traditional Mongolian script:
**53,599 words** with their Cyrillic spellings, romanization, review status and
the misspellings people commonly type. No definitions yet.

- **Data** (`data/`): [CC BY 4.0](data/LICENSE). Credit "Gege Toli contributors"
  and link here; see [ATTRIBUTION.md](ATTRIBUTION.md).
- **Code**: [MIT](LICENSE).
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
as they review them.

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
	"status": "ruled",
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
	"review": {
		"by": 1,
		"date": "2026-11-27",
		"basis": "reviewed"
	}
}
```

| field          |           |                                                                                       |
| -------------- | --------- | ------------------------------------------------------------------------------------- |
| `id`           | always    | The entry's permanent number. It never changes, whatever happens to the spelling.     |
| `lang`         | always    | The entry's language, `mn`. Each entry is one word in one language.                   |
| `bichig`       | always    | The word in Unicode Mongolian script (U+1800–18AF).                                   |
| `roman`        | always    | Its romanization.                                                                     |
| `cyrillic`     | always    | Cyrillic spellings, headword first. Several words can share one Cyrillic spelling.    |
| `kind`         | always    | `stem`, or `form` (an inflected or suffixed form).                                    |
| `pos`          | sometimes | Part of speech, only where known.                                                     |
| `status`       | always    | `ruled`, `proposed`, `unreviewed` or `rejected`, below.                               |
| `misspellings` | sometimes | Wrong spellings people type that should be corrected to this word.                    |
| `unstableN`    | sometimes | `true` when the word has a тогтворгүй н (an н that appears only before some endings). |
| `review`       | sometimes | Who reviewed it (a number in `data/contributors.jsonl`), when, and on what basis.     |
| `replacedBy`   | sometimes | On a `rejected` entry: the `id` of the entry that replaced it.                        |

A review's `basis` is `reviewed` when a person checked the word, or `rule` when
it was approved by a general rule rather than one by one.

### Status

| status       |  words | meaning                                                                                 |
| ------------ | -----: | --------------------------------------------------------------------------------------- |
| `ruled`      |    704 | Decided by an editor. Changes only by a newer ruling.                                   |
| `proposed`   |    186 | Checked by a person, not yet ruled.                                                     |
| `unreviewed` | 52,709 | Not yet checked by a person. Usually right; treat it as a good guess, not an authority. |
| `rejected`   |     44 | A spelling ruled wrong, kept so old links resolve; `replacedBy` says what replaced it.  |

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

### Invisible characters

Mongol bichig uses invisible characters: the free variation selectors FVS1–4
(U+180B–180D, U+180F) pick a letter's shape, and the vowel separator MVS
(U+180E) joins a suffix. In the files they are written as JSON escapes
(`\u180B`), so diffs stay readable; any JSON parser turns them back into the
characters. Never strip or normalize them: they are part of the spelling.

`pnpm run check:data` checks every line: its form, its spelling, its place and
order, and that every reference resolves. CI runs it on every change.

## Contributing

Suggestions will go through the site, where every change is credited to the
person who made it and kept in each word's history. Until it opens, open an
issue with the word, the spelling you expect, and where you have seen it
written.
