import { createError, type H3Event } from 'h3'
import { requireApiUser } from './authGuard'
import { conductorGithubToken } from './conductor-github'
import {
  githubOperationsAllowlist,
  githubOperationsRepo,
} from './serendipityGithubReadiness'

export async function requireGithubActionContext(
  event: H3Event,
  repoValue: unknown,
) {
  const auth = await requireApiUser(event)
  if (auth.kind !== 'jwt' || !auth.isAdmin)
    throw createError({
      statusCode: 403,
      message: 'A signed-in administrator session is required.',
    })
  const allowlist = githubOperationsAllowlist(
    process.env.SERENDIPITY_GITHUB_REPOSITORIES ?? '',
  )
  const token = conductorGithubToken()
  if (!allowlist.length || !token)
    throw createError({
      statusCode: 503,
      message: 'GitHub operations are not configured.',
    })
  const repo = githubOperationsRepo(repoValue, allowlist)
  if (!repo)
    throw createError({ statusCode: 403, message: 'Repository not allowed.' })
  return { auth, repo, token }
}
