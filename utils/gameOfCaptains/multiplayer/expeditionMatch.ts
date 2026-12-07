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

export const EXPANDED_EXPEDITION_ENGINE = expeditionRules(
  SPACE_COUCH_EXPEDITION_CATALOG,
  true,
)
const legacy = expeditionRules(LEGACY_EXPEDITION_CATALOG)

export type ExpeditionView = ReturnType<
  typeof EXPANDED_EXPEDITION_ENGINE.playerView
>
export type ExpeditionResult = NonNullable<
  ReturnType<typeof EXPANDED_EXPEDITION_ENGINE.terminalResult>
>

/** Actual authored Space Couch adapter for local and server match hosts. */
type Adapter = MatchRules<
  ExpeditionState,
  ExpeditionCommand,
  ExpeditionView,
  ExpeditionResult
>

function adapter(
  engine: typeof EXPANDED_EXPEDITION_ENGINE,
  contentVersion: string,
): Adapter {
  return {
    ...engine,
    contentVersion,
    publicActionRecap(state) {
      const last = state.last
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

export const SPACE_COUCH_RULES = adapter(
  EXPANDED_EXPEDITION_ENGINE,
  EXPEDITION_CONTENT_VERSION,
)
export const LEGACY_SPACE_COUCH_RULES = adapter(
  legacy,
  LEGACY_EXPEDITION_CONTENT_VERSION,
)

export function expeditionRulesFor(config?: {
  rulesVersion: string
  contentVersion: string
}): Adapter {
  if (!config) return SPACE_COUCH_RULES
  for (const candidate of [SPACE_COUCH_RULES, LEGACY_SPACE_COUCH_RULES]) {
    if (
      config.rulesVersion === candidate.rulesVersion &&
      config.contentVersion === candidate.contentVersion
    )
      return candidate
  }
  throw new Error('Incompatible expedition rules.')
}

const faces = new Map(EXPEDITION_CARD_FACES.map((face) => [face.id, face]))

/** Presentation lookup by a visible card ID; never take IDs from private draws. */
export function expeditionCardFace(id: string) {
  const face = faces.get(id)
  return face ? structuredClone(face) : null
}
