// /server/api/rewards/selects.ts
import type { Prisma } from '~/prisma/generated/prisma/client'

export const REWARD_DETAIL_CHARACTER_LIMIT = 50
export const REWARD_DETAIL_DREAM_LIMIT = 25
export const REWARD_DETAIL_REACTION_LIMIT = 50

export const rewardMutationSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  icon: true,
  collection: true,
  rarity: true,
  userId: true,
  artImageId: true,
  imagePath: true,
  isMature: true,
  isPublic: true,
  isActive: true,
  artPrompt: true,
  rewardType: true,
  description: true,
  effect: true,
  flavorText: true,
  name: true,
  slug: true,
} satisfies Prisma.RewardSelect

export type RewardMutationResult = Prisma.RewardGetPayload<{
  select: typeof rewardMutationSelect
}>

export const rewardArtImageSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
  fileName: true,
  fileType: true,
  imagePath: true,
  path: true,
  thumbnailPath: true,
  cardPath: true,
  heroPath: true,
  iconPath: true,
  artPrompt: true,
  promptString: true,
  isActive: true,
  isPublic: true,
  isMature: true,
} satisfies Prisma.ArtImageSelect

export const rewardCharacterSelect = {
  id: true,
  name: true,
  slug: true,
  honorific: true,
  title: true,
  role: true,
  species: true,
  class: true,
  imagePath: true,
  artImageId: true,
  icon: true,
  userId: true,
  isPublic: true,
  isMature: true,
  isActive: true,
} satisfies Prisma.CharacterSelect

export const rewardDreamSelect = {
  id: true,
  title: true,
  slug: true,
  dreamType: true,
  imagePath: true,
  highlightImage: true,
  artImageId: true,
  icon: true,
  userId: true,
  isPublic: true,
  isMature: true,
  isActive: true,
} satisfies Prisma.DreamSelect

export const rewardReactionSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
  reactionType: true,
  reactionCategory: true,
  rating: true,
  comment: true,
  rewardId: true,
  authorBotId: true,
  authorCharacterId: true,
} satisfies Prisma.ReactionSelect

export const rewardUserSelect = {
  id: true,
  username: true,
} satisfies Prisma.UserSelect

type UnknownOn<Keys, Model> = Exclude<Keys, keyof Model>

const _rewardSelectsAreValid: [never, never, never, never, never] =
  [] as unknown as [
    UnknownOn<keyof typeof rewardArtImageSelect, Prisma.ArtImageSelectScalar>,
    UnknownOn<keyof typeof rewardCharacterSelect, Prisma.CharacterSelectScalar>,
    UnknownOn<keyof typeof rewardDreamSelect, Prisma.DreamSelectScalar>,
    UnknownOn<keyof typeof rewardReactionSelect, Prisma.ReactionSelectScalar>,
    UnknownOn<keyof typeof rewardUserSelect, Prisma.UserSelectScalar>,
  ]
void _rewardSelectsAreValid

export const rewardInclude = {
  ArtImage: {
    select: rewardArtImageSelect,
  },
  Characters: {
    select: rewardCharacterSelect,
    take: REWARD_DETAIL_CHARACTER_LIMIT,
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  },
  Dreams: {
    select: rewardDreamSelect,
    take: REWARD_DETAIL_DREAM_LIMIT,
    orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
  },
  Reactions: {
    select: rewardReactionSelect,
    take: REWARD_DETAIL_REACTION_LIMIT,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  },
  User: {
    select: rewardUserSelect,
  },
} satisfies Prisma.RewardInclude

export type RewardWithRelations = Prisma.RewardGetPayload<{
  include: typeof rewardInclude
}>
