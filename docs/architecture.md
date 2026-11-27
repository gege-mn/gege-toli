# Architecture

Gege Toli is one SvelteKit app on Cloudflare Workers, with its master data in
Cloudflare D1. People edit through the site; the repository's `data/` is a
mirror that the site exports every night and a GitHub Action commits. This
document is the contract the code is built to: the tables, the event log, the
routes, the roles and the module boundaries. Change it in the same commit as
any code that departs from it.

## Stack

- SvelteKit 3, Svelte 5 (runes), TypeScript, Tailwind 4, Vite 8.
- `@sveltejs/adapter-cloudflare` (Workers). A small entry in `worker/` wraps
  SvelteKit's worker to add the `scheduled` handler for cron.
- D1 binding `DB`; R2 binding `FILES` (bucket `gege-toli`); secrets
  `RAY_API_KEY`, `TURNSTILE_SECRET`; vars `ORIGIN`, `TURNSTILE_SITE_KEY`,
  `MAIL_FROM`.
- Paraglide 2 for interface strings. `@gege-mn/mongol-bichig` (romanization ↔
  script), `@gege-mn/gege-linter` (checks submitted bichig),
  `@gege-mn/gege-converter` (drafts a bichig spelling from Cyrillic for
  contributors to correct), `@gege-mn/typepad` (bichig keyboard input),
  `@gege-mn/vertical-ui` (vertical layout primitives), `@gege-mn/ray` (email),
  `@simplewebauthn/server` and `@simplewebauthn/browser` (passkeys).

## Languages and addresses

Three interface languages; the mode follows the language.

| locale    | prefix | mode                                          |
| --------- | ------ | --------------------------------------------- |
| `mn-Mong` | none   | vertical: bichig columns on a sideways canvas |
| `mn-MN`   | `/mn`  | horizontal, Cyrillic                          |
| `en`      | `/en`  | horizontal, English                           |

A first visit opens in bichig; another language is offered, never forced, and a
choice is remembered in a cookie. `reroute` maps `/en/w/5` to the route
`/w/5`. Pages are listed below without their prefix.

- The locale is read from the prefix by a custom Paraglide strategy
  (`src/lib/shell/locale.ts`: `PREFIX`, `localize`, `delocalize`); every
  internal link is `localize(path)`. `hooks.server.ts` writes `lang`, `dir`
  and `data-mode` on `<html>` before the first paint.
- The cookie `toli-locale` (a year, written in the browser by the language
  menu and the offer) is the only thing that moves a visitor: a `GET` of a
  document at an unprefixed address is sent (307, `vary: cookie`) to the same
  page in the remembered language. A prefixed address is always shown as
  asked, and `Accept-Language` never moves anyone.
- The offer (`LanguageOffer.svelte`) is decided in the browser from
  `navigator.languages`, on bichig pages only, while nothing is remembered;
  saying no remembers bichig.
- Paths that are not localized have no prefixed address: `/en/data/head.json`
  is a 404.

### Pages

| route                     | who       | what                                                                    |
| ------------------------- | --------- | ----------------------------------------------------------------------- |
| `/`                       | everyone  | search, counts, recent changes                                          |
| `/search?q=`              | everyone  | results for Cyrillic, romanization, Latin-typed Cyrillic or bichig      |
| `/s/[spelling]`           | everyone  | one entry → redirect to it; several → "which one?" list                 |
| `/w/[id]`                 | everyone  | an entry; a `rejected` one shows and links its replacement              |
| `/w/[id]/history`         | everyone  | every event of the entry, newest first, with hashes                     |
| `/w/[id]/suggest`         | signed in | suggest a change to the entry                                           |
| `/w/[id]/split`           | editor    | split an entry that holds several words                                 |
| `/new`                    | signed in | suggest a new entry                                                     |
| `/suggestions`            | everyone  | open and recent suggestions                                             |
| `/suggestions/[n]`        | everyone  | one suggestion: the change as a diff, votes, comments, the decision     |
| `/review`                 | reviewer+ | the queue: open, proposed, may-be-several-words, awaiting second editor |
| `/changes`                | everyone  | recent events; `/changes.atom` the same as a feed                       |
| `/log`, `/log/[n]`        | everyone  | the event log with its hash chain                                       |
| `/contributors`, `/u/[n]` | everyone  | contributors; one contributor's work and role history                   |
| `/download`               | everyone  | monthly snapshots and today's export                                    |
| `/about`, `/policy`       | everyone  | how the dictionary works; the editorial policy                          |
| `/terms`, `/privacy`      | everyone  | terms of contribution; privacy                                          |
| `/signin`, `/signin/sent` | everyone  | ask for a sign-in link                                                  |
| `/auth/verify?token=`     | everyone  | the link's target: opens a session                                      |
| `/account/setup`          | signed in | first visit: name (bichig required), terms                              |
| `/account`                | signed in | name, how it is shown, passkeys, sign out                               |
| `/admin`                  | editor+   | people and roles, promotion candidates, rollback                        |

### Not localized

| path                          | what                                                      |
| ----------------------------- | --------------------------------------------------------- |
| `/data/words/[shard].jsonl`   | last night's export, from R2                              |
| `/data/contributors.jsonl`    | last night's contributors                                 |
| `/data/events/[month].jsonl`  | last night's event log, one file per month                |
| `/data/head.json`             | `{ event, hash, at, words, contributors }` of that export |
| `/dl/[...path]`               | monthly snapshots from R2, `manifest.json` lists them     |
| `/sitemap.xml`, `/robots.txt` |                                                           |

## Data

### The entry

An entry is one word in one language, keyed by a permanent number. Its public
form is `Word` in `src/lib/words.ts` (the repository's `data/words` format),
and that exact JSON is what the database keeps as `words.doc`, what history
events carry, and what the export writes. Words that share a spelling are
separate entries. An entry with more than one Cyrillic headword may hold
several words (`needs_split`); editors split it.

### Tables

Migrations live in `migrations/`, one file per area, applied in order.

`0001_words.sql`, owned by the data layer:

```sql
CREATE TABLE words (
  id          INTEGER PRIMARY KEY,          -- the permanent number
  doc         TEXT NOT NULL,                -- JSON.stringify(Word), canonical field order
  bichig      TEXT NOT NULL,
  status      TEXT NOT NULL,                -- ruled | proposed | unreviewed | rejected
  needs_split INTEGER NOT NULL DEFAULT 0,   -- 1 when it has several Cyrillic headwords and is not ruled
  version     INTEGER NOT NULL DEFAULT 1,   -- bumped on every change; optimistic locking
  last_event  INTEGER NOT NULL,             -- events.id of its latest change
  updated_at  TEXT NOT NULL
);
CREATE INDEX words_bichig ON words (bichig, id);
CREATE INDEX words_status ON words (status);

CREATE TABLE search_keys (                   -- folded keys, see "Search"
  key     TEXT NOT NULL,
  word_id INTEGER NOT NULL,
  rank    INTEGER NOT NULL,                  -- lower is a better match
  PRIMARY KEY (key, word_id, rank)
) WITHOUT ROWID;
CREATE INDEX search_keys_word ON search_keys (word_id);

CREATE VIRTUAL TABLE search_text USING fts5 (word_id UNINDEXED, text, tokenize = 'trigram');

CREATE TABLE events (
  id            INTEGER PRIMARY KEY,
  at            TEXT NOT NULL,               -- ISO 8601 UTC, ms precision
  actor         INTEGER NOT NULL,            -- users.id
  type          TEXT NOT NULL,
  word_id       INTEGER,
  suggestion_id INTEGER,
  subject       INTEGER,                     -- a user an event is about (roles)
  data          TEXT NOT NULL,               -- JSON, by type
  reason        TEXT,
  prev_hash     TEXT NOT NULL UNIQUE,        -- one successor per hash: the chain cannot fork
  hash          TEXT NOT NULL UNIQUE
);
CREATE INDEX events_word ON events (word_id, id);
CREATE INDEX events_actor ON events (actor, id);
CREATE INDEX events_suggestion ON events (suggestion_id, id);
```

`0002_people.sql`, owned by auth:

```sql
CREATE TABLE users (
  id         INTEGER PRIMARY KEY,            -- the contributor number, from 1
  email      TEXT UNIQUE,                    -- lowercased; never public
  role       TEXT NOT NULL DEFAULT 'contributor', -- contributor | reviewer | editor | owner
  name       TEXT,                           -- JSON: Contributor['name'] (src/lib/contributors.ts)
  display    TEXT NOT NULL DEFAULT 'named',  -- named | numbered
  verified   TEXT,                           -- when an editor checked their legal name, and who: JSON
  terms_at   TEXT,
  created_at TEXT NOT NULL,
  blocked_at TEXT,
  blocked_reason TEXT
);
CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,              -- SHA-256 of the cookie's token, hex
  user_id     INTEGER NOT NULL,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  seen_at     TEXT NOT NULL,
  passkey_at  TEXT                           -- last passkey check in this session
);
CREATE TABLE login_tokens (
  id         TEXT PRIMARY KEY,               -- SHA-256 of the emailed token, hex
  email      TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,                  -- 15 minutes
  used_at    TEXT
);
CREATE TABLE passkeys (
  id          TEXT PRIMARY KEY,              -- credential id, base64url
  user_id     INTEGER NOT NULL,
  public_key  TEXT NOT NULL,                 -- base64url
  counter     INTEGER NOT NULL,
  transports  TEXT,                          -- JSON array
  name        TEXT,
  created_at  TEXT NOT NULL,
  used_at     TEXT
);
CREATE TABLE challenges (
  id         TEXT PRIMARY KEY,               -- random, in a short-lived cookie
  user_id    INTEGER,
  challenge  TEXT NOT NULL,
  purpose    TEXT NOT NULL,                  -- register | authenticate
  expires_at TEXT NOT NULL
);
CREATE TABLE limits (                        -- fixed-window rate limits
  key        TEXT PRIMARY KEY,               -- e.g. 'signin:ip:1.2.3.4:2026-11-28T10'
  count      INTEGER NOT NULL,
  expires_at TEXT NOT NULL
);
```

`0003_editorial.sql`, owned by the editorial domain:

```sql
CREATE TABLE suggestions (
  id           INTEGER PRIMARY KEY,
  word_id      INTEGER,                      -- NULL for a new entry
  kind         TEXT NOT NULL,                -- new | edit
  actor        INTEGER NOT NULL,
  base_version INTEGER,                      -- words.version it was written against
  proposal     TEXT NOT NULL,                -- JSON: the proposed Word, without id, status and review
  evidence     TEXT,                         -- where the spelling is attested
  comment      TEXT,
  state        TEXT NOT NULL DEFAULT 'open', -- open | proposed | accepted | rejected | withdrawn
  reason_code  TEXT,                         -- on rejection, from a fixed list
  decided_by   INTEGER,
  decided_at   TEXT,
  decision     TEXT,                         -- the decider's words
  second_by    INTEGER,                      -- the second editor, for changes to ruled entries
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX suggestions_state ON suggestions (state, created_at);
CREATE INDEX suggestions_word ON suggestions (word_id, created_at);
CREATE INDEX suggestions_actor ON suggestions (actor, created_at);
CREATE TABLE votes (
  suggestion_id INTEGER NOT NULL,
  actor         INTEGER NOT NULL,
  value         INTEGER NOT NULL CHECK (value IN (-1, 1)),
  created_at    TEXT NOT NULL,
  PRIMARY KEY (suggestion_id, actor)
) WITHOUT ROWID;
CREATE TABLE comments (
  id            INTEGER PRIMARY KEY,
  suggestion_id INTEGER NOT NULL,
  actor         INTEGER NOT NULL,
  body          TEXT NOT NULL,
  created_at    TEXT NOT NULL,
  hidden_at     TEXT,
  hidden_by     INTEGER
);
CREATE INDEX comments_suggestion ON comments (suggestion_id, id);
```

### The event log

Every public change is an event, appended and never updated or deleted. The
log is a hash chain: each event's `hash` is the SHA-256 (hex) of

```
prev_hash \n id \n at \n actor \n type \n word_id \n suggestion_id \n subject \n data \n reason
```

with absent values as empty strings. The first event's `prev_hash` is 64 zeros.
Appending reads the last hash and inserts with it in one `batch`; because
`prev_hash` is unique, a concurrent append fails and is retried, so the chain
never forks. `src/lib/server/events.ts` is the only code that writes events.

| type                  | word  | data                                                     |
| --------------------- | ----- | -------------------------------------------------------- |
| `word.import`         | yes   | `{ doc }`: the entry as imported                         |
| `word.create`         | yes   | `{ doc }`                                                |
| `word.edit`           | yes   | `{ doc, version }`: the entry after the change           |
| `word.split`          | yes   | `{ doc, into: id }`: this entry after, and the new one   |
| `suggestion.open`     | maybe | `{ kind, proposal }`                                     |
| `suggestion.propose`  | maybe | `{}`                                                     |
| `suggestion.accept`   | maybe | `{ second? }`                                            |
| `suggestion.reject`   | maybe | `{ code }`                                               |
| `suggestion.withdraw` | maybe | `{}`                                                     |
| `role.change`         | no    | `{ from, to }`, `subject` is the person                  |
| `rollback`            | no    | `{ of: actor, from, to, events: [ids], skipped: [ids] }` |

The seed imports every entry of `data/words` as a `word.import` event by
contributor 1 at `2026-11-27T00:00:00.000Z`, in file order, so anyone can
rebuild the first 53,643 hashes from the repository and check them.

Votes and comments are public but are opinions, not changes; they are not in
the chain.

## Roles

| can                                                                     | contributor | reviewer | editor | owner |
| ----------------------------------------------------------------------- | :---------: | :------: | :----: | :---: |
| suggest a change or a new entry, vote, comment                          |      ✓      |    ✓     |   ✓    |   ✓   |
| withdraw their own open suggestion                                      |      ✓      |    ✓     |   ✓    |   ✓   |
| mark a suggestion `proposed`; reject spam or duplicates; hide a comment |             |    ✓     |   ✓    |   ✓   |
| accept or reject any suggestion; edit, rule, reject or split an entry   |             |          |   ✓    |   ✓   |
| roll back a person's changes over a time window                         |             |          |   ✓    |   ✓   |
| promote a contributor to reviewer                                       |             |          |   ✓    |   ✓   |
| make an editor (with a second editor), demote, block                    |             |          |   ✓    |   ✓   |
| anything, alone                                                         |             |          |        |   ✓   |

- An entry that is `ruled` changes only when a second editor agrees
  (`second_by`), unless the owner does it.
- Editor actions need a passkey check in the session within the last 12 hours.
- Promotion to reviewer becomes possible at 50 accepted suggestions, 90 % of
  decided ones accepted, 30 days since the first; to editor at 180 days as
  reviewer and a checked legal name. The numbers live in
  `src/lib/server/policy.ts`.
- Every rejection carries a reason code and may carry words; the contributor
  sees both.

## Accounts

- Sign-in is a link by email: a 32-byte token, kept only as its SHA-256, good
  for 15 minutes and once. In development the link is printed in the terminal
  instead of mailed. Turnstile guards the form; requests are rate-limited per
  address and per IP.
- A session is a 32-byte token in the cookie `toli-session` (`HttpOnly`,
  `Secure`, `SameSite=Lax`, 30 days, renewed on use), kept as its SHA-256.
- A new person sets their name first: bichig required, Cyrillic and Latin
  optional, given name, optional middle name, a father's or a family name or
  both. They accept the terms: contributions are licensed CC BY 4.0, which
  cannot be withdrawn; their name can be shown or replaced by their number
  (`display`), and that choice can be changed back.
- Editors and the owner register a passkey and confirm it before editor
  actions.
- The owner is contributor 1. `pnpm run db:owner` gives the address in
  `TOLI_OWNER_EMAIL` (`.dev.vars`, never committed) to contributor 1.

## Search

`src/lib/search/fold.ts` turns text into keys. A query is folded the same
ways and matched against `search_keys` exactly, then by prefix, then
(three characters or more) through `search_text`. Ranks, best first: Cyrillic
headword; other Cyrillic spelling; bichig; romanization; misspelling (shown as
"did you mean"); loose Cyrillic (ө→о, ү→у, й→и, ъ and ь dropped). Romanization
folds γ→g, q→k, ǰ→j, č→c, š→s, ö→o, ü→u and drops FVS digits and hyphens;
bichig folds away FVS, MVS and NNBSP. Latin typed for Cyrillic ("baatar") is
transliterated to Cyrillic first. Ties go to `ruled`, then `proposed`, then
the rest.

## Export and snapshots

- Nightly, 03:00 UTC: the cron handler writes `export/` in R2 from D1 with
  paged queries (`wrangler d1 export` refuses databases with FTS5 tables):
  `words/<shard>.jsonl`, `contributors.jsonl`, `events/<YYYY-MM>.jsonl`,
  `head.json`. Each file is in the repository's canonical form, so the
  repository's `check:data` passes on it.
- Contributors: `{ "id", "name" }` for those shown by name, `{ "id" }` for
  those shown by number; never an email.
- Monthly, on the 1st: `snapshots/<YYYY-MM>/gege-toli-<YYYY-MM-DD>.jsonl.gz`,
  `.csv.gz`, `.sqlite.gz`, `SHA256SUMS`, and `snapshots/manifest.json`.
- `.github/workflows/sync.yml` runs at 03:30 UTC: if `/data/head.json` moved,
  it downloads the export into `data/`, runs `check:data`, and commits.

## Interface

- **Two shells.** The root layout picks `VerticalShell` (bichig: a rail down
  the left edge with the mark, the site's name, the places as icons named in
  bichig beside them, the language and the account; the page on a canvas that
  scrolls sideways, `canvas.ts` mapping the wheel and keys onto it; the footer
  at the canvas's far right end) or `HorizontalShell` (the `TopBar` and an
  ordinary page). The places are listed once, in `src/lib/shell/nav.ts`.
- **One component per page, laid out by mode** (`isVertical()`): pages build
  from `src/lib/ui`, whose components lay themselves out in either mode.
- **Words.** Components take a `Label`: a parameterless Paraglide message
  (`label={m.close}`), `say(m.key, inputs)` for one with inputs, or a string of
  data. On the bichig site every word shown is bichig, `aria-hidden`, with its
  Cyrillic twin for screen readers (`Text.svelte`, `Bichig.svelte`); accessible
  names (`spoken()`) are Cyrillic there, and there are no tooltips over bichig.
- **Bichig interface text** is romanization in `src/lib/shell/text.ts`;
  `pnpm run messages` (run by `dev`, `build`, `check`, `test`) writes it into
  `messages/mn-Mong.json`, invisible characters as `\uXXXX`, and keeps that
  file's hand-written `seo...` keys, which are Cyrillic and Latin. `pnpm run
draft 'Кирилл'` drafts the romanization from the converter and the
  dictionary. The other languages are `messages/mn-MN.json` and
  `messages/en.json`, with every key, plus the offer's.
- **Look.** Tokens are in `src/routes/layout.css` (`@theme static`): paper,
  ink, the violet accent, a night palette that follows the system, one
  hairline, no shadows. Commissioner across, Noto Sans Mongolian 3.103 for the
  script, both self-hosted in `static/fonts/` (`README.md` there). Review
  status: ruled green and filled, proposed blue, unreviewed grey and dashed,
  rejected red and outlined, each with its own icon.

## Code layout

| path                                  | what                                                                                            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `src/lib/words.ts`, `contributors.ts` | the public formats and their checks                                                             |
| `src/lib/server/db.ts`                | D1 helpers: typed queries, batches, paging                                                      |
| `src/lib/server/events.ts`            | the event log: append, read, verify the chain                                                   |
| `src/lib/server/entries.ts`           | read and change entries; every change goes through events                                       |
| `src/lib/server/auth/`                | tokens, sessions, passkeys, mail, Turnstile, rate limits                                        |
| `src/lib/server/policy.ts`            | roles, what each may do, promotion thresholds                                                   |
| `src/lib/server/editorial/`           | suggestions, votes, comments, decisions, roles, rollback                                        |
| `src/lib/server/export/`              | the nightly export and monthly snapshots                                                        |
| `src/lib/search/`                     | folding (shared with the browser) and `server.ts` queries                                       |
| `src/lib/shell/`                      | locales, the two shells, the rail and top bar, language menu and offer, bichig text             |
| `src/lib/ui/`                         | components, each laid out in either mode                                                        |
| `src/lib/testing/`                    | test helpers: `renderIn(locale, Component, props, page)`                                        |
| `src/lib/content/`                    | long texts: about, policy, terms, privacy, per language                                         |
| `src/routes/`                         | pages, thin: they load through `src/lib/server` and render                                      |
| `worker/`                             | the Worker entry: SvelteKit's fetch plus `scheduled`                                            |
| `scripts/`                            | `check-data.ts`, `seed.ts`, `owner.ts`, `bichig-messages.ts`, `draft-bichig.ts`, `paraglide.js` |
| `migrations/`                         | D1 migrations                                                                                   |

Server modules take the `D1Database` (and other bindings) as arguments, so
tests can pass a local one; routes get them from `platform.env`.

Tooling notes:

- `_headers` (long cache for `/fonts/*`) sits in the project root, not
  `static/`: the Cloudflare adapter refuses it there.
- `tsconfig.json` has `checkJs: false`, because Paraglide's compiled JS in
  `src/lib/paraglide/` (generated, ignored) does not type-check against the
  Workers `Request` types.
- ESLint's `svelte/no-navigation-without-resolve` ignores links: every link is
  built by `localize()`, there is no base path, and `resolve()` accepts only
  routes that exist.

## Testing

No browser runs in tests for now. Vitest only:

- Pure modules (folding, formats, policy, hashing, export rendering) are unit
  tested.
- Server modules run against a real local D1 from `getPlatformProxy`
  (`src/lib/server/test/db.ts` gives each test file a fresh, migrated
  database).
- Pages are tested by calling their `load` and actions with that database,
  and components by rendering with `svelte/server`. `renderIn` from
  `src/lib/testing/render.ts` renders in a language with the page state the
  shell reads from `$app/state`.
