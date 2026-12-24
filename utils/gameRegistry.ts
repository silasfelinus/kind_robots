// /utils/gameRegistry.ts
//
// Every game in the Play section, keyed the way GameAppearance rows name
// them, with the cast roles a resource can hold in each one.
//
// Game code stays the runtime source of each cast; this registry only says
// which games exist, where they live, what art fronts them and which roles a
// Character, Reward, Dream, Facet, Scenario or Monster can play there. The
// resource-to-game links themselves are rows in GameAppearance.
//
// Scope (Silas, 2026-12-12): every game in the Play section except
// Chessweeper. The arcade hall itself and Slime City's duel and feedback
// sub-tabs are surfaces of games already listed, not games of their own.
//
// `key` is the game's own slug (its /play route and Play tab). Arcade
// cabinets keep the arcade games.ts key (zuzu-ghost-trail) even though their
// Conductor project is kr-arcade. `conductorSlug` joins the Project row.

export type GameCastRole = {
  key: string
  label: string
}

export type GameRegistryEntry = {
  key: string
  title: string
  shortTitle: string
  route: string
  conductorSlug: string
  image: string
  titleArt?: string
  icon: string
  tagline: string
  world?: string
  roles: GameCastRole[]
}

export const GAME_APPEARANCE_ENTITY_TYPES = [
  'character',
  'reward',
  'dream',
  'facet',
  'scenario',
  'monster',
] as const

export type GameAppearanceEntityType =
  (typeof GAME_APPEARANCE_ENTITY_TYPES)[number]

export function isGameAppearanceEntityType(
  value: unknown,
): value is GameAppearanceEntityType {
  return (
    typeof value === 'string' &&
    (GAME_APPEARANCE_ENTITY_TYPES as readonly string[]).includes(value)
  )
}

export const GAME_APPEARANCE_STATUSES = ['PLANNED', 'WIRED', 'CANON'] as const

export type GameAppearanceStatusValue =
  (typeof GAME_APPEARANCE_STATUSES)[number]

export const GAME_APPEARANCE_SOURCES = [
  'BACKFILL',
  'CARD',
  'DAILY_DREAM',
] as const

export type GameAppearanceSourceValue = (typeof GAME_APPEARANCE_SOURCES)[number]

const CAMEO: GameCastRole = { key: 'cameo', label: 'Cameo' }

function roles(...entries: Array<[string, string]>): GameCastRole[] {
  return [...entries.map(([key, label]) => ({ key, label })), CAMEO]
}

export const GAME_REGISTRY: readonly GameRegistryEntry[] = [
  {
    key: 'zuzu-showdown',
    title: 'Zuzu Showdown',
    shortTitle: 'Showdown',
    route: '/play/zuzu-showdown',
    conductorSlug: 'zuzu-showdown',
    image: '/zuzu-showdown-art/hall-card.webp',
    titleArt: '/title-art/arcade-zuzu-showdown.webp',
    icon: 'kind-icon:swords',
    tagline: 'Versus fighter',
    world: 'zuzu',
    roles: roles(['fighter', 'Fighter'], ['boss', 'Boss'], ['stage', 'Stage']),
  },
  {
    key: 'zuzu-ghost-trail',
    title: 'Zuzu · Ghost Trail',
    shortTitle: 'Ghost Trail',
    route: '/play/zuzu-ghost-trail',
    conductorSlug: 'kr-arcade',
    image: '/zuzu-ghost-trail/link-preview.webp',
    titleArt: '/title-art/arcade-zuzu-ghost-trail.webp',
    icon: 'kind-icon:ghost',
    tagline: 'Arcade adventure',
    world: 'zuzu',
    roles: roles(
      ['hero', 'Hero'],
      ['boss', 'Boss'],
      ['mini-boss', 'Mini-boss'],
      ['npc', 'Friend on the trail'],
    ),
  },
  {
    key: 'zuzu-gamebook',
    title: 'Zuzu · The Bell That Never Rang',
    shortTitle: 'Gamebook',
    route: '/play/zuzu-gamebook',
    conductorSlug: 'zuzu-gamebook',
    image: '/zuzu-gamebook/link-preview.webp',
    titleArt: '/title-art/arcade-zuzu-gamebook.webp',
    icon: 'kind-icon:book-open',
    tagline: 'Illustrated gamebook',
    world: 'zuzu',
    roles: roles(
      ['hero', 'Hero'],
      ['companion', 'Companion'],
      ['npc', 'Character'],
      ['boss', 'Boss'],
      ['mini-boss', 'Mini-boss'],
    ),
  },
  {
    key: 'zuzu-shifting-lands',
    title: 'Zuzu · Shifting Lands',
    shortTitle: 'Shifting Lands',
    route: '/play/zuzu-shifting-lands',
    conductorSlug: 'zuzu-shifting-lands',
    image: '/zuzu-shifting-lands/link-preview.webp',
    titleArt: '/title-art/arcade-zuzu-shifting-lands.webp',
    icon: 'kind-icon:map',
    tagline: 'Board-game expedition',
    world: 'zuzu',
    roles: roles(
      ['traveler', 'Traveler'],
      ['cast', 'Cast card'],
      ['boss', 'Boss'],
    ),
  },
  {
    key: 'kind-band',
    title: 'Kind Band: Triangle, Cowbell and Spoons Hero',
    shortTitle: 'Kind Band',
    route: '/play/kind-band',
    conductorSlug: 'kind-band',
    image: '/kind-band/link-preview.webp',
    titleArt: '/title-art/arcade-kind-band.webp',
    icon: 'kind-icon:music',
    tagline: 'Music game',
    roles: roles(['soloist', 'Soloist']),
  },
  {
    key: 'alien-midwife',
    title: 'Alien Midwife: A First Shift',
    shortTitle: 'Alien Midwife',
    route: '/play/alien-midwife',
    conductorSlug: 'alien-midwife',
    image: '/alien-midwife/link-preview.webp',
    titleArt: '/title-art/arcade-alien-midwife.webp',
    icon: 'kind-icon:egg',
    tagline: 'Body-horror puzzle comedy',
    roles: roles(['patient', 'Patient'], ['partner', 'Partner']),
  },
  {
    key: 'wizbattle',
    title: 'WizBattle: Death Is Just Your Next Mutation',
    shortTitle: 'WizBattle',
    route: '/play/wizbattle',
    conductorSlug: 'wizbattle',
    image: '/wizbattle/link-preview.webp',
    titleArt: '/title-art/arcade-wizbattle.webp',
    icon: 'kind-icon:swords',
    tagline: 'Mutant arena shooter',
    roles: roles(['contestant', 'Contestant']),
  },
  {
    key: 'zuzu-pinball',
    title: 'Zuzu · The Last Bell',
    shortTitle: 'Pinball',
    route: '/play/zuzu-pinball',
    conductorSlug: 'zuzu-pinball',
    image: '/zuzu-pinball/last-bell-cover.webp',
    titleArt: '/title-art/arcade-zuzu-pinball.webp',
    icon: 'kind-icon:target',
    tagline: 'Pinball table',
    world: 'zuzu',
    roles: roles(
      ['table-hero', 'Table hero'],
      ['mode', 'Mode star'],
      ['toy', 'Table toy'],
    ),
  },
  {
    key: 'emperor-of-dust',
    title: 'Emperor of Dust: Fifty Days',
    shortTitle: 'Emperor of Dust',
    route: '/play/emperor-of-dust',
    conductorSlug: 'emperor-of-dust',
    image: '/emperor-of-dust/tab-card.webp',
    titleArt: '/title-art/arcade-emperor-of-dust.webp',
    icon: 'kind-icon:crown',
    tagline: 'Fortress story',
    world: 'zuzu',
    roles: roles(
      ['follower', 'Follower'],
      ['npc', 'Court character'],
      ['faction', 'Faction'],
    ),
  },
  {
    key: 'comet-city-academy',
    title: 'Prom of Doom',
    shortTitle: 'Prom of Doom',
    route: '/play/comet-city-academy',
    conductorSlug: 'comet-city-academy',
    image: '/comet-city-academy/link-preview.webp',
    titleArt: '/title-art/arcade-comet-city-academy.webp',
    icon: 'kind-icon:star',
    tagline: 'Superhero school',
    world: 'comet-city',
    roles: roles(
      ['student', 'Student'],
      ['henchman', 'Henchman'],
      ['faculty', 'Faculty'],
      ['guest', 'Guest'],
      ['npc', 'Supporting cast'],
    ),
  },
  {
    key: 'superfamous',
    title: 'Superfamous',
    shortTitle: 'Superfamous',
    route: '/play/superfamous',
    conductorSlug: 'superfamous',
    image: '/images/channels/arcade/superfamous.webp',
    titleArt: '/title-art/arcade-superfamous.webp',
    icon: 'kind-icon:camera',
    tagline: 'Celebrity board game',
    world: 'comet-city',
    roles: roles(
      ['hero', 'Hero card'],
      ['rival', 'Rival'],
      ['henchman', 'Henchman'],
    ),
  },
  {
    key: 'game-of-captains',
    title: 'Space Couch',
    shortTitle: 'Space Couch',
    route: '/play/game-of-captains',
    conductorSlug: 'game-of-captains',
    image: '/game-of-captains/link-preview.webp',
    titleArt: '/title-art/arcade-game-of-captains.webp',
    icon: 'kind-icon:compass',
    tagline: 'Couch space opera',
    roles: roles(
      ['captain', 'Captain'],
      ['crew', 'Crew'],
      ['redshirt', 'Redshirt'],
      ['alien', 'Alien'],
      ['nemesis', 'Nemesis'],
    ),
  },
  {
    key: 'deepheart',
    title: 'Deepheart',
    shortTitle: 'Deepheart',
    route: '/play/deepheart',
    conductorSlug: 'deepheart',
    image: '/api/deepheart/art/288411',
    icon: 'kind-icon:theater',
    tagline: 'Dungeon deckbuilder',
    roles: roles(
      ['delver', 'Delver'],
      ['deity', 'Deity'],
      ['monster', 'Monster'],
      ['boss', 'Boss'],
      ['figure', 'Figure'],
    ),
  },
  {
    key: 'ecotone',
    title: 'Ecotone',
    shortTitle: 'Ecotone',
    route: '/play/ecotone',
    conductorSlug: 'weird-humboldt',
    image: '/ecotone/scenes/prologue-meadow.webp',
    titleArt: '/title-art/arcade-ecotone.webp',
    icon: 'kind-icon:pine',
    tagline: 'Humboldt adventure',
    roles: roles(
      ['companion', 'Companion'],
      ['follower', 'Follower'],
      ['archetype', 'Archetype'],
      ['npc', 'Local'],
    ),
  },
  {
    key: 'rainbow-bullet-hell-space-princess',
    title: 'Rainbow Bullet Hell Space Princess',
    shortTitle: 'Space Princess',
    route: '/play/rainbow-bullet-hell-space-princess',
    conductorSlug: 'rainbow-bullet-hell-space-princess',
    image: '/rainbow-bullet-hell-space-princess/link-preview.webp',
    titleArt: '/title-art/arcade-rainbow-bullet-hell-space-princess.webp',
    icon: 'kind-icon:rocket',
    tagline: 'Bullet-hell shooter',
    roles: roles(
      ['princess', 'Princess pilot'],
      ['companion', 'Companion'],
      ['boss', 'Boss'],
      ['guardian', 'Guardian'],
    ),
  },
  {
    key: 'save-the-plumber',
    title: 'Save the Plumber',
    shortTitle: 'Save the Plumber',
    route: '/play/save-the-plumber',
    conductorSlug: 'save-the-plumber',
    image: '/save-the-plumber/link-preview.webp',
    titleArt: '/title-art/arcade-save-the-plumber.webp',
    icon: 'kind-icon:wrench',
    tagline: 'Platformer',
    roles: roles(
      ['heroine', 'Heroine'],
      ['rescue', 'Rescue'],
      ['boss', 'Boss'],
    ),
  },
  {
    key: 'crystal-street',
    title: 'Terrors on Crystal Street',
    shortTitle: 'Crystal Street',
    route: '/play/crystal-street',
    conductorSlug: 'crystal-street',
    image: '/crystal-street/link-preview.webp',
    titleArt: '/title-art/arcade-crystal-street.webp',
    icon: 'kind-icon:mask',
    tagline: '80s horror cards',
    roles: roles(
      ['avatar', 'Avatar'],
      ['villain', 'Villain'],
      ['resident', 'Resident'],
    ),
  },
  {
    key: 'monstrique',
    title: 'Monstrique · The Last Call',
    shortTitle: 'Monstrique',
    route: '/play/monstrique',
    conductorSlug: 'monstress-convention',
    image: '/monstrique/link-preview.webp',
    titleArt: '/title-art/arcade-monstrique.webp',
    icon: 'kind-icon:movie',
    tagline: 'Monster mystery',
    roles: roles(
      ['lead', 'Lead'],
      ['suspect', 'Suspect'],
      ['celebrity', 'Celebrity'],
      ['victim', 'Victim'],
      ['local', 'Local'],
    ),
  },
  {
    key: 'ruler-hooked',
    title: 'The Ruler Is Hooked',
    shortTitle: 'Ruler Is Hooked',
    route: '/play/ruler-hooked',
    conductorSlug: 'ruler-hooked',
    image: '/images/channels/arcade/ruler-hooked.webp',
    titleArt: '/title-art/arcade-ruler-hooked.webp',
    icon: 'kind-icon:water',
    tagline: 'Fishing kingdom',
    roles: roles(
      ['court', 'Court'],
      ['petitioner', 'Petitioner'],
      ['catch', 'Catch'],
    ),
  },
  {
    key: 'slime-city',
    title: 'Slime City',
    shortTitle: 'Slime City',
    route: '/play/slime-city',
    conductorSlug: 'slime-city',
    image: '/slime-city/link-preview.webp',
    icon: 'kind-icon:cat',
    tagline: 'Alley card battler',
    roles: roles(
      ['crew-boss', 'Crew boss'],
      ['card', 'Creature card'],
      ['mercenary', 'Mercenary card'],
      ['story', 'Story character'],
    ),
  },
  {
    key: 'aquarium',
    title: 'Cthulhuquarium',
    shortTitle: 'Cthulhuquarium',
    route: '/play/aquarium',
    conductorSlug: 'cthulhuquarium',
    image: '/images/channels/arcade/aquarium.webp',
    titleArt: '/title-art/arcade-aquarium.webp',
    icon: 'kind-icon:fish',
    tagline: 'Eldritch aquarium',
    roles: roles(['creature', 'Creature']),
  },
  {
    key: 'hopeful-hues',
    title: 'Hopeful Hues',
    shortTitle: 'Hopeful Hues',
    route: '/play/hopeful-hues',
    conductorSlug: 'hopeful-hues',
    image: '/images/channels/arcade/hopeful-hues.webp',
    titleArt: '/title-art/arcade-hopeful-hues.webp',
    icon: 'kind-icon:hopeful-hues',
    tagline: 'Hopecore match-three',
    roles: roles(['hero', 'World hero'], ['companion', 'Companion']),
  },
  {
    key: 'bespoke-abode',
    title: 'Bespoke Abode',
    shortTitle: 'Bespoke Abode',
    route: '/play/bespoke-abode',
    conductorSlug: 'bespoke-abode',
    image: '/images/channels/arcade/bespoke-abode.webp',
    titleArt: '/title-art/arcade-bespoke-abode.webp',
    icon: 'kind-icon:home',
    tagline: 'Room designer',
    roles: roles(['piece', 'Furniture'], ['guest', 'Guest']),
  },
  {
    key: 'checkmate-chaos',
    title: 'Checkmate Chaos',
    shortTitle: 'Checkmate Chaos',
    route: '/play/checkmate-chaos',
    conductorSlug: 'checkmate-chaos',
    image: '/images/channels/arcade/checkmate-chaos.webp',
    titleArt: '/title-art/arcade-checkmate-chaos.webp',
    icon: 'kind-icon:cards',
    tagline: 'Chess card battler',
    roles: roles(['piece', 'Piece'], ['champion', 'Champion']),
  },
  {
    key: 'shifting-desks',
    title: 'Downward Mobility',
    shortTitle: 'Downward Mobility',
    route: '/play/shifting-desks',
    conductorSlug: 'shifting-desks',
    image: '/images/channels/arcade/shifting-desks.webp',
    titleArt: '/title-art/arcade-shifting-desks.webp',
    icon: 'kind-icon:folder',
    tagline: 'Corporate survival',
    roles: roles(['employee', 'Employee'], ['manager', 'Manager']),
  },
  {
    key: 'memory',
    title: 'Memory Dungeon',
    shortTitle: 'Memory Dungeon',
    route: '/play/memory',
    conductorSlug: 'memory-dungeon',
    image: '/images/channels/arcade/experiments.webp',
    titleArt: '/title-art/arcade-experiments.webp',
    icon: 'kind-icon:dungeon',
    tagline: 'Card-matching dungeon',
    roles: roles(['card', 'Card'], ['boss', 'Boss']),
  },
  {
    key: 'sliding-tile-gallery',
    title: 'Sliding Tile Gallery',
    shortTitle: 'Sliding Tiles',
    route: '/play/sliding-tile-gallery',
    conductorSlug: 'kind-sliding-tile-gallery',
    image: '/sliding-tile-gallery/link-preview.webp',
    titleArt: '/title-art/arcade-sliding-tile-gallery.webp',
    icon: 'kind-icon:gridsquare',
    tagline: 'Postcard puzzles',
    roles: roles(['postcard', 'Postcard']),
  },
]

// Where each game keeps its cast today. An add-to-game Todo names these files
// so the agent who wires a new resource in starts in the right place.
export const GAME_CAST_SOURCES: Readonly<Record<string, readonly string[]>> = {
  'zuzu-showdown': ['utils/zuzuShowdown/fighters/'],
  'zuzu-ghost-trail': ['utils/arcade/ghostTrail/'],
  'zuzu-gamebook': ['utils/zuzuGamebook/cast.ts'],
  'zuzu-shifting-lands': ['utils/shiftingLands/'],
  'kind-band': ['utils/kindBand/stage/'],
  'zuzu-pinball': ['utils/arcade/games/zuzuPinball3d.ts'],
  'emperor-of-dust': [
    'utils/emperorOfDust/fortress/followers.ts',
    'utils/emperorOfDust/fortress/npcs.ts',
    'utils/emperorOfDust/fortress/castArt.ts',
  ],
  'comet-city-academy': [
    'utils/cometAcademy/identityArcs.json',
    'utils/cometAcademy/villainHenchmen.json',
    'utils/cometAcademy/octoberCast.ts',
    'utils/cometAcademy/guestIdentities.ts',
  ],
  superfamous: ['utils/cometAcademy/identityArcs.json', 'utils/superfamous/'],
  'game-of-captains': [
    'utils/gameOfCaptains/rules.ts',
    'utils/gameOfCaptains/crewAssignments.ts',
    'utils/gameOfCaptains/characterDossiers.ts',
    'utils/gameOfCaptains/redshirts.ts',
    'utils/gameOfCaptains/alienSpecies.ts',
  ],
  deepheart: [
    'utils/deepheart/roster.ts',
    'utils/deepheart/court.ts',
    'utils/playbookKit/games/deepheart.ts',
  ],
  ecotone: ['utils/ecotone/content.ts', 'utils/ecotone/mysteries/cases/'],
  'rainbow-bullet-hell-space-princess': [
    'utils/arcade/games/rainbowPilots.ts',
    'utils/arcade/games/rainbowPilotArcs.ts',
  ],
  'save-the-plumber': [
    'utils/arcade/games/savePlumberRoster.ts',
    'utils/arcade/games/savePlumberWorlds.ts',
  ],
  'crystal-street': ['utils/crystalStreet/'],
  monstrique: ['utils/monstrique/', 'utils/monstressConvention/'],
  'ruler-hooked': [
    'utils/rulerHooked/content.ts',
    'utils/rulerHooked/artPrompts.ts',
  ],
  'slime-city': ['utils/slimeCity/', 'utils/slimeCity/dossiers/'],
  aquarium: ['utils/cthulhuquariumCanon.generated.ts', 'pages/play/aquarium/'],
  'hopeful-hues': ['pages/play/hopeful-hues.vue'],
  'bespoke-abode': ['utils/bespokeAbode/'],
  'checkmate-chaos': ['utils/checkmateChaos/'],
  'shifting-desks': ['utils/shiftingDesks/'],
  memory: ['utils/memoryDungeon/'],
  'sliding-tile-gallery': ['utils/slidingTileGallery/'],
}

// The role the Add to a game picker opens on, when a game has a better first
// guess for a kind of resource than its first cast role.
const DEFAULT_ROLES: Readonly<
  Record<string, Partial<Record<GameAppearanceEntityType, string>>>
> = {
  'zuzu-showdown': { dream: 'stage' },
  'zuzu-pinball': { reward: 'toy', dream: 'mode' },
  'emperor-of-dust': { dream: 'faction', facet: 'faction' },
  'game-of-captains': { monster: 'alien' },
  deepheart: { monster: 'monster' },
  'slime-city': { monster: 'card' },
  'bespoke-abode': { reward: 'piece' },
  'checkmate-chaos': { reward: 'piece' },
  memory: { reward: 'card', monster: 'card' },
  'sliding-tile-gallery': { dream: 'postcard' },
}

const REGISTRY_BY_KEY = new Map(GAME_REGISTRY.map((game) => [game.key, game]))

export function findGame(
  key: string | null | undefined,
): GameRegistryEntry | null {
  if (!key) return null
  return REGISTRY_BY_KEY.get(key) ?? null
}

export function isGameKey(value: unknown): value is string {
  return typeof value === 'string' && REGISTRY_BY_KEY.has(value)
}

export function gameRoleLabel(
  gameKey: string | null | undefined,
  role: string | null | undefined,
): string {
  if (!role) return ''
  const game = findGame(gameKey)
  const match = game?.roles.find((entry) => entry.key === role)
  if (match) return match.label
  return role
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function isGameRole(gameKey: string, role: unknown): role is string {
  if (typeof role !== 'string') return false
  return findGame(gameKey)?.roles.some((entry) => entry.key === role) ?? false
}

export function gameCastSources(gameKey: string): readonly string[] {
  return GAME_CAST_SOURCES[gameKey] ?? []
}

export function defaultGameRole(
  gameKey: string,
  entityType: GameAppearanceEntityType,
): string {
  const game = findGame(gameKey)
  if (!game) return 'cameo'
  const preferred = DEFAULT_ROLES[game.key]?.[entityType]
  if (preferred && isGameRole(game.key, preferred)) return preferred
  if (entityType === 'character' || entityType === 'monster') {
    return game.roles[0]?.key ?? 'cameo'
  }
  return 'cameo'
}
