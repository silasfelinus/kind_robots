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
  githubOperationsList,
  githubOperationsPull,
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

    const page = githubOperationsPage(query.page)
    const kind = query.kind ?? 'pulls'
    if (page === null || (kind !== 'pulls' && kind !== 'issues')) {
      event.node.res.statusCode = 400
      return { success: false, message: 'Invalid GitHub operations query.' }
    }

    return {
      success: true,
      data: await githubOperationsList(repo, kind, page, token),
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'GitHub operations unavailable.' }
  }
})
