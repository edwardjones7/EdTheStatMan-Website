'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import TeamLogo from '../TeamLogo'
import { LIVE_SPORTS, LIVE_SPORT_LABEL, type LiveGame, type LiveSport } from '@/lib/live/types'
import { useLive } from './LiveProvider'
import { spreadText, stateText, weatherShort } from './format'

/** What the server renders before the first poll lands (this week's NFL board). */
export interface StripSeed {
  id: string
  href: string
  short: string
  broadcast: string | null
  awayAbbrev: string
  homeAbbrev: string
  awayRecord: string | null
  homeRecord: string | null
  spread: string | null
  total: string | null
}

interface Props {
  seed: StripSeed[]
  /** The seed board's sport, for its logos. */
  seedSport: string
  seedTitle: string
  seedHref: string
  seedGames: number
  /** Desk game ids that carry one of Ed's picks (visible or locked). Those
   *  games lead the strip, and the strip opens on their league. Game ids
   *  only: both pages already show which games have bets. */
  pickGameIds?: string[]
}

const RANK = { in: 0, pre: 1, post: 2 } as const

/**
 * A score that flashes when it changes. Not on first render: a page load is
 * not news, a touchdown is.
 */
function Score({ value }: { value: number }) {
  const prev = useRef(value)
  const [flash, setFlash] = useState(0)
  useEffect(() => {
    if (prev.current !== value) { prev.current = value; setFlash(f => f + 1) }
  }, [value])
  return <span key={flash} className={`front-chip__sc${flash ? ' is-new' : ''}`}>{value}</span>
}

/** Games with a pick first, then live, upcoming, final. */
function order(games: LiveGame[], picks: Set<string>): LiveGame[] {
  const t = (g: LiveGame) => (g.kickoff ? new Date(g.kickoff).getTime() : Number.MAX_SAFE_INTEGER)
  const p = (g: LiveGame) => (g.id && picks.has(g.id) ? 0 : 1)
  return [...games].sort((a, b) =>
    p(a) - p(b) || RANK[a.state] - RANK[b.state] || (a.state === 'post' ? t(b) - t(a) : t(a) - t(b))
  )
}

function Chip({ g, pick }: { g: LiveGame; pick: boolean }) {
  const live = g.state === 'in'
  const lead = g.home.score != null && g.away.score != null && g.home.score !== g.away.score
    ? (g.home.score > g.away.score ? 'home' : 'away') : null
  const spread = spreadText(g.spread, g)
  const moved = g.spreadJustMoved || g.totalJustMoved
  const body = (
    <>
      <span className="front-chip__t">
        <span className={live ? 'front-live' : undefined}>
          {live && <i className="front-live__dot" aria-hidden />}
          {stateText(g)}
          {pick && <em className="front-chip__pk">Pick</em>}
        </span>
        {g.state === 'pre' && g.weatherFlag && g.weather
          ? <span className="front-wx" title={`Kickoff forecast: ${weatherShort(g.weather)}`}>{weatherShort(g.weather)}</span>
          : g.broadcast && g.state === 'pre' && <span>{g.broadcast}</span>}
      </span>
      {(['away', 'home'] as const).map(side => {
        const t = g[side]
        return (
          <span key={side} className={`front-chip__row${g.state === 'post' && lead && lead !== side ? ' is-lost' : ''}`}>
            <b>
              <TeamLogo sport={g.sport} abbrev={t.abbrev} size={14} />
              {t.abbrev}
              {g.possession === side && <i className="front-poss" aria-label="has the ball" />}
            </b>
            {t.score != null ? <Score value={t.score} /> : <span>{t.record ?? ''}</span>}
          </span>
        )
      })}
      <span className="front-chip__row">
        <span className={`front-chip__ln${moved ? ' is-moved' : ''}`} title={moved ? 'Moved since the Desk last synced' : undefined}>
          {live && g.downDistance ? g.downDistance : spread ?? 'Off'}
        </span>
        <span>{live && g.redZone ? <em className="front-rz">RZ</em> : g.total ?? ''}</span>
      </span>
    </>
  )
  const label = `${g.away.abbrev} at ${g.home.abbrev}, ${stateText(g)}${pick ? ', Ed has a pick on this game' : ''}`
  const cls = `front-chip${live ? ' is-live' : ''}${pick ? ' has-pick' : ''}`
  return g.href
    ? <Link href={g.href} className={cls} data-state={g.state} aria-label={label}>{body}</Link>
    : <div className={cls} data-state={g.state} aria-label={label}>{body}</div>
}

/**
 * The scores bar: tabs per league, live games first, scores and clock while
 * they play, the line before and after. Server-renders this week's NFL board
 * and swaps to the live feed on the first poll.
 */
export default function LiveStrip({ seed, seedSport, seedTitle, seedHref, seedGames, pickGameIds = [] }: Props) {
  const { games, ready } = useLive()
  const picks = useMemo(() => new Set(pickGameIds), [pickGameIds])
  const bySport = useMemo(() => {
    const m = new Map<LiveSport, LiveGame[]>()
    for (const s of LIVE_SPORTS) {
      const list = games.filter(g => g.sport === s)
      if (list.length > 0) m.set(s, order(list, picks))
    }
    return m
  }, [games, picks])

  const tabs = Array.from(bySport.keys())
  const count = (s: LiveSport, f: (g: LiveGame) => boolean) => bySport.get(s)?.filter(f).length ?? 0
  const hasPick = (g: LiveGame) => g.id != null && picks.has(g.id)
  const liveCount = (s: LiveSport) => count(s, g => g.state === 'in')
  // Open on the league where Ed's picks are playing now, then where they play
  // next, then where any pick is, then wherever the most games are live.
  const preferred = [...tabs].sort((a, b) =>
    count(b, g => hasPick(g) && g.state === 'in') - count(a, g => hasPick(g) && g.state === 'in') ||
    count(b, g => hasPick(g) && g.state === 'pre') - count(a, g => hasPick(g) && g.state === 'pre') ||
    count(b, hasPick) - count(a, hasPick) ||
    liveCount(b) - liveCount(a)
  )[0] ?? null
  const [picked, setPicked] = useState<LiveSport | null>(null)
  const active = picked && bySport.has(picked) ? picked : preferred

  if (!ready || !active) {
    if (seed.length === 0) return null
    return (
      <div className="front-strip">
        <div className="container front-strip__inner">
          <Link href={seedHref} className="front-strip__league">
            <b>{seedTitle.replace(/, week/, ' · WK').toUpperCase()}</b>
            <small>{seedGames} games</small>
          </Link>
          <div className="front-strip__chips" tabIndex={0} role="region" aria-label={`${seedTitle} lines`}>
            {[...seed].sort((a, b) => Number(picks.has(b.id)) - Number(picks.has(a.id))).map(r => (
              <Link key={r.id} href={r.href} className={`front-chip${picks.has(r.id) ? ' has-pick' : ''}`} data-state="pre">
                <span className="front-chip__t"><span>{r.short}{picks.has(r.id) && <em className="front-chip__pk">Pick</em>}</span>{r.broadcast && <span>{r.broadcast.split(',')[0]}</span>}</span>
                <span className="front-chip__row"><b><TeamLogo sport={seedSport} abbrev={r.awayAbbrev} size={14} />{r.awayAbbrev}</b><span>{r.awayRecord ?? ''}</span></span>
                <span className="front-chip__row"><b><TeamLogo sport={seedSport} abbrev={r.homeAbbrev} size={14} />{r.homeAbbrev}</b><span>{r.homeRecord ?? ''}</span></span>
                <span className="front-chip__row"><span className="front-chip__ln">{r.spread ?? 'Off'}</span><span>{r.total ?? ''}</span></span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const list = bySport.get(active) ?? []
  const live = liveCount(active)
  return (
    <div className="front-strip">
      <div className="container front-strip__inner">
        <div className="front-strip__league">
          <div className="front-strip__tabs" role="tablist" aria-label="League">
            {tabs.map(s => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={s === active}
                className={`front-strip__tab${s === active ? ' is-on' : ''}`}
                onClick={() => setPicked(s)}
              >
                {LIVE_SPORT_LABEL[s]}
                {liveCount(s) > 0 && <i className="front-live__dot" aria-label={`${liveCount(s)} live`} />}
              </button>
            ))}
          </div>
          {/* Phones get one thin bar: a compact league picker instead of the tabs. */}
          <label className="front-strip__pick">
            <span className="sr-only">League</span>
            <select value={active} onChange={e => setPicked(e.target.value as LiveSport)}>
              {tabs.map(s => (
                <option key={s} value={s}>
                  {LIVE_SPORT_LABEL[s]}{liveCount(s) > 0 ? ` · ${liveCount(s)} live` : ''}
                </option>
              ))}
            </select>
            {live > 0 && <i className="front-live__dot" aria-hidden />}
          </label>
          <small>{live > 0 ? `${live} live · ` : ''}{list.length} games</small>
        </div>
        <div className="front-strip__chips" tabIndex={0} role="region" aria-label={`${LIVE_SPORT_LABEL[active]} scores`}>
          {list.map(g => <Chip key={g.espnId} g={g} pick={hasPick(g)} />)}
        </div>
      </div>
    </div>
  )
}
