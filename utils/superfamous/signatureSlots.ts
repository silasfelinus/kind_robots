import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfDraftMatch } from './draftMatch'
import { SF_POWER_LEVELS, sfPowerLine, type SfPowerLevel } from './powers'

type BorrowedSlots = Partial<Record<SfPowerLevel, SignaturePowerId>>
export interface SfSignatureSlots {
  active: BorrowedSlots[]
  pending: BorrowedSlots[]
}
export function sfNewSignatureSlots(seats: number): SfSignatureSlots {
  return {
    active: Array.from({ length: seats }, () => ({})),
    pending: Array.from({ length: seats }, () => ({})),
  }
}
export function sfSlotOwner(
  match: SfDraftMatch,
  seat: number,
  tier: SfPowerLevel,
) {
  return match.signatureSlots.active[seat]?.[tier] ?? match.cast.players[seat]
}
export function sfCanBorrowSignature(
  match: SfDraftMatch,
  seat: number,
  identity: SignaturePowerId,
  tier: SfPowerLevel,
): boolean {
  const player = match.seats[seat]
  if (
    match.phase !== 'reward' ||
    match.round >= 8 ||
    !player ||
    !SF_POWER_LEVELS.includes(tier) ||
    tier > player.form ||
    match.signatureSlots.active[seat]?.[tier] ||
    match.signatureSlots.pending[seat]?.[tier] ||
    !match.cast.deck.includes(identity)
  )
    return false
  // Character identity and power identity are separate. The source must
  // be uncast when chosen, but a later NPC recruitment cannot revoke a power.
  return ![
    ...match.signatureSlots.active,
    ...match.signatureSlots.pending,
  ].some((row) => row[tier] === identity)
}
export function sfStageSignature(
  match: SfDraftMatch,
  seat: number,
  identity: SignaturePowerId,
  tier: SfPowerLevel,
) {
  if (!sfCanBorrowSignature(match, seat, identity, tier)) return false
  match.signatureSlots.pending[seat]![tier] = identity
  return true
}
export function sfApplySignatureSlots(match: SfDraftMatch) {
  for (const [seat, pending] of match.signatureSlots.pending.entries()) {
    Object.assign(match.signatureSlots.active[seat]!, pending)
  }
  match.signatureSlots.pending = match.seats.map(() => ({}))
}
export function sfSignatureSlotView(
  match: SfDraftMatch,
  seat: number,
  viewer: number | null,
) {
  return SF_POWER_LEVELS.flatMap((tier) => {
    const identity = sfSlotOwner(match, seat, tier)
    if (!identity) return []
    const power = sfPowerLine(identity)[tier - 1]!
    const pending =
      seat === viewer ? match.signatureSlots.pending[seat]?.[tier] : undefined
    return [
      {
        tier,
        identity,
        title: power.name,
        borrowed: identity !== match.cast.players[seat],
        unlocked: tier <= match.seats[seat]!.form,
        ...(pending
          ? {
              pending: {
                identity: pending,
                title: sfPowerLine(pending)[tier - 1]!.name,
              },
            }
          : {}),
      },
    ]
  })
}
