import { SMOOTH_ARMS } from './adultStudio'
import { POSE_JOINTS, type PracticePose } from './animatorPosePractice'
import {
  contactOrder,
  readContacts,
  retimedContact,
  type SceneContact,
  type SceneLimb,
} from './animatorSceneContacts'
import {
  exactKeys,
  readVector,
  record,
  type SceneVector,
} from './animatorSceneRead'

export type { SceneVector }

type SceneAsset = {
  label: string
  kind: 'character' | 'prop'
  src: string | null
  hair?: string
  makeup?: string
  tints?: Record<string, number>
  skip?: string
}

const SISTERS = '/holodeck/sets/sister-studio'
const BASES = '/holodeck/sets/adult-studio'

export const SCENE_ASSETS = {
  serendipity: {
    label: 'Serendipity',
    kind: 'character',
    src: `${SISTERS}/serendipity.glb`,
    hair: `${SISTERS}/hair-curls.glb`,
    makeup: `${SISTERS}/serendipity-makeup-signature.webp`,
  },
  sabrina: {
    label: 'Sabrina',
    kind: 'character',
    src: `${SISTERS}/sabrina.glb`,
    hair: `${SISTERS}/hair-wave.glb`,
    makeup: `${SISTERS}/sabrina-makeup-signature.webp`,
  },
  'male-base': {
    label: 'Male base',
    kind: 'character',
    src: `${BASES}/male-base.glb`,
  },
  'female-base': {
    label: 'Female base',
    kind: 'character',
    src: `${BASES}/female-base.glb`,
  },
  'male-base-front': {
    label: 'Male base, face forward',
    kind: 'character',
    src: `${BASES}/male-base-front.glb`,
  },
  'female-base-front': {
    label: 'Female base, face forward',
    kind: 'character',
    src: `${BASES}/female-base-front.glb`,
  },
  'serendipity-smooth': {
    label: 'Serendipity, smooth arms',
    kind: 'character',
    src: SMOOTH_ARMS.serendipity,
    hair: `${SISTERS}/hair-curls.glb`,
    makeup: `${SISTERS}/serendipity-makeup-signature.webp`,
  },
  'sabrina-smooth': {
    label: 'Sabrina, smooth arms',
    kind: 'character',
    src: SMOOTH_ARMS.sabrina,
    hair: `${SISTERS}/hair-wave.glb`,
    makeup: `${SISTERS}/sabrina-makeup-signature.webp`,
  },
  'male-base-smooth': {
    label: 'Male base, smooth arms',
    kind: 'character',
    src: SMOOTH_ARMS.male,
  },
  'female-base-smooth': {
    label: 'Female base, smooth arms',
    kind: 'character',
    src: SMOOTH_ARMS.female,
  },
  'top-hat': {
    label: 'Top hat',
    kind: 'prop',
    src: `${BASES}/gear/top-hat.glb`,
  },
  'theater-seat': {
    label: 'Theater seat',
    kind: 'prop',
    src: '/kind-band/nam/set/hall-seat.glb',
    tints: { velvet: 0x8c1c2e, gilt: 0xd99a35, dark: 0x3a2418 },
    skip: 'far',
  },
  kettledrum: {
    label: 'Kettledrum',
    kind: 'prop',
    src: '/kind-band/nam/set/hall-timpani.glb',
    tints: {
      copper: 0xb8643a,
      brass: 0xd0a24a,
      skin: 0xf0e6d2,
      steel: 0x8d949c,
    },
  },
} as const satisfies Record<string, SceneAsset>

/**
 * One of the owner's own models, by job id. Its bytes come only from the
 * owner-checked routes, so a scene never holds an address.
 */
export type OwnedAssetId = `mesh:${number}` | `import:${number}`
/** A character its owner put together from the studio's parts. */
export type BuiltAssetId = `built:${string}`
export type SceneAssetId =
  keyof typeof SCENE_ASSETS | OwnedAssetId | BuiltAssetId
export type SceneTransform = {
  position: SceneVector
  rotation: SceneVector
  scale: SceneVector
}
export type ScenePose = PracticePose
export type SceneState = { transform: SceneTransform; pose: ScenePose }
export type SceneKey = SceneState & { frame: number }
export type SceneInstance = SceneState & {
  id: string
  assetId: SceneAssetId
  name: string
  keys: SceneKey[]
  contacts: SceneContact[]
}
export type SceneLoopMode = 'loop' | 'pingpong' | 'reverse' | 'once'
export type SceneEasing = 'smooth' | 'linear' | 'hold'
export type SceneTimeline = {
  frames: number
  mode: SceneLoopMode
  easing: SceneEasing
}
export type AnimatorScene = {
  version: 3
  instances: SceneInstance[]
  timeline: SceneTimeline
  selectedId: string | null
}

export const SCENE_FPS = 24
export const MIN_SCENE_FRAMES = 12
export const MAX_SCENE_FRAMES = 240
export const MAX_SCENE_INSTANCES = 16
export const MAX_SCENE_KEYS = 256
export const MAX_SCENE_JSON = 400_000
export const SCENE_LOOP_MODES: SceneLoopMode[] = [
  'loop',
  'pingpong',
  'reverse',
  'once',
]
export const SCENE_EASINGS: SceneEasing[] = ['smooth', 'linear', 'hold']

const OWNED_ASSET = /^(mesh|import):([1-9]\d{0,9})$/
const BUILT_ASSET = /^built:([a-f0-9]{16})$/
const MAX_OWNED_ID = 2_147_483_647
const INSTANCE_ID = /^[a-zA-Z0-9_-]{1,64}$/
const INSTANCE_NAME = /^[^\p{C}]{1,60}$/u

export function emptyAnimatorScene(): AnimatorScene {
  return {
    version: 3,
    instances: [],
    timeline: { frames: 72, mode: 'loop', easing: 'smooth' },
    selectedId: null,
  }
}

export function isBundledAsset(id: string): id is keyof typeof SCENE_ASSETS {
  return Object.hasOwn(SCENE_ASSETS, id)
}

export function ownedSceneAsset(ref: string) {
  const match = OWNED_ASSET.exec(ref)
  const id = Number(match?.[2])
  return match && id <= MAX_OWNED_ID
    ? { source: match[1] as 'mesh' | 'import', id }
    : null
}

export function builtCharacterId(ref: string): string | null {
  return BUILT_ASSET.exec(ref)?.[1] ?? null
}

export function sceneAsset(id: SceneAssetId): SceneAsset {
  if (isBundledAsset(id)) return SCENE_ASSETS[id]
  return builtCharacterId(id)
    ? { label: 'My character', kind: 'character', src: null }
    : { label: 'My model', kind: 'prop', src: null }
}

export function sceneKeyCount(scene: AnimatorScene): number {
  return scene.instances.reduce((sum, item) => sum + item.keys.length, 0)
}

export function defaultSceneTransform(): SceneTransform {
  return { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }
}

function idValid(value: unknown): value is string {
  return typeof value === 'string' && INSTANCE_ID.test(value)
}

function assetValid(value: unknown): value is SceneAssetId {
  return (
    typeof value === 'string' &&
    (isBundledAsset(value) ||
      ownedSceneAsset(value) !== null ||
      builtCharacterId(value) !== null)
  )
}

function readTransform(value: unknown): SceneTransform | null {
  if (!record(value) || !exactKeys(value, ['position', 'rotation', 'scale']))
    return null
  const position = readVector(value.position, -100, 100)
  const rotation = readVector(value.rotation, -360, 360)
  const scale = readVector(value.scale, 0.01, 10)
  return position && rotation && scale ? { position, rotation, scale } : null
}

function readPose(value: unknown): ScenePose | null {
  if (!record(value)) return null
  const pose: ScenePose = {}
  for (const [joint, angles] of Object.entries(value)) {
    const rotation = readVector(angles, -180, 180)
    if (!Object.hasOwn(POSE_JOINTS, joint) || !rotation) return null
    pose[joint as keyof ScenePose] = rotation
  }
  return pose
}

export function jointed(assetId: SceneAssetId) {
  return (
    sceneAsset(assetId).kind === 'character' ||
    ownedSceneAsset(assetId) !== null
  )
}

function readState(
  value: Record<string, unknown>,
  assetId: SceneAssetId,
): SceneState | null {
  const transform = readTransform(value.transform)
  const pose = readPose(value.pose)
  return transform && pose && (jointed(assetId) || !Object.keys(pose).length)
    ? { transform, pose }
    : null
}

function readKeys(
  value: unknown,
  assetId: SceneAssetId,
  frames: number,
): SceneKey[] | null {
  if (!Array.isArray(value) || value.length > MAX_SCENE_KEYS) return null
  const keys: SceneKey[] = []
  for (const item of value) {
    if (
      !record(item) ||
      !exactKeys(item, ['frame', 'transform', 'pose']) ||
      !Number.isInteger(item.frame) ||
      (item.frame as number) <= (keys.at(-1)?.frame ?? -1) ||
      (item.frame as number) >= frames
    )
      return null
    const state = readState(item, assetId)
    if (!state) return null
    keys.push({ frame: item.frame as number, ...state })
  }
  return keys
}

function readTimeline(value: unknown): SceneTimeline | null {
  if (!record(value) || !exactKeys(value, ['frames', 'mode', 'easing']))
    return null
  const { frames } = value
  const mode = SCENE_LOOP_MODES.find((item) => item === value.mode)
  const easing = SCENE_EASINGS.find((item) => item === value.easing)
  return typeof frames === 'number' &&
    Number.isInteger(frames) &&
    frames >= MIN_SCENE_FRAMES &&
    frames <= MAX_SCENE_FRAMES &&
    mode &&
    easing
    ? { frames, mode, easing }
    : null
}

function readInstance(value: unknown, frames: number): SceneInstance | null {
  if (
    !record(value) ||
    !exactKeys(value, [
      'id',
      'assetId',
      'name',
      'transform',
      'pose',
      'keys',
      'contacts',
    ]) ||
    !idValid(value.id) ||
    !assetValid(value.assetId) ||
    typeof value.name !== 'string' ||
    !INSTANCE_NAME.test(value.name) ||
    value.name !== value.name.trim()
  )
    return null
  const { id, assetId, name } = value
  const state = readState(value, assetId)
  const keys = readKeys(value.keys, assetId, frames)
  const contacts = readContacts(value.contacts, frames)
  return state &&
    keys &&
    contacts?.every(({ limb }) => limb === 'Root' || jointed(assetId))
    ? { id, assetId, name, ...state, keys, contacts }
    : null
}

function contactsValid(instances: SceneInstance[]) {
  const assets = new Map(instances.map((item) => [item.id, item.assetId]))
  return (
    contactOrder(instances) !== null &&
    instances.every(({ contacts }) =>
      contacts.every(({ to }) => {
        const asset = to && assets.get(to.id)
        return !to || (asset && (to.joint === null || jointed(asset)))
      }),
    )
  )
}

function upgradeVersion1(value: Record<string, unknown>) {
  if (
    !exactKeys(value, ['version', 'instances', 'selectedId']) ||
    !Array.isArray(value.instances)
  )
    return null
  const instances: unknown[] = []
  for (const item of value.instances) {
    if (
      !record(item) ||
      !exactKeys(item, ['id', 'assetId', 'transform']) ||
      !assetValid(item.assetId)
    )
      return null
    instances.push({
      ...item,
      name: uniqueName(
        sceneAsset(item.assetId).label,
        instances as SceneInstance[],
      ),
      pose: {},
      keys: [],
    })
  }
  return {
    version: 2,
    instances,
    timeline: emptyAnimatorScene().timeline,
    selectedId: value.selectedId,
  }
}

function upgradeVersion2(value: Record<string, unknown>) {
  if (!Array.isArray(value.instances)) return null
  if (
    value.instances.some(
      (item) => !record(item) || Object.hasOwn(item, 'contacts'),
    )
  )
    return null
  return {
    ...value,
    version: 3,
    instances: value.instances.map((item) => ({ ...item, contacts: [] })),
  }
}

function upgraded(parsed: Record<string, unknown>) {
  const second = parsed.version === 1 ? upgradeVersion1(parsed) : parsed
  return second?.version === 2 ? upgradeVersion2(second) : second
}

export function readAnimatorScene(raw: string): AnimatorScene | null {
  if (raw.length > MAX_SCENE_JSON) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!record(parsed)) return null
    const value: Record<string, unknown> | null = upgraded(parsed)
    if (
      !value ||
      !exactKeys(value, ['version', 'instances', 'timeline', 'selectedId']) ||
      value.version !== 3 ||
      !Array.isArray(value.instances) ||
      value.instances.length > MAX_SCENE_INSTANCES
    )
      return null
    const timeline = readTimeline(value.timeline)
    if (!timeline) return null
    const instances: SceneInstance[] = []
    const ids = new Set<string>()
    for (const item of value.instances) {
      const instance = readInstance(item, timeline.frames)
      if (!instance || ids.has(instance.id)) return null
      ids.add(instance.id)
      instances.push(instance)
    }
    const selectedId = value.selectedId
    if (selectedId !== null && (!idValid(selectedId) || !ids.has(selectedId)))
      return null
    const scene: AnimatorScene = { version: 3, instances, timeline, selectedId }
    return sceneKeyCount(scene) <= MAX_SCENE_KEYS && contactsValid(instances)
      ? scene
      : null
  } catch {
    return null
  }
}

function uniqueName(label: string, instances: { name: string }[]) {
  const taken = new Set(instances.map((item) => item.name))
  let name = label
  for (let count = 2; taken.has(name); count++) name = `${label} ${count}`
  return name
}

function append(scene: AnimatorScene, draft: SceneInstance): AnimatorScene {
  const instance = readInstance(draft, scene.timeline.frames)
  if (
    !instance ||
    scene.instances.length >= MAX_SCENE_INSTANCES ||
    sceneKeyCount(scene) + instance.keys.length > MAX_SCENE_KEYS ||
    scene.instances.some((item) => item.id === instance.id)
  )
    return scene
  return {
    ...scene,
    instances: [...scene.instances, instance],
    selectedId: instance.id,
  }
}

export function addSceneInstance(
  scene: AnimatorScene,
  assetId: SceneAssetId,
  id: string,
  transform = defaultSceneTransform(),
): AnimatorScene {
  if (!assetValid(assetId)) return scene
  return append(scene, {
    id,
    assetId,
    name: uniqueName(sceneAsset(assetId).label, scene.instances),
    transform,
    pose: {},
    keys: [],
    contacts: [],
  })
}

function shifted(transform: SceneTransform, by: SceneVector): SceneTransform {
  const [x, y, z] = transform.position
  return { ...transform, position: [x + by[0], y + by[1], z + by[2]] }
}

export function duplicateSceneInstance(
  scene: AnimatorScene,
  sourceId: string,
  newId: string,
  by: SceneVector = [0, 0, 0],
): AnimatorScene {
  const source = scene.instances.find((item) => item.id === sourceId)
  if (!source) return scene
  return append(scene, {
    ...source,
    id: newId,
    name: uniqueName(sceneAsset(source.assetId).label, scene.instances),
    transform: shifted(source.transform, by),
    keys: source.keys.map((key) => ({
      ...key,
      transform: shifted(key.transform, by),
    })),
    contacts: source.contacts
      .filter(({ to }) => !to)
      .map((contact) => ({
        ...contact,
        position: [
          contact.position[0] + by[0],
          contact.position[1] + by[1],
          contact.position[2] + by[2],
        ],
      })),
  })
}

export function selectSceneInstance(
  scene: AnimatorScene,
  id: string | null,
): AnimatorScene {
  if (id !== null && !scene.instances.some((item) => item.id === id))
    return scene
  return { ...scene, selectedId: id }
}

export function updateSceneInstance(
  scene: AnimatorScene,
  id: string,
  change: Partial<Omit<SceneInstance, 'id' | 'assetId'>>,
): AnimatorScene {
  const current = scene.instances.find((item) => item.id === id)
  const next =
    current && readInstance({ ...current, ...change }, scene.timeline.frames)
  if (!next) return scene
  const updated = {
    ...scene,
    instances: scene.instances.map((item) => (item.id === id ? next : item)),
  }
  return sceneKeyCount(updated) <= MAX_SCENE_KEYS &&
    (!change.contacts || contactsValid(updated.instances))
    ? updated
    : scene
}

export function setSceneContact(
  scene: AnimatorScene,
  id: string,
  contact: SceneContact,
): AnimatorScene {
  const current = scene.instances.find((item) => item.id === id)
  if (!current) return scene
  return updateSceneInstance(scene, id, {
    contacts: [
      ...current.contacts.filter(({ limb }) => limb !== contact.limb),
      contact,
    ],
  })
}

export function removeSceneContact(
  scene: AnimatorScene,
  id: string,
  limb: SceneLimb,
): AnimatorScene {
  const current = scene.instances.find((item) => item.id === id)
  if (!current?.contacts.some((contact) => contact.limb === limb)) return scene
  return updateSceneInstance(scene, id, {
    contacts: current.contacts.filter((contact) => contact.limb !== limb),
  })
}

export function setSceneTransform(
  scene: AnimatorScene,
  id: string,
  transform: SceneTransform,
): AnimatorScene {
  return updateSceneInstance(scene, id, { transform })
}

export function resetSceneTransform(
  scene: AnimatorScene,
  id: string,
): AnimatorScene {
  return setSceneTransform(scene, id, defaultSceneTransform())
}

export function removeSceneInstance(
  scene: AnimatorScene,
  id: string,
): AnimatorScene {
  if (!scene.instances.some((item) => item.id === id)) return scene
  return {
    ...scene,
    instances: scene.instances
      .filter((item) => item.id !== id)
      .map((item) => ({
        ...item,
        contacts: item.contacts.filter(({ to }) => to?.id !== id),
      })),
    selectedId: scene.selectedId === id ? null : scene.selectedId,
  }
}

export function retimedKeys(
  keys: SceneKey[],
  from: number,
  to: number,
): SceneKey[] {
  const moved = new Map<number, SceneKey>()
  for (const key of keys) {
    const frame = Math.min(to - 1, Math.round((key.frame * to) / from))
    moved.set(frame, { ...key, frame })
  }
  return [...moved.values()]
}

export function setSceneTimeline(
  scene: AnimatorScene,
  change: Partial<SceneTimeline>,
): AnimatorScene {
  const timeline = readTimeline({ ...scene.timeline, ...change })
  if (!timeline) return scene
  const from = scene.timeline.frames
  return {
    ...scene,
    timeline,
    instances:
      timeline.frames === from
        ? scene.instances
        : scene.instances.map((item) => ({
            ...item,
            keys: retimedKeys(item.keys, from, timeline.frames),
            contacts: item.contacts.map((contact) =>
              retimedContact(contact, from, timeline.frames),
            ),
          })),
  }
}

/** Private models stay in the studio, so only built-in casts can leave it. */
export function exportable(scene: AnimatorScene): boolean {
  return (
    scene.instances.length > 0 &&
    scene.instances.every(({ assetId }) => !ownedSceneAsset(assetId))
  )
}

/** Every asset a scene points at. Anything that saves or shares reads this. */
export function sceneAssetRefs(scene: AnimatorScene): string[] {
  return [...new Set(scene.instances.map((item) => item.assetId))]
}
