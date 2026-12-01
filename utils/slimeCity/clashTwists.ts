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
    'Any rat death, either side: +1 attack for good (no cap).',
    'Any rat death, either side: +1 attack for good (no cap).',
    'Any rat death, either side: +1 attack for good (no cap). Its death hits adjacent foes for 2.',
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
    'When replacing an allied fighter, kill it and gain +2 attack and +2 life.',
    'When replacing an allied fighter, kill it and gain +3 attack and +4 life.',
  ],
  collector: [
    '',
    'Any rival death: +1 attack (max 10).',
    'Any rival death: +1 attack (max 10) and heal 1.',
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
    'Your fighter gets +4 power this round and re-arms AMBUSH: its next strike gets the +1 again. Not an extra strike.',
    'Your fighter gets +8 power this round; it and one adjacent ally (+2 power) re-arm AMBUSH: next strike +1 again, not an extra strike.',
    'Your fighter gets +12 power this round; it and both adjacent allies (+4 power) re-arm AMBUSH: next strike +1 again, not an extra strike.',
  ],
  reknit: [
    'Heal a friendly fighter 6.',
    'Heal a friendly fighter 7, and its most hurt neighbor 7.',
    'Heal a friendly fighter and both its neighbors 9; your last fallen ally returns as a 3/2 echo in a free alley.',
  ],
  laser: [
    'Stun a rival fighter and deal 1 damage to it.',
    'Stun a rival fighter and one rival beside it; deal 3 to the target.',
    'Stun a rival fighter and both rivals beside it; deal 5 to the target.',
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
    'Deal 3 to a rival and to the stronger rival beside it.',
    'Deal 5 to a rival and to the stronger rival beside it.',
    'Deal 8 to a rival and to both rivals beside it.',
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
    'On defeat, explode: 2 to adjacent rivals.',
    'On defeat: 2 to all rivals, 1 to adjacent allies.',
  ],
  kaboom: [
    'Each allied Volatile death: +1 attack for good.',
    'Each allied Volatile death: +2 attack for good.',
    'Each allied Volatile death: +3 attack for good.',
  ],
  confetti: [
    'Blast a rival and its neighboring enemies.',
    'Blast a rival and neighboring foes for 2; friendly neighbors take 1.',
    'Blast the whole rival row; distant foes take 2 and every friendly fighter takes 1.',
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
    'Disarm a rival trap in one alley.',
    'Disarm rival traps in this and adjacent alleys; draw one card.',
    'Disarm rival traps in all five alleys; draw two cards.',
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
    'Give one friend Collect.',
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
    'Arrive: adjacent allies get REGEN 2 (heal 2 each round).',
    'Arrive: adjacent allies get REGEN 3 and survive their next lethal hit at 1 life.',
    'Arrive: every ally, her too, gets REGEN 3 and survives its next lethal hit at 1 life.',
  ],
  bloodwire: [
    'Hidden razor floss punishes one intruder.',
    'Spring: damage intruder and one neighboring rival for 1.',
    'Spring: damage intruder and both neighboring rivals for 2.',
  ],
  feedback: [
    'Deal 5 to a rival fighter.',
    'Deal 8 to a rival; if you hold an alley beside it, the foes beside it take 3.',
    'Deal 25 to a rival. With 4 fighters out, every other rival takes 5; else, if you hold an alley beside it, foes beside it take 3.',
  ],
  overclock: [
    'Your fighter gets +5 power this round.',
    'Your fighter gets +9 power this round and takes 1 recoil.',
    'Your fighter gets +15 power this round and takes 3 recoil; rivals beside it take 3.',
  ],
  shocktrap: [
    'Hidden plate damages and stuns its visitor (no attack or counterattack).',
    'On trigger, arcs 1 damage to one adjacent rival.',
    'When sprung, stun its visitor and deal 2 damage and stun to both adjacent rivals.',
  ],
  ducttape: [
    'Heal a friendly fighter 5.',
    'Heal a friendly fighter 8; it gains +2 armor for good (max 3).',
    'Heal a friendly fighter 11, +3 armor (max 3); your last fallen ally returns as a 4/3 scrap echo with 2 armor.',
  ],
  firestorm: [
    'Roll seeded damage against one rival fighter.',
    'Roll seeded damage against a rival; reroll a weak result and keep the higher roll.',
    'Roll seeded damage, reroll weak damage; deal 2 to neighboring rivals and 1 to friendly neighbors.',
  ],
  fusevest: [
    'Equip a fighter with VOLATILE: it explodes when defeated.',
    "Grant VOLATILE; on defeat, deal 1 to the wearer's adjacent foes.",
    'Grant VOLATILE; on defeat, deal 1 to all rivals and neighboring allies.',
  ],
  drink: [
    'Temporarily boost the power of a friendly fighter.',
    'Seeded 50% chance to gain +2 extra surge; otherwise 1 recoil.',
    'Seeded 75% chance to gain +6 extra surge; otherwise 2 recoil.',
  ],
  blackout: [
    'Stun a rival fighter.',
    'Stun target and one adjacent rival; deal 1 to the target.',
    'Stun target and both adjacent rivals; deal 2 to target and 1 to each neighbor.',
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
    'Damage one rival fighter.',
    'Damage a rival fighter; if damage lands, heal your boss for 1.',
    'Damage a rival; on a hit, heal your boss 2 and grant nearby COLLECT allies +1 attack.',
  ],
  debttrap: [
    'Set a hidden debt trap in one alley.',
    'Arm it here and a weak lien in one empty adjacent alley.',
    'Arm it here and weak liens in both empty adjacent alleys.',
  ],
  hushmoney: [
    'Heal a friendly fighter.',
    'Heal a friendly fighter and restore 1 life to your boss.',
    'Heal a friendly fighter, restore 2 life to your boss, and give the fighter 2 shield.',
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
  spurs: [
    'Arrive beside an ally: it strikes +1 this round.',
    'Arrive: both neighboring allies strike +1 this round.',
    'Arrive: both neighboring allies gain +1 lasting attack.',
  ],
  wreckingfist: [
    'Your fighter gains +3 attack for good.',
    'Your fighter gains +5 attack for good and BULLDOZE (extra damage hits boss).',
    '+7 attack for good, BULLDOZE; a hit on a blocker deals 2 to boss and 1 to a rival beside it.',
  ],
  slap: [
    'Deal 4 to a rival fighter.',
    'Deal 7 to a rival fighter; if 2+ lands, stun it.',
    'Deal 11 to a rival. If 2+ lands: stun it, and rivals beside it take 4 and are stunned.',
  ],
  badluck: [
    'Arm an unpredictable grenade in one alley.',
    'When sprung, a seeded 50% chance blasts a neighboring rival for 2.',
    'Each neighboring rival independently has a 50% chance to take 3.',
  ],
  fuse: [
    "Permanently boost a friendly fighter's attack.",
    'Boost a fighter for good; 1 recoil.',
    'Boost; burn the weakest adjacent ally for +4, else 2 recoil.',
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
