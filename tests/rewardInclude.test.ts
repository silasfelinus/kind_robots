import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  REWARD_DETAIL_CHARACTER_LIMIT,
  REWARD_DETAIL_DREAM_LIMIT,
  REWARD_DETAIL_REACTION_LIMIT,
  rewardInclude,
} from '../server/api/rewards/selects'
import { withholdMature } from '../server/utils/matureBarrier'
import { loadModule } from './helpers/animatorSceneServer'

const FORBIDDEN_ART_IMAGE_BLOBS = [
  'imageData',
  'thumbnailData',
  'cardData',
  'heroData',
  'iconData',
] as const

type CapturedRewardQuery = {
  where: { id: number }
  include: {
    ArtImage: { select: Record<string, unknown> }
    Characters: {
      where: Record<string, unknown>
      select: Record<string, unknown>
      take: number
    }
    Dreams: {
      where: Record<string, unknown>
      select: Record<string, unknown>
      take: number
    }
    Reactions: {
      select: Record<string, unknown>
      take: number
    }
    _count: {
      select: {
        Characters: { where: Record<string, unknown> }
        Dreams: { where: Record<string, unknown> }
        Reactions: boolean
      }
    }
  }
}

type MockAuth = {
  user: {
    id: number
    Role: string
    roles?: string[]
    showMature: boolean
  }
  isAdmin: boolean
} | null

type RewardFixtureState = {
  auth: MockAuth
  captured: CapturedRewardQuery | null
}

async function loadRewardGetHandler() {
  const fixture: RewardFixtureState = {
    auth: null,
    captured: null,
  }

  Object.assign(globalThis, { rewardIncludeTestFixture: fixture })

  const mod = await loadModule<{
    default: (event: unknown) => Promise<{
      success: boolean
      statusCode: number
      data?: Record<string, unknown>
    }>
  }>('server/api/rewards/[id].get.ts', {
    client: [
      'export const Prisma = {',
      '  PrismaClientKnownRequestError: class extends Error {},',
      '  PrismaClientValidationError: class extends Error {},',
      '}',
      "export const GrantLevel = { VIEW: 'VIEW', ADMIN: 'ADMIN' }",
      "export const Rarity = { COMMON: 'COMMON', UNCOMMON: 'UNCOMMON', RARE: 'RARE', EPIC: 'EPIC', LEGENDARY: 'LEGENDARY', MYTHIC: 'MYTHIC' }",
      "export const RewardType = { SKILL: 'SKILL', ITEM: 'ITEM', POWER: 'POWER', PET: 'PET', MAGIC: 'MAGIC', FAVOR: 'FAVOR' }",
    ].join('\n'),
    authGuard: [
      'export async function getOptionalApiUser() {',
      '  return globalThis.rewardIncludeTestFixture.auth',
      '}',
    ].join('\n'),
    prisma: [
      'export default {',
      '  reward: {',
      '    async findUnique(args) {',
      '      globalThis.rewardIncludeTestFixture.captured = args',
      '      return {',
      '        id: args.where.id,',
      "        name: 'Crystal Key',",
      '        userId: 7,',
      '        packId: null,',
      '        isPublic: true,',
      '        isMature: false,',
      '        isActive: true,',
      "        imagePath: '/images/rewards/item/crystal-key.webp',",
      '        artImageId: 100,',
      '        ArtImage: {',
      '          id: 100,',
      "          imagePath: '/images/rewards/item/crystal-key.webp',",
      '          isMature: false,',
      '        },',
      '        Characters: [],',
      '        Dreams: [],',
      '        Reactions: [],',
      "        User: { id: 7, username: 'tester' },",
      '        _count: { Characters: 0, Dreams: 0, Reactions: 0 },',
      '      }',
      '    },',
      '  },',
      '  grant: {',
      '    async findFirst() { return null },',
      '    async findMany() { return [] },',
      '  },',
      '  artImage: {',
      '    async findMany() { return [] },',
      '  },',
      '}',
    ].join('\n'),
  })

  return { handler: mod.default, fixture }
}

function makeEvent(id: number) {
  return {
    context: { params: { id: String(id) } },
    node: { res: { statusCode: 200 } },
  }
}

test('rewardInclude.ArtImage excludes blob columns and keeps paths', () => {
  assert.equal(typeof rewardInclude.ArtImage, 'object')
  assert.ok(rewardInclude.ArtImage && 'select' in rewardInclude.ArtImage)

  const select = rewardInclude.ArtImage.select as Record<string, unknown>

  for (const blobField of FORBIDDEN_ART_IMAGE_BLOBS) {
    assert.equal(
      select[blobField],
      undefined,
      `rewardInclude.ArtImage.select must not select ${blobField}`,
    )
  }

  for (const requiredField of [
    'id',
    'imagePath',
    'path',
    'thumbnailPath',
    'cardPath',
    'heroPath',
    'iconPath',
    'fileName',
    'fileType',
    'isMature',
  ]) {
    assert.equal(
      select[requiredField],
      true,
      `rewardInclude.ArtImage.select must select ${requiredField}`,
    )
  }
})

test('rewardInclude bounds relations and exposes _count totals', () => {
  assert.equal(rewardInclude.Characters.take, REWARD_DETAIL_CHARACTER_LIMIT)
  assert.ok(rewardInclude.Characters.take > 0)
  assert.equal(rewardInclude.Dreams.take, REWARD_DETAIL_DREAM_LIMIT)
  assert.ok(rewardInclude.Dreams.take > 0)
  assert.equal(rewardInclude.Reactions.take, REWARD_DETAIL_REACTION_LIMIT)
  assert.ok(rewardInclude.Reactions.take > 0)

  const characterSelect = rewardInclude.Characters.select as Record<
    string,
    unknown
  >
  assert.equal(characterSelect.id, true)
  assert.equal(characterSelect.name, true)
  assert.equal(characterSelect.artImageId, true)
  assert.equal(characterSelect.isMature, true)
  assert.equal(characterSelect.backstory, undefined)
  assert.equal(characterSelect.awayLines, undefined)

  const dreamSelect = rewardInclude.Dreams.select as Record<string, unknown>
  assert.equal(dreamSelect.id, true)
  assert.equal(dreamSelect.title, true)
  assert.equal(dreamSelect.artImageId, true)
  assert.equal(dreamSelect.isMature, true)
  assert.equal(dreamSelect.examples, undefined)

  const reactionSelect = rewardInclude.Reactions.select as Record<
    string,
    unknown
  >
  assert.equal(reactionSelect.id, true)
  assert.equal(reactionSelect.reactionType, true)
  assert.equal(reactionSelect.rating, true)
  assert.equal(reactionSelect.comment, true)
})

function requireCaptured(fixture: RewardFixtureState): CapturedRewardQuery {
  assert.ok(fixture.captured, 'Expected prisma.reward.findUnique to be called')
  return fixture.captured
}

test('GET /api/rewards/:id filters relations and _count', async () => {
  const { handler, fixture } = await loadRewardGetHandler()

  fixture.auth = null
  fixture.captured = null
  const anonRes = await handler(makeEvent(42))
  assert.equal(anonRes.success, true)
  const anonQuery = requireCaptured(fixture)

  for (const blobField of FORBIDDEN_ART_IMAGE_BLOBS) {
    assert.equal(anonQuery.include.ArtImage.select[blobField], undefined)
  }

  const expectedAnonWhere = { AND: [{ isPublic: true }, { isMature: false }] }
  assert.deepEqual(anonQuery.include.Characters.where, expectedAnonWhere)
  assert.equal(
    anonQuery.include.Characters.take,
    REWARD_DETAIL_CHARACTER_LIMIT,
  )
  assert.deepEqual(
    anonQuery.include._count.select.Characters.where,
    expectedAnonWhere,
  )
  assert.deepEqual(anonQuery.include.Dreams.where, expectedAnonWhere)
  assert.equal(anonQuery.include.Dreams.take, REWARD_DETAIL_DREAM_LIMIT)
  assert.deepEqual(
    anonQuery.include._count.select.Dreams.where,
    expectedAnonWhere,
  )
  assert.equal(anonQuery.include.Reactions.take, REWARD_DETAIL_REACTION_LIMIT)
  assert.equal(anonQuery.include._count.select.Reactions, true)

  fixture.auth = {
    user: { id: 7, Role: 'USER', showMature: true },
    isAdmin: false,
  }
  fixture.captured = null
  const adultRes = await handler(makeEvent(42))
  assert.equal(adultRes.success, true)
  const adultQuery = requireCaptured(fixture)

  const expectedAdultWhere = { OR: [{ isPublic: true }, { userId: 7 }] }
  assert.deepEqual(adultQuery.include.Characters.where, expectedAdultWhere)
  assert.deepEqual(
    adultQuery.include._count.select.Characters.where,
    expectedAdultWhere,
  )

  fixture.auth = {
    user: {
      id: 8,
      Role: 'CHILD',
      roles: ['CHILD', 'ADMIN'],
      showMature: true,
    },
    isAdmin: true,
  }
  fixture.captured = null
  const childAdminRes = await handler(makeEvent(42))
  assert.equal(childAdminRes.success, true)
  const childAdminQuery = requireCaptured(fixture)

  assert.deepEqual(childAdminQuery.include.Characters.where, {
    isMature: false,
  })
  assert.deepEqual(childAdminQuery.include._count.select.Characters.where, {
    isMature: false,
  })
})

test('withholdMature scrubs mature relations and keeps _count intact', () => {
  const payload = {
    id: 42,
    name: 'Crystal Key',
    imagePath: '/images/rewards/item/crystal-key.webp',
    artImageId: 100,
    isMature: false,
    ArtImage: {
      id: 100,
      imagePath: '/images/art/mature.webp',
      isMature: true,
    },
    Characters: [
      { id: 1, name: 'Safe Hero', artImageId: 10, isMature: false },
      { id: 2, name: 'Mature Villain', artImageId: 11, isMature: true },
    ],
    Dreams: [
      { id: 3, title: 'Safe Dream', artImageId: 12, isMature: false },
      { id: 4, title: 'Mature Dream', artImageId: 13, isMature: true },
    ],
    Reactions: [{ id: 5, reactionType: 'LOVE', rating: 5, comment: 'Neat' }],
    User: { id: 7, username: 'tester' },
    _count: {
      Characters: 1,
      Dreams: 1,
      Reactions: 1,
    },
  }

  const scrubbed = withholdMature(payload, true)

  assert.equal(scrubbed.ArtImage, null)
  assert.deepEqual(
    scrubbed.Characters.map((c) => c.id),
    [1],
  )
  assert.deepEqual(
    scrubbed.Dreams.map((d) => d.id),
    [3],
  )
  assert.equal(scrubbed.Reactions.length, 1)
  assert.deepEqual(scrubbed._count, {
    Characters: 1,
    Dreams: 1,
    Reactions: 1,
  })
})
