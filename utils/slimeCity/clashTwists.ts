/** Clash-only hand text for real, tested L1/L2/L3 departures from stat scaling. */
export const CLASH_TWISTS: Record<string, [string, string, string]> = {
  calico: [
    '',
    'Round end: adjacent allies heal 1.',
    'Never attacks. Round end: adjacent allies heal 2.',
  ],
  chimera: ['', '', 'Gives REGEN to her weakest neighbor.'],
  sprite: [
    '',
    'On arrival, summon a weak dancer into one empty adjacent alley.',
    'On arrival, summon SWARM dancers into both empty adjacent alleys.',
  ],
  queen: [
    '',
    'While present, adjacent friendly fighters gain +1 power.',
    'While present, every friendly fighter gains +1 power.',
  ],
  welder: [
    '',
    'Mends adjacent friends for 1 life after each full round.',
    'Mends adjacent friends for 2 life after each full round.',
  ],
  juggernaut: ['', '', 'Arrive: adjacent allies gain +1 armor.'],
  rat: [
    'Every rat that falls, either side, gives Glitter Rats +1 attack, now and later.',
    'Every rat that falls, either side, gives Glitter Rats +1 attack, now and later.',
    'Every rat that falls gives Glitter Rats +1 attack; her death blasts adjacent foes for 2.',
  ],
  firebrand: [
    '',
    'On attack, 50% chance to miss; otherwise double the strike.',
    'On attack, 25% chance to miss; otherwise double the strike.',
  ],
  watcher: [
    '',
    'While present, the rival across its alley loses 1 strike power.',
    'Never attacks. Rivals across and beside it lose 1 power.',
  ],
  frogtrooper: [
    '',
    'Gains +1 strike power versus a stunned defender.',
    'On a damaging strike, stun rival fighters in adjacent alleys.',
  ],
  broker: [
    '',
    'When it replaces an allied fighter, gain +2 attack and +2 life.',
    'When it replaces an allied fighter, gain +3 attack and +4 life.',
  ],
  collector: [
    '',
    'Any rival death: +1 attack.',
    'Any rival death: +1 attack and heal 1.',
  ],
  'merc-roof-dentist': [
    '',
    'Mends adjacent friends for 1 life after each full round.',
    'Never attacks. Mends adjacent friends for 2 each full round.',
  ],
  'merc-smog-moth': [
    '',
    'On entry, adds a weak courier to an empty neighboring alley.',
    'On arrival, summon a weak courier in each empty neighboring alley.',
  ],
  'merc-union-owl': [
    '',
    'Adjacent friendly fighters gain +1 strike power.',
    'Every friendly fighter gains +1 strike power.',
  ],
  // Second wave: earned level-three transformations, not merely stat budgets.
  lynx: [
    '',
    'Arriving facing no foe: +1 attack for good.',
    'Arriving facing no foe: +1 attack and a fragile decoy beside it.',
  ],
  pounce: [
    'Your fighter gets the power this round and can strike even if it just arrived.',
    'Same for the target and one adjacent ally, who gets +2 power this round.',
    'Same for the target and both adjacent allies, who get +3 power this round.',
  ],
  reknit: [
    'Heal one friendly fighter.',
    'Heal the target and its most hurt neighbor by the full amount.',
    'Heal the target and both hurt neighbors fully; revive your last fallen ally as a fragile echo.',
  ],
  laser: [
    'Stun a rival fighter and deal 1 to it.',
    'Stun the target and one neighboring rival; deal 2 to the target.',
    'Stun the target and both neighboring rivals; deal 4 to the target.',
  ],
  pogo: [
    '',
    'Strikes for double damage while a friend stands next door.',
    'Strikes for double damage, even without a friend beside it.',
  ],
  razor: [
    '',
    'When a strike damages a rival, heal adjacent allies 1 life.',
    'Its damaging hits heal every ally 1.',
  ],
  mosh: [
    'Deal 3 to a rival and to its hardest-hitting neighbor.',
    'Deal 5 to a rival and to its hardest-hitting neighbor.',
    'Deal 8 to a rival and to both its neighbors.',
  ],
  scrapper: [
    '',
    'Adjacent friends gain 1 shield at the start of each friendly turn.',
    'Every friendly fighter starts its turn with 1 fresh shield.',
  ],
  bulldozer: [
    '',
    'Ignores one extra armor on a blocked strike.',
    'A strike that damages a blocker also deals 2 to the rival boss.',
  ],
  plating: [
    'One fighter gains permanent armor.',
    'Adjacent fighters gain +1 armor too.',
    'Every friendly fighter gains +1 armor on installation.',
  ],
  bomber: [
    '',
    'On defeat, explode and deal 2 to rivals in adjacent alleys.',
    'On defeat, deal 2 to all rivals and 1 to adjacent allies.',
  ],
  kaboom: [
    'Gains +1 attack for good when a friendly Volatile fighter dies.',
    'Gains +1 attack for good when a friendly Volatile fighter dies.',
    'Gains +2 attack for good when a friendly Volatile fighter dies.',
  ],
  confetti: [
    'Blast a rival; its neighboring rivals take 2.',
    'Blast a rival and neighboring foes for 3; friendly neighbors take 1.',
    'Blast the whole rival row; nearby and distant foes take 3 and every friendly fighter takes 1.',
  ],
  eel: [
    '',
    'Hitting a stunned rival shocks one adjacent enemy for 1.',
    'On a damaging hit, shock rivals in trapped alleys for 2.',
  ],
  oracle: [
    '',
    'At each friendly turn start, gain 2 temporary shield.',
    'Turn start: 2 shield to it and neighbors.',
  ],
  tripwire: [
    'Lays a hidden stun trap.',
    'Arm a trap here and in one empty neighboring alley.',
    'Arm a trap here and in each empty neighboring alley.',
  ],
  sonar: [
    'Disarm a rival trap in one alley. No trap: draw 1.',
    'Disarm rival traps in this and adjacent alleys; draw one card. No trap: draw 1.',
    'Disarm rival traps in all five alleys; draw two cards. No trap: draw 1.',
  ],
  repo: [
    '',
    'Gains +1 permanent attack whenever a friendly fighter falls.',
    'Gains +2 permanent attack and refunds 1 boss life on an allied death.',
  ],
  mogul: [
    '',
    'Nearby collectors get +1 attack while the Mogul stands.',
    'All collectors gain +1 attack; a collector knockout heals your boss 1.',
  ],
  handshake: [
    'Gain COLLECT.',
    'Give the target fighter COLLECT and grant it to adjacent allies.',
    'Give every friendly fighter COLLECT.',
  ],
  foreclosure: [
    'Hurt and stun a rival.',
    'Damage and stun a rival; a knockout heals your boss for 2.',
    'Damage and stun a rival; a knockout heals your boss 2 and summons a weak debtor in a free alley.',
  ],
  'merc-debt-slug': [
    '',
    'Gains +1 attack when an allied fighter falls.',
    'Gains attack and life whenever any fighter falls, either side.',
  ],
  'merc-fungal-bouncer': [
    '',
    'Gives one neighboring ally 2 shield at the start of its turn.',
    'At each friendly turn start, give 2 shield to both adjacent allies.',
  ],
  // Wave three: every journey branches into a mechanic, not a larger number.
  mau: [
    '',
    '+1 power against a wounded defender.',
    '+2 vs wounded foes; damaging hits splash 2 to an adjacent rival.',
  ],
  scentmine: [
    'Hidden trap: damage and stun the first rival entering this alley.',
    'Spring: damage and stun the intruder; stun a neighboring rival too.',
    'Spring: damage and stun the intruder; stun both neighboring foes, 1 damage each.',
  ],
  ninthlife: [
    'Arrive: both neighbors gain REGEN 2.',
    'Arrive: both neighbors gain REGEN 3 and survive their next lethal hit at 1 life.',
    'Arrive: every ally gains REGEN 3 and survives its next lethal hit at 1 life.',
  ],
  bloodwire: [
    'Hidden razor floss punishes one intruder.',
    'Spring: damage intruder and one neighboring rival for 1.',
    'Spring: damage intruder and both neighboring rivals for 2.',
  ],
  // Safety-Pin Sniper (was the Safety-Pin Stab spell; Silas's card review,
  // 2026-12-01 PT): a first-seventy fighter whose rules are its authored
  // stages in evolutions/firstSeventy.ts.
  pinprick: ['', '', ''],
  feedback: [
    'Hit a rival; its neighbors take 1.',
    'Hit a rival; its neighbors take 2.',
    'Hit a rival for 25; every other rival fighter takes 3.',
  ],
  overclock: [
    'Give the target fighter a temporary power boost.',
    'Boost the target fighter this round; it takes 1 recoil damage.',
    'Boost the target fighter this round; it takes 3 recoil and nearby foes take 2.',
  ],
  shocktrap: [
    'Hidden plate damages and stuns its visitor (no attack or counterattack).',
    'On trigger, arcs 1 damage to one adjacent rival.',
    'When sprung, stun its visitor and deal 2 damage and stun to both adjacent rivals.',
  ],
  ducttape: [
    'Repair one friendly fighter.',
    'Repair and permanently add 1 armor.',
    'Repair, add 2 armor and rebuild a fallen ally as a weak armored scrap echo.',
  ],
  firestorm: [
    'Roll random damage against one rival fighter.',
    'Roll random damage against a rival; reroll a weak result and keep the higher roll.',
    'Roll random damage, reroll weak damage; deal 3 to neighboring rivals and 1 to friendly neighbors.',
  ],
  fusevest: [
    'Grant VOLATILE 2: the wearer deals 2 when defeated.',
    "Grant VOLATILE 4; on defeat, also deal 1 to the wearer's adjacent foes.",
    'Grant VOLATILE 6; on defeat, also deal 1 to all rivals and neighboring allies.',
  ],
  drink: [
    'Temporarily boost the power of a friendly fighter.',
    '50% chance: +2 more ⚔ this round. Otherwise the fighter takes 1 damage itself.',
    '75% chance: +6 more ⚔ this round. Otherwise the fighter takes 2 damage itself.',
  ],
  blackout: [
    'Stun a rival fighter and deal 1 to it.',
    'Stun target and one adjacent rival; deal 2 to the target.',
    'Stun target and both adjacent rivals; deal 3 to target and 2 to each neighbor.',
  ],
  grate: [
    'Hidden grate wounds one intruder.',
    'When sprung, damage and stun the intruder (no attack or counterattack).',
    'When sprung, stun and damage the intruder; deal 2 to both adjacent rivals.',
  ],
  drysuit: [
    'Add armor to a friendly fighter.',
    'Wearer ignores the next stun and sheds current stun.',
    'Wearer and adjacent friends each ignore their next stun.',
  ],
  collection: [
    'Damage one rival fighter; if damage lands, heal your boss for 1.',
    'Damage a rival fighter; if damage lands, heal your boss for 2.',
    'Damage a rival; on a hit, heal your boss 3 and grant nearby COLLECT allies +1 attack.',
  ],
  debttrap: [
    'Set a hidden debt trap in one alley.',
    'Arm it here and a full copy in one empty adjacent alley.',
    'Arm it here and full copies in both empty adjacent alleys.',
  ],
  hushmoney: [
    'Heal a friendly fighter and restore 1 life to your boss.',
    'Heal a friendly fighter and restore 2 life to your boss.',
    'Heal a friendly fighter, restore 3 life to your boss, and give the fighter 2 shield.',
  ],
  'merc-bus-driver': [
    '',
    'On arrival, move one adjacent ally into the nearest empty friendly alley.',
    'On arrival, move up to two adjacent allies into empty friendly alleys.',
  ],
  'merc-clock-grandma': [
    '',
    'At turn start, adjacent friends receive 1 temporary shield.',
    'Once per match, an adjacent ally survives a lethal blow at 1 life.',
  ],
  'merc-discount-angel': [
    '',
    'When an allied fighter dies, heals nearby friends for 2.',
    "Once a round, an ally's death summons a fragile echo.",
  ],
  // Final eleven from the first seventy-card evolution manifesto.
  shredders: [
    'Arrive: both neighboring allies strike +2 this round.',
    'Arrive beside an ally: permanently sharpen that neighbor by +1 attack.',
    'Arrive: both neighboring allies gain +3 lasting attack and PIERCE.',
  ],
  spurs: [
    'Arrive beside an ally: it strikes +1 this round.',
    'Arrive: both neighboring allies strike +1 this round.',
    'Arrive: both neighboring allies gain +1 lasting attack.',
  ],
  choker: [
    'Arrive beside an ally: it gains SWARM.',
    'Arrive: both neighboring allies gain SWARM.',
    'Neighbors gain SWARM; adjacent SWARM allies strike +1 while she stands.',
  ],
  wreckingfist: [
    'Permanently sharpen a friendly fighter.',
    'Permanently sharpen a fighter and grant BULLDOZE (extra damage hits boss).',
    'Sharpen and grant BULLDOZE; damaging a blocker deals 2 to boss and 1 to an adjacent rival.',
  ],
  slap: [
    'Damage one selected rival fighter.',
    'Damage and stun one selected rival fighter.',
    'Damage and stun a rival; each adjacent rival takes 4 and is stunned.',
  ],
  badluck: [
    'Arm an unpredictable grenade in one alley.',
    'When sprung, a 50% chance blasts a neighboring rival for the full trap damage.',
    'Each neighboring rival independently has a 50% chance to take the full trap damage.',
  ],
  fuse: [
    "Permanently boost a friendly fighter's attack.",
    'Boost a fighter for good; 3 damage to itself.',
    'Boost; burn weakest adjacent ally for +4, else 4 to itself.',
  ],
  visor: [
    'Grant a fighter PIERCE, which ignores 1 armor.',
    'Grant PIERCE and +1 attack; disarm one adjacent rival trap.',
    'Grant PIERCE; disarm both neighboring rival traps and share PIERCE with adjacent allies.',
  ],
  contract: [
    "Increase a friendly fighter's armor.",
    'Increase armor; if the wearer survives the full round, restore 1 boss life.',
    'Increase armor; at round end, heal boss 1, adjacent allies 1, and shield those allies for 1.',
  ],
  'merc-bribe-rat': [
    '',
    'Vs a blocker: 50% no counterattack.',
    'Vs a blocker: 75% no counterattack; a weak foe it kills joins as an echo.',
  ],
  'merc-grease-oracle': [
    '',
    'Adjacent friendly fighters strike with +1 power.',
    'Adjacent friendly fighters strike with +2 power.',
  ],
}

export function clashTwistText(id: string, level: number): string {
  return (
    CLASH_TWISTS[id]?.[Math.min(2, Math.max(0, Math.round(level) - 1))] ?? ''
  )
}
