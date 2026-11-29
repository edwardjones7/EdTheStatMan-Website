// The homepage front page (Nov 2026): the shaping behind components/HomeFront.
//
// Everything here is either public already (Vault records, the record)
// or arrives pre-gated (the brief from lib/brief.ts drops locked picks before
// this module sees them). Headlines are written from the numbers, never typed
// by hand, so a stale story cannot outlive the line it describes.

import { createCachedClient, DB_TAGS } from './supabase/cached'
import { vaultRowPath } from './vault-row'
import type { BoardRow } from './home-board'
import type { Brief } from './brief'
import type { ProofData } from './proof'

export interface Story {
  key: string
  href: string
  kicker: string
  title: string
  dek: string
  image: string
}

export interface VaultLeader {
  code: string
  sport: string
  record: string
  pct: number
  href: string
}

const SPORT_IMAGE: Record<string, string> = {
  NFL: '/images/sports/nfl-defense.jpg',
  CFB: '/images/sports/cfb-action.jpg',
  NBA: '/images/sports/nba-dunk.jpg',
  CBB: '/images/sports/cbb-arena.jpg',
}
const SPORT_NAME: Record<string, string> = {
  NFL: 'NFL',
  CFB: 'college football',
  NBA: 'NBA',
  CBB: 'college basketball',
}
const LEAD_IMAGE = '/images/hero-stadium.jpg'

/** Games still to come, in kickoff order; finals after. */
export function upcomingFirst(rows: BoardRow[]): BoardRow[] {
  return [...rows.filter(r => !r.played), ...rows.filter(r => r.played)]
}

/**
 * The lead story: the record. It used to lead with the week's biggest spread
 * move, until a side mislabeled at the source ("Spurs -7.5" to "Knicks -7.5")
 * became a 15-point headline. Line moves stay on the Desk, off the front page.
 */
export function leadStory(proof: ProofData): Story | null {
  const h = proof.headline
  if (h) {
    return {
      key: 'lead-record',
      href: '/portfolio/performance',
      kicker: 'The record',
      title: `EdTheStatBot is ${h.record} in the ${h.sport}${proof.headlineInSeason ? ' this season' : ''}`,
      dek: `${h.units.replace(/-/g, '−')} at the posted price. Every pick is graded in public.`,
      image: LEAD_IMAGE,
    }
  }
  return null
}

/** Up to four story cards: the card, then the Desk. */
export function stories(brief: Brief): Story[] {
  const out: Story[] = []

  const when = brief.isToday ? "tonight's" : 'the latest'
  for (const { sport, n } of brief.sportCounts.slice(0, 2)) {
    out.push({
      key: `card-${sport}`,
      href: '/portfolio',
      kicker: SPORT_NAME[sport] ?? sport,
      title: `${n} ${sport} ${n === 1 ? 'play' : 'plays'} on ${when} members' card`,
      dek: 'Graded in public the moment they settle.',
      image: SPORT_IMAGE[sport] ?? SPORT_IMAGE.NFL,
    })
  }

  const desk: Story[] = [
    { key: 'desk-cbb', href: '/desk/cbb', kicker: 'College basketball', title: 'College basketball is on the Research Desk', dek: 'Every game on its own page, with the lines and the research attached.', image: SPORT_IMAGE.CBB },
    { key: 'desk-cfb', href: '/desk/cfb', kicker: 'College football', title: 'Every college football game, researched', dek: 'Lines, line moves and the systems that fit each matchup.', image: SPORT_IMAGE.CFB },
    { key: 'desk-nba', href: '/desk/nba', kicker: 'NBA', title: 'The NBA board, one game per page', dek: 'Opening and current numbers on every game.', image: SPORT_IMAGE.NBA },
  ]
  for (const d of desk) {
    if (out.length >= 4) break
    out.push(d)
  }
  return out.slice(0, 4)
}

/**
 * The strongest large-sample systems in the Vault. Records are public on
 * every Vault row, so the code and record are all that leave the server;
 * the rule itself stays behind the paywall.
 */
export async function loadVaultLeaders(limit = 8, minDecisions = 250): Promise<VaultLeader[]> {
  try {
    const admin = createCachedClient([DB_TAGS.vault]) as any
    const { data, error } = await admin
      .from('betting_systems')
      .select('code, sport, w, l, t, pct, is_active')
      .eq('is_active', true)
      .not('code', 'is', null)
      .order('pct', { ascending: false })
      .limit(400)
    if (error) {
      console.error(`[home-front] vault leaders read failed: ${error.message}`)
      return []
    }
    return ((data ?? []) as { code: string; sport: string; w: number | null; l: number | null; t: number | null; pct: number | null }[])
      .filter(r => (r.w ?? 0) + (r.l ?? 0) >= minDecisions && r.pct != null)
      .slice(0, limit)
      .map(r => ({
        code: r.code,
        sport: String(r.sport ?? '').toUpperCase(),
        record: `${r.w ?? 0}-${r.l ?? 0}-${r.t ?? 0}`,
        pct: Math.round((r.pct as number) * 1000) / 10,
        href: vaultRowPath('systems', r.code),
      }))
  } catch (e) {
    console.error('[home-front] vault leaders failed', e)
    return []
  }
}
