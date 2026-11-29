import type { EdNote as EdNoteData } from '@/lib/ed-note'

/**
 * "From Ed" strip at the top of the homepage (lib/ed-note.ts). Renders nothing
 * without a note; a stale note reaches here only for admins, marked as such.
 */
export default function EdNote({ note }: { note: EdNoteData | null }) {
  if (!note) return null
  return (
    <section className={`front-card front-ed${note.fresh ? '' : ' front-ed--stale'}`} aria-label="A note from Ed">
      <span className="front-ed__mark" aria-hidden="true">ED</span>
      <div className="front-ed__body">
        <p className="front-ed__hd">
          <b>From Ed</b>
          <span className="front-dim">{note.label}</span>
          {!note.fresh && <span className="front-ed__flag">Hidden from visitors (stale)</span>}
        </p>
        <p className="front-ed__text">{note.text}</p>
      </div>
    </section>
  )
}
