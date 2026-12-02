/**
 * What Tactics play proves toward the shared origin gates
 * (utils/cometAcademy/originGates.ts). Pure: validated saves, the scrapbook's
 * recent results and the Crossfire journal in; sets of earned facts out.
 */
import type { TacticsGateFacts } from '~/utils/cometAcademy/originGates'
import type { CrossfireJournal } from './crossfireCampaign'
import { ORIGIN_STAGE_LEADS } from './frontMenu'
import type { EvtSave } from './saves'
import { scoreFromSave, type BattleResult } from './scores'

/** Facts carried by saves whose battle (and story, for story saves) is won. */
export function gateFactsFromSaves(
  saves: readonly EvtSave[],
): TacticsGateFacts {
  const facts: TacticsGateFacts = {
    winners: [],
    originBattles: [],
    storyLeads: [],
    crossfireLeads: [],
  }
  for (const save of saves) {
    if (scoreFromSave(save)?.outcome !== 'victory') continue
    const lead = save.leadSignature
    if (!facts.winners.includes(lead)) facts.winners.push(lead)
    if (save.mode === 'story') {
      if (!facts.storyLeads.includes(lead)) facts.storyLeads.push(lead)
      continue
    }
    const stage = save.stage?.id
    if (
      stage &&
      ORIGIN_STAGE_LEADS[stage] === lead &&
      !facts.originBattles.includes(stage)
    )
      facts.originBattles.push(stage)
  }
  return facts
}

/**
 * Wins recorded before the gate existed. The scrapbook keeps a result's stage
 * title, not its id, so an old origin-battle win counts as a win only.
 */
export function gateFactsFromResults(
  results: readonly BattleResult[],
): Partial<TacticsGateFacts> {
  const won = results.filter((result) => result.outcome === 'victory')
  return {
    winners: [...new Set(won.map((result) => result.lead))],
    storyLeads: [
      ...new Set(
        won
          .filter((result) => result.mode === 'story')
          .map((result) => result.lead),
      ),
    ],
  }
}

export function gateFactsFromCrossfire(
  journal: CrossfireJournal | null,
): Partial<TacticsGateFacts> {
  return journal?.finished ? { crossfireLeads: [journal.lead] } : {}
}

/** Every lead this device has evidence of: its origin stays open. */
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
