<template>
  <div
    ref="host"
    class="absolute inset-0 touch-none"
    data-testid="mesh-compare-stage"
    :data-ready="ready ? 'true' : 'false'"
    role="img"
    :aria-label="label"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const props = defineProps<{
  before: Uint8Array<ArrayBuffer>
  after: Uint8Array<ArrayBuffer> | null
  wireframe: boolean
  bend: number
  label: string
}>()
const emit = defineEmits<{ failed: [] }>()

type Joint = { bone: THREE.Object3D; rest: THREE.Quaternion; sway: THREE.Euler }
type Side = { scene: THREE.Scene; root: THREE.Object3D; joints: Joint[] }

const host = ref<HTMLDivElement | null>(null)
const ready = ref(false)
const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100)
const turn = new THREE.Quaternion()
const euler = new THREE.Euler()
let renderer: THREE.WebGLRenderer | null = null
let controls: OrbitControls | null = null
let observer: ResizeObserver | null = null
let sides: Side[] = []
let frame = 0
let version = 0

function dispose(root: THREE.Object3D) {
  root.traverse((node) => {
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

function clear() {
  for (const side of sides) dispose(side.root)
  sides = []
  ready.value = false
}

function swayOf(index: number) {
  const reach = 0.45
  return new THREE.Euler(
    Math.sin(index * 1.7 + 1) * reach,
    Math.sin(index * 2.3 + 2) * reach,
    Math.sin(index * 3.1 + 3) * reach,
  )
}

function jointsOf(root: THREE.Object3D): Joint[] {
  const bones = new Set<THREE.Object3D>()
  root.traverse((node) => {
    if (node instanceof THREE.SkinnedMesh)
      for (const bone of node.skeleton.bones) bones.add(bone)
  })
  return [...bones].map((bone, index) => ({
    bone,
    rest: bone.quaternion.clone(),
    sway: swayOf(index),
  }))
}

function applyBend() {
  for (const { joints } of sides)
    for (const { bone, rest, sway } of joints) {
      euler.set(
        sway.x * props.bend,
        sway.y * props.bend,
        sway.z * props.bend,
        'XYZ',
      )
      bone.quaternion.copy(rest).multiply(turn.setFromEuler(euler))
    }
}

function applyWireframe() {
  for (const { root } of sides)
    root.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (!mesh.isMesh) return
      for (const material of [mesh.material].flat())
        if ('wireframe' in material) material.wireframe = props.wireframe
    })
}

function sceneFor(root: THREE.Object3D) {
  const scene = new THREE.Scene()
  const key = new THREE.DirectionalLight(0xffffff, 2)
  key.position.set(2, 4, 4)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a3a66, 2), key, root)
  root.traverse((node) => (node.frustumCulled = false))
  return scene
}

function frameTogether(roots: THREE.Object3D[]) {
  const first = roots[0]
  if (!first) return
  first.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(first, true)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const scale = 1.7 / (Math.max(size.x, size.y, size.z) || 1)
  for (const root of roots) {
    root.scale.multiplyScalar(scale)
    root.position.sub(center.clone().multiplyScalar(scale))
  }
}

async function load() {
  const current = ++version
  clear()
  if (!renderer) return emit('failed')
  const files = [props.before, props.after].filter((file) => file !== null)
  const roots: THREE.Object3D[] = []
  try {
    for (const file of files) {
      const gltf = await new GLTFLoader().parseAsync(file.slice().buffer, '')
      roots.push(gltf.scene)
      if (current !== version) return roots.forEach(dispose)
    }
    frameTogether(roots)
    sides = roots.map((root) => ({
      scene: sceneFor(root),
      root,
      joints: jointsOf(root),
    }))
    applyBend()
    applyWireframe()
    resize()
    ready.value = true
  } catch {
    roots.forEach(dispose)
    if (current === version) emit('failed')
  }
}

function resize() {
  const element = host.value
  if (!element || !renderer) return
  const width = Math.max(1, element.clientWidth)
  const height = Math.max(1, element.clientHeight)
  renderer.setSize(width, height, false)
  camera.aspect = width / Math.max(1, sides.length) / height
  const fit = Math.min(1, camera.aspect)
  camera.zoom = fit
  camera.updateProjectionMatrix()
}

function animate() {
  frame = requestAnimationFrame(animate)
  controls?.update()
  const element = host.value
  if (!renderer || !element || !sides.length) {
    renderer?.clear()
    return
  }
  const width = element.clientWidth / sides.length
  renderer.setScissorTest(true)
  sides.forEach(({ scene }, index) => {
    renderer!.setViewport(index * width, 0, width, element.clientHeight)
    renderer!.setScissor(index * width, 0, width, element.clientHeight)
    renderer!.render(scene, camera)
  })
}

onMounted(() => {
  const element = host.value
  if (!element) return
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    emit('failed')
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.domElement.className = 'size-full'
  element.appendChild(renderer.domElement)
  camera.position.set(0.9, 0.4, 3.9)
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 0.6
  controls.maxDistance = 7
  observer = new ResizeObserver(resize)
  observer.observe(element)
  resize()
  animate()
  void load()
})

watch(() => [props.before, props.after], load)
watch(() => props.bend, applyBend)
watch(() => props.wireframe, applyWireframe)

onBeforeUnmount(() => {
  version++
  cancelAnimationFrame(frame)
  observer?.disconnect()
  controls?.dispose()
  clear()
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
})
</script>
