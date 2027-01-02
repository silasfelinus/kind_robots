// utils/livingPortrait/director.ts
//
// Decides which clip plays next. Pure, so the order can be tested without a
// browser: the store feeds it what is ready and plays what it returns.
import {
  actionClips,
  BREATHE,
  HUB_POSE,
  moveKey,
  TALK,
  type PortraitAction,
  type PortraitCharacter,
} from './cast'

export const PLAN_ORDERS = ['list', 'surprise'] as const
export type PlanOrder = (typeof PLAN_ORDERS)[number]
export type PortraitPlan = { order: PlanOrder; actions: string[] }
export const PLAN_LIMIT = 16

export type DirectorState = {
  pose: string
  queue: string[]
  calm: number
  last: string | null
  next: { index: number; key: string } | null
  current: string | null
}

export type DirectorInput = {
  character: PortraitCharacter
  plan: PortraitPlan
  ready: (slot: string) => boolean
  speaking: boolean
  random: () => number
}

export function newDirector(): DirectorState {
  return {
    pose: HUB_POSE,
    queue: [],
    calm: 2,
    last: null,
    next: null,
    current: null,
  }
}

export function defaultPlan(character: PortraitCharacter): PortraitPlan {
  const moods = character.actions.filter((action) => action.group === 'mood')
  const props = character.actions.filter((action) => action.group === 'prop')
  const actions: string[] = []
  for (let index = 0; index < Math.max(moods.length, props.length); index++) {
    const mood = moods[index]
    const prop = props[index]
    if (prop) actions.push(prop.key)
    if (mood) actions.push(mood.key)
  }
  return { order: 'list', actions }
}

export function portraitPlan(
  character: PortraitCharacter,
  value: unknown,
): PortraitPlan {
  if (!value || typeof value !== 'object') return defaultPlan(character)
  const raw = value as Record<string, unknown>
  if (!Array.isArray(raw.actions)) return defaultPlan(character)
  return {
    order: PLAN_ORDERS.find((order) => order === raw.order) ?? 'list',
    actions: raw.actions
      .filter((key): key is string =>
        character.actions.some((action) => action.key === key),
      )
      .slice(0, PLAN_LIMIT),
  }
}

export function findAction(character: PortraitCharacter, key: string | null) {
  return character.actions.find((action) => action.key === key) ?? null
}

export function actionIsReady(
  action: PortraitAction | null,
  ready: DirectorInput['ready'],
) {
  return !!action && actionClips(action).every(ready)
}

/** The next action that can play. Ones that are not made yet are passed over. */
export function chooseNext(
  { character, plan, ready, random }: DirectorInput,
  after: number,
  last: string | null,
): DirectorState['next'] {
  const open = plan.actions
    .map((key, index) => ({ key, index }))
    .filter(({ key }) => actionIsReady(findAction(character, key), ready))
  if (!open.length) return null
  if (plan.order === 'surprise') {
    const fresh = open.filter(({ key }) => key !== last)
    const pool = fresh.length ? fresh : open
    return pool[Math.floor(random() * pool.length)] ?? null
  }
  return open.find(({ index }) => index > after) ?? open[0] ?? null
}

function calmBeats({ character, random }: DirectorInput) {
  const [least, most] = character.calm
  return least + Math.floor(random() * (most - least + 1))
}

function holdsFor(action: PortraitAction, random: () => number) {
  const [first = '', ...rest] = action.holds
  if (!rest.length) return [first, first]
  const extra = rest[Math.floor(random() * rest.length)] ?? first
  return [first, extra, first]
}

function still(state: DirectorState, input: DirectorInput): string | null {
  const { ready, random } = input
  const quiet = ['loop:glance', 'loop:sway'].filter(
    (key) => ready(key) && key !== state.last,
  )
  const pick = quiet[Math.floor(random() * quiet.length)]
  if (pick && state.last === BREATHE && random() < 0.45) return pick
  return ready(BREATHE) ? BREATHE : null
}

/** Advances one clip. Returns null while she has no breathing loop to rest on. */
export function nextClip(
  state: DirectorState,
  input: DirectorInput,
): { state: DirectorState; clip: string | null } {
  const { character, ready, speaking } = input
  const next: DirectorState = { ...state, queue: [...state.queue] }
  const play = (clip: string | null) => {
    next.last = clip
    const arrives = clip ? character.slots[clip]?.to : null
    if (arrives) next.pose = arrives
    return { state: next, clip }
  }

  if (!ready(BREATHE)) return { state: newDirector(), clip: null }

  if (next.pose !== HUB_POSE) {
    const leave = moveKey(next.pose, HUB_POSE)
    next.queue = speaking ? [] : next.queue.filter(ready)
    const clip = next.queue.shift() ?? leave
    if (ready(clip)) return play(clip)
    next.pose = HUB_POSE
  }

  next.queue = []
  next.current = null
  if (speaking) return play(ready(TALK) ? TALK : BREATHE)
  if (!actionIsReady(findAction(character, next.next?.key ?? null), ready))
    next.next = chooseNext(input, -1, null)
  if (next.calm > 0 || !next.next) {
    next.calm = Math.max(0, next.calm - 1)
    return play(still(state, input))
  }

  const chosen = next.next
  const action = findAction(character, chosen.key)!
  const clips = [
    moveKey(HUB_POSE, action.pose),
    ...holdsFor(action, input.random),
    moveKey(action.pose, HUB_POSE),
  ]
  next.queue = clips.slice(1)
  next.current = action.key
  next.calm = calmBeats(input)
  next.next = chooseNext(input, chosen.index, action.key)
  return play(clips[0] ?? null)
}
