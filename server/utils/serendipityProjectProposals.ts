import { createHash } from 'node:crypto'
import type { ProjectProposalRequest } from '@/utils/serendipityProjectProposal'

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

function safeMarkup(value: string) {
  return value.replace(/[<>&]/g, (character) => {
    if (character === '<') return '&lt;'
    if (character === '>') return '&gt;'
    return '&amp;'
  })
}

export function makeProjectProposal(
  input: ProjectProposalRequest,
  accountId: number,
) {
  const receiptKey = digest(`${accountId}:${input.requestId}`).slice(0, 24)
  const fingerprint =
    '<!-- serendipity-request: ' + digest(JSON.stringify(input)) + ' -->'
  const path = `pitches/${input.day}-serendipity-${receiptKey}.md`
  const suggestedOwner = input.proposedOwner
    ? `  Proposed owner (not assigned): ${safeMarkup(input.proposedOwner)}`
    : ''
  const content = [
    `# Pitch: ${safeMarkup(input.title)}`,
    `date: ${input.day}`,
    `project-target: ${input.target}`,
    'status: awaiting-silas',
    fingerprint,
    '',
    '## The idea',
    '  ' + safeMarkup(input.summary),
    '',
    "## Why it's worth doing",
    '  Owner review requested from Serendipity; no task, permission or assignment is active.',
    '',
    '## Rough effort',
    'medium',
    '',
    '## Suggested first task',
    input.firstTask
      ? '  ' + safeMarkup(input.firstTask)
      : '  To be scoped during review.',
    ...(suggestedOwner ? [suggestedOwner] : []),
    '',
  ].join('\n')
  return { path, content, fingerprint }
}

export function sameProjectProposal(content: string, fingerprint: string) {
  return content.split('\n').includes(fingerprint)
}

export function validNewProposalDay(day: string, now: Date) {
  const date = Date.parse(day + 'T00:00:00Z')
  const today = Date.parse(now.toISOString().slice(0, 10) + 'T00:00:00Z')
  return date === today || date === today - 86_400_000
}

export class ProposalRejected extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message)
  }
}

type ProposalDestination = {
  read: (path: string) => Promise<{ content: string } | null>
  write: (path: string, content: string) => Promise<void>
  confirmedPublic: () => Promise<boolean>
}

export async function submitReviewedProjectProposal(
  destination: ProposalDestination,
  input: ProjectProposalRequest,
  accountId: number,
  now: Date,
) {
  const { path, content, fingerprint } = makeProjectProposal(input, accountId)
  const recover = (existing: string) => {
    if (!sameProjectProposal(existing, fingerprint))
      throw new ProposalRejected(
        409,
        'This request already belongs to a different proposal.',
      )
    return { path, deduplicated: true }
  }
  const existing = await destination.read(path)
  if (existing) return recover(existing.content)
  if (!validNewProposalDay(input.day, now))
    throw new ProposalRejected(
      400,
      'The draft has expired. Review a fresh one.',
    )
  if (
    input.target !== 'new' &&
    !(await destination.read(`projects/${input.target}/roadmap.yaml`))
  )
    throw new ProposalRejected(
      404,
      'No Conductor roadmap matches that project slug.',
    )
  if (!(await destination.confirmedPublic()))
    throw new ProposalRejected(
      503,
      'The public destination could not be verified.',
    )

  try {
    await destination.write(path, content)
  } catch (error) {
    const raced = await destination.read(path)
    if (raced) return recover(raced.content)
    throw error
  }
  return { path, deduplicated: false }
}
