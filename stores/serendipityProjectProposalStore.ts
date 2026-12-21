import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  cleanProjectProposal,
  emptyProjectProposal,
  validProjectProposalReceipt,
  type ProjectProposalDraft,
  type ProjectProposalReceipt,
  type ProjectProposalSubmission,
} from '@/utils/serendipityProjectProposal'

export const useSerendipityProjectProposalStore = defineStore(
  'serendipityProjectProposal',
  () => {
    const user = useUserStore()
    const allowed = computed(() => user.isLoggedIn && user.isAdmin)
    const draft = ref(emptyProjectProposal())
    const preview = ref<ProjectProposalDraft | null>(null)
    const pending = ref<ProjectProposalSubmission | null>(null)
    const receipt = ref<ProjectProposalReceipt | null>(null)
    const open = ref(false)
    const busy = ref(false)
    const error = ref('')
    let generation = 0

    function clear() {
      generation++
      draft.value = emptyProjectProposal()
      preview.value = null
      pending.value = null
      receipt.value = null
      open.value = false
      busy.value = false
      error.value = ''
    }

    watch(() => [user.user?.id, allowed.value], clear, { flush: 'sync' })

    function start(values?: Pick<ProjectProposalDraft, 'target' | 'title'>) {
      if (!allowed.value) return false
      open.value = true
      if (values) {
        if (busy.value || pending.value || preview.value || draft.value.title)
          error.value =
            'A proposal is already open. Finish or close it before starting another.'
        else Object.assign(draft.value, values)
      }
      return true
    }

    function review() {
      if (!allowed.value || busy.value || pending.value) return
      try {
        preview.value = cleanProjectProposal(draft.value)
        error.value = ''
      } catch (failure) {
        error.value =
          failure instanceof Error ? failure.message : 'Check the proposal.'
      }
    }

    function edit() {
      if (busy.value || pending.value) return
      preview.value = null
      error.value = ''
    }

    async function submit(publicConfirmed: boolean) {
      const account = user.user?.id
      if (
        !account ||
        !allowed.value ||
        !preview.value ||
        busy.value ||
        (!pending.value && !publicConfirmed)
      )
        return
      const session = generation
      const body = pending.value ?? {
        ...preview.value,
        requestId:
          new Date().toISOString().slice(0, 10) + ':' + crypto.randomUUID(),
        publicConfirmed: true as const,
      }
      pending.value = body
      busy.value = true
      error.value = ''
      try {
        const response = await performFetch<ProjectProposalReceipt>(
          '/api/serendipity/project-proposals',
          {
            method: 'POST',
            body: JSON.stringify(body),
            cache: 'no-store',
            redirect: 'error',
          },
        )
        if (
          session !== generation ||
          user.user?.id !== account ||
          !allowed.value
        )
          return
        if (
          response.success &&
          validProjectProposalReceipt(
            response.data,
            body.requestId.slice(0, 10),
          )
        ) {
          receipt.value = response.data
          pending.value = null
          draft.value = emptyProjectProposal()
          preview.value = null
        } else {
          if ([400, 404].includes(response.status ?? 0)) pending.value = null
          error.value = pending.value
            ? 'Submission not confirmed. Retry this exact proposal to recover its receipt.'
            : response.message || 'Check the proposal before retrying.'
        }
      } catch {
        if (session === generation)
          error.value = 'Submission not confirmed. Retry this exact proposal.'
      } finally {
        if (session === generation) busy.value = false
      }
    }

    async function copyDraft() {
      if (!preview.value || !allowed.value) return
      const current = preview.value
      const scope = current.target === 'new' ? 'New project' : current.target
      const parts = [
        current.title,
        'Project: ' + scope,
        'Goal: ' + current.summary,
      ]
      if (current.firstTask) parts.push('Suggested task: ' + current.firstTask)
      if (current.proposedOwner)
        parts.push('Suggested owner (not assigned): ' + current.proposedOwner)
      await navigator.clipboard.writeText(parts.join('\n'))
    }

    function close() {
      if (!busy.value && !pending.value) clear()
    }

    return {
      allowed,
      draft,
      preview,
      pending,
      receipt,
      open,
      busy,
      error,
      start,
      review,
      edit,
      submit,
      copyDraft,
      close,
    }
  },
)
