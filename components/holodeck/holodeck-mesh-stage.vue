<template>
  <div
    ref="host"
    class="absolute inset-0 touch-none"
    data-testid="holodeck-mesh-stage"
    :data-rendered="rendered ? 'true' : 'false'"
    role="img"
    :aria-label="label"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const props = defineProps<{ src: string; label: string }>()
const emit = defineEmits<{ rendered: [boolean] }>()

const host = ref<HTMLDivElement | null>(null)
const rendered = ref(false)

let renderer: THREE.WebGLRenderer | null = null
let controls: OrbitControls | null = null
let model: THREE.Object3D | null = null
let resizeObserver: ResizeObserver | null = null
let frame = 0
let loadVersion = 0
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100)

function setRendered(value: boolean) {
  rendered.value = value
  emit('rendered', value)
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

function disposeModel() {
  if (!model) return
  scene.remove(model)
  model.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.geometry?.dispose()
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material]
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose()
      }
      material.dispose()
    }
  })
  model = null
}

function frameModel(object: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(object)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const largest = Math.max(size.x, size.y, size.z) || 1
  object.position.sub(center)
  object.scale.setScalar(1.6 / largest)
  object.position.multiplyScalar(1.6 / largest)
  camera.position.set(2.4, 1.3, 3.4)
  controls?.target.set(0, -0.35, 0)
  controls?.update()
}

function load(src: string) {
  const version = ++loadVersion
  disposeModel()
  setRendered(false)
  if (!src) return
  new GLTFLoader().load(
    src,
    (gltf) => {
      if (version !== loadVersion) return
      model = gltf.scene
      frameModel(model)
      scene.add(model)
      setRendered(true)
    },
    undefined,
    () => {
      if (version === loadVersion) setRendered(false)
    },
  )
}

function animate() {
  frame = requestAnimationFrame(animate)
  controls?.update()
  if (renderer) renderer.render(scene, camera)
}

onMounted(() => {
  const element = host.value
  if (!element) return
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.className = 'size-full'
  element.appendChild(renderer.domElement)

  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a55, 1.6))
  const key = new THREE.DirectionalLight(0xffffff, 2.2)
  key.position.set(3, 4, 2)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x9ad8ff, 1)
  rim.position.set(-3, 2, -3)
  scene.add(rim)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enablePan = false
  controls.autoRotate = true
  controls.autoRotateSpeed = 1.2
  controls.minDistance = 1.2
  controls.maxDistance = 6

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(element)
  resize()
  load(props.src)
  animate()
})

watch(
  () => props.src,
  (src) => load(src),
)

onBeforeUnmount(() => {
  loadVersion++
  cancelAnimationFrame(frame)
  resizeObserver?.disconnect()
  controls?.dispose()
  disposeModel()
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
})
</script>
