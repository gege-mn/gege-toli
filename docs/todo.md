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

## The bichig of the site

- Every interface text and the long texts (`/about`, `/policy`, `/terms`, `/privacy`)
  are drafts until the owner has read them. New since the last reading: all of the
  suggestion form (`ed_…`), the notices about names and meanings, and «санскрит» as
  `sanskhrit` in `src/lib/ui/events.ts`, which is a guess; and, in `text.ts`, `done`,
  `change`, `shortcuts`, `word_check`, `account_nameHow`, `account_fromToli`,
  `account_guess`, `account_byHand`, `account_moreNames`, `ed_partSpelling`,
  `ed_partAbout`, `ed_today` and `ed_checkWords`. Since 2026-12-27 also what is said of a
  checked name and its proof: `account_errorMissingFather`, `account_proof…`,
  `account_errorProof…`, `account_errorSameName`, `account_nameLocked`, `account_nameSen…`,
  `account_nameWaiting`, `account_nameDeclined`, `account_nameLapsed`, `admin_doneNameChanged`,
  `admin_requestName`, `admin_proofOpen`, `admin_pointName…` and `admin_declineNameHint`, with a
  line in `/terms` and four in `/privacy`.
- **ингэж** is `ingǰü` in `entry_variants`, `spelling_whichHint` and `account_errorInvalid` and
  `inggiǰü` in the long texts, while the dictionary has `ingγiqü` (4931) and `ingγüqü` (4938) for
  ингэх: which is it?
- **редакторууд** is `rēdakht1or-nar` in the interface and `rēdakht1or-ud` in the long texts:
  which is it?

## The data

- [names-to-check.tsv](names-to-check.tsv) has 1,841 names, sayings and terms that wait: little is written
  of them, or their spelling is not known. What an editor finds right is added and its row taken out.
- The entries of 2026-12-25 (from 210347 on) were each read once or agreed with a second list, and no editor has seen them: they are unchecked,
  as nearly all of the dictionary is. The last part of the review queue (`/review?tab=unchecked`) goes
  through them, one Enter a word: 67,000 words, 102,000 names of people and 7,000 others wait there.
- A term with a name in it (Пифагорын теорем, Шинэ Зеланд доллар) has no place: the format keeps a word
  that is not a name in lower case.
- The state register of place names would settle the rivers, springs and mountains of Mongolia, which
  are written here as the maps have them. The mapping agency has to be asked for it.
- Entries of a kind that has few so far: streets, stars, caves, passes, villages.
- Abbreviations the format has no place for: `-р`, `°C`, `см²`, `м²`, `км²`, `см³`, `м³`.
- No form sets `within`, `code`, `origin`, `bearers` or `variantOf`, or a second thing
  that a name is of: the forms keep what
  an entry has, and only a script writes them.
- Text in the older encodings, from before Unicode, finds nothing when searched.

## The definitions

- They reach the database with the seed alone. Before the first change to them, a way
  to load them again without it; and the nightly sync does not run
  `pnpm run definitions`, so entries added on the site have none until someone does.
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
