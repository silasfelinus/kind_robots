import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export async function loadRig(src: string) {
  const file = await readFile(
    fileURLToPath(new URL(`../../public${src}`, import.meta.url)),
  )
  const jsonEnd = 20 + file.readUInt32LE(12)
  const document = JSON.parse(file.toString('utf8', 20, jsonEnd))
  delete document.images
  delete document.textures
  delete document.materials
  for (const mesh of document.meshes)
    for (const primitive of mesh.primitives) delete primitive.material
  const json = Buffer.from(JSON.stringify(document))
  const padded = Buffer.concat([
    json,
    Buffer.alloc((4 - (json.length % 4)) % 4, ' '),
  ])
  const header = Buffer.from(file.subarray(0, 20))
  header.writeUInt32LE(padded.length, 12)
  header.writeUInt32LE(20 + padded.length + file.length - jsonEnd, 8)
  const glb = Uint8Array.from(
    Buffer.concat([header, padded, file.subarray(jsonEnd)]),
  )
  return (await new GLTFLoader().parseAsync(glb.buffer, '')).scene
}
