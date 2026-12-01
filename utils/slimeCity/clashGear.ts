// CLASH gear and trap rules (slime-city/t-079, Silas 2026-12-01 PT): "gear
// still feel less powerful than a full slot blocked, as it invariably means I
// am now dedicating two cards to one lane ... So we need funner gear and a
// better gear/character ratio." Traps "rarely seem to provide interesting
// questions." Most gear and traps became fighters; each piece that stayed
// asks its own question, from data here that the CLASH handlers read:
//
// - a RIG stands in an empty alley as a small fighter wearing itself;
// - RELAY gear jumps to the ally beside a wearer that falls (no 2-for-1);
// - stage gear hands its wearer a tap or a placement payoff (alone, flanked);
// - traps do different things to their victim (push, charm, devolve, trash,
//   devour, steal a level) or spring on another condition (guard, perimeter).
//
// Hand-built twist cards read their rules from here; data-evolution gear and
// traps author theirs in evolutions/*.ts. No imports from clash.ts.
import type { Keyword } from './prototypes'
import {
  charm,
  damage,
  devolve,
  draw,
  duel,
  guard,
  mend,
  on,
  once,
  pounce,
  promote,
  push,
  shift,
  stage,
  trash,
  type EvoAction,
  type EvoStage,
} from './evolutions/dsl'

export interface ClashRig {
  /** The rig's own body by level, before it installs itself. */
  attack: [number, number, number]
  hp: [number, number, number]
}
export interface ClashGearRule {
  /** Played into an empty friendly alley, it stands as a small fighter. */
  rig?: ClashRig
  /** When the wearer falls, it jumps to the ally beside it with most life. */
  relay?: true
  /** The wearer's SWARM counts every ally on its side, +1 each, instead of
   * a flat +1 beside an ally (Roadie Megaphone, Silas #1425). */
  swarmEach?: true
  /** CLASH-only keywords it hands its wearer beside the printed grants. */
  grants?: Keyword[]
  /** Abilities the wearer carries by level (hand-built twist gear only). */
  stages?: [EvoStage, EvoStage, EvoStage]
}

export const CLASH_GEAR_RULES: Record<string, ClashGearRule> = {
  's3-catgirls-hollow-scalpel': { relay: true },
  's2-catgirls-lab-escape-atlas': { grants: ['prowl'] },
  // "Swarm should be for each ally." (Silas, card review #1425)
  's2-bloodfairies-roadie-megaphone': { relay: true, swarmEach: true },
  's3-bloodfairies-van-radio': { rig: { attack: [0, 0, 1], hp: [4, 5, 6] } },
  plating: { relay: true },
  wreckingfist: {
    stages: [
      stage('Wrecking Swing', [on('tap', duel('strongestFoe'))]),
      stage('Wrecking Swing', [on('tap', duel('strongestFoe'))]),
      stage('Demolition Swing', [on('tap', duel('strongestFoe'))]),
    ],
  },
  fuse: {
    stages: [
      stage('Human Cannonball', [once('tap', pounce(), damage(4, 'self'))]),
      stage('Human Cannonball', [once('tap', pounce(), damage(4, 'self'))]),
      stage('Grand Finale Cannon', [once('tap', pounce(), damage(3, 'self'))]),
    ],
  },
  fusevest: { relay: true },
  visor: {
    stages: [
      // Review note (Silas, 2026-12-01 PT): "Power bonus for no neighbors
      // should be much higher. +4 +6 +8." At +4/+6/+8 the Undertow general
      // reached the 70% Alliance ceiling with a stalled game on the
      // acceptance seeds; +3/+5/+7 holds the band (slime-city/t-087).
      stage('Lone Spotter', [], { lone: 3 }),
      stage('Lone Spotter', [], { lone: 5 }),
      stage('Lone Spotter', [], { lone: 7 }),
    ],
  },
  // Review note (Silas, 2026-12-01 PT): "Remove the limit on a foe not
  // being there." The suit slips to any free adjacent alley.
  drysuit: {
    stages: [
      stage('Slip Away', [on('tap', shift('self', 'free'), guard(2, 'self'))]),
      stage('Slip Away', [on('tap', shift('self', 'free'), guard(2, 'self'))]),
      stage('Slip Away', [on('tap', shift('self', 'free'), guard(3, 'self'))]),
    ],
  },
  contract: {
    stages: [
      stage('Saint Between Pews', [], { flanked: 2 }),
      stage('Saint Between Pews', [], { flanked: 2 }),
      stage('Saint Between Pews', [], { flanked: 3 }),
    ],
  },
  handshake: {
    stages: [
      stage('Seal the Deal', [on('tap', draw(1), mend(1))]),
      stage('Seal the Deal', [on('tap', draw(1), mend(2))]),
      // Review note: "make level 3 draw 2".
      stage('Seal the Deal', [on('tap', draw(2), mend(3))]),
    ],
  },
  'merc-borrowed-kneepads': { relay: true },
  'merc-rooftop-map': { rig: { attack: [1, 1, 2], hp: [2, 3, 4] } },
}

export type ClashTrapTrigger = 'guard' | 'perimeter'
export interface ClashTrapRule {
  /**
   * guard: also springs on the foe across once it strikes your fighter here.
   * perimeter: also springs on a rival arriving in either adjacent alley.
   */
  trigger?: ClashTrapTrigger
  /** A fighter it knocks out is banished: no last breath, no discard. */
  devour?: true
  /** What else it does to its victim (`target`) by level, after the hit. */
  effects?: [EvoAction[], EvoAction[], EvoAction[]]
  /** Rules text for the effects, by level (twist traps only). */
  text?: [string, string, string]
}

export const CLASH_TRAP_RULES: Record<string, ClashTrapRule> = {
  scentmine: {
    effects: [[push('target')], [push('target')], [push('target')]],
    text: [
      'Herds the victim into an adjacent alley.',
      'Herds the victim into an adjacent alley.',
      'Herds the victim into an adjacent alley.',
    ],
  },
  bloodwire: {
    effects: [[charm('target', 3)], [charm('target', 4)], [charm('target', 6)]],
    text: [
      'A victim left at 3 life or less is charmed to your side.',
      'A victim left at 4 life or less is charmed to your side.',
      'A victim left at 6 life or less is charmed to your side.',
    ],
  },
  shocktrap: {
    effects: [[devolve('target')], [devolve('target')], [devolve('target')]],
    text: [
      'The victim drops one level.',
      'The victim drops one level.',
      'The victim drops one level.',
    ],
  },
  badluck: {
    effects: [[trash(1, 'rival')], [trash(2, 'rival')], [trash(3, 'rival')]],
    text: [
      'Swallows the top rival card.',
      'Swallows the top 2 rival cards.',
      'Swallows the top 3 rival cards.',
    ],
  },
  tripwire: { trigger: 'guard' },
  grate: { devour: true },
  's3-undertow-red-tape-sensor': { trigger: 'perimeter' },
  debttrap: {
    effects: [
      [devolve('target'), promote('hand')],
      [devolve('target'), promote('hand')],
      [devolve('target'), promote('hand')],
    ],
    text: [
      'Steals a level: the victim drops one; a card in your hand rises one.',
      'Steals a level: the victim drops one; a card in your hand rises one.',
      'Steals a level: the victim drops one; a card in your hand rises one.',
    ],
  },
  'merc-parking-meter': { trigger: 'guard' },
}

const level3 = (level: number): 0 | 1 | 2 =>
  level >= 3 ? 2 : level <= 1 ? 0 : 1

export function clashGearRule(id: string): ClashGearRule | undefined {
  return CLASH_GEAR_RULES[id]
}
export function clashGearStage(
  id: string,
  level: number,
): EvoStage | undefined {
  return CLASH_GEAR_RULES[id]?.stages?.[level3(level)]
}
/** The rig body at a level (before it installs itself), if it has one. */
export function clashRigBody(
  id: string,
  level: number,
): { attack: number; hp: number } | undefined {
  const rig = CLASH_GEAR_RULES[id]?.rig
  if (!rig) return undefined
  const at = level3(level)
  return { attack: rig.attack[at], hp: rig.hp[at] }
}
export function clashTrapRule(id: string): ClashTrapRule | undefined {
  return CLASH_TRAP_RULES[id]
}
export function clashTrapEffects(id: string, level: number): EvoAction[] {
  return CLASH_TRAP_RULES[id]?.effects?.[level3(level)] ?? []
}

/** The gear rules line for a card face ('' for anything else). */
export function clashGearRuleText(id: string, level: number): string {
  const rule = CLASH_GEAR_RULES[id]
  if (!rule) return ''
  const body = clashRigBody(id, level)
  return [
    body
      ? 'Rig: play it to an empty alley as a ' +
        body.attack +
        '/' +
        body.hp +
        '.'
      : '',
    rule.relay ? 'Relay: jumps to an adjacent ally when its wearer falls.' : '',
  ]
    .filter(Boolean)
    .join(' ')
}
/** The trap rules line for a card face ('' for anything else). */
export function clashTrapRuleText(id: string, level: number): string {
  const rule = CLASH_TRAP_RULES[id]
  if (!rule) return ''
  return [
    rule.trigger === 'guard'
      ? 'Springs too on a foe that strikes your fighter here.'
      : rule.trigger === 'perimeter'
        ? 'Springs too on a rival arriving next door.'
        : '',
    rule.devour ? 'Devours what it kills: no last breath.' : '',
    rule.text?.[level3(level)] ?? '',
  ]
    .filter(Boolean)
    .join(' ')
}
