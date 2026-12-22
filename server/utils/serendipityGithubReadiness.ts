export type PullReadiness =
  'draft' | 'conflict' | 'pending' | 'failed' | 'ready' | 'unknown'

export type HeadCheck = {
  name: string
  headSha: string
  status: string
  conclusion: string | null
  appId: number | null
}

export type RequiredCheck = { name: string; appId: number | null }

export type ReviewState = 'satisfied' | 'pending' | 'unknown'

export type PullEvidence = {
  draft: boolean
  mergeable: boolean | null
  mergeableState: string
  headSha: string
  checks: readonly HeadCheck[]
  complete: boolean
  requiredChecks: readonly RequiredCheck[] | null
  review: ReviewState
}

const failureConclusions = new Set([
  'failure',
  'cancelled',
  'timed_out',
  'action_required',
  'startup_failure',
  'stale',
])

const passingConclusions = new Set(['success', 'neutral', 'skipped'])

function requiredCheckState(
  required: RequiredCheck,
  checks: readonly HeadCheck[],
): 'passed' | 'waiting' | 'failed' {
  const matching = checks.filter(
    (check) =>
      check.name === required.name &&
      (required.appId === null || check.appId === required.appId),
  )
  if (!matching.length) return 'waiting'
  if (matching.some((check) => check.status !== 'completed')) return 'waiting'
  return matching.every((check) =>
    passingConclusions.has(check.conclusion ?? ''),
  )
    ? 'passed'
    : 'failed'
}

export function pullReadiness(evidence: PullEvidence): PullReadiness {
  if (evidence.draft) return 'draft'
  if (evidence.mergeable === false || evidence.mergeableState === 'dirty')
    return 'conflict'
  const checks = evidence.checks.filter(
    (check) => check.headSha === evidence.headSha,
  )
  if (
    checks.some(
      (check) =>
        check.status === 'completed' &&
        failureConclusions.has(check.conclusion ?? ''),
    )
  )
    return 'failed'
  if (
    checks.some((check) => check.status !== 'completed') ||
    evidence.review === 'pending' ||
    ['behind', 'blocked'].includes(evidence.mergeableState)
  )
    return 'pending'
  if (
    evidence.requiredChecks?.some(
      (required) => requiredCheckState(required, checks) === 'failed',
    )
  )
    return 'failed'
  if (
    evidence.requiredChecks?.some(
      (required) => requiredCheckState(required, checks) === 'waiting',
    )
  )
    return 'pending'
  if (
    !evidence.complete ||
    evidence.requiredChecks === null ||
    evidence.review !== 'satisfied' ||
    evidence.mergeable !== true ||
    evidence.mergeableState !== 'clean' ||
    !/^[a-f0-9]{40}$/i.test(evidence.headSha)
  )
    return 'unknown'
  return 'ready'
}

const repositoryPattern = /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i

// The owner's own project repositories, used until the server names others in
// SERENDIPITY_GITHUB_REPOSITORIES.
export const DEFAULT_GITHUB_REPOSITORIES =
  'silasfelinus/kind_robots,silasfelinus/conductor,silasfelinus/holodeck'

export function githubOperationsAllowlist(value: string | undefined): string[] {
  return [
    ...new Set(
      (value?.trim() || DEFAULT_GITHUB_REPOSITORIES)
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .filter(
          (entry) =>
            repositoryPattern.test(entry) &&
            !['.', '..'].includes(entry.split('/')[1] ?? ''),
        ),
    ),
  ].slice(0, 32)
}

export function githubOperationsRepo(
  value: unknown,
  allowlist: readonly string[],
): string | null {
  if (typeof value !== 'string' || !repositoryPattern.test(value)) return null
  const repo = value.toLowerCase()
  return allowlist.includes(repo) ? repo : null
}

export function githubOperationsPage(value: unknown): number | null {
  if (value === undefined) return 1
  if (typeof value !== 'string' || !/^\d{1,3}$/.test(value)) return null
  const page = Number(value)
  return page >= 1 && page <= 100 ? page : null
}

export function headCheckEvidence(
  headSha: string,
  runBody: unknown,
  statusBody: unknown,
  more: boolean,
): { checks: HeadCheck[]; complete: boolean } {
  const object = (value: unknown): Record<string, unknown> =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {}
  const runs = object(runBody)
  const statuses = object(statusBody)
  const checks: HeadCheck[] = []
  let valid = !more && /^[a-f0-9]{40}$/i.test(headSha)
  const runRows = Array.isArray(runs.check_runs) ? runs.check_runs : []
  const statusRows = Array.isArray(statuses.statuses) ? statuses.statuses : []
  if (
    !Array.isArray(runs.check_runs) ||
    runs.total_count !== runRows.length ||
    runRows.length > 100 ||
    !Array.isArray(statuses.statuses) ||
    statuses.total_count !== statusRows.length ||
    statusRows.length > 100 ||
    statuses.sha !== headSha
  )
    valid = false
  for (const value of runRows.slice(0, 100)) {
    const row = object(value)
    if (
      row.head_sha !== headSha ||
      typeof row.name !== 'string' ||
      !row.name.trim() ||
      typeof row.status !== 'string' ||
      (row.conclusion !== null && typeof row.conclusion !== 'string')
    ) {
      valid = false
      continue
    }
    const app = object(row.app)
    checks.push({
      name: row.name,
      headSha,
      status: row.status,
      conclusion: row.conclusion,
      appId: typeof app.id === 'number' ? app.id : null,
    })
  }
  const seen = new Set<string>()
  if (statuses.sha === headSha) {
    for (const value of statusRows.slice(0, 100)) {
      const row = object(value)
      if (
        typeof row.context !== 'string' ||
        !row.context.trim() ||
        seen.has(row.context) ||
        !['pending', 'success', 'failure', 'error'].includes(String(row.state))
      ) {
        valid = false
        continue
      }
      seen.add(row.context)
      checks.push({
        name: row.context,
        headSha,
        status: row.state === 'pending' ? 'pending' : 'completed',
        conclusion:
          row.state === 'pending'
            ? null
            : row.state === 'success'
              ? 'success'
              : 'failure',
        appId: null,
      })
    }
  }
  return { checks, complete: valid }
}

export type BranchRequirements = {
  verified: boolean
  requiredChecks: RequiredCheck[] | null
  requiredApprovals: number | null
  dismissStaleApprovals: boolean
  mergeQueue: boolean
  linearHistory: boolean
  strictChecks: boolean
}

const ignoredRuleTypes = new Set(['creation', 'deletion', 'non_fast_forward'])

export function branchRequirements(
  rulesBody: unknown,
  rulesMore: boolean,
  protection: { status: number; body: unknown },
): BranchRequirements {
  const record = (value: unknown): Record<string, unknown> =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {}
  const result: BranchRequirements = {
    verified: Array.isArray(rulesBody) && !rulesMore,
    requiredChecks: [],
    requiredApprovals: 0,
    dismissStaleApprovals: false,
    mergeQueue: false,
    linearHistory: false,
    strictChecks: false,
  }
  const checks = new Map<string, RequiredCheck>()
  const addCheck = (name: unknown, appId: unknown) => {
    if (typeof name !== 'string' || !name.trim()) {
      result.verified = false
      return
    }
    const id = typeof appId === 'number' ? appId : null
    checks.set(`${name}\u0000${id ?? ''}`, { name, appId: id })
  }
  const requireApprovals = (count: unknown) => {
    if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
      result.verified = false
      return
    }
    result.requiredApprovals = Math.max(result.requiredApprovals ?? 0, count)
  }

  for (const value of Array.isArray(rulesBody) ? rulesBody : []) {
    const rule = record(value)
    const parameters = record(rule.parameters)
    if (rule.type === 'required_status_checks') {
      const listed = parameters.required_status_checks
      if (!Array.isArray(listed)) result.verified = false
      for (const entry of Array.isArray(listed) ? listed : []) {
        const check = record(entry)
        addCheck(check.context, check.integration_id)
      }
      if (parameters.strict_required_status_checks_policy === true)
        result.strictChecks = true
    } else if (rule.type === 'pull_request') {
      requireApprovals(parameters.required_approving_review_count)
      if (
        parameters.require_code_owner_review === true ||
        parameters.require_last_push_approval === true
      )
        result.verified = false
      if (parameters.dismiss_stale_reviews_on_push === true)
        result.dismissStaleApprovals = true
    } else if (rule.type === 'merge_queue') {
      result.mergeQueue = true
    } else if (rule.type === 'required_linear_history') {
      result.linearHistory = true
    } else if (!ignoredRuleTypes.has(String(rule.type))) {
      result.verified = false
    }
  }

  const classic = record(protection.body)
  const classicAbsent =
    protection.status === 404 && classic.message === 'Branch not protected'
  if (protection.status === 200) {
    const statusChecks = record(classic.required_status_checks)
    if (classic.required_status_checks !== undefined) {
      if (Array.isArray(statusChecks.checks)) {
        for (const entry of statusChecks.checks) {
          const check = record(entry)
          addCheck(check.context, check.app_id)
        }
      } else if (Array.isArray(statusChecks.contexts)) {
        for (const context of statusChecks.contexts) addCheck(context, null)
      } else {
        result.verified = false
      }
      if (statusChecks.strict === true) result.strictChecks = true
    }
    if (classic.required_pull_request_reviews !== undefined) {
      const reviews = record(classic.required_pull_request_reviews)
      requireApprovals(reviews.required_approving_review_count ?? 0)
      if (
        reviews.require_code_owner_reviews === true ||
        reviews.require_last_push_approval === true
      )
        result.verified = false
      if (reviews.dismiss_stale_reviews === true)
        result.dismissStaleApprovals = true
    }
    if (record(classic.required_linear_history).enabled === true)
      result.linearHistory = true
    if (record(classic.required_signatures).enabled === true)
      result.verified = false
    if (record(classic.lock_branch).enabled === true) result.verified = false
  } else if (!classicAbsent) {
    result.verified = false
  }

  result.requiredChecks = [...checks.values()]
  if (!result.verified) {
    result.requiredChecks = null
    result.requiredApprovals = null
  }
  return result
}

export type ReviewSummary = {
  state: ReviewState
  approvals: number
  changesRequested: number
  reviewers: { login: string; state: string; onHead: boolean }[]
}

export function reviewEvidence(
  reviewsBody: unknown,
  more: boolean,
  headSha: string,
  requirements: Pick<
    BranchRequirements,
    'verified' | 'requiredApprovals' | 'dismissStaleApprovals'
  >,
): ReviewSummary {
  const latest = new Map<string, { state: string; onHead: boolean }>()
  let valid = Array.isArray(reviewsBody) && !more
  for (const value of Array.isArray(reviewsBody) ? reviewsBody : []) {
    const review =
      value && typeof value === 'object'
        ? (value as Record<string, unknown>)
        : {}
    const user =
      review.user && typeof review.user === 'object'
        ? (review.user as Record<string, unknown>)
        : {}
    const login = typeof user.login === 'string' ? user.login : ''
    const state = typeof review.state === 'string' ? review.state : ''
    if (!login || !state) {
      valid = false
      continue
    }
    if (state === 'COMMENTED' || state === 'PENDING') continue
    latest.set(login, { state, onHead: review.commit_id === headSha })
  }
  const reviewers = [...latest].map(([login, review]) => ({
    login,
    ...review,
  }))
  const approvals = reviewers.filter(
    (review) =>
      review.state === 'APPROVED' &&
      (!requirements.dismissStaleApprovals || review.onHead),
  ).length
  const changesRequested = reviewers.filter(
    (review) => review.state === 'CHANGES_REQUESTED',
  ).length
  let state: ReviewState = 'unknown'
  if (valid && changesRequested > 0) state = 'pending'
  else if (
    valid &&
    requirements.verified &&
    requirements.requiredApprovals !== null
  )
    state =
      approvals >= requirements.requiredApprovals ? 'satisfied' : 'pending'
  return { state, approvals, changesRequested, reviewers }
}
