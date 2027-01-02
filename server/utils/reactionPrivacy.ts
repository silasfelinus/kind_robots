// /server/utils/reactionPrivacy.ts
// Pure privacy, projection, and maturity helpers for the Reaction API.

export const REACTION_USER_SELECT = {
  id: true,
  username: true,
  avatarImage: true,
} as const

export const OWNED_REACTION_TARGETS = [
  'artImage',
  'artCollection',
  'bot',
  'character',
  'dream',
  'facet',
  'project',
  'plumberLevel',
  'prompt',
  'resource',
  'reward',
  'scenario',
  'theme',
] as const

export type OwnedReactionTarget = (typeof OWNED_REACTION_TARGETS)[number]

export const PRIVATE_REACTION_TARGETS = new Set<string>(['chat'])

export const SPECIAL_REACTION_TARGETS = new Set<string>(['tzaddikCandidate'])

export const CLASSIFIED_REACTION_TARGETS = new Set<string>([
  ...OWNED_REACTION_TARGETS,
  ...PRIVATE_REACTION_TARGETS,
  ...SPECIAL_REACTION_TARGETS,
])

export const MATURE_FLAGGED_TARGETS = new Set<string>([
  'artImage',
  'artCollection',
  'bot',
  'character',
  'chat',
  'dream',
  'facet',
  'project',
  'prompt',
  'resource',
  'reward',
  'scenario',
])

export const MATURE_FLAGGED_TARGET_FIELDS = new Set<string>([
  'artImageId',
  'artCollectionId',
  'botId',
  'characterId',
  'dreamId',
  'facetId',
  'projectId',
  'promptId',
  'resourceId',
  'rewardId',
  'scenarioId',
])

export type ReactionPrivacyViewer = {
  userId: number | null
  isAdmin: boolean
  maturityRestricted: boolean
  showMature?: boolean
}

export type MatureTargetRow = {
  isMature?: boolean | null
  userId?: number | null
  recipientId?: number | null
}

export type ChatReactionTargetRow = {
  id: number
  userId: number | null
  recipientId: number | null
  isPublic: boolean
  isMature: boolean
  isActive: boolean
}

export function isMatureTargetHiddenFromViewer(
  row: MatureTargetRow | null,
  viewer: ReactionPrivacyViewer,
  includeRecipient = false,
): boolean {
  if (row?.isMature !== true) return false
  if (viewer.maturityRestricted) return true
  if (viewer.showMature !== false) return false
  if (viewer.userId === null) return true
  if (row.userId === viewer.userId) return false
  if (includeRecipient && row.recipientId === viewer.userId) return false
  return true
}

export function canViewChatRowReactions(
  chat: ChatReactionTargetRow | null,
  viewer: ReactionPrivacyViewer,
): boolean {
  if (!chat || chat.isActive === false) return false
  if (isMatureTargetHiddenFromViewer(chat, viewer, true)) return false
  if (viewer.isAdmin || chat.isPublic === true) return true
  if (
    viewer.userId !== null &&
    (chat.userId === viewer.userId || chat.recipientId === viewer.userId)
  ) {
    return true
  }
  return false
}

export function buildMatureReactionExclusionWhere(
  viewerUserId: number,
  maturityRestricted: boolean,
  showMature: boolean,
) {
  if (!maturityRestricted && showMature) return null

  const ownerFilter = maturityRestricted
    ? { isMature: true }
    : {
        isMature: true,
        OR: [{ userId: null }, { userId: { not: viewerUserId } }],
      }

  const chatFilter = maturityRestricted
    ? { isMature: true }
    : {
        isMature: true,
        AND: [
          { OR: [{ userId: null }, { userId: { not: viewerUserId } }] },
          {
            OR: [{ recipientId: null }, { recipientId: { not: viewerUserId } }],
          },
        ],
      }

  return {
    NOT: {
      OR: [
        { ArtImage: ownerFilter },
        { ArtCollection: ownerFilter },
        { Bot: ownerFilter },
        { Character: ownerFilter },
        { Chat: chatFilter },
        { Dream: ownerFilter },
        { Facet: ownerFilter },
        { Project: ownerFilter },
        { Prompt: ownerFilter },
        { Resource: ownerFilter },
        { Reward: ownerFilter },
        { Scenario: ownerFilter },
      ],
    },
  }
}
