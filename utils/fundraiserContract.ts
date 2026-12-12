// /utils/fundraiserContract.ts
//
// Community fundraisers for Rainbow Butterflies. People post a fundraiser that
// lives on an established donation platform; nobody gives money on Rainbow or
// Kind Robots. Every new or edited fundraiser waits for an administrator, and
// two reports from different people take an approved one offline until an
// administrator looks again.
//
// Pure and dependency-free. Rainbow Butterflies keeps an identical copy at
// utils/fundraisersContract.ts for form hints; this copy is the authority.

export type FundraiserPlatformKey =
  | 'gofundme'
  | 'justgiving'
  | 'globalgiving'
  | 'every_org'
  | 'givebutter'
  | 'donorbox'
  | 'classy'
  | 'againstmalaria'
  | 'givewell'
  | 'givedirectly'

export type FundraiserPlatform = {
  key: FundraiserPlatformKey
  label: string
  hosts: string[]
  kind: 'platform' | 'charity'
}

export const FUNDRAISER_PLATFORMS: FundraiserPlatform[] = [
  {
    key: 'gofundme',
    label: 'GoFundMe',
    hosts: ['gofundme.com'],
    kind: 'platform',
  },
  {
    key: 'justgiving',
    label: 'JustGiving',
    hosts: ['justgiving.com'],
    kind: 'platform',
  },
  {
    key: 'globalgiving',
    label: 'GlobalGiving',
    hosts: ['globalgiving.org'],
    kind: 'platform',
  },
  {
    key: 'every_org',
    label: 'Every.org',
    hosts: ['every.org'],
    kind: 'platform',
  },
  {
    key: 'givebutter',
    label: 'Givebutter',
    hosts: ['givebutter.com'],
    kind: 'platform',
  },
  {
    key: 'donorbox',
    label: 'Donorbox',
    hosts: ['donorbox.org'],
    kind: 'platform',
  },
  { key: 'classy', label: 'Classy', hosts: ['classy.org'], kind: 'platform' },
  {
    key: 'againstmalaria',
    label: 'Against Malaria Foundation',
    hosts: ['againstmalaria.com'],
    kind: 'charity',
  },
  {
    key: 'givewell',
    label: 'GiveWell',
    hosts: ['givewell.org'],
    kind: 'charity',
  },
  {
    key: 'givedirectly',
    label: 'GiveDirectly',
    hosts: ['givedirectly.org'],
    kind: 'charity',
  },
]

export const FUNDRAISER_CAUSES = [
  { key: 'health', label: 'Health', emoji: '🩺' },
  { key: 'hunger', label: 'Food and hunger', emoji: '🍲' },
  { key: 'education', label: 'Education', emoji: '📚' },
  { key: 'environment', label: 'Environment', emoji: '🌳' },
  { key: 'animals', label: 'Animals', emoji: '🐾' },
  { key: 'disaster_relief', label: 'Disaster relief', emoji: '🆘' },
  { key: 'community', label: 'Community', emoji: '🏘️' },
  { key: 'human_rights', label: 'Human rights', emoji: '✊' },
  { key: 'other', label: 'Something else', emoji: '🦋' },
] as const

export type FundraiserCause = (typeof FUNDRAISER_CAUSES)[number]['key']

export const FUNDRAISER_RELATIONS = [
  { key: 'organizer', label: 'I run this fundraiser' },
  { key: 'close', label: 'I know the organizer personally' },
  { key: 'supporter', label: 'I support it and want to share it' },
] as const

export type FundraiserRelation = (typeof FUNDRAISER_RELATIONS)[number]['key']

export const FUNDRAISER_STATUSES = [
  'pending',
  'changes_requested',
  'approved',
  'hidden',
  'rejected',
  'withdrawn',
] as const

export type FundraiserStatus = (typeof FUNDRAISER_STATUSES)[number]

export const FUNDRAISER_STATUS_LABELS: Record<FundraiserStatus, string> = {
  pending: 'Waiting for review',
  changes_requested: 'Changes requested',
  approved: 'Live',
  hidden: 'Paused after reports',
  rejected: 'Not approved',
  withdrawn: 'Withdrawn',
}

export const FUNDRAISER_REPORT_REASONS = [
  { key: 'scam', label: 'Looks like a scam or fraud' },
  { key: 'misleading', label: 'The story seems false or misleading' },
  { key: 'link', label: 'The donation link is broken or goes somewhere else' },
  { key: 'not_charitable', label: 'Not a charitable cause' },
  { key: 'harmful', label: 'Hateful, harmful or unsafe' },
  { key: 'other', label: 'Something else' },
] as const

export type FundraiserReportReason =
  (typeof FUNDRAISER_REPORT_REASONS)[number]['key']

export const FUNDRAISER_REVIEW_DECISIONS = [
  'approve',
  'request_changes',
  'reject',
] as const

export type FundraiserReviewDecision =
  (typeof FUNDRAISER_REVIEW_DECISIONS)[number]

export const FUNDRAISER_LIMITS = {
  title: { min: 6, max: 90 },
  summary: { min: 20, max: 200 },
  story: { min: 80, max: 4000 },
  beneficiary: { min: 2, max: 120 },
  url: { max: 500 },
  reviewNote: { max: 1000 },
  reportDetails: { max: 500 },
  openPerUser: 3,
  reportsToHide: 2,
} as const

export const FUNDRAISER_OPEN_STATUSES: FundraiserStatus[] = [
  'pending',
  'changes_requested',
]

export class FundraiserInputError extends Error {
  field: string
  constructor(field: string, message: string) {
    super(message)
    this.name = 'FundraiserInputError'
    this.field = field
  }
}

export type FundraiserInput = {
  title: string
  summary: string
  story: string
  cause: FundraiserCause
  beneficiary: string
  relation: FundraiserRelation
  donationUrl: string
  platform: FundraiserPlatformKey
}

/** Drops invisible control characters but keeps tabs and line breaks. */
function stripControlCharacters(value: string) {
  let out = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    const control = code < 32 || code === 127
    if (!control || char === '\t' || char === '\n' || char === '\r') out += char
  }
  return out
}
const LINK_IN_TEXT = /(https?:\/\/|www\.)\S+/i

function cleanText(
  value: unknown,
  field: string,
  label: string,
  limits: { min: number; max: number },
  multiline = false,
) {
  if (typeof value !== 'string') {
    throw new FundraiserInputError(field, `${label} is required.`)
  }
  let text = stripControlCharacters(value).replace(/\r\n?/g, '\n')
  text = multiline
    ? text
        .split('\n')
        .map((line) => line.replace(/[ \t]+/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    : text.replace(/\s+/g, ' ').trim()
  if (text.length < limits.min) {
    throw new FundraiserInputError(
      field,
      `${label} needs at least ${limits.min} characters.`,
    )
  }
  if (text.length > limits.max) {
    throw new FundraiserInputError(
      field,
      `${label} can be at most ${limits.max} characters.`,
    )
  }
  return text
}

function hostMatches(host: string, allowed: string) {
  return host === allowed || host.endsWith(`.${allowed}`)
}

export function findFundraiserPlatform(
  host: string,
): FundraiserPlatform | null {
  const normalized = host.toLowerCase().replace(/\.$/, '')
  return (
    FUNDRAISER_PLATFORMS.find((platform) =>
      platform.hosts.some((allowed) => hostMatches(normalized, allowed)),
    ) ?? null
  )
}

export function platformLabel(key: string) {
  return (
    FUNDRAISER_PLATFORMS.find((platform) => platform.key === key)?.label ??
    'Donation page'
  )
}

export type FundraiserCauseInfo = (typeof FUNDRAISER_CAUSES)[number]

const OTHER_CAUSE: FundraiserCauseInfo = FUNDRAISER_CAUSES[8]

export function causeOf(key: string): FundraiserCauseInfo {
  return FUNDRAISER_CAUSES.find((cause) => cause.key === key) ?? OTHER_CAUSE
}

/**
 * Accepts only a plain https link on an allowlisted donation platform. Returns
 * the normalized link (no tracking query, no fragment) and its platform.
 */
export function cleanDonationUrl(value: unknown): {
  donationUrl: string
  platform: FundraiserPlatformKey
} {
  if (typeof value !== 'string' || !value.trim()) {
    throw new FundraiserInputError(
      'donationUrl',
      'Add the link to the donation page.',
    )
  }
  const raw = value.trim()
  if (raw.length > FUNDRAISER_LIMITS.url.max) {
    throw new FundraiserInputError('donationUrl', 'That link is too long.')
  }
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new FundraiserInputError(
      'donationUrl',
      'That does not look like a full web link. It should start with https://',
    )
  }
  if (url.protocol !== 'https:') {
    throw new FundraiserInputError(
      'donationUrl',
      'The link has to start with https://',
    )
  }
  if (url.username || url.password || (url.port && url.port !== '443')) {
    throw new FundraiserInputError(
      'donationUrl',
      'That link has extra parts we cannot accept.',
    )
  }
  const platform = findFundraiserPlatform(url.hostname)
  if (!platform) {
    throw new FundraiserInputError(
      'donationUrl',
      `That site is not on our list of trusted donation platforms. Use one of: ${FUNDRAISER_PLATFORMS.map((entry) => entry.label).join(', ')}.`,
    )
  }
  const path = url.pathname.replace(/\/{2,}/g, '/')
  if (platform.kind === 'platform' && (path === '/' || path === '')) {
    throw new FundraiserInputError(
      'donationUrl',
      `Link to the fundraiser itself, not the ${platform.label} home page.`,
    )
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  return { donationUrl: `https://${host}${path}`, platform: platform.key }
}

function pick<T extends readonly { key: string }[]>(
  list: T,
  value: unknown,
  field: string,
  message: string,
): T[number]['key'] {
  const match = list.find((entry) => entry.key === value)
  if (!match) throw new FundraiserInputError(field, message)
  return match.key
}

export function cleanFundraiserInput(body: unknown): FundraiserInput {
  const input = (body && typeof body === 'object' ? body : {}) as Record<
    string,
    unknown
  >
  const title = cleanText(
    input.title,
    'title',
    'The title',
    FUNDRAISER_LIMITS.title,
  )
  const summary = cleanText(
    input.summary,
    'summary',
    'The short summary',
    FUNDRAISER_LIMITS.summary,
  )
  const story = cleanText(
    input.story,
    'story',
    'The story',
    FUNDRAISER_LIMITS.story,
    true,
  )
  const beneficiary = cleanText(
    input.beneficiary,
    'beneficiary',
    'Who receives the money',
    FUNDRAISER_LIMITS.beneficiary,
  )
  for (const [field, text] of [
    ['title', title],
    ['summary', summary],
    ['story', story],
    ['beneficiary', beneficiary],
  ] as const) {
    if (LINK_IN_TEXT.test(text)) {
      throw new FundraiserInputError(
        field,
        'Please leave links out of the text. The donation link has its own box.',
      )
    }
  }
  const cause = pick(FUNDRAISER_CAUSES, input.cause, 'cause', 'Pick a cause.')
  const relation = pick(
    FUNDRAISER_RELATIONS,
    input.relation,
    'relation',
    'Tell us how you know this fundraiser.',
  )
  const { donationUrl, platform } = cleanDonationUrl(input.donationUrl)
  if (input.confirmed !== true) {
    throw new FundraiserInputError(
      'confirmed',
      'Please confirm the fundraiser is real and the link goes where you say.',
    )
  }
  return {
    title,
    summary,
    story,
    cause,
    beneficiary,
    relation,
    donationUrl,
    platform,
  }
}

export function cleanReportInput(body: unknown): {
  reason: FundraiserReportReason
  details: string | null
} {
  const input = (body && typeof body === 'object' ? body : {}) as Record<
    string,
    unknown
  >
  const reason = pick(
    FUNDRAISER_REPORT_REASONS,
    input.reason,
    'reason',
    'Pick a reason for the report.',
  )
  let details: string | null = null
  if (typeof input.details === 'string' && input.details.trim()) {
    details = cleanText(
      input.details,
      'details',
      'Details',
      {
        min: 1,
        max: FUNDRAISER_LIMITS.reportDetails.max,
      },
      true,
    )
  }
  return { reason, details }
}

export function cleanReviewInput(body: unknown): {
  decision: FundraiserReviewDecision
  note: string | null
} {
  const input = (body && typeof body === 'object' ? body : {}) as Record<
    string,
    unknown
  >
  const decision = FUNDRAISER_REVIEW_DECISIONS.find(
    (entry) => entry === input.decision,
  )
  if (!decision) {
    throw new FundraiserInputError(
      'decision',
      'Pick approve, request changes or reject.',
    )
  }
  let note: string | null = null
  if (typeof input.note === 'string' && input.note.trim()) {
    note = cleanText(
      input.note,
      'note',
      'The note',
      {
        min: 1,
        max: FUNDRAISER_LIMITS.reviewNote.max,
      },
      true,
    )
  }
  if (decision !== 'approve' && !note) {
    throw new FundraiserInputError(
      'note',
      'Leave a short note so the person knows what to change or why.',
    )
  }
  return { decision, note }
}

/** Status a fundraiser moves to after a review decision. */
export function statusAfterReview(
  decision: FundraiserReviewDecision,
): FundraiserStatus {
  if (decision === 'approve') return 'approved'
  if (decision === 'request_changes') return 'changes_requested'
  return 'rejected'
}

export function reviewableStatus(status: string) {
  return status === 'pending' || status === 'hidden' || status === 'approved'
}

export function editableStatus(status: string) {
  return (
    status === 'pending' ||
    status === 'changes_requested' ||
    status === 'approved'
  )
}

/** Approved fundraisers are hidden once this many different people report them. */
export function shouldHideAfterReports(status: string, openReports: number) {
  return status === 'approved' && openReports >= FUNDRAISER_LIMITS.reportsToHide
}
