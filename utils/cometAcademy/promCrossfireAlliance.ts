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

export type CrossfireBondAction =
  'accept-date' | 'decline-date' | 'hear-answer' | 'separate'
export type CrossfireBondReceipt = {
  partner: SignaturePowerId
  day: number
  state: 'reciprocated' | 'declined' | 'separated'
  reason: 'mutual' | 'player' | 'partner' | 'withdrawn'
}

export function hasOtherRomanticCommitment(run: AcademyRun): boolean {
  const social = run.relationships
  return Boolean(
    social?.romance ||
    Object.values(social?.connections ?? {}).some((bond) => bond?.romance) ||
    Object.values(social?.triads ?? {}).some(
      (triad) =>
        triad?.status === 'committed' || triad?.status === 'negotiating',
    ),
  )
}

function reckoning(run: AcademyRun) {
  const history = run.identityHistory ?? []
  return (
    history.some((entry) => entry.day === 27) &&
    history.some((entry) => entry.day === 12 && entry.choice === 'court')
  )
}

export function crossfireDateOffer(run: AcademyRun): boolean {
  return Boolean(
    run.crossfireAlliance &&
    validPromCrossfireAlliance(run.crossfireAlliance, run) &&
    reckoning(run) &&
    run.identityHistory?.some(
      (entry) =>
        entry.day === 21 && ['expose', 'listen'].includes(entry.choice),
    ) &&
    (run.cityStanding ?? 0) >= -2 &&
    !hasOtherRomanticCommitment(run),
  )
}

export function promCrossfireBondChoices(run: AcademyRun) {
  if (
    !run.crossfireAlliance ||
    !validPromCrossfireAlliance(run.crossfireAlliance, run) ||
    run.phase !== 'dispatch' ||
    run.day < 27 ||
    run.day > 29 ||
    run.tacticalBattle ||
    run.tacticalResult ||
    !reckoning(run)
  )
    return []
  const name = identityFor(run.crossfireAlliance.chosen).realName
  const last = run.crossfireBond?.at(-1)
  if (last?.state === 'reciprocated')
    return [
      {
        id: 'separate' as const,
        label: 'Step away from dating',
        text: 'You can withdraw your agreement. The alliance is not a romantic obligation.',
      },
    ]
  if (last) return []
  if (crossfireDateOffer(run))
    return [
      {
        id: 'accept-date' as const,
        label: 'Make a mutual plan to date',
        text:
          name +
          ' offers a date after the crisis. Both of you may change your minds.',
      },
      {
        id: 'decline-date' as const,
        label: 'Decline the invitation',
        text: 'Keep romance separate from the field partnership.',
      },
    ]
  return [
    {
      id: 'hear-answer' as const,
      label: 'Hear their answer',
      text:
        name +
        ' is not offering a date. Respect their decision and any existing commitments.',
    },
  ]
}

export function choosePromCrossfireBond(
  run: AcademyRun,
  action: string,
): AcademyRun {
  const offer = promCrossfireBondChoices(run).find(
    (choice) => choice.id === action,
  )
  if (!offer || !run.crossfireAlliance) return run
  const partner = run.crossfireAlliance.chosen
  const next: CrossfireBondReceipt =
    action === 'accept-date'
      ? { partner, day: run.day, state: 'reciprocated', reason: 'mutual' }
      : action === 'separate'
        ? { partner, day: run.day, state: 'separated', reason: 'withdrawn' }
        : {
            partner,
            day: run.day,
            state: 'declined',
            reason: action === 'decline-date' ? 'player' : 'partner',
          }
  return {
    ...run,
    crossfireBond: [...(run.crossfireBond ?? []), next],
    scene: run.scene + ' ' + offer.text,
    log: [...run.log, 'Day ' + run.day + ': ' + offer.label],
  }
}

export function validPromCrossfireBond(
  raw: unknown,
  run: AcademyRun,
): raw is CrossfireBondReceipt[] {
  if (
    !Array.isArray(raw) ||
    raw.length < 1 ||
    raw.length > 2 ||
    !run.crossfireAlliance ||
    !validPromCrossfireAlliance(run.crossfireAlliance, run) ||
    !reckoning(run)
  )
    return false
  return raw.every((receipt, index) => {
    if (
      !receipt ||
      typeof receipt !== 'object' ||
      receipt.partner !== run.crossfireAlliance!.chosen ||
      !Number.isInteger(receipt.day) ||
      receipt.day < 27 ||
      receipt.day > Math.min(run.day, 29)
    )
      return false
    if (index === 1)
      return (
        raw[0].state === 'reciprocated' &&
        receipt.state === 'separated' &&
        receipt.reason === 'withdrawn' &&
        receipt.day >= raw[0].day
      )
    if (receipt.state === 'declined')
      return ['player', 'partner'].includes(receipt.reason)
    return (
      receipt.state === 'reciprocated' &&
      receipt.reason === 'mutual' &&
      run.identityHistory?.some(
        (entry) =>
          entry.day === 21 && ['expose', 'listen'].includes(entry.choice),
      ) &&
      (raw.length === 2 || !hasOtherRomanticCommitment(run))
    )
  })
}

export function crossfireBondEnding(run: AcademyRun): string {
  const last = run.crossfireBond?.at(-1)
  if (!last || !validPromCrossfireBond(run.crossfireBond, run)) return ''
  const name = identityFor(last.partner).realName
  if (last.state === 'reciprocated')
    return (
      name +
      ' and the player have agreed to explore dating after the crisis. Neither owes the other a continuing relationship.'
    )
  if (last.state === 'separated')
    return (
      'The dating agreement with ' +
      name +
      ' has ended. Their field alliance remains a separate decision.'
    )
  return last.reason === 'partner'
    ? name + ' declined the invitation; that answer is respected.'
    : 'The player declined ' +
        name +
        '’s invitation. Neither owes the other romance.'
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
  const receipt = run.crossfireBond?.at(-1)
  if (receipt && validPromCrossfireBond(run.crossfireBond, run))
    return {
      partner: alliance.chosen,
      relationship: receipt.state,
      source:
        receipt.reason === 'partner'
          ? 'partner-refusal'
          : receipt.state === 'separated'
            ? 'agreement-ended'
            : undefined,
    }
  // A field alliance isn't consent. The personal chapter saves a conversation,
  // not an independent romantic agreement; never reconstruct one from standing.
  if (crisis === 'leverage') return undefined
  if (bond === 'ally')
    return { partner: alliance.chosen, relationship: 'platonic' }
  if (bond === 'court' && !reckoning)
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
