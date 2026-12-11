export type SfScreen =
  | 'title'
  | 'standard'
  | 'versus'
  | 'legacy'
  | 'deck'
  | 'quests'
  | 'achievements'
  | 'scrapbook'
  | 'settings'

export type SfMenuState = 'ready' | 'preview' | 'planned'

export interface SfMenuEntry {
  id: Exclude<SfScreen, 'title'>
  title: string
  blurb: string
  icon: string
  state: SfMenuState
}

export const SF_MENU: SfMenuEntry[] = [
  {
    id: 'standard',
    title: 'Standard Game',
    blurb: 'Eight rounds against CPU rivals',
    icon: 'kind-icon:star',
    state: 'planned',
  },
  {
    id: 'versus',
    title: 'Versus',
    blurb: 'Sealed bids against the CPU or friends',
    icon: 'kind-icon:swords',
    state: 'ready',
  },
  {
    id: 'legacy',
    title: 'Legacy',
    blurb: 'One long career, start to finale',
    icon: 'kind-icon:map',
    state: 'preview',
  },
  {
    id: 'deck',
    title: 'NPC Deck',
    blurb: 'Forty-eight people, six roles each',
    icon: 'kind-icon:cards',
    state: 'preview',
  },
  {
    id: 'quests',
    title: 'Daily Quests',
    blurb: 'Daily, weekly and evergreen',
    icon: 'kind-icon:calendar',
    state: 'ready',
  },
  {
    id: 'achievements',
    title: 'Achievements',
    blurb: 'Twelve ways to be remembered',
    icon: 'kind-icon:trophy',
    state: 'ready',
  },
  {
    id: 'scrapbook',
    title: 'Scrapbook',
    blurb: 'Dossiers of finished heroes',
    icon: 'kind-icon:book',
    state: 'ready',
  },
  {
    id: 'settings',
    title: 'Settings',
    blurb: 'Sound, text and motion',
    icon: 'kind-icon:gear',
    state: 'ready',
  },
]

export interface SfPlan {
  heading: string
  summary: string
  items: { title: string; detail: string }[]
}

export const SF_PLANS: Record<
  Exclude<SfScreen, 'title' | 'deck' | 'settings'>,
  SfPlan
> = {
  standard: {
    heading: 'Standard Game',
    summary:
      'A twenty-minute match for two to four players. The rules are being proven with bots first, then a first playable against the CPU.',
    items: [
      {
        title: 'Start as a nobody',
        detail:
          'Pick a power and an affinity from your own hand to become one of forty-eight people, with one power and three attribute levels.',
      },
      {
        title: 'Grow into three forms',
        detail:
          'Hit your stat goals to gain a level 2 and a level 3 power, each with a new look. Powers of characters nobody is playing are open for anyone to grab.',
      },
      {
        title: 'Seal your bid',
        detail:
          'Split Action Tokens across the board in secret and add Plot Armor where you expect a fight.',
      },
      {
        title: 'Showdowns',
        detail:
          'Contested cards are superhero duels. The runner-up still takes something home.',
      },
      {
        title: 'Build a legend',
        detail:
          'Discover powers, draft a sidekick, a love interest and a nemesis, and chase headlines.',
      },
      {
        title: 'Reinforce your cast',
        detail:
          'Put tokens on one of your own roles to upgrade it for good. Every character has a stronger bonus once their role is reinforced.',
      },
      {
        title: 'Face the grand villain',
        detail:
          'Round eight is the final confrontation. Fail and the villain tops the standings.',
      },
    ],
  },
  versus: {
    heading: 'Versus',
    summary:
      'Playable now on one device against the CPU or friends. Next: the same match online, played asynchronously with sealed bids held by the server.',
    items: [
      {
        title: 'Friend and open challenges',
        detail: 'Invite a friend or take the next open seat.',
      },
      {
        title: 'Sealed until everyone commits',
        detail:
          'Nobody sees a bid early. Psychic reads are the only exception.',
      },
      {
        title: 'Turn timers',
        detail: 'A missed turn plays a safe default bid, never a forfeit.',
      },
      {
        title: 'Rematch',
        detail: 'Same table, new villain, new deck order.',
      },
    ],
  },
  legacy: {
    heading: 'Legacy',
    summary:
      'A longer self-contained career on the same rules. Nothing carries from one run to the next.',
    items: [
      {
        title: 'Three acts',
        detail: 'Origin, rise and reckoning on a branching city map.',
      },
      {
        title: 'Escalating antagonists',
        detail: 'A lieutenant per act before the grand villain.',
      },
      {
        title: 'Five relationship roles',
        detail: "Adds the Nemesis's Partner and the Super Team or Syndicate.",
      },
      {
        title: 'Advanced powers',
        detail: 'Two-attribute and morality-bound powers appear from act two.',
      },
      {
        title: 'Several endings',
        detail: 'Hero, villain, antihero and sell-out finales, each a dossier.',
      },
    ],
  },
  quests: {
    heading: 'Quests',
    summary:
      'Daily, weekly and evergreen goals. Rewards are profile themes, scrapbook pages and other cosmetics only, so every match starts even.',
    items: [
      {
        title: 'Daily · Front Page',
        detail: 'Earn three headlines in one game.',
      },
      {
        title: 'Daily · Insurance',
        detail: 'Get a Plot Armor hedge refunded.',
      },
      {
        title: 'Daily · Meet the Cast',
        detail: 'Draft an NPC you have never drafted.',
      },
      {
        title: 'Weekly · Both Sides',
        detail: 'Finish one game as a hero and one as a villain.',
      },
      {
        title: 'Weekly · Three Villains',
        detail: 'Face three different grand villain schemes.',
      },
      {
        title: 'Evergreen · Full Roster',
        detail: 'Draft all forty-eight NPCs across your games.',
      },
      {
        title: 'Evergreen · Every Attribute',
        detail: 'Win a game led by each of the six attributes.',
      },
      {
        title: 'Evergreen · Every Scheme',
        detail: 'Stop all six grand villain schemes.',
      },
    ],
  },
  achievements: {
    heading: 'Achievements',
    summary: 'Twelve badges for the first set, each with its own artwork.',
    items: [
      { title: 'Overnight Sensation', detail: 'Win your first game.' },
      { title: 'Saved by the Script', detail: 'Win a showdown on Plot Armor.' },
      { title: 'Underdog Story', detail: 'Win after trailing in round five.' },
      { title: 'Saint', detail: 'Win at the top of the morality scale.' },
      { title: 'Menace', detail: 'Win at the bottom of the morality scale.' },
      {
        title: 'It Is Complicated',
        detail: 'Cash in your nemesis in the final round.',
      },
      {
        title: 'Power Couple',
        detail: 'Win with a love interest and a matching power.',
      },
      { title: 'Mind Reader', detail: 'Win a showdown after a psychic read.' },
      {
        title: 'Not On My Watch',
        detail: 'Put the most into the final confrontation.',
      },
      {
        title: 'Hostile Takeover',
        detail: "Hijack three of the grand villain's schemes in one game.",
      },
      {
        title: 'Self-Made',
        detail: 'Raise one attribute to five in a Standard game.',
      },
      {
        title: 'The City Is Theirs Now',
        detail: 'Finish a game the grand villain won.',
      },
    ],
  },
  scrapbook: {
    heading: 'Scrapbook',
    summary:
      'Every finished hero leaves a dossier: a souvenir, never a head start.',
    items: [
      {
        title: 'Hero dossiers',
        detail:
          'Identity, attributes, powers, alignment, cast and career highlights.',
      },
      {
        title: 'Comic covers',
        detail: 'A collectible cover drawn from what actually happened.',
      },
      {
        title: 'Villains faced',
        detail: 'Each grand villain and scheme you have met.',
      },
      { title: 'Cast you have met', detail: 'NPCs and the roles they played.' },
    ],
  },
}

export interface SfSoundCue {
  id: string
  moment: string
  kind: 'music' | 'effect'
}

export const SF_SOUND_PLAN: SfSoundCue[] = [
  { id: 'title-theme', moment: 'Title screen', kind: 'music' },
  { id: 'table-loop', moment: 'Planning a bid', kind: 'music' },
  { id: 'finale-theme', moment: 'Final confrontation', kind: 'music' },
  { id: 'token-place', moment: 'Placing a token', kind: 'effect' },
  { id: 'bid-seal', moment: 'Sealing a bid', kind: 'effect' },
  { id: 'reveal', moment: 'Bids revealed', kind: 'effect' },
  { id: 'showdown-hit', moment: 'Showdown beat', kind: 'effect' },
  { id: 'plot-armor', moment: 'Plot Armor spent or refunded', kind: 'effect' },
  { id: 'power-discovered', moment: 'Power discovered', kind: 'effect' },
  { id: 'npc-recruited', moment: 'NPC drafted', kind: 'effect' },
  { id: 'headline', moment: 'Headline printed', kind: 'effect' },
  { id: 'doom', moment: 'Doom advances', kind: 'effect' },
]

export const SF_TEXT_SIZES = ['small', 'medium', 'large'] as const
export type SfTextSize = (typeof SF_TEXT_SIZES)[number]

export const SF_SKINS = ['marquee', 'midnight', 'emerald'] as const
export type SfSkin = (typeof SF_SKINS)[number]

export const SF_READING_PACES = ['instant', 'normal', 'slow'] as const
export type SfReadingPace = (typeof SF_READING_PACES)[number]

export interface SfSettings {
  music: number
  effects: number
  textSize: SfTextSize
  reducedMotion: boolean
  highContrast: boolean
  skin: SfSkin
  readingPace: SfReadingPace
}

export const SF_DEFAULT_SETTINGS: SfSettings = {
  music: 70,
  effects: 80,
  textSize: 'medium',
  reducedMotion: false,
  highContrast: false,
  skin: 'marquee',
  readingPace: 'instant',
}

export const SF_TEXT_SCALE: Record<SfTextSize, number> = {
  small: 0.9,
  medium: 1,
  large: 1.15,
}

function level(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : fallback
}

export function parseSfSettings(raw: string | null): SfSettings {
  if (!raw) return { ...SF_DEFAULT_SETTINGS }
  try {
    const data = JSON.parse(raw) as Partial<SfSettings>
    return {
      music: level(data.music, SF_DEFAULT_SETTINGS.music),
      effects: level(data.effects, SF_DEFAULT_SETTINGS.effects),
      textSize: SF_TEXT_SIZES.includes(data.textSize as SfTextSize)
        ? (data.textSize as SfTextSize)
        : SF_DEFAULT_SETTINGS.textSize,
      reducedMotion: data.reducedMotion === true,
      highContrast: data.highContrast === true,
      skin: SF_SKINS.includes(data.skin as SfSkin)
        ? (data.skin as SfSkin)
        : SF_DEFAULT_SETTINGS.skin,
      readingPace: SF_READING_PACES.includes(data.readingPace as SfReadingPace)
        ? (data.readingPace as SfReadingPace)
        : SF_DEFAULT_SETTINGS.readingPace,
    }
  } catch {
    return { ...SF_DEFAULT_SETTINGS }
  }
}
