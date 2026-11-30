# Checks by eye

`pnpm run test:e2e` measures the shell's geometry in headless Chromium
(`docs/architecture.md`, Testing); what it cannot see is checked by eye
before a release, here. Bichig pages are at `/`, Cyrillic at `/mn`, English
at `/en`. Check in Chrome, Firefox and Safari, and on a real Android phone and
iPhone. Note what you find in `docs/todo.md` or an issue.

Sizes to try: 1440×900, 1024×700, a phone held upright (390×844) and turned
on its side (844×390).

## Fonts

1. On **Android Chrome**, on the bichig site: the bichig in the search
   field's placeholder and the language pill's ᠮᠣ, drawn or boxes?
2. Latin and Cyrillic inside bichig columns (the account name, file names on
   the download page, the home counts and every date, which lie on their
   side): Commissioner, not a system face, and no number standing upright.

## Nothing runs off the bottom

At 1024×700 and on a phone on its side, on the bichig site:

3. The entry page's status meaning (`.meaning`) and citation: all their
   columns shown, none clipped.
4. Pagination on `/contributors` and `/u/1` (with enough people to page):
   the numbers go on in a second column rather than off the bottom.
5. Long paragraphs on `/policy` and `/terms`: a block taller than the window
   scrolls inside itself with a scrollbar; numbered lists are numbered.
6. The Cyrillic gloss beside the headings (home, sign-in, setup, admin, the
   error page): a long one goes on in a second column.
7. The four buttons in the entry's actions.
8. On a phone on its side, the top bar: the account and the language pill
   both whole at the right, and with the offer showing (a browser set to
   Cyrillic or English), the offer in the bar's row, covering nothing.
9. Admin: a rollback with many events, and a person with many badges.
10. Suggestions under the home search field (at its right on the bichig site):
    inside the window? In Safari and Firefox, does the bichig field stand in a
    column, its caret and selection with it, and do ↓ and ↑ move a letter?

## Moving about

11. Download page, "Which file" links: `#today` and `#snapshots` glide to
    their section, which stops clear of the rail, and focus moves there. Open
    `/download#today` directly: it lands there too.
12. The ScriptInput dialog on the bichig site (the keyboard button in the
    search field): does it scroll, and does everything fit?
13. On a touch phone: does the name-fields box (`data-scrolls`) pan down? Do
    the checkbox, the log's chain numbers, small buttons (copy, close, the log's
    go/prev/next) and the language offer's close hit easily?
14. Tab along the canvas from the start: the language offer comes right after
    the skip link. Does it ever cover the focused element? Is focus visible on
    the rail's mark, every tool bar item, menu item and the search field
    (whose focus is a border colour)? On a phone, the tool bar's labels: whole
    or cut with an ellipsis, never two lines.

## Screen readers

15. With VoiceOver (Safari) and NVDA (Firefox), on the bichig site: numbers
    and dates are read as numbers, not skipped, and every tool bar icon is
    read by its Cyrillic name.
16. Submit the sign-in form with a bad address, and setup with a missing
    name: focus moves to the field, and its error is heard. Submit a good
    sign-in: focus stays on the button while it works, and it cannot be
    pressed twice.
17. Type in the setup name fields: the preview is not read out at every key.
18. Safari: `vertical-lr` in general, and whether VoiceOver keeps list
    semantics on Prose lists and the download lists, which use
    `display: contents`.

## Colours

19. In dark mode as well as light: field edges are visible on paper and on
    cards; the dimmed text (romanization, hints, a rejected entry's words) is
    easy to read. `src/lib/ui/contrast.test.ts` checks the numbers; this checks
    that nothing paints text in a colour the test does not know.

## The share card

20. Paste a page's address into a chat that unfurls links (Telegram, Slack,
    Facebook's sharing debugger): the card shows, large, with the name and
    tagline.
