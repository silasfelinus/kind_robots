import type { Object3D } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const files = new Map<string, Promise<Object3D>>()

/** Each part file is fetched once and shared by every character that wears it. */
export function loadCharacterPart(src: string): Promise<Object3D> {
  let file = files.get(src)
  if (!file) {
    file = new GLTFLoader().loadAsync(src).then(({ scene }) => scene)
    files.set(src, file)
    file.catch(() => files.delete(src))
  }
  return file
}
