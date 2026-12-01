// Authored stages for the first seventy's fighters (slime-city/t-081, Silas
// 2026-12-01 PT: "all level three cards should have a wow factor"). These 38
// fighters keep their hand-built twists from clashTwists.ts; each stage here
// adds a named beat that runs through the shared interpreter on top of the
// twist. Level twos add a small new tool; level threes add a moment.
import {
  armor,
  boss,
  charm,
  cleanse,
  damage,
  devolve,
  draw,
  grant,
  guard,
  handSize,
  heal,
  mend,
  on,
  pounce,
  power,
  rescue,
  revive,
  sharpen,
  shift,
  stage,
  stun,
  summon,
  trash,
  when,
  type CardEvolution,
} from './dsl'

export const FIRST_SEVENTY_FIGHTER_EVOLUTIONS: Record<string, CardEvolution> = {
  // ---------------------------------------------------------- catgirls
  // A neon-striped lab escapee: learns the rooftops, then finishes the hunt
  // on the rival boss. Counterplay: keep a sturdy blocker across her.
  lynx: {
    levelOneText: 'A neon-striped lab escapee who hunts the open rooftops.',
    2: stage('Rooftop Stalker', [on('enter', grant('prowl', 'self'))]),
    3: stage('Apex Lynx', [on('kill', pounce())]),
  },
  // A tracking-chip catgirl: scents blood, then her kills spray the pack.
  mau: {
    levelOneText: 'A tracking-chipped stray who never loses a blood trail.',
    2: stage('Scent Locked', [
      on('enter', grant('prowl', 'self')),
      on('kill', heal(1, 'self')),
    ]),
    3: stage('Bloodhound Protocol', [on('kill', damage(2, 'adjacentFoes'))]),
  },
  // The clinic cat: patches one ally, then guards the whole ward.
  calico: {
    levelOneText: 'The crew clinic cat: stitches first, questions later.',
    2: stage('Night Nurse', [on('enter', heal(2, 'woundedAllies'))]),
    3: stage('Clinic Saint', [on('enter', rescue('adjacentAllies'))]),
  },
  // The pride's matriarch: her arrival sends the whole crew hunting.
  chimera: {
    levelOneText: 'The spliced matriarch every escapee answers to.',
    2: stage('Splice Matron', [on('enter', grant('prowl', 'adjacentAllies'))]),
    3: stage('The Pride Hunts', [on('enter', power(2, 'otherAllies'))]),
  },
  // A patent-stealing claw smith whose last invention outlives her.
  shredders: {
    levelOneText: 'A claw smith who files patents on her own talons.',
    2: stage('Patent Pending', [on('death', sharpen(2, 'adjacentAllies'))]),
    3: stage('Open-Source Claws', [on('death', sharpen(2, 'allies'))]),
  },
  // A belled stray selling nine-life collars: her downline keeps coming back.
  ninthlife: {
    levelOneText:
      'A collar rep on her ninth life, selling spares to the block.',
    2: stage('Lucky Bell', [on('death', draw(1))]),
    3: stage('Ninth Life', [on('death', revive(2, 3))]),
  },
  // ---------------------------------------------------------- bloodfairies
  // The opening act: earns the crowd, then the whole pit dances.
  sprite: {
    levelOneText: 'A pint-sized opening act who drags dancers onstage.',
    2: stage('Opening Act', [on('kill', draw(1))]),
    3: stage('Headline Swarm', [on('enter', sharpen(1, 'adjacentAllies'))]),
  },
  // A pogo-ing brat who bounces into the next fight, then dives the pit.
  pogo: {
    levelOneText: 'A pogo-ing brat who hits twice as hard in a crowd.',
    2: stage('Pit Bounce', [on('kill', shift('self', 'engage'))]),
    3: stage('Stage Dive', [on('enter', damage(2, 'laneFoes'))]),
  },
  // The razor-winged backup singer whose encore steals a fan.
  razor: {
    levelOneText: 'A razor-winged backup singer who drinks the encore.',
    2: stage('Backing Vocals', [on('boss', mend(1))]),
    3: stage('Encore Bloodwing', [on('enter', charm('weakestFoe', 4))]),
  },
  // The band's queen: pins her neighbors, then crowns the whole crew.
  queen: {
    levelOneText: 'The band queen, pinned together and crowned in safety pins.',
    2: stage('Safety Pin Sermon', [
      on('enter', grant('swarm', 'adjacentAllies')),
    ]),
    3: stage('Coronation Riot', [on('enter', grant('leech', 'allies'))]),
  },
  // Titania Razorspur, fairy queen of the pit: sharp, then alluring.
  spurs: {
    levelOneText: 'The fairy queen of the pit, all thorns and glamour.',
    2: stage('Crowd Kick', [on('death', draw(1))]),
    3: stage('Mosh Pit Crush', [on('enter', charm('weakestFoe', 3))]),
  },
  // Vesper Choke, hype screamer: her scream freezes whoever she hits, then
  // the whole front row.
  choker: {
    levelOneText:
      'The hype screamer: whoever she hits is too stunned to swing.',
    2: stage('Car Alarm Voice', [on('death', draw(1))]),
    3: stage('Front Row Freeze', [on('enter', stun('laneFoes'))]),
  },
  // Safety-Pin Sniper (Silas, 2026-12-01 PT: "Instead of attacking, it can
  // do 1 2 or 4 damage to any target"). Never strikes; the tap is the shot.
  pinprick: {
    levelOneText: 'A roadie up on the lighting rig with a pocket full of pins.',
    1: stage(
      'Pin Flick',
      [
        on(
          'tap',
          when('foesPresent', damage(1, 'weakestFoe')),
          when('noFoes', boss(1)),
        ),
      ],
      { pacifist: true },
    ),
    2: stage(
      'Cue Light Sniper',
      [
        on(
          'tap',
          when('foesPresent', damage(2, 'weakestFoe')),
          when('noFoes', boss(2)),
        ),
      ],
      { pacifist: true },
    ),
    3: stage(
      'Follow-Spot Assassin',
      [
        on(
          'tap',
          when('foesPresent', damage(4, 'weakestFoe')),
          when('noFoes', boss(4)),
        ),
      ],
      { pacifist: true },
    ),
  },
  // ---------------------------------------------------------- ironjaw
  // A chrome-scaled scrapper who plates the line, then the whole crew.
  scrapper: {
    levelOneText: 'A chrome-scaled lizard who bolts plates onto friends.',
    2: stage('Scrap Plating', [on('death', armor(1, 'adjacentAllies'))]),
    3: stage('Chrome Bastion', [on('enter', armor(1, 'allies'))]),
  },
  // The lab welder: seals a wound, then forges a field hospital.
  welder: {
    levelOneText: 'The lab welder who seals wounds with a hot seam.',
    2: stage('Hot Seam', [on('enter', armor(1, 'woundedAlly'))]),
    3: stage('Arc Forge', [
      on('enter', heal(3, 'woundedAllies'), armor(1, 'adjacentAllies')),
    ]),
  },
  // A bulldozer lizard who rams the gate, then pierces whatever stands.
  bulldozer: {
    levelOneText: 'A bulldozer lizard who rams the gate and keeps going.',
    2: stage('Scrap Ram', [on('kill', boss(1))]),
    3: stage('Demolition Run', [on('enter', damage(3, 'across', true))]),
  },
  // The cold war machine: it wakes, then its arrival hits the whole row.
  juggernaut: {
    levelOneText: 'A cold war machine, slow to wake and slower to stop.',
    2: stage('Maw Awakening', [on('enter', guard(2, 'adjacentAllies'))]),
    3: stage('Maw Unleashed', [on('enter', damage(3, 'laneFoes'))]),
  },
  // ---------------------------------------------------------- anarkiss
  // A glitter rat who lights the troupe's fuses, then goes out big.
  rat: {
    levelOneText: 'A glitter rat whose every fallen sibling feeds the show.',
    2: stage('Glitter Fuse', [
      on('enter', grant('volatile', 'adjacentAllies')),
    ]),
    3: stage('Glitter Bomb Ballet', [on('death', boss(2))]),
  },
  // A torch singer: a hot opening number, then a burning finale.
  firebrand: {
    levelOneText: 'A torch singer who either misses or brings the house down.',
    2: stage('Torch Song', [on('enter', damage(1, 'weakestFoe'))]),
    3: stage('Firebrand Finale', [on('death', damage(2, 'laneFoes'))]),
  },
  // The jackhammer percussionist: his overture cracks the front row.
  // Silas, 2026-12-01 PT: keep the Volatile feed at every level, drop the
  // knockout, and make level three "more explosive. Five to all enemies."
  kaboom: {
    levelOneText: 'The jackhammer percussionist of the midnight troupe.',
    2: stage('Jackhammer Solo', []),
    3: stage('Kaboom Finale', [on('enter', damage(5, 'allFoes'))]),
  },
  // The big top's detonator: a countdown the troupe can trigger early.
  bomber: {
    levelOneText: 'The big top detonator, counting down to the finale.',
    2: stage('Countdown Clown', [
      on('tap', damage(1, 'laneFoes'), damage(1, 'self')),
    ]),
    3: stage('Big Top Finale', [
      on('tap', damage(2, 'laneFoes'), damage(2, 'self')),
    ]),
  },
  // ---------------------------------------------------------- undertow
  // The sewer watcher: drains the rival archive, then starves their hand.
  watcher: {
    levelOneText: 'A sewer watcher who drains whatever drifts past.',
    2: stage('Drain Eyes', [on('tap', trash(2, 'rival'))]),
    3: stage('Sewer Panopticon', [on('enter', trash(3, 'rival'), draw(2))]),
  },
  // A frog commando: dug in, then the whole front line is netted.
  frogtrooper: {
    levelOneText: 'A frog commando who nets anyone it hits.',
    2: stage('Bog Patrol', [on('enter', guard(1, 'self'))]),
    3: stage('Swamp Commando', [on('enter', stun('adjacentFoes'))]),
  },
  // An eel courier who shocks a straggler and slips away with the mail.
  eel: {
    levelOneText: 'An eel courier who shocks stragglers on the route.',
    // Review note (Silas, 2026-12-01 PT): "Higher level 2 and 3 stats."
    stats: { 2: { attack: 1, hp: 1 }, 3: { attack: 1, hp: 2 } },
    2: stage('Undercurrent', [on('tap', damage(2, 'weakestFoe'))]),
    3: stage('Riptide Courier', [on('tap', damage(3, 'weakestFoe'), draw(1))]),
  },
  // The drowned oracle reads the tide, then drowns the rival archive.
  oracle: {
    levelOneText: 'A drowned oracle who reads the tide and shields the deep.',
    2: stage('Tide Reading', [on('enter', draw(1))]),
    3: stage('Drowned Prophecy', [on('enter', handSize(-1, 'rival'))]),
  },
  // ---------------------------------------------------------- exchange
  // An ossuary goblin who tithes knockouts, then eats a rival's years.
  repo: {
    levelOneText: 'An ossuary goblin who grows fat on every tithe.',
    2: stage('Bone Tithe', [on('kill', mend(1))]),
    3: stage('Ossuary Feast', [on('enter', devolve('across'), mend(2))]),
  },
  // The tithe-bell ringer: counts the dead, then rings a rival backward.
  collector: {
    levelOneText: 'The tithe-bell ringer, counting each rival soul.',
    2: stage('Tithe Count', [on('kill', mend(1))]),
    3: stage('Last Rites Bell', [on('tap', devolve('across'), mend(1))]),
  },
  // The butcher-priest: a blood contract, then he unmakes the biggest rival.
  broker: {
    levelOneText: 'A butcher-priest who blesses the cut and takes the rest.',
    2: stage('Blood Contract', [on('enter', mend(2))]),
    3: stage('High Priest of the Block', [
      on('enter', devolve('strongestFoe')),
    ]),
  },
  // The meat mogul: makes a market, then trades in futures.
  mogul: {
    levelOneText: 'The meat mogul, who owns the market and the butchers.',
    2: stage('Market Maker', [on('enter', grant('collect', 'adjacentAllies'))]),
    3: stage('Meat Futures', [on('enter', handSize(1, 'own'))]),
  },
  // ---------------------------------------------------------- mercenaries
  'merc-bus-driver': {
    levelOneText: 'The night bus driver who moves the crew between alleys.',
    2: stage('Night Route', [on('enter', guard(1, 'adjacentAllies'))]),
    3: stage('Last Bus Home', [on('enter', revive(2, 3))]),
  },
  'merc-bribe-rat': {
    levelOneText: 'A rat who takes bribes from both sides of every fight.',
    2: stage('Greased Palm', [on('kill', draw(1))]),
    3: stage('Paid in Full', [on('enter', stun('strongestFoe'))]),
  },
  'merc-roof-dentist': {
    levelOneText: 'A rooftop dentist who mends more than teeth.',
    2: stage('House Call', [on('enter', cleanse('allies'))]),
    3: stage('Gold Fillings', [
      on('enter', armor(1, 'adjacentAllies'), heal(2, 'woundedAllies')),
    ]),
  },
  'merc-debt-slug': {
    levelOneText: 'A slug that eats debt, and anything that falls.',
    2: stage('Interest Accrues', [on('kill', mend(1))]),
    3: stage('Debt Spiral', [
      on('death', summon('nearest', 3, 3, ['collect'])),
    ]),
  },
  'merc-clock-grandma': {
    levelOneText: 'A clockwork grandmother who winds back fatal blows.',
    2: stage('Tick Tock', [on('enter', draw(1))]),
    3: stage('Grandfather Clock', [on('tap', heal(3, 'woundedAllies'))]),
  },
  'merc-smog-moth': {
    levelOneText: 'A smog moth courier trailing a cloud of helpers.',
    2: stage('Courier Swarm', [on('death', draw(1))]),
    3: stage('Smog Bloom', [on('enter', damage(1, 'allFoes'))]),
  },
  'merc-grease-oracle': {
    levelOneText: 'A grease oracle whose slick visions sharpen allies.',
    // A two-slot body needs a first-play reason (see the dead two-slot
    // guard in verifySlimeCityClashConstructed).
    1: stage('Grease Oracle', [on('enter', draw(1))]),
    2: stage('Slick Prophecy', [on('enter', draw(2))]),
    3: stage('Oil Slick Vision', [on('tap', stun('laneFoes'))]),
  },
  'merc-fungal-bouncer': {
    levelOneText: 'A fungal bouncer who shields whoever stands nearby.',
    2: stage('Spore Door', [on('enter', armor(1, 'self'))]),
    3: stage('Mycelium Wall', [on('death', summon('neighbors', 1, 3))]),
  },
  'merc-discount-angel': {
    levelOneText: 'A discount archangel who rescues the fallen, cheaply.',
    2: stage('Clearance Halo', [on('enter', heal(2, 'woundedAllies'))]),
    3: stage('Everything Must Go', [on('death', revive(4, 5))]),
  },
  'merc-union-owl': {
    levelOneText: 'The union owl, who calls the whole crew to strike.',
    2: stage('Shop Steward', [on('enter', grant('pierce', 'adjacentAllies'))]),
    3: stage('General Strike', [on('tap', power(2, 'otherAllies'))]),
  },
}
