# Definitions

What Mongolian words mean, in Mongolian: 30,901 definitions from toli.query.mn,
and those that people change or add on [toli.gege.mn](https://toli.gege.mn),
each tied to the entries of [`data/`](../data) it is of. They are a set of their
own: **not part of `data/`, and nearly all of them not under CC BY 4.0 and not
for commercial use**. The downloads of the word list leave them out.

## Whose they are

A definition's number, `n`, says whose it is.

Those up to 30901 are from [toli.query.mn](https://toli.query.mn), the online
dictionary that Л.Очирхуяг began and built, in its download of 26 April 2015. It
stands on Я.Цэвэл's «Монгол хэлний товч тайлбар толь», edited by
Х.Лувсанбалдан, and many volunteers typed it in, corrected it and added to it:
the site [thanks them by name](https://toli.query.mn/static/credits). Thirteen
definitions are credited there to the Twitter account `altai_s`. One that was
changed on toli.gege.mn is still that dictionary's.

Those from 100001 were written on toli.gege.mn, and are their writers'.

## Licences

**Up to 30901**, changed here or not:
[Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-nc-sa/3.0/),
whose full text is in [LICENSE](LICENSE). If you use them, credit
toli.query.mn, link to the licence and say what you changed; do not use them
commercially; and put what you make of them under the same licence. One that
stands in `changes.jsonl` was changed here, and its credit says so:

> toli.query.mn, changed by Gege Toli contributors, CC BY-NC-SA 3.0, https://github.com/gege-mn/gege-toli

**From 100001**: [CC BY 4.0](../data/LICENSE), as the word list, with the same
credit:

> Gege Toli contributors, CC BY 4.0, https://github.com/gege-mn/gege-toli

## What was changed

In `definitions.jsonl` the wording is the dictionary's own. Its HTML was taken
apart into the fields below; its abbreviations for kinds of words and uses were
written out as `tags`; its quotation marks, dashes and spaces were made alike;
words broken in scanning or typing were mended where it is plain what they were;
and what stood under another word was put back under its own. Each definition was
tied to the entries here. The spellings it gives in Mongolian script and Latin
letters are left out, as are its pictures and four entries that only repeated
their own word.

## The files

`definitions.jsonl` holds one definition per line, in the order of the Cyrillic
alphabet:

```json
{
	"n": 3322,
	"cyrillic": ["булаг"],
	"homonym": 1,
	"words": [16032],
	"senses": [
		{
			"text": "газар дороор оргилон гарах ус",
			"examples": ["булгийн хүйтэн усаар нүүрээ угаав"]
		},
		{
			"text": "эх үүсвэр",
			"tags": ["шилжсэн"],
			"phrases": [
				{ "text": "эх булаг" },
				{ "text": "эрдмийн эх булаг", "meaning": "эрдмийн эх, үүсвэр" }
			]
		}
	]
}
```

| field      |           |                                                                                 |
| ---------- | --------- | ------------------------------------------------------------------------------- |
| `n`        | always    | Its number in the set, which is its line.                                       |
| `cyrillic` | always    | The headword, then its other forms.                                             |
| `homonym`  | sometimes | Which of several words written alike it is: 1, 2, 3.                            |
| `words`    | always    | The `id`s of the entries in `data/words` it is of; empty when there is no such. |
| `senses`   | always    | The word's meanings in the dictionary's order.                                  |

A sense has its `text`, empty when it is only the phrases the word stands in,
and sometimes `tags` (`ургамал`, `хуучирсан`, `шилжсэн`), `examples` and
`phrases`. A phrase has its `text`, and sometimes its `meaning` and `examples`.

`changes.jsonl` holds what is changed and written on toli.gege.mn, and is there
once something is: every version, one per line, in the order they were made, and
only ever added to. The last line of a number is how that definition stands,
instead of its line in `definitions.jsonl`:

```json
{
	"event": 177305,
	"n": 3322,
	"version": 2,
	"writers": [12],
	"licence": "CC-BY-NC-SA-3.0",
	"words": [16032],
	"cyrillic": ["булаг"],
	"homonym": 1,
	"senses": [{ "text": "газар дороор оргилон гарах ус" }]
}
```

| field     |                                                                                                     |
| --------- | --------------------------------------------------------------------------------------------------- |
| `event`   | The event in `data/events` that made it, which has its SHA-256 and not its text.                    |
| `version` | Counted from 1. Version 1 of one of toli.query.mn's is its line in `definitions.jsonl`.             |
| `writers` | The contributors whose words it has, by their numbers in `data/contributors.jsonl`; empty for none. |
| `licence` | `CC-BY-NC-SA-3.0` up to number 30901, `CC-BY-4.0` from 100001.                                      |

The other fields are those of `definitions.jsonl`, but `words` has the entries
the definition was of at the time, and `cyrillic` of one written on toli.gege.mn
is as its entry has it, a name with its capital. A version that takes the
definition out has no `senses`, and the `writers` of the version before it.

`letters.json` tells words written alike in Cyrillic apart. `letters` gives, by
`n`, the letters of the word a definition is of, in a romanization that writes a
and e, the vowels o to ü, t and d, and q, k and g each as one letter. Two
spellings of it have a space between them; `null` stands where it is not known
which of the words a definition is of, and it goes to all of them. `names` gives
the few definitions that are of a place, by the place's name.

## Tying them to the entries

After any change to `data/words`, run

```sh
pnpm run definitions
```

It finds the entries of every definition in `definitions.jsonl` anew from its
`cyrillic`, `letters.json` and the word list, whatever numbers the entries have,
and rewrites `words` alone. One written on toli.gege.mn stays with the entry it
was written under. A definition is never tied to a `rejected` entry, nor to a
proper name unless `names` has it. One that `letters.json` leaves out stays with
the oldest entry of its Cyrillic spelling, and a new word written alike gets it
only once its letters are listed there.
