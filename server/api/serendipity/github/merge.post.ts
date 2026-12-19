import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '../../../utils/error'
import { requireGithubActionContext } from '../../../utils/serendipityGithubGuard'
import {
  githubOperationsPull,
  githubRepoMergeSettings,
} from '../../../utils/serendipityGithubOperations'
import {
  ENABLE_AUTO_MERGE,
  githubGraphql,
  githubMessage,
  githubWrite,
  mergeDecision,
  parseMergeRequest,
} from '../../../utils/serendipityGithubActions'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    let request: ReturnType<typeof parseMergeRequest>
    try {
      request = parseMergeRequest(await readBody(event))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Confirm a merge request with its exact head.',
      })
    }
    const { auth, repo, token } = await requireGithubActionContext(
      event,
      request.repo,
    )
    const [pull, settings] = await Promise.all([
      githubOperationsPull(repo, request.pull, token, true),
      githubRepoMergeSettings(repo, token),
    ])
    const decision = mergeDecision(request, pull, settings)
    const base = {
      repo,
      pull: pull.number,
      mode: request.mode,
      headSha: pull.headSha,
      readiness: pull.readiness,
      requestedBy: auth.user.username,
    }
    if (!decision.allowed) {
      event.node.res.statusCode = 409
      return {
        success: false,
        message: decision.reason,
        data: { ...base, sent: false },
      }
    }

    if (request.mode === 'merge') {
      const result = await githubWrite(
        repo,
        'PUT',
        `${repo}/pulls/${pull.number}/merge`,
        token,
        { sha: request.expectedHeadSha, merge_method: decision.method },
      )
      const body =
        result.body && typeof result.body === 'object'
          ? (result.body as Record<string, unknown>)
          : {}
      const merged = result.ok && body.merged === true
      console.info(
        `[serendipity-github] merge ${repo}#${pull.number} ${request.expectedHeadSha} by ${auth.user.id}: ${result.status}`,
      )
      if (!merged) event.node.res.statusCode = result.ok ? 502 : 409
      return {
        success: merged,
        message: merged ? 'Merged on GitHub.' : githubMessage(result),
        data: {
          ...base,
          sent: true,
          method: decision.method,
          githubStatus: result.status,
          merged,
          mergeSha: typeof body.sha === 'string' ? body.sha : null,
          at: result.at,
        },
      }
    }

    if (!pull.nodeId)
      throw createError({ statusCode: 502, message: 'Missing pull identity.' })
    const result = await githubGraphql(
      repo,
      ENABLE_AUTO_MERGE,
      {
        id: pull.nodeId,
        method: decision.method.toUpperCase(),
        head: request.expectedHeadSha,
      },
      token,
    )
    const data =
      result.body && typeof result.body === 'object'
        ? ((result.body as Record<string, unknown>).data as
            Record<string, unknown> | undefined)
        : undefined
    const enrolled =
      result.ok &&
      Boolean(
        (
          (data?.enablePullRequestAutoMerge as Record<string, unknown>)
            ?.pullRequest as Record<string, unknown>
        )?.autoMergeRequest,
      )
    console.info(
      `[serendipity-github] auto-merge ${repo}#${pull.number} ${request.expectedHeadSha} by ${auth.user.id}: ${result.status}`,
    )
    if (!enrolled) event.node.res.statusCode = 409
    return {
      success: enrolled,
      message: enrolled
        ? 'Auto-merge is on. GitHub merges it once every required check and review passes.'
        : githubMessage(result),
      data: {
        ...base,
        sent: true,
        method: decision.method,
        githubStatus: result.status,
        autoMergeEnabled: enrolled,
        at: result.at,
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
          : 'Merge request not confirmed. Refresh before trying again.',
    }
  }
})
