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
  SvelteKit's worker to add the `scheduled` handler for cron; it is
  `wrangler.jsonc`'s `main`, which wrangler bundles with the adapter's output.
  The adapter deletes and rewrites whatever file `main` names, so it is handed
  `.wrangler.sveltekit.jsonc`, a copy `vite.config.ts` writes with `main` set
  to the adapter's own `.svelte-kit/cloudflare/_worker.js`. TypeScript reads
  `worker/sveltekit.d.ts` for that built file.
- D1 binding `DB`; R2 binding `FILES` (bucket `gege-toli`, which has no public
  address and must be given none: the Worker serves `export/`, `snapshots/` and
  `cards/` to everyone and `proofs/` to editors alone, see "A checked name");
  secrets
  `RAY_API_KEY`, `RAY_EMAIL_CHANNEL_ID` (the Ray email channel config the sign-in
  link goes out through; Ray needs one on every send) and `TURNSTILE_SECRET`
  (declared in `wrangler.jsonc`, set locally in `.dev.vars`, see
  `.dev.vars.example`); vars `ORIGIN`, `TURNSTILE_SITE_KEY`, `MAIL_FROM`.
  `wrangler.jsonc` holds
  the production values (`ORIGIN` `https://toli.gege.mn`; the Turnstile site
  key; `MAIL_FROM` empty, the channel's own sender), the account and the custom
  domain; `workers_dev` and `preview_urls` are off, so the site has no address
  but its own. A deploy is `pnpm run build && pnpm wrangler deploy`, after
  `pnpm wrangler d1 migrations apply DB --remote` when there is a new migration.
- **The D1 database is in Asia Pacific**, made with
  `pnpm wrangler d1 create gege-toli --location apac`, its id in
  `wrangler.jsonc`. Visitors in Mongolia reach Cloudflare through Hong Kong.
  Without the hint the database lands near whoever ran the command, and a
  database cannot be moved afterwards: only made again, filled and swapped in.
  Far from Hong Kong, a page that asks several things waits for each of them
  across continents. `pnpm wrangler d1 info gege-toli` says where it is, to be checked before
  `seed.ts --remote` fills it. No `--jurisdiction`: that would overrule the
  location.

### Development and production

- `.dev.vars` (copied from `.dev.vars.example`, never committed) overrides the
  vars on this machine for `pnpm run dev` (the adapter's platform proxy reads
  it) and `pnpm run preview` (`wrangler dev`), with `ORIGIN`
  `http://localhost:5173`. `preview` serves on 4173 and passes
  `--var ORIGIN:http://localhost:4173`, so its links, passkeys, sitemap,
  robots.txt and feed name the port it is on. Every `wrangler dev` here takes
  `--infer-origin-from-routes=false`: without it each request comes to the site
  as one to toli.gege.mn (`routes`), which it redirects to localhost for ever.
- Development is `ORIGIN` being plain http on localhost (`isDevelopment` in
  `auth/origin.ts`). It alone gives Turnstile's test keys (and skips the
  hostname check), prints sign-in links and passkey notices in the terminal
  instead of mailing them, and sets cookies without `Secure` and without the
  `__Host-` prefix.
- `hooks.server.ts` refuses every request whose host is not `ORIGIN`'s: a
  `GET` or `HEAD` is sent (308) to the same path and query on `ORIGIN`, any
  other method gets 421. So a deployed site, which is reached only as
  toli.gege.mn, cannot run as development: given a local `ORIGIN` by mistake
  it would answer nothing. On localhost without `.dev.vars` (so with the
  production `ORIGIN`) it answers 500, saying to copy `.dev.vars.example`.
- Security headers. Pages carry the Content-Security-Policy SvelteKit writes
  (`csp` in `vite.config.ts`, a nonce for its own inline scripts on every
  render): `default-src 'self'`, scripts from the site and Turnstile's
  origin, frames from Turnstile only, inline styles (Svelte writes `style`
  attributes), images from the site and `data:`, `object-src 'none'`,
  `base-uri` and `form-action` `'self'`, `frame-ancestors 'none'`.
  Turnstile is allowed on every page, not only `/signin`: after client-side
  navigation a page keeps the policy of the page the visit began on. The JSON-LD
  blocks are data, which the policy does not run. Every answer also carries
  (`securityHeaders` in `src/lib/server/headers.ts`, added in the hook unless
  the route set its own) `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  a `Permissions-Policy` turning off camera, microphone, geolocation, payment,
  USB, serial, Bluetooth and topics, and, but in development,
  `Strict-Transport-Security: max-age=31536000` (no `includeSubDomains`: other
  hosts under gege.mn are not this site's to bind).
- Tests pass their own `ORIGIN` in `platform.env` (route tests
  `http://localhost:5173`, page and hook tests `https://toli.gege.mn`), so they
  run the same with or without a `.dev.vars`. The scripts (`seed.ts`,
  `owner.ts`, `owner-recover.ts`, `export-local.ts`) read no `ORIGIN`.
- Paraglide 2 for interface strings. `@gege-mn/mongol-bichig` (romanization ↔
  script), `@gege-mn/gege-linter` (checks submitted bichig),
  `@gege-mn/gege-converter` (drafts a bichig spelling from Cyrillic for
  contributors to correct), `@gege-mn/typepad` (bichig keyboard input),
  `@gege-mn/vertical-ui` (vertical layout primitives), `@gege-mn/ray` (email),
  `@simplewebauthn/server` and `@simplewebauthn/browser` (passkeys).

## Languages and addresses

Three interface languages; the mode follows the language.

| locale    | prefix | mode                                               |
| --------- | ------ | -------------------------------------------------- |
| `mn-Mong` | none   | vertical: bichig in columns, the page scrolls down |
| `mn-MN`   | `/mn`  | horizontal, Cyrillic                               |
| `en`      | `/en`  | horizontal, English                                |

A first visit opens in bichig; another language is offered, never forced, and a
choice is remembered in a cookie. `reroute` maps `/en/w/5` to the route
`/w/5`. Pages are listed below without their prefix.

- The locale is read from the prefix by a custom Paraglide strategy
  (`src/lib/shell/locale.ts`: `PREFIX`, `localize`, `delocalize`); every
  internal link is `localize(path)`, and a server redirect keeps the
  request's language with `localizeAt(event.url, path)`. `hooks.server.ts` writes `lang`, `dir`
  and `data-mode` on `<html>` before the first paint.
- The cookie `toli-face` is the typeface the reader chose for the script (the look, below);
  `data-face` on `<html>` is set from it before the first paint, and the face preloaded.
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

| route                     | who       | what                                                                                                          |
| ------------------------- | --------- | ------------------------------------------------------------------------------------------------------------- |
| `/`                       | everyone  | the word of the day on its shelf, and the ways into the parts of the dictionary                               |
| `/search?q=`              | everyone  | results for Cyrillic, romanization, Latin-typed Cyrillic or bichig; `&in=people` in one set                   |
| `/names`                  | everyone  | the proper names by what they name, each kind with how many there are                                         |
| `/names/[of]`             | everyone  | the names of one kind of thing (`person`, `river`, `body` …); `?letter=Б` those of a letter                   |
| `/kinds/[kind]`           | everyone  | the paired words, idioms or proverbs (`pair`, `idiom`, `proverb`), a letter at a time                         |
| `/abbreviations`          | everyone  | abbreviations, each with what it stands for                                                                   |
| `/s/[spelling]`           | everyone  | one entry → redirect to it; several → "which one?" list                                                       |
| `/w/[id]`                 | everyone  | an entry on its shelf, in tabs (`?tab=`) if it has much to say; a `rejected` one points to its replacement    |
| `/w/[id]/history`         | everyone  | every event of the entry, newest first, in plain words; hashes are in `/log/[n]`                              |
| `/w/[id]/suggest`         | signed in | suggest a change to the entry                                                                                 |
| `/w/[id]/meaning`         | signed in | add a meaning to the entry, or with `?n=` change or take out that definition of it                            |
| `/w/[id]/split`           | editor    | split an entry that holds several words; `/w/[id]` links it for editors and the owner                         |
| `/new`                    | signed in | suggest a new entry                                                                                           |
| `/suggestions`            | everyone  | suggestions by their state, the newest first; `?entry=` and `?person=` those of one                           |
| `/suggestions/[n]`        | everyone  | one suggestion: what it proposes, the decision, votes, comments, its events                                   |
| `/review`                 | reviewer+ | the queue, one at a time: open, proposed, for a second editor, several words, unchecked                       |
| `/changes`                | everyone  | recent events; `/changes.atom` the same as a feed                                                             |
| `/log`, `/log/[n]`        | everyone  | the event log, whose hash chain the browser checks; one event and what it changed                             |
| `/contributors`, `/u/[n]` | everyone  | contributors; one contributor's work and role history (not for those shown by number)                         |
| `/download`               | everyone  | monthly snapshots and today's export                                                                          |
| `/about`, `/policy`       | everyone  | how the dictionary works; the editorial policy                                                                |
| `/terms`, `/privacy`      | everyone  | terms of contribution; privacy                                                                                |
| `/signin`, `/signin/sent` | everyone  | ask for a sign-in link                                                                                        |
| `/auth/verify?token=`     | everyone  | the link's target: opens a session                                                                            |
| `/account/setup`          | signed in | first visit: given and father's name (bichig required), how it is shown, terms; or delete the sign-in instead |
| `/account`                | signed in | name (an editor's checked one with proof), how it is shown, passkeys, sign out, delete                        |
| `/account?passkey=1`      | signed in | the passkey check editor actions send to, then back to `redirectTo`                                           |
| `/signout`                | signed in | POST only: ends the session (a GET only goes home)                                                            |
| `/admin`                  | editor+   | counts, requests waiting for another editor, promotion candidates                                             |
| `/admin/people`           | editor+   | people by number or name, role and block                                                                      |
| `/admin/people/[n]`       | editor+   | a person's roles, work, thresholds, and what the viewer may do to them                                        |
| `/admin/people/[n]/proof` | editor+   | the document sent with the name they ask for, while it waits; `?of=` is that request                          |
| `/admin/rollback`         | editor+   | one person's changes in a window: the dry run, then the run                                                   |
| `/admin/entry/[id]`       | editor+   | an editor confirms, edits or rejects an entry; `/w/[id]` and the queue link it                                |

The admin pages:

- Editors and the owner only: the signed out go to sign in, anyone else gets
  403, and nothing there is cached (`private, no-store`). Looking needs no
  passkey, but for the document sent with a name; that, every action and the
  rollback's dry run need one confirmed in the last 12 hours, and the pages
  link the check
  (`/account?passkey=1&redirectTo=…`) until then. They guard with
  `src/lib/server/guard.ts`: `allowed(event, 'see-admin')` to look, and each
  action `allowed` with its own action (`edit-entry`, `rollback`, `decide`),
  which also asks for setup and the fresh check; the domain then checks the
  action against the person or entry.
- Every action is a plain form, without JavaScript: `?do=<step>` opens its
  confirmation on a panel of its own right under who the person is, with what
  it will do and a reason field where the action takes one; the post goes back
  to the page with `?done=<outcome>`, or shows the domain's refusal beside the
  form with what was typed (alone, once the step can no longer be taken), its
  problems in the page's language (`src/lib/admin/problems.ts`; one it does not
  know is not shown, the refusal's own message says enough). An entry opened from the
  review queue carries the way back (`redirectTo`) in the addresses its forms
  post to, and leads there once its change is made. What a viewer is
  offered (`abilities()`) follows `can()` and the second-editor rules; the
  editorial domain checks each again.
- The person's page shows the private side too: the block reason, the
  blocks, the passkey resets. It says so.
- The rollback runs only what its dry run showed. The page that shows the
  plan seals it: an HMAC-SHA256, keyed by the session's own token, of the
  viewer, the person, the window, the time and the plan's SHA-256. The run
  refuses a seal that does not hold (`tampered`), one older than 30 minutes
  (`expired`), and a plan that, computed again, is not the one shown
  (`outdated`), and shows the new dry run instead. The plan is computed again
  inside the rollback's own transaction and its digest compared there
  (`expect` in `RollbackInput`): a change that lands between the comparison
  and the batch makes the batch lose its race, and the retry computes the plan
  again and refuses it, so what runs is always what was shown.

The texts, the downloads and the contributors:

- `/about`, `/policy`, `/terms` and `/privacy` render `src/lib/content/`
  through `src/lib/server/texts.ts`; `/about` fills in the live word count
  (all entries but the rejected). Each is a page of parts, a section to a part, under
  the day it last changed; across, a long one lists its sections beside it where the
  window has room. On the bichig site the whole text is bichig, each paragraph a block
  of columns (`Prose`), its Cyrillic kept beside it for screen readers. The bichig is a
  draft for the owner, made from the Cyrillic by `pnpm run draft:texts`
  (`scripts/draft-texts.ts`, the house converter and linter) into
  `src/lib/content/bichig.ts`; each page records a hash of the Cyrillic it
  came from (`source.ts`), and `content.spec.ts` fails once that Cyrillic
  changes, so the draft is made again. Every page that shows the word count
  uses `liveWords` (all entries but the rejected).
- `/download` reads `snapshots/manifest.json` and `export/head.json` from R2
  (`src/lib/server/downloads.ts`). It offers the newest snapshot in each format in
  plain words, or, before the first, the repository's data as a ZIP and on GitHub;
  the credit line; and the definitions, which are apart from the data and under a
  licence of their own, with the file of those changed on the site once `head.json` names
  it. Sums, checksum commands, older snapshots, the nightly export
  and `git clone` are folded. A snapshot file is served at `/dl/<month>/<name>`, which
  is `snapshots/<month>/<name>` in R2, and `/dl/<month>/SHA256SUMS` beside it.
- `/contributors` and `/u/[n]` read `src/lib/server/people.ts`. Its counts are
  kept simple: accepted suggestions are the `suggestion.accept` events on
  suggestions the person opened, reviews their rows in `reviews`, changes every event they made but `word.import`, counted and
  listed from `events_actor_type` (`0007`) by the other types named, so
  contributor 1's imports are never read. Someone shown by
  number is given to the page as their number only: no name, role, joined day
  or role history leaves the server for that page. Their role changes are
  still public: each is a `role.change` event with the person as `subject`,
  shown in `/log` and written to the export's event files, and the chain
  cannot hide one of its events. The terms and the privacy page say so.
  A profile shows only the counts that are not zero, the days the person
  reviewed on (`reviewDays`, from `reviews_actor`: how many entries each
  day) and, for the person
  who made it, the import the dictionary began with; someone who has done
  nothing gets one empty line.
- The seed's import is read as one thing, not as a change to each entry:
  `foundation()` (`src/lib/server/history.ts`) takes the first and last
  `word.import` events from `events_type` (only the seed writes them, as
  contiguous ids) and gives their count, the day the last came in and who
  made it.
  `/changes` ends its list with it on its last page (all or entries), as one
  line that leads to those events in the log; `/contributors` and `/u/[n]` count
  it as the person's imported entries.
- Events are read as a list (`EventList`: `/changes`, `/log`, an entry's history, a
  profile): what happened, to which word or person, who did it and when, each leading
  to `/log/[n]`. Over the list `/log` offers to check the whole chain (`Verify`), and
  the browser does it itself: it reads the files the nightly export publishes, works
  out every hash anew (`src/routes/log/verify.ts`) and ends at the head the site
  shows. There is nothing to check until the first export. The files, what is hashed
  and a few lines of Node that do the same are folded under it (`check.ts`).
  `/log/[n]` says what the event changed, in the words the history uses
  (`FieldChanges`), and whether it still matches the chain, by its hash and by its
  link to the one before; its line of the files, the very text that was hashed and
  the hash are folded.
- Public pages that are the same for everyone set `Cache-Control` through
  `publicPage(event, seconds)` (`src/lib/server/cache.ts`): `public` with
  `stale-while-revalidate`, `private, no-cache` when signed in, `Vary:
cookie` either way; it is the one helper for this. `/account`,
  `/account/setup`, `/signin`, `/signin/sent` and `/auth/verify` are
  `private, no-store` (`privatePage`), and `noindex` with no canonical or
  alternates: robots.txt keeps crawlers off them too.
- Every page is given `origin`, the site's address from `ORIGIN`, by the root
  layout; `siteOrigin()` (`src/lib/shell/site.ts`) reads it for canonical
  links, `hreflang`, `og:url` and structured data, so they name the same host
  as the sitemap, robots.txt and the feed.
- `/favicon.ico` is `static/favicon.ico`, the mark of `favicon.svg` at 16, 32
  and 48 pixels, for what asks for it by that name. `pnpm run pictures` draws them and
  the touch icon from the mark.

### Not localized

| path                              | what                                                                                                      |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `/data/words/[shard].jsonl`       | last night's export, from R2                                                                              |
| `/data/contributors.jsonl`        | last night's contributors                                                                                 |
| `/data/events/[first].jsonl`      | last night's event log, 50,000 events a file, each named for its first event's number                     |
| `/data/definitions/changes.jsonl` | the definitions changed on the site, as of last night                                                     |
| `/data/head.json`                 | what that export holds, below                                                                             |
| `/dl/[...path]`                   | monthly snapshots from R2, `manifest.json` lists them; `/dl/<month>/<name>` is `snapshots/<month>/<name>` |
| `/sitemap.xml`                    | the sitemap index; `?page=n` the sitemaps, below                                                          |
| `/robots.txt`                     |                                                                                                           |
| `/changes.atom`                   | the latest changes to entries, in Cyrillic and English                                                    |
| `/api/suggest?q=`                 | suggestions as a query is typed, below                                                                    |
| `/api/shelf?set=`                 | words along a shelf, from an entry or the set's start, below                                              |
| `/og/w/[id].png`                  | an entry's share card, "Share cards" below                                                                |

## Data

### The entry

An entry is one word, phrase or name in one language, keyed by a permanent number. Its public
form is `Word` in `src/lib/words.ts` (the repository's `data/words` format),
and that exact JSON is what the database keeps as `words.doc`, what history
events carry, and what the export writes. Words that share a spelling are
separate entries. An entry with more than one Cyrillic headword may hold
several words (`needs_split`); editors split it.

What an entry is, it says at two levels:

- `kind`, always, is one of `KINDS`: a `word`; a `form`, inflected and listed for its
  spelling; a `pair` of words that stand as one (хоршоо үг); a `phrase`; an `idiom` (хэлц
  үг); a `proverb`; or a `name`, a proper name. A word or a form is one word in Cyrillic,
  the four after them are more.
- Under it, `pos` gives its parts of speech, the main one first and at most three, where
  someone has said: a word for a place or a time (өмнө) is a noun, an adverb and a
  postposition. A name and a proverb have none.
- And `names` gives what a name is the name of, several where one name is of several
  things: Булган is an aimag and a soum. `src/lib/names.ts` lists the kinds of name and the
  groups the site shows them in (people, waters, bodies, the sky …). A group is not in the
  data, since it follows from the kind. An ordinary word has `names` when it is of a
  people or a language (`isWordly`), which Mongolian writes in lower case and inflects as
  any noun: монгол.

`within` says where a place lies by what it is there, since one name can be of a soum in
two aimags and of a river in a third: `{ soum: [108813, 108815], river: [108820] }`
(`src/lib/within.ts`).

### The definitions

`definitions/` says what words mean. It is a set of its own under a licence of its
own, beside `data/` and never in it, its exports or its downloads; its `README.md`
says whose it is and what a line holds. `definitions.jsonl` names the entries each
definition is of by number (`Definition` in `src/lib/definitions.ts`). After any
change to `data/words`, `pnpm run definitions` finds those numbers anew: by the
Cyrillic headword, and where several entries share one, by `letters.json`, which
keeps the letters of the word each definition is of. `check:data` checks the file
and that every entry it names is there and not rejected.

People change them on the site. `definitions.jsonl` stays as it came from
toli.query.mn, and what the site adds or changes is a second file beside it,
`changes.jsonl`: every version, one a line, in the order of their events, only ever
added to (`DefinitionChange` in `src/lib/definitions.ts`):

```json
{"event":177305,"n":3322,"version":2,"writers":[12],"licence":"CC-BY-NC-SA-3.0","words":[16032],"cyrillic":["булаг"],"homonym":1,"senses":[…]}
```

- **Whose it is.** A number up to `SET_SIZE` (30,901) is toli.query.mn's: whatever is
  done to it stays under CC BY-NC-SA 3.0, with toli.query.mn's credit and the
  contributors who changed it. One written here is numbered from `FIRST_OWN`
  (100,001), is its writers' and is under CC BY 4.0. `licenceOf(n)` says which, and
  the line says it again for who reads the file alone. So that none of the set's texts
  comes under CC BY, one written here may not take them in ("Definitions" under the
  editorial rules).
- **`writers`** are the contributors whose words it has, in the order they first
  wrote: the author of a suggestion, not the editor who accepted it. One put back by
  a rollback has the writers it had then. Who takes one out has written nothing, so the
  version without senses has the writers of the one before it.
- **`cyrillic`** of one written here is its entry's, as it was then.
- **Version 1** of a definition of the set is its line in `definitions.jsonl`, and
  is in no line of `changes.jsonl`. One taken out is a version without senses.
- **The text is never in the event log, nor in `data/`**, which are under CC BY 4.0.
  An event says which version it made and the SHA-256 of `versionText`: the JSON of
  `n`, `version`, `writers`, `words`, `cyrillic`, `homonym`, `senses`, invisible
  characters raw. `check:data` holds the two files together: every `definition.*`
  event has its line and every line its event, with the same number, version and hash.

### Tables

Migrations live in `migrations/`, one file per area, applied in order.

`0001_words.sql`, owned by the data layer:

```sql
CREATE TABLE words (
  id          INTEGER PRIMARY KEY,          -- the permanent number
  doc         TEXT NOT NULL,                -- JSON.stringify(Word), canonical field order
  bichig      TEXT NOT NULL,
  status      TEXT NOT NULL,                -- verified | checked | unchecked | rejected
  needs_split INTEGER NOT NULL DEFAULT 0,   -- 1 when it has several Cyrillic headwords and is unchecked
  version     INTEGER NOT NULL DEFAULT 1,   -- bumped on every change; optimistic locking
  last_event  INTEGER NOT NULL,             -- events.id of its latest change
  updated_at  TEXT NOT NULL
);
CREATE INDEX words_bichig ON words (bichig, id);
CREATE INDEX words_status ON words (status);
CREATE INDEX words_needs_split ON words (id) WHERE needs_split = 1;

CREATE TABLE search_keys (                   -- folded keys, see "Search"
  key     TEXT NOT NULL,
  word_id INTEGER NOT NULL,
  rank    INTEGER NOT NULL,                  -- lower is a better match
  PRIMARY KEY (key, word_id, rank)
) WITHOUT ROWID;
CREATE INDEX search_keys_word ON search_keys (word_id);
-- Short keys alone, for prefixes of one or two letters (SHORT_KEY in src/lib/search/sql.ts).
CREATE INDEX search_keys_short ON search_keys (key) WHERE length(key) <= 6;

-- rowid is the word id, so an entry's row is replaced without scanning the table.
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
CREATE INDEX events_subject ON events (subject, id);
CREATE INDEX events_type ON events (type, id);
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
CREATE INDEX sessions_user ON sessions (user_id);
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
CREATE INDEX passkeys_user ON passkeys (user_id);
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
  id            INTEGER PRIMARY KEY,
  word_id       INTEGER,                      -- NULL for a new entry until it is accepted
  kind          TEXT NOT NULL,                -- new | edit | split
  actor         INTEGER NOT NULL,
  base_version  INTEGER,                      -- words.version it was written, or last accepted, against
  proposal      TEXT NOT NULL,                -- JSON: the proposed Word without id, status and reviews; split: { keep, into }
  evidence      TEXT,                         -- where the spelling is attested
  comment       TEXT,
  state         TEXT NOT NULL DEFAULT 'open', -- open | proposed | pending | accepted | rejected | withdrawn
  reason_code   TEXT,                         -- on rejection, from a fixed list
  decided_by    INTEGER,
  decided_at    TEXT,
  decision      TEXT,                         -- the decider's words
  verdict       TEXT,                         -- checked | unchecked | rejected: what who accepted it says of the entry
  second_by     INTEGER,                      -- the second editor, for changes to entries others confirmed
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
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
CREATE INDEX votes_actor ON votes (actor);
CREATE TABLE comments (
  id            INTEGER PRIMARY KEY,
  suggestion_id INTEGER NOT NULL,
  actor         INTEGER NOT NULL,
  body          TEXT NOT NULL,
  created_at    TEXT NOT NULL,
  hidden_at     TEXT,
  hidden_by     INTEGER,
  hidden_reason TEXT                          -- why a reviewer hid it (0005); only reviewers and up see it
);
CREATE INDEX comments_suggestion ON comments (suggestion_id, id);
CREATE INDEX comments_actor ON comments (actor, id);
CREATE TABLE role_requests (                  -- an editor's request that waits for a second editor
  id         INTEGER PRIMARY KEY,
  subject    INTEGER NOT NULL,
  action     TEXT NOT NULL,                   -- make-editor | demote | block | unblock
  from_role  TEXT NOT NULL,                   -- the subject's role when asked; a change since voids it
  to_role    TEXT,                            -- the role asked for; NULL for block and unblock
  reason     TEXT,
  first_by   INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  state      TEXT NOT NULL DEFAULT 'open',    -- open | done | cancelled
  second_by  INTEGER,                         -- who agreed (done) or cancelled it
  closed_at  TEXT
);
CREATE UNIQUE INDEX role_requests_open ON role_requests (subject) WHERE state = 'open';
CREATE TABLE blocks (                         -- who blocked and unblocked whom; not public
  id      INTEGER PRIMARY KEY,
  subject INTEGER NOT NULL,
  action  TEXT NOT NULL,                      -- block | unblock
  actor   INTEGER NOT NULL,
  first_by INTEGER,                           -- the editor whose request this agreed to
  reason  TEXT,
  at      TEXT NOT NULL
);
CREATE INDEX blocks_subject ON blocks (subject, id);
```

`0004_people.sql`, for the contributors' pages: who confirmed or rejected each
entry, as its `reviews` say. The entries layer writes an entry's rows with it.

```sql
CREATE TABLE reviews (
  word_id INTEGER NOT NULL,
  actor   INTEGER NOT NULL,                   -- users.id
  date    TEXT NOT NULL,                      -- YYYY-MM-DD
  PRIMARY KEY (word_id, actor)
) WITHOUT ROWID;
CREATE INDEX reviews_actor ON reviews (actor, date, word_id);
CREATE INDEX reviews_date ON reviews (date, actor);
```

`0005_admin.sql`, for the admin pages:

```sql
CREATE TABLE passkey_resets (                 -- who cleared whose passkeys, and why; not public
  id      INTEGER PRIMARY KEY,
  subject INTEGER NOT NULL,
  actor   INTEGER NOT NULL,                   -- the editor, or the subject themselves from owner:recover
  reason  TEXT NOT NULL,
  removed INTEGER NOT NULL,                   -- how many passkeys there were
  at      TEXT NOT NULL
);
CREATE INDEX passkey_resets_subject ON passkey_resets (subject, id);
```

`0006_comment_reasons.sql`, for the suggestion page: a reviewer hides a
comment with a reason, which the page shows to reviewers beside it.

```sql
ALTER TABLE comments ADD COLUMN hidden_reason TEXT;
```

`0007_lookups.sql`, for the contributors' pages and the entry page: a
person's events by type from the index alone (their counts and their list of
work never read the 53,643 imports of contributor 1 row by row), and the
rejected entries an entry replaced.

```sql
CREATE INDEX events_actor_type ON events (actor, type, id);
CREATE INDEX words_replaced_by ON words (json_extract(doc, '$.replacedBy'))
  WHERE json_extract(doc, '$.replacedBy') IS NOT NULL;
```

`0008_ordered.sql`, for the sitemap: its index without reading every entry's
text. `src/lib/server/plans.spec.ts` asks SQLite how it runs every query of the public pages, and fails on one that
reads a large table row by row. What is left to read whole is counting:
`counts` goes through `words_status` once for about and download, and
`partCounts` through `words_tally` once for home.

```sql
CREATE INDEX words_updated ON words (updated_at, status);
```

`0009_sets.sql`, for the parts of the dictionary (`src/lib/sets.ts`): words and
phrases, the names of people, of what is on the map, of organizations, and all other
names, each a shelf of its own in the order of the script. A name stands with the first
thing it names. `shelf` and `weight` are written with an entry, from its
`doc` (`wordRow` in `entries.ts`), and a place or a name is found by what its
entry says of itself. `search_keys` and `search_text` are made anew, with each
entry's standing (see "Search"), and start empty: a database from before it is
rebuilt with `pnpm run db:reset`. `definitions` and `day_words` are written by
the seed, and `definitions` by a change to one too (`0011_definitions.sql`). A
definition is no part of the entry it stands under: a change to it is an event of its
own (`definition.*`) and never a version of the entry.

```sql
ALTER TABLE words ADD COLUMN shelf TEXT NOT NULL DEFAULT 'words'; -- words | people | places | bodies | others
ALTER TABLE words ADD COLUMN weight INTEGER NOT NULL DEFAULT 0;   -- how many people bear a name, else 0
CREATE INDEX words_shelf ON words (shelf, bichig);                -- then by id, as every index
CREATE INDEX words_tally ON words (shelf, status);
CREATE INDEX words_borne ON words (weight DESC)
  WHERE json_extract(doc, '$.names[0]') = 'person';
CREATE INDEX words_initial ON words (substr(json_extract(doc, '$.cyrillic[0]'), 1, 1), weight DESC)
  WHERE json_extract(doc, '$.names[0]') = 'person';
CREATE INDEX words_named ON words (id) WHERE json_extract(doc, '$.names[0]') <> 'person';
CREATE INDEX words_kind ON words (json_extract(doc, '$.kind'), substr(json_extract(doc, '$.cyrillic[0]'), 1, 1))
  WHERE json_extract(doc, '$.kind') IN ('pair', 'idiom', 'proverb');
CREATE INDEX words_variant_of ON words (json_extract(doc, '$.variantOf'))
  WHERE json_extract(doc, '$.variantOf') IS NOT NULL;
CREATE INDEX words_code ON words (json_extract(doc, '$.code'))
  WHERE json_extract(doc, '$.code') IS NOT NULL;
CREATE INDEX words_within ON words (id) WHERE json_extract(doc, '$.within') IS NOT NULL;
CREATE INDEX words_short ON words (id) WHERE json_extract(doc, '$.short') IS NOT NULL;

CREATE TABLE search_keys (                   -- folded keys, see "Search"
  key      TEXT NOT NULL,
  word_id  INTEGER NOT NULL,
  rank     INTEGER NOT NULL,                 -- lower is a better match
  standing INTEGER NOT NULL,                 -- src/lib/search/standing.ts
  PRIMARY KEY (key, word_id, rank)
) WITHOUT ROWID;
CREATE INDEX search_keys_word ON search_keys (word_id);
CREATE INDEX search_keys_short ON search_keys (key, standing) WHERE length(key) <= 6;
CREATE VIRTUAL TABLE search_text USING fts5 (text, tokenize = 'trigram'); -- rowid: textNumber()

CREATE TABLE definitions (                   -- a line of definitions.jsonl under each entry it defines
  word_id INTEGER NOT NULL,
  n       INTEGER NOT NULL,                  -- its number in the set
  doc     TEXT NOT NULL,                     -- JSON.stringify(Definition) without `words`
  PRIMARY KEY (word_id, n)
) WITHOUT ROWID;
CREATE TABLE day_words (                     -- the words fit to be the word of the day, in their order
  n       INTEGER PRIMARY KEY,               -- from 0
  word_id INTEGER NOT NULL
);
```

`0011_definitions.sql`, for definitions changed on the site: `definitions` has what
each entry's page reads, the latest version under every entry it is of, and
`definition_versions` every version of those that were changed or added here. When
one of the set is first changed, the batch writes its version 1 there too, with no
event, so that every change has what stood before it.

```sql
CREATE TABLE definition_versions (
  n       INTEGER NOT NULL,                  -- its number in the set; from 100001 for those written here
  version INTEGER NOT NULL,                  -- from 1
  event   INTEGER UNIQUE,                    -- the definition.* event that made it; NULL for one from before this log
  writers TEXT NOT NULL,                     -- JSON array of contributor numbers, in the order they first wrote
  doc     TEXT NOT NULL,                     -- JSON: words, cyrillic, homonym, senses; no senses once taken out
  PRIMARY KEY (n, version)
) WITHOUT ROWID;
ALTER TABLE definitions ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE definitions ADD COLUMN writers TEXT NOT NULL DEFAULT '[]';
CREATE INDEX definitions_n ON definitions (n);
```

`0010_name_requests.sql`, for a name that changes only with proof (see "A checked
name"):

```sql
CREATE TABLE name_requests (
  id         TEXT PRIMARY KEY,                -- random; the file is `proofs/<id>` in R2
  user_id    INTEGER NOT NULL UNIQUE,         -- one at a time
  name       TEXT NOT NULL,                   -- the name asked for, JSON as in users.name
  type       TEXT NOT NULL,                   -- the file's media type
  created_at TEXT NOT NULL,
  closed_at  TEXT,                            -- declined; or nobody decided in time, and then
  closed_by  INTEGER,                         -- these two are NULL
  reason     TEXT                             -- why, for the person to read
);
```

### The event log

Every public change is an event, appended and never updated or deleted. The
log is a hash chain: each event's `hash` is the SHA-256 (hex) of

```
prev_hash \n id \n at \n actor \n type \n word_id \n suggestion_id \n subject \n data \n reason
```

with absent values as empty strings, numbers in decimal, and the whole hashed
as UTF-8 (`src/lib/events/hash.ts`). `data` is the column's text, which is
always `JSON.stringify` of the object (no spaces, invisible characters raw, not
escaped), so the hash can be checked from the parsed object in an export file.
The first event's `prev_hash` is 64 zeros. An append takes the later of now and
the previous event's `at`, so times never go back.
Appending reads the last hash and inserts with it in one `batch`; because
`prev_hash` is unique, a concurrent append fails and is retried, so the chain
never forks. `src/lib/server/events.ts` is the only code that writes events.

The same uniqueness makes every change serializable: a change reads the head,
then whatever it depends on (an entry's version, the next free number), and
commits its rows in the batch that appends its event, which fails if any other
event landed in between. So `transact` re-reads and re-checks on a lost race,
and an entry's `version` check cannot be outrun.

| type                  | word  | data                                                     |
| --------------------- | ----- | -------------------------------------------------------- |
| `word.import`         | yes   | `{ doc }`: the entry as imported                         |
| `word.create`         | yes   | `{ doc, from? }`: `from` is the entry it was split from  |
| `word.edit`           | yes   | `{ doc, version }`: the entry after the change           |
| `word.confirm`        | yes   | `{ doc, version }`: the entry with one more confirmation |
| `word.split`          | yes   | `{ doc, into: id }`: this entry after, and the new one's |
| `suggestion.open`     | maybe | `{ kind, proposal, version? }`                           |
| `suggestion.propose`  | maybe | `{}`                                                     |
| `suggestion.accept`   | maybe | `{}`, `{ pending: true, version }` or `{ second: true }` |
| `suggestion.reject`   | maybe | `{ code }`                                               |
| `suggestion.withdraw` | maybe | `{}`                                                     |
| `role.change`         | no    | `{ from, to, first? }`, `subject` is the person          |
| `rollback`            | no    | `{ of, from, to, events: [ids], skipped: [ids] }`        |
| `definition.add`      | yes   | `{ n, version, sha256 }`: a new one, under this entry    |
| `definition.edit`     | yes   | `{ n, version, sha256 }`: its next version               |
| `definition.remove`   | yes   | `{ n, version, sha256 }`: a version without senses       |

`word` of a `definition.*` event is the entry whose page it was changed from; the history
of another entry it is of lists it too (`definitionEventsBeside`). The
`suggestion.open` of one is `{ kind: 'definition', n?, version?, sha256 }`, with the
hash of the suggestion's `proposal` as the database has it, and no text: `n` and
`version` are those of the definition it would change, absent for a new one.

A split appends two events in one batch: `word.split` on the entry that
stays, then `word.create` with `from` for the new one.

`suggestion.open` of an edit or a split carries the entry's version it was
written against. `suggestion.accept` is `{}` when it applies the change,
`{ pending: true, version }` when an editor accepts a change to an entry
another has confirmed and it waits for a second editor, and `{ second: true }` from the second
editor, whose acceptance applies it. Applying a suggestion appends the entry's
events first and the `suggestion.accept` after them, in one batch.
`role.change` carries `first`, the editor who asked, when a second editor
carried out the request. `rollback` has the person as `subject`; `events` are
their word and definition events it undid, `skipped` those it left (see "Editorial flow").

The seed imports every entry of `data/words` as a `word.import` event by
contributor 1, with `data` `{"doc":<the line, parsed and re-serialized>}`:
first the entries numbered up to 100,000, at `2026-11-27T00:00:00.000Z`, then
the rest, at `2026-12-24T00:00:00.000Z` (`LISTS` in `seed.ts`), each list in
file order (shards by name, lines in order). So anyone can rebuild the hashes of
the imports from the repository and check them.

`pnpm run db:reset` deletes the local database, applies the migrations and
seeds it; `db:migrate` and `db:seed` do each step. `writeSeed`
(`src/lib/server/seed.ts`) gives the SQL a statement at a time: the
contributors, the entries with their events and search rows, the definitions
when `definitions/definitions.jsonl` is there, and the words fit to be the word
of the day. Each definition is as its last line in `changes.jsonl` has it, one of
the set under the entries `definitions.jsonl` gives it now and one written here
under those of its own that are live; `definition_versions` gets every version,
with no event, since the seed begins a new log. The local database is written straight into its SQLite file, in one
transaction, which takes 163,000 entries in under a minute and about 430 MB of
memory. Production is seeded once, on an empty migrated database, with
`node scripts/seed.ts --remote`: that writes the same SQL to `.wrangler/seed/`
in files of 8 MB (`--sql` does only this) and runs each with `wrangler d1
execute`.

Votes and comments are public but are opinions, not changes; they are not in
the chain.

In the export and the repository, `data/events/` holds the events 50,000 to a
file, each file named for the number of its first in seven digits
(`0000001.jsonl`, `0050001.jsonl`; `eventFile` in `src/lib/events/event.ts`). A
full file never changes again, and only the last one grows. Files go by number
and not by month so that none nears the 100 MB at which GitHub refuses one,
however many entries come in at once: 163,000 are 70 MB of events, and a full
file is about 22 MB. A line is one event, in id order, under public names and in
this field order:
`id`, `at`, `actor`, `type`, `word` (`word_id`), `suggestion` (`suggestion_id`),
`subject`, `data` (the parsed object), `reason`, `prev` (`prev_hash`), `hash`.
Absent values are left out; invisible characters are `\uXXXX` escapes, as in the
word files. `src/lib/events/check.ts` checks the files: canonical form, each
event in the file of its number, ids rising, every `prev` the hash before it
across files, every hash recomputed, `actor`, `subject` and `word` resolving. An
event of a definition with any field but those above is refused, since it could be
text. `src/lib/events/changes.ts` checks `definitions/changes.jsonl`, and holds
its lines and the `definition.*` events to each other.

## Roles

| can                                                                     | contributor | reviewer | editor | owner |
| ----------------------------------------------------------------------- | :---------: | :------: | :----: | :---: |
| suggest a change or a new entry, vote, comment                          |      ✓      |    ✓     |   ✓    |   ✓   |
| withdraw their own open suggestion                                      |      ✓      |    ✓     |   ✓    |   ✓   |
| mark a suggestion `proposed`; reject spam or duplicates; hide a comment |             |    ✓     |   ✓    |   ✓   |
| accept or reject any suggestion; confirm, edit, reject or split entries |             |          |   ✓    |   ✓   |
| roll back a person's changes over a time window                         |             |          |   ✓    |   ✓   |
| promote a contributor to reviewer                                       |             |          |   ✓    |   ✓   |
| make an editor (with a second editor), demote, block                    |             |          |   ✓    |   ✓   |
| anything, alone                                                         |             |          |        |   ✓   |

- An entry that someone else has confirmed changes only when a second editor
  agrees (`second_by`), unless the owner does it (`needsSecondEditor`). Making an editor, and demoting or
  blocking one, also waits for a second editor, so that no single editor can
  remove the others; so does unblocking an editor, which gives one back. The
  second is always someone other than the first.
- Nobody acts on themselves or on the owner. Promotion goes one step:
  contributor to reviewer, reviewer to editor; `set-role` (any role, alone)
  is the owner's. A reviewer does not mark their own suggestion `proposed`.
- Every action that changes something needs a set name and accepted terms
  (`ready`); seeing the review queue (reviewer+) and `/admin` (editor+) do
  not.
- Editor actions need a passkey check in the session within the last 12 hours.
- Promotion to reviewer becomes possible at 50 accepted suggestions, 90 % of
  decided ones accepted, 30 days since the first; to editor at 180 days as
  reviewer and a checked legal name. The numbers live in
  `src/lib/server/policy.ts`.
- Every rejection carries a reason code (`src/lib/content/reasons.ts`; a
  reviewer may use only `spam` and `duplicate`) and may carry words; the
  contributor sees both.

## Accounts

- Sign-in is a link by email: a 32-byte token, kept only as its SHA-256, good
  for 15 minutes and once. In development (see "Development and production"
  below) the link is printed in the terminal instead of mailed; a deployed
  site without `RAY_API_KEY` or `RAY_EMAIL_CHANNEL_ID` refuses to sign anyone in
  rather than write working links into its logs. A failed send is logged as
  Ray's status, code and request id only (`mailFailure`), never its message,
  which can quote the address back. The mail is in Cyrillic for bichig and
  Cyrillic visitors, in English for English ones. Turnstile guards the form; requests are rate-limited per
  address and per IP.
- A session is a 32-byte token in the cookie `__Host-toli-session`
  (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`, 30 days,
  renewed on use), kept as its SHA-256. The prefix makes the browser refuse
  the cookie unless it is set so, which keeps any other host under gege.mn
  from setting or shadowing it. In development over plain http a browser
  would drop a `__Host-` cookie, so the cookies there are `toli-session`,
  `toli-challenge` and `toli-sent`, without `Secure`; deployed, all three take
  the prefix (`cookieName` in `auth/cookies.ts`).
- A new person sets their name first, their given and their father's
  (`SETUP_PARTS`): bichig required, Cyrillic and Latin optional. A middle and a
  family name are added on the account page, where a father's or a family name
  or both will do. They accept the terms: contributions are licensed CC BY 4.0, which
  cannot be withdrawn; their name can be shown or replaced by their number
  (`display`), and that choice can be changed back.
- Editors and the owner register a passkey and confirm it before editor
  actions. The relying party is `ORIGIN`'s host name, "Gege Toli"; the user
  handle is `toli:<number>`, never the address. A passkey challenge lives five
  minutes, its id in the cookie `toli-challenge`.
- The owner is contributor 1. `pnpm run db:owner` gives the address in
  `TOLI_OWNER_EMAIL` (`.dev.vars`, never committed) to contributor 1.
- Someone who has lost every passkey asks an editor, who clears them from
  `/admin/people/[n]` with a reason saying how they knew it was that person.
  It removes the passkeys and ends every session and challenge, so whoever
  holds an old session cannot add a passkey of their own; the person signs in
  by email and adds a new one. Only the owner clears an editor's: an editor's
  powers would otherwise rest on an inbox. Each clearing is a row in
  `passkey_resets`, not an event, shown only to editors.
- The owner, who has no one above them, recovers with
  `pnpm run owner:recover` (`scripts/owner-recover.ts`): it clears contributor
  1's passkeys, sessions and challenges, logs it in `passkey_resets` as
  `owner:recover`, and checks that nothing is left. It is local by default;
  `node scripts/owner-recover.ts --remote` does it in production, run by the
  owner by hand from a checkout with Wrangler signed in. Nothing changes when
  contributor 1 is not the owner. Then sign in by email and add a passkey.

### The auth modules

`src/lib/server/auth/`: `store.ts` (rows: users, links, sessions, passkeys,
challenges), `limits.ts` (rate limits), `service.ts` (what the sign-in and
account pages call), `name-requests.ts` (a checked name's change),
`hook.ts` (`loadUser`, for `hooks.server.ts`), `cleanup.ts` (`cleanup(env)`,
for the nightly cron), `csrf.ts`, `email.ts`.

- A first sign-in makes the person the next contributor. Asking for a link
  answers the same whether or not the address has an account; a blocked person
  is sent nothing.
- `/auth/verify` answers a GET with `checkSignInToken` and a button, and calls
  `verifySignIn` only on the POST: mail scanners open links, and a GET that
  used the token would spend it before the person clicks.
- A session is renewed (row and cookie) only when it was last renewed a day
  ago or more, so most requests write nothing. Signing in replaces any session
  the browser already holds.
- Adding or removing a passkey on an account that has one needs one of its
  passkeys confirmed in this session in the last 5 minutes
  (`PASSKEY_CHANGE_MINUTES`, `passkeyRecent`), not the 12 hours editor
  actions allow, so a session taken while its check is still good for editor
  work cannot add a passkey of its own. The first rests on the email sign-in
  alone. Every passkey added or removed sends the person a notice by mail
  (`sendNotice`, printed in development; a notice that fails is logged and
  the change stands). Someone who has lost every passkey is helped by an
  editor (see above).
- Deleting an account removes the address, sessions, passkeys, pending
  links and a name that waits, with its file; the number, name and contributions stay, shown by number. Anyone
  signed in may, set up or not: someone who will not accept the terms deletes
  the sign-in from the setup page. Someone
  with passkeys confirms one in the last 5 minutes first; the owner cannot. The same address signing
  in later is a new contributor.
- Rate limits are fixed windows in `limits` (`limits.ts` has the numbers):
  sign-in requests per IP (30 an hour; IPv6 by its /64) before Turnstile;
  after it, per address from the requester's network (5 an hour; IPv4 by its
  /24, IPv6 by its /48), then per address over all networks (20 an hour, 50 a
  day); and suggestions, comments and votes per person. The count per
  address and network is the tight one, and a request it refuses is not
  counted over all networks, so someone solving Turnstile to lock a known
  address out uses up only the sign-ins from their own network: locking out
  its owner takes four networks every hour. Its row is keyed by a SHA-256 of
  the network and the address, so it holds neither, under `signin:ip:` so it
  goes with the IP rows. IP rows are dropped as their hour ends on the next
  sign-in request, and every IP row goes in the nightly cleanup, so none
  lives a day.
- SvelteKit's origin check covers form posts. The passkey ceremonies post JSON
  with `fetch`; their endpoints check `isJsonFromSite(request, ORIGIN)`.

### A checked name

Once an editor's name has been checked against an official document
(`users.verified`), it does not change on their word alone.

- The rule is `NAME_LOCKED` in `store.ts`: the role is `editor`, and there is a
  name, which has been checked. `setUserName` holds to it in the statement that
  writes the name, so no form gets past it. Anyone else changes their name
  freely, and a name that was checked and is changed loses the check, which was
  of the other one. The owner's is never locked: nobody is above them to decide.
- So marking an editor's name as checked locks it, and withdrawing the check opens
  it again; the person's admin page says so before either. The mark is of the name
  the marker was shown, which the form names: one changed meanwhile is refused
  (`stale`), and shown.
- The editor sends the new name with a photo or a PDF of a document that shows it
  (`askForName`): JPEG, PNG, WebP or PDF by its first bytes, whatever it is
  called, up to 10 MB. It is a `name_requests` row, one a person, and the file is
  `proofs/<id>` in R2. Until it is decided they keep the name they have, and can
  take the request back (`withdrawName`).
- Another editor or the owner compares the two on `/admin/people/[n]`, with a
  fresh passkey, and accepts (`acceptName`: the name is theirs, checked by who
  accepted it) or declines with a reason (`declineName`), which the person reads
  on their account page, where they can send another. Nobody decides on their own.
- The file is deleted as soon as the request is decided, withdrawn or gone with
  the account; an account deleted while its file is on the way gets no request.
  The nightly cleanup (`cleanNameRequests`) gives up a request nobody
  decided in 29 days, drops an answer as old, and deletes any file no request
  waits with: so none is kept past the 30 days `/privacy` promises.
- The request is not public, not an event and not in the export. The new name
  shows on the site at once and in the next export, as any change of name.

### The account pages

- `/signin` posts the address, Turnstile's `cf-turnstile-response` and
  `redirectTo` to `requestSignIn`, with `getClientAddress()` as the IP; the
  widget's script loads on this page only, with the test site key in
  development. On success it sets `toli-sent` (the address, `HttpOnly`, as
  long as the link works), so `/signin/sent` can show where the link went
  without the address in the URL. A successful sign-in at `/auth/verify`
  clears it.
- `redirectTo` is only ever a path on this site (`safeNext` in
  `auth/next.ts`: from the root, no `//`, no backslash, no control characters,
  no dot segments and no `%2F` or `%5C` in the path, encoded or not, nothing
  that resolves to a path starting `//`, never a sign-in page). It rides in the sign-in link itself, so it survives a
  link opened in another browser; `/auth/verify` sends a person without a name
  to `/account/setup?redirectTo=…` and everyone else to it, or home.
- The verify page is `no-store` and `no-referrer`: its address holds the token.
- The setup is one form in three steps that stand together: the given and the
  father's name, how it is shown (each way drawn as it would look, with the name being typed and the
  number that is theirs), and the terms.
- Of a name one types the Cyrillic, and its bichig comes up beside it
  (`readingsOf` in `src/lib/account/spell.ts`): as the dictionary spells it,
  asked through `/api/suggest`, since it has over a hundred thousand names of
  people, nearly every one with a single spelling. Only a name it lacks is
  guessed by the converter, and is said to be a guess: of the thousand
  commonest names its first reading is right for one in six. The other readings
  are there to choose from, and a press on the word opens `ScriptInput` to
  write it by hand. What was written so stays, whatever is typed after; a
  stored bichig gives way to the reading of another name if it was itself a
  reading of the Cyrillic stored with it. A reading is posted only while it is
  of the Cyrillic that stands there: sent before the new one has come, the
  bichig is missing, and refused. A part is taken out by emptying its Cyrillic,
  and its stored bichig goes with it (without JavaScript, by emptying both);
  with no Cyrillic left in any part, the name stays, in bichig alone. Its Latin
  is not touched: the refusal says at that field that it stands there alone.
- The name form posts `bichig.given`, `cyrillic.father`, … (`NAME_FIELDS`), and
  with a checked name the file as `proof` (`FileField`). A file over its size is
  refused by the length of the post, before any of it is read.
  Where JavaScript does not run there is no hidden script field but one for the
  romanization, `bichig.<part>.roman`, which the server reads instead
  (`nameInput` in `src/lib/server/account.ts`).
- Passkeys are the one thing that needs JavaScript. The browser side is
  `src/lib/account/passkeys.ts` (`@simplewebauthn/browser`); it posts
  `{ step: 'begin' }`, then `{ step: 'finish', response, name? }` to
  `/account/passkeys/register` or `/account/passkeys/check`. Each answers
  `{ ok, options? | code? }`: 403 for JSON from elsewhere, 401 signed out.
- `/account?passkey=1&redirectTo=…` shows the check first and opens the
  browser's prompt at once (a browser that wants a click first leaves the
  button); once confirmed it goes to `redirectTo`. Opened with a check still
  fresh, it redirects there straight away.
- The account page asks an editor for a passkey in one place, at its head: the form
  that adds one where there is none yet, the check where there is. The passkeys' own
  part further down does not repeat it; for everyone else the form stands there.

### Guards

`src/lib/server/guard.ts` is what a page or endpoint asks before it shows or
does anything, one call at the top of `load` or an action. Each returns the
`SessionUser` or answers for the page; redirects are 303, keep the page's
language prefix, and carry `redirectTo` back to the page (without a form
action's `?/name`).

| call                               | answers when it fails                                                               |
| ---------------------------------- | ----------------------------------------------------------------------------------- |
| `signedIn(event)`                  | `/signin?redirectTo=…`                                                              |
| `ready(event)`                     | that, or `/account/setup?redirectTo=…` without a name and the terms                 |
| `freshPasskey(event)`              | that, or `/account?passkey=1&redirectTo=…` without a check in 12 hours              |
| `allowed(event, action, context?)` | sign in; 403 for a role too low; setup for a write; the check; 403 if `can` refuses |

`allowed` follows `policy.ts`: the least role (`minRole`), whether the action
writes (`isWrite`) and needs a passkey (`needsPasskey`), then `can` with the
context it takes (`allowed(event, 'second', { first: editorId })`). Also
exported: `safeNext`, `nextOf(url)` (the address's `redirectTo`, if safe),
`nextOr(url, next, route = '/')` and `routeWithNext(url, route, next)`.

## Search

`src/lib/search/fold.ts` turns text into keys. A query is folded the same
ways and matched against `search_keys` exactly, then by prefix, then
(three characters or more) through `search_text`. Ranks, best first: Cyrillic
headword; other Cyrillic spelling; abbreviation; bichig; romanization; English
name; misspelling (shown as "did you mean"); loose Cyrillic (ө→о, ү→у, й→и, ъ
and ь dropped). Cyrillic keeps only its letters, in lower case, so a phrase is
found with its spaces or without, and `г.м.` as `гм`. Romanization folds γ→g,
q→k, ǰ→j, č→c, š→s, ö→o, ü→u and drops FVS digits and hyphens; bichig folds
away FVS, MVS and NNBSP. Latin typed for Cyrillic ("baatar") is transliterated
to Cyrillic first.

Entries matched equally well stand by their standing
(`src/lib/search/standing.ts`), one number for each entry: ordinary words, then
places, state bodies and people; people by how many bear the name; then `verified`,
`checked` and the rest. So `бат` gives the word before the name, and
`батмэнд`, which no word is written like, the name first.

- `src/lib/search/keys.ts` writes an entry's keys (`searchKeys`, from
  `keyedForms`, which also says which part of the entry each key is) and its
  `search_text` (`searchText`), and plans a query (`planQuery`);
  `src/lib/search/latin.ts` reads Latin as Cyrillic; `src/lib/search/sql.ts`
  builds the statement, which `src/lib/server/search.ts` runs.
- An English name's key has the prefix `=`, so that no English word meets a
  romanization.
- Bichig is keyed twice: as written (NNBSP read as MVS), and folded, with the
  prefix `~` so the two never meet. That way a query typed with a
  misspelling's exact FVS and MVS finds the misspelling ("did you mean"), not
  the word it folds to. Matches through a folded key (bichig without its FVS and MVS,
  romanization folded) come after every match of the query as typed, within a
  stage. A romanized query is also turned into script and matched as bichig.
- A query is cut at 100 characters (`MAX_QUERY`), longer than any entry, and
  looked up by at most 16 keys.
- The statement joins the query's keys, as a VALUES table, to `search_keys`:
  D1 refuses a compound SELECT of more than five terms, so it cannot be a
  UNION of one SELECT per key. It is at most four: exact, prefix, short
  prefix, substring.
- A key of one or two characters matches by prefix only keys of at most six
  (`search_keys_short`, a partial index), so that a first keystroke reads at
  most some ten thousand keys, not nearly sixty thousand.
- A key's row holds its entry's standing, so the matches are put in order, and
  cut to a page, before any entry is read. The rowid in `search_text` is the
  standing and then the entry's number (`textNumber`): FTS5 gives rows in that
  order, so the first 1,000 of a common trigram are the best, and a set's rows
  lie together. Both are written again when an entry's status, bearers or set
  change (`writeStatements`).
- `SearchOptions.set` keeps to one set of the dictionary (`/search?in=people`).
  `countSql` counts the matches in every set at once, whichever was asked for.
- Within each stage, rejected entries come after live ones. A row's `score`
  says how it matched (`decodeScore`): stage, rank, folded or not, and which
  Latin reading.
- Over 163,000 entries, on the local D1: a page of results with its counts
  takes 3 to 8 ms, a suggestion at most about 12, for one letter; D1 counts up
  to 26,000 rows read for one letter, under 8,000 for three or more.
- `src/lib/server/search.ts` runs it: `search` gives a page of hits, each an
  `EntrySummary` (`src/lib/ui/entry.ts`: number, bichig, romanization,
  Cyrillic, kind, status, replacement, and what it names, its abbreviations and
  English name when it has them) with its `gist`, the first sense of its
  definitions cut to about 80 characters, how it matched (the rank or
  `substring`, the stage, folded or not) and the form it matched (a Cyrillic
  spelling, an abbreviation, the bichig, the romanization, the English name, or
  the misspelling, for "did you mean"), with `hasMore`, `nextOffset`, `total`
  and `sets`, the matches in each set. `lookupSpelling` is `/s/[spelling]`:
  exact matches only, a Cyrillic headword, spelling or abbreviation, a bichig
  spelling or misspelling as typed, or a romanization turned into script and
  matched as bichig; one hit is the redirect, several a list. A rejected hit
  whose replacement is also a hit is not a choice of its own: `ийм` names the
  checked `eimü` and the rejected `iimü` that points to it, and goes to `eimü`,
  whose page lists `iimü` under "Replaces".
- `/api/suggest?q=` (`src/lib/server/suggest.ts`) gives at most ten live
  entries, exact and prefix matches, as `{ items: [{ id, bichig, roman,
cyrillic, match, text?, names?, short?, en?, gist? }] }`, `cyrillic`
  the headword, `text` the form matched when it is not (`ХХК` for `match`
  `short`), and `gist` cut to about 60 characters: one statement a keystroke.
  Only when there are none does it ask further: for the entries with the query inside
  them (`match` `substring`), and when nothing matches at all for `near`,
  `{ q, items }`, the closest words, as the search page finds them (`nearWords`), and
  what they start with.
  It is cached a minute in the browser and five minutes in the data centre,
  through the Cache API under the query lower-cased, since a Worker's responses
  are not cached otherwise.

### Shelves, definitions and lists

- A shelf is a set's live entries in the order of the script, `(bichig, id)`,
  read along `words_shelf` from an entry's place (`src/lib/server/shelf.ts`;
  the shape is `Shelf` in `src/lib/shelf.ts`). `/api/shelf?set=people` gives the
  start of one, `&after=<id>` or `&before=<id>` what follows or comes before an
  entry, `&at=<id>` both sides with the entry among them, `at` its place in
  `words`; `limit` is 40 unless given, 100 at most, on each side. A rejected
  entry is not on the shelf (`at` is -1), but the shelf opens at its place all
  the same. An unknown set or a malformed number is 400, an entry that is not
  there 404. It is cached as the suggestions are.
- `src/lib/server/definitions.ts` gives an entry's definitions in the order of
  the set, and `gists`, what each of a list of entries means in a line.
- `/w/[id]` and its history load the same (`entryPage` in `entry-page.ts`), since the
  word stands in one frame on both: beside the entry, its `version` and who checked it,
  `definitions`; `shelf`, 24
  words on either side, a rejected entry's opened at the right spelling it leads
  to; and from `related.ts` its `variants` (the other right spellings, through
  `variantOf`), `sameCountry` (through `code`), `places` (what its `within`
  names, by what the entry is there), `inside` (what lies in it: its soums, its rivers,
  a list for each kind of thing), `alike` (another word
  with the same headword, at most 12) and `homographs` (the same bichig, another
  headword), neither of them a spelling found wrong. An entry that lies in itself, one that is both an aimag and a soum
  of it, is not listed on its own page.
- `src/lib/server/phrases.ts` ties set phrases to entries, a phrase by its Cyrillic, which
  is all it has, and the words of an entry by its script too: `phraseEntries`, the entry that a phrase among the definitions has of its own;
  and for an entry of several words `parts`, the words it is made of as far as the
  dictionary has them (`stemsOf` takes the endings off, `likeness` says which entry is
  the word), and, where it has no definition, `said`, what the phrase of one of them
  says that it means.
- `src/lib/server/lists.ts` reads the pages that list a part of the dictionary,
  each through an index of its own: `named`, the names of one kind of thing, each with
  the places it lies in (a country once for each code, headed by its lowest number,
  which is its everyday name; an aimag with how many soums it holds); `nameCounts`, how
  many there are of each kind; `popularNames`, `nameLetters` and `namesFrom` for the
  hundred thousand names of people; `wordsOfKind`; and `abbreviations`. `partCounts`
  counts them for home, as those pages list them. A query uses a partial index
  (`words_named`, `words_kind`) only when the index's own condition stands in it word
  for word.
- `/` loads `today`, the word of the day with its definitions and shelf, and
  those counts (`src/lib/server/today.ts`). `day_words` lists the words fit to be
  one: ordinary single words with a first sense of 15 to 140 characters that is
  not marked old or coarse and does not only send the reader to another word;
  the verified ones, and those of the next standing too while there are fewer than
  1,000. Each Ulaanbaatar day (`dayOf`) takes the next, so that none comes
  twice until all have; a word rejected since the seed, or left without a meaning,
  gives its day to one an eighth of the list further on.

### The search pages

- The field is in the head of every page (`SearchField`, "Interface" below): a `GET`
  form to `/search`, which is all it is without JavaScript. Once mounted it is an ARIA
  combobox over `/api/suggest` (typing debounced 120 ms, each new ask aborting the one
  before and a late answer dropped: `combobox.ts`). Bichig can be pasted into it as it
  is, or written on the keyboard its button opens.
- `/search?q=&in=&offset=` sorts a page of 60 hits (`sortHits`,
  `src/lib/search/results.ts`): the entry a misspelling belongs to first, as "did you
  mean"; then the entries written just as asked, at most six, large, each with the
  start of its meaning (`Found`); then the rest on shelves (`Rack`), rejected
  spellings last. Its tabs are the sets that have a match, with how many, `in` one of
  them. Pages go by `offset`, numbered by `Pagination`. The same D1 batch counts the
  entries matched (`countSql`, at most `MAX_COUNT`, 1,000, shown as "1,000+"). A query
  that finds nothing gets `near` (`nearWords`): the words that start with it once one to
  four letters are cut off its end (never under two letters, rejected left out). It is
  `noindex`.
- `/` shows the word of the day as its own page would, on its shelf, and how much each
  part of the dictionary holds ("Shelves, definitions and lists" above).
- `/s/[spelling]` answers one entry with a 307 to `/w/[id]` in the language
  asked, several with a "which one?" list, none with a 404 from its own
  `+error.svelte`, which offers the search and a new word.
- Public pages that are the same for everyone call `publicPage(event, s)`
  (`cache.ts`), as every public page does (see above): one helper.
- `ScriptInput`'s words, drafting included, are `scriptInput_…` messages
  (`scriptInputLabels()` in `script-labels.ts`, which every page that shows the
  tool uses), in Cyrillic and English only: the tool lies flat in both modes,
  so the bichig site gives it Cyrillic. The sign-in mail (`mail_…`) and the
  Atom feed (`feed_…`) are the same: mail clients and feed readers cannot set
  bichig vertically. Their messages are looked up with an explicit locale.

## Feeds and crawlers

- `/changes.atom`: the latest 50 `word.create`, `word.edit`, `word.confirm`,
  `word.split` and `definition.*` events (`recentWordChanges`; the seed's imports are
  not changes), each titled in Cyrillic and English, linking the entry in its three
  languages, by its contributor's name or number. The feed is under CC BY 4.0, so of a
  changed definition it says that it changed, and never what it says. Cached five minutes.
- `/sitemap.xml` is an index of sitemaps, one per 2,000 entry numbers that
  hold a live entry, at `/sitemap.xml?page=n` (the same address, which the
  language prefixes leave alone). No entry is numbered between 53,652 and
  100,000, so the index passes over most of those and their addresses are 404.
  Each lists every live entry's three addresses, each with all three as
  `xhtml:link` alternates (`mn-Mong`, `mn-MN`, `en`) and the bichig one as
  `x-default`.
- `/robots.txt` keeps crawlers off the API and admin (in every language)
  and the export's files, and names the sitemap. It blocks no page that says
  `noindex` (search, accounts, sign-in, review, the suggest and split forms):
  a blocked page is never fetched, so its `noindex` would never be read. `ORIGIN` gives every
  absolute address.

## Export and snapshots

The builders in `src/lib/server/export/` take plain rows and arrays and return
text or bytes; the cron handler reads D1, calls them, and writes R2.

- Nightly, 03:00 UTC (`run.ts`, the cron `0 3 * * *` in `worker/scheduled.ts`,
  after the auth cleanup): the export writes `export/` in R2 from D1 with
  paged queries (`wrangler d1 export` refuses databases with FTS5 tables):
  `words/<shard>.jsonl` (`shards.ts`), `contributors.jsonl`
  (`contributors.ts`), `events/<first>.jsonl` (`events.ts`), `head.json`
  (`head.ts`). Each file is in the repository's canonical form, so the
  repository's `check:data` passes on it.
  - It is the state just after one event, the head it reads first (`read.ts`):
    events up to it, and an entry changed after it read as its last `word.*`
    event at or before it had it; one created after it is left out. An entry
    that changes during the read and moves behind it makes the export read
    again (`Moved`, three tries).
  - It checks every link and hash of the chain as it writes the events, and
    refuses to publish one that `check:data` would refuse.
  - Every file goes up before `head.json`, which goes last, and only then are
    keys the new export no longer has deleted, so a head never names a file
    that is not there. A file larger than 8 MiB goes up as a multipart upload,
    which no reader sees until it is complete. A file being written holds one
    part of it at most, and at most two files are open at once: entries come in
    the order of the script, so a letter's file is closed when the next begins,
    and only `other.jsonl`, which has entries both before the letters and after
    them, waits for the end.
  - Nothing is written when `export/head.json` already names the last event
    and its files are all there at their sizes, and contributors.jsonl is
    unchanged (a change of name or display is not an event). Nothing is
    written from an empty log either, so a site not yet seeded cannot empty
    the repository.
  - Over 163,000 entries and as many events it reads D1 in about 170 queries of
    2,000 rows, writes 37 files (100 MB) in 5 to 9 s, and peaks at about 81 MiB
    of the isolate's memory, half of it garbage not yet collected (V8 heap and
    buffers, read through the inspector under `wrangler dev`).
- `definitions/changes.jsonl` is the versions of definitions made by events up to the
  head. It goes to `export/definitions/changes.jsonl` and is not one of `files`, which
  are those of `data/`: `head.json` names it apart, last, as `definitions`:
  `{ name, lines, bytes, sha256 }`, and leaves that out while there are none; `name` is
  `definitions/changes.jsonl`. It is written before any other file, 200 versions at a
  time, and a version that is not what its event says, or an event without its version,
  stops the export there. The sync puts it in `definitions/`, and refuses one that does
  not begin with the committed file.
- Contributors: `{ "id", "name" }` for those shown by name, `{ "id" }` for
  those shown by number or without a name yet; never an email. Only `id`,
  `name` and `display` of a user row are read. A number with no row is listed
  as `{ "id" }`, so numbers still run from 1. A blocked person stays credited
  for what they did, under their name unless they chose their number: being
  blocked is not in the export.
- `head.json`, tab-indented, fields in this order: `event` and `hash` of the
  last event (0 and 64 zeros before the first), `at` (its time, or null),
  `exported` (when the export was written), the counts `words`, `contributors`
  and `events`, and `files`: every other file of the export as
  `{ name, bytes, sha256 }`, `name` being its path under `data/`, sorted.
  `check:data` checks a `data/head.json` against the files beside it.
- Monthly (`monthly.ts`, the cron `15 3 * * *`, an invocation of its own so
  that none of the export's memory is still in use): on the 1st,
  `snapshots/<YYYY-MM>/gege-toli-<YYYY-MM-DD>.jsonl.gz`
  (every entry, one per line, in bichig then id order), `.csv.gz`,
  `.sqlite.gz`, `SHA256SUMS` (`sums.ts`: `<hex>  <name>` lines, as
  `sha256sum -c` reads them), and `snapshots/manifest.json` (`manifest.ts`:
  `{ snapshots: [{ month, date, files: [{ name, bytes, sha256 }] }] }`, newest
  first, one entry per month, each listing its files and `SHA256SUMS`, by
  name, sorted). Gzip is `CompressionStream` (`gzip.ts`), streamed.
  - It reads D1 as the export does, as of one head, in one pass over the
    entries that feeds all three files. The manifest is written last, and a
    month already in it with its files at their sizes is left alone, so the
    job runs every night: on the 1st it takes the month, and if that night
    fails the next night takes it, dated that day.
  - The SQLite file is in memory until it is gzipped, so it has neither the
    event log, which is in `/data/events/` and the repository, nor any index
    beyond its keys: with both, this many entries took the job past 300 MiB.
    sql.js writes it in place into an array of `SQLITE_BYTES` (32 MiB) made for
    it (`openInPlace` in `sqlite.ts`): by itself it keeps moving the file to
    larger arrays and copies it to export it, which alone put the job over the
    isolate's 128 MB. Over the same 163,000 entries the file is 22 MiB and the
    job peaks at about 105 MiB in 3 to 5 s, of which about 80 are in use: 21 are
    sql.js's own WebAssembly memory, which the inspector does not count. Past
    `SQLITE_BYTES` the snapshot goes out with the JSONL and CSV only, the
    manifest says so by what it lists, and the cron fails that night so the log
    shows it. An entry takes about 140 bytes of the file, so that is at about
    240,000 entries: before then the SQLite build must move out of the Worker,
    into the sync workflow.
- CSV (`csv.ts`): RFC 4180 (CRLF, fields quoted only when they hold `"`, `,`,
  CR or LF), UTF-8 without a BOM, a header row, then one entry per row in
  bichig then id order. Columns: `id`, `lang`, `bichig`, `roman`, `cyrillic`,
  `short`, `en`, `kind`, `pos`, `names`, `code`, `within`, `origin`, `bearers`,
  `status`, `misspellings` (their bichig), `unstableN` (`true` or empty),
  `variantOf`, `review_by`, `review_date`, `review_basis`, `replacedBy`; the
  items of a list are joined with `"; "`, so the three of the reviews line up, and
  `within` says before each place what the entry is there (`soum 108813; river 108820`).
  Invisible characters are real characters, not escapes: the file is a download for matching text, never
  committed.
- SQLite (`sqlite.ts`, sql.js): tables `meta (key, value)`; `words`, one row an
  entry with its single values (`en`, `code`, `bearers`, `unstable_n` 0 or 1,
  `variant_of`, `replaced_by`); one for each list, keyed by entry: `cyrillic` and
  `short` (`word_id`, `position`, `spelling`), `reviews` (`word_id`, `position`,
  `contributor`, `date`, `basis`), `pos` (`word_id`, `position`, `pos`), `names`
  (`word_id`, `name_of`), `lies_in` (`word_id`, `name_of`, `place_id`: the entry's
  `within`), `origin` (`word_id`, `position`, `lang`) and
  `misspellings` (`word_id`, `bichig`, `roman`); and `contributors` (`id`,
  `name` as JSON, and the full name in `bichig`, `cyrillic` and `latin`).
  `PRAGMA user_version` is 1. The monthly job imports it with
  `await import()` only, and hands it sql.js's `dist/sql-wasm-browser.wasm` as a
  compiled `WebAssembly.Module` from a `.wasm` import, since a Worker cannot
  compile WebAssembly from bytes. sql.js costs about 57 KB of JavaScript and
  688 KB of WebAssembly (about 356 KB gzipped) of the Worker's size.
- `.github/workflows/sync.yml` runs at 03:30 UTC and by hand: it fetches
  `/data/head.json` from `vars.TOLI_ORIGIN` (default `https://toli.gege.mn`),
  stops quietly if the site gives no head, and if its event, hash or list of
  files (names, sizes, SHA-256) differs from `data/head.json` it downloads
  every listed file, and `definitions/changes.jsonl` if the head names it, checks
  each size and SHA-256, checks that the export continues the committed log
  (`scripts/check-sync.ts`, `src/lib/events/sync.ts`), replaces `data/words/`,
  `data/events/`, `data/contributors.jsonl`, `data/head.json` and
  `definitions/changes.jsonl`, ties `definitions.jsonl` to the entries again
  (`scripts/definitions.ts`; what was written here stays with the entries its lines
  name), runs `check:data`, and commits `Sync from <host>: event N` as
  `github-actions[bot]`.
- The continuation check fails the run, naming each problem, unless the
  site's head event is at or after the committed one; the committed head's
  event is in the site's event files with the same hash, in the file of its
  number and written byte for byte the same; every committed file before that
  one is byte-identical on the site and none is missing; and the head's own
  file starts with the committed one, as `definitions/changes.jsonl` does with
  its own. So a site that rewrote, reordered or cut short its log (a restore from
  an old backup, a bug, a hand on the database) cannot take the mirror with it:
  the run stops, and a person looks. With nothing committed yet (no head, or
  event 0) it takes the first export.

- `/data/<path>` serves `export/<path>` and `/dl/<path>` `snapshots/<path>`
  (`serve.ts`), only for paths of the export's and the snapshots' shapes (a
  snapshot's file named for a day of its own month), 404 for anything else.
  GET and HEAD, `ETag` from R2 with `If-None-Match` (304), `Last-Modified`,
  CORS for any origin, `X-Content-Type-Options: nosniff`. Types:
  `application/json` for `head.json` and `manifest.json`, `application/jsonl`
  for the export's files, `application/gzip` (never a `Content-Encoding`) and
  `text/plain` for `SHA256SUMS`. `Cache-Control`: `head.json` 60 s, the rest
  of the export and the manifest 300 s, a snapshot's files a day. Snapshot
  files are `Content-Disposition: attachment` and take one byte range (206,
  416 past the end, `If-Range` by ETag).
- `pnpm run export:local` runs the export against the local D1 and R2 (those
  of `pnpm run dev`), writes it into `export-local/data/` and
  `export-local/definitions/` (ignored by git) and checks it as `check:data` would; with `--snapshot` it takes the month's
  snapshot too, into `export-local/snapshots/`.

## Editorial flow

`src/lib/server/editorial/` holds it. Every function takes the `D1Database`
and the acting `SessionUser`, re-reads that person's role and block from
`users` (a session made before a demotion carries the old role), checks
`can()` itself, and commits each public change in the batch that appends its
event. Refusals are `EditorialError` with a code (`forbidden`, `not-found`,
`invalid`, `state`, `stale`, `unchanged`, `duplicate`, `same-editor`,
`too-large`, `limited`) and problems; pages map the codes to messages.
`limited` carries `retryAfter`, in seconds.

### Suggestions

A suggestion proposes a `Word` without `id`, `status` and `reviews`: a new
entry (`kind` `new`) or a change to one (`edit`, written against the entry's
`version`, kept as `base_version`). It must pass `wordProblems` and the rules
across entries that `changeEntry` applies, as if accepted, and differ from the
entry (compared in script: two romanizations of one bichig are one spelling;
the same words on a rejected entry ask to bring it back). A person has at most
one undecided suggestion per entry, and per bichig for new entries. Evidence
and comments are up to 2000 characters, a decision's words up to 1000, and a
proposal's bichig up to 200, its romanization 250, its English name and each
Cyrillic form 200, each abbreviation 30, with at most 40 Cyrillic forms, 10
abbreviations and 32 misspellings (each misspelling's bichig and romanization
as the word's), `lang`, `kind` and `pos` 32 (`LIMITS` in `editorial/common.ts`,
about twice the longest in the data: a court's name of over 80 letters, a
person's name written 22 ways). Anything over a limit is `too-large`, checked
before the proposal is read further.
`openSuggestion`, `addComment` and `vote` each count against the person's
limits (`limitUser`, `auth/limits.ts`) and refuse past them as `limited`; a
suggestion is counted once its proposal reads cleanly, outside the
transaction, so a retried race is not counted twice.

No change loses what its form did not show. `code`, `within`, `origin`,
`bearers` and `variantOf` come with the import and no page sets them, and of
several `names` the form asks for the first: `keepUnshown`
(`src/lib/editorial/diff.ts`) gives a proposal the entry's own, as far as what
the proposal names can have them (an entry that becomes an ordinary word has no
`within`, one said to be another kind of place lies where it lay, and only one that
names several places lists itself there). It runs
when a suggestion is written and again when it is applied, against the entry as
it then stands, so that what changed there meanwhile stays. `names`, `short` and
`en`, which a form may show, stay as the entry has them when a post does not
carry them at all.

States:

| state       | means                                                                              |
| ----------- | ---------------------------------------------------------------------------------- |
| `open`      | waiting                                                                            |
| `proposed`  | a reviewer endorsed it (not their own)                                             |
| `pending`   | an editor accepted a change to an entry someone else confirmed; waits for a second |
| `accepted`  | applied: the entry changed in the same batch                                       |
| `rejected`  | with a reason code, and words for `other`                                          |
| `withdrawn` | by its author while undecided                                                      |

- `open` → `proposed` (reviewer+), → `accepted` or `pending` (editor), →
  `rejected` (editor any code; reviewer `spam` or `duplicate`, not on
  `pending`), → `withdrawn`. `pending` → `accepted` (a second editor), →
  `rejected` (an editor), → `withdrawn` only by an author who is also the
  editor who accepted it (their own direct change). Nobody rejects their own
  suggestion; they withdraw it.
- Accepting applies the proposal through the entries layer against
  `base_version`, and is the editor's confirmation of the entry as it then
  reads. If the entry has moved since, it is refused as `stale`; the editor
  compares again and accepts with the entry's current `version`.
- A change to an entry that someone other than the editor has confirmed becomes
  `pending`, unless the owner accepts it: `decided_by` is the first editor,
  `verdict` what they say of the entry (`checked` when they confirm it,
  `unchecked` when they do not, `rejected`), `base_version` the version accepted
  against. Nothing changes in the entry. `agree` by another editor (or the owner)
  applies it, sets `second_by`, and confirms the entry for both of them. The first editor cannot agree, nor accept
  again, and neither can the suggestion's author (`same-editor`): the change
  would rest on one editor's judgment besides their own. The second is refused
  if the entry moved since (`stale`) or the first is no longer an active
  editor (`state`: demoted, blocked, or their account deleted, which keeps the
  role on the row); either way an editor may reject it, and it can be
  suggested again.
- Votes (`1`, `-1`, or `0` to take one back; one per person, never on one's
  own, only while undecided) and comments (any state; reviewers hide and show
  them, the owner's only the owner, and a hidden one is shown again only by
  someone of at least the hider's role as it is now) are not events.
- `getSuggestion` gives the page the diff, field by field, against the entry
  as it was at `base_version` (from its history: version _n_ is its _n_th word
  event), and, for an undecided one whose entry has moved, against the entry
  as it stands.

### Definitions

A definition is suggested, decided and changed as an entry is, by the same roles, in
`src/lib/server/editorial/definitions.ts`, with these differences:

- A suggestion of one has `kind` `definition`, its entry as `word_id`, and for
  `proposal` a `DefinitionProposal`: `{ n?, senses }`, without `n` for a new one and
  with no senses to take one out. `base_version` is the definition's version. A
  person has at most one undecided suggestion per definition, and one new one per
  entry; it does not stand in the way of a suggestion on the entry itself.
- One editor decides: a definition has no confirmations, so `pending` never happens,
  `verdict` stays NULL, and accepting one confirms nothing about the entry and does not
  touch its version. If the definition has moved since, it is `stale`.
- An editor adds, changes or takes one out without a suggestion (`changeDefinition`),
  with a reason and the version they looked at.
- The senses must pass `sensesProblems` and `DEFINITION_LIMITS`; a new one goes under
  a live entry only, and so does one that was taken out, which a change brings back. A
  definition of several entries changes under all of them.
- One written here may not come to say what is said already. Of a sense's text, what its
  phrases mean and the examples of both, each that is new to the definition is compared,
  by its letters and digits alone, with whole texts in whatever place, phrases' names
  too:
  - under the same entry, with every version of the set's definitions, and with those
    written here as they stand (`sense 1 repeats definition 7: change that one`);
  - if it has three words or more, with every version of the set's under any entry
    (`sense 1 copies definition 7`).

  A shorter one may be anybody's, and part of a text is not the text. The set's
  definitions of no entry are not in the database, so nothing is held to those.
  Accepting a suggestion checks again. The set is read once for all the texts of a
  proposal, in some 40 ms for one and never much over 350 (`setWith`).

- The words of a decision, of marking one proposed and of a direct change go into the
  log and the feed, under CC BY 4.0. If a text of three words or more is in them, from
  the definition as it stands or as it would be, they are refused:
  `the reason quotes the definition`. A phrase may be named. The reason of a rollback,
  which is of many things, is not checked.
- `getSuggestion` gives its page `definition`, the senses before and after, in place of
  the `diff` of an entry; `definition.version`, as it stands, is what a stale one is
  accepted with.
- A rollback takes back a person's `definition.*` events as it does their word events:
  to the version before their first in the window, or taken out if they added it, and
  skipped (`changed-later`) if somebody else changed it since. They count against the
  same 100. It puts back what stood there and asks nothing more of it, so it alone may
  bring a definition back under an entry that was rejected since.

`/w/[id]/meaning` is the form ("The editorial pages" below): a new one, or with `?n=` a
change to one. It sends a suggestion, or changes it at once for an editor with a fresh
passkey check.

### Statuses

`status` follows from `reviews`, the editors who have confirmed the entry, each
once, by date (`standingWith` in `src/lib/words.ts`; the checks hold the two
together): nobody, `unchecked`; one or two, `checked`; `VERIFIED_BY` (three) or
more, `verified`. The reviews of a `rejected` entry are who rejected it. A
review's `basis` is `reviewed`, or `rule` for an entry approved by a general
rule without a look at each; only the first list has those, and an editor's own
look turns theirs into `reviewed`.

- `confirmEntry` adds the editor's own confirmation, a `word.confirm`: at once,
  waiting for nobody, without a reason, once an editor.
- A change to how a word is written (`bichig` or `cyrillic`) ends every
  confirmation but those of the editors who make it; a change to anything else
  leaves them (`judged` in `editorial/proposal.ts`).
- An edit says whether its editor confirms the entry as they leave it
  (`confirm`); one who does not takes back their own earlier word.

### Direct editor actions

An editor edits, rejects (with an optional `replacedBy`) or splits an entry
without a suggestion, each with a reason and the version they looked at. On an
entry that nobody else has confirmed, or by the owner, it applies at once. On
one that someone else has confirmed it is filed as a suggestion by that editor (`kind` `edit`, or `split` with `proposal` `{ keep, into }`),
already accepted by them and `pending`: `suggestion.open` and
`suggestion.accept { pending: true }` in one batch. A second editor's `agree`
applies it as above. A split needs at least two Cyrillic headwords, gives each
part some of them and none to both, and confirms both parts. The part
that stays keeps all else the entry says; the new one takes its `names`,
`code`, `within`, `origin` and `unstableN` (`splitParts`), but not its
abbreviations, English name or count of bearers, since nobody has said which
part those belong to. A part of an entry that is `variantOf` another stays so
while it shares a Cyrillic spelling with that one.

Rejecting an entry, directly or by a rollback, takes its `variantOf` away. One
that live entries are `variantOf`, or that rejected ones are `replacedBy`,
cannot be rejected before those are changed.

### People

- Contributor → reviewer: one editor. Reviewer → editor: one editor asks, a
  second agrees. Demoting or blocking an editor, and unblocking one, the same.
  The owner does each alone, and `set-role` (contributor, reviewer or editor)
  is the owner's only.
- Promotion by an editor needs `eligibility()` met: accepted and decided
  suggestions and the first one's date from `suggestions`, time as reviewer
  from the last `role.change` to `reviewer`, the checked name from
  `users.verified`, which an editor marks from the person's admin page after
  checking the name against an official document (`setVerified`; it is not an
  event). The owner promotes without it. An editor's checked name then changes
  only as "A checked name" says.
- A request that waits is a `role_requests` row, one open per person. The
  second agrees by taking the same action or through `agreeRequest`, and so
  does the owner, whose doing so carries the request out (`first` is still
  the editor who asked) rather than acting alone over it; the
  editor who asked can withdraw it and another editor can decline it
  (`cancelRequest`), but never the person it is about. It is void once the
  person's role has changed, and cannot be agreed to once the editor who asked
  is demoted, blocked or has deleted their account (`state`); it is then
  declined. Carrying
  it out appends `role.change` with `first`, and its reason is the request's.
- Blocking is not public and not an event: `users.blocked_at` and
  `blocked_reason`, and a row in `blocks` for each block and unblock with who
  did it. A blocked person can do nothing.

### Rollback

An editor rolls back one person's changes in a window `[from, to)`. Their
changes are word events they appended, or that came from a suggestion they
opened or accepted. For each entry with such an event in the window:

- someone else changed it after their first change there, or they did after
  the window: skipped (`changed-later`), with those later events;
- it would undo the confirmation of someone other than the person rolled back and
  the editor doing it, and that editor is not the owner: skipped (`confirmed`);
  that takes a second editor, so it is done by hand;
- otherwise it is restored to its doc just before their first change in the
  window (exactly, reviews and all), or, if they made it, rejected, pointing to
  the entry it was split from when that one stays live; if it already is so,
  nothing is written.

Their undecided suggestions opened in the window, and the suggestions they
accepted in it that still wait for a second editor (`pending`, theirs as the
first editor), are rejected (`other` by default): rejection is the one way
out of `pending` the event log has, as when a first editor is demoted. Their
comments written in the window that are shown are hidden, by the rolling-back
editor at the rollback's time with its reason as `hidden_reason`, and their
role requests made in the window that are still open are cancelled
(`second_by` the editor, `closed_at` the rollback's time). Comments and
requests are not events (votes and comments are opinions, not in the chain;
a request is a row until it is carried out), so these are rows changed in the
rollback's batch, not events of their own, and a hidden comment is shown
again as any is. `planRollback` is the dry run: the same computation,
returning what would be done, changing nothing; `rollback` recomputes it
inside the transaction and refuses unless it can do all of it (the rules
across entries judge the restored entries together), and, given `expect`
(`planDigest` of the dry run shown), unless the plan is that one (`stale`).
One batch: the `rollback` event, the entries' `word.edit` events, the definitions'
`definition.*` events, the `suggestion.reject` events, all with the rollback's
reason, and the comments' and requests' rows. At most 100 entries and definitions
together, 300 suggestions and 300 comments; past that, narrow the window. Nothing is deleted: every undone event stays in
the history.

### The editorial pages

`/w/[id]/suggest`, `/w/[id]/meaning`, `/new`, `/suggestions`, `/suggestions/[n]`,
`/review` and `/w/[id]/split` load and post through `src/lib/server/editorial/`
(`pages.ts` for the queue, the people named and the duplicate check,
`post.ts` for reading the word form and turning refusals into field errors).

- Every form posts without JavaScript. ScriptInput needs it, so the page
  first renders a romanization field (`roman`, `misspellingRoman`), which
  the server reads with `parseRoman`; with JavaScript, ScriptInput posts the
  script itself (`bichig`, `misspelling`). Where a posted spelling is the
  entry's own, the entry's romanization is kept: one bichig has several.
- The word form (`WordForm`) is the same for a suggestion, a new word and an editor's own
  change (`direct`), on three panels in the order a person thinks of a word: how it is
  spelled, what it is, and why, which stays in sight beside the other two with what the
  form changes and the way to send it. An editor's own change asks for a reason in place of
  evidence, and is read with `readWordPost(data, { suggested: false })`.
- It asks first whether the entry is a word or a name. Of a word it asks its
  `kind`, its parts of speech (`pos`, then `pos2` and `pos3` once there is one before
  them: `PosFields`) and whether it is of a people or a language; of a name, what it names
  (`names`, one of the kinds in their groups). Either may have abbreviations (`short`, one
  input each) and an English name (`en`), but for the name of a person. `kindOf` in `form.ts` puts right what the fields say
  between them: one word in Cyrillic is no phrase, and what names a river is a name. A proper name keeps its Cyrillic as
  typed, but for ', which becomes ’; anything else is lower-cased. Words stand
  one space apart, and a comma against the word before it («жижиг, дунд
  үйлдвэр» is one form, so a list of forms is never split or joined at commas:
  a form has an input for each, and the feed uses semicolons). A list with no
  rows posts nothing, so `en`, which is always posted, tells the server that the
  form shows `short` (`readWordPost` in `post.ts`).
- **The form of a meaning** (`MeaningForm`) has a panel to each sense, with its text, its
  kinds (`KindPicks`), examples a line each, and all its set phrases (`PhraseRows`), and
  beside them what changes, how the person knows, the licence and the way to send it. Every
  field is posted under a name that says its sense and phrase (`s0-p3-meaning`:
  `meaning.ts`), and nothing is hidden, so a form cannot drop what it did not show. The
  buttons that add, move and take out a row post it to `?/arrange` without JavaScript,
  which writes nothing and gives it back so arranged. A form given back, so or refused,
  goes on from the version it was made of, and only once it was told that it is `stale` from
  the newest: nobody's change is undone unseen. A sense that said something cannot be left
  with its phrases alone, since a page shows no kinds or examples of such a one; one of the
  set that never had a text goes on without (`errorsIn`). A text that is there already leads
  to the definition that has it, or had it before it was taken out. Taking the whole
  definition out is a form of its own under it: a form sent empty is a mistake, never a
  removal.
- **What changes in a definition** (`SensesDiff`, `senses-diff.ts`) is shown by sense and
  phrase, with the words that changed marked in the text and what stays counted; in a list
  of events, only the first changes, cut to what is around them.
- A meaning is turned down for other reasons than a spelling (`reasonsFor` in `words.ts`).
- The diff the suggestion page shows is computed by `getSuggestion`; the
  form's live preview runs the same `diffProposal`, which therefore lives in
  `src/lib/editorial/diff.ts` (re-exported by the server's `proposal.ts`). In a list
  a suggestion says in a few words what it comes to (`changes.ts`).
- The decision is one form (`Decide`) with one set of posts (`deciding.ts`), on the
  suggestion's own page and in `/review`, which shows one suggestion at a time: the word
  large, all there is to decide it by, the decision on a panel at the right, and the rest
  of the queue on a shelf under them. Keys walk through it: the arrows lead to the one
  before and after, Enter ticks that it was read and, once more, goes forward with it,
  Delete opens what turning it down asks for. After a decision the next one is there.
  How many wait for the person signed in (`waitingFor`) stands in the head of every page.
- **An editor vouches for one word at a time**, on purpose: saying that a word is right
  never brings up another to say it of. On the word's own page (`Vouch`) it is one press
  that leaves them where they are, and nothing there leads to the queue. Both places post
  the same action, `confirm` (`confirming` in `deciding.ts`), for the version that was
  read, and nothing has to be ticked.
- **What nobody has checked** waits for editors in a part of that queue
  (`/review?tab=unchecked`, `QuickCheck`). Enter says that the word is right as it stands.
  It then stays, with «Шалгасан» where the button was and no list of the others under it,
  and Enter does nothing more: the next comes when it is asked for, by its link or the right
  arrow. The page holds that one already, so it is there at once. Any word that `?at=` names
  stays the same way once it waits no more, whether it was confirmed or rejected on the
  entry's own form, which Delete opens and which comes back to the queue, or by somebody
  else. A press on a word that somebody saw to meanwhile is refused beside it as it is now.
  `uncheckedFrom` (`unchecked.ts`) reads three sets, each along an index: the words in the
  order of the script, where those of one root come together, people's names, the most
  borne first, and the other names by number. The tab goes on from the entry the editor
  confirmed last (`lastConfirmed`), here or on the word's own page, `?set=` starts a set, `?at=` opens at one entry.
  Entries that may hold several words (`?tab=split`) are gone
  through the same way, with a link to split one.
- A split is picked on a panel beside both entries as they would then be, which follow
  what is picked as it is.
- A refusal comes back as `{ errors: { field: key } }`, shown beside the
  field in the page's language (`src/lib/editorial/errors.ts`).
- Every decision on a suggestion has a box to tick that the change and its
  evidence were read; accepting a stale suggestion posts the version of the entry, or of
  the definition, as it stands,
  so it is accepted only against what the editor saw. After an action the
  page comes back with `?done=` and says what happened.
- Suggestions, comments and votes count against `limitUser`; past the limit
  the form says so (429).
- A reviewer hides a comment with a reason (`comments.hidden_reason`), shown
  to reviewers and up; showing it again clears it.
- Each load and action starts with `src/lib/server/guard.ts`; an editor's
  decision without a fresh passkey goes to the passkey check and back.

## Interface

- **The design is a shelf.** A dictionary is words standing side by side in the
  order of the script, so a page is a word, large, and the shelf it stands on.
  Paper, ink, one accent, and a hairline where something begins: no shadows, no
  icon that only decorates. A page says what there is to say in the open, in its
  order; one with much to say has tabs, each with an address and a name that says what
  is in it, never a fold that says "details". Nothing is said that is seen.
- **What one reads stands on the bare page, what one works with on a panel**
  (`Panel`: a sheet a little lighter than the paper, in a hairline): a step of a form, a
  setting, a decision. So it is seen at once where a page wants something, and each has
  one thing to press, at its end. `Panels` sets several side by side, with what the page
  asks for once the rest is done in sight beside them (`beside`, `in-sight.ts`); a page that
  asks for one thing, or says one, is a `Gate`, a single panel in the middle of the window.
- **One shell** (`Shell.svelte`) for every language. `Head` holds the site's
  mark (`Mark`: Gege's own with a handle, since «толь» is a mirror too; a shape and no
  word, so it is the same beside every script), with the
  site's name beside it where words run across, the search field, for someone signed in
  a new word and, for who decides, the queue with how many wait (`Shortcuts`), their
  account (`AccountMenu`), and the language (`LanguageMenu`: a pill with a
  globe and ᠮᠣ, MN or EN, which opens the three); on a phone the field has a line of
  its own. `Foot` lists the parts of
  the dictionary and the pages of the site (`nav.ts`), and says whose the words,
  the meanings (toli.query.mn's, and the contributors') and the counts are (`site.ts`), with the choice of the script's typeface
  under it (`Faces`). Every page scrolls down, in both
  modes; nothing scrolls sideways but the shelf.
- **The offer of another language** (`LanguageOffer`) is made only on the
  bichig site, only to a browser that prefers Cyrillic or English and has
  not chosen, in the head beside the switch, where there is room for it: nothing
  moves as it comes. An account that is signed in takes its place.
- **One component per page, laid out by mode** (`isVertical()`): pages build
  from `src/lib/ui` and `src/lib/shelf`, whose components lay themselves out in
  either mode. **A bichig page is read from the left and fills the window**: its title
  stands down its left, as on the spine of a book (`Page`), a part's title down the
  left of the part (`Part`), every label is a column, and parts, panels, paragraphs
  and the items of a list stand side by side for as far as the window goes, then go on
  in a band under the first. A long text goes on in the next column when one is
  `--down` tall, so a paragraph is a block that the page flows past, never a row
  that runs off to the right. On a phone the title comes first and the page under
  it; the title is given the length its columns come to, known from its letters,
  since a box round text that wraps stays as long as the text could have been.
- **A field on the bichig site** (`Field`) is one box as tall as its label, which stands in
  a strip at its left, with what is typed at its right. A choice from a few has them all
  in sight as columns; of many, the chosen one stands in the field and a press opens them
  over the page (`Select`: radios in a popover, which works without JavaScript), since the
  script cannot stand in a browser's own list.
- **What is Cyrillic or Latin stays across** on the bichig site too: meanings,
  captions under words, what a person wrote (`.quoted`), code, hashes, the names
  of files, form fields. A number or a date among columns lies on its side
  (`.figure`).
- **The word** (`src/lib/entry/WordPage.svelte`, the frame of its page and of its
  history) stands large at the left with nothing round it, over the one thing most come
  for, a button that copies it. At its right is its Cyrillic, what it is in a line with how
  far it was checked (`Title`, `facts.ts`), and the words written like it, up to five of
  them, told apart in a word or two each (`Which`, `alike.ts`: which хар is which); more
  wait at the end of the page (`Alike`). On the bichig site its name stands under it.
- **What is known of a word** is on one page for nearly all of them: every sense with its
  examples and phrases (`Meanings`), then how it is written (`Written`): how far the
  spelling can be trusted and who checked it, how it is often mistyped, its other right
  spellings, the words it is made of; and at the end, in one quiet line, what few look
  for: a change to it, its romanization, how to cite it, its history. Nothing is folded.
  Where the dictionary does not define it and the phrase of another word says what it
  means, it says that, with the word it is from and the credit of the definition that has
  the phrase (`saidIn`).
- **A definition written here** has no number to say which of several words written alike it
  is of. It stands with the word that the dictionary's definitions under the entry are of, if
  they are all of one, and else apart, after them (`groupsOf` in `senses.ts`).
- **Whose a meaning is** stands under the senses it is for (`Credit`): toli.query.mn; the
  same, changed by the people named; or the people who wrote it here; each with its licence.
  Senses in a row with the same credit have it once, under the last of them, and one that
  two definitions share has the credit of both (`creditLines` in `senses.ts`). The quiet
  line has a link that adds a meaning and one that changes each definition
  (`MeaningEdits`), but on a rejected entry.
- **A word with much to say has tabs** (`isTabbed` in `senses.ts`: more than six set
  phrases, under at least one sense that says something): what it means, its phrases, how
  it is written, its history. Each is a link with an address (`tabs.ts`: `?tab=phrases`,
  `?tab=spelling`, `/history`), so all of it works without JavaScript, can be shared and
  gone back through; the first three are one page to a search engine. A sense says how many phrases
  it has and leads to them. The phrases (`Phrases`) are found by typing (`q`) and narrowed
  by sense or to those with an entry of their own (`of`), in the address too, which
  narrowing replaces rather than adds to. On a word without tabs `?tab=` says nothing.
- **What can be done with a word** depends on who reads it. A reader suggests a change,
  and is asked to beside the news that nobody has checked it. An editor changes it at
  once, and vouches for it there ("The editorial pages" above), on the tab of the spelling
  where there are tabs, which «Шалгах» leads to from the others; the queue is not offered.
  Of a person's name it is said how many bear it and, but to an editor, nothing of trust;
  it is never framed: a framed name can read as a death notice.
- A rejected spelling stands in red with the button that leads to the right one where
  others have the one that copies the word, and has no tabs.
- **The home page** shows today's word the same way (`src/lib/entry/Entry.svelte`): the
  word, its name and the first three of its senses.
- **The shelf** (`src/lib/shelf/Shelf.svelte`) stands at the foot of the window at home
  and at the end of a word's page: the
  words either side of this one, read on from `/api/shelf` at both ends, moved
  along by touch, trackpad, wheel and a pull of the mouse (`strip.ts`). It is open at the
  word of the page, or at the right one of a rejected spelling (`at`), in the middle of
  the shelf before any script has run where the browser can (`scroll-initial-target`). A
  press on
  a word glides to it. It is one stop for the keyboard, whose arrows walk along it.
  `Rack` is many words on shelves one under another (the lists, a search), `Row` a
  few, `Found` the words a query named, each with its Cyrillic and the start of
  its meaning.
- **A word's size is known from its letters** (`columnsOf` and `lengthOf` in
  `src/lib/ui/length.ts`, from a table of each letter's length in
  Bulga, `lengths.json`, written by `scripts/letter-lengths.ts`; `--stretch` in
  `layout.css` is how much longer another face runs), so a word is
  drawn at its size in the first paint, before any face has loaded, and nothing
  moves after. `Spelling` sets one at the largest size its place allows (`--max`,
  `--room`, `--across`), a phrase in as many columns as it is given, each word
  whole. A caption's width is known the same way (`caption.ts`), and a long
  Cyrillic word breaks at a syllable (`hyphen.ts`).
- **The search field** (`SearchField`) is a form that sends the query to `/search`,
  which is all it is without JavaScript. With it, what matches stands on a shelf
  right under the field as one types. The first match is marked and Enter opens it; the
  arrows walk along the rest, and the last column leads to all that was found. When
  no entry starts with the query, those with it inside them stand there, and when
  nothing matches, the closest words, with a line that says so; of these none is
  marked, so Enter searches. The field holds the word a page is about. Home and
  the empty search page focus it, so that one types at once: on a full load by
  `autofocus`, and what is typed before the scripts run is kept; within the site only
  where there is a mouse, since a phone's keyboard would come up over the page. Its
  button opens the bichig keyboard (`ScriptInput` in a `Dialog`), loaded only then.
- **Writing bichig** (`ScriptInput`): the word stands large in its column and is
  written there on a bichig keyboard (`ScriptKeys`, drawn under it for whoever has
  none), or beside it in romanization, each showing what the other writes. One line
  says whether it is right, with the fix. With `draft` it can be written from
  Cyrillic, which then comes first, since most know no romanization; it is not valid
  until it is confirmed. A spelling looked at
  closely, with all the linter has to say of it, is under "Details"
  (`ScriptDetails`).
- **What changed** in a spelling is two spellings side by side at one size, the old
  one dim, the letters where they part marked in both (`Compared`, `marked.ts`), each
  over its romanization, since many letters are drawn alike.
- **Numbers.** Every number is in Latin digits, in every language: counts
  grouped by commas (`53,643`), a Mongolian day as `2026.11.28` and an English
  one as `Nov 28, 2026`, a moment with its time in Ulaanbaatar
  (`2026.11.28 17:05`), all from `src/lib/shell/numbers.ts`. A day is always
  Ulaanbaatar's (`dayOf` in `src/lib/day.ts`), never the start of an ISO time:
  what a page shows, the day a person joined, the day a review is dated
  (the `date` of one of its `reviews`). Moments stay whole and in UTC wherever a machine reads them
  (an event's `at`, `<time datetime>`, the feed, the sitemap, `head.json`),
  and so do the names of the snapshots. There are no Mongolian digits and no
  upright numbers in a column; `text.ts` leaves digits as they are. Numbers and
  dates from data go through `sayNumber`, `sayNumeral`, `sayNumbered` (`№ n`),
  `sayDate` or `sayFigures` (`src/lib/ui/format.ts`) into `Figure.svelte`.
- **Focus.** One ring for the whole site, always seen. The first stop of a page
  leads past the head; home and the empty search page begin in the search field, after it. A busy `Button` is `aria-disabled`, not `disabled`, so a
  pressed submit keeps its focus. Touch targets are 44px in one direction at least,
  grown with `::after` where the box is drawn smaller.
- **Sending a form** (`src/lib/ui/submit.ts`). What comes of it is brought into
  the window and focused: refused, the first wrong field
  (`aria-invalid`, or `data-wrong` on what holds one), else the notice of it;
  done, the notice (`Notice` with `live` is `data-result`), else what the page
  names (`to`: the comment just posted), else the page's heading. Forms sent in
  place use `use:enhance={sent()}`, which clears the form when done (`keep` for
  a setting) and leaves the page where it stands when the answer is the page
  itself; the admin's, which the browser sends, are met by the root layout as
  the page arrives. Neither can be sent again while it is being sent
  (`guardSubmits`). A form with several fields has `novalidate`, so the server
  says all that is wrong at once, and what the browser itself finds wrong with a
  field is said in the page's words beside it (`ownWords` in `validity.ts`).
  `submit.e2e.ts` sends every form, in three languages, to a server of its own on
  a copy of the database.
- **Share card.** Every page has `static/og/toli-4.png` (named in
  `src/lib/ui/card.ts`), drawn by `pnpm run pictures` (`scripts/pictures.ts`) as an entry's
  is: «Монгол бичиг» standing in the script, and beside it in Cyrillic the site's name
  with what the site is. A new drawing takes a new name, since apps keep a picture by
  its address.
  An entry that is not rejected has its own instead (`Seo`'s `image`), below.
- **Share cards** (`src/lib/server/card/`). `/og/w/[id].png` is an entry's
  card, laid out as its page is: the word standing large at the left on bare paper, its
  Cyrillic beside it with what a name is of, and the mark with the site's name under
  the shelf's edge, in the day colours. It is drawn the first time it is asked for, in the Worker, and kept
  in R2 under `cards/<version>/<hash>.png`, the hash being of what is drawn and
  of the faces, so an edit or a new font makes another and an old one is only
  left behind. The page names it with the entry's time (`wordCard` in
  `src/lib/ui/card.ts`), since apps keep a picture by its address. The bichig
  is shaped by HarfBuzz (`harfbuzz.ts`, its wasm called directly: a Worker may
  not compile wasm from bytes, which the package's own glue does), because
  resvg's own shaping draws some words wrong. Letters go to resvg as
  outlines, so no font is read there. The faces are
  `src/lib/server/card/faces.generated.json`, which `pnpm run messages` writes
  (`scripts/card-faces.ts`, not committed): the shaping tables of Bulga and Zuram,
  the outlines their letters need, and Commissioner's. `script.ts` sets a word in them as
  the page does. A rejected spelling, no entry,
  a letter the faces lack, or any failure gives the site's card, never an error
  (`serve.ts`), for five minutes. `vite dev` cannot load the wasm, so there
  every card is the site's; `pnpm run preview` draws them. Raise `LOOK` in
  `serve.ts` when the design changes.
- **The script's typeface** (`src/lib/shell/faces.ts`). It is Bulga, or Zuram if the reader
  chooses it at the foot of a page; the browser keeps the choice in `toli-face`, and the
  server only reads it. `data-face` on `<html>` gives the family and how long its words run
  (`layout.css`). A new face is put on the page only once its file is there
  (`chooseFace` in `spine.ts`), so no word goes missing meanwhile. Bulga lacks the letters
  of other languages: `lacking` gives a text with one the class `rare`, which `layout.css`
  sets in Zuram whole, since letters of two faces do not join well.
  The words that show the two are outlines (`samples.generated.json`, by
  `scripts/card-faces.ts`), so no page loads a face only to show it.
- **Bold in bichig** is for the site's own titles (of a page, a part, a dialog, a notice)
  and what is strong in a text: they set `--weight` to `--bold`, 600, which `.mongol` goes
  by. A word of the dictionary, a person's name and all else is regular. Every weight of
  Bulga takes the same room, so no length depends on it. Zuram has one weight, and none is
  synthesized: there `--bold` is 400, and what is strong is a size larger (`--strong`).
- **Bichig link cards.** On the bichig site `Seo` also writes `bg:title` and
  `bg:description`, the page's title and lead in the script, for apps that can
  set it, invisible characters as references; the `og:` ones stay Cyrillic.
- **One `<svelte:head>`**, in `Seo`. In a page that also has a snippet named
  `head` the bundler of Workers takes the one for the other, and the page
  answers 500 in the built site alone; the browser tests run on the built site
  and open every page.
- **The spine.** `measureSpine` (`src/lib/ui/spine.ts`) measures where the
  face's spine stands once fonts are ready. vertical-ui's own also loads a blank font
  from a `data:` address, to find whether a nirugu is missing, which the policy
  (`font-src 'self'`) refuses; ours leaves that out, since the font is ours and
  has the nirugu, and the policy stays as it is.
- **Words.** Components take a `Label`: a parameterless Paraglide message
  (`label={m.close}`), `say(m.key, inputs)` for one with inputs, or a string of
  data. On the bichig site every word shown is bichig, `aria-hidden`, with its
  Cyrillic twin for screen readers (`Text.svelte`); accessible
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
  hairline, no shadows. Commissioner across, Bulga for the script, or
  Zuram if the reader chose it (above), all self-hosted in
  `static/fonts/` (`README.md` there). A status, a
  role or a state is a word among the others, never a badge. Each face falls back to
  the other (the script's have no Latin or Cyrillic, Commissioner no Mongolian digits),
  so neither drops to a system face; until Commissioner comes one stands in, in
  its proportions, and nothing moves when it does. `src/lib/ui/contrast.test.ts` computes
  every text and background pair the site relies on from `layout.css`, day
  and night: text 4.5:1, a field's edge (`--color-edge`) and the focus ring
  3:1.

## Code layout

Every module of `src/lib` is named below, by folder. Tests sit beside what
they test; `*.full.spec.ts` run over all of `data/` (`test:seed`,
`test:search`).

| path                                                | what                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/hooks.server.ts`                               | the host check, the user from the session, `lang`, `dir` and `data-mode` on `<html>`, invisibles as escapes (`escapePage`), the language redirect, security headers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/hooks.ts`                                      | `reroute`: a language prefix off the path; the files that are the same in every language have no address under one                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/app.html`, `app.d.ts`                          | the page skeleton; `Locals` and `Platform`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/lib/words.ts`, `contributors.ts`               | the public formats (an entry, a contributor), their canonical form and their checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/lib/sets.ts`, `shelf.ts`, `definitions.ts`     | the parts of the dictionary; a shelf as it is read; the format of the files of `definitions/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `src/lib/session.ts`                                | `SessionUser`, the roles in order, `rank`, `atLeast`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/lib/day.ts`                                    | the day and the time of day a moment is in Ulaanbaatar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/lib/cut.ts`                                    | a text cut short between two words                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/lib/people.ts`                                 | a person's name in the page's script, with fallbacks; `numbered` (`№ n`); `givenName` for the account menu                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/lib/diff.ts`, `history.ts`                     | an entry's changes field by field; the event views the history, changes and log pages are given                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/lib/events/`                                   | `event.ts` the event types and the public line, `hash.ts` the chain's hash, `check.ts` the checker of `data/events`, `changes.ts` that of `definitions/changes.jsonl`, `sync.ts` what the sync workflow checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/lib/search/`                                   | `fold.ts` folding (shared with the browser), `keys.ts` an entry's search keys, `standing.ts` the order of entries matched equally well, `latin.ts` Latin-typed Cyrillic, `sql.ts` the search statement, `results.ts` the groups of a results page; `test/words.ts` reads `data/words` for tests (`loadWords`) and an in-memory search database                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/lib/bichig/`                                   | `roman.ts` romanization, `codepoints.ts` code points, `findings.ts` the checks, `draft.ts` drafts from Cyrillic, `keyboard.ts` a bichig keyboard laid out as the real one, `labels.ts` ScriptInput's words                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/lib/content/`                                  | the long texts (`about`, `policy`, `terms`, `privacy`: Markdown in `.ts`), `markdown.ts` their renderer, `reasons.ts` rejection reasons, `glossary.ts` the terms (statuses, roles, kinds, parts of speech, bases); `index.ts` a text in a locale                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/lib/shell/`                                    | `locale.ts` the languages and their addresses (`localize`, `localizeAt`, `delocalize`), `text.ts` bichig interface text as romanization, `numbers.ts` counts, days and moments, `nav.ts` the places, `site.ts` the site's address and whose its contents are, `mark.ts` the outline of the site's mark, `faces.ts` the script's typefaces; `Shell`, `Head`, `Mark`, `Foot`, `Faces`, `Shortcuts`, `AccountMenu`, `LanguageMenu`, `LanguageOffer`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/lib/ui/`                                       | the components, each laid out in either mode (`Page` and its `Part`s, `Panel`, `Panels` and `Gate`, `Field` and what goes in one, a file too); `words.ts` the `Label` they take (`say`, `spoken`), `format.ts` numbers, dates, sizes and their twins (`sayNumber`, `sayNumbered`, `sayDate`, …) and glossary labels (`termLabel`, `statusLabel`, `roleLabel`, `kindLabel`, `posLabel`), `length.ts` how long a word runs (`lengths.json`), `hyphen.ts` where a Cyrillic word may break, `events.ts` what each event and field is called, `changed.ts` and `differ.ts` what a change did and where two spellings part, `entry.ts` an entry in a list, `html.ts` `escapeHtml` and invisibles as references, `icons.ts`, `card.ts` the share card, `submit.ts` what comes of a form, `validity.ts` what the browser finds wrong, `pagination.ts`, `combobox.ts`, `caret.ts` the caret in a column, `copy.ts`, `in-sight.ts` what stays in sight beside a longer column, `spine.ts`, `script-labels.ts` |
| `src/lib/shelf/`                                    | words standing side by side: `Shelf` and `strip.ts` that moves it, `Rack`, `Row`, `Found`, each word a `Column` or a `Spelling`, `caption.ts` how wide its caption is; `Index` and `letters.ts` the letters a list opens at, `Parts` the parts of a long page                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `src/lib/entry/`                                    | an entry's page: `WordPage` its frame, `tabs.ts` its tabs and their addresses, `Title` and `facts.ts` its name and what it is in a line, `Which` and `alike.ts` the words written like it told apart, `Alike` a long list of them, `Meanings`, `Phrases`, `SetPhrase` and `senses.ts` what it means, `Credit` whose that is, `MeaningEdits` the ways to change it, `Written` how it is written and how far that is sure, `Vouch` an editor's word for it, `CopyRow` and `cite.ts` what is copied; `Entry` the word on the home page                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/lib/info/`                                     | `TextPage.svelte`, the about, policy, terms and privacy pages' one layout                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/lib/account/`                                  | `name.ts` and `NameFields.svelte` the name form, `spell.ts` a name's bichig from its Cyrillic, `OwnName` the name as it is shown, `passkeys.ts` and `PasskeyAction.svelte` the passkey ceremonies' browser side                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/lib/editorial/`                                | what the editorial pages share with the browser: `diff.ts` the proposal and its diff, `form.ts` the word form, `split.ts` a split, `marked.ts` where two spellings part, `meaning.ts` the form of a meaning, `senses-diff.ts` what changes in one, `errors.ts` field errors, `words.ts` reasons and suggestion states in words, `paths.ts` list addresses, `types.ts`; `WordForm` with `SpellingInput`, `TextRows` and `MisspellingRows`; `MeaningForm` with `KindPicks` and `PhraseRows`; `LargeWord`, `Proposed`, `Compared`, `DiffView` and `SensesDiff` what is proposed; `Decide` and `Decision`; `QuickCheck` an unchecked entry, the next when it is asked for; `SuggestionItem`, `Person`, `Tally`, `Older`, `Line`                                                                                                                                                                                                                                                                         |
| `src/lib/admin/`                                    | the admin pages' components (`Confirm`, `Facts`, `FreeText`, `PersonName`, `PlanItem`, `Refusal`, `RequestItem`, `RoleChangeItem`, `RoleStep`, `Rows`), `labels.ts` threshold and refusal words, `problems.ts` a refusal's details, `steps.ts` and `confirmations.ts` each action's steps and what it asks, `time.ts` a moment in a form                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/lib/server/db.ts`                              | D1 helpers: typed queries, batches, paging                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/lib/server/events.ts`                          | the event log: append, read, verify the chain; `WORD_CHANGES`, `WORD_EVENTS`, `typesIn`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/lib/server/entries.ts`                         | read and change entries; `planEntryChanges` for other batches                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `src/lib/server/seed.ts`                            | `data/` and `definitions/` as SQL statements: contributors, entries with one import event each, definitions, the words of the day (`db:seed`, tests)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/lib/server/shelf.ts`, `lists.ts`, `related.ts` | reading along a set in the order of the script; the lists of names, paired words, idioms, proverbs and abbreviations; the entries around one                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/lib/server/definitions.ts`, `today.ts`         | an entry's definitions and what it means in a line; the word of the day                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/lib/server/entry-page.ts`, `phrases.ts`        | what the two pages about an entry are given; the entries behind set phrases, and the words an entry of several is made of                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/lib/server/policy.ts`                          | what each role may do, promotion thresholds, how fresh a passkey check must be                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/lib/server/guard.ts`                           | signed in, ready, allowed, fresh passkey: one call at the top of a load or action                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/lib/server/params.ts`                          | numbers from an address or a form: `positive`, `numberParam` (404 otherwise), `numberQuery`, `pageParam`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/lib/server/cache.ts`                           | `Cache-Control`: `publicPage`, `privatePage`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/lib/server/headers.ts`                         | the security headers every answer carries                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/lib/server/platform.ts`                        | bindings and `ORIGIN` for routes, the data centre's cache                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/lib/server/account.ts`                         | what the account forms read: the name without JavaScript, the sent-to cookie                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/lib/server/auth/`                              | `service.ts` sign-in links and sessions, `store.ts` their tables, `passkeys.ts` the ceremonies, `hook.ts` the user of a request, `cookies.ts`, `crypto.ts`, `csrf.ts` same-origin posts, `origin.ts` development or not, `email.ts`, `names.ts` checks on typed names, `name-requests.ts` a checked name's change with its proof, `limits.ts` rate limits, `turnstile.ts`, `mail.ts`, `next.ts` (`safeNext`), `cleanup.ts` the nightly cleanup                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/lib/server/editorial/`                         | the editorial domain: `suggestions.ts`, `decisions.ts`, `discussion.ts` votes and comments, `direct.ts` an editor's own changes, `people.ts` role changes, `stats.ts` what promotion is judged on, `rollback.ts`, `proposal.ts`, `common.ts`; `pages.ts` and `post.ts` the editorial pages' reads and posts, `changes.ts` what a list's suggestions come to, `deciding.ts` the decision and an editor's confirmation wherever they are given, `unchecked.ts` the entries nobody has checked; `index.ts` what routes import; `test/` the fixtures' people and the page helper                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/lib/server/admin/`                             | what the admin pages read and do: `people.ts`, `abilities.ts`, `entry.ts`, `rollback.ts`, `seal.ts` the rollback's seal, `recovery.ts` passkey resets and the legal-name check, `forms.ts` posted forms and refusals                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/lib/server/export/`                            | the nightly export (`run.ts`, `read.ts`, `shards.ts`, `events.ts`, `contributors.ts`, `head.ts`, `check.ts`, `keys.ts`, `serve.ts`) and the monthly snapshots (`monthly.ts`, `csv.ts`, `sqlite.ts`, `gzip.ts`, `sums.ts`, `manifest.ts`, `r2.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/lib/server/search.ts`, `suggest.ts`            | search and spelling lookups; suggestions as typed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/lib/server/card/`                              | entries' share cards: `serve.ts` draws once and keeps, `draw.ts` the picture, `harfbuzz.ts` the shaper, `render.ts` the PNG, `worker.ts` the wasm modules                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/lib/server/feeds.ts`                           | the sitemap, robots.txt and the Atom feed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/lib/server/history.ts`, `named.ts`             | events as the history, changes and log pages show them; the people and entries a change names by number                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/lib/server/people.ts`                          | contributors: names, counts, what each reviewed and did, role history                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `src/lib/server/texts.ts`                           | the long texts for a page, with the live word count and links in its language                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `src/lib/server/downloads.ts`                       | the snapshot manifest and the export head from R2, as the download page shows them                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/lib/server/test/`                              | `db.ts` (`freshDb`), `route.ts` (`routeEvent`, `answer`, `signedInAs`), `page.ts` (`pageEvent`), `words.ts` (`realWords`, `seedReal`, `putWords`), `people.ts` a small dictionary with people, `cookies.ts`, `authenticator.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/lib/testing/render.ts`                         | `renderIn(locale, Component, props, page)`, `RAW_INVISIBLE`, heading and invisible checks; for the browser tests `ink.ts` the pages, and what is wrong with a page's ink, `settle.ts` when a page has come to rest, `seed.ts` people and suggestions to show                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/routes/`                                       | pages, thin: they load through `src/lib/server` and render; `layout.css` the tokens; every route is in the tables above                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `worker/`                                           | the Worker entry: SvelteKit's fetch plus `scheduled`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `scripts/`                                          | `check-data.ts`, `check-sync.ts`, `seed.ts`, `owner.ts`, `owner-recover.ts`, `export-local.ts`, `definitions.ts` ties the definitions to the entries, `bichig-messages.ts`, `card-faces.ts` the faces of the share cards, `letter-lengths.ts` how long each letter runs, `draft-bichig.ts`, `draft-texts.ts`, `pictures.ts`, `paraglide.js`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `migrations/`                                       | D1 migrations                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `schema/`                                           | JSON Schemas of a `data/words` line and a `data/contributors.jsonl` line                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `messages/`                                         | interface text: `en.json`, `mn-MN.json`, and `mn-Mong.json` written from `text.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `static/`                                           | `fonts/` (Commissioner, Bulga, Zuram, their licences), `og/` the share card, the favicons                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

Server modules take the `D1Database` (and other bindings) as arguments, so
tests can pass a local one. Routes get them through `bindings(event)`
(`src/lib/server/platform.ts`): SvelteKit 3's Cloudflare adapter gives a
request no `platform`, so they come from `cloudflare:workers`, and a test
passes its own as `event.platform`.

Tooling notes:

- `vite.config.ts` keeps `@sveltejs/kit` out of the server environment's
  pre-bundling: a pre-bundled copy throws `redirect()` and `error()` as
  objects the kit's own copy does not recognise, and each became a 500 in
  `dev`.
- `vite.config.ts` leaves the `.wasm` modules of `@resvg/resvg-wasm` and
  `harfbuzzjs` as imports: wrangler makes them modules of the Worker. They add
  about 1 MB to it, gzipped (2.2 MB in all).
- `_headers` (long cache for `/fonts/*` and `/og/*`) sits in the project root, not
  `static/`: the Cloudflare adapter refuses it there.
- `tsconfig.json` has `checkJs: false`, because Paraglide's compiled JS in
  `src/lib/paraglide/` (generated, ignored) does not type-check against the
  Workers `Request` types.
- ESLint's `svelte/no-navigation-without-resolve` ignores links: every link is
  built by `localize()`, there is no base path, and `resolve()` accepts only
  routes that exist.

## Testing

`pnpm run test` is Vitest, with no browser. `pnpm run test:e2e` is Playwright
(`playwright.config.ts`): it builds the site, serves it on the local Worker at
port 4183 against the local database (`pnpm run db:reset` fills it), and runs
the `*.e2e.ts` files under `src/`:

- `src/lib/shell/ink.e2e.ts` opens every page, the account, editorial and admin ones
  signed in, in all three languages at five sizes from 320×568 to 1440×900, as it opens
  and with every folded part unfolded, and measures the ink of every visible run of text
  and icon (its `Range`, and the face's own metrics on a canvas): no page is wider than
  its window, and no word leaves its row, its button or the window, is cut, or lies over
  another; on the bichig site numbers among the columns lie on their side. The
  dictionary's longest words are among them. A page added to the site is added to its
  `PAGES` (`src/lib/testing/ink.ts`, which also measures).
- `src/lib/shell/use.e2e.ts` uses what every page has as a reader does: the search and
  its matches, the bichig keyboard, the shelf by keys and at its ends, a word's tabs with
  scripts and without, the language
  switch and the offer; and scores how far anything moves as a page comes in.
- `src/lib/shell/submit.e2e.ts` sends every form.

They wait with `settled()` (`src/lib/testing/settle.ts`), not for
`document.fonts.ready` alone, which is already resolved where no face has begun to
load. The people, suggestions and events these pages show are added to the local
database by `src/lib/testing/seed.ts`, once.

What no test can show is checked by eye from `docs/browser-checks.md` before a
release. In Vitest:

- Pure modules (folding, formats, policy, hashing, export rendering) are unit
  tested.
- Server modules run against a real local D1 from `getPlatformProxy`
  (`freshDb()` in `src/lib/server/test/db.ts` gives a fresh, migrated,
  in-memory database; call it once per file in `beforeAll` and clear the
  tables a test uses in `beforeEach`).
- `pnpm run test:seed` seeds the whole of `data/` and `definitions/` into such a
  database and verifies the chain and the counts, then exports it and checks the
  words and contributors come back byte for byte; CI runs it after
  `pnpm run test`.
  `freshDb()` also gives an empty in-memory R2 bucket as `files`.
- `pnpm run test:search` seeds it too and measures search: 30 queries in
  each script, one- to three-letter worst cases, suggestions as typed, the
  rows each statement reads, and that `search_keys` is read by index.
- Pages are tested by calling their `load` and actions with that database
  (`routeEvent` and `answer` in `src/lib/server/test/route.ts` make the event
  and turn redirects, errors and failures into values, and the public,
  admin and editorial pages' helpers wrap them; `signedInAs` signs an
  address in; `Authenticator` in `test/authenticator.ts` answers passkey
  ceremonies), and components by rendering with `svelte/server`. `renderIn` from
  `src/lib/testing/render.ts` renders in a language with the page state the
  shell reads from `$app/state`.
