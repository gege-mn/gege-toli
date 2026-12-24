# Fonts

Both faces are under the SIL Open Font License 1.1 and are served from here,
not from a font service, so every visitor gets the same shaping.

## Noto Sans Mongolian 3.103

`noto-sans-mongolian-3.103.woff2` is Noto Sans Mongolian 3.103 by the Noto
Project Authors (https://github.com/notofonts/mongolian), upstream's `hinted`
build with unreachable glyphs dropped. Licence: `OFL-Noto-Sans-Mongolian.txt`.

It is pinned on purpose: system copies are older (3.002) and shape
differently, and the full and Google Fonts builds have no vertical metrics, so
marks set upright in a column get no box of their own. Keep upstream's family
name (`Noto Sans Mongolian`): the `@font-face` rule then hides any installed
copy of the same name.

What the face does not have: no ASCII, digits, Cyrillic, «» or hyphen. A
hyphen inside a bichig word is drawn as U+1806 (`src/lib/ui/Bichig.svelte`),
quotation marks are 《》, and numbers are Commissioner's, lying on their side as
the words do.

## Commissioner 5.3.0

`commissioner-<subset>-5.3.0.woff2` are Commissioner by the Commissioner
Project Authors (https://github.com/kosbarts/Commissioner), the variable
weight axis in four subsets (latin, latin-ext, cyrillic, cyrillic-ext; Ө and
Ү are in cyrillic-ext, ₮ in latin-ext), copied unchanged from
`@fontsource-variable/commissioner` 5.3.0. Licence: `OFL-Commissioner.txt`.
The browser fetches only the subsets a page uses (`unicode-range` in
`src/routes/layout.css`).

Until they come, Arial, Roboto or Liberation Sans stands in, drawn in
Commissioner's proportions (`Commissioner Stand-in` in the same file), so that
nothing on the page moves when they do. Its numbers were measured on the texts of
`/about`; a new face needs its own.

## Replacing a file

Each file is cached for a year as immutable (`_headers` in the project root), which is why
the version is in its name. A new build gets a new name; update
`src/app.html` (the preload), `src/routes/layout.css` and this file.
