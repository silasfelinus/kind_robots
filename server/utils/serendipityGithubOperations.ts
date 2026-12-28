import {
  branchRequirements,
  headCheckEvidence,
  pullReadiness,
  reviewEvidence,
} from './serendipityGithubReadiness'

type GithubPage = {
  status: number
  body: unknown
  more: boolean
  fetchedAt: string
}

type CacheEntry = { page: GithubPage; expiresAt: number }

const cache = new Map<string, CacheEntry>()
const inFlight = new Map<string, Promise<GithubPage>>()
const CACHE_MS = 30_000
const MAX_CACHE = 64
const MAX_IN_FLIGHT = 8
let cooldownUntil = 0

async function githubGet(
  path: string,
  token: string,
  acceptedStatuses: readonly number[] = [],
  fresh = false,
): Promise<GithubPage> {
  const now = Date.now()
  const cached = cache.get(path)
  if (!fresh && cached && cached.expiresAt > now) return cached.page
  const pending = inFlight.get(path)
  if (pending && !fresh) return pending
  if (now < cooldownUntil || inFlight.size >= MAX_IN_FLIGHT)
    throw new Error('GitHub operations temporarily unavailable.')

  const request = (async () => {
    const response = await fetch(`https://api.github.com/repos/${path}`, {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
    })
    if (!response.ok && !acceptedStatuses.includes(response.status)) {
      noteGithubRateLimit(response)
      throw Object.assign(
        new Error('GitHub operations temporarily unavailable.'),
        { githubStatus: response.status },
      )
    }

    const page: GithubPage = {
      status: response.status,
      body: await response.json(),
      more: /rel="next"/.test(response.headers.get('link') ?? ''),
      fetchedAt: new Date().toISOString(),
    }
    cache.delete(path)
    cache.set(path, { page, expiresAt: Date.now() + CACHE_MS })
    if (cache.size > MAX_CACHE) {
      const first = cache.keys().next().value
      if (first !== undefined) cache.delete(first)
    }
    return page
  })()
  if (!fresh) inFlight.set(path, request)
  try {
    return await request
  } finally {
    if (inFlight.get(path) === request) inFlight.delete(path)
  }
}

export function forgetGithubCache(repo: string) {
  for (const key of [...cache.keys()])
    if (key.startsWith(`${repo}/`) || key === repo) cache.delete(key)
}

export function noteGithubRateLimit(response: Response) {
  if (
    response.status === 429 ||
    (response.status === 403 &&
      response.headers.get('x-ratelimit-remaining') === '0')
  ) {
    const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000
    cooldownUntil = Math.max(Date.now() + 60_000, reset || 0)
  }
}

export function githubCoolingDown() {
  return Date.now() < cooldownUntil
}

type GithubLabel = string | { name?: string }

type GithubRow = {
  number: number
  title: string
  body?: string | null
  state?: string
  state_reason?: string | null
  locked?: boolean
  comments?: number
  labels?: GithubLabel[]
  assignees?: { login?: string }[]
  requested_reviewers?: { login?: string }[]
  auto_merge?: unknown
  updated_at: string
  created_at?: string
  user?: { login?: string }
  base?: { ref?: string }
  draft?: boolean
  pull_request?: unknown
  head?: { sha: string }
  node_id?: string
  mergeable?: boolean | null
  mergeable_state?: string
}

function labelNames(labels: GithubLabel[] | undefined): string[] {
  return (labels ?? [])
    .map((label) => (typeof label === 'string' ? label : label.name))
    .filter((name): name is string => typeof name === 'string')
}

function logins(users: { login?: string }[] | undefined): string[] {
  return (users ?? [])
    .map((user) => user.login)
    .filter((login): login is string => typeof login === 'string')
}

const baseRefPattern = /^(?!.*\.\.)[A-Za-z0-9._/-]{1,255}$/

export type IssueFilters = { labels: string[]; assignee: string | null }

export async function githubOperationsList(
  repo: string,
  kind: 'pulls' | 'issues',
  page: number,
  token: string,
  filters: IssueFilters = { labels: [], assignee: null },
) {
  const filterQuery =
    kind === 'issues'
      ? (filters.labels.length
          ? `&labels=${encodeURIComponent(filters.labels.join(','))}`
          : '') +
        (filters.assignee
          ? `&assignee=${encodeURIComponent(filters.assignee)}`
          : '')
      : ''
  const result = await githubGet(
    `${repo}/${kind}?state=open&per_page=25&page=${page}${filterQuery}`,
    token,
  )
  if (!Array.isArray(result.body)) throw new Error('Invalid GitHub response.')
  const rows = (result.body as GithubRow[])
    .filter((row) => kind === 'pulls' || !row.pull_request)
    .map((row) => ({
      number: row.number,
      title: row.title,
      updatedAt: row.updated_at,
      createdAt: row.created_at ?? null,
      author: row.user?.login ?? null,
      headSha: kind === 'pulls' ? (row.head?.sha ?? null) : null,
      status: kind === 'pulls' ? (row.draft ? 'draft' : 'unknown') : null,
      labels: labelNames(row.labels),
      assignees: logins(row.assignees),
      comments: kind === 'issues' ? (row.comments ?? 0) : null,
      roadmap:
        kind === 'issues'
          ? isRoadmapIssue(row.title, labelNames(row.labels))
          : false,
    }))
  return {
    repo,
    kind,
    page,
    filters: kind === 'issues' ? filters : null,
    rows,
    more: result.more,
    fetchedAt: result.fetchedAt,
  }
}

export async function githubOperationsPull(
  repo: string,
  number: number,
  token: string,
  fresh = false,
) {
  const result = await githubGet(`${repo}/pulls/${number}`, token, [], fresh)
  const row = result.body as GithubRow
  const headSha = row.head?.sha ?? ''
  if (!/^[a-f0-9]{40}$/i.test(headSha)) throw new Error('Invalid GitHub head.')
  const baseRef = row.base?.ref ?? ''
  if (!baseRefPattern.test(baseRef)) throw new Error('Invalid GitHub base.')
  const branch = encodeURIComponent(baseRef)
  const [runs, status, reviews, rules, protection] = await Promise.all([
    githubGet(
      `${repo}/commits/${headSha}/check-runs?per_page=100&filter=latest`,
      token,
      [],
      fresh,
    ),
    githubGet(
      `${repo}/commits/${headSha}/status?per_page=100`,
      token,
      [],
      fresh,
    ),
    githubGet(`${repo}/pulls/${number}/reviews?per_page=100`, token, [], fresh),
    githubGet(
      `${repo}/rules/branches/${branch}?per_page=100`,
      token,
      [],
      fresh,
    ),
    githubGet(`${repo}/branches/${branch}/protection`, token, [404], fresh),
  ])
  const { checks, complete } = headCheckEvidence(
    headSha,
    runs.body,
    status.body,
    runs.more || status.more,
  )
  const requirements = branchRequirements(rules.body, rules.more, protection)
  const review = reviewEvidence(
    reviews.body,
    reviews.more,
    headSha,
    requirements,
  )

  const readiness = pullReadiness({
    draft: row.draft === true,
    mergeable: row.mergeable ?? null,
    mergeableState: row.mergeable_state ?? 'unknown',
    headSha,
    checks,
    complete,
    requiredChecks: requirements.requiredChecks,
    review: review.state,
  })
  return {
    repo,
    number: row.number,
    title: row.title,
    updatedAt: row.updated_at,
    createdAt: row.created_at ?? null,
    author: row.user?.login ?? null,
    nodeId: typeof row.node_id === 'string' ? row.node_id : null,
    baseRef,
    headSha,
    checksComplete: complete,
    mergeable: row.mergeable ?? null,
    mergeableState: row.mergeable_state ?? 'unknown',
    readiness,
    checks,
    protectionVerified: requirements.verified,
    requiredChecks: requirements.requiredChecks,
    requiredApprovals: requirements.requiredApprovals,
    strictChecks: requirements.strictChecks,
    mergeQueueRequired: requirements.mergeQueue,
    linearHistoryRequired: requirements.linearHistory,
    autoMergeEnabled: row.auto_merge != null,
    review: {
      state: review.state,
      approvals: review.approvals,
      changesRequested: review.changesRequested,
      reviewers: review.reviewers,
      requested: logins(row.requested_reviewers),
    },
    fetchedAt: result.fetchedAt,
    checksFetchedAt: runs.fetchedAt,
    statusesFetchedAt: status.fetchedAt,
    reviewsFetchedAt: reviews.fetchedAt,
    protectionFetchedAt: [rules.fetchedAt, protection.fetchedAt].sort()[0],
  }
}

export function isRoadmapIssue(title: string, labels: readonly string[]) {
  return (
    /\[ROADMAP\]/i.test(title) ||
    labels.some((label) =>
      ['roadmap', 'conductor:skip'].includes(label.toLowerCase()),
    )
  )
}

export function conductorTaskRefs(text: string): string[] {
  return [...new Set(text.match(/\bt-\d{3,4}\b/g) ?? [])].slice(0, 20)
}

export async function githubOperationsIssue(
  repo: string,
  number: number,
  token: string,
  fresh = false,
) {
  const result = await githubGet(`${repo}/issues/${number}`, token, [], fresh)
  const row = result.body as GithubRow
  if (row.pull_request || typeof row.number !== 'number')
    throw new Error('Not a GitHub issue.')
  const labels = labelNames(row.labels)
  return {
    repo,
    number: row.number,
    title: row.title,
    body: row.body ?? '',
    state: row.state ?? 'unknown',
    stateReason: row.state_reason ?? null,
    locked: row.locked === true,
    labels,
    roadmap: isRoadmapIssue(row.title, labels),
    conductorTasks: conductorTaskRefs(`${row.title}\n${row.body ?? ''}`),
    assignees: logins(row.assignees),
    comments: row.comments ?? 0,
    author: row.user?.login ?? null,
    createdAt: row.created_at ?? null,
    updatedAt: row.updated_at,
    fetchedAt: result.fetchedAt,
  }
}

export async function githubOperationsLabels(repo: string, token: string) {
  const result = await githubGet(`${repo}/labels?per_page=100`, token)
  if (!Array.isArray(result.body)) throw new Error('Invalid GitHub response.')
  return {
    repo,
    labels: labelNames(result.body as GithubLabel[]),
    more: result.more,
    fetchedAt: result.fetchedAt,
  }
}

export async function githubRepoMergeSettings(repo: string, token: string) {
  const result = await githubGet(repo, token, [], true)
  const body =
    result.body && typeof result.body === 'object'
      ? (result.body as Record<string, unknown>)
      : {}
  return {
    squash: body.allow_squash_merge === true,
    merge: body.allow_merge_commit === true,
    rebase: body.allow_rebase_merge === true,
    autoMerge: body.allow_auto_merge === true,
  }
}
