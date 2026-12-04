import { SF_NPC_DECK, SF_ROLES, type SfRoleId } from './deck'

export type SfReviewKind = 'power' | 'art' | 'general' | 'character'

export const SF_REVIEW_NOTE_LIMIT = 6000
export const SF_REVIEW_PREFIX = '[Superfamous review]'

export interface SfReview {
  title: string
  description: string
}

const KIND_LABEL: Record<SfReviewKind, string> = {
  power: 'power idea',
  art: 'art revamp',
  general: 'note',
  character: 'character review',
}

export function buildSfReview(input: unknown): SfReview | null {
  if (!input || typeof input !== 'object') return null
  const body = input as Record<string, unknown>
  const kind = body.kind as SfReviewKind
  if (!Object.hasOwn(KIND_LABEL, kind)) return null
  const note = typeof body.note === 'string' ? body.note.trim() : ''
  if (!note || note.length > SF_REVIEW_NOTE_LIMIT) return null

  if (kind === 'general') {
    return {
      title: `${SF_REVIEW_PREFIX} General note`,
      description: note,
    }
  }

  const npc = SF_NPC_DECK.find((entry) => entry.signature === body.signature)
  if (kind === 'character') {
    if (!npc || body.role != null) return null
    return {
      title: `${SF_REVIEW_PREFIX} ${npc.alias} · Character review`,
      description: [
        `Character: ${npc.alias} (${npc.realName}), ${npc.signature}`,
        `Origin and affinity: ${npc.origin} / ${npc.affinity}`,
        '',
        note,
        '',
        'Conductor: review the whole character, evolution art, powers and roles in projects/superfamous.',
      ].join('\n'),
    }
  }
  const role = SF_ROLES.find((entry) => entry.id === (body.role as SfRoleId))
  if (!npc || !role) return null
  const current = npc.roles.find((entry) => entry.role.id === role.id)
  const lines = [
    `Character: ${npc.alias} (${npc.realName}), ${npc.signature}`,
    `Role: ${role.name}`,
    `Attribute: ${npc.attribute}`,
    `Draft effect: ${current?.effect ?? 'none'}`,
    `Draft reinforced effect: ${current?.reinforced ?? 'none'}`,
    `Current art: ${current?.art ?? 'none'}`,
    '',
    kind === 'power' ? 'Proposed power for this role:' : 'Art revamp request:',
    note,
    '',
    'Conductor: fold this into projects/superfamous (NPC role effects or an art round), then note the task here.',
  ]
  return {
    title: `${SF_REVIEW_PREFIX} ${npc.alias} · ${role.name} · ${KIND_LABEL[kind]}`,
    description: lines.join('\n'),
  }
}
