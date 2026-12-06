import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfDraftMatch, SfDraftAllocation } from './draftMatch'
import type { SfActivityId, SfDraftStat } from './locations'

import { sfSlotOwner } from './signatureSlots'

export type SfBidPowerId =
  | 'modular-suit'
  | 'rewrite-equation'
  | 'sigilcraft'
  | 'mindful-strike'
  | 'probability-model'
  | 'gravity-clamp'
  | 'groundbreaker'
  | 'total-recall'
  | 'portal-cut'
  | 'fault-line'
  | 'still-point'
  | 'crystal-lattice'
  | 'updraft'
  | 'slipstream'
  | 'liquid-body'
  | 'borrowed-second'
  | 'inherited-reflex'
  | 'birds-eye'
  | 'pressure-wave'
  | 'fourfold'
  | 'foresight-engine'
  | 'sanctuary'
  | 'familiar-face'
  | 'weld-shut'
  | 'drone-network'
  | 'earthworks'
  | 'parkour'
  | 'frog-leap'
  | 'unstable-prototype'
  | 'exclusive-footage'
  | 'familiar-pact'
  | 'forecast'
  | 'scrying-pool'
  | 'mirror-door'
  | 'stillness'
  | 'ancestors-advice'
  | 'facet'
  | 'mindflame'
  | 'thermal-thoughts'
  | 'telekinetic-reach'
  | 'skill-borrow'
export type SfBidFace = 'hero' | 'villain'
type SfBidEffect = { lane: SfActivityId; cost: number; text: string } & (
  | { kind: 'stat'; value: SfDraftStat }
  | {
      kind:
        | 'bonus'
        | 'floor'
        | 'rival'
        | 'reroll'
        | 'lean'
        | 'armor-boost'
        | 'high-stakes'
        | 'best'
        | 'crowd'
        | 'threat'
        | 'double-roll'
        | 'sidekick'
        | 'nemesis'
        | 'unarmored'
        | 'split'
      value: number
    }
)
interface SfBidPower {
  id: SfBidPowerId
  identity: SignaturePowerId
  tier: 1 | 2 | 3
  title: string
  hero: SfBidEffect
  villain: SfBidEffect
}
export const SF_BID_POWERS: readonly SfBidPower[] = [
  {
    id: 'modular-suit',
    identity: 'tech-birthright',
    tier: 2,
    title: 'Modular Suit',
    hero: {
      lane: 'patrol',
      kind: 'stat',
      value: 'mind',
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, use mind instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'last-call',
      kind: 'stat',
      value: 'mind',
      cost: 0,
      text: 'Once per round, mark your The Last Call bid. If contested, use mind instead of its printed attribute. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'rewrite-equation',
    identity: 'magic-genius',
    tier: 2,
    title: 'Rewrite Equation',
    hero: {
      lane: 'villain',
      kind: 'stat',
      value: 'occult',
      cost: 0,
      text: 'Once per round, mark your Fight the Villain bid. If contested, use occult instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'stat',
      value: 'occult',
      cost: 0,
      text: 'Once per round, mark your Research & Development bid. If contested, use occult instead of its printed attribute. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'sigilcraft',
    identity: 'magic-genius',
    tier: 1,
    title: 'Sigilcraft',
    hero: {
      lane: 'unknown',
      kind: 'bonus',
      value: 1,
      cost: 1,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, spend 1 Credit to add 1 to your total. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'bonus',
      value: 1,
      cost: 1,
      text: 'Once per round, mark your Research & Development bid. If contested, spend 1 Credit to add 1 to your total. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'mindful-strike',
    identity: 'psychic-discipline',
    tier: 1,
    title: 'Mindful Strike',
    hero: {
      lane: 'patrol',
      kind: 'floor',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, raise your Clash die to 1 if lower. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'last-call',
      kind: 'floor',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your The Last Call bid. If contested, raise your Clash die to 1 if lower. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'probability-model',
    identity: 'mutant-genius',
    tier: 2,
    title: 'Probability Model',
    hero: {
      lane: 'villain',
      kind: 'floor',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Fight the Villain bid. If contested, raise your Clash die to 1 if lower. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'training',
      kind: 'floor',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Training Montage bid. If contested, raise your Clash die to 1 if lower. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'gravity-clamp',
    identity: 'alien-genius',
    tier: 2,
    title: 'Gravity Clamp',
    hero: {
      lane: 'villain',
      kind: 'bonus',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 2 to your total. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'bonus',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Research & Development bid. If contested, spend 1 Credit to add 2 to your total. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'groundbreaker',
    identity: 'tech-earth',
    tier: 1,
    title: 'Groundbreaker Rig',
    hero: {
      lane: 'training',
      kind: 'stat',
      value: 'strength',
      cost: 0,
      text: 'Once per round, mark your Training Montage bid. If contested, use strength instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'villain',
      kind: 'bonus',
      value: 1,
      cost: 1,
      text: 'Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 1 to your total. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'total-recall',
    identity: 'psychic-genius',
    tier: 1,
    title: 'Total Recall',
    hero: {
      lane: 'patrol',
      kind: 'rival',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, use the highest attribute of any rival, minus 1 (minimum 0). Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'unknown',
      kind: 'rival',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, use the highest attribute of any rival, minus 1 (minimum 0). Uncontested bids cost nothing.',
    },
  },
  {
    id: 'portal-cut',
    identity: 'alien-discipline',
    tier: 2,
    title: 'Portal Cut',
    hero: {
      lane: 'villain',
      kind: 'stat',
      value: 'agility',
      cost: 0,
      text: 'Once per round, mark your Fight the Villain bid. If contested, use agility instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'stat',
      value: 'agility',
      cost: 0,
      text: 'Once per round, mark your Research & Development bid. If contested, use agility instead of its printed attribute. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'fault-line',
    identity: 'mutant-earth',
    tier: 2,
    title: 'Fault Line',
    hero: {
      lane: 'patrol',
      kind: 'stat',
      value: 'strength',
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, use strength instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'training',
      kind: 'stat',
      value: 'strength',
      cost: 0,
      text: 'Once per round, mark your Training Montage bid. If contested, use strength instead of its printed attribute. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'still-point',
    identity: 'accident-discipline',
    tier: 1,
    title: 'Still Point',
    hero: {
      lane: 'training',
      kind: 'floor',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Training Montage bid. If contested, spend 1 Credit to raise your Clash die to 2 if lower. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'patrol',
      kind: 'reroll',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, reroll a zero Clash die once. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'crystal-lattice',
    identity: 'alien-earth',
    tier: 1,
    title: 'Crystal Lattice',
    hero: {
      lane: 'villain',
      kind: 'floor',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to raise your Clash die to 2 if lower. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'villain',
      kind: 'bonus',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 2 to your total. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'updraft',
    identity: 'accident-air',
    tier: 1,
    title: 'Updraft',
    hero: {
      lane: 'patrol',
      kind: 'lean',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, add 1 to your total if you committed exactly one token. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'networking',
      kind: 'stat',
      value: 'agility',
      cost: 0,
      text: 'Once per round, mark your Social Networking bid. If contested, use agility instead of its printed attribute. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'slipstream',
    identity: 'accident-air',
    tier: 2,
    title: 'Slipstream',
    hero: {
      lane: 'training',
      kind: 'stat',
      value: 'agility',
      cost: 0,
      text: 'Once per round, mark your Training Montage bid. If contested, use agility instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'lean',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Research & Development bid. If contested, spend 1 Credit to add 2 to your total if you committed exactly one token. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'liquid-body',
    identity: 'accident-water',
    tier: 2,
    title: 'Liquid Body',
    hero: {
      lane: 'patrol',
      kind: 'armor-boost',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, add 1 per committed Plot Armor, up to 2. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'last-call',
      kind: 'best',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your The Last Call bid. If contested, use your highest attribute minus 1 (minimum 0). Uncontested bids cost nothing.',
    },
  },
  {
    id: 'borrowed-second',
    identity: 'accident-discipline',
    tier: 2,
    title: 'Borrowed Second',
    hero: {
      lane: 'training',
      kind: 'double-roll',
      value: 0,
      cost: 1,
      text: 'Once per round, mark your Training Montage bid. If contested, spend 1 Credit to roll a second Clash die and keep the higher result. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'lean',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Research & Development bid. If contested, spend 1 Credit to add 2 to your total if you committed exactly one token. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'inherited-reflex',
    identity: 'accident-birthright',
    tier: 2,
    title: 'Inherited Reflex',
    hero: {
      lane: 'villain',
      kind: 'best',
      value: 0,
      cost: 1,
      text: 'Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to use your highest attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'networking',
      kind: 'crowd',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Social Networking bid. If contested, spend 1 Credit to add 1 per other bidder at this location, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'birds-eye',
    identity: 'mutant-air',
    tier: 2,
    title: "Bird's Eye",
    hero: {
      lane: 'patrol',
      kind: 'threat',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, add 1 per threat at this location at the start of the contest, up to 2. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'unknown',
      kind: 'best',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, use your highest attribute minus 1 (minimum 0). Uncontested bids cost nothing.',
    },
  },
  {
    id: 'pressure-wave',
    identity: 'mutant-water',
    tier: 2,
    title: 'Pressure Wave',
    hero: {
      lane: 'villain',
      kind: 'threat',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 1 per threat at this location at the start of the contest, up to 2. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'patrol',
      kind: 'high-stakes',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Night Patrol bid. If contested, spend 1 Credit to add 2 if you committed at least two tokens. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'fourfold',
    identity: 'mutant-discipline',
    tier: 1,
    title: 'Fourfold',
    hero: {
      lane: 'training',
      kind: 'armor-boost',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Training Montage bid. If contested, add 1 per committed Plot Armor, up to 1. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'patrol',
      kind: 'high-stakes',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, add 1 if you committed at least two tokens. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'foresight-engine',
    identity: 'mutant-genius',
    tier: 1,
    title: 'Foresight Engine',
    hero: {
      lane: 'research',
      kind: 'double-roll',
      value: 0,
      cost: 1,
      text: 'Once per round, mark your Research & Development bid. If contested, spend 1 Credit to roll a second Clash die and keep the higher result. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'unknown',
      kind: 'stat',
      value: 'mind',
      cost: 0,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, use mind instead of its printed attribute. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'sanctuary',
    identity: 'mutant-birthright',
    tier: 2,
    title: 'Sanctuary',
    hero: {
      lane: 'patrol',
      kind: 'threat',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Night Patrol bid. If contested, spend 1 Credit to add 1 per threat at this location at the start of the contest, up to 2. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'networking',
      kind: 'armor-boost',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Social Networking bid. If contested, spend 1 Credit to add 1 per committed Plot Armor, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'familiar-face',
    identity: 'mutant-social',
    tier: 2,
    title: 'Familiar Face',
    hero: {
      lane: 'research',
      kind: 'stat',
      value: 'rizz',
      cost: 0,
      text: 'Once per round, mark your Research & Development bid. If contested, use rizz instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'networking',
      kind: 'crowd',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Social Networking bid. If contested, spend 1 Credit to add 1 per other bidder at this location, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'weld-shut',
    identity: 'tech-fire',
    tier: 2,
    title: 'Weld Shut',
    hero: {
      lane: 'research',
      kind: 'armor-boost',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Research & Development bid. If contested, spend 1 Credit to add 1 per committed Plot Armor, up to 2. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'villain',
      kind: 'high-stakes',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 2 if you committed at least two tokens. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'drone-network',
    identity: 'tech-air',
    tier: 2,
    title: 'Drone Network',
    hero: {
      lane: 'research',
      kind: 'stat',
      value: 'agility',
      cost: 0,
      text: 'Once per round, mark your Research & Development bid. If contested, use agility instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'patrol',
      kind: 'crowd',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Night Patrol bid. If contested, spend 1 Credit to add 1 per other bidder at this location, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'earthworks',
    identity: 'tech-earth',
    tier: 2,
    title: 'Earthworks',
    hero: {
      lane: 'patrol',
      kind: 'threat',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Night Patrol bid. If contested, spend 1 Credit to add 1 per threat at this location at the start of the contest, up to 2. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'stat',
      value: 'strength',
      cost: 0,
      text: 'Once per round, mark your Research & Development bid. If contested, use strength instead of its printed attribute. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'parkour',
    identity: 'tech-discipline',
    tier: 2,
    title: 'Parkour',
    hero: {
      lane: 'villain',
      kind: 'stat',
      value: 'agility',
      cost: 0,
      text: 'Once per round, mark your Fight the Villain bid. If contested, use agility instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'training',
      kind: 'lean',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Training Montage bid. If contested, spend 1 Credit to add 2 to your total if you committed exactly one token. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'frog-leap',
    identity: 'tech-genius',
    tier: 1,
    title: 'F.R.O.G. Leap Rig',
    hero: {
      lane: 'patrol',
      kind: 'stat',
      value: 'mind',
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, use mind instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'training',
      kind: 'lean',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Training Montage bid. If contested, add 1 to your total if you committed exactly one token. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'unstable-prototype',
    identity: 'tech-genius',
    tier: 2,
    title: 'Unstable Prototype',
    hero: {
      lane: 'research',
      kind: 'double-roll',
      value: 0,
      cost: 1,
      text: 'Once per round, mark your Research & Development bid. If contested, spend 1 Credit to roll a second Clash die and keep the higher result. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'villain',
      kind: 'high-stakes',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 2 if you committed at least two tokens. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'exclusive-footage',
    identity: 'tech-social',
    tier: 2,
    title: 'Exclusive Footage',
    hero: {
      lane: 'patrol',
      kind: 'stat',
      value: 'rizz',
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, use rizz instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'networking',
      kind: 'crowd',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Social Networking bid. If contested, spend 1 Credit to add 1 per other bidder at this location, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'familiar-pact',
    identity: 'magic-fire',
    tier: 2,
    title: 'Familiar Pact',
    hero: {
      lane: 'villain',
      kind: 'stat',
      value: 'occult',
      cost: 0,
      text: 'Once per round, mark your Fight the Villain bid. If contested, use occult instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'unknown',
      kind: 'armor-boost',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, add 1 per committed Plot Armor, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'forecast',
    identity: 'magic-air',
    tier: 2,
    title: 'Forecast',
    hero: {
      lane: 'patrol',
      kind: 'double-roll',
      value: 0,
      cost: 1,
      text: 'Once per round, mark your Night Patrol bid. If contested, spend 1 Credit to roll a second Clash die and keep the higher result. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'unknown',
      kind: 'threat',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, spend 1 Credit to add 1 per threat at this location at the start of the contest, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'scrying-pool',
    identity: 'magic-water',
    tier: 1,
    title: 'Scrying Pool',
    hero: {
      lane: 'unknown',
      kind: 'rival',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, use the highest public attribute of any rival, minus 1 (minimum 0). Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'stat',
      value: 'occult',
      cost: 0,
      text: 'Once per round, mark your Research & Development bid. If contested, use occult instead of its printed attribute. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'mirror-door',
    identity: 'magic-water',
    tier: 2,
    title: 'Mirror Door',
    hero: {
      lane: 'patrol',
      kind: 'stat',
      value: 'occult',
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, use occult instead of its printed attribute. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'networking',
      kind: 'rival',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Social Networking bid. If contested, use the highest public attribute of any rival, minus 1 (minimum 0). Uncontested bids cost nothing.',
    },
  },
  {
    id: 'stillness',
    identity: 'magic-discipline',
    tier: 2,
    title: 'Stillness',
    hero: {
      lane: 'training',
      kind: 'lean',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your Training Montage bid. If contested, add 2 to your total if you committed exactly one token. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'villain',
      kind: 'armor-boost',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your Fight the Villain bid. If contested, add 1 per committed Plot Armor, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'ancestors-advice',
    identity: 'magic-birthright',
    tier: 2,
    title: "Ancestor's Advice",
    hero: {
      lane: 'research',
      kind: 'best',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Research & Development bid. If contested, use your highest attribute minus 1 (minimum 0). Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'unknown',
      kind: 'double-roll',
      value: 0,
      cost: 1,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, spend 1 Credit to roll a second Clash die and keep the higher result. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'facet',
    identity: 'alien-earth',
    tier: 2,
    title: 'Facet',
    hero: {
      lane: 'patrol',
      kind: 'sidekick',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, add 2 to your total if you have a recruited Sidekick/Henchman. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'research',
      kind: 'nemesis',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your Research & Development bid. If contested, add 2 to your total if you have a recruited Nemesis. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'mindflame',
    identity: 'psychic-fire',
    tier: 1,
    title: 'Mindflame',
    hero: {
      lane: 'villain',
      kind: 'unarmored',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Fight the Villain bid. If contested, add 1 to your total if you committed no Plot Armor. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'networking',
      kind: 'unarmored',
      value: 1,
      cost: 0,
      text: 'Once per round, mark your Social Networking bid. If contested, add 1 to your total if you committed no Plot Armor. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'thermal-thoughts',
    identity: 'psychic-fire',
    tier: 2,
    title: 'Thermal Thoughts',
    hero: {
      lane: 'patrol',
      kind: 'threat',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Night Patrol bid. If contested, spend 1 Credit to add 1 per threat at the location, up to 2. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'unknown',
      kind: 'crowd',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Explore the Unknown bid. If contested, spend 1 Credit to add 1 per rival bidding at the location, up to 2. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'telekinetic-reach',
    identity: 'psychic-air',
    tier: 2,
    title: 'Telekinetic Reach',
    hero: {
      lane: 'patrol',
      kind: 'split',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your Night Patrol bid. If contested, add 2 to your total if you bid at two or more locations. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'last-call',
      kind: 'split',
      value: 2,
      cost: 0,
      text: 'Once per round, mark your The Last Call bid. If contested, add 2 to your total if you bid at two or more locations. Uncontested bids cost nothing.',
    },
  },
  {
    id: 'skill-borrow',
    identity: 'psychic-genius',
    tier: 2,
    title: 'Skill Borrow',
    hero: {
      lane: 'training',
      kind: 'sidekick',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Training Montage bid. If contested, spend 1 Credit to add 2 to your total if you have a recruited Sidekick/Henchman. Uncontested bids cost nothing.',
    },
    villain: {
      lane: 'networking',
      kind: 'nemesis',
      value: 2,
      cost: 1,
      text: 'Once per round, mark your Social Networking bid. If contested, spend 1 Credit to add 2 to your total if you have a recruited Nemesis. Uncontested bids cost nothing.',
    },
  },
]

export function sfBidPowerOptions(match: SfDraftMatch, seat: number) {
  const player = match.seats[seat]
  if (!player || match.phase !== 'bid' || match.bids[seat] !== null) return []
  const face = match.bidFaces[seat] ?? 'hero'
  return SF_BID_POWERS.filter(
    (power) =>
      power.identity === sfSlotOwner(match, seat, power.tier) &&
      power.tier <= player.form &&
      power[face].cost <= player.credits,
  ).map((power) => ({
    id: power.id,
    title: power.title,
    ...power[face],
  }))
}

// A sealed allocation carries only a stable identity, never client supplied
// stats, modifiers, prices or dice. At most one powered bid per seat/round.
export function sfBidPowerError(
  match: SfDraftMatch,
  seat: number,
  allocations: readonly SfDraftAllocation[],
): string | null {
  const marked = allocations.filter((bid) => bid.signature !== undefined)
  if (marked.length > 1) return 'Mark at most one bid with a signature power.'
  const bid = marked[0]
  if (!bid) return null
  const option = sfBidPowerOptions(match, seat).find(
    (power) => power.id === bid.signature && power.lane === bid.id,
  )
  return option ? null : 'That signature power is unavailable for this bid.'
}

export function sfResolveBidPower(
  match: SfDraftMatch,
  seat: number,
  bid: SfDraftAllocation,
  stat: number,
  die: number,
  reroll: () => number,
) {
  const player = match.seats[seat]!
  const power = SF_BID_POWERS.find(
    (entry) =>
      entry.id === bid.signature &&
      entry.identity === sfSlotOwner(match, seat, entry.tier),
  )
  const effect = power?.[match.bidFaces[seat] ?? 'hero']
  if (
    !effect ||
    !power ||
    power.tier > player.form ||
    effect.lane !== bid.id ||
    player.credits < effect.cost
  )
    return { stat, die, bonus: 0 }
  player.credits -= effect.cost
  let bonus = 0
  switch (effect.kind) {
    case 'stat':
      stat = player.stats[effect.value]
      break
    case 'bonus':
      bonus = effect.value
      break
    case 'floor':
      die = Math.max(die, effect.value)
      break
    case 'rival':
      stat = Math.max(
        0,
        ...match.seats.flatMap((other, index) =>
          index === seat
            ? []
            : Object.values(other.stats).map((value) => value - effect.value),
        ),
      )
      break
    case 'reroll':
      if (die === 0) die = reroll()
      break
    case 'lean':
      bonus = bid.tokens === 1 ? effect.value : 0
      break
    case 'armor-boost':
      bonus = Math.min(bid.armor, effect.value)
      break
    case 'high-stakes':
      bonus = bid.tokens >= 2 ? effect.value : 0
      break
    case 'best':
      stat = Math.max(
        0,
        Math.max(...Object.values(player.stats)) - effect.value,
      )
      break
    case 'crowd':
      bonus = Math.min(
        effect.value,
        match.bids.filter(
          (other, index) =>
            index !== seat &&
            other?.some((allocation) => allocation.id === bid.id),
        ).length,
      )
      break
    case 'threat':
      bonus = Math.min(effect.value, match.threats[bid.id].count)
      break
    case 'sidekick':
    case 'nemesis':
      bonus = match.cast.roles[seat]?.[effect.kind] ? effect.value : 0
      break
    case 'unarmored':
      bonus = bid.armor === 0 ? effect.value : 0
      break
    case 'split':
      bonus = (match.bids[seat]?.length ?? 0) >= 2 ? effect.value : 0
      break
    case 'double-roll':
      die = Math.max(die, reroll())
      break
  }
  return { stat, die, bonus }
}
