import * as THREE from 'three'

const MATERIAL = new THREE.MeshStandardMaterial({
  color: 0xc45c7a,
  roughness: 0.38,
  metalness: 0.08,
})

function mesh(geometry: THREE.BufferGeometry) {
  const item = new THREE.Mesh(geometry, MATERIAL.clone())
  item.castShadow = false
  item.frustumCulled = false
  return item
}

export function buildInsertable(id: string): THREE.Object3D | null {
  const root = new THREE.Group()
  root.name = `insertable-${id}`
  if (id === 'wand') {
    const shaft = mesh(new THREE.CapsuleGeometry(0.018, 0.14, 6, 12))
    shaft.rotation.x = Math.PI / 2
    shaft.position.set(0.16, -0.02, 0.08)
    const handle = mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.05, 12))
    handle.rotation.x = Math.PI / 2
    handle.position.set(0.16, -0.02, -0.02)
    root.add(shaft, handle)
    return root
  }
  if (id === 'curve') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.16, -0.04, -0.02),
      new THREE.Vector3(0.16, -0.01, 0.04),
      new THREE.Vector3(0.16, 0.03, 0.09),
      new THREE.Vector3(0.16, 0.02, 0.14),
    ])
    root.add(mesh(new THREE.TubeGeometry(curve, 20, 0.016, 10, false)))
    return root
  }
  if (id === 'plug') {
    const body = mesh(new THREE.SphereGeometry(0.028, 14, 10))
    body.scale.set(1, 1.15, 1.35)
    body.position.set(0.16, -0.02, 0.06)
    const neck = mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.03, 10))
    neck.rotation.x = Math.PI / 2
    neck.position.set(0.16, -0.02, 0.02)
    const base = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 12))
    base.rotation.x = Math.PI / 2
    base.position.set(0.16, -0.02, 0)
    root.add(body, neck, base)
    return root
  }
  return null
}
