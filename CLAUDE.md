# gege-toli

The open dictionary of Mongol bichig: the data (`data/`, CC BY 4.0) and the
site toli.gege.mn (SvelteKit on Cloudflare, MIT). **This repository is
public**: nothing private goes in it, no email address (but toli@gege.mn, the
dictionary's own), secret, private repository's name or internal note.

`docs/architecture.md` is the contract: tables, event log, routes, roles,
layout. Read it before changing code, and change it with the code.

## Commands

`pnpm run check:data` · `pnpm run check` · `pnpm run lint` · `pnpm run test`
must all pass before anything is called done. `pnpm run format` writes the
house style. `pnpm run dev` runs the site against the local D1;
`pnpm run db:reset` rebuilds that database from `data/`, and `pnpm run db:owner`
gives contributor 1 the address in `TOLI_OWNER_EMAIL`. `pnpm run definitions`
ties `definitions/` to the entries again after any change to `data/words`. `pnpm run test:seed`
seeds all of `data/` into a test database, verifies its hash chain, then
exports it again and checks the words and contributors come back byte for
byte. `pnpm run gen` writes the Worker's binding types
(`worker-configuration.d.ts`) after a change to `wrangler.jsonc`; `check` and
`build` run it too.

## Rules

- **Invisible characters are never written raw**, in any file: FVS1–4, MVS,
  ZWJ, ZWNJ, NNBSP (U+180A–180F, U+200B–200D, U+202F). Write `\uXXXX` escapes
  or build them from code points. File-writing tools can turn a `\u` escape
  into the raw character: after writing a file that mentions one, run
  `pnpm run check:data`, which scans every text file git tracks or would
  track (by extension: code, JSON, Markdown, HTML, CSS, SQL, YAML, text; not
  `_headers` or extensionless dotfiles).
- **Compare in script, never in romanization.** γ/g and q/k are one letter
  each: `toScript(a) === toScript(b)`.
- **`data/` is written by tools only**: the site's export, or a script that
  writes the canonical form. Never by hand.
- **The data names no tool, converter or source**, and carries no notes. It is
  the words, their reviews, and the contributors.
- **An entry says what it is** (`kind`), its parts of speech (`pos`) and, a proper
  name, what it names (`names`: `src/lib/names.ts`). What is in doubt is left out.
- **Every change to an entry is an event** (`src/lib/server/events.ts`); no
  code writes `words` without one.
- **`status` follows from `reviews`**: one editor's confirmation makes an entry
  `checked`, three make it `verified`. One that somebody else has confirmed
  changes only with a second editor's agreement, unless the owner does it.
- **Bichig interface text is written as romanization** and turned into script
  by the build; the owner reviews it before it ships.
- pnpm only. Commit the lockfile with any dependency change.
