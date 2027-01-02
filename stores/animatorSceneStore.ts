import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import {
  addSceneInstance,
  defaultSceneTransform,
  duplicateSceneInstance,
  emptyAnimatorScene,
  exportable,
  MAX_SCENE_INSTANCES,
  MAX_SCENE_KEYS,
  ownedSceneAsset,
  readAnimatorScene,
  removeSceneContact,
  removeSceneInstance,
  sceneKeyCount,
  selectSceneInstance,
  setSceneContact,
  setSceneTimeline,
  updateSceneInstance,
  type AnimatorScene,
  type SceneAssetId,
  type ScenePose,
  type SceneState,
  type SceneTimeline,
  type SceneTransform,
} from '@/utils/animatorScene'
import {
  contactWeight,
  limbOf,
  type SceneContact,
  type SceneLimb,
} from '@/utils/animatorSceneContacts'
import {
  clearSceneKeys,
  editSceneState,
  pasteSceneMotion,
  removeSceneKey,
  sampleSceneInstance,
  setSceneKey,
  timelineFrame,
  timelineSeconds,
  type SceneMotion,
} from '@/utils/animatorSceneMotion'
import type { PoseJoint, PoseRotation } from '@/utils/animatorPosePractice'
import type { SceneTool } from '@/utils/animatorSceneStage'

const HISTORY = 60
const MERGE_MS = 700
const SPACING = 1.1
const SLOTS = [0, 1, -1, 2, -2, 3, -3, 4, -4]

export const useAnimatorSceneStore = defineStore('animatorScene', () => {
  const userStore = useUserStore()
  const owner = computed(() =>
    userStore.isAdmin ? (userStore.user?.id ?? null) : null,
  )
  const scene = shallowRef<AnimatorScene>(emptyAnimatorScene())
  const past = shallowRef<AnimatorScene[]>([])
  const future = shallowRef<AnimatorScene[]>([])
  const frame = ref(0)
  const playing = ref(false)
  const joint = ref<PoseJoint | null>(null)
  const tool = ref<SceneTool>('move')
  const loading = ref(0)
  const failed = ref<SceneAssetId[]>([])
  const rigged = ref<string[]>([])
  const chosenLimb = ref<SceneLimb>('RightHand')
  const short = ref<string[]>([])
  const copiedPose = shallowRef<ScenePose | null>(null)
  const copiedMotion = shallowRef<SceneMotion | null>(null)
  const exporting = ref(false)
  const exportError = ref('')
  let lastEdit = { tag: '', at: 0 }
  let token = 0

  const selected = computed(
    () =>
      scene.value.instances.find(
        (item) => item.id === scene.value.selectedId,
      ) ?? null,
  )
  const selectedState = computed<SceneState | null>(() =>
    selected.value
      ? sampleSceneInstance(selected.value, scene.value.timeline, frame.value)
      : null,
  )
  const limb = computed<SceneLimb>(() =>
    selected.value && rigged.value.includes(selected.value.id)
      ? chosenLimb.value
      : 'Root',
  )
  const contact = computed(
    () =>
      selected.value?.contacts.find((item) => item.limb === limb.value) ?? null,
  )
  const held = computed<SceneLimb[]>(() =>
    (selected.value?.contacts ?? [])
      .filter((item) => contactWeight(item, scene.value.timeline, frame.value))
      .map((item) => item.limb),
  )
  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)
  const canAdd = computed(
    () => scene.value.instances.length < MAX_SCENE_INSTANCES,
  )
  const canExport = computed(() => exportable(scene.value))
  const canKey = computed(() => sceneKeyCount(scene.value) < MAX_SCENE_KEYS)

  function pause() {
    if (!playing.value) return
    cancelAnimationFrame(token)
    playing.value = false
    frame.value = Math.round(frame.value) % scene.value.timeline.frames
  }

  function forget() {
    past.value = []
    future.value = []
    lastEdit = { tag: '', at: 0 }
  }

  function open(next: AnimatorScene) {
    pause()
    forget()
    frame.value = 0
    joint.value = null
    scene.value = next
  }

  function clear() {
    open(emptyAnimatorScene())
    copiedPose.value = null
    copiedMotion.value = null
    exportError.value = ''
  }

  watch(owner, clear, { flush: 'sync' })

  function commit(next: AnimatorScene, tag = '') {
    if (owner.value === null || next === scene.value) return false
    const now = Date.now()
    const merges =
      tag !== '' && tag === lastEdit.tag && now - lastEdit.at < MERGE_MS
    if (!merges) past.value = [...past.value, scene.value].slice(-HISTORY)
    future.value = []
    lastEdit = { tag, at: now }
    scene.value = next
    return true
  }

  function step(source: typeof past, target: typeof past) {
    const next = source.value.at(-1)
    if (owner.value === null || !next) return
    pause()
    source.value = source.value.slice(0, -1)
    target.value = [...target.value, scene.value]
    lastEdit = { tag: '', at: 0 }
    scene.value = next
    frame.value = Math.min(frame.value, next.timeline.frames - 1)
    if (!selected.value) joint.value = null
  }

  function undo() {
    step(past, future)
  }

  function redo() {
    step(future, past)
  }

  function freeSpot(): SceneTransform {
    const taken = scene.value.instances.map(
      (item) =>
        sampleSceneInstance(item, scene.value.timeline, frame.value).transform
          .position,
    )
    const spots = [0, 1, 2].flatMap((row) =>
      SLOTS.map((slot) => [slot * SPACING, 0, 0 - row * SPACING] as const),
    )
    const spot = spots.find(([x, , z]) =>
      taken.every((at) => Math.hypot(at[0] - x, at[2] - z) > SPACING * 0.6),
    )
    return {
      ...defaultSceneTransform(),
      position: spot ? [...spot] : [0, 0, 0],
    }
  }

  function add(assetId: SceneAssetId, name = '') {
    pause()
    const id = crypto.randomUUID()
    const added = addSceneInstance(scene.value, assetId, id, freeSpot())
    const label = name.slice(0, 60).trim()
    if (commit(label ? updateSceneInstance(added, id, { name: label }) : added))
      joint.value = null
  }

  async function ownedModel(assetId: SceneAssetId): Promise<ArrayBuffer> {
    const asset = ownedSceneAsset(assetId)
    const token = userStore.token || userStore.user?.token
    if (!asset || owner.value === null || !token)
      throw new Error('This model cannot be opened.')
    const response = await fetch(
      asset.source === 'mesh'
        ? `/api/art/queue/${asset.id}/mesh?review=owned`
        : `/api/art/meshes/studio-imports/${asset.id}/model`,
      {
        headers: { Authorization: `Bearer ${token}` },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(90_000),
      },
    )
    if (
      !response.ok ||
      !response.headers.get('content-type')?.startsWith('model/gltf-binary')
    )
      throw new Error('This model cannot be opened.')
    return response.arrayBuffer()
  }

  function duplicate(id: string) {
    const source = scene.value.instances.find((item) => item.id === id)
    if (!source) return
    pause()
    const from = sampleSceneInstance(source, scene.value.timeline, frame.value)
      .transform.position
    const to = freeSpot().position
    if (
      commit(
        duplicateSceneInstance(scene.value, id, crypto.randomUUID(), [
          to[0] - from[0],
          0,
          to[2] - from[2],
        ]),
      )
    )
      joint.value = null
  }

  function select(id: string | null, part: PoseJoint | null = null) {
    if (owner.value === null) return
    scene.value = selectSceneInstance(scene.value, id)
    if (part && tool.value === 'hold')
      chosenLimb.value = limbOf(part) ?? chosenLimb.value
    else {
      joint.value = id ? part : null
      if (part) tool.value = 'pose'
    }
  }

  function reportStage(
    pending: number,
    missing: SceneAssetId[],
    posable: string[],
  ) {
    loading.value = pending
    failed.value = missing
    rigged.value = posable
  }

  function reportReach(missed: string[]) {
    short.value = missed
  }

  function setContact(id: string, next: SceneContact) {
    pause()
    commit(
      setSceneContact(scene.value, id, next),
      `${id}:${next.limb}:${next.to?.id}:${next.to?.joint}`,
    )
  }

  function letGo(id: string, part: SceneLimb) {
    pause()
    commit(removeSceneContact(scene.value, id, part))
  }

  function startOver(id: string) {
    const state = selectedState.value
    if (!state) return
    pause()
    commit(
      updateSceneInstance(scene.value, id, {
        transform: state.transform,
        pose: {},
        keys: [],
        contacts: [],
      }),
    )
  }

  function rename(id: string, name: string) {
    commit(updateSceneInstance(scene.value, id, { name: name.trim() }))
  }

  function remove(id: string) {
    pause()
    commit(removeSceneInstance(scene.value, id))
    if (!selected.value) joint.value = null
  }

  function edit(id: string, change: Partial<SceneState>, tag: string) {
    pause()
    commit(
      editSceneState(scene.value, id, frame.value, change),
      `${id}:${frame.value}:${tag}`,
    )
  }

  function transform(id: string, next: SceneTransform) {
    edit(id, { transform: next }, 'transform')
  }

  function reset(id: string) {
    edit(id, { transform: defaultSceneTransform() }, '')
  }

  function setPose(id: string, pose: ScenePose) {
    edit(id, { pose }, '')
  }

  function turnJoint(id: string, part: PoseJoint, angles: PoseRotation) {
    const instance = scene.value.instances.find((item) => item.id === id)
    if (!instance) return
    const { pose } = sampleSceneInstance(
      instance,
      scene.value.timeline,
      frame.value,
    )
    const next = Object.entries({ ...pose, [part]: angles }).filter(
      ([name]) => name !== part || angles.some((angle) => angle !== 0),
    )
    edit(id, { pose: Object.fromEntries(next) }, part)
  }

  function copyPose() {
    if (selectedState.value) copiedPose.value = { ...selectedState.value.pose }
  }

  function copyMotion() {
    if (selected.value?.keys.length)
      copiedMotion.value = {
        frames: scene.value.timeline.frames,
        keys: selected.value.keys,
      }
  }

  function pasteMotion(id: string) {
    if (!copiedMotion.value) return
    pause()
    commit(pasteSceneMotion(scene.value, id, copiedMotion.value, frame.value))
  }

  async function exportFile(build: (scene: AnimatorScene) => Promise<Blob>) {
    const account = owner.value
    if (account === null || exporting.value || !canExport.value) return null
    exporting.value = true
    exportError.value = ''
    try {
      const file = await build(scene.value)
      return owner.value === account ? file : null
    } catch {
      if (owner.value === account)
        exportError.value = 'The scene could not be downloaded. Try again.'
      return null
    } finally {
      exporting.value = false
    }
  }

  function addKey(id: string) {
    pause()
    commit(setSceneKey(scene.value, id, frame.value))
  }

  function addKeys() {
    pause()
    commit(
      scene.value.instances.reduce(
        (next, item) => setSceneKey(next, item.id, frame.value),
        scene.value,
      ),
    )
  }

  function removeKey(id: string, at: number) {
    pause()
    commit(removeSceneKey(scene.value, id, at))
  }

  function clearKeys(id: string) {
    pause()
    commit(clearSceneKeys(scene.value, id, frame.value))
  }

  function setTimeline(change: Partial<SceneTimeline>) {
    pause()
    const at = frame.value / scene.value.timeline.frames
    if (!commit(setSceneTimeline(scene.value, change), 'timeline')) return
    const { frames } = scene.value.timeline
    frame.value = Math.min(frames - 1, Math.round(at * frames))
  }

  function scrub(next: number) {
    pause()
    frame.value = Math.min(
      scene.value.timeline.frames - 1,
      Math.max(0, Math.round(next)),
    )
  }

  function play() {
    if (owner.value === null || playing.value) return
    const { timeline } = scene.value
    if (timeline.mode === 'once' && frame.value >= timeline.frames - 1)
      frame.value = 0
    const start =
      performance.now() - timelineSeconds(timeline, frame.value) * 1000
    playing.value = true
    const tick = (now: number) => {
      if (!playing.value) return
      frame.value = timelineFrame(timeline, (now - start) / 1000)
      if (timeline.mode === 'once' && frame.value >= timeline.frames - 1)
        return pause()
      token = requestAnimationFrame(tick)
    }
    token = requestAnimationFrame(tick)
  }

  function serialize() {
    return JSON.stringify(scene.value)
  }

  function restore(raw: string) {
    if (owner.value === null) return false
    const next = readAnimatorScene(raw)
    if (!next) return false
    open(next)
    return true
  }

  return {
    scene,
    frame,
    playing,
    joint,
    tool,
    loading,
    failed,
    rigged,
    limb,
    chosenLimb,
    contact,
    held,
    short,
    copiedPose,
    copiedMotion,
    exporting,
    exportError,
    selected,
    selectedState,
    canUndo,
    canRedo,
    canAdd,
    canKey,
    canExport,
    add,
    ownedModel,
    duplicate,
    select,
    reportStage,
    reportReach,
    setContact,
    letGo,
    startOver,
    rename,
    transform,
    reset,
    remove,
    setPose,
    turnJoint,
    copyPose,
    copyMotion,
    pasteMotion,
    exportFile,
    addKey,
    addKeys,
    removeKey,
    clearKeys,
    setTimeline,
    scrub,
    play,
    pause,
    undo,
    redo,
    serialize,
    restore,
    clear,
  }
})
