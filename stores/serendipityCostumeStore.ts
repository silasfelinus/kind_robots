import { defineStore } from 'pinia'
import { ref } from 'vue'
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
    const allowed = () => user.isLoggedIn && user.isAdmin && !!user.user?.id

    function closePreview() {
      previewVersion++
      if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
      previewUrl.value = ''
      previewTitle.value = ''
    }

    async function preview(row: CostumeCandidate) {
      if (!allowed() || !row.previewable) return
      closePreview()
      const version = previewVersion
      previewTitle.value = row.title
      try {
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
        const digest = Array.from(
          new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
          (byte) => byte.toString(16).padStart(2, '0'),
        ).join('')
        if (digest !== row.runtimeSha256) throw new Error('Digest mismatch')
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
      clear,
    }
  },
)
