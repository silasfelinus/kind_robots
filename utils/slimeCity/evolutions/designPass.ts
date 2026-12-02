// Design pass (Silas, 2026-12-02 PT): "Several of my feedbacks were that some
// of the fighters were clearly just gear that had been changed to be a
// fighter. We need interesting fighters ... Cards that affect other cards.
// Cards that upgrade. Cards that do direct damage. Cards that heal. Cards
// that build to something cool." Each former gear or trap fighter is now a
// character with its own move, and a few samey fighters got new stages.
// Registered last in clashEvolutions.ts, so these replace older stages.
import {
  armor,
  boss,
  bounce,
  charm,
  chance,
  cleanse,
  countdown,
  damage,
  devolve,
  draw,
  duel,
  execute,
  grant,
  guard,
  handSize,
  heal,
  levelUp,
  life,
  mend,
  on,
  once,
  pounce,
  power,
  promote,
  push,
  rescue,
  retreat,
  revive,
  sharpen,
  shift,
  stage,
  stun,
  summon,
  trash,
  when,
  banish,
  type CardEvolution,
} from './dsl'

export const DESIGN_PASS_EVOLUTIONS: Record<string, CardEvolution> = {
  // ---------------------------------------------------------- catgirls
  // Pip Stitchwhisker (was Suture Line)
  's3-catgirls-suture-line': {
    levelOneText: 'A cheap apprentice medic whose fall patches up a friend.',
    base: 'Pip Stitchwhisker',
    1: stage('Practice Stitches', [on('death', heal(3, 'woundedAlly'))]),
    2: stage('Sewn Into the Crew', [
      on('enter', grant('regen', 'adjacentAllies')),
      on('death', heal(3, 'woundedAlly')),
    ]),
    3: stage('Her Last Stitch', [
      on('enter', grant('regen', 'adjacentAllies')),
      on('death', levelUp('woundedAlly'), heal(3, 'woundedAllies')),
    ]),
  },
  // Hush Marlowe (was Catwalk Garrote)
  's3-catgirls-garrote': {
    levelOneText: 'A silent ambusher who drops in, then slips away.',
    base: 'Hush Marlowe',
    2: stage('Silent Wire', [
      on('hit', stun('target')),
      on('kill', shift('self', 'safe')),
    ]),
    3: stage('Strangler of the Catwalk', [
      on('enter', duel('weakestFoe')),
      on('kill', sharpen(2, 'self')),
    ]),
  },
  // Dr. Purrcilla Quack (was False Clinic Sign)
  's3-catgirls-false-clinic': {
    levelOneText:
      'A fake doctor who sedates the foe across instead of fighting.',
    base: 'Dr. Purrcilla Quack',
    1: stage('Free Checkup', [on('tap', stun('across'), mend(1))]),
    2: stage('Anesthesia, Billed', [
      on('tap', stun('across'), mend(2), heal(2, 'woundedAlly')),
    ]),
    3: stage('Malpractice', [
      on('tap', stun('laneFoes'), mend(3)),
      on('kill', levelUp('woundedAlly')),
    ]),
  },
  // Juniper Two-Leap (was Second Pounce Rig)
  's3-catgirls-pounce-rig': {
    levelOneText: 'A loner tigress who coils up to leap at the rival boss.',
    base: 'Juniper Two-Leap',
    stats: { 3: { attack: 1 } },
    1: stage('Hunts Alone', [], { lone: 1 }),
    2: stage('Coiling', [on('turnStart', countdown(2, pounce()))], { lone: 1 }),
    3: stage('The Second Leap', [on('turnStart', pounce())], { lone: 2 }),
  },
  // Gutterglass Scout
  's3-catgirls-glasswalker': {
    levelOneText: 'A fragile scout who teaches the crew to slip their alleys.',
    base: 'Gutterglass Scout',
    2: stage('This Way Out', [
      on('enter', grant('prowl', 'adjacentAllies')),
      on('hit', shift('self', 'free')),
    ]),
    3: stage('Lead the Breakout', [
      on('enter', grant('prowl', 'allies')),
      on('hit', shift('self', 'free'), power(2, 'adjacentAllies')),
    ]),
  },
  // Mau-77
  mau: {
    levelOneText: 'A tracking-chipped stray who never loses a blood trail.',
    base: 'Mau-77',
    2: stage('Scent Locked', [
      on('kill', shift('self', 'engage'), heal(2, 'self')),
    ]),
    3: stage('Bloodhound Protocol', [
      on('kill', shift('self', 'engage'), duel('across')),
    ]),
  },
  // Madame Chimera
  chimera: {
    levelOneText: 'The spliced matriarch who upgrades the escapees around her.',
    base: 'Madame Chimera',
    1: stage('Splice Matron', [on('enter', grant('prowl', 'adjacentAllies'))]),
    2: stage('Graft the Litter', [on('enter', levelUp('adjacentAllies'))]),
    3: stage('The Pride Evolves', [
      on('enter', levelUp('otherAllies'), heal(2, 'otherAllies')),
    ]),
  },
  // ---------------------------------------------------------- bloodfairies
  // Rhonda Restring (was Amp Tripwire)
  'amp-tripwire': {
    levelOneText: 'A roadie who powers up the band members beside her.',
    base: 'Rhonda Restring',
    1: stage('Plug Them In', [on('tap', power(2, 'adjacentAllies'))]),
    2: stage('Fresh Strings', [
      on('tap', power(2, 'adjacentAllies'), heal(2, 'adjacentAllies')),
    ]),
    3: stage('Soundcheck Complete', [
      on('enter', levelUp('adjacentAllies')),
      on('tap', power(3, 'adjacentAllies')),
    ]),
  },
  // Minnow (was Moshpit Tripcord)
  's3-bloodfairies-tripcord': {
    levelOneText: 'A pit kid who always has friends waiting to fill her spot.',
    base: 'Minnow',
    1: stage('Pulled Back Up', [
      on('death', summon('nearest', 1, 1, ['swarm'])),
    ]),
    2: stage('The Pit Grows', [
      on('turnStart', countdown(2, summon('nearest', 1, 2, ['swarm']))),
      on('death', summon('nearest', 1, 1, ['swarm'])),
    ]),
    3: stage('Circle Pit', [
      on('turnStart', countdown(2, summon('everyEmpty', 1, 1, ['swarm']))),
    ]),
  },
  // Volta Lowe (was Broken Amp Socket)
  's3-bloodfairies-amp-socket': {
    levelOneText:
      'A live-wire bassist who can blast through armor at her own risk.',
    base: 'Volta Lowe',
    stats: { 3: { hp: 2 } },
    1: stage('Bare Wire', [
      on('tap', damage(2, 'strongestFoe', true), damage(1, 'self')),
    ]),
    2: stage('Ground Loop', [
      on('tap', damage(3, 'strongestFoe', true), damage(1, 'self')),
    ]),
    3: stage('Blow the Breaker', [
      on('tap', damage(3, 'allFoes', true), damage(2, 'self')),
    ]),
  },
  // Bertie Peel (was Bouncer Banana Peel)
  's3-bloodfairies-banana-bouncer': {
    levelOneText: 'A big bouncer who guards the band and throws rivals out.',
    base: 'Bertie Peel',
    stats: { 3: { hp: 3 } },
    1: stage('Hands Off the Band', [on('enter', guard(2, 'adjacentAllies'))]),
    2: stage('Not on the List', [
      on('tap', bounce('across'), damage(2, 'self')),
    ]),
    3: stage('Closing Time', [
      on('enter', bounce('strongestFoe')),
      on('tap', bounce('across'), damage(2, 'self')),
    ]),
  },
  // Odette Encore (was Last Encore Boots)
  's3-bloodfairies-encore-boots': {
    levelOneText: 'A dancer who can bow out and return for a bigger encore.',
    base: 'Odette Encore',
    1: stage('Take a Bow', [on('tap', power(2, 'adjacentAllies'), retreat())]),
    2: stage('Encore!', [
      on('enter', power(2, 'allies')),
      on('tap', power(3, 'adjacentAllies'), retreat()),
    ]),
    3: stage('Never Leaves the Stage', [
      on('enter', charm('weakestFoe', 4), power(2, 'allies')),
    ]),
  },
  // Bassquake Colossus
  's2-bloodfairies-bassquake-colossus': {
    levelOneText: 'A walking speaker stack building toward the drop.',
    base: 'Bassquake Colossus',
    1: stage('Warm-Up Hum', [on('tap', stun('across'))]),
    2: stage('Building the Drop', [
      on(
        'turnStart',
        countdown(3, damage(4, 'laneFoes'), damage(1, 'adjacentAllies')),
      ),
    ]),
    3: stage('The Bass Drop', [
      on(
        'turnStart',
        countdown(2, damage(6, 'laneFoes'), damage(1, 'adjacentAllies')),
      ),
    ]),
  },
  // Queen Safety Pin
  queen: {
    levelOneText: 'The band queen, who wins rivals over one song at a time.',
    base: 'Queen Safety Pin',
    2: stage('Safety Pin Sermon', [on('enter', charm('weakestFoe', 3))]),
    3: stage('Coronation Riot', [
      on('turnStart', countdown(2, charm('strongestFoe'))),
    ]),
  },
  // Mosquito Disc Jockey
  's2-bloodfairies-mosquito-disc-jockey': {
    levelOneText: 'A DJ who drains the room and feeds it to your boss.',
    base: 'Mosquito Disc Jockey',
    1: stage('Request Line', [on('tap', damage(1, 'weakestFoe'), mend(1))]),
    2: stage('Bloodbeat', [on('tap', damage(1, 'allFoes'), mend(2))]),
    3: stage('Drop the Needle', [on('tap', damage(2, 'allFoes'), mend(3))]),
  },
  // ---------------------------------------------------------- ironjaw
  // Chockie Pimm (was Forklift Chock)
  's3-ironjaw-forklift-chock': {
    levelOneText:
      'A tiny dock rookie who throws herself in front of her friends.',
    base: 'Chockie Pimm',
    1: stage('Under the Wheels', [on('enter', rescue('adjacentAllies'))]),
    2: stage('Pallet Pile-Up', [
      on('enter', rescue('adjacentAllies')),
      on('death', sharpen(1, 'adjacentAllies')),
    ]),
    3: stage('Whole Dock Covered', [
      on('enter', rescue('allies')),
      on('death', sharpen(2, 'allies')),
    ]),
  },
  // Doc Slagwell (was Slag Spill)
  's3-ironjaw-slag-spill': {
    levelOneText:
      'A torch medic: strike with pierce, or tap to weld a friend shut.',
    base: 'Doc Slagwell',
    stats: { 3: { hp: 2 } },
    1: stage('Field Weld', [on('tap', heal(2, 'woundedAlly'))]),
    2: stage('Hot Seam', [
      on('tap', life(1, 'woundedAlly'), heal(3, 'woundedAlly')),
    ]),
    3: stage('Field Hospital', [
      on('enter', heal(3, 'woundedAllies')),
      on('tap', life(1, 'woundedAllies'), heal(3, 'woundedAllies')),
    ]),
  },
  // Marta Grill (was Overtime Paywall)
  's3-ironjaw-overtime-toll': {
    levelOneText:
      "The local's treasurer bills management while the crew stands together.",
    base: 'Marta Grill',
    1: stage('Dues Are Due', [on('enter', when('crowd', boss(2)))]),
    2: stage('Back Pay', [on('turnStart', when('crowd', boss(2)))]),
    3: stage(
      'Strike Fund',
      [on('turnStart', when('crowd', boss(3), mend(2)))],
      { aura: { n: 1, to: 'otherAllies' } },
    ),
  },
  // Tess Stomper (was Steel-Toed Pistons)
  's3-ironjaw-toe-pistons': {
    levelOneText:
      'A piston-heeled hoofer who dances from one fight into the next.',
    base: 'Tess Stomper',
    stats: { 3: { attack: 1 } },
    2: stage('Shift Change Shuffle', [on('strike', shift('self', 'engage'))]),
    3: stage('Showstopper Kick-Line', [
      on('strike', shift('self', 'engage'), damage(3, 'across')),
    ]),
  },
  // Ida Crowbarrow (was Foreman Crowbar)
  's3-ironjaw-foreman-crowbar': {
    levelOneText:
      "A crowbar forewoman who levers blockers out of the crew's way.",
    base: 'Ida Crowbarrow',
    stats: { 3: { attack: 2 } },
    2: stage('Leverage', [on('hit', push('target'))]),
    3: stage('Pry the Office Door', [
      on('hit', push('target'), when('acrossEmpty', pounce())),
    ]),
  },
  // Lockjaw Lou (was Hydraulic Lockjaw)
  's2-ironjaw-hydraulic-lockjaw': {
    levelOneText:
      'A snaring old picket captain who holds his alley with his teeth.',
    base: 'Lockjaw Lou',
    stats: { 3: { hp: 4 } },
    2: stage('Picket Line', [on('enter', stun('across'))], {
      pacifist: true,
      hex: { n: 2, to: 'laneFoes' },
    }),
    3: stage('Wildcat Strike', [on('enter', stun('laneFoes'))], {
      pacifist: true,
      hex: { n: 2, to: 'laneFoes' },
      aura: { n: 2, to: 'adjacentAllies' },
    }),
  },
  // Ottilie Brassfoot (was Overtime Pistons)
  's2-ironjaw-overtime-pistons': {
    levelOneText:
      'A night machinist who upgrades the cards waiting in your hand.',
    base: 'Ottilie Brassfoot',
    1: stage('Bench Work', [on('enter', promote('hand'))]),
    2: stage('Retrofit', [on('enter', levelUp('adjacentAllies'))]),
    3: stage('Every Bench Running', [on('enter', levelUp('otherAllies'))], {
      pacifist: true,
    }),
  },
  // Chrome Scrapper
  scrapper: {
    levelOneText: 'A scrappy 1-drop who gets meaner with every dent she takes.',
    base: 'Chrome Scrapper',
    2: stage('Every Dent Counts', [on('hit', sharpen(1, 'self'))]),
    3: stage('Picks on the Big One', [
      on('enter', duel('strongestFoe')),
      on('hit', sharpen(1, 'self')),
    ]),
  },
  // Maw-9000
  juggernaut: {
    levelOneText: 'A slow war machine whose boiler builds toward a blast.',
    base: 'Maw-9000',
    1: stage('Cold Start', [
      on('turnStart', countdown(4, damage(3, 'across'))),
    ]),
    2: stage('Boiler Warming', [
      on('turnStart', countdown(3, damage(4, 'laneFoes'))),
    ]),
    3: stage('Maw Unleashed', [
      on('enter', damage(3, 'laneFoes')),
      on('turnStart', countdown(2, damage(5, 'allFoes'))),
    ]),
  },
  // ---------------------------------------------------------- undertow
  // Gutterlip Gus (was Snitch Grate)
  'snitch-grate': {
    levelOneText:
      'An informant who ambushes from the drain and spills rival plans.',
    base: 'Gutterlip Gus',
    2: stage('Sings Like a Canary', [once('hit', handSize(-1, 'rival'))]),
    3: stage("State's Evidence", [on('enter', draw(1), handSize(-1, 'rival'))]),
  },
  // Madame Tollwick (was Culvert Tollwire)
  's2-undertow-culvert-tollwire': {
    levelOneText: 'A smuggler queen who holds the culvert with a snaring wire.',
    base: 'Madame Tollwick',
    2: stage('Turned Back', [on('enter', bounce('across'))]),
    3: stage('Lost in Transit', [
      on('enter', bounce('across'), trash(1, 'rival')),
    ]),
  },
  // Needlefinger Nell (was Wiretap Spikes)
  's2-undertow-wiretap-spikes': {
    levelOneText: 'A wiretapper who listens instead of fighting when it pays.',
    base: 'Needlefinger Nell',
    1: stage('Crossed Wires', [on('tap', draw(1))]),
    2: stage('Party Line', [on('tap', draw(1), trash(2, 'rival'))]),
    3: stage('Every Line Tapped', [
      on('enter', handSize(1, 'own')),
      on('tap', draw(1), trash(2, 'rival')),
    ]),
  },
  // Ondine Sluicewright (was Floodgate Clamp)
  's3-undertow-floodgate-clamp': {
    levelOneText:
      'A floodgate keeper who washes rivals into the alley she wants.',
    base: 'Ondine Sluicewright',
    stats: { 3: { attack: 1 } },
    2: stage('Open the Sluice', [on('enter', push('across'))]),
    3: stage('Spring Tide', [on('enter', push('laneFoes'), stun('laneFoes'))]),
  },
  // Mister Nobody (was Anonymous Invoice)
  's3-undertow-anonymous-invoice': {
    levelOneText:
      'An ambushing assassin who strikes first from the storm drain.',
    base: 'Mister Nobody',
    stats: { 3: { attack: 1 } },
    2: stage('Knife in the Dark', [on('enter', stun('across'))], { bully: 2 }),
    3: stage(
      'Back Down the Drain',
      [on('enter', stun('across')), on('kill', retreat())],
      { bully: 3 },
    ),
  },
  // Pip Ogle (was Periscope Lens)
  's3-undertow-periscope-lens': {
    levelOneText:
      'A periscope sniper: strike across, or tap to snipe anywhere.',
    base: 'Pip Ogle',
    1: stage('Spotting', [on('tap', damage(1, 'weakestFoe', true))]),
    2: stage('Mark and Fire', [
      on('tap', damage(2, 'weakestFoe', true), stun('strongestFoe')),
    ]),
    3: stage('Firing Solution', [
      on('tap', damage(3, 'strongestFoe', true), stun('strongestFoe')),
    ]),
  },
  // Captain Ishmaela Barb (was Tunnel Harpoon)
  's3-undertow-tunnel-harpoon': {
    levelOneText:
      'A tunnel whaler who harpoons the biggest thing in the sewer.',
    base: 'Captain Ishmaela Barb',
    stats: { 3: { attack: 1, hp: 2 } },
    2: stage('Harpoon the Big One', [
      on('enter', damage(2, 'strongestFoe', true), stun('strongestFoe')),
    ]),
    3: stage('Reel It Under', [on('enter', bounce('strongestFoe'), draw(1))]),
  },
  // Drainpipe Interrogator
  's2-undertow-drainpipe-interrogator': {
    levelOneText: 'A snaring questioner who shreds rival plans with every hit.',
    base: 'Drainpipe Interrogator',
    stats: { 3: { attack: 1 } },
    2: stage('Twenty Questions', [on('hit', trash(1, 'rival'))]),
    3: stage('The Confession', [
      on('hit', trash(2, 'rival')),
      on('kill', stun('strongestFoe')),
    ]),
  },
  // Quiet Room Listener
  's3-undertow-quiet-listener': {
    levelOneText:
      'A REGEN listener who waits out raids and builds to a lockdown.',
    base: 'Quiet Room Listener',
    2: stage('Long Silence', [
      on('turnStart', countdown(3, stun('strongestFoe'), draw(1))),
    ]),
    3: stage('The Long Game', [
      on('enter', stun('strongestFoe')),
      on('turnStart', countdown(2, stun('laneFoes'), draw(2))),
    ]),
  },
  // Subsurface Warden
  's2-undertow-subsurface-warden': {
    levelOneText:
      'A slow armored jailer who can lock rivals down instead of fighting.',
    base: 'Subsurface Warden',
    stats: { 3: { hp: 4 } },
    2: stage('Lock the Cell', [on('tap', stun('across'), guard(2, 'self'))]),
    3: stage('Oubliette', [
      on('enter', stun('laneFoes')),
      on('tap', stun('laneFoes'), damage(2, 'laneFoes', true)),
    ]),
  },
  // ---------------------------------------------------------- mercenary
  // Pell Glasswhistle (was Glass Echo Plate)
  'merc-glass-echo': {
    levelOneText: 'A one-cost busker whose tap stuns the foe across.',
    base: 'Pell Glasswhistle',
    stats: { 3: { attack: 2, hp: 5 } },
    1: stage('Busking', [on('tap', stun('across'))]),
    2: stage('Feedback Loop', [
      on('tap', stun('across')),
      on('turnStart', countdown(3, stun('laneFoes'), damage(2, 'laneFoes'))),
    ]),
    3: stage('Shatter Note', [
      on('enter', stun('allFoes')),
      on('turnStart', countdown(2, damage(3, 'allFoes'))),
    ]),
  },
  // Grizelda Tollmother (was Concealed Tollbooth)
  'merc-concealed-tollbooth': {
    levelOneText: 'A troll whose every hit also tolls the rival boss.',
    base: 'Grizelda Tollmother',
    1: stage('Exact Change', [on('hit', boss(1))]),
    2: stage('Rush Hour Rates', [on('hit', boss(2), mend(1))]),
    3: stage('Turned Back at the Gate', [
      on('enter', bounce('strongestFoe')),
      on('hit', boss(3), mend(2)),
    ]),
  },
  // Chef Ricochet (was Boomerang Buffet)
  'merc-boomerang-buffet': {
    levelOneText:
      'A chef whose tap feeds her neighbors and plates the foe across.',
    base: 'Chef Ricochet',
    stats: { 3: { attack: 4, hp: 10 } },
    1: stage('Plate Returns', [
      on('tap', heal(2, 'adjacentAllies'), damage(2, 'across')),
    ]),
    2: stage('All You Can Eat', [
      on('tap', heal(3, 'adjacentAllies'), damage(3, 'across')),
    ]),
    3: stage('Family Meal', [
      on('enter', life(2, 'allies')),
      on('tap', heal(4, 'adjacentAllies'), damage(4, 'across')),
    ]),
  },
  // President Maud of Road Works (was Invisible Speed Bump)
  'merc-invisible-bump': {
    levelOneText:
      'A flagger whose tap shoves the foe across into another alley.',
    base: 'President Maud of Road Works',
    stats: { 3: { attack: 2, hp: 9 } },
    1: stage('Stop / Slow', [on('tap', push('across'))]),
    2: stage('Detour Ahead', [on('tap', stun('across'), push('across'))]),
    3: stage('Road Works Republic', [
      on('enter', summon('neighbors', 0, 4)),
      on('tap', stun('across'), push('across')),
    ]),
  },
  // Auntie Haggle-Ankle (was Night Market Tripwire)
  'merc-market-tripwire': {
    levelOneText: 'A haggler who buys a weak rival onto your side on arrival.',
    base: 'Auntie Haggle-Ankle',
    1: stage('Low-Ball Offer', [on('enter', charm('weakestFoe', 2))]),
    2: stage('Two for One', [on('enter', charm('weakestFoe', 4))]),
    3: stage('Everything Must Go', [on('enter', charm('across', 7), draw(1))]),
  },
  // Dunleavy Sparks (was Flooded Fusebox)
  'merc-flooded-fusebox': {
    levelOneText:
      'An electrician who hums, then blows the alley every few turns.',
    base: 'Dunleavy Sparks',
    stats: { 3: { attack: 4, hp: 11 } },
    1: stage('Hum in the Walls', [
      on('turnStart', countdown(3, damage(3, 'laneFoes'))),
    ]),
    2: stage('Brownout', [
      on('turnStart', countdown(2, damage(3, 'laneFoes'), stun('laneFoes'))),
    ]),
    3: stage('Ten-Block Blackout', [
      on('enter', damage(3, 'allFoes'), damage(1, 'allies')),
      on('turnStart', countdown(2, damage(3, 'allFoes'))),
    ]),
  },
  // Sergeant Bookmark (was Dog-Eared Mine)
  'merc-dog-eared-mine': {
    levelOneText: 'A veteran drill sergeant who levels up your other cards.',
    base: 'Sergeant Bookmark',
    stats: { 3: { attack: 4, hp: 12 } },
    1: stage('Field Manual', [on('enter', promote('hand'))]),
    2: stage('Drill Sergeant', [on('enter', levelUp('adjacentAllies'))]),
    3: stage('Final Exam', [
      on('enter', levelUp('otherAllies')),
      on('death', damage(4, 'laneFoes')),
    ]),
  },
  // Queenie Buzzcut (was Bag of Very Angry Bees)
  'merc-angry-bees': {
    levelOneText: 'A beekeeper who shakes her bag to sting random foes.',
    base: 'Queenie Buzzcut',
    1: stage('Shake the Bag', [
      on('tap', damage(1, 'randomFoe'), damage(1, 'randomFoe')),
    ]),
    2: stage('Hive Mind', [
      on('turnStart', summon('nearest', 1, 2, ['swarm'])),
    ]),
    3: stage("The Queen's Grudge", [
      on('enter', summon('everyEmpty', 2, 2, ['swarm'])),
      on(
        'tap',
        damage(2, 'randomFoe'),
        damage(2, 'randomFoe'),
        damage(2, 'randomFoe'),
      ),
    ]),
  },
  // Mx. Wobblesby (was Squeaky Wheel)
  'merc-squeaky-wheel': {
    levelOneText: 'A unicycling complainer who rolls to a new alley on a tap.',
    base: 'Mx. Wobblesby',
    stats: { 3: { attack: 3, hp: 7 } },
    1: stage('Pedal Over', [on('tap', shift('self', 'free'), heal(2, 'self'))]),
    2: stage('Formal Complaint', [
      on('tap', shift('self', 'engage'), stun('across')),
    ]),
    3: stage('Speak to the Manager', [
      on('tap', shift('self', 'engage'), stun('across'), devolve('across')),
    ]),
  },
  // Lunchbox Lark (was Edible Kevlar)
  'merc-edible-kevlar': {
    levelOneText:
      'A caterer whose lunch lets a hurt ally survive one lethal hit.',
    base: 'Lunchbox Lark',
    1: stage('Hot Delivery', [on('enter', rescue('woundedAlly'))]),
    2: stage('Packed Lunches', [
      on('enter', rescue('adjacentAllies'), guard(1, 'adjacentAllies')),
    ]),
    3: stage('Kevlar Potluck', [
      on('enter', rescue('allies'), heal(3, 'allies')),
    ]),
  },
  // Iris Updraft (was Emergency Wings)
  'merc-emergency-wings': {
    levelOneText: 'A daredevil who dives the rival boss over an empty alley.',
    base: 'Iris Updraft',
    stats: { 3: { attack: 5, hp: 8 } },
    1: stage('Ramp Jump', [on('enter', when('acrossEmpty', pounce()))]),
    2: stage('Crowd Goes Wild', [
      on('enter', pounce()),
      on('tap', when('crowd', pounce())),
    ]),
    3: stage('Encore!', [
      on('enter', sharpen(2, 'self'), pounce()),
      on('tap', pounce(), retreat()),
    ]),
  },
  // Clerk Snippet Vance (was Red Tape Scissors)
  'merc-red-tape-scissors': {
    levelOneText: 'A clerk who snips a wounded rival out of the match.',
    base: 'Clerk Snippet Vance',
    1: stage('Snip', [on('tap', execute(2))]),
    2: stage('Cut the Red Tape', [
      on('enter', cleanse('allies')),
      on('tap', execute(4)),
    ]),
    3: stage('Grand Ribbon-Cutting', [
      on('enter', cleanse('allies'), power(2, 'allies')),
      on('tap', execute(6)),
    ]),
  },
  // Saint Dimity (was Broken Halo)
  'merc-broken-halo': {
    levelOneText:
      'A cut-rate saint whose tap heals your most hurt ally and your boss.',
    base: 'Saint Dimity',
    stats: { 3: { attack: 4, hp: 12 } },
    1: stage('Small Mercies', [on('tap', heal(3, 'woundedAlly'), mend(1))]),
    2: stage('Patron of Lost Causes', [
      on('tap', heal(3, 'woundedAllies')),
      on('death', revive(3, 3)),
    ]),
    3: stage('One Last Miracle', [
      on('enter', revive(4, 5), heal(4, 'allies')),
    ]),
  },
  // Big Ruthie Flannelgut (was Union Suit)
  'merc-union-suit': {
    levelOneText: 'A union heavy who hits hardest with workers on both sides.',
    base: 'Big Ruthie Flannelgut',
    stats: { 3: { attack: 4, hp: 13 } },
    1: stage('Picket Shift', [on('enter', guard(1, 'adjacentAllies'))], {
      flanked: 2,
    }),
    2: stage('Collective Bargaining', [on('tap', sharpen(1, 'otherAllies'))], {
      flanked: 2,
    }),
    3: stage('General Strike', [on('enter', sharpen(2, 'otherAllies'))], {
      flanked: 3,
    }),
  },
  // ---------------------------------------------------------- the Unclaimed (five-part fusion)
  'merc-colossus-umbrella-desk': {
    levelOneText: 'A clerk who opens umbrellas over the allies beside her.',
    1: stage('Lost Umbrella', [on('enter', guard(1, 'adjacentAllies'))], {
      kin: 1,
    }),
    2: stage('Rainy Day Fund', [on('turnStart', guard(1, 'adjacentAllies'))], {
      kin: 1,
    }),
    3: stage(
      'Every Umbrella at Once',
      [on('turnStart', guard(2, 'adjacentAllies'), guard(1, 'self'))],
      { kin: 2 },
    ),
  },
  'merc-colossus-key-desk': {
    levelOneText: 'A key clerk whose tap picks the lock on the foe across.',
    1: stage('Skeleton Key', [on('tap', damage(2, 'across', true))], {
      kin: 1,
    }),
    2: stage(
      'Master Ring',
      [on('enter', cleanse('allies')), on('tap', damage(3, 'across', true))],
      { kin: 1 },
    ),
    3: stage('Keys to the City', [on('tap', damage(4, 'laneFoes', true))], {
      kin: 2,
    }),
  },
  'merc-colossus-sock-desk': {
    levelOneText: 'A sock clerk who patches up every hurt ally at round end.',
    1: stage('Warm Pair', [on('roundEnd', heal(1, 'woundedAllies'))], {
      kin: 1,
    }),
    2: stage('Darning Circle', [on('roundEnd', heal(2, 'woundedAllies'))], {
      kin: 1,
    }),
    3: stage(
      'Heart of Lint',
      [on('roundEnd', heal(3, 'woundedAllies')), on('death', revive(2, 4))],
      { kin: 2 },
    ),
  },
  'merc-colossus-denture-desk': {
    levelOneText: 'A denture clerk who bites the foe across on arrival.',
    1: stage('Snapping Test', [on('enter', duel('across'))], { kin: 1 }),
    2: stage(
      'Gnash',
      [on('enter', duel('strongestFoe')), on('kill', sharpen(1, 'self'))],
      { kin: 1 },
    ),
    3: stage(
      'Full Set',
      [
        on('enter', duel('strongestFoe')),
        on('kill', sharpen(1, 'otherAllies')),
      ],
      { kin: 2 },
    ),
  },
  'merc-colossus-leash-desk': {
    levelOneText: 'A leash clerk whose tap ties up the foe across.',
    1: stage('Short Leash', [on('tap', stun('across'), damage(1, 'across'))], {
      kin: 1,
    }),
    2: stage('Walkies', [on('tap', stun('laneFoes'))], { kin: 1 }),
    3: stage(
      'Retractable Mile',
      [on('enter', charm('weakestFoe', 4)), on('tap', stun('across'))],
      { kin: 2 },
    ),
  },
  // The fused leviathan: its level is its lowest piece's level.
  'merc-colossus-unclaimed': {
    levelOneText: 'Everything the city ever lost, come looking for its owners.',
    1: stage('Lost and Found Announcement', [
      on('enter', bounce('strongestFoe'), damage(2, 'allFoes')),
      on('turnStart', countdown(3, banish('strongestFoe'))),
    ]),
    2: stage('Held for Ninety Days', [
      on('enter', bounce('strongestFoe'), damage(3, 'allFoes')),
      on('turnStart', countdown(3, banish('strongestFoe'))),
    ]),
    3: stage('Everything Comes Home', [
      on('enter', bounce('strongestFoe'), damage(4, 'allFoes')),
      on('turnStart', countdown(2, banish('strongestFoe'))),
    ]),
  },
  // ---------------------------------------------------------- riot
  // Lulu Limelight (was Footlight Fireworks)
  's2-riot-fusebox-fireworks': {
    levelOneText: 'A footlight girl who wires her neighbors to blow.',
    base: 'Lulu Limelight',
    1: stage('Places, Please', [
      on('enter', grant('volatile', 'adjacentAllies')),
    ]),
    2: stage('Light the Footlights', [
      on('enter', grant('volatile', 'adjacentAllies')),
      on('tap', damage(1, 'adjacentAllies'), power(2, 'adjacentAllies')),
    ]),
    3: stage(
      'Every Bulb Blows',
      [on('enter', grant('volatile', 'otherAllies'))],
      { doubleBurst: true },
    ),
  },
  // Fifi Fishnet, the Slow Fuse (was Fishnet Fusewire)
  's3-riot-fusewire': {
    levelOneText: 'A one-drop fuse that burns toward a lane-wide pop.',
    base: 'Fifi Fishnet',
    1: stage('Lit at Both Ends', [
      on('turnStart', countdown(3, damage(2, 'laneFoes'))),
    ]),
    2: stage('Swinging Fuse', [
      on('turnStart', countdown(2, damage(2, 'laneFoes'))),
    ]),
    3: stage('Grand Finale Fuse', [
      on(
        'turnStart',
        countdown(2, damage(3, 'allFoes'), damage(1, 'adjacentAllies')),
      ),
    ]),
  },
  // Roxie Roman-Candle, Head Usher (was Late Show Rocket)
  's3-riot-night-market-rocket': {
    levelOneText: 'An usher who shoves the foe across out of her aisle.',
    base: 'Roxie Roman-Candle',
    1: stage('This Way, Please', [on('enter', push('across'))]),
    2: stage('Seated by Force', [
      on('enter', push('across'), when('acrossEmpty', power(2, 'self'))),
    ]),
    3: stage('Rocket to the Royal Box', [
      on('enter', push('laneFoes'), pounce()),
    ]),
  },
  // Desdemona Brimstone, Diva (was Booby-Trapped Dressing Room)
  's3-riot-confession-booth': {
    levelOneText:
      'A diva who survives one killing blow, then brings the house down.',
    base: 'Desdemona Brimstone',
    1: stage('Not Before My Aria', [on('enter', rescue('self'))]),
    2: stage('The Diva Glare', [
      on('enter', rescue('self'), stun('strongestFoe')),
    ]),
    3: stage('The House Comes Down', [
      on('enter', rescue('self'), stun('strongestFoe')),
      on('death', damage(3, 'allFoes'), damage(1, 'allies')),
    ]),
  },
  // Tallulah Hotfoot, Tap Dancer (was Scorched Platform Boots)
  's3-riot-charred-sneakers': {
    levelOneText: 'A tap dancer who skips her strike to kick sparks and slide.',
    base: 'Tallulah Hotfoot',
    1: stage('Hotfoot Shuffle', [
      on('tap', damage(1, 'across'), shift('self', 'free')),
    ]),
    2: stage('Flaming Time Step', [
      on('tap', damage(2, 'across'), shift('self', 'free')),
    ]),
    3: stage('The Big Finish', [
      on('tap', damage(2, 'laneFoes'), countdown(3, damage(4, 'allFoes'))),
    ]),
  },
  // Saint Ignatia, the Last Bow (was Curtain-Call Medal)
  's3-riot-posthumous-saint': {
    levelOneText:
      'The headliner: a heavy who makes the whole troupe burn brighter.',
    base: 'Saint Ignatia',
    1: stage('Headliner', [], { aura: { n: 1, to: 'adjacentAllies' } }),
    2: stage('Top Billing', [on('death', sharpen(2, 'adjacentAllies'))], {
      aura: { n: 1, to: 'adjacentAllies' },
    }),
    3: stage(
      'Legend of the Big Top',
      [
        on('turnStart', countdown(3, damage(4, 'allFoes'))),
        on('death', summon('neighbors', 2, 2, ['volatile'])),
      ],
      { aura: { n: 1, to: 'adjacentAllies' } },
    ),
  },
  // Madame Cinders, Fortune-Teller (was Fortune-Teller of Sparks)
  's3-riot-alley-prophet': {
    levelOneText: 'A sturdy two-drop who dares the rival to strike her.',
    base: 'Madame Cinders',
    2: stage('Crossed Palm', [on('tap', promote('hand'), damage(1, 'self'))]),
    3: stage('The Tower Card', [
      on('tap', promote('hand'), chance(50, damage(3, 'allFoes'))),
    ]),
  },
  // Gloria Glowboat, Parade Queen (was Glowing Showboat Float)
  's2-riot-radioactive-parade-float': {
    levelOneText:
      'A slow parade queen who pelts random foes with flaming beads.',
    base: 'Gloria Glowboat',
    1: stage('Throw Me Something', [on('roundEnd', damage(1, 'randomFoe'))]),
    2: stage('Flaming Beads', [
      on(
        'roundEnd',
        damage(1, 'randomFoe'),
        damage(1, 'randomFoe'),
        damage(1, 'randomFoe'),
      ),
    ]),
    3: stage('The Parade Never Ends', [
      on('roundEnd', damage(2, 'randomFoe')),
      on('turnStart', countdown(2, summon('everyEmpty', 1, 1, ['volatile']))),
    ]),
  },
  // ---------------------------------------------------------- exchange
  // Brother Goldpalm, Seller of Indulgences (was Gilded Hand of the Deep)
  's1-golden-handshake': {
    levelOneText:
      'A friar who sells your neighbors strength for a little of their blood.',
    base: 'Brother Goldpalm',
    1: stage('Small Indulgence', [
      on('tap', damage(1, 'adjacentAllies'), mend(2)),
    ]),
    2: stage('Paid-Up Sins', [
      on(
        'tap',
        damage(1, 'adjacentAllies'),
        sharpen(1, 'adjacentAllies'),
        mend(1),
      ),
    ]),
    3: stage('Plenary Indulgence', [
      on('tap', damage(1, 'adjacentAllies'), levelUp('adjacentAllies')),
    ]),
  },
  // Hookmother Gristle (was Unseen Hook)
  's2-exchange-invisible-lien': {
    levelOneText: 'An ambush butcher who strikes up from under the street.',
    base: 'Hookmother Gristle',
    2: stage('Hooked from Below', [
      on('enter', devolve('across'), levelUp('self')),
    ]),
    3: stage("The Hookmother's Harvest", [
      on('enter', devolve('laneFoes')),
      on('kill', mend(3)),
    ]),
  },
  // Sister Scab, Glyph Acolyte (was Bleeding Glyph)
  's3-exchange-late-fee-sticker': {
    levelOneText:
      'A one-drop acolyte whose mark makes the foe across hit softer.',
    base: 'Sister Scab',
    1: stage('First Glyph', [], { hex: { n: 1, to: 'across' } }),
    2: stage("The Debtor's Mark", [on('death', devolve('across'))], {
      hex: { n: 1, to: 'across' },
    }),
    3: stage(
      'Every Debt Written',
      [on('death', devolve('laneFoes'), mend(2))],
      { hex: { n: 1, to: 'laneFoes' } },
    ),
  },
  // Deacon Rattlechain, Reliquary Keeper (was Reliquary Snare)
  's3-exchange-escrow-snare': {
    levelOneText: 'A chain-swinging deacon who stuns the rival he hits.',
    base: 'Deacon Rattlechain',
    2: stage('Chain of Custody', [
      on('turnStart', countdown(3, bounce('across'))),
    ]),
    3: stage('Sealed in the Reliquary', [
      on('turnStart', countdown(2, bounce('across'), mend(2))),
    ]),
  },
  // Mortimer Cartwright, Bone-Cart Driver (was Bone-Cart Summons)
  's3-exchange-repossession-notice': {
    levelOneText: 'A cart driver who grows stronger with every knockout.',
    base: 'Mortimer Cartwright',
    2: stage('Bring Out Your Dead', [on('kill', promote('discard'))]),
    3: stage('The Cart Comes Round', [
      on('roundEnd', promote('discard'), mend(1)),
    ]),
  },
  // Brother Hearse, Pallbearer (was Pallbearer Greaves)
  's3-exchange-ledger-greaves': {
    levelOneText:
      'A pallbearer who catches a falling ally before the last blow.',
    base: 'Brother Hearse',
    1: stage('Steady Shoulders', [on('enter', rescue('woundedAlly'))]),
    2: stage('Carried Out Feet First', [
      on('enter', rescue('adjacentAllies')),
      on('tap', shift('self', 'free')),
    ]),
    3: stage('Funeral at a Run', [
      on('enter', rescue('adjacentAllies')),
      on('death', levelUp('adjacentAllies')),
    ]),
  },
  // Bishop Marrowmere, Keeper of the Tithe (was Bone Tithe Sigil)
  's3-exchange-collection-badge': {
    levelOneText:
      'A heavy bishop who tithes your whole crew to heal your boss.',
    base: 'Bishop Marrowmere',
    1: stage('Collection Plate', [
      on('tap', damage(1, 'otherAllies'), mend(3)),
    ]),
    2: stage('Sermon of the Plate', [
      on('tap', damage(1, 'otherAllies'), mend(4)),
      on('kill', mend(2)),
    ]),
    3: stage('The Great Tithe', [
      on('enter', devolve('allFoes')),
      on('tap', damage(1, 'otherAllies'), mend(5)),
    ]),
  },
  // Widow Ossory, Reader of Wills (was Tithe Flagstone)
  's1-debt-garnish': {
    levelOneText:
      'A sturdy widow who gives her own level away to her neighbors.',
    base: 'Widow Ossory',
    2: stage('Early Inheritance', [
      on('tap', devolve('self'), levelUp('adjacentAllies')),
    ]),
    3: stage('The Will Is Read', [
      on('enter', levelUp('adjacentAllies')),
      on('tap', devolve('self'), levelUp('adjacentAllies')),
    ]),
  },
  // Brother Cleaver, Altar Butcher (was Altar-Guard Butcher)
  's3-exchange-hostile-takeover-goon': {
    levelOneText: 'A butcher who gets stronger with each knockout.',
    base: 'Brother Cleaver',
    2: stage('Drag to the Altar', [on('tap', duel('weakestFoe'))]),
    3: stage('The Holy Cut', [
      on('tap', duel('strongestFoe')),
      on('kill', mend(3)),
    ]),
  },
  // Little Brother Lancet, Choirboy (was Vein-Tithe Novice)
  's3-exchange-wage-garnisher': {
    levelOneText: 'A one-drop choirboy whose hits feed your boss.',
    base: 'Little Brother Lancet',
    1: stage('First Draw of Blood', [on('hit', mend(1))]),
    2: stage('Hymn of the Lancet', [
      on('hit', mend(1)),
      on('death', promote('hand')),
    ]),
    3: stage('Solo in the Choir', [on('hit', mend(2), devolve('across'))]),
  },
  // ---------------------------------------------------------- the pantomime war-mare (two-part fusion)
  'riot-panto-front': {
    levelOneText:
      'Front half of a horse costume: a kicker. Fuses with the rear.',
    1: stage('Rearing Kick', [on('tap', damage(2, 'across'))]),
    2: stage('Neigh-Sayer', [on('tap', damage(2, 'across'), stun('across'))]),
    3: stage('Wild Stallion Act', [on('tap', damage(3, 'laneFoes'))]),
  },
  'riot-panto-rear': {
    levelOneText:
      'Back half of a horse costume, full of fireworks. Fuses with the front.',
    1: stage('Backfire', [on('death', damage(1, 'adjacentFoes'))]),
    2: stage('Sparkler Tail', [on('roundEnd', damage(1, 'randomFoe'))]),
    3: stage('Rocket Rump', [
      on('roundEnd', damage(1, 'randomFoe'), damage(1, 'randomFoe')),
      on('death', damage(2, 'adjacentFoes')),
    ]),
  },
  // The fused war-mare: her level is her lower half's level.
  'riot-panto-warhorse': {
    levelOneText: 'Two performers, one costume, two alleys of fireworks.',
    1: stage('Oh Yes It Is!', [
      on('turnStart', countdown(2, damage(2, 'laneFoes'), boss(2))),
    ]),
    2: stage('Oh Yes It Is!', [
      on('turnStart', countdown(2, damage(3, 'laneFoes'), boss(2))),
    ]),
    3: stage('Grand Finale Gallop', [
      on('turnStart', countdown(2, damage(4, 'laneFoes'), boss(3))),
    ]),
  },
}
