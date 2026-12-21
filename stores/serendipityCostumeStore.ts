import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type {
  CostumeCandidate,
  CostumeCatalog,
  CostumeSlot,
  EidoverseCostumeSource,
} from '@/utils/holodeck/costumeCatalog'
import {
  createAgentBatch,
  validateAgentReceipt,
  type AgentReceipt,
} from '@/utils/serendipitySubmission'
import {
  gitBlobSha,
  MESH_THUMBNAIL_AUTO_BYTES,
  renderMeshThumbnail,
  sha256Hex,
} from '@/utils/holodeck/meshThumbnail'

export type CostumeThumbnail = {
  state: 'queued' | 'loading' | 'ready' | 'large' | 'failed'
  url?: string
  bytes?: number
}
export type CostumeThumbnailTarget =
  | { kind: 'ours'; row: CostumeCandidate }
  | {
      kind: 'eidoverse' | 'starter'
      entry: EidoverseCostumeSource
    }

const THUMBNAIL_CACHE = 'kr-mesh-thumbnails-v1'
const RAW_REPOSITORY =
  /^https:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)$/
const RAW_SOURCE =
  /^https:\/\/raw\.githubusercontent\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/[^?#]+$/

export function costumeThumbnailKey(target: CostumeThumbnailTarget) {
  if (target.kind === 'ours') return 'kr:' + target.row.runtimeSha256
  return (
    'src:' +
    target.entry.sha +
    (target.entry.node ? '#' + target.entry.node : '')
  )
}

async function cachedThumbnail(key: string) {
  try {
    const cache = await caches.open(THUMBNAIL_CACHE)
    const hit = await cache.match(
      '/__mesh-thumbnail/' + encodeURIComponent(key),
    )
    return hit ? await hit.blob() : null
  } catch {
    return null
  }
}

async function keepThumbnail(key: string, blob: Blob) {
  try {
    const cache = await caches.open(THUMBNAIL_CACHE)
    await cache.put(
      '/__mesh-thumbnail/' + encodeURIComponent(key),
      new Response(blob, { headers: { 'Content-Type': blob.type } }),
    )
  } catch {
    return
  }
}

export const useSerendipityCostumeStore = defineStore(
  'serendipityCostumes',
  () => {
    const user = useUserStore()
    const candidates = ref<CostumeCandidate[]>([])
    const source = ref<CostumeCatalog['eidoverse'] | null>(null)
    const starter = ref<CostumeCatalog['starter'] | null>(null)
    const cursor = ref<number | null>(null)
    const busy = ref(false)
    const error = ref('')
    const message = ref('')
    const previewUrl = ref('')
    const previewTitle = ref('')
    let previewVersion = 0
    let generation = 0
    const thumbnails = reactive<Record<string, CostumeThumbnail>>({})
    const thumbnailQueue: CostumeThumbnailTarget[] = []
    let thumbnailRunning = false
    let lastSource: { url: string; bytes: ArrayBuffer } | null = null
    const allowed = () => user.isLoggedIn && user.isAdmin && !!user.user?.id

    function closePreview() {
      previewVersion++
      if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
      previewUrl.value = ''
      previewTitle.value = ''
    }

    async function runtimeBytes(row: CostumeCandidate) {
      const response = await fetch('/api/art/meshes/' + row.id + '/runtime', {
        signal: AbortSignal.timeout(60000),
      })
      if (
        !response.ok ||
        !/^model\/gltf-binary(;|$)/i.test(
          response.headers.get('content-type') || '',
        )
      )
        throw new Error('Unavailable')
      const bytes = await response.arrayBuffer()
      if (bytes.byteLength !== row.bytes) throw new Error('Size mismatch')
      if ((await sha256Hex(bytes)) !== row.runtimeSha256)
        throw new Error('Digest mismatch')
      return bytes
    }

    function sourceUrls(
      entry: EidoverseCostumeSource,
      catalog: CostumeCatalog['eidoverse'],
    ) {
      if (entry.sourceUrl)
        return RAW_SOURCE.test(entry.sourceUrl) ? [entry.sourceUrl] : []
      const repository = RAW_REPOSITORY.exec(catalog.repository)?.[1]
      if (!repository || !/^[a-f0-9]{40}$/.test(catalog.treeSha)) return []
      const path = entry.path
        .split('/')
        .map((part) => encodeURIComponent(part))
        .join('/')
      return [catalog.treeSha, 'main'].map(
        (ref) =>
          'https://raw.githubusercontent.com/' +
          repository +
          '/' +
          ref +
          '/' +
          path,
      )
    }

    async function sourceBytes(
      entry: EidoverseCostumeSource,
      catalog: CostumeCatalog['eidoverse'],
    ) {
      for (const url of sourceUrls(entry, catalog)) {
        if (lastSource?.url === url) return lastSource.bytes
        try {
          const response = await fetch(url, {
            credentials: 'omit',
            redirect: 'error',
            signal: AbortSignal.timeout(180000),
          })
          if (!response.ok) continue
          const bytes = await response.arrayBuffer()
          const verified = entry.fileSha256
            ? (await sha256Hex(bytes)) === entry.fileSha256
            : bytes.byteLength === entry.bytes &&
              (await gitBlobSha(bytes)) === entry.sha
          if (!verified) continue
          lastSource = { url, bytes }
          return bytes
        } catch {
          continue
        }
      }
      throw new Error('Source unavailable')
    }

    function thumbnailBytes(target: CostumeThumbnailTarget) {
      if (target.kind === 'ours') return target.row.bytes
      return target.entry.bytes
    }

    function requestThumbnail(target: CostumeThumbnailTarget, force = false) {
      if (!allowed() || typeof document === 'undefined') return
      if (target.kind === 'ours' && !target.row.previewable) return
      if (target.kind !== 'ours' && !['glb', 'vrm'].includes(target.entry.kind))
        return
      const key = costumeThumbnailKey(target)
      const known = thumbnails[key]
      if (known && known.state !== 'large' && known.state !== 'failed') return
      if ((known?.state === 'failed' || known?.state === 'large') && !force)
        return
      if (!force && thumbnailBytes(target) > MESH_THUMBNAIL_AUTO_BYTES) {
        thumbnails[key] = { state: 'large', bytes: thumbnailBytes(target) }
        void cachedThumbnail(key).then((blob) => {
          if (blob && thumbnails[key]?.state === 'large')
            thumbnails[key] = { state: 'ready', url: URL.createObjectURL(blob) }
        })
        return
      }
      thumbnails[key] = { state: 'queued' }
      thumbnailQueue.push(target)
      void drainThumbnails()
    }

    async function drainThumbnails() {
      if (thumbnailRunning) return
      thumbnailRunning = true
      const session = generation
      try {
        while (thumbnailQueue.length && session === generation) {
          const target = thumbnailQueue.shift()!
          const key = costumeThumbnailKey(target)
          thumbnails[key] = { state: 'loading' }
          try {
            let blob = await cachedThumbnail(key)
            if (!blob) {
              const catalog =
                target.kind === 'starter' ? starter.value : source.value
              const bytes =
                target.kind === 'ours'
                  ? await runtimeBytes(target.row)
                  : catalog
                    ? await sourceBytes(target.entry, catalog)
                    : null
              if (!bytes) throw new Error('Catalogue not loaded')
              blob = await renderMeshThumbnail(
                bytes,
                target.kind === 'ours' ? undefined : target.entry.node,
              )
              await keepThumbnail(key, blob)
            }
            if (session !== generation) return
            thumbnails[key] = { state: 'ready', url: URL.createObjectURL(blob) }
          } catch {
            if (session === generation) thumbnails[key] = { state: 'failed' }
          }
        }
      } finally {
        if (session === generation) lastSource = null
        thumbnailRunning = false
        if (thumbnailQueue.length) void drainThumbnails()
      }
    }

    async function preview(row: CostumeCandidate) {
      if (!allowed() || !row.previewable) return
      closePreview()
      const version = previewVersion
      previewTitle.value = row.title
      try {
        const bytes = await runtimeBytes(row)
        if (previewVersion !== version || !allowed()) return
        previewUrl.value = URL.createObjectURL(
          new Blob([bytes], { type: 'model/gltf-binary' }),
        )
      } catch {
        if (previewVersion === version) {
          closePreview()
          error.value = 'Verified model preview is unavailable.'
        }
      }
    }

    function clear() {
      closePreview()
      generation++
      thumbnailQueue.length = 0
      lastSource = null
      for (const key of Object.keys(thumbnails)) {
        const url = thumbnails[key]?.url
        if (url) URL.revokeObjectURL(url)
        delete thumbnails[key]
      }
      candidates.value = []
      source.value = null
      starter.value = null
      cursor.value = null
      error.value = ''
      message.value = ''
      busy.value = false
    }

    async function load(more = false) {
      if (!allowed() || busy.value || (more && cursor.value === null)) return
      const session = generation
      const owner = user.user?.id
      busy.value = true
      error.value = ''
      if (!more) {
        candidates.value = []
        cursor.value = null
      }
      try {
        const url =
          '/api/serendipity/costumes' + (more ? '?cursor=' + cursor.value : '')
        const result = await performFetch<CostumeCatalog>(url, {
          cache: 'no-store',
        })
        if (generation !== session || !allowed() || owner !== user.user?.id)
          return
        if (!result.success || !result.data)
          throw new Error('Could not load costumes.')
        candidates.value = [...candidates.value, ...result.data.candidates]
        source.value = result.data.eidoverse
        starter.value = result.data.starter
        cursor.value = result.data.nextCursor
      } catch {
        if (generation === session)
          error.value = 'Could not load the costume catalogue.'
      } finally {
        if (generation === session) busy.value = false
      }
    }

    async function select(
      candidate: CostumeCandidate,
      slot: CostumeSlot | null,
    ) {
      if (!allowed() || busy.value) return
      const session = generation
      const owner = user.user?.id
      busy.value = true
      error.value = ''
      message.value = ''
      try {
        const result = await performFetch<CostumeCandidate>(
          '/api/serendipity/costumes/' + candidate.id,
          {
            method: 'PUT',
            cache: 'no-store',
            body: JSON.stringify({
              runtimeSha256: candidate.runtimeSha256,
              previous: candidate.selection?.selectedAt ?? null,
              slot,
            }),
          },
          1,
        )
        if (generation !== session || !allowed() || owner !== user.user?.id)
          return
        if (!result.success || !result.data)
          throw new Error('Save not confirmed.')
        candidates.value = candidates.value.map((row) =>
          row.id === candidate.id ? result.data! : row,
        )
        message.value = slot
          ? 'Selected for the rotation. Fit review still required.'
          : 'Removed from the rotation candidates.'
      } catch {
        if (generation === session)
          error.value = 'Save not confirmed. Reload before retrying.'
      } finally {
        if (generation === session) busy.value = false
      }
    }

    async function queueImport(
      entry: EidoverseCostumeSource,
      slot: CostumeSlot,
      kind: 'eidoverse' | 'starter' = 'eidoverse',
    ) {
      const catalog = kind === 'starter' ? starter.value : source.value
      if (
        !allowed() ||
        busy.value ||
        !catalog ||
        entry.kind !== 'glb' ||
        !catalog.entries.some(
          (row) => row.sha === entry.sha && row.path === entry.path,
        )
      )
        return
      const session = generation
      const owner = user.user?.id
      if (!owner) return
      busy.value = true
      error.value = ''
      message.value = ''
      try {
        const input = new TextEncoder().encode(
          catalog.treeSha + ':' + entry.sha + ':' + entry.path + ':' + slot,
        )
        const digest = Array.from(
          new Uint8Array(await crypto.subtle.digest('SHA-256', input)),
          (byte) => byte.toString(16).padStart(2, '0'),
        ).join('')
        const requestId = [
          digest.slice(0, 8),
          digest.slice(8, 12),
          digest.slice(12, 16),
          digest.slice(16, 20),
          digest.slice(20, 32),
        ].join('-')
        const batch = createAgentBatch(requestId, [
          {
            title:
              'Holodeck costume import: ' +
              entry.path.split('/').at(-1) +
              ' → ' +
              slot,
            description:
              'Review the existing ' +
              kind +
              ' source candidate at ' +
              catalog.repository +
              ' tree ' +
              catalog.treeSha +
              ', blob ' +
              entry.sha +
              ', path ' +
              entry.path +
              (entry.node
                ? '. Extract only the named skinned mesh node ' +
                  entry.node +
                  ' from ' +
                  entry.file +
                  ' in ' +
                  catalog.archive +
                  '; upstream ' +
                  entry.sourceUrl +
                  '; verified source file SHA-256 ' +
                  entry.fileSha256 +
                  ', source rig group ' +
                  entry.rigCompatibilityKey +
                  '. Restore rights evidence and retarget to the intended companion rig; do not import a complete body as clothing.'
                : '') +
              '. Confirm per-file rights, original rig fit and Quest budget. Import through the existing Holodeck asset catalogue, classify as ' +
              slot +
              ', and mark as a default costume rotation candidate after verification. Do not substitute a different asset or activate an unverified mesh.',
            priority: 'NORMAL',
          },
        ])
        if (generation !== session || !allowed() || owner !== user.user?.id)
          return
        const result = await performFetch<AgentReceipt>(
          '/api/serendipity/todos',
          {
            method: 'POST',
            cache: 'no-store',
            body: JSON.stringify(batch),
          },
          1,
        )
        if (generation !== session || !allowed() || owner !== user.user?.id)
          return
        const receipt = result.success
          ? validateAgentReceipt(result.data, owner, batch)
          : null
        if (!receipt) throw new Error('Import request not confirmed.')
        message.value =
          'Import & fit review queued: Todo #' +
          receipt.todos[0]!.id +
          '. Not yet wearable.'
      } catch {
        if (generation === session)
          error.value =
            'Import request not confirmed. Retry the same asset and slot.'
      } finally {
        if (generation === session) busy.value = false
      }
    }

    return {
      candidates,
      previewUrl,
      previewTitle,
      preview,
      closePreview,
      source,
      starter,
      cursor,
      busy,
      message,
      error,
      load,
      select,
      queueImport,
      thumbnails,
      requestThumbnail,
      clear,
    }
  },
)
