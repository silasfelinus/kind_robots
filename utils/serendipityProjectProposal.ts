export type ProjectProposalDraft = {
  target: string
  title: string
  summary: string
  firstTask: string
  proposedOwner: string
}

export type ProjectProposalSubmission = ProjectProposalDraft & {
  requestId: string
  publicConfirmed: true
}

export type ProjectProposalRequest = ProjectProposalSubmission & { day: string }

export type ProjectProposalReceipt = {
  path: string
  deduplicated: boolean
}

const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const TARGET = /^[a-z][a-z0-9-]{0,59}$/

export function emptyProjectProposal(): ProjectProposalDraft {
  return {
    target: 'new',
    title: '',
    summary: '',
    firstTask: '',
    proposedOwner: '',
  }
}

function textField(value: unknown, max: number, required = true) {
  if (typeof value !== 'string' || value.length > max)
    throw new Error('A proposal field is invalid.')
  const line = value.trim().replace(/\s+/g, ' ')
  if (required && !line)
    throw new Error('Complete the required proposal fields.')
  return line
}

export function cleanProjectProposal(
  value: ProjectProposalDraft,
): ProjectProposalDraft {
  const target = textField(value.target, 60)
  if (!TARGET.test(target))
    throw new Error('Enter a valid Conductor project slug.')
  return {
    target,
    title: textField(value.title, 120),
    summary: textField(value.summary, 1200),
    firstTask: textField(value.firstTask, 600, target !== 'new'),
    proposedOwner: textField(value.proposedOwner, 80, false),
  }
}

export function readProjectProposal(input: unknown): ProjectProposalRequest {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Invalid proposal.')
  const body = input as ProjectProposalSubmission
  if (
    Object.keys(body).some(
      (key) =>
        ![
          'target',
          'title',
          'summary',
          'firstTask',
          'proposedOwner',
          'requestId',
          'publicConfirmed',
        ].includes(key),
    ) ||
    body.publicConfirmed !== true ||
    typeof body.requestId !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}:/.test(body.requestId) ||
    !UUID.test(body.requestId.slice(11))
  )
    throw new Error('Confirm the public proposal before submitting.')
  const day = body.requestId.slice(0, 10)
  const date = Date.parse(day + 'T00:00:00Z')
  if (
    !Number.isFinite(date) ||
    new Date(date).toISOString().slice(0, 10) !== day
  )
    throw new Error('Invalid submission date.')
  return {
    ...cleanProjectProposal(body),
    requestId: body.requestId.toLowerCase(),
    day,
    publicConfirmed: true,
  }
}

export function projectProposalIntent(text: string) {
  const prompt = text.trim().replace(/^serendipity\s*[:,]\s*/i, '')
  const task = /^propose (?:a )?task for ([a-z][a-z0-9-]{0,59}):\s*(.+)$/i.exec(
    prompt,
  )
  if (task?.[1] && task[2])
    return {
      target: task[1].toLowerCase(),
      title: task[2].trim().slice(0, 120),
    }
  const project = /^propose (?:a )?project(?:\s*:\s*|\s+)(.+)$/i.exec(prompt)
  return project?.[1]
    ? { target: 'new', title: project[1].trim().slice(0, 120) }
    : null
}

export function validProjectProposalReceipt(
  value: unknown,
  day: string,
): value is ProjectProposalReceipt {
  if (!value || typeof value !== 'object') return false
  const row = value as ProjectProposalReceipt
  return (
    typeof row.path === 'string' &&
    row.path.startsWith(`pitches/${day}-serendipity-`) &&
    /^pitches\/\d{4}-\d{2}-\d{2}-serendipity-[a-f0-9]{24}\.md$/.test(
      row.path,
    ) &&
    typeof row.deduplicated === 'boolean'
  )
}
