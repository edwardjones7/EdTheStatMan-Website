import Link from 'next/link'
import type { InjuryGame } from '@/lib/home-feeds'
import type { MatchupNotes } from '@/lib/home-notes'
import type { WireItem } from '@/lib/wire'
import { LIVE_SPORT_LABEL } from '@/lib/live/types'
import TeamLogo from './TeamLogo'
import FillList from './FillList'

/** Games in the next three days with a key player out or doubtful. */
export function InjuryCard({ games }: { games: InjuryGame[] }) {
  if (games.length === 0) return null
  return (
    <section className="front-card front-card--fill front-inj-card">
      <header className="front-hd"><h2>Injury report</h2><span className="front-dim front-hd__note">Out &amp; doubtful</span></header>
      <FillList className="front-list front-fill--tall" fallback={6}>
        {games.map(g => (
          <li key={g.id} className="front-inj">
            <Link href={g.href} className="front-inj__game">
              <span className={`front-tag front-tag--${g.sport}`}>{LIVE_SPORT_LABEL[g.sport]}</span>
              <b className="front-inj__teams">
                <TeamLogo sport={g.sport} abbrev={g.away} size={18} />{g.away}
                <span className="front-dim">at</span>
                <TeamLogo sport={g.sport} abbrev={g.home} size={18} />{g.home}
              </b>
              <small>{g.when}</small>
            </Link>
            <ul className="front-inj__list">
              {g.players.map(p => (
                <li key={`${p.team}-${p.name}`}>
                  <span className={`front-inj__st front-inj__st--${p.status.toLowerCase()}`}>{p.status === 'Doubtful' ? 'DBT' : 'OUT'}</span>
                  <TeamLogo sport={g.sport} abbrev={p.team} size={14} className="front-inj__logo" />
                  <span>{p.team} {p.pos} <b>{p.name}</b>{p.detail ? ` (${p.detail})` : ''}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </FillList>
      <p className="front-src">Injury data via ESPN.</p>
    </section>
  )
}

/** Facts about this week's games, computed from the Desk's own data. */
export function NotesCard({ games, href }: { games: MatchupNotes[]; href: string }) {
  if (games.length === 0) return null
  return (
    <section className="front-card">
      <header className="front-hd"><h2>Matchup notes</h2><Link href={href}>Full board</Link></header>
      <div className="front-notes">
        {games.map(g => (
          <Link key={g.id} href={g.href} className="front-note">
            <span className="front-note__hd"><b className="front-teams"><TeamLogo sport={g.sport} abbrev={g.away} /><TeamLogo sport={g.sport} abbrev={g.home} />{g.matchup}</b><small>{g.when}</small></span>
            <ul>
              {g.notes.slice(0, 2).map((n, i) => <li key={i} className={`front-note__i front-note__i--${n.tone}`}>{n.text}</li>)}
            </ul>
          </Link>
        ))}
      </div>
    </section>
  )
}

/** The most newsworthy few briefs from The Wire (lib/wire.ts), all on-site. */
export function WireCard({ items }: { items: WireItem[] }) {
  if (items.length === 0) return null
  return (
    <section className="front-card">
      <header className="front-hd"><h2>The Wire</h2><Link href="/news">All briefs</Link></header>
      <ul className="front-list">
        {items.map(w => (
          <li key={w.id}>
            <Link href={w.href} className="front-mv">
              <span className={`front-tag front-tag--${w.sport}`}>{w.sportLabel}</span>
              <span className="front-pick">
                <b>{w.headline}</b>
                <small>{w.kind === 'injury' ? 'Injury' : 'Line move'} · open the game</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
