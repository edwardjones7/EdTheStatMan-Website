'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminKit } from './admin-kit/AdminKit'
import { ED_NOTE_KEY, ED_NOTE_MAX, type EdNoteValue } from '@/lib/ed-note'

/** Today in Ed's timezone, YYYY-MM-DD (matches lib/brief.ts nyToday). */
function nyToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())
}

/** The "Edit Ed's note" button for the homepage admin bar. */
export function EdNoteButton({ current }: { current: string }) {
  const kit = useAdminKit()
  if (!kit) return null
  return (
    <button
      type="button"
      className="akit-btn"
      onClick={() => kit.openPanel({ title: "Ed's note", body: <EdNoteForm current={current} /> })}
    >
      Edit Ed&rsquo;s note
    </button>
  )
}

function EdNoteForm({ current }: { current: string }) {
  const kit = useAdminKit()!
  const router = useRouter()
  const [text, setText] = useState(current)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function write(body: string) {
    setSaving(true)
    setError(null)
    try {
      const value: EdNoteValue = { text: body.trim(), date: nyToday() }
      const res = await fetch('/api/admin/content', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: ED_NOTE_KEY, value }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(j.error ?? 'Save failed')
      kit.setPanelDirty(false)
      kit.closePanel()
      kit.toast(value.text ? 'Note posted' : 'Note cleared')
      router.refresh()
    } catch (e: any) {
      setError(e?.message ?? 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <label className="akit-field">
        <span>What should people expect today?</span>
        <textarea
          value={text}
          maxLength={ED_NOTE_MAX}
          rows={5}
          placeholder="Two NBA plays tonight, card goes up by 5pm ET. Watching the Ravens QB news."
          onChange={e => { setText(e.target.value); kit.setPanelDirty(true) }}
        />
        <small>
          {text.length}/{ED_NOTE_MAX}. Shown at the top of the homepage today and tomorrow, then it hides itself.
        </small>
      </label>
      {error && <p role="alert" style={{ color: 'var(--down)', margin: 0 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="akit-btn akit-btn--primary" disabled={saving || !text.trim()} onClick={() => void write(text)}>
          {saving ? 'Saving…' : 'Post note'}
        </button>
        {current && (
          <button type="button" className="akit-btn" disabled={saving} onClick={() => void write('')}>
            Clear note
          </button>
        )}
      </div>
    </>
  )
}
