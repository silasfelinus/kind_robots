import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import { requireGithubActionContext } from '@/server/utils/serendipityGithubGuard'
import {
  githubOperationsIssue,
  isRoadmapIssue,
} from '@/server/utils/serendipityGithubOperations'
import {
  githubMessage,
  githubWrite,
  issueChangeConflict,
  issuePatch,
  parseIssueChange,
} from '@/server/utils/serendipityGithubActions'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    let change: ReturnType<typeof parseIssueChange>
    try {
      change = parseIssueChange(await readBody(event))
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid issue change.' })
    }
    const { auth, repo, token } = await requireGithubActionContext(
      event,
      change.repo,
    )
    const current = await githubOperationsIssue(repo, change.issue, token, true)
    if (current.roadmap) {
      event.node.res.statusCode = 409
      return {
        success: false,
        message:
          'This is a master roadmap issue. Conductor owns it, so it stays read-only here.',
        data: { issue: current },
      }
    }
    const conflict = issueChangeConflict(change, current)
    if (conflict) {
      event.node.res.statusCode = 409
      return { success: false, message: conflict, data: { issue: current } }
    }
    if (isRoadmapIssue(change.title ?? '', change.labels ?? []))
      throw createError({
        statusCode: 400,
        message: 'Only Conductor creates master roadmap issues.',
      })

    const result = await githubWrite(
      repo,
      'PATCH',
      `${repo}/issues/${current.number}`,
      token,
      issuePatch(change),
    )
    console.info(
      `[serendipity-github] issue ${repo}#${current.number} by ${auth.user.id}: ${result.status}`,
    )
    const updated = result.ok
      ? await githubOperationsIssue(repo, current.number, token, true).catch(
          () => null,
        )
      : null
    if (!result.ok) event.node.res.statusCode = result.status >= 500 ? 502 : 409
    return {
      success: result.ok,
      message: result.ok ? 'Saved on GitHub.' : githubMessage(result),
      data: {
        repo,
        issue: updated,
        githubStatus: result.status,
        at: result.at,
        conductorTasks: current.conductorTasks,
      },
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message:
        handled.statusCode && handled.statusCode < 500
          ? handled.message
          : 'Issue change not confirmed. Refresh before trying again.',
    }
  }
})
