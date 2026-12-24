import { createError, getRequestIP, type H3Event } from 'h3'
import { getOptionalApiUser, requireHumanApiUser } from './authGuard'
import { randomInt } from 'node:crypto'
import prisma from './prisma'
import {
  creditWizReceipt,
  type RoundReceipt,
  type WizReward,
} from './wizSlimeRewards'
import type { Prisma } from '~/prisma/generated/prisma/client'
import {
  accountWithStory,
  storyFromAccount,
  validSlimeCityStory,
  type SlimeCityStory,
} from '~/utils/slimeCity/storySave'
import {
  CARDS,
  TEAMS,
  replayMatch,
  type Command,
  type MatchState,
  type TeamId,
} from '~/utils/slimeCity/prototypes'
import {
  clashOutcome,
  clashRewardCards,
  clashRewardMode,
  clashRewardSetupProblem,
  clashRewardStart,
  replayClashTranscript,
  type ClashRewardSetup,
} from '~/utils/slimeCity/clashRewards'
import { unusableDeckCards } from '~/utils/slimeCity/alliance'
import { cpuOpponent } from '~/utils/slimeCity/cpuOpponents'
import { BASE_CARD_SET } from '~/utils/slimeCity/baseCollection'
import {
  lockedDeckProblem,
  packGateText,
  packsOpen,
} from '~/utils/slimeCity/factionUnlocks'
import {
  awardBattle,
  awardOutcome,
  buyPack,
  canBuyPack,
  claimChallenge,
  claimTowerVictory,
  towerVictoryProblem,
  cancelChallenge,
  newProgression,
  mergeVerifiedBouts,
  refreshPeriods,
  restoreProgression,
  type Progression,
} from '~/utils/slimeCity/progression'

/** /admin/slime-city is an internal preview. Keep rewards off the public API surface. */
/**
 * Games between players are open to every signed-in player (Silas,
 * 2026-11-11 PT: "Remove admin limitation"). Guests and agents stay out:
 * a duel needs a real account on each side. Rewards stay admin-preview.
 */
export async function requireSlimeCityPlayer(event: H3Event) {
  const auth = await requireHumanApiUser(event)
  if (auth.user.isGuest)
    throw createError({
      statusCode: 403,
      message: 'Sign in to play Slime City against other players.',
    })
  return auth
}

/** Admin-only Slime City tools (the card review portal). */
export async function requireSlimeCityAdmin(event: H3Event) {
  const auth = await requireHumanApiUser(event)
  if (!auth.isAdmin || auth.user.isGuest)
    throw createError({
      statusCode: 403,
      message: 'This Slime City tool is admin only.',
    })
  return auth
}

/**
 * Silas, 2026-12-03 PT: "an unsigned in user that plays and then signs in
 * should get to keep any meat and rewards". A guest's CPU fight is issued by
 * the server like any other, but held by the shared Kind Guest user. The
 * browser keeps the match id and the moves; once the player signs in, the
 * account claims each match, the server replays it and pays that account.
 * The match id is a random UUID, so only the browser that played can claim.
 */
export const SLIME_CITY_GUEST_USER_ID = 10
export const SLIME_CITY_GUEST_CLAIM_MAX = 30
const GUEST_MATCH_WINDOW_MS = 60 * 60 * 1000
const GUEST_MATCHES_PER_WINDOW = 60
const guestMatchWindows = new Map<string, { count: number; resetAt: number }>()

export function assertGuestMatchAllowed(event: H3Event, now = Date.now()) {
  const key = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const current = guestMatchWindows.get(key)
  const window =
    current && current.resetAt > now
      ? current
      : { count: 0, resetAt: now + GUEST_MATCH_WINDOW_MS }
  if (window.count >= GUEST_MATCHES_PER_WINDOW)
    throw createError({
      statusCode: 429,
      message: 'Too many guest matches. Sign in to keep playing for Meat.',
    })
  window.count += 1
  guestMatchWindows.set(key, window)
  if (guestMatchWindows.size > 5000)
    for (const [ip, entry] of guestMatchWindows)
      if (entry.resetAt <= now) guestMatchWindows.delete(ip)
}

export async function startSlimeCityGuestMatch(
  event: H3Event,
  teamId: string,
  setup?: unknown,
  boutFoe?: unknown,
) {
  const auth = await getOptionalApiUser(event)
  if (auth && !auth.user.isGuest)
    throw createError({
      statusCode: 409,
      message: 'Signed in: use the account match instead.',
    })
  if (setup === undefined)
    throw createError({ statusCode: 400, message: 'Choose a Clash deck.' })
  assertGuestMatchAllowed(event)
  return startSlimeCityCpuMatch(
    SLIME_CITY_GUEST_USER_ID,
    teamId,
    setup,
    boutFoe,
  )
}

export interface SlimeCityGuestClaimResult {
  progress: Progression
  paid: number
  claimed: string[]
  refused: { id: string; message: string }[]
}

/** Move each guest match to the account, then settle it like any other. */
export async function claimSlimeCityGuestMatches(
  userId: number,
  claims: unknown,
): Promise<SlimeCityGuestClaimResult> {
  if (userId === SLIME_CITY_GUEST_USER_ID)
    throw createError({ statusCode: 403, message: 'Sign in to claim Meat.' })
  if (!Array.isArray(claims) || claims.length > SLIME_CITY_GUEST_CLAIM_MAX)
    throw createError({ statusCode: 400, message: 'Invalid guest matches.' })
  const before = (await getSlimeCityAccount(userId)).meat
  const claimed: string[] = []
  const refused: { id: string; message: string }[] = []
  let progress: Progression | null = null
  for (const claim of claims) {
    const id = (claim as { id?: unknown } | null)?.id
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) continue
    const moved = await prisma.slimeCityMatch.updateMany({
      where: {
        id,
        userId: SLIME_CITY_GUEST_USER_ID,
        settledAt: null,
        mode: { not: 'clash-pvp' },
      },
      data: { userId },
    })
    if (moved.count !== 1) {
      refused.push({ id, message: 'Already claimed or not found.' })
      continue
    }
    try {
      progress = await finishSlimeCityCpuMatch(
        userId,
        id,
        (claim as { commands?: unknown }).commands,
      )
      claimed.push(id)
    } catch (error) {
      refused.push({
        id,
        message: error instanceof Error ? error.message : 'Replay was refused.',
      })
    }
  }
  progress ??= await getSlimeCityAccount(userId)
  return { progress, paid: progress.meat - before, claimed, refused }
}

const toJson = (data: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(data))

/** Existing settled battle records, never client story flags, grant old missions. */
async function withVerifiedBouts(
  db: Pick<typeof prisma, 'slimeCityMatch'>,
  userId: number,
  state: Progression,
): Promise<Progression> {
  const rows = await db.slimeCityMatch.groupBy({
    by: ['mode', 'teamId', 'foeId', 'result'],
    where: {
      userId,
      settledAt: { not: null },
      mode: { in: ['clash-campaign', 'clash-tower'] },
      result: { in: ['player', 'enemy', 'draw'] },
    },
    _count: { _all: true },
  })
  return mergeVerifiedBouts(
    state,
    rows.map((row) => ({ ...row, count: row._count._all })),
  )
}

/** All virtual Meat, inventory and claims belong to a real User row. */
export async function getSlimeCityAccount(
  userId: number,
): Promise<Progression> {
  const row = await prisma.slimeCityAccount.findUnique({ where: { userId } })
  return withVerifiedBouts(
    prisma,
    userId,
    row ? restoreProgression(row.data) : newProgression(),
  )
}

/** Optimistic compare-and-swap plus DB transaction protects competing tabs. */
async function changeAccount(
  userId: number,
  mutate: (state: Progression, raw: unknown) => Progression,
  decorate = (saved: object) => saved,
): Promise<Progression> {
  return prisma.$transaction(async (tx) => {
    await tx.slimeCityAccount.upsert({
      where: { userId },
      update: {},
      create: { userId, data: toJson(newProgression()) },
    })
    const row = await tx.slimeCityAccount.findUniqueOrThrow({
      where: { userId },
    })
    const before = await withVerifiedBouts(
      tx,
      userId,
      restoreProgression(row.data),
    )
    const after = mutate(before, row.data)
    if (after === before) return before
    const updated = await tx.slimeCityAccount.updateMany({
      where: { userId, version: row.version },
      data: {
        data: toJson(decorate(accountWithStory(row.data, after))),
        version: { increment: 1 },
      },
    })
    if (updated.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Wallet was updated by another request. Retry.',
      })
    return after
  })
}

export async function grantSlimeCityWizReward(
  receipt: RoundReceipt,
  now: number,
): Promise<WizReward> {
  const member = await prisma.user.findFirst({
    where: {
      id: receipt.userId,
      isActive: true,
      isRestricted: false,
      Role: { in: ['USER', 'ADMIN', 'DESIGNER', 'CHILD', 'FAMILY'] },
    },
    select: { id: true },
  })
  if (receipt.userId === SLIME_CITY_GUEST_USER_ID || !member)
    throw createError({
      statusCode: 404,
      message: 'Reward recipient not eligible.',
    })
  let result: ReturnType<typeof creditWizReceipt> | undefined
  await changeAccount(
    receipt.userId,
    (state, raw) => {
      result = creditWizReceipt(raw, receipt, now)
      return !result.meat && !result.packs
        ? state
        : {
            ...state,
            meat: state.meat + result.meat,
            earned: state.earned + result.meat,
            wizPackVouchers: (state.wizPackVouchers ?? 0) + result.packs,
          }
    },
    (saved) => ({ ...saved, wizRewardLedger: result?.ledger ?? [] }),
  )
  return { meat: result?.meat ?? 0, packs: result?.packs ?? 0 }
}

export async function buySlimeCityPack(userId: number): Promise<Progression> {
  return changeAccount(userId, (state) => {
    // Faction unlocks (Silas, 2026-12-03 PT): "Buying packs doesn't open
    // until their fifth win."
    if (!packsOpen(state))
      throw createError({
        statusCode: 403,
        message: packGateText(state) + '.',
      })
    if (!canBuyPack(state))
      throw createError({
        statusCode: 409,
        message:
          'Not enough virtual Meat, or no complete rare-guaranteed packs remain.',
      })
    return buyPack(state, randomInt(1, 0x7fffffff))
  })
}
/**
 * t-106: pay a full Tower climb once, only from floor wins this server
 * replayed and recorded itself (never a client story flag).
 */
export async function claimSlimeCityTowerVictory(
  userId: number,
  seed: unknown,
): Promise<Progression> {
  if (
    !Number.isSafeInteger(seed) ||
    (seed as number) < 0 ||
    (seed as number) > 4294967295
  )
    throw createError({ statusCode: 400, message: 'Invalid Tower run.' })
  return changeAccount(userId, (state) => {
    const problem = towerVictoryProblem(state, seed as number)
    if (problem) throw createError({ statusCode: 409, message: problem })
    return claimTowerVictory(state, seed as number, randomInt(1, 0x7fffffff))
  })
}
export async function claimSlimeCityChallenge(
  userId: number,
  id: string,
): Promise<Progression> {
  const before = await getSlimeCityAccount(userId)
  const valid = claimChallenge(before, id)
  if (valid === before)
    throw createError({
      statusCode: 409,
      message: 'Challenge is unavailable or already claimed.',
    })
  return changeAccount(userId, (state) => {
    const after = claimChallenge(state, id)
    if (after === state)
      throw createError({
        statusCode: 409,
        message: 'Challenge is unavailable or already claimed.',
      })
    return after
  })
}

export async function cancelSlimeCityChallenge(
  userId: number,
  id: string,
): Promise<Progression> {
  return changeAccount(userId, (state) => {
    const after = cancelChallenge(state, id)
    if (after === state)
      throw createError({
        statusCode: 409,
        message: 'Challenge cannot be cancelled.',
      })
    return after
  })
}

/**
 * Issued server-side: clients cannot choose rewarding seeds or opponents.
 * With a Clash `setup` (Solo or Alliance deck) the match is CLASH: the deck is
 * checked for legality (and TRICKLE ownership) and kept with the match, so the
 * reward replay uses exactly the deck that was issued. Without one, legacy
 * BLACKOUT is issued for older clients.
 */
export async function startSlimeCityCpuMatch(
  userId: number,
  teamId: string,
  setup?: unknown,
  boutFoe?: unknown,
) {
  if (!TEAMS.some((team) => team.id === teamId))
    throw createError({ statusCode: 400, message: 'Unknown Slime City crew.' })
  const seed = randomInt(100000, 1000000)
  const team = teamId as TeamId
  const foes = TEAMS.filter((t) => t.id !== team)
  // A bout (SOLO story, CAMPAIGN, TOWER) names its rival; PRACTICE never does.
  const bout =
    !!setup &&
    typeof setup === 'object' &&
    (setup as { bout?: unknown }).bout !== undefined
  if (bout && !TEAMS.some((t) => t.id === boutFoe))
    throw createError({ statusCode: 400, message: 'Unknown bout rival.' })
  // Silas, 2026-12-07 PT: "We should be able to choose the deck we fight
  // against." A VS setup may name a catalog CPU deck; its crew is the rival.
  // An unknown deck falls through to the setup check below and is refused.
  const chosen =
    !bout && setup && typeof setup === 'object'
      ? cpuOpponent((setup as { foe?: unknown }).foe)
      : null
  const foeId = bout
    ? (boutFoe as TeamId)
    : chosen
      ? chosen.team
      : foes[randomInt(foes.length)]!.id
  if (setup === undefined) {
    const row = await prisma.slimeCityMatch.create({
      data: { userId, mode: 'blackout', teamId: team, foeId, seed },
    })
    return { id: row.id, mode: 'blackout' as const, teamId: team, foeId, seed }
  }
  const problem = clashRewardSetupProblem(team, setup)
  if (problem) throw createError({ statusCode: 400, message: problem })
  const clash = {
    ...(setup as ClashRewardSetup),
    balanceVersion: 2 as const,
    powerVersion: 2 as const,
  }
  // The server cannot know a guest's device unlocks, so a guest may field
  // any base-collection deck; the client only offers the crews it has open.
  const guest = userId === SLIME_CITY_GUEST_USER_ID
  const account = guest
    ? null
    : await prisma.slimeCityAccount.findUnique({ where: { userId } })
  const lead = clash.format === 'alliance' ? clash.deck.general : team
  if (!guest) {
    // Faction unlocks: a locked crew cannot lead or join any reward deck,
    // Tower runs included. The CPU rival may be any crew.
    const locked = lockedDeckProblem(
      restoreProgression(account?.data),
      lead,
      clash.format === 'alliance' ? clash.deck.ally : null,
    )
    if (locked) throw createError({ statusCode: 403, message: locked })
  }
  // Tower run decks hold run-only drafts, never account cards, so only the
  // bounded Tower terms are checked; every other bout needs owned cards.
  if (clash.bout?.kind !== 'tower') {
    const owned = guest
      ? BASE_CARD_SET
      : new Set(restoreProgression(account?.data).cards)
    if (
      unusableDeckCards(lead, clashRewardCards(clash), (id) => owned.has(id))
        .length
    )
      throw createError({
        statusCode: 403,
        message: 'Unlock every card in this deck before a reward match.',
      })
  }
  const mode = clashRewardMode(clash)
  // The issued deck rides in `commands` until settlement replaces it with
  // the verified transcript (no schema change needed).
  const row = await prisma.slimeCityMatch.create({
    data: {
      userId,
      mode,
      teamId: team,
      foeId,
      seed,
      commands: toJson({ setup: clash }),
    },
  })
  return { id: row.id, mode, teamId: team, foeId, seed }
}

/** Verify a Clash reward transcript against the issued setup. */
export function validateSlimeCityClash(
  setup: {
    mode: string
    teamId: string
    foeId: string
    seed: number
    startedAt: Date
    commands: unknown
  },
  commands: unknown,
  now = new Date(),
) {
  const ageMs = now.getTime() - setup.startedAt.getTime()
  if (ageMs < 5000 || ageMs > 86400000)
    throw createError({
      statusCode: 409,
      message: 'CPU battle is too short or expired.',
    })
  const stored = (setup.commands as { setup?: ClashRewardSetup } | null)?.setup
  if (
    !stored ||
    !TEAMS.some((x) => x.id === setup.foeId) ||
    clashRewardSetupProblem(setup.teamId, stored) ||
    (stored.foe !== undefined && cpuOpponent(stored.foe)?.team !== setup.foeId)
  )
    throw createError({
      statusCode: 400,
      message: 'Invalid server match setup.',
    })
  const result = replayClashTranscript(
    clashRewardStart(
      setup.teamId as TeamId,
      setup.foeId as TeamId,
      setup.seed,
      {
        ...stored,
        balanceVersion: stored.balanceVersion ?? 1,
        powerVersion: stored.powerVersion ?? 1,
      },
    ),
    commands,
  )
  if ('error' in result)
    throw createError({ statusCode: 409, message: result.error })
  return result.state
}

/** A server replay is required; a client-submitted winner or Meat is ignored. */
export function validateSlimeCityBattle(
  setup: {
    mode: string
    teamId: string
    foeId: string
    seed: number
    startedAt: Date
  },
  commands: unknown,
  now = new Date(),
): MatchState {
  if (!Array.isArray(commands) || commands.length < 3 || commands.length > 600)
    throw createError({
      statusCode: 400,
      message: 'Incomplete or oversized battle transcript.',
    })
  const ageMs = now.getTime() - setup.startedAt.getTime()
  if (ageMs < 5000 || ageMs > 86400000)
    throw createError({
      statusCode: 409,
      message: 'CPU battle is too short or expired.',
    })
  if (
    setup.mode !== 'blackout' ||
    !TEAMS.some((x) => x.id === setup.teamId) ||
    !TEAMS.some((x) => x.id === setup.foeId)
  )
    throw createError({
      statusCode: 400,
      message: 'Invalid server match setup.',
    })
  let ends = 0
  let plays = 0
  for (const action of commands) {
    if (!action || typeof action !== 'object' || typeof action.t !== 'string')
      throw createError({ statusCode: 400, message: 'Bad battle command.' })
    if (action.t === 'end') {
      ends++
      continue
    }
    if (action.side !== 'player')
      throw createError({
        statusCode: 403,
        message: 'Cannot submit CPU-owned commands.',
      })
    if (action.t === 'discard') {
      if (typeof action.card !== 'string' || action.card.length > 90)
        throw createError({
          statusCode: 400,
          message: 'Malformed hand discard.',
        })
    } else if (action.t === 'deploy') {
      if (
        !CARDS.some((c) => c.id === action.card) ||
        !Number.isSafeInteger(action.x) ||
        !Number.isSafeInteger(action.y)
      )
        throw createError({ statusCode: 400, message: 'Malformed deployment.' })
      plays++
    } else if (action.t === 'move') {
      if (![action.id, action.x, action.y].every(Number.isSafeInteger))
        throw createError({ statusCode: 400, message: 'Malformed movement.' })
    } else if (action.t === 'stance') {
      if (
        !Number.isSafeInteger(action.id) ||
        (action.stance !== 'attack' && action.stance !== 'defend')
      )
        throw createError({ statusCode: 400, message: 'Malformed order.' })
    } else if (action.t === 'reveal') {
      if (!Number.isSafeInteger(action.id))
        throw createError({ statusCode: 400, message: 'Malformed reveal.' })
    } else
      throw createError({ statusCode: 400, message: 'Unknown battle command.' })
  }
  if (ends < 2 || plays < 1)
    throw createError({
      statusCode: 400,
      message: 'Battle needs played units and real turns.',
    })
  const verified = replayMatch(
    {
      mode: 'blackout',
      teamId: setup.teamId as TeamId,
      foeId: setup.foeId as TeamId,
      seed: setup.seed,
    },
    commands as Command[],
  )
  if (
    !verified.victor ||
    JSON.stringify(verified.commands) !== JSON.stringify(commands)
  )
    throw createError({
      statusCode: 409,
      message: 'Match is incomplete or actions failed replay validation.',
    })
  return verified
}

export async function finishSlimeCityCpuMatch(
  userId: number,
  id: string,
  commands: unknown,
): Promise<Progression> {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id))
    throw createError({ statusCode: 400, message: 'Invalid match id.' })
  return prisma.$transaction(async (tx) => {
    const match = await tx.slimeCityMatch.findFirst({ where: { id, userId } })
    if (!match || match.settledAt || match.mode === 'clash-pvp')
      throw createError({
        statusCode: 409,
        message: 'CPU match not found or already rewarded.',
      })
    const now = new Date()
    const clash = match.mode.startsWith('clash')
    const verified = clash
      ? validateSlimeCityClash(match, commands, now)
      : validateSlimeCityBattle(match, commands, now)
    const row = await tx.slimeCityAccount.upsert({
      where: { userId },
      update: {},
      create: { userId, data: toJson(newProgression(now)) },
    })
    const before = await withVerifiedBouts(
      tx,
      userId,
      refreshPeriods(restoreProgression(row.data, now), now),
    )
    const after = clash
      ? awardOutcome(
          before,
          clashOutcome(
            id,
            verified as never,
            match.mode,
            (match.commands as { setup?: ClashRewardSetup } | null)?.setup,
          ),
          now,
        )
      : awardBattle(before, verified as never, now)
    const updated = await tx.slimeCityAccount.updateMany({
      where: { userId, version: row.version },
      data: {
        data: toJson(accountWithStory(row.data, after)),
        version: { increment: 1 },
      },
    })
    if (updated.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Wallet changed; please retry settlement.',
      })
    const settled = await tx.slimeCityMatch.updateMany({
      where: { id, userId, settledAt: null },
      data: {
        settledAt: now,
        result: verified.victor!,
        commands: toJson(commands),
      },
    })
    if (settled.count !== 1)
      throw createError({ statusCode: 409, message: 'Battle already settled.' })
    return after
  })
}

/** Story and city progress are private and never award cards or virtual Meat. */
export async function getSlimeCityStory(
  userId: number,
): Promise<SlimeCityStory> {
  const row = await prisma.slimeCityAccount.findUnique({ where: { userId } })
  return storyFromAccount(row?.data)
}

/** Guard against cross-tab clobber, and preserve the separately validated wallet. */
export async function saveSlimeCityStory(
  userId: number,
  body: unknown,
): Promise<SlimeCityStory> {
  if (!validSlimeCityStory(body) || JSON.stringify(body).length > 32768)
    throw createError({
      statusCode: 400,
      message: 'Invalid or oversized story save.',
    })
  const proposed = body as SlimeCityStory
  return prisma.$transaction(async (tx) => {
    const row = await tx.slimeCityAccount.upsert({
      where: { userId },
      update: {},
      create: { userId, data: toJson(newProgression()) },
    })
    const current = storyFromAccount(row.data)
    const ownedCards = new Set(restoreProgression(row.data).cards)
    // Collection purge (Silas, 2026-12-02 PT): a deck's own faction starter
    // is free and every other card must be opened. Decks are always
    // ownership-gated, admin included.
    const keyed = (decks: Partial<Record<string, string[]>> | undefined) =>
      Object.entries(decks ?? {}).map(([team, cards]) => ({
        general: team as TeamId,
        cards,
      }))
    const allDecks = [
      ...keyed(proposed.decks),
      ...keyed(proposed.soloDecks),
      ...Object.values(proposed.alliances ?? {}).map((deck) => ({
        general: deck?.general as TeamId,
        cards: deck?.cards,
      })),
      ...(proposed.library ?? []).map((deck) => ({
        general: deck.general,
        cards: deck.cards,
      })),
    ]
    for (const deck of allDecks) {
      if (
        deck.cards &&
        unusableDeckCards(deck.general, deck.cards, (id) => ownedCards.has(id))
          .length
      )
        throw createError({
          statusCode: 403,
          message: 'Open a card in a pack before adding it to a deck.',
        })
    }
    if (proposed.revision !== current.revision)
      throw createError({
        statusCode: 409,
        message: 'Story changed in another tab. Reload before saving.',
      })
    const next: SlimeCityStory = {
      version: 1,
      revision: current.revision + 1,
      city: proposed.city,
      campaigns: proposed.campaigns,
      // The tower run and journey seat were validated but then dropped here,
      // so a reload lost them; keep them like the rest of the story.
      ...((proposed.tower ?? current.tower)
        ? { tower: proposed.tower ?? current.tower }
        : {}),
      ...(proposed.journeyTeam ? { journeyTeam: proposed.journeyTeam } : {}),
      ...(proposed.journeyFormat
        ? { journeyFormat: proposed.journeyFormat }
        : {}),
      ...(proposed.journeyDeckId !== undefined
        ? { journeyDeckId: proposed.journeyDeckId }
        : {}),
      ...(proposed.journeyScreen
        ? { journeyScreen: proposed.journeyScreen }
        : {}),
      ...((proposed.decks ?? current.decks)
        ? { decks: proposed.decks ?? current.decks }
        : {}),
      ...((proposed.soloDecks ?? current.soloDecks)
        ? { soloDecks: proposed.soloDecks ?? current.soloDecks }
        : {}),
      ...((proposed.alliances ?? current.alliances)
        ? { alliances: proposed.alliances ?? current.alliances }
        : {}),
      ...((proposed.library ?? current.library)
        ? { library: proposed.library ?? current.library }
        : {}),
      unlocks: 'trickle',
      ...((proposed.storyMode ?? current.storyMode)
        ? { storyMode: proposed.storyMode ?? current.storyMode }
        : {}),
      ...((proposed.storyParity ?? current.storyParity) !== undefined
        ? { storyParity: proposed.storyParity ?? current.storyParity }
        : {}),
      // An ending once found stays found, even if a stale tab omits it.
      ...((proposed.endings ?? current.endings)
        ? {
            endings: [
              ...new Set([
                ...(current.endings ?? []),
                ...(proposed.endings ?? []),
              ]),
            ],
          }
        : {}),
      ...((proposed.scrapbook ?? current.scrapbook)
        ? { scrapbook: proposed.scrapbook ?? current.scrapbook }
        : {}),
      // Equipped cosmetics follow the proposal (omitted = unequipped); the
      // validator already checked each against the proposal's endings.
      ...(proposed.cardBack ? { cardBack: proposed.cardBack } : {}),
      ...(proposed.title ? { title: proposed.title } : {}),
      // Seeing the tutorial is one-way, like a found ending.
      ...(proposed.tutorialDone || current.tutorialDone
        ? { tutorialDone: true as const }
        : {}),
    }
    const raw =
      row.data && typeof row.data === 'object' && !Array.isArray(row.data)
        ? (row.data as Record<string, unknown>)
        : newProgression()
    const updated = await tx.slimeCityAccount.updateMany({
      where: { userId, version: row.version },
      data: {
        data: toJson({ ...raw, story: next }),
        version: { increment: 1 },
      },
    })
    if (updated.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Account changed during save. Retry.',
      })
    return next
  })
}
