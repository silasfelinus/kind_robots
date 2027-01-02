import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'

type SlimPart = {
  triangles: Uint32Array
  vertices: number
  numbers: Map<string, Float64Array>
  pinned: Uint8Array
  share: number
  reach: number
}

const MAX_ATTRIBUTES = 32
const WEIGHT_OF = { normal: 1, texture: 1, colour: 1, joint: 0.5 }

export async function slimPart({
  triangles,
  vertices,
  numbers,
  pinned,
  share,
  reach,
}: SlimPart): Promise<{ triangles: number[]; drift: number }> {
  await MeshoptSimplifier.ready
  const columns: { weight: number; read: (vertex: number) => number }[] = []
  const add = (key: string, take: number, weight: number) => {
    const values = numbers.get(key)
    if (!values) return
    const width = values.length / vertices
    for (let axis = 0; axis < Math.min(width, take); axis++)
      columns.push({ weight, read: (vertex) => values[vertex * width + axis]! })
  }
  add('NORMAL', 3, WEIGHT_OF.normal)
  add('TEXCOORD_0', 2, WEIGHT_OF.texture)
  add('COLOR_0', 3, WEIGHT_OF.colour)
  for (const pull of jointPulls(numbers, vertices).slice(
    0,
    MAX_ATTRIBUTES - columns.length,
  ))
    columns.push({
      weight: WEIGHT_OF.joint,
      read: (vertex) => pull.get(vertex) ?? 0,
    })

  const attributes = new Float32Array(vertices * columns.length)
  for (let vertex = 0; vertex < vertices; vertex++)
    columns.forEach(({ read }, column) => {
      attributes[vertex * columns.length + column] = read(vertex)
    })
  const locked = pinned.slice()
  for (const [key, values] of numbers)
    if (/^\d+:POSITION$/.test(key))
      values.forEach((move, slot) => {
        if (move) locked[Math.floor(slot / 3)] = 1
      })
  const target = Math.max(1, Math.round((triangles.length / 3) * share)) * 3
  const [slimmed, drift] = MeshoptSimplifier.simplifyWithAttributes(
    triangles,
    Float32Array.from(numbers.get('POSITION')!),
    3,
    attributes,
    columns.length,
    columns.map(({ weight }) => weight),
    locked,
    target,
    reach,
    ['ErrorAbsolute', 'Regularize', 'LockBorder'],
  )
  return slimmed.length
    ? { triangles: [...slimmed], drift }
    : { triangles: [...triangles], drift: 0 }
}

function jointPulls(numbers: Map<string, Float64Array>, vertices: number) {
  const pulls = new Map<number, Map<number, number>>()
  for (const [key, weights] of numbers) {
    if (!key.startsWith('WEIGHTS_')) continue
    const joints = numbers.get(key.replace('WEIGHTS', 'JOINTS'))
    const width = weights.length / vertices
    weights.forEach((weight, slot) => {
      const joint = joints?.[slot]
      if (!weight || joint === undefined) return
      const pull = pulls.get(joint) ?? new Map<number, number>()
      const vertex = Math.floor(slot / width)
      pull.set(vertex, (pull.get(vertex) ?? 0) + weight)
      pulls.set(joint, pull)
    })
  }
  return [...pulls.values()].sort((a, b) => b.size - a.size)
}
