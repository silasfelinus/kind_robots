import { randomBytes, timingSafeEqual } from 'node:crypto'
import { createError, getHeader, type H3Event } from 'h3'
import { buildKrea2WorkflowFromRequest } from '@/server/api/comfy/krea2/utils/workflow'
import { assertArtPromptContract } from './artPromptContract'
import { getOptionalApiUser } from './authGuard'
import prisma from './prisma'
import { resolveRainbowAvatar } from './rainbowDirectory'
import {
  DEFAULT_RAINBOW_PAGE_THEME,
  RAINBOW_PAGE_CARDS,
  RAINBOW_PAGE_EFFECTS,
  RAINBOW_PAGE_FONTS,
  RAINBOW_PAGE_LIMITS,
  RAINBOW_PAGE_PALETTE_KEYS,
  RAINBOW_PAGE_PATTERNS,
  RAINBOW_PAGE_PRESETS,
  RAINBOW_PAGE_RADII,
  checkRainbowBannerPrompt,
  checkRainbowDisplayText,
  checkRainbowPageNote,
  getRainbowPagePreset,
  mergeRainbowPageTheme,
  validateRainbowPageTheme,
  type RainbowPageTheme,
} from '~/utils/rainbowPageStyle'

export const RAINBOW_PAGE_OPEN_STATUSES = ['PENDING', 'CLAIMED'] as const
const DAY_MS = 24 * 60 * 60 * 1000
const BANNER_WIDTH = 1536
const BANNER_HEIGHT = 640

export type RainbowPageWorker = { workerId: string; kind: 'worker' | 'admin' }

function configuredWorkerToken(): string {
  return String(process.env.RAINBOW_PAGE_WORKER_TOKEN || '').trim()
}

function sameSecret(supplied: string, configured: string): boolean {
  const a = Buffer.from(supplied)
  const b = Buffer.from(configured)
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * The processing agent authenticates with RAINBOW_PAGE_WORKER_TOKEN, a secret
 * that exists only for this queue. It is not a user, not an API key and not
 * accepted by any other Kind Robots route, so the agent holding it can claim a
 * note, write a validated theme for that note's owner, or reject the note, and
 * nothing else. Admins (Silas) may also moderate by hand. Delegations and
 * member agent credentials are refused.
 */
export async function requireRainbowPageWorker(
  event: H3Event,
): Promise<RainbowPageWorker> {
  const configured = configuredWorkerToken()
  const supplied = String(
    getHeader(event, 'x-rainbow-page-worker') || '',
  ).trim()
  if (supplied) {
    if (configured.length >= 32 && sameSecret(supplied, configured)) {
      return { workerId: 'conductor-page-styler', kind: 'worker' }
    }
    throw createError({
      statusCode: 401,
      message: 'Invalid page worker token.',
    })
  }

  const auth = await getOptionalApiUser(event)
  if (
    auth &&
    auth.isAdmin &&
    auth.kind !== 'agent-credential' &&
    auth.kind !== 'first-party-delegation'
  ) {
    return { workerId: `admin:${auth.user.id}`, kind: 'admin' }
  }
  throw createError({
    statusCode: 401,
    message: 'Page worker credentials required.',
  })
}

function readTheme(value: unknown): RainbowPageTheme | null {
  const result = validateRainbowPageTheme(value)
  return result.ok ? result.theme : null
}

async function activeStyle(userId: number) {
  return prisma.rainbowPageStyle.findFirst({
    where: { userId, isActive: true },
    orderBy: { id: 'desc' },
  })
}

async function bannerState(artJobId: number | null) {
  if (!artJobId) return { bannerUrl: null, bannerPending: false }
  const job = await prisma.artJob.findUnique({
    where: { id: artJobId },
    select: { status: true, artImageId: true },
  })
  if (!job) return { bannerUrl: null, bannerPending: false }
  if (job.artImageId) {
    return {
      bannerUrl: resolveRainbowAvatar({ artImageId: job.artImageId }),
      bannerPending: false,
    }
  }
  return {
    bannerUrl: null,
    bannerPending: job.status === 'PENDING' || job.status === 'RUNNING',
  }
}

/** Public render data. A stored theme that no longer validates is ignored. */
export async function getPublicRainbowPageStyle(userId: number) {
  const style = await activeStyle(userId)
  if (!style) return null
  const theme = readTheme(style.theme)
  if (!theme) return null
  return {
    theme,
    ...(await bannerState(style.bannerArtJobId)),
    updatedAt: style.createdAt,
  }
}

function publicRequest(row: {
  id: number
  note: string
  status: string
  createdAt: Date
  processedAt: Date | null
  agentSummary: string | null
  rejectReason: string | null
}) {
  return {
    id: row.id,
    note: row.note,
    status: row.status,
    createdAt: row.createdAt,
    processedAt: row.processedAt,
    summary: row.agentSummary,
    rejectReason: row.rejectReason,
  }
}

async function requestAllowance(userId: number) {
  const since = new Date(Date.now() - DAY_MS)
  const [open, today] = await Promise.all([
    prisma.rainbowPageRequest.count({
      where: { userId, status: { in: [...RAINBOW_PAGE_OPEN_STATUSES] } },
    }),
    prisma.rainbowPageRequest.count({
      where: {
        userId,
        createdAt: { gte: since },
        status: { not: 'CANCELLED' },
      },
    }),
  ])
  const remainingToday = Math.max(
    0,
    RAINBOW_PAGE_LIMITS.requestsPerUserPerDay - today,
  )
  let reason: string | null = null
  if (open >= RAINBOW_PAGE_LIMITS.openRequestsPerUser) {
    reason =
      'Your last note is still with the studio. You can send another once it’s done.'
  } else if (remainingToday <= 0) {
    reason = `You can send ${RAINBOW_PAGE_LIMITS.requestsPerUserPerDay} notes a day. Try again tomorrow.`
  }
  return { canRequest: !reason, reason, remainingToday }
}

export async function getOwnerRainbowPage(userId: number) {
  const [style, history, requests, allowance] = await Promise.all([
    getPublicRainbowPageStyle(userId),
    prisma.rainbowPageStyle.findMany({
      where: { userId },
      orderBy: { id: 'desc' },
      take: RAINBOW_PAGE_LIMITS.historyKept,
      select: {
        id: true,
        createdAt: true,
        source: true,
        isActive: true,
        theme: true,
      },
    }),
    prisma.rainbowPageRequest.findMany({
      where: { userId },
      orderBy: { id: 'desc' },
      take: 10,
    }),
    requestAllowance(userId),
  ])
  return {
    style,
    defaultTheme: DEFAULT_RAINBOW_PAGE_THEME,
    history: history.map((row) => {
      const theme = readTheme(row.theme)
      return {
        id: row.id,
        createdAt: row.createdAt,
        source: row.source,
        isActive: row.isActive,
        preset: theme?.preset ?? null,
        mood: theme?.mood ?? null,
        accent: theme?.palette.accent ?? null,
        background: theme?.palette.background ?? null,
      }
    }),
    requests: requests.map(publicRequest),
    allowance,
    limits: {
      noteMaxLength: RAINBOW_PAGE_LIMITS.noteMaxLength,
      requestsPerUserPerDay: RAINBOW_PAGE_LIMITS.requestsPerUserPerDay,
    },
  }
}

export async function fileRainbowPageRequest(userId: number, rawNote: unknown) {
  const check = checkRainbowPageNote(rawNote)
  if (check.rejected)
    throw createError({ statusCode: 400, message: check.rejected })
  const allowance = await requestAllowance(userId)
  if (!allowance.canRequest) {
    throw createError({
      statusCode: 429,
      message: allowance.reason ?? 'Please try again later.',
    })
  }
  const row = await prisma.rainbowPageRequest.create({
    data: { userId, note: check.text, flagged: check.flagged },
  })
  return publicRequest(row)
}

export async function cancelRainbowPageRequest(
  userId: number,
  requestId: number,
) {
  const result = await prisma.rainbowPageRequest.updateMany({
    where: {
      id: requestId,
      userId,
      status: { in: [...RAINBOW_PAGE_OPEN_STATUSES] },
    },
    data: { status: 'CANCELLED', leaseToken: null, leaseExpiresAt: null },
  })
  if (!result.count) {
    throw createError({
      statusCode: 404,
      message: 'No open note with that id.',
    })
  }
  return { id: requestId, status: 'CANCELLED' }
}

/**
 * Restores an earlier look by inserting a new OWNER_REVERT row that copies it,
 * so the style table stays append-only. `target` is 'default', 'previous' or
 * the id of one of the owner's own style rows.
 */
export async function revertRainbowPage(userId: number, target: unknown) {
  const current = await activeStyle(userId)
  if (target === 'default') {
    await prisma.rainbowPageStyle.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    })
    return { restored: 'default' as const }
  }

  let source = null as Awaited<ReturnType<typeof activeStyle>>
  if (target === 'previous') {
    source = await prisma.rainbowPageStyle.findFirst({
      where: { userId, ...(current ? { id: { lt: current.id } } : {}) },
      orderBy: { id: 'desc' },
    })
    if (!source) {
      await prisma.rainbowPageStyle.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      })
      return { restored: 'default' as const }
    }
  } else {
    const id = Number(target)
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({
        statusCode: 400,
        message: 'Choose default, previous, or one of your saved looks.',
      })
    }
    source = await prisma.rainbowPageStyle.findFirst({ where: { id, userId } })
    if (!source)
      throw createError({
        statusCode: 404,
        message: 'That look isn’t in your history.',
      })
  }

  const theme = readTheme(source.theme)
  if (!theme)
    throw createError({
      statusCode: 409,
      message: 'That look can’t be restored.',
    })
  const restored = await prisma.$transaction(async (tx) => {
    await tx.rainbowPageStyle.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    })
    return tx.rainbowPageStyle.create({
      data: {
        userId,
        theme,
        isActive: true,
        source: 'OWNER_REVERT',
        sourceId: `user:${userId}`,
        revertedFromId: source.id,
        bannerPrompt: source.bannerPrompt,
        bannerArtJobId: source.bannerArtJobId,
      },
    })
  })
  return { restored: restored.id }
}

async function releaseExpiredLeases(now: Date) {
  const expired = await prisma.rainbowPageRequest.findMany({
    where: { status: 'CLAIMED', leaseExpiresAt: { lt: now } },
    select: { id: true, attempts: true },
    take: 50,
  })
  for (const row of expired) {
    const exhausted = row.attempts >= RAINBOW_PAGE_LIMITS.maxAttempts
    await prisma.rainbowPageRequest.updateMany({
      where: { id: row.id, status: 'CLAIMED', leaseExpiresAt: { lt: now } },
      data: exhausted
        ? {
            status: 'REJECTED',
            rejectReason:
              'The studio couldn’t finish this one. Please send it again.',
            processedAt: now,
            leaseToken: null,
            leaseExpiresAt: null,
          }
        : {
            status: 'PENDING',
            leaseToken: null,
            leaseExpiresAt: null,
            leaseOwner: null,
          },
    })
  }
}

/** What the processing agent may produce, sent with every claim. */
export function rainbowPageVocabulary() {
  return {
    themeVersion: 1,
    paletteKeys: RAINBOW_PAGE_PALETTE_KEYS,
    fonts: RAINBOW_PAGE_FONTS,
    patterns: RAINBOW_PAGE_PATTERNS,
    radii: RAINBOW_PAGE_RADII,
    cards: RAINBOW_PAGE_CARDS,
    effects: RAINBOW_PAGE_EFFECTS,
    limits: {
      taglineMaxLength: RAINBOW_PAGE_LIMITS.taglineMaxLength,
      moodMaxLength: RAINBOW_PAGE_LIMITS.moodMaxLength,
      bannerPromptMaxLength: RAINBOW_PAGE_LIMITS.bannerPromptMaxLength,
      summaryMaxLength: RAINBOW_PAGE_LIMITS.agentSummaryMaxLength,
    },
    contrast:
      'text/background and text/surface 4.5:1, muted/surface 3:1, accentText/accent 4.5:1',
    presets: RAINBOW_PAGE_PRESETS.map((item) => ({
      key: item.key,
      label: item.label,
      keywords: item.keywords,
      scene: item.scene,
      theme: item.theme,
    })),
  }
}

/**
 * Claim the oldest waiting note under a lease. The claim deliberately carries
 * no username, email, bio or other account data: only the note text, whether
 * it was flagged, and the page's current theme.
 */
export async function claimRainbowPageRequest(worker: RainbowPageWorker) {
  const now = new Date()
  await releaseExpiredLeases(now)
  for (let tries = 0; tries < 3; tries += 1) {
    const next = await prisma.rainbowPageRequest.findFirst({
      where: { status: 'PENDING' },
      orderBy: { id: 'asc' },
      select: { id: true },
    })
    if (!next) return null
    const leaseToken = randomBytes(24).toString('hex')
    const leaseExpiresAt = new Date(
      now.getTime() + RAINBOW_PAGE_LIMITS.leaseMinutes * 60_000,
    )
    const claimed = await prisma.rainbowPageRequest.updateMany({
      where: { id: next.id, status: 'PENDING' },
      data: {
        status: 'CLAIMED',
        leaseToken,
        leaseOwner: worker.workerId,
        leaseExpiresAt,
        attempts: { increment: 1 },
      },
    })
    if (!claimed.count) continue
    const row = await prisma.rainbowPageRequest.findUniqueOrThrow({
      where: { id: next.id },
    })
    const current = await activeStyle(row.userId)
    return {
      requestId: row.id,
      leaseToken,
      leaseExpiresAt,
      note: row.note,
      flagged: row.flagged,
      currentTheme:
        (current && readTheme(current.theme)) || DEFAULT_RAINBOW_PAGE_THEME,
      hasBanner: Boolean(current?.bannerArtJobId),
    }
  }
  return null
}

async function heldLease(requestId: number, leaseToken: unknown) {
  if (typeof leaseToken !== 'string' || !leaseToken) {
    throw createError({ statusCode: 400, message: 'leaseToken is required.' })
  }
  const row = await prisma.rainbowPageRequest.findUnique({
    where: { id: requestId },
  })
  if (
    !row ||
    row.status !== 'CLAIMED' ||
    !row.leaseToken ||
    !row.leaseExpiresAt ||
    row.leaseExpiresAt.getTime() < Date.now() ||
    !sameSecret(leaseToken, row.leaseToken)
  ) {
    throw createError({
      statusCode: 409,
      message: 'This lease is no longer held.',
    })
  }
  return row
}

async function bannersToday() {
  return prisma.rainbowPageStyle.count({
    where: {
      source: 'AGENT',
      bannerArtJobId: { not: null },
      createdAt: { gte: new Date(Date.now() - DAY_MS) },
    },
  })
}

async function enqueueBanner(userId: number, prompt: string) {
  const { workflow } = buildKrea2WorkflowFromRequest({
    prompt,
    negativePrompt: '',
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    steps: 8,
    cfg: 1,
    seed: null,
    sampler: null,
    scheduler: null,
    denoise: null,
    loraName: null,
    loraStrength: null,
    loras: null,
  })
  const job = await prisma.artJob.create({
    data: {
      engine: 'COMFY',
      payload: JSON.stringify({
        workflow,
        promptString: prompt,
        save: {
          isPublic: true,
          isMature: false,
          designer: null,
          artCollectionIds: [],
        },
        rainbowPageBanner: { requestedAt: new Date().toISOString() },
      }),
      priority: 100,
      projectSlug: 'rainbow-butterflies',
      userId,
    },
  })
  return job.id
}

export type RainbowPageApplyInput = {
  leaseToken?: unknown
  preset?: unknown
  theme?: unknown
  bannerPrompt?: unknown
  summary?: unknown
}

/**
 * Write a new theme for the claimed note's owner. The owner comes from the
 * request row, never from the body, so a worker cannot aim a theme at anyone
 * else's page. The merged theme must pass the same validator Rainbow uses.
 */
export async function applyRainbowPageRequest(
  worker: RainbowPageWorker,
  requestId: number,
  input: RainbowPageApplyInput,
) {
  const row = await heldLease(requestId, input.leaseToken)
  const current = await activeStyle(row.userId)

  let base = (current && readTheme(current.theme)) || DEFAULT_RAINBOW_PAGE_THEME
  if (input.preset !== undefined && input.preset !== null) {
    const chosen = getRainbowPagePreset(
      typeof input.preset === 'string' ? input.preset : null,
    )
    if (!chosen)
      throw createError({
        statusCode: 400,
        message: 'preset must be a known preset key.',
      })
    base = chosen.theme
  }
  if (
    input.theme !== undefined &&
    (typeof input.theme !== 'object' || Array.isArray(input.theme))
  ) {
    throw createError({
      statusCode: 400,
      message: 'theme must be an object of changes.',
    })
  }
  const validation = validateRainbowPageTheme(
    mergeRainbowPageTheme(
      base,
      (input.theme as Record<string, unknown> | null) ?? null,
    ),
  )
  if (!validation.ok) {
    throw createError({
      statusCode: 400,
      message: `Theme rejected: ${validation.errors.join(' ')}`,
    })
  }

  const banner = checkRainbowBannerPrompt(input.bannerPrompt)
  if (banner.error)
    throw createError({ statusCode: 400, message: banner.error })
  if (banner.text) {
    assertArtPromptContract({
      prompt: banner.text,
      engine: 'krea2',
      steps: 8,
      cfg: 1,
    })
  }
  const summary = checkRainbowDisplayText(
    input.summary,
    'summary',
    RAINBOW_PAGE_LIMITS.agentSummaryMaxLength,
  )
  if (summary.error)
    throw createError({ statusCode: 400, message: summary.error })

  const now = new Date()
  const style = await prisma.$transaction(async (tx) => {
    const settled = await tx.rainbowPageRequest.updateMany({
      where: { id: row.id, status: 'CLAIMED', leaseToken: row.leaseToken },
      data: {
        status: 'APPLIED',
        processedAt: now,
        processedBy: worker.workerId,
        agentSummary: summary.text,
        leaseToken: null,
        leaseExpiresAt: null,
      },
    })
    if (!settled.count) {
      throw createError({
        statusCode: 409,
        message: 'This lease is no longer held.',
      })
    }
    await tx.rainbowPageStyle.updateMany({
      where: { userId: row.userId, isActive: true },
      data: { isActive: false },
    })
    const created = await tx.rainbowPageStyle.create({
      data: {
        userId: row.userId,
        theme: validation.theme,
        isActive: true,
        source: worker.kind === 'admin' ? 'ADMIN' : 'AGENT',
        sourceId: worker.workerId,
        requestId: row.id,
        bannerPrompt: banner.text ?? current?.bannerPrompt ?? null,
        bannerArtJobId: banner.text ? null : (current?.bannerArtJobId ?? null),
      },
    })
    await tx.rainbowPageRequest.update({
      where: { id: row.id },
      data: { resultStyleId: created.id },
    })
    return created
  })

  let bannerStatus: 'queued' | 'kept' | 'none' | 'daily-limit' =
    current?.bannerArtJobId ? 'kept' : 'none'
  if (banner.text) {
    if ((await bannersToday()) >= RAINBOW_PAGE_LIMITS.bannersPerDay) {
      bannerStatus = 'daily-limit'
      await prisma.rainbowPageStyle.update({
        where: { id: style.id },
        data: { bannerArtJobId: current?.bannerArtJobId ?? null },
      })
    } else {
      const artJobId = await enqueueBanner(row.userId, banner.text)
      await prisma.rainbowPageStyle.update({
        where: { id: style.id },
        data: { bannerArtJobId: artJobId },
      })
      bannerStatus = 'queued'
    }
  }

  return {
    requestId: row.id,
    styleId: style.id,
    theme: validation.theme,
    banner: bannerStatus,
  }
}

export async function rejectRainbowPageRequest(
  worker: RainbowPageWorker,
  requestId: number,
  input: { leaseToken?: unknown; reason?: unknown },
) {
  const row = await heldLease(requestId, input.leaseToken)
  const reason = checkRainbowDisplayText(
    input.reason,
    'reason',
    RAINBOW_PAGE_LIMITS.rejectReasonMaxLength,
  )
  if (reason.error)
    throw createError({ statusCode: 400, message: reason.error })
  const settled = await prisma.rainbowPageRequest.updateMany({
    where: { id: row.id, status: 'CLAIMED', leaseToken: row.leaseToken },
    data: {
      status: 'REJECTED',
      processedAt: new Date(),
      processedBy: worker.workerId,
      rejectReason:
        reason.text ?? 'The studio couldn’t turn this note into a look.',
      leaseToken: null,
      leaseExpiresAt: null,
    },
  })
  if (!settled.count)
    throw createError({
      statusCode: 409,
      message: 'This lease is no longer held.',
    })
  return { requestId: row.id, status: 'REJECTED' }
}

export function parseRainbowPageRequestId(raw: unknown): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      message: 'Request id must be a positive number.',
    })
  }
  return id
}
