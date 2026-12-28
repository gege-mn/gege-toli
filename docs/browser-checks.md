# Checks by eye

`pnpm run test:e2e` measures the pages in headless Chromium
(`docs/architecture.md`, Testing); what it cannot see is checked by eye
before a release, here. Bichig pages are at `/`, Cyrillic at `/mn`, English
at `/en`. Check in Chrome, Firefox and Safari, and on a real Android phone and
iPhone. Note what you find in `docs/todo.md` or an issue.

Sizes to try: 1440×900, 1024×700, a phone held upright (390×844) and turned
on its side (844×390).

## Fonts

1. On **Android Chrome**, on the bichig site: ᠮᠣ in the language button and
   the words on the shelf, drawn or boxes?
2. Latin and Cyrillic inside bichig columns (dates, counts, file names, all of
   which lie on their side): Commissioner, not a system face, and no number
   standing upright.

## The word and its shelf

3. `/w/12299`: the word stands beside its Cyrillic, its spine in the middle of
   its place. Go along the shelf by touch, trackpad, wheel and a pull of the
   mouse: it glides, goes on at both ends, and a press opens a word, a pull
   never does. In Safari and Firefox the word of the page stands in the middle
   of the shelf from the first paint.
4. A word with tabs (`/w/19786`), upright and on its side: the tabs stand on one
   line, the word stays in sight while the meanings go on, and a tab opened from
   far down begins at its top. Among the phrases the list follows what is typed,
   clear of a phone's keyboard; Back leads to the tab before.
5. The button that copies the word, on a phone: pasted into a chat or a
   document, the word comes whole, with its endings joined. The same for a
   phrase of many words (a ministry under `/names/body`), whose columns stand
   whole, none longer than the window.

## The search

6. On a phone: the matches come right under the field, clear of the keyboard,
   and the first is marked. ← and → walk along them; Enter opens the marked
   one; with none marked it searches. The same for a word that is not there
   (`монгл`), on the Cyrillic site too, where the closest words stand lower.
   Neither opening home nor going there by the mark brings the keyboard up.
7. The bichig keyboard (the button in the field): it opens in a dialog that
   fits the window; the letters press well with a thumb, and the word stands
   as it is typed.
8. In Safari: clearing the field, and Back to a page whose field was typed in.

## Moving about

9. The language button: its menu opens under it, closes at a press beside it
   and at Esc, and leads to the same page. With a browser set to Cyrillic or
   English and no cookie, the bichig site offers that language beside it, once.
10. Tab from the top of a page: the link past the head comes first (home begins
    in the search field, after it), the shelf is one stop, and focus is always seen.
11. `/download` and `/policy`: links within a page stop clear of the top.

## First sign-in and the queue

12. On a phone, `/account/setup` as someone new: a name typed in Cyrillic brings
    its bichig up beside it, which a press opens to be written by hand; the
    three steps follow one another, and nothing jumps while one types.
13. As an editor on a phone, `/review?tab=unchecked`: the bar at the foot stays
    clear of the browser's own, a press on «Батлах» says «Шалгасан» in its place
    with nothing moving, however often it is pressed, and «Дараах» brings the next
    word at once and to the top of the window. On a computer the same with Enter,
    the arrows and Delete. On an unchecked word's own page «Батлах» leaves one
    there, with who confirmed it.

## Screen readers

14. With VoiceOver (Safari) and NVDA (Firefox), on the bichig site: words are
    read by their Cyrillic, numbers and dates as numbers, and the matches of
    the search are told as they change.
15. Submit the sign-in form with a bad address, and setup with a missing name:
    focus moves to the field, and its error is heard. Submit a good sign-in:
    focus stays on the button while it works, and it cannot be pressed twice.

## Colours

16. In dark mode as well as light: the edges of fields are seen, and dim text
    is easy to read. `src/lib/ui/contrast.test.ts` checks the numbers; this
    checks that nothing paints text in a colour the test does not know.

## The share card

17. Paste a page's address into a chat that unfurls links (Telegram, Slack,
    Facebook's sharing debugger): the card shows, large, with the word.
