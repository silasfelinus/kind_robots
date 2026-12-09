import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfDraftMatch } from './draftMatch'
import { sfSettleDraftReward } from './draftMatch'
import { SF_BID_POWERS } from './bidPowers'
import { SF_PSYCHIC_READERS, SF_PSYCHIC_CAPSTONES } from './psychicRead'
import { SF_LIVE_POWERS } from './cityPowers'
import { sfCanBorrowSignature, sfStageSignature } from './signatureSlots'
import { sfPowerLine, type SfPowerLevel } from './powers'
import { sfNpc } from './deck'

export interface SfDiscoveryChoice {
  identity: SignaturePowerId
  tier: SfPowerLevel
  title: string
  source: string
  text: string
}
export function sfExecutableSignatures() {
  const entries = [
    ...SF_LIVE_POWERS.map(({ identity, level }) => ({ identity, tier: level })),
    ...SF_BID_POWERS.map(({ identity, tier }) => ({ identity, tier })),
    ...SF_PSYCHIC_READERS.map(({ identity, tier }) => ({ identity, tier })),
    ...SF_PSYCHIC_CAPSTONES.map(({ identity, tier }) => ({ identity, tier })),
  ]
  return entries.filter(
    (entry, index) =>
      entries.findIndex(
        (other) =>
          other.identity === entry.identity && other.tier === entry.tier,
      ) === index,
  )
}
export function sfDiscoveryOptions(
  match: SfDraftMatch,
  seat: number,
  rewardId: string,
): SfDiscoveryChoice[] {
  if (
    !match.rewards.some(
      (reward) =>
        reward.id === rewardId &&
        reward.seat === seat &&
        reward.kind === 'signature',
    )
  )
    return []
  const face = match.bidFaces[seat] ?? 'hero'
  // Offer all currently executable eligible signatures. No random draw
  // changes the match RNG, and adding more implemented powers later does
  // not remove the eligibility of choices already recorded in a journal.
  return sfExecutableSignatures()
    .filter(({ identity, tier }) =>
      sfCanBorrowSignature(match, seat, identity, tier),
    )
    .map(({ identity, tier }) => {
      const power = sfPowerLine(identity)[tier - 1]!
      return {
        identity,
        tier,
        title: power.name,
        source: sfNpc(identity).alias,
        text: power[face],
      }
    })
    .sort((a, b) => b.tier - a.tier || a.title.localeCompare(b.title))
}
export function sfChooseSignatureDiscovery(
  match: SfDraftMatch,
  seat: number,
  rewardId: string,
  identity: SignaturePowerId,
  tier: SfPowerLevel,
): boolean {
  if (
    !sfDiscoveryOptions(match, seat, rewardId).some(
      (choice) => choice.identity === identity && choice.tier === tier,
    )
  )
    return false
  if (!sfSettleDraftReward(match, rewardId, () => true)) return false
  return sfStageSignature(match, seat, identity, tier)
}
