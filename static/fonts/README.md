# Fonts

Every face is served from here, not from a font service, so every visitor gets the
same shaping. Each has a licence of its own; the site's MIT licence is not theirs.

Bichig is set in one of four faces, as the reader chooses at the foot of a page
(`src/lib/shell/faces.ts`): Bulga unless they did.

## Bulga 1.000

`bulga-variable-1.000.woff2` is Bulga Variable by Thumbless Type
(https://fonts.thumblesstype.workers.dev/bulga), copied unchanged: one file with every
weight from 200 to 900, all of which take the same room. SIL Open Font License 1.1:
`OFL-Bulga.txt`. The rules that shape its letters come from mongfontbuilder, under the MIT
License: `NOTICE-Bulga.txt`.

It has every letter of Mongol bichig, those of loanwords too, the hyphen and nearly all the
punctuation. A word with a letter of another language (a dozen names) is set in Zuram whole
(`lacking` in `src/lib/shell/faces.ts`). It also has digits and Latin punctuation, which
`src/routes/layout.css` leaves to Commissioner, as in every other face.

## CMs Urga and CMs Ulaanbaatar

`gege-cms-urga-revived-1.0.2.woff2` and `gege-cms-ulaanbaatar-revived-1.0.2.woff2`
are the typefaces dEgi drew in 1998, among the best known in Mongolia, encoded anew
for Unicode: https://github.com/gege-mn/cms-revived, version 1.0.2, copied unchanged.

> Copyright © 1998 dEgi. Unicode rework © 2026 L'Atelier Gege LLC. Free of charge for
> personal use. Not to be sold without the permission of dEgi, the original author,
> which has not yet been obtained. No other rights in his work are granted.

They are used here on the good-faith terms of that project's notice, which stand until he
is reached: https://github.com/gege-mn/cms-revived/blob/main/NOTICE.md.

They are drawn small on their em, so `src/routes/layout.css` sets them at 130%, where
they stand as wide as the others. They have the letters of Mongol bichig and little else: a
word with a letter they lack (some fifty loanwords and names) is set in Zuram whole
(`lacking`).

## Zuram 1.000

`zuram-1.000.woff2` is Zuram Regular by Thumbless Type
(https://fonts.thumblesstype.workers.dev/zuram), copied unchanged, made from Noto Sans
Mongolian by the Noto Project Authors. SIL Open Font License 1.1: `OFL-Zuram.txt`.

It has every letter, so it stands behind the others. `zuram-marks-1.000.woff2` is a
part of it, the hyphen and the punctuation the CMs faces lack, so that a page with a
question mark does not fetch the whole face. It was cut from the file above:

    pyftsubset zuram-1.000.woff2 --layout-features='*' --flavor=woff2 \
      --unicodes=U+B7,U+1806,U+2014,U+2018-2019,U+201C-201D,U+2026,U+FF01,U+FF08-FF09,U+FF0C,U+FF1A-FF1B,U+FF1F \
      --output-file=zuram-marks-1.000.woff2

What no face is asked for: ASCII letters, digits, Cyrillic, «» or a hyphen of the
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
