# To do

What is open. A line goes when it is done or decided.

## To decide

- **үнэт** (9833) is ruled `ünedü`, and what is made of it follows (үнэт цаас,
  108327); `ünetü` is also met.
- **ж in loanwords** is `ǰ` in the older entries (гараж `γaraǰi`) and `ž` in a few
  (журнал `žürnal`). Which leads, and are the others changed to it?
- **Өөртөө Засах Орон** is `öber-tü-ben ǰasaqu orun`; `öbertegen` is also met.
- **Countries spelled otherwise than the word**: the country has the spelling of the
  official list, the older word its own. Андорра (108814, 148), Балба (109141,
  107829 and 13561), Бангладеш (108847, 13012), Британи (108967, 17571), Европ
  (109302, 4771), Киргиз (109034, 21529), Лаос (109058, 30463), Румын (109178,
  53221), Хонконг (108997, 21661), Япон (109030, 52056). Should the word follow the
  country?
- **Guesses**: Тонга `tongγ-a` (109250), and зооноз `ǰoonaz` in the name of the centre
  for its study (109526).
- **Орос and Солонгос as people's names** (126001, 129056) are `oros` and `solongγos`,
  while the peoples and the countries are `orus` and `solungγus`.
- **People's names stand as they were given**, those the linter warns of too. Five are
  spelled as the word list says the word is mistyped: Найм (124002), Найма (187140),
  Найман (124006), Наймуулаа (187149), Бодноо (167784).
- **The н that comes and goes** is left out of every phrase (ам хамар `ama qabar`), while 18
  headwords of the first list show it (ам `aman`): should they be written without it, with
  `unstableN`, as морь `mori` is? They are listed in
  [spellings-to-check.md](spellings-to-check.md).
- **Лувсан and its like in names of history** are `lubsang`, as the name of a person is; `lobsang`
  is also met. Foreign х is `q` in some names and `h` in others (Харри `qarri`, Хайне `hainē`), and
  Chinese жоу is `ǰou` as a word and first in a name, `ǰo1` last (Гуанжоу `γuwangǰo1`): which leads?
- **урд** (3258) is `eurd1`, a slip, while every phrase has `urdu`; тарваган and сувдан show no н where
  the phrases do (`tarbaγan`, `subudun`).
- More spellings, each with what else is met: [spellings-to-check.md](spellings-to-check.md).
- **Words written alike**: of two that nobody has checked beside one that is, only one is called
  unchecked (дуу, 41648). Calling neither so would change what stands under хар (19786) too.

## The bichig of the site

- Every interface text was converted and checked against the dictionary on 2026-12-27. The
  long texts (`/about`, `/policy`, `/terms`, `/privacy`) were written anew on 2026-12-30 and
  their bichig checked word by word, against the dictionary and the official rules of 2026.
  The owner has not read either through.

## The data

- [names-to-check.tsv](names-to-check.tsv) has 1,841 names, sayings and terms that wait: little is written
  of them, or their spelling is not known. What an editor finds right is added and its row taken out.
- The entries of 2026-12-25 (from 210347 on) were each read once or agreed with a second list, and no editor has seen them: they are unchecked,
  as nearly all of the dictionary is. The last part of the review queue (`/review?tab=unchecked`) goes
  through them, a word at a time: 67,000 words, 102,000 names of people and 7,000 others wait there.
- A term with a name in it (Пифагорын теорем, Шинэ Зеланд доллар) has no place: the format keeps a word
  that is not a name in lower case.
- The state register of place names would settle the rivers, springs and mountains of Mongolia, which
  are written here as the maps have them. The mapping agency has to be asked for it.
- **Data sent by email** (word lists, spreadsheets, databases, scans): the new editorial policy invites
  it, and nothing takes it in yet. What is needed: reading each format into proposals, leaving out what
  is there already, crediting the sender by number, and a way for editors to go through many at once.
- Entries of a kind that has few so far: streets, stars, caves, passes, villages.
- Abbreviations the format has no place for: `-р`, `°C`, `см²`, `м²`, `км²`, `см³`, `м³`.
- No form sets `within`, `code`, `origin`, `bearers` or `variantOf`, or a second thing
  that a name is of: the forms keep what
  an entry has, and only a script writes them.
- Text in the older encodings, from before Unicode, finds nothing when searched.

## The definitions

- Those of toli.query.mn reach the database with the seed alone. The nightly sync ties them
  to the entries again, but only in this repository: an entry added on the site has none of
  them there until there is a way to load them again without the seed.
- A database seeded again starts a new log, with no events for the versions that
  `definitions/changes.jsonl` already holds, and the next export then refuses. Seeding
  production again would mean starting that file and the log anew by hand.
- A meaning once accepted stays in `definitions/changes.jsonl` for good, even after it is
  taken out: the records are kept, by the owner's decision of 2026-12-30, for now. So nothing
  can remove one that was copied from a book or that has somebody's personal details in it.
- What is typed as a new meaning is held against those of toli.query.mn, so that their text
  does not come under CC BY 4.0. Two kinds get through under another word: texts of one or
  two words, and the 4,748 definitions tied to no entry, which are not in the database.
- An editor whose passkey confirmation runs out while a form is open loses what was typed:
  a meaning, an entry and a split all redirect to the confirmation first.
- 82 could be of any of several words written alike, so each of those words has them
  (`null` in `definitions/letters.json`).
- Slips of the typing left as they stand, since what was meant is a guess: бодлоготом
  (23353), бупаг (8111), амус (7118), арүр (11612), улбнрах (18604), хиеэ (11857), одрэг
  (23354), төвхгор (19706), сойзк (25995), эагдэх (25370), эебээргүү (5699), элэгсгийн
  хох (7918), нэнхмэл (21606), хүлддэж (25426), хөтх (3694), чицав (9259), жэрэв
  (12691), таташ холтой (18116), уульш хүр хорхойн (26460), узуураар (14126), өлийсөн
  (14089, 14816), доруул (25821), цорвогор (6796), үргэмтгий (10080, 21376, 21382,
  21409), жалхаа (5244, 8085, 8118), даалимбан (5790), булцруу (3358, 3982), хүлгэгзэх
  (25160), хэлхгэрий (25167), хорхирох (20638, 23903), хотхирч (23903), чиээн (15332).

## The site

- Watch the first runs of the nightly export and the monthly snapshot in production:
  they were measured only on a developer's machine, at 81 and 105 of the 128 MiB a
  Worker has.
- The checks by eye, on real phones and in Safari and Firefox:
  [browser-checks.md](browser-checks.md).
