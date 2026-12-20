import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { conductorGithubToken } from '~/server/utils/conductor-github'
import {
  latestWalkthroughAnswers,
  requireWalkthroughOwner,
} from '~/server/utils/holodeckWalkthrough'
import {
  ensureProjectLabel,
  kindRobotsGithub,
} from '~/server/utils/kindRobotsIssues'
import {
  parseWalkthroughReportRequest,
  walkthroughIssue,
} from '~/utils/holodeck/walkthrough'
import { errorHandler } from '~/server/utils/error'

class ReportRefused extends Error {
  readonly statusCode: number
  constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

// The owner sends their walkthrough results to the agents: one issue on the
// Kind Robots repository, labelled for the Serendipity roadmap, the same way
// admin screenshot feedback travels. Only ever on the owner's own request.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    let total: number
    try {
      total = parseWalkthroughReportRequest(await readBody(event)).total
    } catch {
      throw new ReportRefused(400, 'Invalid results request.')
    }
    const answers = await latestWalkthroughAnswers(owner.userId)
    if (!answers.length)
      throw new ReportRefused(400, 'There are no walkthrough answers yet.')
    const token = conductorGithubToken()
    if (!token)
      throw new ReportRefused(
        503,
        'GitHub write access is not configured on this Kind Robots server.',
      )
    const labels = await ensureProjectLabel(token, 'serendipity')
    const issue = walkthroughIssue(
      answers,
      total,
      new Date().toISOString().slice(0, 10),
      owner.username,
    )
    const response = await kindRobotsGithub('/issues', token, 'POST', {
      ...issue,
      labels,
    })
    if (!response.ok)
      throw createError({
        statusCode: 502,
        message: 'GitHub issue creation failed (' + response.status + ').',
      })
    const created = (await response.json()) as {
      number: number
      html_url: string
    }
    return {
      success: true,
      data: { number: created.number, url: created.html_url },
    }
  } catch (error) {
    if (error instanceof ReportRefused) {
      event.node.res.statusCode = error.statusCode
      return {
        success: false,
        message: error.message,
        statusCode: error.statusCode,
      }
    }
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Walkthrough results were not sent.',
      statusCode: event.node.res.statusCode,
    }
  }
})
