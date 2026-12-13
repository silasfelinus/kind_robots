// /utils/gameAppearanceTodo.ts
//
// The work order an "Add to a game" pick leaves behind: one AGENT Todo on the
// game's Project, written so a Conductor worker who picks it up through
// fetch_todos.py knows which resource, which game, which role and which cast
// files to open, and how to close the loop by marking the link WIRED.
// Pure, so the API route and the contract test build the same text.
import {
  findGame,
  gameCastSources,
  gameRoleLabel,
  type GameAppearanceEntityType,
} from './gameRegistry'

export type GameAppearanceTodoSubject = {
  entityType: GameAppearanceEntityType
  id: number
  name: string
  slug?: string | null
}

export type GameAppearanceTodoInput = {
  subject: GameAppearanceTodoSubject
  gameKey: string
  role: string
  linkId: number
  note?: string | null
}

export type GameAppearanceTodoDraft = {
  title: string
  description: string
  category: 'AGENT'
  priority: 'NORMAL'
  icon: string
}

const ENTITY_LABELS: Record<GameAppearanceEntityType, string> = {
  character: 'Character',
  reward: 'Reward',
  dream: 'Dream',
  facet: 'Facet',
  scenario: 'Scenario',
  monster: 'Monster',
}

const ENTITY_API: Record<GameAppearanceEntityType, string> = {
  character: 'characters',
  reward: 'rewards',
  dream: 'dreams',
  facet: 'facets',
  scenario: 'scenarios',
  monster: 'monsters',
}

export const GAME_APPEARANCE_TODO_TITLE_MAX = 512

export function gameAppearanceEntityLabel(
  entityType: GameAppearanceEntityType,
): string {
  return ENTITY_LABELS[entityType]
}

export function buildGameAppearanceTodo(
  input: GameAppearanceTodoInput,
): GameAppearanceTodoDraft {
  const game = findGame(input.gameKey)
  if (!game) throw new Error(`Unknown game ${input.gameKey}`)
  const { subject } = input
  const kind = ENTITY_LABELS[subject.entityType]
  const roleLabel = gameRoleLabel(game.key, input.role)
  const name = subject.name.trim() || `${kind} #${subject.id}`
  const title = `Add ${name} to ${game.title} as ${roleLabel}`.slice(
    0,
    GAME_APPEARANCE_TODO_TITLE_MAX,
  )
  const sources = gameCastSources(game.key)
  const note = input.note?.trim()

  const lines = [
    `Wire a Kind Robots resource into ${game.title}.`,
    '',
    `Resource: ${kind} #${subject.id} "${name}"${subject.slug ? ` (slug ${subject.slug})` : ''}`,
    `Read it: GET /api/${ENTITY_API[subject.entityType]}/${subject.id}`,
    `Game: ${game.title} (gameKey ${game.key}, route ${game.route}, Conductor project ${game.conductorSlug})`,
    `Role: ${roleLabel} (${input.role})`,
    `Link: GameAppearance #${input.linkId}, status PLANNED, source CARD`,
    '',
    'Where the cast lives today:',
    ...(sources.length
      ? sources.map((path) => `- ${path}`)
      : [`- the game's code behind ${game.route}`]),
  ]

  if (note) {
    lines.push('', 'Note from the request:', note)
  }

  lines.push(
    '',
    'Done means:',
    `1. ${game.title}'s own cast data includes this ${kind.toLowerCase()} in the ${roleLabel} role. Game code stays the runtime source; use the resource's name, backstory, personality and art prompt as the brief, and say in the PR where the game and the resource now disagree.`,
    "2. Every art slot the role needs has art through a durable ArtJob (POST /api/art/enqueue with entity metadata), or keeps the game's image-shaped fallback until the art is verified.",
    `3. The link is marked wired: POST /api/game-appearances with entityType ${subject.entityType}, entityId ${subject.id}, gameKey ${game.key}, role ${input.role}, status WIRED and gameEntityKey set to the id the game uses for it.`,
    '4. This Todo is closed with the PR link.',
  )

  return {
    title,
    description: lines.join('\n'),
    category: 'AGENT',
    priority: 'NORMAL',
    icon: game.icon,
  }
}
