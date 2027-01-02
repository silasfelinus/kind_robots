<template>
  <div
    ref="host"
    class="absolute inset-0 touch-none"
    data-testid="character-stage"
    :data-ready="ready ? 'true' : 'false'"
    role="img"
    :aria-label="label"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { buildStudioClips } from '@/utils/animatorClips'
import { assembleCharacter } from '@/utils/characterAssembler'
import { loadCharacterPart } from '@/utils/characterPartLoader'
import type { CharacterRecipe } from '@/utils/characterRecipe'

const props = defineProps<{
  recipe: CharacterRecipe
  clip: string
  face: Record<string, number>
  closeUp: boolean
  label: string
}>()
const emit = defineEmits<{ failed: [boolean] }>()

const host = ref<HTMLDivElement | null>(null)
const ready = ref(false)
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 50)
const timer = new THREE.Timer()
const spot = new THREE.Vector3()
let renderer: THREE.WebGLRenderer | null = null
let controls: OrbitControls | null = null
let observer: ResizeObserver | null = null
let character: THREE.Group | null = null
let mixer: THREE.AnimationMixer | null = null
let clips: THREE.AnimationClip[] = []
let action: THREE.AnimationAction | null = null
let frame = 0
let building = false
let closed = false

function dispose(root: THREE.Object3D) {
  root.traverse((node) => {
    const mesh = node as THREE.SkinnedMesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    mesh.skeleton?.dispose()
    for (const material of [mesh.material].flat()) material.dispose()
  })
}

function play() {
  if (!mixer || !character) return
  const clip = clips.find(({ name }) => name === props.clip)
  const next = clip ? mixer.clipAction(clip) : null
  if (next === action) return
  next?.reset().play()
  if (next && action) next.crossFadeFrom(action, 0.3, false)
  else action?.stop()
  action = next
}

function eachFace(
  weights: Record<string, number>,
  blend: (now: number, weight: number) => number,
) {
  character?.traverse((node) => {
    const { morphTargetDictionary: shapes, morphTargetInfluences: now } =
      node as THREE.Mesh
    if (!shapes || !now) return
    for (const [name, weight] of Object.entries(weights)) {
      const at = shapes[name]
      if (at !== undefined) now[at] = blend(now[at] ?? 0, weight)
    }
  })
}

/** Rebuilds for the newest recipe, skipping any it was overtaken by. */
async function build() {
  if (building) return
  building = true
  let built: CharacterRecipe | null = null
  while (!closed && built !== props.recipe) {
    built = props.recipe
    try {
      const next = await assembleCharacter(built, loadCharacterPart)
      if (closed) dispose(next)
      else show(next)
      emit('failed', false)
    } catch {
      emit('failed', true)
    }
    await new Promise(requestAnimationFrame)
  }
  building = false
}

function show(next: THREE.Group) {
  const at = action?.time ?? 0
  const first = !character
  mixer?.stopAllAction()
  if (character) {
    scene.remove(character)
    dispose(character)
  }
  character = next
  next.traverse((node) => (node.frustumCulled = false))
  scene.add(next)
  mixer = new THREE.AnimationMixer(next)
  clips = buildStudioClips(next, [])
  action = null
  play()
  if (action) (action as THREE.AnimationAction).time = at
  if (first) frameView()
  ready.value = true
}

function frameView() {
  if (!character || !controls) return
  character.updateMatrixWorld(true)
  const head = character.getObjectByName('Head')
  const height = head ? head.getWorldPosition(spot).y : 1.5
  const room = host.value?.clientHeight ?? 600
  const back = Math.max(1, 0.75 / camera.aspect, 1 + (440 - room) / 800)
  if (props.closeUp) {
    controls.target.set(0, height + 0.1, 0)
    camera.position.set(0.24, height + 0.14, 1.25 * back)
  } else {
    controls.target.set(0, height * 0.55, 0)
    camera.position.set(0.9, height * 0.72, 4.1 * back)
  }
  controls.update()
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
  mixer?.update(Math.min(timer.getDelta(), 0.1))
  eachFace(props.face, Math.max)
  controls?.update()
  renderer?.render(scene, camera)
}

defineExpose({
  async exportGlb(): Promise<Blob> {
    const root = await assembleCharacter(props.recipe, loadCharacterPart)
    try {
      const file = await new GLTFExporter().parseAsync(root, {
        binary: true,
        animations: buildStudioClips(root, []),
      })
      return new Blob([file as ArrayBuffer], { type: 'model/gltf-binary' })
    } finally {
      dispose(root)
    }
  },
})

onMounted(() => {
  const element = host.value
  if (!element) return
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    emit('failed', true)
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.domElement.className = 'size-full'
  element.appendChild(renderer.domElement)
  const key = new THREE.DirectionalLight(0xffffff, 2)
  key.position.set(2, 4, 4)
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x7d56a0, roughness: 1 }),
  )
  floor.position.y = -0.006
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a3a66, 2), key, floor)
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 0.5
  controls.maxDistance = 9
  observer = new ResizeObserver(resize)
  observer.observe(element)
  resize()
  animate()
  void build()
})

watch(() => props.recipe, build)
watch(() => props.clip, play)
watch(() => props.closeUp, frameView)
watch(
  () => props.face,
  (_, last) => eachFace(last, () => 0),
)

onBeforeUnmount(() => {
  closed = true
  cancelAnimationFrame(frame)
  observer?.disconnect()
  controls?.dispose()
  mixer?.stopAllAction()
  dispose(scene)
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
})
</script>
