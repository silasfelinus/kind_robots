// utils/holodeck/walkthrough.ts
//
// The Holodeck test walkthrough's Kind Robots half. The Holodeck owns the
// script (which steps exist and what each asks); Kind Robots keeps the owner's
// answers as an append-only log and the one step the owner is on right now,
// so the Serendipity page can show the panel and companion that step needs.
// Everything here is pure: validation, the latest-per-step reduction and the
// results issue text.

export const WALKTHROUGH_ID = 'serendipity-unlocks'
export const WALKTHROUGH_VERSION = 1

export const WALKTHROUGH_PANELS = [
  'chat',
  'voices',
  'media',
  'video',
  'settings',
  'queue',
  'commands',
  'feed',
  'effects',
  'art',
  'operations',
] as const
export type WalkthroughPanel = (typeof WALKTHROUGH_PANELS)[number]

export const WALKTHROUGH_VERDICTS = ['pass', 'problem', 'skip'] as const
export type WalkthroughVerdict = (typeof WALKTHROUGH_VERDICTS)[number]
export type WalkthroughDevice = 'xr' | 'desktop'
export type WalkthroughMode = 'standard' | 'mature'

export const WALKTHROUGH_STAGE_FRESH_MS = 30 * 60 * 1000
export const WALKTHROUGH_LATEST_LIMIT = 200
export const WALKTHROUGH_HISTORY_LIMIT = 500

export type WalkthroughAnswerInput = {
  scriptVersion: number
  stepId: string
  title: string
  verdict: WalkthroughVerdict
  choice: string | null
  note: string | null
  device: WalkthroughDevice
  build: string
}

export type WalkthroughAnswer = WalkthroughAnswerInput & { answeredAt: string }

export type WalkthroughStageInput = {
  stepId: string
  title: string
  instruction: string
  panel: WalkthroughPanel | null
  mode: WalkthroughMode | null
  voice: boolean
}

export type WalkthroughStage = WalkthroughStageInput & { at: string }

export type WalkthroughState = {
  walkthrough: typeof WALKTHROUGH_ID
  version: typeof WALKTHROUGH_VERSION
  answers: WalkthroughAnswer[]
  stage: WalkthroughStage | null
}

export type WalkthroughAnswerRow = {
  id: number
  userId: number
  scriptVersion: number
  stepId: string
  title: string
  verdict: string
  choice: string | null
  note: string | null
  device: string
  build: string
  createdAt: Date
}

const STEP_ID = /^[a-z][a-z0-9-]{0,63}$/
const BUILD = /^[A-Za-z0-9._-]{1,40}$/
// Control characters and bidirectional overrides never belong in a label.
// A note may also hold line breaks.
function unsafe(text: string, allowNewline: boolean): boolean {
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    if (allowNewline && code === 0x0a) continue
    if (
      code <= 0x1f ||
      (code >= 0x7f && code <= 0x9f) ||
      (code >= 0x202a && code <= 0x202e) ||
      (code >= 0x2066 && code <= 0x2069)
    )
      return true
  }
  return false
}

function record(value: unknown, keys: readonly string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid walkthrough request.')
  const row = value as Record<string, unknown>
  const present = Object.keys(row)
  if (
    present.length !== keys.length ||
    keys.some((key) => !Object.hasOwn(row, key))
  )
    throw new Error('Invalid walkthrough request.')
  return row
}

function line(value: unknown, limit: number): string {
  if (typeof value !== 'string') throw new Error('Invalid walkthrough text.')
  const text = value.trim()
  if (!text || text.length > limit || unsafe(text, false))
    throw new Error('Invalid walkthrough text.')
  return text
}

function walkthroughId(value: unknown) {
  if (value !== WALKTHROUGH_ID) throw new Error('Unknown walkthrough.')
}

function stepId(value: unknown): string {
  if (typeof value !== 'string' || !STEP_ID.test(value))
    throw new Error('Invalid walkthrough step.')
  return value
}

export function isWalkthroughPanel(value: unknown): value is WalkthroughPanel {
  return (
    typeof value === 'string' &&
    (WALKTHROUGH_PANELS as readonly string[]).includes(value)
  )
}

export function isWalkthroughVerdict(
  value: unknown,
): value is WalkthroughVerdict {
  return (
    typeof value === 'string' &&
    (WALKTHROUGH_VERDICTS as readonly string[]).includes(value)
  )
}

export function parseWalkthroughAnswer(value: unknown): WalkthroughAnswerInput {
  const row = record(value, [
    'walkthrough',
    'scriptVersion',
    'stepId',
    'title',
    'verdict',
    'choice',
    'note',
    'device',
    'build',
  ])
  walkthroughId(row.walkthrough)
  const version = row.scriptVersion
  if (
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    version > 9999
  )
    throw new Error('Invalid walkthrough script version.')
  if (!isWalkthroughVerdict(row.verdict))
    throw new Error('Invalid walkthrough verdict.')
  if (row.device !== 'xr' && row.device !== 'desktop')
    throw new Error('Invalid walkthrough device.')
  if (typeof row.build !== 'string' || !BUILD.test(row.build))
    throw new Error('Invalid walkthrough build.')
  let note: string | null = null
  if (row.note !== null) {
    if (typeof row.note !== 'string')
      throw new Error('Invalid walkthrough note.')
    note = row.note.replace(/\r\n?/g, '\n').trim()
    if (!note || note.length > 500 || unsafe(note, true))
      throw new Error('Invalid walkthrough note.')
  }
  return {
    scriptVersion: version,
    stepId: stepId(row.stepId),
    title: line(row.title, 120),
    verdict: row.verdict,
    choice: row.choice === null ? null : line(row.choice, 80),
    note,
    device: row.device,
    build: row.build,
  }
}

/** Null clears the stage. */
export function parseWalkthroughStage(
  value: unknown,
): WalkthroughStageInput | null {
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    (value as Record<string, unknown>).stepId === null
  ) {
    walkthroughId(record(value, ['walkthrough', 'stepId']).walkthrough)
    return null
  }
  const row = record(value, [
    'walkthrough',
    'stepId',
    'title',
    'instruction',
    'panel',
    'mode',
    'voice',
  ])
  walkthroughId(row.walkthrough)
  if (row.panel !== null && !isWalkthroughPanel(row.panel))
    throw new Error('Invalid walkthrough panel.')
  if (row.mode !== null && row.mode !== 'standard' && row.mode !== 'mature')
    throw new Error('Invalid walkthrough mode.')
  if (typeof row.voice !== 'boolean')
    throw new Error('Invalid walkthrough stage.')
  return {
    stepId: stepId(row.stepId),
    title: line(row.title, 120),
    instruction: line(row.instruction, 300),
    panel: row.panel,
    mode: row.mode,
    voice: row.voice,
  }
}

/** A stored stage that no longer parses reads as no stage. */
export function readWalkthroughStage(
  payload: string,
  at: Date,
): WalkthroughStage | null {
  try {
    const stage = parseWalkthroughStage({
      walkthrough: WALKTHROUGH_ID,
      ...(JSON.parse(payload) as object),
    })
    return stage ? { ...stage, at: at.toISOString() } : null
  } catch {
    return null
  }
}

export function parseWalkthroughStageResponse(
  value: unknown,
): WalkthroughStage | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const { at, ...rest } = value as Record<string, unknown>
  if (typeof at !== 'string' || !Number.isFinite(Date.parse(at))) return null
  try {
    const stage = parseWalkthroughStage({
      walkthrough: WALKTHROUGH_ID,
      ...rest,
    })
    return stage ? { ...stage, at } : null
  } catch {
    return null
  }
}

export function walkthroughStageFresh(
  stage: Pick<WalkthroughStage, 'at'> | null,
  now: number,
): boolean {
  if (!stage) return false
  const at = Date.parse(stage.at)
  return (
    Number.isFinite(at) &&
    now - at < WALKTHROUGH_STAGE_FRESH_MS &&
    at - now < 5 * 60 * 1000
  )
}

export function walkthroughStageKey(stage: WalkthroughStage | null): string {
  return stage ? stage.stepId + '@' + stage.at : ''
}

export function walkthroughAnswer(
  row: WalkthroughAnswerRow,
): WalkthroughAnswer | null {
  if (
    !isWalkthroughVerdict(row.verdict) ||
    (row.device !== 'xr' && row.device !== 'desktop')
  )
    return null
  return {
    stepId: row.stepId,
    scriptVersion: row.scriptVersion,
    title: row.title,
    verdict: row.verdict,
    choice: row.choice,
    note: row.note,
    device: row.device,
    build: row.build,
    answeredAt: row.createdAt.toISOString(),
  }
}

/** The newest row for each account and step, oldest answer first. */
export function latestWalkthroughRows<T extends WalkthroughAnswerRow>(
  rows: readonly T[],
): T[] {
  const latest = new Map<string, T>()
  for (const row of rows) {
    const key = row.userId + ':' + row.stepId
    const seen = latest.get(key)
    if (!seen || row.id > seen.id) latest.set(key, row)
  }
  return [...latest.values()].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id,
  )
}

export function parseWalkthroughReportRequest(value: unknown): {
  total: number
} {
  const row = record(value, ['walkthrough', 'total'])
  walkthroughId(row.walkthrough)
  const total = row.total
  if (
    typeof total !== 'number' ||
    !Number.isSafeInteger(total) ||
    total < 1 ||
    total > 500
  )
    throw new Error('Invalid walkthrough step count.')
  return { total }
}

// A table cell on a public issue: one line, no table break, no mention ping
// and no markup of its own.
function cell(value: string | null): string {
  if (!value) return ''
  return value
    .replace(/\s+/g, ' ')
    .replaceAll('\\', '\\\\')
    .replaceAll('|', '\\|')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('`', "'")
    .replaceAll('@', '@\u200b')
    .trim()
}

const VERDICT_LABEL: Record<WalkthroughVerdict, string> = {
  pass: 'Works',
  problem: 'Problem',
  skip: 'Skipped',
}

export function walkthroughIssue(
  answers: readonly WalkthroughAnswer[],
  total: number,
  today: string,
  reporter: string,
): { title: string; body: string } {
  const count = (verdict: WalkthroughVerdict) =>
    answers.filter((answer) => answer.verdict === verdict).length
  const answered = Math.min(answers.length, total)
  const rows = answers.map(
    (answer) =>
      '| ' +
      [
        cell(answer.title) + ' (`' + answer.stepId + '`)',
        VERDICT_LABEL[answer.verdict],
        cell(answer.choice),
        cell(answer.note),
        answer.device === 'xr' ? 'Headset' : 'Flat page',
        '`' + answer.build + '`',
        answer.answeredAt.slice(0, 16).replace('T', ' ') + 'Z',
      ].join(' | ') +
      ' |',
  )
  return {
    title: 'Serendipity Holodeck walkthrough results (' + today + ')',
    body: [
      '## Serendipity Holodeck walkthrough results',
      '',
      answered +
        ' of ' +
        total +
        ' steps answered: ' +
        count('pass') +
        ' work, ' +
        count('problem') +
        ' with a problem, ' +
        count('skip') +
        ' skipped.',
      '',
      '| Step | Result | Reason | Note | Tested in | Holodeck build | Answered |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...rows,
      '',
      '- **Walkthrough:** ' + WALKTHROUGH_ID,
      '- **Reported by:** ' + cell(reporter),
      '',
      'Conductor: these are the owner’s own answers from the in-Holodeck walkthrough, sent on purpose from its results page. Treat each Problem row as a reported defect for the Serendipity or Holodeck roadmap; a Works row is a live confirmation of that step only.',
    ].join('\n'),
  }
}
