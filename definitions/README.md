# Definitions

What Mongolian words mean, in Mongolian: 30,901 definitions, each tied to the
entries of [`data/`](../data) it is of. They are a set of their own with a
licence of its own: **not part of `data/`, not under CC BY 4.0, and not for
commercial use**. The exports and downloads of the word list leave them out.

## Whose they are

They are from [toli.query.mn](https://toli.query.mn), the online dictionary
that Л.Очирхуяг began and built, in its download of 26 April 2015. It stands on
Я.Цэвэл's «Монгол хэлний товч тайлбар толь», edited by Х.Лувсанбалдан, and many
volunteers typed it in, corrected it and added to it: the site
[thanks them by name](https://toli.query.mn/static/credits). Thirteen
definitions are credited there to the Twitter account `altai_s`.

## Licence

[Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-nc-sa/3.0/),
whose full text is in [LICENSE](LICENSE). If you use these files, credit
toli.query.mn, link to the licence and say what you changed; do not use them
commercially; and put what you make of them under the same licence.

## What was changed

The wording is the dictionary's own. Its HTML was taken apart into the fields
below; its abbreviations for kinds of words and uses were written out as
`tags`; its quotation marks, dashes and spaces were made alike; words broken
in scanning or typing were mended where it is plain what they were; and what
stood under another word was put back under its own. Each definition was tied
to the entries here. The spellings it gives in Mongolian script and Latin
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

It finds every definition's entries anew from its `cyrillic`, `letters.json` and
the word list, whatever numbers the entries have, and rewrites `words` alone. A
definition is never tied to a `rejected` entry, nor to a proper name unless
`names` has it. One that `letters.json` leaves out stays with the oldest entry
of its Cyrillic spelling, and a new word written alike gets it only once its
letters are listed there.
