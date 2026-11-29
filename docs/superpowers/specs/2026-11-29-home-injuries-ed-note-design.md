# Home page: drop line moves, feature injuries, add "From Ed" note

Date: 2026-11-29 · Branch: `home-ed-note` (off `origin/main` 814077d)

## Why

- Line-move content on the home page is low value and its source data is
  sometimes wrong. A side mislabeled at ESPN reads as a 15-point move
  ("Spurs -7.5 → Knicks -7.5"), and that became the page's lead headline.
- Injuries matter more to bettors than moves and should sit high on the page.
- Ed has no way to tell visitors what to expect today (card timing, what he is
  watching).

## Scope

### 1. Remove line moves from the home page

- `components/HomeFront.tsx`: delete the "Line movers" card.
- `lib/home-front.ts`:
  - delete `lineMovers()` and the `Mover` type (no other callers).
  - `leadStory()` always uses the record story; the "Line watch" swing branch goes.
  - `stories()` drops the "Totals" mover card; the card counts and Desk promos fill it.
- `components/live/LiveCells.tsx`: delete `JustMoved` (used only by the movers card).
- `app/page.tsx`: the home Wire card gets `kind === 'injury'` items only.
- Unchanged: `/news` (full Wire, line moves included), the scores strip, the
  board table at the bottom, Desk pages.

### 2. Feature the injury report

Left column order becomes: Tonight's card → **Injury report** → The Wire
(injury briefs). On phones that puts injuries right after the picks. The CSS
rule that stretches a column's last card (`.front-left > :last-child`) is
adjusted so the move leaves no gap.

### 3. "From Ed" note

- **Data:** one `site_content` row, key `ed_note`, value `{ text: string, date: 'YYYY-MM-DD' }`
  (date in America/New_York). No migration; saved through the existing
  `PATCH /api/admin/content`, which already invalidates the content cache and
  revalidates `/`.
- **Display:** a full-width strip above the three columns, under the scores
  strip. Shows "From Ed", the date ("Today" / "Yesterday"), and the text, with
  line breaks kept. Visible to everyone. Rendered server-side.
- **Staleness:** shown only when `date` is today or yesterday (Eastern) and
  `text` is non-empty. Otherwise nothing renders.
- **Editing:** the admin bar on the home page (`HomeEditor`, `AdminActions`)
  gets an "Edit Ed's note" button opening a small textarea. Save stamps today's
  Eastern date and writes the row; a "Clear" saves an empty text. Admins also see
  the current note even when stale, marked "hidden from visitors (stale)".
  Max length 500 characters.

## Out of scope

Fixing the bad source lines themselves; a note archive; emailing or pushing
the note; changes to `/news` or the Desk.

## Testing

- Signed out: no line-move content anywhere on `/`; injury card second in the left column.
- Admin: post a note → appears for a signed-out visitor after refresh.
- Set `date` two days back in the row → hidden for visitors, labelled stale for admin.
- Empty text → hidden.
- Phone width (≤768px): note strip and column order read correctly.
- `npm run build` passes.
