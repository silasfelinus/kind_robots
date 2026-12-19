import { createHash } from 'node:crypto'
import {
  forgetGithubCache,
  githubCoolingDown,
  noteGithubRateLimit,
} from './serendipityGithubOperations'

export type GithubWriteResult = {
  ok: boolean
  status: number
  body: unknown
  at: string
}

const shaPattern = /^[a-f0-9]{40}$/i
const numberPattern = /^[1-9]\d{0,9}$/

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

export async function githubWrite(
  repo: string,
  method: 'PUT' | 'PATCH' | 'POST',
  path: string,
  token: string,
  payload: Record<string, unknown>,
): Promise<GithubWriteResult> {
  if (githubCoolingDown())
    throw new Error('GitHub operations temporarily unavailable.')
  try {
    const response = await fetch(`https://api.github.com/repos/${path}`, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify(payload),
    })
    noteGithubRateLimit(response)
    const body = await response.json().catch(() => ({}))
    return {
      ok: response.ok,
      status: response.status,
      body,
      at: new Date().toISOString(),
    }
  } finally {
    forgetGithubCache(repo)
  }
}

export async function githubGraphql(
  repo: string,
  query: string,
  variables: Record<string, unknown>,
  token: string,
): Promise<GithubWriteResult> {
  if (githubCoolingDown())
    throw new Error('GitHub operations temporarily unavailable.')
  try {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    })
    noteGithubRateLimit(response)
    const body = object(await response.json().catch(() => ({})))
    const errors = Array.isArray(body.errors) ? body.errors : []
    return {
      ok: response.ok && errors.length === 0,
      status: response.status,
      body,
      at: new Date().toISOString(),
    }
  } finally {
    forgetGithubCache(repo)
  }
}

export function githubMessage(result: GithubWriteResult): string {
  const body = object(result.body)
  if (typeof body.message === 'string' && body.message.trim())
    return body.message.trim().slice(0, 300)
  const errors = Array.isArray(body.errors) ? body.errors : []
  const first = object(errors[0])
  if (typeof first.message === 'string') return first.message.slice(0, 300)
  return `GitHub answered ${result.status}.`
}

export type MergeMode = 'merge' | 'auto'
export type MergeMethod = 'squash' | 'merge' | 'rebase'

export type MergeRequest = {
  repo: string
  pull: number
  expectedHeadSha: string
  mode: MergeMode
}

export function parseMergeRequest(body: unknown): Omit<MergeRequest, 'repo'> & {
  repo: unknown
} {
  const value = object(body)
  const pull = value.pull
  if (
    Object.keys(value).some(
      (key) =>
        !['repo', 'pull', 'expectedHeadSha', 'mode', 'confirmed'].includes(key),
    ) ||
    value.confirmed !== true ||
    typeof pull !== 'number' ||
    !numberPattern.test(String(pull)) ||
    typeof value.expectedHeadSha !== 'string' ||
    !shaPattern.test(value.expectedHeadSha) ||
    (value.mode !== 'merge' && value.mode !== 'auto')
  )
    throw new Error('Confirm a merge request with its exact head.')
  return {
    repo: value.repo,
    pull,
    expectedHeadSha: value.expectedHeadSha.toLowerCase(),
    mode: value.mode,
  }
}

export type MergeEvidence = {
  headSha: string
  readiness: string
  protectionVerified: boolean
  requiredChecks: readonly unknown[] | null
  mergeQueueRequired: boolean
  linearHistoryRequired: boolean
  autoMergeEnabled: boolean
  mergeableState: string
}

export type MergeSettings = {
  squash: boolean
  merge: boolean
  rebase: boolean
  autoMerge: boolean
}

export function mergeMethodFor(
  settings: MergeSettings,
  linearHistory: boolean,
): MergeMethod | null {
  if (settings.squash) return 'squash'
  if (settings.rebase) return 'rebase'
  if (settings.merge && !linearHistory) return 'merge'
  return null
}

export function mergeDecision(
  request: Pick<MergeRequest, 'expectedHeadSha' | 'mode'>,
  evidence: MergeEvidence,
  settings: MergeSettings,
): { allowed: true; method: MergeMethod } | { allowed: false; reason: string } {
  if (evidence.headSha.toLowerCase() !== request.expectedHeadSha)
    return {
      allowed: false,
      reason: 'The pull request has a newer head. Review it again first.',
    }
  if (!evidence.protectionVerified || evidence.requiredChecks === null)
    return {
      allowed: false,
      reason: 'Branch protection could not be verified, so nothing was sent.',
    }
  if (evidence.mergeQueueRequired)
    return {
      allowed: false,
      reason: 'This branch uses a merge queue. Queue it on GitHub instead.',
    }
  const method = mergeMethodFor(settings, evidence.linearHistoryRequired)
  if (!method)
    return {
      allowed: false,
      reason: 'No merge method this repository allows is supported here.',
    }
  if (request.mode === 'merge') {
    if (evidence.readiness !== 'ready')
      return {
        allowed: false,
        reason: `Not ready to merge (${evidence.readiness}).`,
      }
    return { allowed: true, method }
  }
  if (evidence.autoMergeEnabled)
    return { allowed: false, reason: 'Auto-merge is already on.' }
  if (!settings.autoMerge)
    return {
      allowed: false,
      reason: 'This repository does not allow auto-merge.',
    }
  if (!evidence.requiredChecks.length)
    return {
      allowed: false,
      reason: 'Auto-merge needs at least one required check on the branch.',
    }
  if (evidence.readiness === 'ready')
    return {
      allowed: false,
      reason: 'Already ready. Merge it now with the exact head instead.',
    }
  if (evidence.readiness !== 'pending')
    return {
      allowed: false,
      reason: `Auto-merge is only offered while checks or reviews are pending (${evidence.readiness}).`,
    }
  return { allowed: true, method }
}

export const ENABLE_AUTO_MERGE = `mutation EnableAutoMerge($id: ID!, $method: PullRequestMergeMethod!, $head: GitObjectID!) {
  enablePullRequestAutoMerge(input: { pullRequestId: $id, mergeMethod: $method, expectedHeadOid: $head }) {
    pullRequest { number autoMergeRequest { enabledAt mergeMethod } }
  }
}`

export type DelegationRequest = {
  repo: unknown
  pull: number
  expectedHeadSha: string
  notes: string
  priority: 'HIGH' | 'NORMAL' | 'LOW'
}

export function parseDelegationRequest(body: unknown): DelegationRequest {
  const value = object(body)
  const pull = value.pull
  const notes = value.notes ?? ''
  const priority = value.priority ?? 'NORMAL'
  if (
    Object.keys(value).some(
      (key) =>
        ![
          'repo',
          'pull',
          'expectedHeadSha',
          'notes',
          'priority',
          'confirmed',
        ].includes(key),
    ) ||
    value.confirmed !== true ||
    typeof pull !== 'number' ||
    !numberPattern.test(String(pull)) ||
    typeof value.expectedHeadSha !== 'string' ||
    !shaPattern.test(value.expectedHeadSha) ||
    typeof notes !== 'string' ||
    notes.length > 1500 ||
    !['HIGH', 'NORMAL', 'LOW'].includes(String(priority))
  )
    throw new Error('Confirm a fix request with its exact head.')
  return {
    repo: value.repo,
    pull,
    expectedHeadSha: value.expectedHeadSha.toLowerCase(),
    notes: notes.trim(),
    priority: priority as DelegationRequest['priority'],
  }
}

export function delegationKey(repo: string, pull: number, headSha: string) {
  const digest = createHash('sha256')
    .update(`${repo.toLowerCase()}#${pull}@${headSha.toLowerCase()}`)
    .digest('hex')
  return `serendipity:github:${digest}`
}

export type DelegationEvidence = {
  repo: string
  number: number
  title: string
  headSha: string
  baseRef: string
  readiness: string
  mergeableState: string
  checks: readonly {
    name: string
    status: string
    conclusion: string | null
  }[]
  review: { changesRequested: number }
}

const failed = new Set([
  'failure',
  'cancelled',
  'timed_out',
  'action_required',
  'startup_failure',
  'stale',
])

export function delegationProblems(evidence: DelegationEvidence) {
  const failingChecks = [
    ...new Set(
      evidence.checks
        .filter(
          (check) =>
            check.status === 'completed' && failed.has(check.conclusion ?? ''),
        )
        .map((check) => check.name),
    ),
  ].slice(0, 20)
  const conflict =
    evidence.readiness === 'conflict' || evidence.mergeableState === 'dirty'
  const behind = evidence.mergeableState === 'behind'
  const changesRequested = evidence.review.changesRequested > 0
  return { failingChecks, conflict, behind, changesRequested }
}

export function delegationTodo(
  evidence: DelegationEvidence,
  notes: string,
  requester: string,
) {
  const problems = delegationProblems(evidence)
  const url = `https://github.com/${evidence.repo}/pull/${evidence.number}`
  const goals: string[] = []
  if (problems.failingChecks.length)
    goals.push(
      `make these failing checks pass: ${problems.failingChecks.join(', ')}`,
    )
  if (problems.conflict)
    goals.push(`resolve the merge conflict with ${evidence.baseRef}`)
  if (problems.behind)
    goals.push(`bring the branch up to date with ${evidence.baseRef}`)
  if (problems.changesRequested)
    goals.push('address the requested review changes')
  const outcome = goals.length
    ? `Fix the PR so it can merge: ${goals.join('; ')}.`
    : 'Diagnose why this PR is not ready to merge and fix it on its own branch.'
  const title =
    `Fix ${evidence.repo}#${evidence.number}: ${evidence.title}`.slice(0, 512)
  const description = [
    `Delegated from Serendipity Operations by ${requester}.`,
    `Repository: ${evidence.repo}`,
    `Pull request: #${evidence.number} ${url}`,
    `Head SHA at delegation: ${evidence.headSha}`,
    `Base branch: ${evidence.baseRef}`,
    `Readiness at delegation: ${evidence.readiness} (${evidence.mergeableState})`,
    `Failing checks: ${problems.failingChecks.join(', ') || 'none recorded'}`,
    `Conflict: ${problems.conflict ? 'yes' : 'no'}`,
    '',
    `Desired outcome: ${outcome}`,
    'Push fixes to the existing PR branch. Never force-push, bypass protection or merge without green required checks. If the head has moved past the SHA above, re-check before acting.',
    notes ? `\nOwner notes: ${notes}` : '',
  ]
    .filter((line, index, lines) => line !== '' || lines[index + 1] !== '')
    .join('\n')
    .slice(0, 4000)
  return { title, description, problems }
}

export function delegationHash(title: string, description: string) {
  return createHash('sha256').update(`${title}\n${description}`).digest('hex')
}

export type IssueChange = {
  repo: unknown
  issue: number
  expectedUpdatedAt: string
  title?: string
  body?: string
  labels?: string[]
  state?: 'open' | 'closed'
  stateReason?: 'completed' | 'not_planned' | 'reopened'
}

export function parseIssueChange(body: unknown): IssueChange {
  const value = object(body)
  const allowed = [
    'repo',
    'issue',
    'expectedUpdatedAt',
    'title',
    'body',
    'labels',
    'state',
    'stateReason',
    'confirmed',
  ]
  const fail = () => {
    throw new Error('Invalid issue change.')
  }
  if (
    Object.keys(value).some((key) => !allowed.includes(key)) ||
    value.confirmed !== true ||
    typeof value.issue !== 'number' ||
    !numberPattern.test(String(value.issue)) ||
    typeof value.expectedUpdatedAt !== 'string' ||
    Number.isNaN(Date.parse(value.expectedUpdatedAt))
  )
    fail()
  const change: IssueChange = {
    repo: value.repo,
    issue: value.issue as number,
    expectedUpdatedAt: value.expectedUpdatedAt as string,
  }
  if (value.title !== undefined) {
    if (typeof value.title !== 'string') fail()
    const title = (value.title as string).trim()
    if (!title || title.length > 256) fail()
    change.title = title
  }
  if (value.body !== undefined) {
    if (typeof value.body !== 'string' || value.body.length > 60000) fail()
    change.body = value.body as string
  }
  if (value.labels !== undefined) {
    if (
      !Array.isArray(value.labels) ||
      value.labels.length > 30 ||
      value.labels.some(
        (label) =>
          typeof label !== 'string' || !label.trim() || label.length > 100,
      )
    )
      fail()
    change.labels = [
      ...new Set((value.labels as string[]).map((label) => label.trim())),
    ]
  }
  if (value.state !== undefined) {
    if (value.state === 'closed') {
      if (
        value.stateReason !== 'completed' &&
        value.stateReason !== 'not_planned'
      )
        fail()
      change.state = 'closed'
      change.stateReason = value.stateReason as 'completed' | 'not_planned'
    } else if (value.state === 'open') {
      if (value.stateReason !== undefined && value.stateReason !== 'reopened')
        fail()
      change.state = 'open'
      change.stateReason = 'reopened'
    } else fail()
  } else if (value.stateReason !== undefined) fail()
  if (
    change.title === undefined &&
    change.body === undefined &&
    change.labels === undefined &&
    change.state === undefined
  )
    fail()
  return change
}

export function issueChangeConflict(
  change: Pick<IssueChange, 'expectedUpdatedAt' | 'state'>,
  current: { updatedAt: string; state: string; locked: boolean },
): string | null {
  if (Date.parse(current.updatedAt) !== Date.parse(change.expectedUpdatedAt))
    return 'The issue changed on GitHub since you opened it. Review the latest version first.'
  if (current.locked) return 'This issue is locked on GitHub.'
  if (change.state === 'closed' && current.state !== 'open')
    return 'The issue is already closed.'
  if (change.state === 'open' && current.state !== 'closed')
    return 'The issue is already open.'
  return null
}

export function issuePatch(change: IssueChange) {
  const patch: Record<string, unknown> = {}
  if (change.title !== undefined) patch.title = change.title
  if (change.body !== undefined) patch.body = change.body
  if (change.labels !== undefined) patch.labels = change.labels
  if (change.state !== undefined) {
    patch.state = change.state
    patch.state_reason = change.stateReason
  }
  return patch
}
