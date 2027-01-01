export const SCENE_ASSETS = {
  serendipity: '/holodeck/sets/sister-studio/serendipity.glb',
  sabrina: '/holodeck/sets/sister-studio/sabrina.glb',
  'male-base': '/holodeck/sets/adult-studio/male-base.glb',
  'female-base': '/holodeck/sets/adult-studio/female-base.glb',
  'top-hat': '/holodeck/sets/adult-studio/gear/top-hat.glb',
} as const

export type SceneAssetId = keyof typeof SCENE_ASSETS
export type SceneVector = [number, number, number]
export type SceneTransform = {
  position: SceneVector
  rotation: SceneVector
  scale: SceneVector
}
export type SceneInstance = {
  id: string
  assetId: SceneAssetId
  transform: SceneTransform
}
export type AnimatorScene = {
  version: 1
  instances: SceneInstance[]
  selectedId: string | null
}

export const MAX_SCENE_INSTANCES = 16
const MAX_SCENE_JSON = 64_000
const INSTANCE_ID = /^[a-zA-Z0-9_-]{1,64}$/

export function emptyAnimatorScene(): AnimatorScene {
  return { version: 1, instances: [], selectedId: null }
}

export function defaultSceneTransform(): SceneTransform {
  return { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function exactKeys(value: Record<string, unknown>, keys: string[]) {
  return (
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  )
}

function idValid(value: unknown): value is string {
  return typeof value === 'string' && INSTANCE_ID.test(value)
}

function assetValid(value: unknown): value is SceneAssetId {
  return typeof value === 'string' && Object.hasOwn(SCENE_ASSETS, value)
}

function vector(
  value: unknown,
  min: number,
  max: number,
): SceneVector | null {
  if (
    !Array.isArray(value) ||
    value.length !== 3 ||
    ![...value].every(
      (n) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max,
    )
  )
    return null
  return [value[0], value[1], value[2]]
}

function readTransform(value: unknown): SceneTransform | null {
  if (!record(value) || !exactKeys(value, ['position', 'rotation', 'scale']))
    return null
  const position = vector(value.position, -100, 100)
  const rotation = vector(value.rotation, -360, 360)
  const scale = vector(value.scale, 0.01, 10)
  return position && rotation && scale ? { position, rotation, scale } : null
}

function readInstance(value: unknown): SceneInstance | null {
  if (
    !record(value) ||
    !exactKeys(value, ['id', 'assetId', 'transform']) ||
    !idValid(value.id) ||
    !assetValid(value.assetId)
  )
    return null
  const transform = readTransform(value.transform)
  return transform ? { id: value.id, assetId: value.assetId, transform } : null
}

export function readAnimatorScene(raw: string): AnimatorScene | null {
  if (raw.length > MAX_SCENE_JSON) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (
      !record(value) ||
      !exactKeys(value, ['version', 'instances', 'selectedId']) ||
      value.version !== 1 ||
      !Array.isArray(value.instances) ||
      value.instances.length > MAX_SCENE_INSTANCES
    )
      return null
    const instances: SceneInstance[] = []
    const ids = new Set<string>()
    for (const item of value.instances) {
      const instance = readInstance(item)
      if (!instance || ids.has(instance.id)) return null
      ids.add(instance.id)
      instances.push(instance)
    }
    const selectedId = value.selectedId
    if (
      selectedId !== null &&
      (!idValid(selectedId) || !ids.has(selectedId))
    )
      return null
    return { version: 1, instances, selectedId }
  } catch {
    return null
  }
}

export function addSceneInstance(
  scene: AnimatorScene,
  assetId: SceneAssetId,
  id: string,
  transform = defaultSceneTransform(),
): AnimatorScene {
  const instance = readInstance({ id, assetId, transform })
  if (
    !instance ||
    scene.instances.length >= MAX_SCENE_INSTANCES ||
    scene.instances.some((item) => item.id === id)
  )
    return scene
  return {
    ...scene,
    instances: [...scene.instances, instance],
    selectedId: id,
  }
}

export function duplicateSceneInstance(
  scene: AnimatorScene,
  sourceId: string,
  newId: string,
): AnimatorScene {
  const source = scene.instances.find((item) => item.id === sourceId)
  return source
    ? addSceneInstance(scene, source.assetId, newId, source.transform)
    : scene
}

export function selectSceneInstance(
  scene: AnimatorScene,
  id: string | null,
): AnimatorScene {
  if (id !== null && !scene.instances.some((item) => item.id === id))
    return scene
  return { ...scene, selectedId: id }
}

export function setSceneTransform(
  scene: AnimatorScene,
  id: string,
  transform: SceneTransform,
): AnimatorScene {
  const validated = readTransform(transform)
  if (!validated || !scene.instances.some((item) => item.id === id))
    return scene
  return {
    ...scene,
    instances: scene.instances.map((item) =>
      item.id === id ? { ...item, transform: validated } : item,
    ),
  }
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
    instances: scene.instances.filter((item) => item.id !== id),
    selectedId: scene.selectedId === id ? null : scene.selectedId,
  }
}
