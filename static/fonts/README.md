# Fonts

Every face is served from here, not from a font service, so every visitor gets the
same shaping. Each has a licence of its own; the site's MIT licence is not theirs.

Bichig is set in Bulga, or in Zuram if the reader chooses it at the foot of a page
(`src/lib/shell/faces.ts`).

## Bulga 1.000

`bulga-variable-1.000.woff2` is Bulga Variable by Thumbless Type
(https://fonts.thumblesstype.workers.dev/bulga), copied unchanged: one file with every
weight from 200 to 900, all of which take the same room. SIL Open Font License 1.1:
`OFL-Bulga.txt`. The rules that shape its letters come from mongfontbuilder, under the MIT
License: `NOTICE-Bulga.txt`.

It has every letter of Mongol bichig, those of loanwords too, the hyphen and nearly all the
punctuation. A word with a letter of another language (a dozen names) is set in Zuram whole
(`lacking` in `src/lib/shell/faces.ts`). It also has digits and Latin punctuation, which
`src/routes/layout.css` leaves to Commissioner.

## Zuram 1.000

`zuram-1.000.woff2` is Zuram Regular by Thumbless Type
(https://fonts.thumblesstype.workers.dev/zuram), copied unchanged, made from Noto Sans
Mongolian by the Noto Project Authors. SIL Open Font License 1.1: `OFL-Zuram.txt`.

It has every letter, so it stands behind Bulga.

What neither is asked for: ASCII letters, digits, Cyrillic, «» or a hyphen of the
keyboard's. A hyphen inside a bichig word is drawn as U+1806
(`src/lib/ui/Bichig.svelte`), quotation marks are 《》, and numbers are Commissioner's,
lying on their side as the words do.

## Commissioner 5.3.0

`commissioner-<subset>-5.3.0.woff2` are Commissioner by the Commissioner
Project Authors (https://github.com/kosbarts/Commissioner), the variable
weight axis in four subsets (latin, latin-ext, cyrillic, cyrillic-ext; Ө and
Ү are in cyrillic-ext, ₮ in latin-ext), copied unchanged from
`@fontsource-variable/commissioner` 5.3.0. SIL Open Font License 1.1:
`OFL-Commissioner.txt`.
The browser fetches only the subsets a page uses (`unicode-range` in
`src/routes/layout.css`).

Until they come, Arial, Roboto or Liberation Sans stands in, drawn in
Commissioner's proportions (`Commissioner Stand-in` in the same file), so that
nothing on the page moves when they do. Its numbers were measured on the texts of
`/about`; a new face needs its own.

## Replacing a file

Each file is cached for a year as immutable (`_headers` in the project root), which is why
the version is in its name. A new build gets a new name; update
`src/lib/shell/faces.ts`, `src/routes/layout.css` and this file. If the site's own face
changes, run `node scripts/letter-lengths.ts` and `pnpm run pictures` too.
