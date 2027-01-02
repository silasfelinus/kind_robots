import { POSE_JOINTS, type PoseJoint } from './animatorPosePractice'
import type { SceneTimeline } from './animatorScene'
import {
  exactKeys,
  readVector,
  record,
  type SceneVector,
} from './animatorSceneRead'

export const SCENE_LIMBS = {
  RightHand: 'Right hand',
  LeftHand: 'Left hand',
  RightFoot: 'Right foot',
  LeftFoot: 'Left foot',
  Root: 'Whole body',
} as const
export type SceneLimb = keyof typeof SCENE_LIMBS
export type SceneTarget = { id: string; joint: PoseJoint | null }
/**
 * One limb staying on one place. The place is a spot on the stage, or moves
 * with another character's joint or a prop. Without a rotation the wrist or
 * ankle keeps following its own pose.
 */
export type SceneContact = {
  limb: SceneLimb
  to: SceneTarget | null
  position: SceneVector
  rotation: SceneVector | null
  start: number
  end: number
}
/** Asks the stage for a hold: touching or keeping the gap, steady or loose. */
export type HoldRequest = {
  to: SceneTarget | null
  touch: boolean
  steady?: boolean
}
type Holder = { id: string; contacts: SceneContact[] }
export type ContactStep = { id: string; contact: SceneContact }

const BLEND_FRAMES = 6

export function limbOf(joint: PoseJoint): Exclude<SceneLimb, 'Root'> | null {
  const side = joint.startsWith('Left')
    ? 'Left'
    : joint.startsWith('Right')
      ? 'Right'
      : null
  if (!side) return null
  return /Leg|Foot/.test(joint) ? `${side}Foot` : `${side}Hand`
}

function readTarget(value: unknown): SceneTarget | null {
  if (
    !record(value) ||
    !exactKeys(value, ['id', 'joint']) ||
    typeof value.id !== 'string' ||
    (value.joint !== null && !Object.hasOwn(POSE_JOINTS, String(value.joint)))
  )
    return null
  return { id: value.id, joint: value.joint as PoseJoint | null }
}

function readContact(value: unknown, frames: number): SceneContact | null {
  if (
    !record(value) ||
    !exactKeys(value, ['limb', 'to', 'position', 'rotation', 'start', 'end']) ||
    !Object.hasOwn(SCENE_LIMBS, String(value.limb)) ||
    !Number.isInteger(value.start) ||
    !Number.isInteger(value.end)
  )
    return null
  const limb = value.limb as SceneLimb
  const start = value.start as number
  const end = value.end as number
  const to = value.to === null ? null : readTarget(value.to)
  const position = readVector(value.position, -100, 100)
  const rotation =
    value.rotation === null ? null : readVector(value.rotation, -360, 360)
  if (
    !position ||
    (value.to !== null && !to) ||
    (value.rotation !== null && !rotation) ||
    (limb === 'Root' && (!to || !rotation)) ||
    start < 0 ||
    end < start ||
    end >= frames
  )
    return null
  return { limb, to, position, rotation, start, end }
}

export function readContacts(
  value: unknown,
  frames: number,
): SceneContact[] | null {
  if (!Array.isArray(value) || value.length > Object.keys(SCENE_LIMBS).length)
    return null
  const contacts: SceneContact[] = []
  for (const item of value) {
    const contact = readContact(item, frames)
    if (!contact || contacts.some(({ limb }) => limb === contact.limb))
      return null
    contacts.push(contact)
  }
  return contacts
}

/**
 * Contacts in the order they settle, so each one reaches for something that
 * has stopped moving. Null when they chase each other in a circle.
 */
export function contactOrder(holders: Holder[]): ContactStep[] | null {
  const name = (id: string, limb: SceneLimb) => `${id} ${limb}`
  const waiting = new Map<string, ContactStep>()
  for (const { id, contacts } of holders)
    for (const contact of contacts)
      waiting.set(name(id, contact.limb), { id, contact })
  const needs = ({ id, contact: { limb, to } }: ContactStep) => {
    const chain = to?.joint && limbOf(to.joint)
    return [
      limb === 'Root' ? null : name(id, 'Root'),
      to && name(to.id, 'Root'),
      to && chain && name(to.id, chain),
    ]
  }
  const order: ContactStep[] = []
  while (waiting.size) {
    const next = [...waiting].find(([, step]) =>
      needs(step).every((need) => !need || !waiting.has(need)),
    )
    if (!next) return null
    waiting.delete(next[0])
    order.push(next[1])
  }
  return order
}

export function contactWeight(
  { start, end }: SceneContact,
  { frames, mode, easing }: SceneTimeline,
  frame: number,
): number {
  if (start === 0 && end === frames - 1) return 1
  if (frame >= start && frame <= end) return 1
  if (easing === 'hold') return 0
  const before = frame < start
  const wraps = mode === 'loop' || mode === 'reverse'
  const near = before ? start - frame : frame - end
  const far = before ? frame + frames - end : start + frames - frame
  const t = 1 - (wraps ? Math.min(near, far) : near) / BLEND_FRAMES
  return t > 0 ? t * t * (3 - 2 * t) : 0
}

export function retimedContact(
  contact: SceneContact,
  from: number,
  to: number,
): SceneContact {
  const at = (frame: number) =>
    frame === from - 1
      ? to - 1
      : Math.min(to - 1, Math.round((frame * to) / from))
  return { ...contact, start: at(contact.start), end: at(contact.end) }
}
