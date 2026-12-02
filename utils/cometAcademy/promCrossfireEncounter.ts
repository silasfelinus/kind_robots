import type { AcademyRun } from './rules'
import {
  promCrossfireRelationshipContext,
  validPromCrossfireAlliance,
} from './promCrossfireAlliance'
import type { TacticalInterlude } from './tacticalInterlude'
import { clonePreset } from '../everyVillainTactics/studio'
import { trainingState } from '../everyVillainTactics/training'
import {
  finishScene,
  latchScenes,
  pendingScriptScene,
  walkScene,
  speakerArt,
  speakerName,
} from '../everyVillainTactics/sceneGraph'
import { personalRooftopNode } from '../everyVillainTactics/personalRooftopScenes'
import {
  crossfireStorytellers,
  storytellerAccount,
} from '../everyVillainTactics/crossfireStorytellers'
import { createSave, loadSave } from '../everyVillainTactics/saves'
import { createStory } from '../everyVillainTactics/firstBellStory'

export const PROM_ROOFTOP_STAGE = 'rooftop-broadcast' as const
export type PromCrossfireStage = typeof PROM_ROOFTOP_STAGE

export function mappedPromCrossfireStage(
  run: AcademyRun,
  caseId: string,
  day: number,
): PromCrossfireStage | undefined {
  if (
    run.signature === 'alien-earth' &&
    run.crossfireAlliance &&
    validPromCrossfireAlliance(run.crossfireAlliance, run) &&
    caseId === 'broadcast' &&
    day >= 8 &&
    day <= 21
  )
    return PROM_ROOFTOP_STAGE
}

export function availablePromCrossfireStage(run: AcademyRun) {
  if (
    run.phase !== 'dispatch' ||
    run.campaignOptions?.tacticalMissions === false ||
    !run.playerCaseId ||
    run.nightPatrol ||
    run.assignments.some(
      (assignment) =>
        assignment.caseId === run.playerCaseId && assignment.students.length,
    ) ||
    run.tacticalHistory?.some(
      (result) =>
        result.stageId === PROM_ROOFTOP_STAGE || result.lieutenantParley,
    ) ||
    run.identityHistory?.some(
      (entry) => entry.choice === 'distance' || entry.choice === 'leverage',
    )
  )
    return undefined
  return mappedPromCrossfireStage(run, run.playerCaseId, run.day)
}

const perspectiveFor = (run: AcademyRun) =>
  run.playerEvolution?.form === 'villain'
    ? ('villain' as const)
    : ('hero' as const)

export function createPromCrossfireBattle(
  run: AcademyRun,
  seed: number,
): TacticalInterlude | null {
  const stageId = availablePromCrossfireStage(run)
  if (
    !stageId ||
    !run.signature ||
    !run.opponentSignature ||
    !run.playerCaseId ||
    !run.crossfireAlliance
  )
    return null
  const stage = clonePreset(stageId)
  const state = trainingState(seed, stage, {
    lead: run.signature,
    foil: run.opponentSignature,
    crossfireCast: 2,
    crossfirePartner: run.crossfireAlliance.chosen,
  })
  const battle: TacticalInterlude = {
    day: run.day,
    caseId: run.playerCaseId,
    opponent: run.opponentSignature,
    crossfireStage: stageId,
    state,
  }
  syncPromCrossfireScenes(battle)
  return battle
}

export function syncPromCrossfireScenes(battle: TacticalInterlude) {
  if (!battle.crossfireStage) return
  const stage = clonePreset(battle.crossfireStage)
  latchScenes(battle.state, stage.script, stage)
}

export function promCrossfirePending(battle: TacticalInterlude) {
  if (!battle.crossfireStage) return null
  return pendingScriptScene(
    battle.state,
    clonePreset(battle.crossfireStage).script,
  )
}

export function finishPromCrossfireScene(
  battle: TacticalInterlude,
  role: 'hero' | 'villain',
  choice?: number,
) {
  const scene = promCrossfirePending(battle)
  if (!scene) return false
  const path = choice === undefined ? [] : [choice]
  if (!finishScene(battle.state, scene, path, role)) return false
  syncPromCrossfireScenes(battle)
  return true
}

export function promCrossfireSceneView(
  battle: TacticalInterlude,
  role: 'hero' | 'villain',
) {
  const scene = promCrossfirePending(battle)
  if (!scene || !battle.crossfireStage) return null
  const walk = walkScene(scene, [], { state: battle.state, perspective: role })
  if (!walk) return null
  const lead = battle.state.units.find(
    (unit) => unit.id === 'backdraft',
  )?.identity
  const lines = walk.nodes.map((source) => {
    const node = personalRooftopNode(
      source,
      lead ?? '',
      battle.crossfireStage!,
      true,
      battle.state,
    )
    return {
      id: node.id,
      text: node.text,
      speaker: speakerName(node.speaker, battle.state),
      art: speakerArt(node.speaker, node.emotion, battle.state),
    }
  })
  const choices = walk.nodes.at(-1)?.choices ?? []
  const frame =
    battle.state.phase === 'defeat'
      ? 'defeat'
      : battle.state.flags?.includes('roof-warning')
        ? 'rescue'
        : battle.state.flags?.includes('roof-jammed')
          ? 'evidence'
          : 'command'
  const testimony =
    scene.trigger.kind === 'closing'
      ? storytellerAccount(
          crossfireStorytellers(
            lead ?? '',
            battle.state.crossfirePartner,
            role,
            3,
            frame,
          ),
        )
      : ''
  return {
    id: scene.id,
    title: scene.title,
    lines,
    choices,
    testimony,
    done: walk.done,
  }
}

export function promCrossfireOpening(run: AcademyRun): string {
  if (!run.signature || !run.crossfireAlliance) return ''
  return storytellerAccount(
    crossfireStorytellers(
      run.signature,
      run.crossfireAlliance.chosen,
      perspectiveFor(run),
      3,
      'opening',
      promCrossfireRelationshipContext(run),
    ),
  )
}

export function validPromCrossfireBattle(
  battle: TacticalInterlude,
  run: AcademyRun,
): boolean {
  if (
    !battle.crossfireStage ||
    availablePromCrossfireStage(run) !== battle.crossfireStage ||
    battle.day !== run.day ||
    battle.caseId !== run.playerCaseId ||
    battle.opponent !== run.opponentSignature ||
    battle.arena ||
    !run.signature ||
    !run.crossfireAlliance ||
    battle.state?.stageId !== battle.crossfireStage ||
    battle.state.crossfirePartner !== run.crossfireAlliance.chosen ||
    battle.state.crossfireCast !== 2
  )
    return false
  try {
    const story = createStory()
    story.current = null
    return loadSave(
      createSave({
        slot: 'auto',
        perspective: perspectiveFor(run),
        leadSignature: run.signature,
        foilSignature: run.opponentSignature,
        stage: clonePreset(battle.crossfireStage),
        state: battle.state,
        story,
      }),
    ).ok
  } catch {
    return false
  }
}
