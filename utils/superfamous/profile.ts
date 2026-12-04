import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { SF_NPC_DECK, type SfNpc, type SfRoleId } from './deck'
import { sfRelationshipLevel } from './match'

export const SF_TOP_SIZES = [4, 8] as const
export type SfTopSize = (typeof SF_TOP_SIZES)[number]

export type SfSlotId =
  | 'sidekick'
  | 'love'
  | 'nemesis'
  | 'grand-villain'
  | 'nemesis-partner'
  | 'team-1'
  | 'team-2'
  | 'team-3'

export interface SfFriendSlot {
  id: SfSlotId
  role: SfRoleId
  label: string
  invite: string
  comment: string
  top: SfTopSize
  locked: boolean
}

export const SF_FRIEND_SLOTS: SfFriendSlot[] = [
  {
    id: 'sidekick',
    role: 'sidekick',
    label: 'Sidekick',
    invite: 'Add a sidekick',
    comment: 'Thanks for the add! Tell me where to stand.',
    top: 4,
    locked: false,
  },
  {
    id: 'love',
    role: 'love',
    label: 'Love Interest',
    invite: 'Add a love interest',
    comment: 'Saw you made the news. Dinner after?',
    top: 4,
    locked: false,
  },
  {
    id: 'nemesis',
    role: 'nemesis',
    label: 'Nemesis',
    invite: 'Add a nemesis',
    comment: 'Nice profile. Shame about what happens next.',
    top: 4,
    locked: false,
  },
  {
    id: 'grand-villain',
    role: 'grand-villain',
    label: 'Grand Villain',
    invite: 'Adds everyone first',
    comment: 'Thanks for the add. I added everyone.',
    top: 4,
    locked: true,
  },
  {
    id: 'nemesis-partner',
    role: 'nemesis-partner',
    label: "Nemesis's Partner",
    invite: "Add a nemesis's partner",
    comment: 'We both think you should watch your back.',
    top: 8,
    locked: false,
  },
  {
    id: 'team-1',
    role: 'team',
    label: 'Super Team',
    invite: 'Add a teammate',
    comment: 'Team meeting at eight. Bring the cape.',
    top: 8,
    locked: false,
  },
  {
    id: 'team-2',
    role: 'team',
    label: 'Super Team',
    invite: 'Add a teammate',
    comment: 'I told the press we are a team now. You are welcome.',
    top: 8,
    locked: false,
  },
  {
    id: 'team-3',
    role: 'team',
    label: 'Super Team',
    invite: 'Add a teammate',
    comment: 'Group photo when? I look best on the left.',
    top: 8,
    locked: false,
  },
]

export type SfTopFriends = Record<SfSlotId, SignaturePowerId | null>

export interface SfProfile {
  size: SfTopSize
  friends: SfTopFriends
  me: SignaturePowerId | null
  reinforced: SfSlotId[]
  previewRizz: number
  rolePoints: Partial<Record<SfSlotId, number>>
}

export function sfProfileRizzLeft(
  rizz: number,
  points: Partial<Record<SfSlotId, number>>,
): number {
  return Math.max(0, rizz - Object.values(points).reduce((a, b) => a + b, 0))
}

export function sfProfileCanInvest(
  friends: SfTopFriends,
  points: Partial<Record<SfSlotId, number>>,
  rizz: number,
  slotId: SfSlotId,
): boolean {
  const slot = SF_FRIEND_SLOTS.find((entry) => entry.id === slotId)
  return Boolean(
    slot &&
    !slot.locked &&
    friends[slotId] &&
    (points[slotId] ?? 0) < 3 &&
    sfProfileRizzLeft(rizz, points) > 0,
  )
}

export function sfCanReinforce(
  friends: SfTopFriends,
  reinforced: readonly SfSlotId[],
  slotId: SfSlotId,
): boolean {
  const slot = SF_FRIEND_SLOTS.find((entry) => entry.id === slotId)
  return Boolean(
    slot && !slot.locked && friends[slotId] && !reinforced.includes(slotId),
  )
}

export function sfEmptyTopFriends(): SfTopFriends {
  return Object.fromEntries(
    SF_FRIEND_SLOTS.map((slot) => [slot.id, null]),
  ) as SfTopFriends
}

export function sfSlotsFor(size: SfTopSize): SfFriendSlot[] {
  return SF_FRIEND_SLOTS.filter((slot) => slot.top <= size)
}

export function sfSlotOf(
  friends: SfTopFriends,
  signature: SignaturePowerId,
): SfFriendSlot | null {
  return (
    SF_FRIEND_SLOTS.find(
      (slot) => !slot.locked && friends[slot.id] === signature,
    ) ?? null
  )
}

export function sfOpenSlot(
  friends: SfTopFriends,
  role: SfRoleId,
): SfFriendSlot | null {
  const slots = SF_FRIEND_SLOTS.filter(
    (slot) => slot.role === role && !slot.locked,
  )
  return slots.find((slot) => !friends[slot.id]) ?? null
}

export function sfAssignFriend(
  friends: SfTopFriends,
  slotId: SfSlotId,
  signature: SignaturePowerId,
): SfTopFriends {
  const slot = SF_FRIEND_SLOTS.find((entry) => entry.id === slotId)
  const held = SF_FRIEND_SLOTS.some((entry) => friends[entry.id] === signature)
  if (!slot || slot.locked || held || friends[slotId]) return { ...friends }
  return { ...friends, [slotId]: signature }
}

export type SfRoleStatus = 'open' | 'held' | 'full'

export function sfRoleStatus(
  friends: SfTopFriends,
  signature: SignaturePowerId,
  role: SfRoleId,
): SfRoleStatus {
  if (sfSlotOf(friends, signature)) return 'held'
  return sfOpenSlot(friends, role) ? 'open' : 'full'
}

export function sfRemoveFriend(
  friends: SfTopFriends,
  slotId: SfSlotId,
): SfTopFriends {
  return { ...friends, [slotId]: null }
}

export function sfVillainOfDay(day: number): SfNpc {
  const index = Math.abs(Math.trunc(day)) % SF_NPC_DECK.length
  return SF_NPC_DECK[index]!
}

export function parseSfProfile(raw: string | null): SfProfile {
  const profile: SfProfile = {
    size: 4,
    friends: sfEmptyTopFriends(),
    me: null,
    reinforced: [],
    previewRizz: 3,
    rolePoints: {},
  }
  if (!raw) return profile
  try {
    const data = JSON.parse(raw) as {
      size?: unknown
      me?: unknown
      friends?: Record<string, unknown>
      reinforced?: unknown
      previewRizz?: unknown
      rolePoints?: Record<string, unknown>
    }
    if (data.size === 8) profile.size = 8
    if (
      typeof data.previewRizz === 'number' &&
      Number.isInteger(data.previewRizz)
    )
      profile.previewRizz = Math.min(5, Math.max(0, data.previewRizz))
    const known = new Set<string>(SF_NPC_DECK.map((npc) => npc.signature))
    if (typeof data.me === 'string' && known.has(data.me))
      profile.me = data.me as SignaturePowerId
    for (const slot of SF_FRIEND_SLOTS) {
      const value = data.friends?.[slot.id]
      if (
        slot.locked ||
        typeof value !== 'string' ||
        !known.has(value) ||
        value === profile.me
      )
        continue
      profile.friends = sfAssignFriend(
        profile.friends,
        slot.id,
        value as SignaturePowerId,
      )
    }
    const wanted = Array.isArray(data.reinforced) ? data.reinforced : []
    for (const slot of SF_FRIEND_SLOTS) {
      if (slot.locked || !profile.friends[slot.id]) continue
      const value = data.rolePoints?.[slot.id]
      const points =
        typeof value === 'number' && Number.isInteger(value)
          ? Math.min(3, Math.max(0, value))
          : wanted.includes(slot.id)
            ? 1
            : 0
      if (points) {
        profile.rolePoints[slot.id] = points
        profile.reinforced.push(slot.id)
      }
    }
  } catch {
    return {
      size: 4,
      friends: sfEmptyTopFriends(),
      me: null,
      reinforced: [],
      previewRizz: 3,
      rolePoints: {},
    }
  }
  return profile
}

export interface SfTopFriendEntry {
  slot: SfFriendSlot
  npc: SfNpc | null
  name: string
  art: string | null
  reinforced: boolean
  canReinforce: boolean
  points: number
  level: 1 | 2 | 3
}

export function sfTopFriendEntries(
  profile: Pick<SfProfile, 'size' | 'friends' | 'reinforced'> &
    Partial<Pick<SfProfile, 'previewRizz' | 'rolePoints'>>,
  villain: SfNpc,
): SfTopFriendEntry[] {
  const points =
    profile.rolePoints ??
    Object.fromEntries(profile.reinforced.map((id) => [id, 1]))
  return sfSlotsFor(profile.size).map((slot) => {
    const signature = slot.locked ? villain.signature : profile.friends[slot.id]
    const npc =
      SF_NPC_DECK.find((entry) => entry.signature === signature) ?? null
    const villainous = slot.role === 'grand-villain' || slot.role === 'nemesis'
    return {
      slot,
      npc,
      name: npc ? (villainous ? npc.villainAlias : npc.alias) : '',
      art: npc?.roles.find((entry) => entry.role.id === slot.role)?.art ?? null,
      reinforced: (points[slot.id] ?? 0) > 0,
      points: points[slot.id] ?? 0,
      level: sfRelationshipLevel(points[slot.id] ?? 0),
      canReinforce: sfProfileCanInvest(
        profile.friends,
        points,
        profile.previewRizz ?? 3,
        slot.id,
      ),
    }
  })
}
