import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { SF_NPC_DECK } from './deck'
import { SF_POWER_LEVELS, type SfPowerLevel } from './powers'
import {
  sfParseCityEvent,
  sfValidateCityDraft,
  type SfCityDraft,
  type SfCityEvent,
} from './citySave'
import {
  SF_LEGACY_NODES,
  sfLegacyChoose,
  sfLegacyEvent,
  sfNewLegacyRun,
  sfLegacyRecruitTeam,
  sfLegacyDiscoverPower,
  sfLegacyInvestTeam,
  sfLegacyTeamBudget,
  type SfLegacyNodeId,
  type SfLegacyRun,
} from './legacyRun'

export const SF_LEGACY_SAVE_KEY = 'kr-superfamous-legacy-v1'
export const SF_LEGACY_MAX_BYTES = 128 * 1024
const MAX_EVENTS = 3072

export type SfLegacySaveEvent =
  | SfCityEvent
  | { type: 'chapter'; node: SfLegacyNodeId }
  | { type: 'team-recruit'; npc: SignaturePowerId }
  | { type: 'team-invest' }
  | { type: 'power-discover'; identity: SignaturePowerId; tier: SfPowerLevel }

export interface SfLegacySave {
  version: 1
  seed: number
  hero: SignaturePowerId
  events: SfLegacySaveEvent[]
  draft?: SfCityDraft
}

export function sfNewLegacySave(
  seed: number,
  hero: SignaturePowerId,
): SfLegacySave {
  return { version: 1, seed, hero, events: [] }
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function sfParseLegacyEvent(value: unknown): SfLegacySaveEvent | null {
  if (object(value) && value.type === 'chapter') {
    const node = SF_LEGACY_NODES.find((entry) => entry.id === value.node)
    return node ? { type: 'chapter', node: node.id } : null
  }
  if (object(value) && value.type === 'team-recruit') {
    const npc = SF_NPC_DECK.find((entry) => entry.signature === value.npc)
    return npc && Object.keys(value).length === 2
      ? { type: 'team-recruit', npc: npc.signature }
      : null
  }
  if (object(value) && value.type === 'power-discover') {
    const npc = SF_NPC_DECK.find((entry) => entry.signature === value.identity)
    const tier = SF_POWER_LEVELS.find((level) => level === value.tier)
    return npc && tier && Object.keys(value).length === 3
      ? { type: 'power-discover', identity: npc.signature, tier }
      : null
  }
  if (object(value) && value.type === 'team-invest')
    return Object.keys(value).length === 1 ? { type: 'team-invest' } : null
  return sfParseCityEvent(value, 2)
}

export function sfApplyLegacySaveEvent(
  run: SfLegacyRun,
  event: SfLegacySaveEvent,
) {
  if (event.type === 'team-recruit') return sfLegacyRecruitTeam(run, event.npc)
  if (event.type === 'team-invest') return sfLegacyInvestTeam(run)
  if (event.type === 'power-discover')
    return sfLegacyDiscoverPower(run, event.identity, event.tier)
  return event.type === 'chapter'
    ? sfLegacyChoose(run, event.node)
    : sfLegacyEvent(run, event)
}

// Legacy investments share the lifetime Rizz budget with the team. A stale
// draft must never make an otherwise valid career unreadable.
export function sfValidateLegacyDraft(
  value: unknown,
  run: SfLegacyRun,
): SfCityDraft | undefined {
  const draft = sfValidateCityDraft(value, run.game, 1)
  if (
    !draft ||
    (run.team &&
      Object.values(draft.investment).reduce(
        (sum, points) => sum + (points ?? 0),
        0,
      ) > sfLegacyTeamBudget(run))
  )
    return undefined
  return draft
}

// A Legacy run uses a fixed content edition and a seed plus accepted actions.
// Reconstruct chapter receipts, stats and relationships instead of importing
// any caller-supplied game state. Standard and predecessor keys remain intact.
export function sfParseLegacySave(raw: string | null): {
  save: SfLegacySave
  run: SfLegacyRun
} | null {
  if (!raw || raw.length > SF_LEGACY_MAX_BYTES) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (
      !object(value) ||
      value.version !== 1 ||
      typeof value.seed !== 'number' ||
      !Number.isSafeInteger(value.seed) ||
      value.seed < 0 ||
      value.seed > 2147483647 ||
      !Array.isArray(value.events) ||
      value.events.length > MAX_EVENTS
    )
      return null
    const hero = SF_NPC_DECK.find((npc) => npc.signature === value.hero)
    if (!hero) return null
    const save = sfNewLegacySave(value.seed, hero.signature)
    const run = sfNewLegacyRun(save.seed, save.hero)
    for (const rawEvent of value.events) {
      const event = sfParseLegacyEvent(rawEvent)
      if (!event || !sfApplyLegacySaveEvent(run, event)) return null
      save.events.push(event)
    }
    const draft = sfValidateLegacyDraft(value.draft, run)
    if (draft) save.draft = draft
    return { save, run }
  } catch {
    return null
  }
}

export function sfAppendLegacySave(
  save: SfLegacySave,
  run: SfLegacyRun,
  raw: unknown,
): { save: SfLegacySave; run: SfLegacyRun } | null {
  const event = sfParseLegacyEvent(raw)
  if (!event || save.events.length >= MAX_EVENTS) return null
  // The caller owns a non-reactive engine snapshot. A rejected event must
  // leave both the current game and its last accepted journal untouched.
  const nextRun = structuredClone(run)
  if (!sfApplyLegacySaveEvent(nextRun, event)) return null
  const nextSave: SfLegacySave = {
    version: save.version,
    seed: save.seed,
    hero: save.hero,
    events: [...save.events, event],
  }
  if (JSON.stringify(nextSave).length > SF_LEGACY_MAX_BYTES) return null
  return { save: nextSave, run: nextRun }
}
