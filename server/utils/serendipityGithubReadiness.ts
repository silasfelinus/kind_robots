export type PullReadiness =
  'draft' | 'conflict' | 'pending' | 'failed' | 'ready' | 'unknown'

export type HeadCheck = {
  name: string
  headSha: string
  status: string
  conclusion: string | null
}

export type PullEvidence = {
  draft: boolean
  mergeable: boolean | null
  mergeableState: string
  headSha: string
  checks: readonly HeadCheck[]
  complete: boolean
  requiredChecks: readonly string[] | null
  review: 'satisfied' | 'pending' | 'unknown'
}

const failureConclusions = new Set([
  'failure',
  'cancelled',
  'timed_out',
  'action_required',
  'startup_failure',
  'stale',
])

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
    !evidence.complete ||
    evidence.requiredChecks === null ||
    evidence.review !== 'satisfied' ||
    evidence.mergeable !== true ||
    evidence.mergeableState !== 'clean' ||
    !/^[a-f0-9]{40}$/i.test(evidence.headSha)
  )
    return 'unknown'

  for (const name of evidence.requiredChecks) {
    const matching = checks.filter((check) => check.name === name)
    if (
      !matching.length ||
      matching.some((check) => check.conclusion !== 'success')
    )
      return 'unknown'
  }
  return 'ready'
}

const repositoryPattern = /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i

export function githubOperationsAllowlist(value: string): string[] {
  return [
    ...new Set(
      value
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
    checks.push({
      name: row.name,
      headSha,
      status: row.status,
      conclusion: row.conclusion,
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
      })
    }
  }
  return { checks, complete: valid }
}
