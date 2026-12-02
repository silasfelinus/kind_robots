/**
 * What Tactics play proves toward the shared gates
 * (utils/cometAcademy/originGates.ts). Pure: validated saves, the scrapbook's
 * recent results and the Crossfire journal in; facts out.
 */
import { tacticsRunKey } from '~/utils/cometAcademy/originGates'
import type { CrossfireJournal } from './crossfireCampaign'
import { ORIGIN_STAGE_LEADS } from './frontMenu'
import type { EvtSave } from './saves'
import { scoreFromSave, type BattleResult } from './scores'

/** A finished six-chapter Crossfire campaign is one run for its lead. */
export function crossfireRunKeys(journal: CrossfireJournal | null): string[] {
  return journal?.finished ? [tacticsRunKey(journal.lead)] : []
}

/** Origin battles won by their owner in these saves, by stage id. */
export function originBattlesWon(saves: readonly EvtSave[]): string[] {
  const stages: string[] = []
  for (const save of saves) {
    const stage = save.stage?.id
    if (
      save.mode === 'oneshot' &&
      stage &&
      ORIGIN_STAGE_LEADS[stage] === save.leadSignature &&
      scoreFromSave(save)?.outcome === 'victory' &&
      !stages.includes(stage)
    )
      stages.push(stage)
  }
  return stages
}

/** A hero's own origin battle is part of its preset, not free play. */
export const isOwnOriginBattle = (stageId: string, lead: string): boolean =>
  ORIGIN_STAGE_LEADS[stageId] === lead

/** Every lead this device has evidence of: its set stays open. */
export function playedLeads(
  saves: readonly EvtSave[],
  results: readonly BattleResult[],
  journal: CrossfireJournal | null,
): string[] {
  return [
    ...new Set([
      ...saves.map((save) => save.leadSignature),
      ...results.map((result) => result.lead),
      ...(journal ? [journal.lead] : []),
    ]),
  ]
}
