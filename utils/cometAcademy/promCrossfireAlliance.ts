import {
  personalCastFor,
  personalPartnerCast,
  personalPartnerChoices,
} from '../everyVillainTactics/personalCasts'
import {
  storytellerRelationshipTestimony,
  type StorytellerRelationshipContext,
} from '../everyVillainTactics/crossfireStorytellers'
import { identityFor } from './identityArcs'
import type { AcademyRun } from './rules'
import type { SignaturePowerId } from './specialPowers'

export type PromCrossfireAlliance = {
  version: 1
  day: number
  chosen: SignaturePowerId
  opposing: SignaturePowerId
}

export function promCrossfireChoices(run: AcademyRun) {
  if (
    run.flowVersion !== 3 ||
    run.phase !== 'map' ||
    run.day < 1 ||
    run.day > 3 ||
    !run.signature ||
    run.crossfireAlliance ||
    run.tacticalBattle ||
    run.tacticalHistory?.length
  )
    return []
  const cast = personalCastFor(run.signature)
  if (!cast || (run.day !== 1 && run.opponentSignature !== cast.foil)) return []
  return personalPartnerChoices(run.signature)
}

export function choosePromCrossfireAlliance(
  run: AcademyRun,
  chosen: string,
): AcademyRun {
  const candidate = promCrossfireChoices(run).find(
    (person) => person.signature === chosen,
  )
  if (!candidate || !run.signature) return run
  const cast = personalPartnerCast(run.signature, candidate.signature)
  if (!cast) return run
  return {
    ...run,
    opponentSignature: cast.foil,
    crossfireAlliance: {
      version: 1,
      day: run.day,
      chosen: candidate.signature,
      opposing: cast.rivals[1],
    },
  }
}

export function validPromCrossfireAlliance(
  raw: unknown,
  run: AcademyRun,
): raw is PromCrossfireAlliance {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const choice = raw as Partial<PromCrossfireAlliance>
  const cast =
    run.signature && personalPartnerCast(run.signature, choice.chosen)
  return Boolean(
    run.flowVersion === 3 &&
    cast &&
    choice.version === 1 &&
    Number.isInteger(choice.day) &&
    choice.day! >= 1 &&
    choice.day! <= Math.min(run.day, 3) &&
    choice.chosen === cast.allies[0] &&
    choice.opposing === cast.rivals[1] &&
    run.opponentSignature === cast.foil,
  )
}

export function promCrossfireRelationshipContext(
  run: AcademyRun,
): StorytellerRelationshipContext | undefined {
  const alliance = run.crossfireAlliance
  if (!alliance || !validPromCrossfireAlliance(alliance, run)) return undefined
  const history = (run.identityHistory ?? []).filter(
    (entry) => entry.day <= run.day,
  )
  const bond = history.find((entry) => entry.day === 12)?.choice
  const crisis = history.find((entry) => entry.day === 21)?.choice
  const reckoning = history.find((entry) => entry.day === 27)
  // A field alliance isn't consent. The personal chapter saves a conversation,
  // not an independent romantic agreement; never reconstruct one from standing.
  if (crisis === 'leverage' || reckoning) return undefined
  if (bond === 'ally')
    return { partner: alliance.chosen, relationship: 'platonic' }
  if (bond === 'court')
    return {
      partner: alliance.chosen,
      relationship: 'interested',
      source: 'player-conversation',
    }
  return undefined
}

export function promCrossfireTestimony(run: AcademyRun): string {
  const context = promCrossfireRelationshipContext(run)
  if (!context || !run.signature) return ''
  const text = storytellerRelationshipTestimony(
    run.signature,
    context.partner,
    context,
  )
  return text
    ? identityFor(context.partner).hero.alias + ': “' + text + '”'
    : ''
}
