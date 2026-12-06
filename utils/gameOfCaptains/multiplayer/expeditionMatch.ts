import type { MatchRules } from '../../multiplayer/match'
import {
  EXPEDITION_CARD_FACES,
  EXPEDITION_CONTENT_VERSION,
  SPACE_COUCH_EXPEDITION_CATALOG,
} from './expeditionCatalog'
import {
  expeditionRules,
  type ExpeditionCommand,
  type ExpeditionState,
} from './expeditionRules'

const rules = expeditionRules(SPACE_COUCH_EXPEDITION_CATALOG)

export type ExpeditionView = ReturnType<typeof rules.playerView>
export type ExpeditionResult = NonNullable<
  ReturnType<typeof rules.terminalResult>
>

/** Actual authored Space Couch adapter for local and server match hosts. */
export const SPACE_COUCH_RULES: MatchRules<
  ExpeditionState,
  ExpeditionCommand,
  ExpeditionView,
  ExpeditionResult
> = {
  ...rules,
  contentVersion: EXPEDITION_CONTENT_VERSION,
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

const faces = new Map(EXPEDITION_CARD_FACES.map((face) => [face.id, face]))

/** Presentation lookup by a visible card ID; never take IDs from private draws. */
export function expeditionCardFace(id: string) {
  const face = faces.get(id)
  return face ? structuredClone(face) : null
}
