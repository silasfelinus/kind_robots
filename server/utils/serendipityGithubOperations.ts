import { headCheckEvidence, pullReadiness } from './serendipityGithubReadiness'

type GithubPage = {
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

async function githubGet(path: string, token: string): Promise<GithubPage> {
  const now = Date.now()
  const cached = cache.get(path)
  if (cached && cached.expiresAt > now) return cached.page
  const pending = inFlight.get(path)
  if (pending) return pending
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
    if (!response.ok) {
      if (
        response.status === 429 ||
        (response.status === 403 &&
          response.headers.get('x-ratelimit-remaining') === '0')
      ) {
        const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000
        cooldownUntil = Math.max(Date.now() + 60_000, reset || 0)
      }
      throw new Error('GitHub operations temporarily unavailable.')
    }

    const page: GithubPage = {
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
  inFlight.set(path, request)
  try {
    return await request
  } finally {
    inFlight.delete(path)
  }
}

type GithubRow = {
  number: number
  title: string
  updated_at: string
  created_at?: string
  user?: { login?: string }
  base?: { ref?: string }
  draft?: boolean
  pull_request?: unknown
  head?: { sha: string }
  mergeable?: boolean | null
  mergeable_state?: string
}

export async function githubOperationsList(
  repo: string,
  kind: 'pulls' | 'issues',
  page: number,
  token: string,
) {
  const result = await githubGet(
    `${repo}/${kind}?state=open&per_page=25&page=${page}`,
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
    }))
  return {
    repo,
    kind,
    page,
    rows,
    more: result.more,
    fetchedAt: result.fetchedAt,
  }
}

export async function githubOperationsPull(
  repo: string,
  number: number,
  token: string,
) {
  const result = await githubGet(`${repo}/pulls/${number}`, token)
  const row = result.body as GithubRow
  const headSha = row.head?.sha ?? ''
  if (!/^[a-f0-9]{40}$/i.test(headSha)) throw new Error('Invalid GitHub head.')
  const [runs, status] = await Promise.all([
    githubGet(
      `${repo}/commits/${headSha}/check-runs?per_page=100&filter=latest`,
      token,
    ),
    githubGet(`${repo}/commits/${headSha}/status?per_page=100`, token),
  ])
  const { checks, complete } = headCheckEvidence(
    headSha,
    runs.body,
    status.body,
    runs.more || status.more,
  )

  const readiness = pullReadiness({
    draft: row.draft === true,
    mergeable: row.mergeable ?? null,
    mergeableState: row.mergeable_state ?? 'unknown',
    headSha,
    checks,
    complete,
    requiredChecks: null,
    review: 'unknown',
  })
  return {
    repo,
    number: row.number,
    title: row.title,
    updatedAt: row.updated_at,
    createdAt: row.created_at ?? null,
    author: row.user?.login ?? null,
    baseRef: row.base?.ref ?? null,
    headSha,
    checksComplete: complete,
    mergeable: row.mergeable ?? null,
    mergeableState: row.mergeable_state ?? 'unknown',
    readiness,
    checks,
    protectionVerified: false,
    fetchedAt: result.fetchedAt,
    checksFetchedAt: runs.fetchedAt,
    statusesFetchedAt: status.fetchedAt,
  }
}
