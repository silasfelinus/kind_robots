import { defineEventHandler, getQuery, setResponseHeader } from 'h3'
import { requireAdminApiUser } from '../../utils/authGuard'
import { conductorGithubToken } from '../../utils/conductor-github'
import {
  githubOperationsAllowlist,
  githubOperationsPage,
  githubOperationsRepo,
} from '../../utils/serendipityGithubReadiness'
import {
  githubOperationsIssue,
  githubOperationsLabels,
  githubOperationsList,
  githubOperationsPull,
  type IssueFilters,
} from '../../utils/serendipityGithubOperations'
import { errorHandler } from '../../utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    const allowlist = githubOperationsAllowlist(
      process.env.SERENDIPITY_GITHUB_REPOSITORIES ?? '',
    )
    const token = conductorGithubToken()
    if (!allowlist.length || !token)
      return {
        success: true,
        data: { state: 'unconfigured', repositories: [] },
      }

    const query = getQuery(event)
    if (query.repo === undefined)
      return {
        success: true,
        data: { state: 'configured', repositories: allowlist },
      }

    const repo = githubOperationsRepo(query.repo, allowlist)
    if (!repo) {
      event.node.res.statusCode = 403
      return { success: false, message: 'Repository not allowed.' }
    }

    const detail = query.pull ?? query.issue
    if (detail !== undefined) {
      if (
        (query.pull !== undefined && query.issue !== undefined) ||
        typeof detail !== 'string' ||
        !/^[1-9]\d{0,9}$/.test(detail)
      ) {
        event.node.res.statusCode = 400
        return { success: false, message: 'Invalid GitHub item number.' }
      }
      return {
        success: true,
        data:
          query.pull !== undefined
            ? await githubOperationsPull(repo, Number(detail), token)
            : await githubOperationsIssue(repo, Number(detail), token),
      }
    }

    const kind = query.kind ?? 'pulls'
    if (kind === 'labels')
      return { success: true, data: await githubOperationsLabels(repo, token) }

    const page = githubOperationsPage(query.page)
    const filters = issueFilters(query.labels, query.assignee)
    if (
      page === null ||
      filters === null ||
      (kind !== 'pulls' && kind !== 'issues')
    ) {
      event.node.res.statusCode = 400
      return { success: false, message: 'Invalid GitHub operations query.' }
    }

    return {
      success: true,
      data: await githubOperationsList(repo, kind, page, token, filters),
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'GitHub operations unavailable.' }
  }
})

function issueFilters(labels: unknown, assignee: unknown): IssueFilters | null {
  if (labels !== undefined && typeof labels !== 'string') return null
  if (assignee !== undefined && typeof assignee !== 'string') return null
  const names = (labels ?? '')
    .split(',')
    .map((label) => label.trim())
    .filter(Boolean)
  if (
    names.length > 5 ||
    names.some((label) => label.length > 100 || /[\u0000-\u001f]/.test(label))
  )
    return null
  if (
    assignee !== undefined &&
    assignee !== '' &&
    !['none', '*'].includes(assignee) &&
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(assignee)
  )
    return null
  return { labels: names, assignee: assignee || null }
}
