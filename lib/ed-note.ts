// "From Ed": the short daily note at the top of the homepage.
//
// One site_content row, key `ed_note`, saved through PATCH /api/admin/content
// (which already clears the content cache and revalidates /). No table of its
// own: a new note replaces the old one.
//
// A note is shown to visitors only on the Eastern day it was written and the
// day after. "Card goes up at 5pm" must not still be on the page next week.

import { nyToday } from './brief'

export const ED_NOTE_KEY = 'ed_note'
export const ED_NOTE_MAX = 500

export interface EdNoteValue {
  text: string
  /** YYYY-MM-DD, America/New_York, stamped on save. */
  date: string
}

export interface EdNote extends EdNoteValue {
  /** 'Today' | 'Yesterday' | 'Nov 24' */
  label: string
  /** Today or yesterday, with text. Stale notes are shown to admins only. */
  fresh: boolean
}

function shiftDay(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Reads the stored row into a note, or null when there is nothing to say. */
export function readEdNote(raw: unknown, now: Date = new Date()): EdNote | null {
  if (!raw || typeof raw !== 'object') return null
  const { text, date } = raw as Partial<EdNoteValue>
  const body = typeof text === 'string' ? text.trim() : ''
  if (!body || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null

  const today = nyToday(now)
  const yesterday = shiftDay(today, -1)
  const label = date === today ? 'Today'
    : date === yesterday ? 'Yesterday'
    : new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  return { text: body, date, label, fresh: date === today || date === yesterday }
}
