import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useAnimatorStudioStore } from '@/stores/animatorStudioStore'
import { useUserStore } from '@/stores/userStore'
import {
  ADULT_BASES,
  ADULT_GEAR,
  ADULT_GEAR_SLOTS,
  ADULT_HAIR,
  SISTER_STUDIO_SET,
  SMOOTH_ARMS,
  gearSrc,
  hairSrc,
} from '@/utils/adultStudio'
import {
  MeshRefusal,
  fillMeshHoles,
  inspectMesh,
  repairMesh,
  slimMesh,
  type MeshChanges,
  type MeshFill,
  type MeshProof,
  type MeshReport,
} from '@/utils/meshWorkshop'

type WorkshopModel = {
  label: string
  bytes: Uint8Array<ArrayBuffer>
  report: MeshReport
  digest: string
}
type WorkshopSource = WorkshopModel & {
  isPrivate: boolean
  generatedJobId: number | null
}
type WorkshopCopy = WorkshopModel & {
  kind: 'repaired' | 'optimized'
  changes: MeshChanges | null
  proof: MeshProof | null
  fill: MeshFill | null
  drift: number | null
}

export const WORKSHOP_LIBRARY = [
  {
    label: 'Figures',
    items: [
      { label: 'Serendipity', src: `${SISTER_STUDIO_SET}/serendipity.glb` },
      { label: 'Sabrina', src: `${SISTER_STUDIO_SET}/sabrina.glb` },
      { label: 'Serendipity, smooth arms', src: SMOOTH_ARMS.serendipity },
      { label: 'Sabrina, smooth arms', src: SMOOTH_ARMS.sabrina },
      ...Object.values(ADULT_BASES).map(({ label, src }) => ({ label, src })),
    ],
  },
  {
    label: 'Hair',
    items: ADULT_HAIR.filter((hair) => hair !== 'none').map((hair) => ({
      label: `Hair: ${hair}`,
      src: hairSrc(hair),
    })),
  },
  {
    label: 'Clothes and accessories',
    items: ADULT_GEAR_SLOTS.flatMap((slot) =>
      ADULT_GEAR[slot].map(({ id, label }) => ({
        label,
        src: gearSrc(slot, id),
      })),
    ),
  },
]

async function digestOf(bytes: Uint8Array<ArrayBuffer>) {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export const useMeshWorkshopStore = defineStore('meshWorkshop', () => {
  const studio = useAnimatorStudioStore()
  const userStore = useUserStore()
  const source = shallowRef<WorkshopSource | null>(null)
  const copy = shallowRef<WorkshopCopy | null>(null)
  const working = ref(false)
  const error = ref('')
  const notice = ref('')
  let version = 0

  const canDownload = computed(
    () => copy.value?.kind === 'repaired' && source.value?.isPrivate === false,
  )

  watch(
    [
      () => userStore.user?.id,
      () => userStore.showMature,
      () => userStore.isAdmin,
    ],
    clear,
    { flush: 'sync' },
  )

  function clear() {
    version++
    source.value = null
    copy.value = null
    working.value = false
    error.value = ''
    notice.value = ''
  }

  function close() {
    clear()
    studio.clearOwnedPreview()
  }

  async function run(task: (isCurrent: () => boolean) => Promise<void>) {
    const current = ++version
    working.value = true
    error.value = ''
    notice.value = ''
    try {
      await task(() => current === version)
    } catch (reason) {
      if (current === version)
        error.value =
          reason instanceof MeshRefusal
            ? reason.message
            : 'This model could not be opened.'
    } finally {
      if (current === version) working.value = false
    }
  }

  async function read(url: string): Promise<Uint8Array<ArrayBuffer>> {
    const response = await fetch(url)
    if (!response.ok) throw new Error('unavailable')
    return new Uint8Array(await response.arrayBuffer())
  }

  async function measure(label: string, bytes: Uint8Array<ArrayBuffer>) {
    await new Promise((resolve) => setTimeout(resolve))
    return {
      label,
      bytes,
      report: inspectMesh(bytes),
      digest: await digestOf(bytes),
    }
  }

  async function readOwned(id: number, optimized: boolean) {
    const previous = studio.character.src
    await studio.previewOwnedModel(id, optimized)
    if (!studio.previewOnly || studio.character.src === previous)
      throw new MeshRefusal(
        studio.error || 'This private model could not be opened.',
      )
    return read(studio.character.src)
  }

  function openLibraryModel(src: string) {
    const item = WORKSHOP_LIBRARY.flatMap(({ items }) => items).find(
      (entry) => entry.src === src,
    )
    if (!item) return
    source.value = null
    copy.value = null
    studio.clearOwnedPreview()
    return run(async (isCurrent) => {
      const model = await measure(item.label, await read(src))
      if (isCurrent())
        source.value = { ...model, isPrivate: false, generatedJobId: null }
    })
  }

  function openOwnedModel(id: number) {
    const generated = studio.shelfKind === 'generated'
    source.value = null
    copy.value = null
    return run(async (isCurrent) => {
      const bytes = await readOwned(id, false)
      const model = await measure(studio.character.label, bytes)
      if (isCurrent())
        source.value = {
          ...model,
          isPrivate: true,
          generatedJobId: generated ? id : null,
        }
    })
  }

  function compareOptimized() {
    const original = source.value
    const id = original?.generatedJobId
    if (!original || !id || working.value) return
    copy.value = null
    return run(async (isCurrent) => {
      const model = await measure(original.label, await readOwned(id, true))
      if (!isCurrent()) return
      if (model.digest === original.digest) {
        notice.value = 'The optimized copy is the same file as the original.'
        return
      }
      copy.value = {
        ...model,
        kind: 'optimized',
        changes: null,
        proof: null,
        fill: null,
        drift: null,
      }
    })
  }

  function repair({ fillHoles = false, share = 1 } = {}) {
    const original = source.value
    if (!original || working.value) return
    copy.value = null
    return run(async (isCurrent) => {
      await new Promise((resolve) => setTimeout(resolve))
      const { bytes: repaired, changes, proof } = repairMesh(original.bytes)
      let bytes = repaired
      const fill = fillHoles ? fillMeshHoles(bytes ?? original.bytes) : null
      bytes = fill?.bytes ?? bytes
      const slim =
        share < 1 ? await slimMesh(bytes ?? original.bytes, share) : null
      bytes = slim?.bytes ?? bytes
      if ((await digestOf(original.bytes)) !== original.digest)
        throw new MeshRefusal('The original changed, so the copy was dropped.')
      if (!bytes) {
        if (isCurrent()) notice.value = nothingToDo(changes, fill)
        return
      }
      const model = await measure(original.label, bytes)
      if (isCurrent())
        copy.value = {
          ...model,
          kind: 'repaired',
          changes,
          proof,
          fill,
          drift: slim?.drift ?? null,
        }
    })
  }

  function nothingToDo(changes: MeshChanges, fill: MeshFill | null) {
    if (fill?.openingsLeft)
      return 'No hole here is safe to fill. The openings look like hems, sleeves or edges.'
    return changes.flatTrianglesKept || changes.brokenNormalsKept
      ? 'Nothing here can be repaired without risking the model.'
      : 'This model is already clean. Nothing needs repairing.'
  }

  function discard() {
    copy.value = null
    notice.value = ''
  }

  function repairedFile() {
    if (!canDownload.value || !copy.value) return null
    return {
      name: `${copy.value.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-repaired.glb`,
      blob: new Blob([copy.value.bytes], { type: 'model/gltf-binary' }),
    }
  }

  return {
    source,
    copy,
    working,
    error,
    notice,
    canDownload,
    openLibraryModel,
    openOwnedModel,
    compareOptimized,
    repair,
    discard,
    repairedFile,
    close,
  }
})
