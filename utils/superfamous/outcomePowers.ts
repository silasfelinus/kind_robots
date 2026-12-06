import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfCityGame } from './cityGame'
import type { SfActivityId } from './locations'
import type { SfPowerLevel } from './powers'
import { sfDraftTokens } from './draftMatch'
import type { SfDraftRole } from './draftCast'

export type SfOutcomePowerId =
  | 'pilot-light'
  | 'bedrock'
  | 'overclock'
  | 'rekindle'
  | 'seismic'
  | 'depth-charge'
  | 'pressure-suit'
  | 'jetstream'
  | 'iron-palm'
  | 'hivelink'
  | 'stormsong'
  | 'solar-core'
  | 'reckless-leap'
  | 'blade-oath'
  | 'many-hands'
  | 'call-response'
  | 'flashover'
  | 'abyssal-form'
  | 'supernova'
  | 'continental-drift'
  | 'heat-shield'
  | 'anchor'
  | 'undertow'
  | 'floodgate'
  | 'eureka-moment'
  | 'mantle'
  | 'encore'
  | 'standing-ovation'
  | 'phoenix-cycle'
  | 'murmuration'
  | 'halo'
  | 'judgment'
  | 'rapport'
  | 'thermite-gauntlet'
  | 'foundry'
  | 'hydraulic-rescue'
  | 'spring-steel'
  | 'legacy-armor'
  | 'livestream'
  | 'breaking-news'
  | 'grimoire'
  | 'blood-legacy'
  | 'leviathan'
  | 'grapevine'
  | 'cape-takes-over'
  | 'perfect-choreography'
  | 'perfect-stranger'
  | 'finish-line'
  | 'knit-the-city'
  | 'mirror-world'
  | 'sacred-geometry'
  | 'proof-by-contradiction'
  | 'showstopper'
  | 'hard-light'
  | 'cloudform'
  | 'tidecaller'
  | 'xenotech'
  | 'gate-of-return'
  | 'many-me'
  | 'featherweight'
  | 'memory-palace'
  | 'tidal-mind'
  | 'emotional-current'
  | 'fourth-wall'
  | 'abyssal-choir'
  | 'royal-seal'
  | 'collective'
  | 'stone-memory'
  | 'prophecy'
  | 'rumor-mill'
type Trigger =
  | 'armor-loss'
  | 'loss'
  | 'cleared'
  | 'contest-win'
  | 'ordinary'
  | 'villain-choice'
  | 'uncontested'
  | 'armor-win'
  | 'two-wins'
  | 'unused'
  | 'two-ordinary'
  | 'mixed-wins'
  | 'shared-villain'
  | 'role-ordinary'
  | 'split-bid'
  | 'unarmored'
  | 'gear-ordinary'
  | 'repeat-ordinary'
  | 'rival-ordinary'
  | 'recruited-role'
  | 'reinforced-role'
type Resource = 'armor' | 'credits' | 'renown' | 'contribution'
interface Face {
  trigger: Trigger
  target: SfActivityId | 'any' | 'foil' | 'hijack'
  gain: Resource
  amount: number
  cost?: 'armor' | 'credits'
  price?: number
  role?: SfDraftRole
}
interface OutcomeDefinition {
  id: SfOutcomePowerId
  identity: SignaturePowerId
  level: SfPowerLevel
  phase: 'reward'
  limit: 'round' | 'game'
  hero: Face
  villain: Face
}

export const SF_OUTCOME_POWERS: readonly OutcomeDefinition[] = [
  {
    id: 'pilot-light',
    identity: 'accident-fire',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'loss',
      target: 'patrol',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'bedrock',
    identity: 'accident-earth',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'cleared',
      target: 'villain',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'villain',
      gain: 'armor',
      amount: 1,
    },
  },
  {
    id: 'overclock',
    identity: 'accident-genius',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'training',
      gain: 'credits',
      amount: 1,
    },
    villain: {
      trigger: 'ordinary',
      target: 'research',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'rekindle',
    identity: 'mutant-fire',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'any',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'loss',
      target: 'any',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'seismic',
    identity: 'mutant-earth',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'villain',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'villain',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'depth-charge',
    identity: 'mutant-water',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'villain-choice',
      target: 'foil',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'villain-choice',
      target: 'hijack',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'pressure-suit',
    identity: 'tech-water',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'armor-loss',
      target: 'unknown',
      gain: 'armor',
      amount: 1,
    },
  },
  {
    id: 'jetstream',
    identity: 'tech-air',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'uncontested',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'uncontested',
      target: 'research',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'iron-palm',
    identity: 'magic-discipline',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'armor-win',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
  },
  {
    id: 'hivelink',
    identity: 'alien-social',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'two-wins',
      target: 'any',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'two-wins',
      target: 'any',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'stormsong',
    identity: 'magic-air',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'villain',
      gain: 'credits',
      amount: 1,
    },
    villain: {
      trigger: 'loss',
      target: 'villain',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'solar-core',
    identity: 'alien-fire',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'unused',
      target: 'any',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'unused',
      target: 'any',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'reckless-leap',
    identity: 'magic-earth',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'any',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'any',
      gain: 'renown',
      amount: 1,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'blade-oath',
    identity: 'alien-discipline',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'networking',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'many-hands',
    identity: 'mutant-discipline',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'two-ordinary',
      target: 'any',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'mixed-wins',
      target: 'any',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'call-response',
    identity: 'accident-social',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'shared-villain',
      target: 'any',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'any',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'flashover',
    identity: 'accident-fire',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'ordinary',
      target: 'villain',
      gain: 'contribution',
      amount: 2,
      cost: 'armor',
      price: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'patrol',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 2,
    },
  },
  {
    id: 'abyssal-form',
    identity: 'mutant-water',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'ordinary',
      target: 'villain',
      gain: 'contribution',
      amount: 3,
      cost: 'armor',
      price: 2,
    },
    villain: {
      trigger: 'armor-win',
      target: 'any',
      gain: 'renown',
      amount: 2,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'supernova',
    identity: 'alien-fire',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'ordinary',
      target: 'villain',
      gain: 'contribution',
      amount: 3,
      cost: 'credits',
      price: 2,
    },
    villain: {
      trigger: 'armor-win',
      target: 'any',
      gain: 'renown',
      amount: 3,
      cost: 'armor',
      price: 2,
    },
  },
  {
    id: 'continental-drift',
    identity: 'mutant-earth',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'cleared',
      target: 'villain',
      gain: 'contribution',
      amount: 2,
    },
    villain: {
      trigger: 'contest-win',
      target: 'villain',
      gain: 'renown',
      amount: 2,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'heat-shield',
    identity: 'accident-fire',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'any',
      gain: 'armor',
      amount: 2,
    },
    villain: {
      trigger: 'armor-win',
      target: 'patrol',
      gain: 'credits',
      amount: 2,
    },
  },
  {
    id: 'anchor',
    identity: 'accident-earth',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'cleared',
      target: 'patrol',
      gain: 'armor',
      amount: 2,
    },
    villain: {
      trigger: 'contest-win',
      target: 'training',
      gain: 'renown',
      amount: 1,
    },
  },
  {
    id: 'undertow',
    identity: 'accident-water',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'loss',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'uncontested',
      target: 'last-call',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'floodgate',
    identity: 'accident-water',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'cleared',
      target: 'villain',
      gain: 'contribution',
      amount: 3,
      cost: 'armor',
      price: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'patrol',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'eureka-moment',
    identity: 'accident-genius',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'two-ordinary',
      target: 'any',
      gain: 'credits',
      amount: 2,
    },
    villain: {
      trigger: 'ordinary',
      target: 'research',
      gain: 'renown',
      amount: 1,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'mantle',
    identity: 'accident-birthright',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'villain',
      gain: 'contribution',
      amount: 1,
      cost: 'armor',
      price: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'networking',
      gain: 'renown',
      amount: 1,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'encore',
    identity: 'accident-social',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'networking',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'networking',
      gain: 'renown',
      amount: 1,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'standing-ovation',
    identity: 'accident-social',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'mixed-wins',
      target: 'any',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 2,
    },
    villain: {
      trigger: 'two-wins',
      target: 'any',
      gain: 'renown',
      amount: 2,
    },
  },
  {
    id: 'phoenix-cycle',
    identity: 'mutant-fire',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'any',
      gain: 'armor',
      amount: 2,
      cost: 'credits',
      price: 1,
    },
    villain: {
      trigger: 'armor-win',
      target: 'any',
      gain: 'credits',
      amount: 2,
    },
  },
  {
    id: 'murmuration',
    identity: 'mutant-air',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'uncontested',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'ordinary',
      target: 'networking',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'halo',
    identity: 'mutant-birthright',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'cleared',
      target: 'any',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'ordinary',
      target: 'networking',
      gain: 'renown',
      amount: 1,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'judgment',
    identity: 'mutant-birthright',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'villain-choice',
      target: 'foil',
      gain: 'contribution',
      amount: 3,
      cost: 'armor',
      price: 1,
    },
    villain: {
      trigger: 'villain-choice',
      target: 'hijack',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'rapport',
    identity: 'mutant-social',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'networking',
      gain: 'credits',
      amount: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'networking',
      gain: 'credits',
      amount: 2,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'thermite-gauntlet',
    identity: 'tech-fire',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'cleared',
      target: 'patrol',
      gain: 'credits',
      amount: 1,
    },
    villain: {
      trigger: 'armor-win',
      target: 'villain',
      gain: 'credits',
      amount: 2,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'foundry',
    identity: 'tech-fire',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'ordinary',
      target: 'research',
      gain: 'armor',
      amount: 4,
      cost: 'credits',
      price: 2,
    },
    villain: {
      trigger: 'armor-win',
      target: 'any',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 2,
    },
  },
  {
    id: 'hydraulic-rescue',
    identity: 'tech-water',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'cleared',
      target: 'any',
      gain: 'armor',
      amount: 2,
      cost: 'credits',
      price: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'last-call',
      gain: 'credits',
      amount: 2,
    },
  },
  {
    id: 'spring-steel',
    identity: 'tech-discipline',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'uncontested',
      target: 'training',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'loss',
      target: 'patrol',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'legacy-armor',
    identity: 'tech-birthright',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'research',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'ordinary',
      target: 'last-call',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'livestream',
    identity: 'tech-social',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'patrol',
      gain: 'renown',
      amount: 1,
      cost: 'credits',
      price: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'networking',
      gain: 'credits',
      amount: 2,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'breaking-news',
    identity: 'tech-social',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'two-ordinary',
      target: 'any',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 2,
    },
    villain: {
      trigger: 'mixed-wins',
      target: 'any',
      gain: 'renown',
      amount: 3,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'grimoire',
    identity: 'magic-birthright',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'training',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'ordinary',
      target: 'unknown',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'blood-legacy',
    identity: 'magic-birthright',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'ordinary',
      target: 'patrol',
      gain: 'armor',
      amount: 3,
    },
    villain: {
      trigger: 'armor-win',
      target: 'any',
      gain: 'renown',
      amount: 3,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'leviathan',
    identity: 'alien-water',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'ordinary',
      target: 'villain',
      gain: 'contribution',
      amount: 3,
      cost: 'armor',
      price: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'unknown',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'grapevine',
    identity: 'psychic-social',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'networking',
      gain: 'credits',
      amount: 1,
    },
    villain: {
      trigger: 'loss',
      target: 'networking',
      gain: 'renown',
      amount: 1,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'cape-takes-over',
    identity: 'accident-birthright',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'role-ordinary',
      target: 'villain',
      gain: 'contribution',
      amount: 3,
      cost: 'armor',
      price: 1,
      role: 'sidekick',
    },
    villain: {
      trigger: 'role-ordinary',
      target: 'networking',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
      role: 'nemesis',
    },
  },
  {
    id: 'perfect-choreography',
    identity: 'mutant-discipline',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'split-bid',
      target: 'any',
      gain: 'armor',
      amount: 3,
    },
    villain: {
      trigger: 'mixed-wins',
      target: 'any',
      gain: 'renown',
      amount: 3,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'perfect-stranger',
    identity: 'mutant-social',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'role-ordinary',
      target: 'networking',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
      role: 'sidekick',
    },
    villain: {
      trigger: 'role-ordinary',
      target: 'networking',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
      role: 'nemesis',
    },
  },
  {
    id: 'finish-line',
    identity: 'tech-discipline',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'armor-loss',
      target: 'training',
      gain: 'armor',
      amount: 3,
    },
    villain: {
      trigger: 'loss',
      target: 'patrol',
      gain: 'credits',
      amount: 3,
    },
  },
  {
    id: 'knit-the-city',
    identity: 'magic-earth',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'villain',
      gain: 'contribution',
      amount: 1,
      cost: 'credits',
      price: 1,
    },
    villain: {
      trigger: 'unarmored',
      target: 'training',
      gain: 'renown',
      amount: 1,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'mirror-world',
    identity: 'magic-water',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'role-ordinary',
      target: 'unknown',
      gain: 'armor',
      amount: 3,
      role: 'sidekick',
    },
    villain: {
      trigger: 'role-ordinary',
      target: 'unknown',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
      role: 'nemesis',
    },
  },
  {
    id: 'sacred-geometry',
    identity: 'magic-discipline',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'unarmored',
      target: 'villain',
      gain: 'contribution',
      amount: 3,
    },
    villain: {
      trigger: 'unarmored',
      target: 'patrol',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'proof-by-contradiction',
    identity: 'magic-genius',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'shared-villain',
      target: 'any',
      gain: 'contribution',
      amount: 3,
      cost: 'credits',
      price: 1,
    },
    villain: {
      trigger: 'split-bid',
      target: 'research',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'showstopper',
    identity: 'magic-social',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'loss',
      target: 'networking',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'loss',
      target: 'networking',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'hard-light',
    identity: 'alien-fire',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'ordinary',
      target: 'villain',
      gain: 'contribution',
      amount: 2,
      cost: 'armor',
      price: 1,
    },
    villain: {
      trigger: 'armor-win',
      target: 'any',
      gain: 'credits',
      amount: 2,
    },
  },
  {
    id: 'cloudform',
    identity: 'alien-air',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'loss',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'loss',
      target: 'research',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'tidecaller',
    identity: 'alien-water',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'cleared',
      target: 'villain',
      gain: 'credits',
      amount: 1,
    },
    villain: {
      trigger: 'contest-win',
      target: 'research',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'xenotech',
    identity: 'alien-genius',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'gear-ordinary',
      target: 'training',
      gain: 'credits',
      amount: 2,
    },
    villain: {
      trigger: 'gear-ordinary',
      target: 'research',
      gain: 'credits',
      amount: 2,
    },
  },
  {
    id: 'gate-of-return',
    identity: 'alien-birthright',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'unused',
      target: 'any',
      gain: 'armor',
      amount: 2,
    },
    villain: {
      trigger: 'unused',
      target: 'any',
      gain: 'credits',
      amount: 2,
    },
  },
  {
    id: 'many-me',
    identity: 'alien-social',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'split-bid',
      target: 'villain',
      gain: 'contribution',
      amount: 1,
    },
    villain: {
      trigger: 'split-bid',
      target: 'networking',
      gain: 'renown',
      amount: 1,
      cost: 'credits',
      price: 1,
    },
  },
  {
    id: 'featherweight',
    identity: 'psychic-air',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'unused',
      target: 'any',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'unused',
      target: 'any',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'memory-palace',
    identity: 'psychic-earth',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'repeat-ordinary',
      target: 'patrol',
      gain: 'armor',
      amount: 2,
    },
    villain: {
      trigger: 'repeat-ordinary',
      target: 'research',
      gain: 'credits',
      amount: 2,
    },
  },
  {
    id: 'tidal-mind',
    identity: 'psychic-water',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'villain-choice',
      target: 'foil',
      gain: 'credits',
      amount: 1,
    },
    villain: {
      trigger: 'villain-choice',
      target: 'hijack',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'emotional-current',
    identity: 'psychic-water',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'armor-loss',
      target: 'any',
      gain: 'armor',
      amount: 2,
      cost: 'credits',
      price: 1,
    },
    villain: {
      trigger: 'loss',
      target: 'any',
      gain: 'credits',
      amount: 2,
      cost: 'armor',
      price: 1,
    },
  },
  {
    id: 'fourth-wall',
    identity: 'magic-social',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'rival-ordinary',
      target: 'networking',
      gain: 'armor',
      amount: 2,
      cost: 'credits',
      price: 1,
    },
    villain: {
      trigger: 'rival-ordinary',
      target: 'research',
      gain: 'renown',
      amount: 1,
    },
  },
  {
    id: 'abyssal-choir',
    identity: 'alien-water',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'recruited-role',
      target: 'any',
      gain: 'armor',
      amount: 2,
      role: 'sidekick',
    },
    villain: {
      trigger: 'recruited-role',
      target: 'any',
      gain: 'credits',
      amount: 2,
      role: 'nemesis',
    },
  },
  {
    id: 'royal-seal',
    identity: 'alien-birthright',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'recruited-role',
      target: 'any',
      gain: 'armor',
      amount: 1,
      role: 'sidekick',
    },
    villain: {
      trigger: 'recruited-role',
      target: 'any',
      gain: 'renown',
      amount: 1,
      role: 'nemesis',
    },
  },
  {
    id: 'collective',
    identity: 'alien-social',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      trigger: 'reinforced-role',
      target: 'villain',
      gain: 'contribution',
      amount: 3,
      cost: 'armor',
      price: 1,
      role: 'sidekick',
    },
    villain: {
      trigger: 'reinforced-role',
      target: 'networking',
      gain: 'renown',
      amount: 3,
      cost: 'credits',
      price: 1,
      role: 'nemesis',
    },
  },
  {
    id: 'stone-memory',
    identity: 'psychic-earth',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'repeat-ordinary',
      target: 'training',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'repeat-ordinary',
      target: 'unknown',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'prophecy',
    identity: 'psychic-birthright',
    level: 1,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'rival-ordinary',
      target: 'patrol',
      gain: 'armor',
      amount: 1,
    },
    villain: {
      trigger: 'rival-ordinary',
      target: 'last-call',
      gain: 'credits',
      amount: 1,
    },
  },
  {
    id: 'rumor-mill',
    identity: 'psychic-social',
    level: 2,
    phase: 'reward',
    limit: 'round',
    hero: {
      trigger: 'recruited-role',
      target: 'any',
      gain: 'credits',
      amount: 2,
      role: 'love',
    },
    villain: {
      trigger: 'recruited-role',
      target: 'any',
      gain: 'credits',
      amount: 1,
      role: 'nemesis',
    },
  },
]

export function sfOutcomePower(id: string) {
  return SF_OUTCOME_POWERS.find((power) => power.id === id)
}

export function sfOutcomeFace(game: SfCityGame, seat: number, id: string) {
  const def = sfOutcomePower(id)
  return def && game.powers[seat] ? def[game.powers[seat]!.face] : undefined
}

export function sfOutcomeEligible(
  game: SfCityGame,
  seat: number,
  face: Face,
): boolean {
  const { match, villain } = game
  const player = match.seats[seat]
  if (!player || (face.cost && player[face.cost] < (face.price ?? 0)))
    return false
  const outcomes = match.outcomes
  const bids = match.bids[seat] ?? []
  const won = outcomes.filter((lane) => lane.winners.includes(seat))
  const hasOrdinary = (lane: (typeof outcomes)[number]) =>
    lane.grants.some((grant) => grant.seat === seat && grant.ordinary)
  const targeted = outcomes.filter(
    (lane) => face.target === 'any' || lane.id === face.target,
  )
  const participated = (lane: (typeof outcomes)[number]) =>
    bids.some((bid) => bid.id === lane.id)
  const spent = (lane: (typeof outcomes)[number]) =>
    lane.contested && bids.some((bid) => bid.id === lane.id && bid.armor > 0)
  switch (face.trigger) {
    case 'armor-loss':
      return targeted.some(
        (lane) => spent(lane) && !lane.winners.includes(seat),
      )
    case 'loss':
      return targeted.some(
        (lane) =>
          lane.contested && participated(lane) && !lane.winners.includes(seat),
      )
    case 'cleared':
      return targeted.some((lane) =>
        lane.grants.some((grant) => grant.seat === seat && grant.cleared > 0),
      )
    case 'contest-win':
      return targeted.some(
        (lane) => lane.contested && lane.winners.includes(seat),
      )
    case 'ordinary':
      return targeted.some(hasOrdinary)
    case 'villain-choice':
      return villain.offers.some(
        (offer) => offer.seat === seat && offer.choice === face.target,
      )
    case 'uncontested':
      return targeted.some(
        (lane) => !lane.contested && lane.winners.includes(seat),
      )
    case 'armor-win':
      return targeted.some((lane) => spent(lane) && lane.winners.includes(seat))
    case 'two-wins':
      return won.length >= 2
    case 'unused':
      return (
        match.bids[seat] !== null &&
        bids.reduce((sum, bid) => sum + bid.tokens, 0) < sfDraftTokens(match)
      )
    case 'two-ordinary':
      return outcomes.filter(hasOrdinary).length >= 2
    case 'mixed-wins':
      return won.length >= 2 && won.some((lane) => lane.id === 'patrol')
    case 'role-ordinary':
      return Boolean(
        face.role &&
        match.cast.roles[seat]?.[face.role] &&
        targeted.some(hasOrdinary),
      )
    case 'split-bid':
      return bids.length >= 2 && targeted.some(hasOrdinary)
    case 'unarmored':
      return targeted.some(
        (lane) =>
          hasOrdinary(lane) &&
          bids.some((bid) => bid.id === lane.id && bid.armor === 0),
      )
    case 'gear-ordinary':
      return (
        (match.content.inventory[seat]?.length ?? 0) > 0 &&
        targeted.some(hasOrdinary)
      )
    case 'rival-ordinary':
      return targeted.some(
        (lane) =>
          hasOrdinary(lane) &&
          outcomes.some(
            (other) =>
              other.id !== lane.id &&
              other.grants.some(
                (grant) => grant.seat !== seat && grant.ordinary,
              ),
          ),
      )
    case 'recruited-role': {
      if (!face.role) return false
      const current = match.cast.roles[seat]?.[face.role]
      const previous = game.relationships.active[seat]?.[face.role]
      return Boolean(
        current && current.npc !== previous?.npc && outcomes.length,
      )
    }
    case 'reinforced-role':
      return Boolean(
        face.role &&
        (match.cast.roles[seat]?.[face.role]?.points ?? 0) >= 3 &&
        targeted.some(hasOrdinary),
      )
    case 'repeat-ordinary': {
      const previous = game.news.find(
        (edition) => edition.round === match.round - 1,
      )
      return targeted.some(
        (lane) =>
          hasOrdinary(lane) &&
          previous?.results.some(
            (result) =>
              result.seat === seat &&
              result.lane === lane.id &&
              result.ordinary,
          ),
      )
    }
    case 'shared-villain': {
      const lane = outcomes.find((entry) => entry.id === 'villain')
      return Boolean(
        lane &&
        hasOrdinary(lane) &&
        lane.grants.filter((grant) => grant.ordinary || grant.cleared > 0)
          .length >= 2,
      )
    }
  }
}

export function sfApplyOutcomePower(
  game: SfCityGame,
  seat: number,
  face: Face,
): boolean {
  if (!sfOutcomeEligible(game, seat, face)) return false
  const player = game.match.seats[seat]!
  if (face.cost) player[face.cost] -= face.price ?? 0
  if (face.gain === 'contribution')
    game.villain.contribution[seat]! += face.amount
  else player[face.gain] += face.amount
  return true
}
