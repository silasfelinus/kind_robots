import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export const MESH_THUMBNAIL_SIZE = 256
export const MESH_THUMBNAIL_AUTO_BYTES = 24 * 1024 * 1024

let renderer: THREE.WebGLRenderer | null = null

function sharedRenderer() {
  if (renderer) return renderer
  const canvas = document.createElement('canvas')
  canvas.width = MESH_THUMBNAIL_SIZE
  canvas.height = MESH_THUMBNAIL_SIZE
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  })
  renderer.setPixelRatio(1)
  renderer.setSize(MESH_THUMBNAIL_SIZE, MESH_THUMBNAIL_SIZE, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0x000000, 0)
  return renderer
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.geometry?.dispose()
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material]
    for (const material of materials) {
      if (!material) continue
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose()
      }
      material.dispose()
    }
  })
}

function keepOnly(root: THREE.Object3D, name: string) {
  const target = root.getObjectByName(name)
  if (!target) return false
  const kept = new Set<THREE.Object3D>()
  target.traverse((node) => kept.add(node))
  root.traverse((node) => {
    if ((node as THREE.Mesh).isMesh && !kept.has(node)) node.visible = false
  })
  return true
}

function visibleBounds(root: THREE.Object3D) {
  const box = new THREE.Box3()
  root.updateWorldMatrix(true, true)
  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh || !mesh.visible) return
    let shown = true
    mesh.traverseAncestors((parent) => {
      if (!parent.visible) shown = false
    })
    if (shown) box.expandByObject(mesh)
  })
  return box
}

export async function renderMeshThumbnail(
  bytes: ArrayBuffer,
  node?: string,
): Promise<Blob> {
  const gltf = await new GLTFLoader().parseAsync(bytes.slice(0), '')
  const model = gltf.scene
  try {
    if (node && !keepOnly(model, node)) throw new Error('Mesh node missing')
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a55, 1.6))
    const key = new THREE.DirectionalLight(0xffffff, 2.2)
    key.position.set(3, 4, 2)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0x9ad8ff, 1)
    rim.position.set(-3, 2, -3)
    scene.add(rim)
    scene.add(model)
    const box = visibleBounds(model)
    if (box.isEmpty()) throw new Error('Nothing to draw')
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 1000)
    const distance =
      (Math.max(sphere.radius, 1e-3) / Math.sin((35 * Math.PI) / 360)) * 1.02
    const direction = new THREE.Vector3(2.4, 1.3, 3.4).normalize()
    camera.position.copy(sphere.center).addScaledVector(direction, distance)
    camera.near = Math.max(distance - sphere.radius * 2, distance / 1000)
    camera.far = distance + sphere.radius * 2
    camera.lookAt(sphere.center)
    camera.updateProjectionMatrix()
    const draw = sharedRenderer()
    draw.clear()
    draw.render(scene, camera)
    return await new Promise<Blob>((resolve, reject) =>
      draw.domElement.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('No picture'))),
        'image/webp',
        0.86,
      ),
    )
  } finally {
    disposeObject(model)
  }
}

export async function sha256Hex(bytes: ArrayBuffer) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    (byte) => byte.toString(16).padStart(2, '0'),
  ).join('')
}

export async function gitBlobSha(bytes: ArrayBuffer) {
  const header = new TextEncoder().encode('blob ' + bytes.byteLength + '\0')
  const joined = new Uint8Array(header.byteLength + bytes.byteLength)
  joined.set(header, 0)
  joined.set(new Uint8Array(bytes), header.byteLength)
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-1', joined)),
    (byte) => byte.toString(16).padStart(2, '0'),
  ).join('')
}
