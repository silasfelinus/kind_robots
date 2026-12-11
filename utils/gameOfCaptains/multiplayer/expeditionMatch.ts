import type { MatchRules } from '../../multiplayer/match'
import {
  EXPEDITION_CARD_FACES,
  EXPEDITION_CONTENT_VERSION,
  LEGACY_EXPEDITION_CATALOG,
  LEGACY_EXPEDITION_CONTENT_VERSION,
  SPACE_COUCH_EXPEDITION_CATALOG,
} from './expeditionCatalog'
import {
  expeditionRules,
  type ExpeditionCommand,
  type ExpeditionState,
} from './expeditionRules'
import {
  grandTourCasinoSkill,
  grandTourRules,
  type GrandTourResult,
  type GrandTourView,
  type TourCommand,
  type TourState,
} from './expeditionGrandTour'
import {
  ALIEN_BEHAVIORS,
  CAPTAIN_POWERS,
  CREW_POWERS,
  MODULE_POWERS,
} from './expeditionPowers'

/**
 * Current rules: Grand Tour expedition-4, every card with the power printed on
 * it, and a new seat comes with a free crew member.
 */
export const GRAND_TOUR_ENGINE = grandTourRules(
  SPACE_COUCH_EXPEDITION_CATALOG,
  {
    freeCrew: true,
  },
)
/** Grand Tour expedition-3 (seats came empty), kept so its matches replay. */
export const GRAND_TOUR_3_ENGINE = grandTourRules(
  SPACE_COUCH_EXPEDITION_CATALOG,
)
/** Retired prototype engines, kept only so older matches replay exactly. */
export const EXPANDED_EXPEDITION_ENGINE = expeditionRules(
  SPACE_COUCH_EXPEDITION_CATALOG,
  true,
)
const legacy = expeditionRules(LEGACY_EXPEDITION_CATALOG)

export type ExpeditionView = GrandTourView
export type ExpeditionResult = GrandTourResult
export type LegacyExpeditionView = ReturnType<
  typeof EXPANDED_EXPEDITION_ENGINE.playerView
>
export type AnyExpeditionState = TourState | ExpeditionState
export type AnyExpeditionCommand = TourCommand | ExpeditionCommand

type Adapter = MatchRules<
  AnyExpeditionState,
  AnyExpeditionCommand,
  GrandTourView | LegacyExpeditionView,
  | GrandTourResult
  | NonNullable<ReturnType<typeof EXPANDED_EXPEDITION_ENGINE.terminalResult>>
>

function adapter<
  T extends {
    last: {
      action: string
      card?: string
      success?: boolean
      revealed?: string
    } | null
  },
>(engine: object, contentVersion: string): Adapter {
  return {
    ...(engine as unknown as Adapter),
    contentVersion,
    publicActionRecap(state) {
      const last = (state as unknown as T).last
      if (!last) return null
      return {
        kind: last.action,
        ...(last.card ? { cardId: last.card } : {}),
        ...(last.success !== undefined ? { success: last.success } : {}),
        ...(last.revealed ? { revealedCardId: last.revealed } : {}),
      }
    },
  }
}

export const SPACE_COUCH_RULES = adapter(GRAND_TOUR_ENGINE, 'grand-tour-1')
export const GRAND_TOUR_3_SPACE_COUCH_RULES = adapter(
  GRAND_TOUR_3_ENGINE,
  'grand-tour-1',
)
export const EXPANDED_SPACE_COUCH_RULES = adapter(
  EXPANDED_EXPEDITION_ENGINE,
  EXPEDITION_CONTENT_VERSION,
)
export const LEGACY_SPACE_COUCH_RULES = adapter(
  legacy,
  LEGACY_EXPEDITION_CONTENT_VERSION,
)

/**
 * True when a match plays Grand Tour rules, current (expedition-4) or the
 * earlier expedition-3 that it still replays and continues on its own engine.
 */
export function isGrandTour(config?: {
  rulesVersion: string
  contentVersion: string
}): boolean {
  return (
    !config ||
    [SPACE_COUCH_RULES, GRAND_TOUR_3_SPACE_COUCH_RULES].some(
      (rules) =>
        config.rulesVersion === rules.rulesVersion &&
        config.contentVersion === rules.contentVersion,
    )
  )
}

export function expeditionRulesFor(config?: {
  rulesVersion: string
  contentVersion: string
}): Adapter {
  if (!config) return SPACE_COUCH_RULES
  for (const candidate of [
    SPACE_COUCH_RULES,
    GRAND_TOUR_3_SPACE_COUCH_RULES,
    EXPANDED_SPACE_COUCH_RULES,
    LEGACY_SPACE_COUCH_RULES,
  ]) {
    if (
      config.rulesVersion === candidate.rulesVersion &&
      config.contentVersion === candidate.contentVersion
    )
      return candidate
  }
  throw new Error('Incompatible expedition rules.')
}

/** Rules text shown on a card face: the Grand Tour power when it has one. */
function grandTourRulesText(face: (typeof EXPEDITION_CARD_FACES)[number]) {
  const card = face as typeof face & {
    skill?: string
    strength?: number
    credits?: number
    bonus?: number
    kind?: string
    difficulty?: number
    prestige?: number
    hazardous?: boolean
  }
  const id = face.id
  if (CAPTAIN_POWERS[id])
    return `Starts with ${CAPTAIN_POWERS[id]!.credits} credits; +1 ${card.skill}. ${CAPTAIN_POWERS[id]!.text}`
  if (CREW_POWERS[id])
    return `+${card.strength} ${card.skill}. ${CREW_POWERS[id]!.text}`
  if (id.startsWith('redshirt-'))
    return `+${card.strength} ${card.skill}; +1 on hazards. A failed hazard strands them until rescued.`
  if (MODULE_POWERS[id])
    return `+${card.bonus} ${card.skill}. ${MODULE_POWERS[id]!.text}`
  if (ALIEN_BEHAVIORS[id])
    return `Hidden until ${ALIEN_BEHAVIORS[id]!.hint.replace(/\.$/, '').toLowerCase()}. +${card.prestige} prestige.`
  if (card.kind === 'casino')
    return `Cash out ${card.credits} credits; wager 2 to win 4 credits and ${card.prestige} prestige on 4–6; or hustle with ${grandTourCasinoSkill(SPACE_COUCH_EXPEDITION_CATALOG, id)} against ${card.difficulty}. A lost hustle costs 1 credit.`
  if (card.kind)
    return `Beat ${card.difficulty} with ${card.skill}: ${card.credits} credits and ${card.prestige} prestige${card.kind === 'planet' ? ', or Aid for +1 prestige and no credits' : ''}.${card.hazardous ? ' Hazard.' : ''}`
  return face.rules
}

const faces = new Map(
  EXPEDITION_CARD_FACES.map((face) => [
    face.id,
    { ...face, rules: grandTourRulesText(face) },
  ]),
)

/** Presentation lookup by a visible card ID; never take IDs from private draws. */
export function expeditionCardFace(id: string) {
  const face = faces.get(id)
  return face ? structuredClone(face) : null
}
