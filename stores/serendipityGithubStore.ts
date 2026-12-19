import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'

export type GithubReadiness =
  'draft' | 'conflict' | 'pending' | 'failed' | 'ready' | 'unknown'

export type GithubListRow = {
  number: number
  title: string
  updatedAt: string
  createdAt: string | null
  author: string | null
  headSha: string | null
  status: string | null
  labels: string[]
  assignees: string[]
  comments: number | null
  roadmap: boolean
}

export type GithubCheck = {
  name: string
  status: string
  conclusion: string | null
}

export type GithubPull = {
  repo: string
  number: number
  title: string
  updatedAt: string
  createdAt: string | null
  author: string | null
  baseRef: string
  headSha: string
  mergeableState: string
  readiness: GithubReadiness
  checks: GithubCheck[]
  checksComplete: boolean
  protectionVerified: boolean
  requiredChecks: { name: string }[] | null
  requiredApprovals: number | null
  mergeQueueRequired: boolean
  autoMergeEnabled: boolean
  review: {
    state: string
    approvals: number
    changesRequested: number
    requested: string[]
  }
  fetchedAt: string
}

export type GithubIssue = {
  repo: string
  number: number
  title: string
  body: string
  state: string
  stateReason: string | null
  locked: boolean
  labels: string[]
  roadmap: boolean
  conductorTasks: string[]
  assignees: string[]
  comments: number
  author: string | null
  createdAt: string | null
  updatedAt: string
  fetchedAt: string
}

export type GithubDelegation = {
  id: number
  status: 'OPEN' | 'DONE' | 'ARCHIVED'
  title: string
  priority: string
  createdAt: string
  updatedAt: string | null
}

export type GithubReceipt = {
  id: number
  kind: 'merge' | 'auto-merge' | 'fix' | 'issue'
  ok: boolean
  repo: string
  number: number
  message: string
  detail: string
  at: string
}

export type IssueEdit = {
  title?: string
  body?: string
  labels?: string[]
  state?: 'open' | 'closed'
  stateReason?: 'completed' | 'not_planned'
}

const SHA = /^[a-f0-9]{40}$/i

export const useSerendipityGithubStore = defineStore(
  'serendipityGithub',
  () => {
    const user = useUserStore()
    const state = ref<'unknown' | 'unconfigured' | 'configured'>('unknown')
    const repositories = ref<string[]>([])
    const repo = ref('')
    const view = ref<'pulls' | 'issues'>('pulls')
    const pulls = ref<GithubListRow[]>([])
    const issues = ref<GithubListRow[]>([])
    const morePulls = ref(false)
    const moreIssues = ref(false)
    const listFetchedAt = ref<string | null>(null)
    const labelFilter = ref<string[]>([])
    const assigneeFilter = ref('')
    const repoLabels = ref<string[]>([])
    const pull = ref<GithubPull | null>(null)
    const issue = ref<GithubIssue | null>(null)
    const delegation = ref<GithubDelegation | null>(null)
    const dispatchEnabled = ref<boolean | null>(null)
    const receipts = ref<GithubReceipt[]>([])
    const loading = ref(false)
    const detailLoading = ref(false)
    const action = ref<string | null>(null)
    const error = ref('')
    const actionError = ref('')
    let epoch = 0
    let receiptId = 0

    function clear() {
      epoch++
      state.value = 'unknown'
      repositories.value = []
      repo.value = ''
      pulls.value = []
      issues.value = []
      morePulls.value = false
      moreIssues.value = false
      listFetchedAt.value = null
      labelFilter.value = []
      assigneeFilter.value = ''
      repoLabels.value = []
      pull.value = null
      issue.value = null
      delegation.value = null
      dispatchEnabled.value = null
      receipts.value = []
      loading.value = false
      detailLoading.value = false
      action.value = null
      error.value = ''
      actionError.value = ''
    }

    function scope() {
      const owner = user.userId
      const revision = epoch
      return () =>
        user.isAdmin &&
        owner !== null &&
        user.userId === owner &&
        epoch === revision
    }

    function query(params: Record<string, string | number | undefined>) {
      const search = new URLSearchParams()
      for (const [key, value] of Object.entries(params))
        if (value !== undefined && value !== '') search.set(key, String(value))
      return `/api/serendipity/github?${search.toString()}`
    }

    function receipt(
      entry: Omit<GithubReceipt, 'id' | 'at'> & { at?: string },
    ) {
      receipts.value = [
        { ...entry, id: ++receiptId, at: entry.at ?? new Date().toISOString() },
        ...receipts.value,
      ].slice(0, 12)
    }

    async function refresh() {
      if (!user.isAdmin || loading.value) return
      const current = scope()
      loading.value = true
      try {
        const config = await performFetch<{
          state: 'unconfigured' | 'configured'
          repositories: string[]
        }>(
          '/api/serendipity/github',
          { method: 'GET', cache: 'no-store', redirect: 'error' },
          1,
          15000,
        )
        if (!current()) return
        if (!config.success || !config.data) throw Error('Unavailable')
        state.value = config.data.state
        repositories.value = config.data.repositories ?? []
        if (!repositories.value.includes(repo.value))
          repo.value = repositories.value[0] ?? ''
        if (!repo.value) {
          pulls.value = []
          issues.value = []
          error.value = ''
          return
        }
        await loadList(current)
        if (current()) error.value = ''
      } catch {
        if (current()) error.value = 'GitHub is unavailable right now.'
      } finally {
        if (current()) loading.value = false
      }
    }

    async function loadList(current = scope()) {
      const kind = view.value
      const result = await performFetch<{
        rows: GithubListRow[]
        more: boolean
        fetchedAt: string
      }>(
        query({
          repo: repo.value,
          kind,
          labels: kind === 'issues' ? labelFilter.value.join(',') : undefined,
          assignee: kind === 'issues' ? assigneeFilter.value : undefined,
        }),
        { method: 'GET', cache: 'no-store', redirect: 'error' },
        1,
        15000,
      )
      if (!current()) return
      if (!result.success || !result.data || !Array.isArray(result.data.rows))
        throw Error('Unavailable')
      if (kind === 'pulls') {
        pulls.value = result.data.rows
        morePulls.value = result.data.more === true
      } else {
        issues.value = result.data.rows
        moreIssues.value = result.data.more === true
      }
      listFetchedAt.value = result.data.fetchedAt
    }

    async function reloadList() {
      if (!user.isAdmin || !repo.value || loading.value) return
      const current = scope()
      loading.value = true
      try {
        await loadList(current)
        if (current()) error.value = ''
      } catch {
        if (current()) error.value = 'GitHub list unavailable.'
      } finally {
        if (current()) loading.value = false
      }
    }

    function selectRepo(value: string) {
      if (!repositories.value.includes(value) || value === repo.value) return
      repo.value = value
      pull.value = null
      issue.value = null
      delegation.value = null
      repoLabels.value = []
      labelFilter.value = []
      actionError.value = ''
      void reloadList()
    }

    function selectView(value: 'pulls' | 'issues') {
      if (view.value === value) return
      view.value = value
      pull.value = null
      issue.value = null
      actionError.value = ''
      if (value === 'issues') void loadLabels()
      void reloadList()
    }

    function setIssueFilters(labels: string[], assignee: string) {
      labelFilter.value = [...new Set(labels)].slice(0, 5)
      assigneeFilter.value = assignee.trim()
      void reloadList()
    }

    async function loadLabels() {
      if (!user.isAdmin || !repo.value) return
      const current = scope()
      const result = await performFetch<{ labels: string[] }>(
        query({ repo: repo.value, kind: 'labels' }),
        { method: 'GET', cache: 'no-store', redirect: 'error' },
        1,
        15000,
      )
      if (current() && result.success && Array.isArray(result.data?.labels))
        repoLabels.value = result.data.labels
    }

    async function openPull(number: number) {
      if (!user.isAdmin || !repo.value) return
      const current = scope()
      issue.value = null
      delegation.value = null
      actionError.value = ''
      detailLoading.value = true
      try {
        const result = await performFetch<GithubPull>(
          query({ repo: repo.value, pull: number }),
          { method: 'GET', cache: 'no-store', redirect: 'error' },
          1,
          20000,
        )
        if (!current()) return
        if (
          !result.success ||
          !result.data ||
          result.data.number !== number ||
          !SHA.test(result.data.headSha)
        )
          throw Error('Unavailable')
        pull.value = result.data
        await loadDelegation(current)
      } catch {
        if (current()) actionError.value = 'Pull request details unavailable.'
      } finally {
        if (current()) detailLoading.value = false
      }
    }

    async function loadDelegation(current = scope()) {
      const target = pull.value
      if (!target) return
      const result = await performFetch<{
        todo: GithubDelegation | null
        dispatchEnabled: boolean
        headSha: string
      }>(
        `/api/serendipity/github/delegation?${new URLSearchParams({
          repo: target.repo,
          pull: String(target.number),
          head: target.headSha,
        }).toString()}`,
        { method: 'GET', cache: 'no-store', redirect: 'error' },
        1,
        15000,
      )
      if (!current() || pull.value?.headSha !== target.headSha) return
      if (result.success && result.data) {
        delegation.value = result.data.todo
        dispatchEnabled.value = result.data.dispatchEnabled === true
      }
    }

    async function openIssue(number: number) {
      if (!user.isAdmin || !repo.value) return
      const current = scope()
      pull.value = null
      actionError.value = ''
      detailLoading.value = true
      try {
        const result = await performFetch<GithubIssue>(
          query({ repo: repo.value, issue: number }),
          { method: 'GET', cache: 'no-store', redirect: 'error' },
          1,
          15000,
        )
        if (!current()) return
        if (!result.success || result.data?.number !== number)
          throw Error('Unavailable')
        issue.value = result.data
        if (!repoLabels.value.length) void loadLabels()
      } catch {
        if (current()) actionError.value = 'Issue details unavailable.'
      } finally {
        if (current()) detailLoading.value = false
      }
    }

    function closeDetail() {
      pull.value = null
      issue.value = null
      delegation.value = null
      actionError.value = ''
    }

    async function merge(mode: 'merge' | 'auto') {
      const target = pull.value
      if (!user.isAdmin || !target || action.value) return false
      const current = scope()
      action.value = mode
      actionError.value = ''
      try {
        const result = await performFetch<{
          sent: boolean
          merged?: boolean
          mergeSha?: string | null
          autoMergeEnabled?: boolean
          method?: string
          githubStatus?: number
          at?: string
        }>(
          '/api/serendipity/github/merge',
          {
            method: 'POST',
            body: JSON.stringify({
              repo: target.repo,
              pull: target.number,
              expectedHeadSha: target.headSha,
              mode,
              confirmed: true,
            }),
          },
          1,
          30000,
        )
        if (!current()) return false
        const ok =
          result.success === true &&
          (mode === 'merge'
            ? result.data?.merged === true
            : result.data?.autoMergeEnabled === true)
        receipt({
          kind: mode === 'merge' ? 'merge' : 'auto-merge',
          ok,
          repo: target.repo,
          number: target.number,
          message: result.message || (ok ? 'Done.' : 'Not confirmed.'),
          detail: ok
            ? mode === 'merge'
              ? `${result.data?.method ?? ''} merge ${result.data?.mergeSha?.slice(0, 7) ?? ''}`.trim()
              : `auto-merge (${result.data?.method ?? ''}) at ${target.headSha.slice(0, 7)}`
            : result.data?.sent
              ? `GitHub answered ${result.data.githubStatus ?? 'with an error'}`
              : 'Nothing was sent to GitHub',
          at: result.data?.at,
        })
        if (!ok) actionError.value = result.message || 'Not confirmed.'
        await openPull(target.number)
        if (ok && mode === 'merge') void reloadList()
        return ok
      } finally {
        if (current()) action.value = null
      }
    }

    async function delegate(
      notes: string,
      priority: 'HIGH' | 'NORMAL' | 'LOW',
    ) {
      const target = pull.value
      if (!user.isAdmin || !target || action.value) return false
      const current = scope()
      action.value = 'fix'
      actionError.value = ''
      try {
        const result = await performFetch<{
          todo: GithubDelegation
          deduplicated: boolean
        }>(
          '/api/serendipity/github/delegation',
          {
            method: 'POST',
            body: JSON.stringify({
              repo: target.repo,
              pull: target.number,
              expectedHeadSha: target.headSha,
              notes: notes.trim(),
              priority,
              confirmed: true,
            }),
          },
          1,
          20000,
        )
        if (!current()) return false
        const todo = result.data?.todo
        const ok =
          result.success === true &&
          !!todo &&
          Number.isSafeInteger(todo.id) &&
          todo.id > 0
        receipt({
          kind: 'fix',
          ok,
          repo: target.repo,
          number: target.number,
          message: ok
            ? result.data?.deduplicated
              ? `Already queued as Todo #${todo!.id}.`
              : `Queued as agent Todo #${todo!.id}.`
            : result.message || 'Not confirmed.',
          detail: `head ${target.headSha.slice(0, 7)}`,
        })
        if (ok) delegation.value = todo!
        else actionError.value = result.message || 'Not confirmed.'
        return ok
      } finally {
        if (current()) action.value = null
      }
    }

    async function saveIssue(edit: IssueEdit) {
      const target = issue.value
      if (!user.isAdmin || !target || action.value) return false
      const current = scope()
      action.value = 'issue'
      actionError.value = ''
      try {
        const result = await performFetch<{
          issue: GithubIssue | null
          githubStatus: number
          at: string
        }>(
          '/api/serendipity/github/issue',
          {
            method: 'PATCH',
            body: JSON.stringify({
              repo: target.repo,
              issue: target.number,
              expectedUpdatedAt: target.updatedAt,
              ...edit,
              confirmed: true,
            }),
          },
          1,
          20000,
        )
        if (!current()) return false
        const ok = result.success === true
        receipt({
          kind: 'issue',
          ok,
          repo: target.repo,
          number: target.number,
          message: result.message || (ok ? 'Saved.' : 'Not confirmed.'),
          detail:
            edit.state === 'closed'
              ? `closed as ${edit.stateReason === 'not_planned' ? 'not planned' : 'completed'}`
              : edit.state === 'open'
                ? 'reopened'
                : 'edited',
          at: result.data?.at,
        })
        if (ok && result.data?.issue) issue.value = result.data.issue
        else if (!ok) {
          actionError.value = result.message || 'Not confirmed.'
          const latest = (result.data as { issue?: GithubIssue } | undefined)
            ?.issue
          if (latest && latest.number === target.number) issue.value = latest
        }
        if (ok) void reloadList()
        return ok
      } finally {
        if (current()) action.value = null
      }
    }

    const health = computed(() => {
      if (error.value) return 'error' as const
      if (state.value === 'unconfigured') return 'unconfigured' as const
      if (state.value === 'unknown') return 'unknown' as const
      return pulls.value.length || issues.value.length
        ? ('live' as const)
        : ('empty' as const)
    })

    watch(() => [user.isAdmin, user.userId], clear, { flush: 'sync' })

    return {
      state,
      repositories,
      repo,
      view,
      pulls,
      issues,
      morePulls,
      moreIssues,
      listFetchedAt,
      labelFilter,
      assigneeFilter,
      repoLabels,
      pull,
      issue,
      delegation,
      dispatchEnabled,
      receipts,
      loading,
      detailLoading,
      action,
      error,
      actionError,
      health,
      clear,
      refresh,
      reloadList,
      selectRepo,
      selectView,
      setIssueFilters,
      openPull,
      openIssue,
      closeDetail,
      merge,
      delegate,
      saveIssue,
      loadDelegation,
    }
  },
)
