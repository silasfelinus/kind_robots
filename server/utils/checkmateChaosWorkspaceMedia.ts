import {
  deriveMediaSigningKey,
  signMediaCapability,
  verifyMediaCapability,
} from './signedMediaCapability'
import {
  CHAOS_WORKSPACE_ART,
  type ChaosWorkspaceVariant,
} from '../../utils/checkmateChaos/workspaceArt'
import { CHAOS_ART_RECEIPTS } from './checkmateChaosArtReceipts'

const ttl = 6 * 60 * 60 * 1000
const hour = 60 * 60 * 1000
let key: Buffer | undefined
function signingKey() {
  return (key ??= deriveMediaSigningKey('kind-robots/checkmate-workspace/v1'))
}

export function workspaceReceipt(variant: unknown) {
  if (variant !== 'icon' && variant !== 'card' && variant !== 'hero')
    return undefined
  return CHAOS_ART_RECEIPTS.find(
    (receipt) => receipt.path === CHAOS_WORKSPACE_ART[variant],
  )
}

export function chaosWorkspaceMediaUrl(
  variant: ChaosWorkspaceVariant,
  now = Date.now(),
) {
  const receipt = workspaceReceipt(variant)
  if (!receipt) throw new Error('Missing workspace art receipt')
  const exp = Math.floor(now / hour) * hour + ttl
  const sig = signMediaCapability(
    signingKey(),
    `${variant}:${receipt.imageId}:${exp}`,
  )
  return `/api/checkmate-chaos/workspace-art/${variant}?exp=${exp}&sig=${sig}`
}

export function verifyChaosWorkspaceMedia(
  variant: ChaosWorkspaceVariant,
  expires: unknown,
  sig: unknown,
  now = Date.now(),
) {
  const receipt = workspaceReceipt(variant)
  return Boolean(
    receipt &&
    verifyMediaCapability(
      signingKey(),
      `${variant}:${receipt.imageId}:${Number(expires)}`,
      expires,
      sig,
      now,
      ttl,
    ),
  )
}
