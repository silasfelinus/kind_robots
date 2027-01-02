<template>
  <div
    ref="host"
    class="absolute inset-0 touch-none"
    data-testid="animator-stage"
    :data-ready="ready ? 'true' : 'false'"
    role="img"
    :aria-label="label"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  buildStudioClips,
  faceShapes,
  missingBones,
} from '@/utils/animatorClips'
import {
  ADULT_GEAR_SLOTS,
  gearPiece,
  gearSrc,
  type AdultGearSlot,
  type AdultLook,
} from '@/utils/adultStudio'
import { buildInsertable } from '@/utils/adultStudioInsertables'
import {
  DEBBIE_NATIVE_RIG,
  requestDebbieNativeRig,
} from '@/utils/animatorNativeRig'
import { useUserStore } from '@/stores/userStore'
import { createHandstandLesson } from '@/utils/animatorHandstand'
import { createPushUpLesson } from '@/utils/animatorPushUp'
import {
  inspectAnimationRig,
  type RigInspection,
} from '@/utils/animatorRigInspection'
import {
  POSE_JOINTS,
  PRACTICE_RIG,
  type PoseJoint,
  type PracticeLesson,
  type PracticePose,
} from '@/utils/animatorPosePractice'
import { assembleCharacter } from '@/utils/characterAssembler'
import { loadCharacterPart } from '@/utils/characterPartLoader'
import {
  builtCharacterId,
  ownedSceneAsset,
  sceneAsset,
  type AnimatorScene,
  type SceneAssetId,
} from '@/utils/animatorScene'
import type { HoldRequest } from '@/utils/animatorSceneContacts'
import { exportScene } from '@/utils/animatorSceneExport'
import { createSceneStage } from '@/utils/animatorSceneStage'
import { useAnimatorSceneStore } from '@/stores/animatorSceneStore'
import { useCharacterBuilderStore } from '@/stores/characterBuilderStore'

const props = defineProps<{
  src: string
  previewOnly?: boolean
  hair?: string
  makeup?: string
  gear?: AdultLook['gear']
  insertable?: string
  label: string
  clip: string
  speed: number
  face: Record<string, number>
  practicePose?: PracticePose | null
  inspectOnly?: boolean
  lesson?: PracticeLesson | null
  sceneMode?: boolean
}>()
const emit = defineEmits<{
  loaded: [{ clips: string[]; shapes: string[] }]
  failed: [string]
  inspected: [RigInspection]
  lessonSupported: [boolean]
}>()

const CURLS = { scale: 1.6, lift: 0.5, forward: -0.3, color: 0x17131c }
const EYELID = 0x8a63a8
const GENERATED_SIZE = 1.5
const LESSON_VIEWS = {
  pushUp: {
    position: new THREE.Vector3(2.52, 1.07, 1.47),
    target: new THREE.Vector3(0, 0.26, -0.04),
  },
  handstand: {
    position: new THREE.Vector3(2.7, 1.3, -3.6),
    target: new THREE.Vector3(0, 1, 0),
  },
}
const SINGLE_VIEW = {
  position: new THREE.Vector3(0.9, 1.25, 3.9),
  target: new THREE.Vector3(0, 0.88, 0),
}
const sceneStore = useAnimatorSceneStore()
const characterStore = useCharacterBuilderStore()
const userStore = useUserStore()
const host = ref<HTMLDivElement | null>(null)
const ready = ref(false)
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100)
const timer = new THREE.Timer()
let renderer: THREE.WebGLRenderer | null = null
let controls: OrbitControls | null = null
let observer: ResizeObserver | null = null
let model: THREE.Object3D | null = null
let mixer: THREE.AnimationMixer | null = null
let action: THREE.AnimationAction | null = null
let clips: THREE.AnimationClip[] = []
let frame = 0
let version = 0
let practicing = false
let sceneStage: ReturnType<typeof createSceneStage> | null = null
let singleView = { ...SINGLE_VIEW }
let lessons: Record<
  PracticeLesson['name'],
  ReturnType<typeof createPushUpLesson>
> = { pushUp: null, handstand: null }
let lessonShown: PracticeLesson['name'] | null = null
const lessonFloor = new THREE.GridHelper(2.2, 14, 0xa293c6, 0x5d5274)
let savedView: { camera: THREE.Vector3; target?: THREE.Vector3 } | null = null
lessonFloor.visible = false
const restJoints = new Map<
  PoseJoint,
  { bone: THREE.Bone; rest: THREE.Quaternion }
>()
const offset = new THREE.Quaternion()
const euler = new THREE.Euler()
const animated = new WeakMap<THREE.Mesh, number[]>()

function dispose(object: THREE.Object3D) {
  object.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    for (const material of [mesh.material].flat()) {
      for (const value of Object.values(material))
        if (value instanceof THREE.Texture) value.dispose()
      material.dispose()
    }
  })
}

function clearModel() {
  mixer?.stopAllAction()
  mixer = null
  action = null
  clips = []
  exitLesson()
  lessons = { pushUp: null, handstand: null }
  emit('lessonSupported', false)
  restJoints.clear()
  practicing = false
  if (model) {
    scene.remove(model)
    dispose(model)
  }
  model = null
  ready.value = false
}

function frameModel(object: THREE.Object3D) {
  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object, true)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const scale = 1.7 / (size.y || 1)
  object.scale.multiplyScalar(scale)
  object.position.sub(
    new THREE.Vector3(center.x, box.min.y, center.z).multiplyScalar(scale),
  )
  singleView = { ...SINGLE_VIEW }
  if (!props.sceneMode) showSingleView()
}

function showSingleView() {
  camera.position.copy(singleView.position)
  controls?.target.copy(singleView.target)
  controls?.update()
}

async function loadOwnedAsset(id: SceneAssetId) {
  const built = builtCharacterId(id)
  if (built)
    return assembleCharacter(
      await characterStore.savedRecipe(built),
      loadCharacterPart,
    )
  const bytes = await sceneStore.ownedModel(id)
  const { scene: root } = await new GLTFLoader().parseAsync(bytes, '')
  if (ownedSceneAsset(id)?.source === 'mesh') {
    const size = new THREE.Box3()
      .setFromObject(root)
      .getSize(new THREE.Vector3())
    root.scale.multiplyScalar(
      GENERATED_SIZE / (Math.max(size.x, size.y, size.z) || 1),
    )
  }
  return root
}

async function loadSceneAsset(id: SceneAssetId) {
  const asset = sceneAsset(id)
  const root = asset.src
    ? (await new GLTFLoader().loadAsync(asset.src)).scene
    : await loadOwnedAsset(id)
  try {
    if (asset.kind === 'character' && missingBones(root).length)
      throw new Error('This character has no matching body skeleton.')
    if (asset.makeup) await addMakeup(root, asset.makeup)
    if (asset.hair) await addHair(root, asset.hair)
    const spare = asset.skip && root.getObjectByName(asset.skip)
    if (spare) {
      spare.removeFromParent()
      dispose(spare)
    }
    root.traverse((node) => {
      const material = (node as THREE.Mesh).material
      if (material instanceof THREE.MeshStandardMaterial)
        material.color.set(
          asset.tints?.[material.name] ?? material.color.getHex(),
        )
    })
    return root
  } catch (reason) {
    dispose(root)
    throw reason
  }
}

function showScene() {
  sceneStage?.show({
    scene: sceneStore.scene,
    frame: sceneStore.frame,
    joint: sceneStore.joint,
    limb: sceneStore.limb,
    tool: sceneStore.tool,
    playing: sceneStore.playing,
  })
}

function setSceneMode(on: boolean) {
  if (!controls || !sceneStage) return
  if (on)
    singleView = {
      position: camera.position.clone(),
      target: controls.target.clone(),
    }
  controls.enablePan = on
  controls.maxDistance = on ? 30 : 7
  if (model) model.visible = !on
  sceneStage.setActive(on)
  if (!on) showSingleView()
}

async function addHair(root: THREE.Object3D, src: string) {
  const head = root.getObjectByName('Head')
  const cap = root.getObjectByName('buzz')
  if (!head || !cap) return
  const hair = (await new GLTFLoader().loadAsync(src)).scene
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(cap, true)
  const size = box.getSize(new THREE.Vector3())
  hair.scale.setScalar(size.x * CURLS.scale)
  hair.position.set(
    (box.min.x + box.max.x) / 2,
    box.max.y + size.x * CURLS.lift,
    (box.min.z + box.max.z) / 2 + size.x * CURLS.forward,
  )
  hair.updateMatrixWorld(true)
  hair.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    for (const material of [mesh.material].flat())
      if ('color' in material) (material.color as THREE.Color).set(CURLS.color)
  })
  cap.visible = false
  head.attach(hair)
}

async function addMakeup(root: THREE.Object3D, src: string) {
  const overlay = await new THREE.ImageLoader().loadAsync(src)
  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    const material = mesh.material as THREE.MeshStandardMaterial
    if (mesh.name === 'shade') material.color.set(EYELID)
    if (mesh.name !== 'face' || !material.map) return
    const base = material.map.image as CanvasImageSource & {
      width: number
      height: number
    }
    const canvas = document.createElement('canvas')
    canvas.width = base.width
    canvas.height = base.height
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(base, 0, 0)
    context.drawImage(overlay, 0, 0, canvas.width, canvas.height)
    const painted = new THREE.CanvasTexture(canvas)
    painted.colorSpace = THREE.SRGBColorSpace
    painted.flipY = false
    material.map.dispose()
    material.map = painted
  })
}

async function addGear(root: THREE.Object3D, gear: AdultLook['gear'] = {}) {
  for (const slot of ADULT_GEAR_SLOTS) {
    const id = gear[slot as AdultGearSlot]
    if (!id) continue
    const piece = gearPiece(slot as AdultGearSlot, id)
    const src = gearSrc(slot as AdultGearSlot, id)
    const bone = piece ? root.getObjectByName(piece.bone) : null
    if (!piece || !src || !bone) continue
    const item = (await new GLTFLoader().loadAsync(src)).scene
    item.name = `gear-${slot}`
    root.add(item)
    root.updateMatrixWorld(true)
    bone.attach(item)
  }
}

function addInsertable(root: THREE.Object3D, id: string) {
  const bone = root.getObjectByName('Hips')
  const item = buildInsertable(id)
  if (!bone || !item) return
  bone.add(item)
}

async function dress(root: THREE.Object3D) {
  if (props.makeup) await addMakeup(root, props.makeup)
  if (props.hair) await addHair(root, props.hair)
  if (!props.previewOnly) {
    await addGear(root, props.gear)
    if (props.insertable) addInsertable(root, props.insertable)
  }
}

function play(name: string) {
  if (!mixer || practicing || props.inspectOnly) return
  const clip = clips.find((item) => item.name === name)
  if (!clip) return
  const next = mixer.clipAction(clip)
  if (next === action) return
  next.reset().play()
  if (action) next.crossFadeFrom(action, 0.3, false)
  action = next
}

function exitLesson() {
  if (lessonShown) lessons[lessonShown]?.reset()
  lessonShown = null
  if (!savedView) return
  lessonFloor.visible = false
  camera.position.copy(savedView.camera)
  if (savedView.target) controls?.target.copy(savedView.target)
  controls?.update()
  savedView = null
}

function applyPracticePose() {
  const pose =
    props.src === PRACTICE_RIG && !props.previewOnly && !props.insertable
      ? props.practicePose
      : null
  if (pose && restJoints.size) {
    if (!practicing) {
      mixer?.stopAllAction()
      action = null
      practicing = true
    }
    const lesson = props.lesson && lessons[props.lesson.name]
    if (props.lesson && lesson) {
      if (lessonShown !== props.lesson.name) {
        exitLesson()
        lessonShown = props.lesson.name
        savedView = {
          camera: camera.position.clone(),
          target: controls?.target.clone(),
        }
        const view = LESSON_VIEWS[props.lesson.name]
        camera.position.copy(view.position)
        controls?.target.copy(view.target)
        controls?.update()
        lessonFloor.visible = true
      }
      lesson.sample(props.lesson.phase)
      return
    }
    exitLesson()
    for (const [name, { bone, rest }] of restJoints) {
      const [x, y, z] = pose[name] ?? [0, 0, 0]
      offset.setFromEuler(
        euler.set(
          THREE.MathUtils.degToRad(x),
          THREE.MathUtils.degToRad(y),
          THREE.MathUtils.degToRad(z),
        ),
      )
      bone.quaternion.copy(rest).multiply(offset)
    }
  } else if (practicing) {
    exitLesson()
    for (const { bone, rest } of restJoints.values()) bone.quaternion.copy(rest)
    practicing = false
    play(props.clip)
  }
}

function eachFace(run: (mesh: THREE.Mesh, weights: number[]) => void) {
  model?.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (
      mesh.morphTargetDictionary &&
      mesh.morphTargetInfluences &&
      'blinkLeft' in mesh.morphTargetDictionary
    )
      run(mesh, mesh.morphTargetInfluences)
  })
}

function updatePose(delta: number) {
  eachFace((mesh, weights) => {
    const saved = animated.get(mesh)
    if (saved) saved.forEach((value, index) => (weights[index] = value))
  })
  if (!practicing) mixer?.update(delta)
  eachFace((mesh, weights) => {
    animated.set(mesh, [...weights])
    for (const [name, index] of Object.entries(mesh.morphTargetDictionary!))
      weights[index] = Math.max(weights[index] ?? 0, props.face[name] ?? 0)
  })
}

async function load() {
  const current = ++version
  clearModel()
  if (!props.src) return
  try {
    const manager = new THREE.LoadingManager()
    const nativeDebbie = props.src === DEBBIE_NATIVE_RIG.src
    if (props.previewOnly || nativeDebbie)
      manager.setURLModifier((url) => {
        if (url.startsWith('blob:') || url.startsWith('data:')) return url
        throw new Error('Restricted model must not load external files.')
      })
    const loader = new GLTFLoader(manager)
    const gltf = nativeDebbie
      ? await loader.parseAsync(
          await requestDebbieNativeRig(
            userStore.token || userStore.user?.token || '',
          ),
          '',
        )
      : await loader.loadAsync(props.src)
    if (current !== version) return dispose(gltf.scene)
    const missing = missingBones(gltf.scene)
    if (missing.length && !props.previewOnly && !nativeDebbie) {
      dispose(gltf.scene)
      emit('failed', 'This model has no matching body skeleton yet.')
      return
    }
    clips =
      missing.length || nativeDebbie
        ? gltf.animations
        : buildStudioClips(gltf.scene, gltf.animations)
    if (!nativeDebbie) await dress(gltf.scene)
    if (current !== version) return dispose(gltf.scene)
    model = gltf.scene
    frameModel(model)
    model.traverse((node) => (node.frustumCulled = false))
    model.visible = !props.sceneMode
    scene.add(model)
    mixer = new THREE.AnimationMixer(model)
    if (props.src === PRACTICE_RIG && !props.previewOnly) {
      lessons = {
        pushUp: createPushUpLesson(model),
        handstand: createHandstandLesson(model),
      }
      emit('lessonSupported', Boolean(lessons.pushUp && lessons.handstand))
      for (const name of Object.keys(POSE_JOINTS) as PoseJoint[]) {
        const bone = model.getObjectByName(name)
        if (bone instanceof THREE.Bone)
          restJoints.set(name, { bone, rest: bone.quaternion.clone() })
      }
    }
    applyPracticePose()
    play(props.clip)
    ready.value = true
    emit('inspected', inspectAnimationRig(model, gltf.animations))
    emit('loaded', {
      clips: clips.map((clip) => clip.name),
      shapes: faceShapes(model),
    })
  } catch {
    if (current === version) emit('failed', 'The model could not be loaded.')
  }
}

function resize() {
  const element = host.value
  if (!element || !renderer) return
  const width = Math.max(1, element.clientWidth)
  const height = Math.max(1, element.clientHeight)
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}

function animate(time?: number) {
  frame = requestAnimationFrame(animate)
  timer.update(time)
  if (props.sceneMode) sceneStage?.update()
  else updatePose(Math.min(timer.getDelta(), 0.1) * props.speed)
  controls?.update()
  renderer?.render(scene, camera)
}

async function exportGlb(): Promise<Blob> {
  if (!props.src || props.previewOnly)
    throw new Error('Choose a rigged character first.')
  const gltf = await new GLTFLoader().loadAsync(props.src)
  try {
    const animations = buildStudioClips(gltf.scene, gltf.animations)
    await dress(gltf.scene)
    const result = await new GLTFExporter().parseAsync(gltf.scene, {
      binary: true,
      animations,
      onlyVisible: true,
    })
    return new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' })
  } finally {
    dispose(gltf.scene)
  }
}

defineExpose({
  exportGlb,
  exportScene: async (cast: AnimatorScene) =>
    new Blob([await exportScene(cast, { load: loadSceneAsset, dispose })], {
      type: 'model/gltf-binary',
    }),
  frameScene: () => sceneStage?.frameAll(),
  groundSelected: () => sceneStage?.groundSelected(),
  placeHold: (request: HoldRequest) => sceneStage?.placeHold(request),
  retryScene: () => sceneStage?.retry(),
})

onMounted(() => {
  const element = host.value
  if (!element) return
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.domElement.className = 'size-full'
  element.appendChild(renderer.domElement)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a3a66, 2))
  const key = new THREE.DirectionalLight(0xffffff, 2)
  key.position.set(2, 4, 4)
  scene.add(key, lessonFloor)
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 1
  controls.maxDistance = 7
  sceneStage = createSceneStage({
    camera,
    element: renderer.domElement,
    orbit: controls,
    load: loadSceneAsset,
    dispose,
    onPick: sceneStore.select,
    onMove: sceneStore.transform,
    onTurn: sceneStore.turnJoint,
    onContact: sceneStore.setContact,
    onReach: sceneStore.reportReach,
    onStatus: sceneStore.reportStage,
  })
  scene.add(sceneStage.root)
  observer = new ResizeObserver(resize)
  observer.observe(element)
  resize()
  if (props.sceneMode) {
    setSceneMode(true)
    showScene()
  }
  animate()
  void load()
})

watch(() => props.src, load)
watch(() => props.clip, play)
watch(() => [props.practicePose, props.lesson], applyPracticePose)
watch(
  () => props.sceneMode,
  (on) => {
    setSceneMode(Boolean(on))
    if (on) showScene()
  },
)
watch(
  () => [
    sceneStore.scene,
    sceneStore.frame,
    sceneStore.joint,
    sceneStore.limb,
    sceneStore.tool,
    sceneStore.playing,
  ],
  showScene,
)
watch(
  () => props.inspectOnly,
  (inspectOnly) => {
    if (inspectOnly) {
      mixer?.stopAllAction()
      action = null
    } else {
      play(props.clip)
    }
  },
)
watch(
  () => [
    props.hair,
    props.makeup,
    props.insertable,
    JSON.stringify(props.gear ?? {}),
  ],
  () => {
    if (ready.value) void load()
  },
)

onBeforeUnmount(() => {
  version++
  cancelAnimationFrame(frame)
  observer?.disconnect()
  sceneStore.pause()
  sceneStage?.dispose()
  controls?.dispose()
  clearModel()
  lessonFloor.geometry.dispose()
  for (const material of [lessonFloor.material].flat()) material.dispose()
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
})
</script>
