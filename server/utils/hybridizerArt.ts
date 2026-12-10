import { starterForIdentity } from './hybridizerFusion'

export const HYBRIDIZER_ART_STEPS = 8
export const HYBRIDIZER_ART_SIZE = 1024
export const HYBRIDIZER_ART_PRIORITY = 100
export const HYBRIDIZER_ACTIVE_USER_LIMIT = 3
export const HYBRIDIZER_RETRY_LIMIT = 2
// Launch hybrids are low-priority bulk art: Silas, 2026-11-02, "Hybridizer can just be low
// priority, submit all, and be done with it." They render only when no interactive fusion,
// game or project art is waiting, so the whole 4,000-pair launch set can sit in the queue at
// once instead of trickling in through a small window the top-up cron rarely refills.
export const HYBRIDIZER_BATCH_PRIORITY = 1
export const HYBRIDIZER_BATCH_MAX_PAIRS = 50
export const HYBRIDIZER_BATCH_PENDING_CAP = 4000

export type HybridizerSubjectKind = 'creature' | 'object'

function withArticle(title: string): string {
  const name = title.trim().toLowerCase()
  return (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name
}

// The artwork is the hybrid itself. Specimen jars and fusion machinery are
// front-end chrome only, so the prompt never stages the result in a laboratory.
export type HybridizerRevisionDirection = {
  leftWeight?: number
  direction?: string
}

export function hybridizerArtPrompt(
  leftTitle: string,
  rightTitle: string,
  kind: HybridizerSubjectKind = 'creature',
  revision: HybridizerRevisionDirection = {},
): string {
  const left = withArticle(leftTitle)
  const right = withArticle(rightTitle)
  const leftWeight = revision.leftWeight ?? 50
  const subject =
    kind === 'object' ? 'One single object' : 'One single living creature'
  const balance =
    leftWeight === 50
      ? 'an even physical blend of ' + left + ' and ' + right
      : 'a physical blend with approximately ' +
        leftWeight +
        '% characteristics of ' +
        left +
        ' and ' +
        (100 - leftWeight) +
        '% of ' +
        right
  return [
    subject +
      ' that is ' +
      balance +
      '. Its shape, colors, surface textures and signature',
    'features come from both, merged into one coherent body so that both',
    left + ' and ' + right + ' are instantly recognizable.',
    'Full view, centered, three-quarter angle, standing on a plain light grey',
    'studio backdrop with a soft floor shadow and even soft lighting.',
    'Vivid, detailed painterly illustration with crisp edges.',
    revision.direction?.trim()
      ? 'Additional creative direction: ' + revision.direction.trim()
      : '',
  ]
    .filter(Boolean)
    .join(' ')
}

// Players who did not create a public discovery can still fix one that does
// not read as a hybrid: a "community re-roll" renders a new seed with fixed
// guidance. They cannot write prompt text or change the ingredient balance,
// so a re-roll can only make another honest attempt at the same pair. Old
// versions stay in the revision gallery and editors can promote them back.
export const HYBRIDIZER_REROLL_DIRECTION =
  'Both ingredients must be unmistakable in one fused body: for example the ' +
  'head and face of one on the body, legs and tail of the other, with fur, ' +
  'feathers, scales or colors from both; a fruit or object becomes part of ' +
  'the body itself. Never show only one of them, and never show two ' +
  'separate creatures or objects side by side.'

export type HybridizerRevisionMode = 'editor' | 'community' | 'curation'

export type HybridizerRevisionRequest = {
  mode: HybridizerRevisionMode
  focusKey: string
  focusWeight: number
  direction: string
}

// Validates a resubmit body. Returns null when the request is malformed.
// Editors (the discovery creator or an admin) may set balance and direction;
// an admin may also ask for a low-priority curation resubmit. Everyone else
// on a public discovery gets the fixed community re-roll, whatever they send.
export function hybridizerRevisionRequest(
  body: Record<string, unknown>,
  context: {
    isEditor: boolean
    isAdmin: boolean
    isPublic: boolean
    firstKey: string
    secondKey: string
  },
): HybridizerRevisionRequest | null {
  if (!context.isEditor) {
    if (!context.isPublic) return null
    return {
      mode: 'community',
      focusKey: context.firstKey,
      focusWeight: 50,
      direction: HYBRIDIZER_REROLL_DIRECTION,
    }
  }
  if (body.curation === true) {
    if (!context.isAdmin) return null
    return {
      mode: 'curation',
      focusKey: context.firstKey,
      focusWeight: 50,
      direction: HYBRIDIZER_REROLL_DIRECTION,
    }
  }
  const direction = body.direction ?? ''
  const focusWeight = body.focusWeight ?? 50
  const focusKey = body.focusKey ?? context.firstKey
  if (
    typeof direction !== 'string' ||
    direction.length > 500 ||
    typeof focusWeight !== 'number' ||
    !Number.isInteger(focusWeight) ||
    focusWeight < 10 ||
    focusWeight > 90 ||
    (focusKey !== context.firstKey && focusKey !== context.secondKey)
  )
    return null
  return {
    mode: 'editor',
    focusKey: focusKey as string,
    focusWeight,
    direction: direction.trim(),
  }
}

export function hybridizerSubjectKind(
  leftTaxonomy: string | null | undefined,
  rightTaxonomy: string | null | undefined,
): HybridizerSubjectKind {
  return leftTaxonomy === 'OTHER' && rightTaxonomy === 'OTHER'
    ? 'object'
    : 'creature'
}

export function hybridizerArtSeed(fusionId: string): number {
  if (!/^[a-f0-9]{64}$/.test(fusionId))
    throw new Error('Invalid fusion fingerprint.')
  return Number.parseInt(fusionId.slice(0, 8), 16)
}

// A new rendering changes only the art seed, never the canonical pair key.
export function hybridizerRevisionSeed(
  fusionId: string,
  revision: number,
): number {
  if (!Number.isSafeInteger(revision) || revision < 0 || revision >= 12)
    throw new Error('Invalid hybrid illustration revision.')
  return (hybridizerArtSeed(fusionId) + revision * 7919) >>> 0
}

export function hybridizerInputLabel(key: string): string | null {
  return starterForIdentity(key)?.title ?? null
}

export function hybridizerDeliverableUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const path = value.trim()
  if (/^\/(?!\/)[^\s]+$/.test(path)) return path
  if (/^https:\/\/[a-z0-9.-]+(?:\/[^\s]*)?$/i.test(path)) return path
  return null
}

// A render whose bytes are stored but not yet offloaded to the media share
// has imagePath null. The public file route still serves those bytes to
// anyone, so a public image with stored bytes counts as delivered. Private
// images wait for the offload: the file route only accepts a Bearer token,
// which an <img> tag cannot send.
export function hybridizerArtUrl(
  image: { id: number; imagePath: string | null; isPublic: boolean | null },
  hasStoredBytes: boolean,
): string | null {
  const path = hybridizerDeliverableUrl(image.imagePath)
  if (path) return path
  if (!hasStoredBytes || image.isPublic !== true) return null
  if (!Number.isSafeInteger(image.id) || image.id <= 0) return null
  return `/api/art/images/${image.id}/file`
}

export type HybridizerPageSlice = { skip: number; take: number } | null

// The atlas lists discoveries that have a picture before those that do not,
// newest first within each group, so its first rows are real paintings. Given
// how many matching discoveries have a picture, split one page request into a
// slice of the illustrated group and a slice of the art-less group.
export function hybridizerArtFirstPage(
  illustratedTotal: number,
  skip: number,
  take: number,
): { illustrated: HybridizerPageSlice; artless: HybridizerPageSlice } {
  const illustratedTake = Math.max(0, Math.min(take, illustratedTotal - skip))
  const artlessTake = take - illustratedTake
  return {
    illustrated: illustratedTake ? { skip, take: illustratedTake } : null,
    artless: artlessTake
      ? { skip: Math.max(0, skip - illustratedTotal), take: artlessTake }
      : null,
  }
}

export type HybridizerQueueState =
  | 'STUDY'
  | 'QUEUED'
  | 'RENDERING'
  | 'DELIVERING'
  | 'READY'
  | 'FAILED'
  | 'CANCELLED'

export function hybridizerQueueState(
  artJobStatus: string | null,
  deliverableUrl: string | null,
): HybridizerQueueState {
  if (artJobStatus === 'DONE') return deliverableUrl ? 'READY' : 'DELIVERING'
  if (artJobStatus === 'RUNNING') return 'RENDERING'
  if (artJobStatus === 'PENDING') return 'QUEUED'
  if (artJobStatus === 'FAILED') return 'FAILED'
  if (artJobStatus === 'CANCELLED') return 'CANCELLED'
  return 'STUDY'
}
