// GENE RIOT CATGIRLS: evolution pilot (CLASH-EVOLUTION-PLAN.md, approved by
// Silas 2026-11-08 PT). Cards designed one at a time, story first:
// each entry carries its three-beat arc, its trajectory, and level stages
// that change what the card DOES, not just how big it is. Approved rules:
// weaker level threes are rare; situational payoffs are welcome; an earned
// level three appears only as an occasional one-shot gimmick.
import {
  armor,
  boss,
  cleanse,
  damage,
  draw,
  duel,
  grant,
  guard,
  heal,
  lay,
  life,
  mend,
  on,
  power,
  refit,
  rescue,
  splice,
  restore,
  revive,
  sharpen,
  shift,
  stage,
  stun,
  summon,
  when,
  type CardEvolution,
} from './dsl'

export const CATGIRL_EVOLUTIONS: Record<string, CardEvolution> = {
  // Arc: a rooftop courier smuggling bandages -> the crew's contraband
  // dealer -> the Midnight Ambulance that goes back for the fallen.
  // Trajectory: ROLE SHIFT. Brawler, then supplier, then a non-fighting
  // rescuer. Counterplay: the ambulance never strikes and its echo is
  // fragile; with no fallen ally its arrival brings no one back.
  'splice-runner': {
    levelOneText: 'A rooftop courier who can carry the injured out.',
    // Review note (Silas, 2026-12-01 PT): "Second level should be beefier. 5/8."
    stats: { 2: { attack: 1, hp: 2 }, 3: { hp: 4 } },
    2: stage('Contraband Courier', [
      on('enter', heal(2, 'woundedAlly'), cleanse('woundedAlly')),
    ]),
    3: stage('Midnight Ambulance', [on('enter', revive(2, 3))], {
      pacifist: true,
    }),
    // Choose one: or stay the dealer and run the black market for cards.
    // The CPU drives the ambulance only when someone has fallen.
    choice: {
      stage: stage('Black Market Run', [on('enter', draw(2))]),
      cpu: 'allyFell',
    },
  },
  // Arc: a phantom on the lab roofs -> leaps chimney to chimney -> a
  // skyline specter that escapes a crowded street for an open rooftop.
  // Trajectory: LATE BLOOMER (position). At L3 the rooftop scout keeps
  // her L2 open-lane boss pressure while moving to a vacant safe alley.
  // Counterplay: block her original lane to stop the boss shot, and
  // fill neighboring alleys or root her to deny the escape.
  's1-roof-phantom': {
    levelOneText: 'A light rooftop scout: open lanes are her route.',
    // Review note (Silas, 2026-12-01 PT): "Remove the 'no foe across'
    // limitation."
    2: stage('Chimney Leap', [on('tap', boss(2))]),
    3: stage('Skyline Specter', [on('tap', boss(2), shift('self', 'free'))]),
  },
  // Arc: a back-alley vet who stitched her own tail -> night shifts for
  // strays -> the saint who passes her needle on.
  // Trajectory: SITUATIONAL (pays off on a hurt crew). Counterplay: kill
  // the hurt allies first; regen is slow against focused damage.
  's1-alley-vet': {
    levelOneText: 'Street triage costs the vet her own attack.',
    1: stage('Street Triage', [on('tap', heal(1, 'woundedAlly'))]),
    2: stage('Stray Stitches', [
      on('tap', heal(2, 'woundedAlly'), cleanse('woundedAlly')),
    ]),
    3: stage('Passes the Needle', [
      on('tap', heal(2, 'woundedAllies')),
      on('enter', grant('regen', 'woundedAllies')),
      on('death', heal(3, 'adjacentAllies')),
    ]),
  },
  // Arc: the parapet's cutest nightmare -> holds still as a gargoyle ->
  // a nightmare that freezes the whole alley, but is only a kitten.
  // Trajectory: EARLY BLOOMER, the pilot's one weaker level three: a much
  // smaller body for a big arrival. Counterplay: the stun lasts one strike
  // and the kitten dies to almost anything.
  's2-catgirls-parapet-ghost-kitten': {
    levelOneText: 'A tiny rooftop terror; every wound makes it angrier.',
    // "Should have higher toughness" (Silas, card review #1418). Wound-fed
    // power (#1418, slime-city/t-092) costs three base attack (four at L3):
    // at full attack its 13-19 life made it the field's best heavy.
    stats: {
      1: { attack: -3, hp: 2 },
      2: { attack: -3, hp: 2 },
      3: { attack: -4, hp: -9 },
    },
    1: stage('Parapet Prowler', [], { wrath: true }),
    2: stage(
      'Gargoyle Stillness',
      [on('turnStart', guard(2, 'self')), on('death', stun('across'))],
      { wrath: true },
    ),
    3: stage('Nightmare of the Parapets', [on('enter', stun('laneFoes'))], {
      wrath: true,
    }),
  },
  // Arc: an expensive lab tiger escapes -> loose in the lab, bolder with
  // every kill -> the apex predator that hunts the biggest threat.
  // Trajectory: LATE BLOOMER: a plain heavy until L3 makes it a hunter (a
  // weaker L1 cost Catgirls ~6 points in CPU sweeps, so it was cut). Counterplay:
  // a stronger foe wins the hunt; stun its prey to make the duel free, or
  // leave nothing big on the board.
  's3-catgirls-escaped-tiger': {
    levelOneText: 'A costly lab predator that demands a real target.',
    stats: { 3: { hp: 3 } },
    2: stage('Loose in the Lab', [
      on('kill', sharpen(1, 'self'), heal(1, 'self')),
    ]),
    3: stage('Apex Escapee', [on('enter', duel('strongestFoe'))]),
    // Choose one: or it slips the city entirely and grows fierce alone.
    // The CPU hunts while there is prey on the field.
    choice: {
      stage: stage('Back to the Wild', [on('enter', life(3, 'self'))], {
        lone: 2,
      }),
      cpu: 'foesPresent',
    },
  },
  // Arc: three points of treatment, no invoice -> free clinic night ->
  // the People's Pharmacy, where the healthy get stronger.
  // Trajectory: SITUATIONAL. Counterplay: keep the crew hurt; chip damage
  // turns the pharmacy back into a plain heal.
  'mutual-aid': {
    levelOneText: 'Emergency aid now, community medicine later.',
    2: stage('Free Clinic Night', [
      on('enter', cleanse('target'), guard(1, 'target')),
    ]),
    3: stage("People's Pharmacy", [
      on('enter', sharpen(1, 'healthyAllies'), when('crewWhole', draw(1))),
    ]),
    // Choose one: or open the Emergency Ward and patch up the whole crew.
    // The CPU opens the ward once two or more allies are hurt.
    choice: {
      // Silas, #1379: "The level choices aren't fair. Second choice should
      // include draw 2."
      stage: stage('Emergency Ward', [on('enter', heal(2, 'allies'), draw(2))]),
      cpu: 'crewWhole',
    },
  },
  // Arc: nine lives, no refunds -> the eighth life gets spent -> the whole
  // crew borrows against the last one.
  // Trajectory: EARNED ONE-SHOT. A spare life only matters if the rival
  // commits a lethal hit; L3 lends one to the whole crew. Counterplay: chip
  // twice instead of one big hit, or stun and wait.
  's1-nine-lives': {
    levelOneText: 'Spend a burst of strength, not another life.',
    2: stage('Eighth Life', [
      on('enter', rescue('target'), heal(1, 'woundedAlly')),
    ]),
    3: stage('No Refunds', [on('enter', rescue('allies'))]),
  },
  // Arc: a medic whose donor list has one name (her own) -> every hit she
  // lands buys a stitch for someone else -> the last donation: when she
  // falls, the most hurt ally walks away with her strength.
  // Trajectory: PRICE (her payoff needs her to fall). Counterplay: stun her
  // instead of killing her, or finish the hurt ally first.
  's2-catgirls-backstreet-organ-donor': {
    levelOneText: 'A front-line medic who pays in her own blood.',
    // "Regen increases each level; last breath full heal and +2 power"
    // (Silas, card review #1417): REGEN 1/2/3 (REGEN_BY_LEVEL).
    2: stage('Blood Drive', [on('hit', heal(1, 'woundedAlly'))]),
    3: stage('Last Donation', [
      // Power first: once healed, the ally is no longer the most hurt.
      on('death', sharpen(2, 'woundedAlly'), restore('woundedAlly')),
    ]),
  },
  // Arc: a miracle in the medical dumpster -> a bin of spare parts -> the
  // clone vat that rebuilds a real fallen comrade from what was thrown away.
  // Trajectory: SITUATIONAL (the clone needs a fallen ally). Counterplay:
  // without a fallen ally the vat stays empty; a rival can also fill its lanes.
  's1-clone-salvage': {
    levelOneText: 'Heal the living now; save the dead for later.',
    2: stage('Spare Parts Bin', [on('enter', when('allyFell', revive(1, 2)))]),
    3: stage('Clone Vat', [
      on('enter', when('allyFell', revive(2, 3), draw(1))),
    ]),
  },
  // Tess Tanglewhisker (was Catnip Tripwire). Silas, card review #1389:
  // "instead of attacking or summoning echoes it sets a 2/4/6 damage trap
  // each round in a chosen lane."
  // Arc: one catnip line -> a double-knotted snare -> the whole block strung.
  // Counterplay: scan the lines, or land where she has not strung one yet.
  's1-catnip-tripwire': {
    levelOneText: 'A catnip snarer who strings a tripwire instead of fighting.',
    base: 'Tess Tanglewhisker',
    1: stage('Catnip Line', [on('tap', lay(2))]),
    2: stage('Double-Knotted', [on('tap', lay(4))]),
    3: stage('The Whole Block Is Strung', [on('tap', lay(6))]),
  },
  // Arc: piercing tools stolen from the lab -> clean incisions through any
  // plating -> the open-heart theft that feeds the wearer.
  // Trajectory: STEADY into SNOWBALL. Counterplay: unarmored blockers make
  // the incision moot; deny the knockout and the heart stays put.
  // Vexa Gauge (was Surgical Piercers). Silas, card review #1390: "rename
  // and stat boost (Bulldoze); gains attack equal to damage taken, all
  // levels." Stats in clashCardNotes.ts.
  's1-surgical-piercers': {
    levelOneText: 'A needle artist who hits harder the more she bleeds.',
    base: 'Vexa Gauge',
    1: stage('Fresh Gauge', [], { wrath: true }),
    2: stage('Clean Incision', [on('hit', armor(-1, 'target'))], {
      wrath: true,
    }),
    3: stage(
      'Open-Heart Theft',
      [on('hit', armor(-1, 'target')), on('kill', life(3, 'self'))],
      { wrath: true },
    ),
  },
  // Arc: stolen skin heals -> a tougher hide grows back -> the shed husk
  // bursts onto whoever did the damage.
  // Trajectory: ROLE SHIFT (a heal that becomes a strike). Counterplay:
  // leave the alley across empty and the husk hits nothing.
  's2-catgirls-emergency-molt': {
    levelOneText:
      'One large heal and a fresh card; later the skin fights back.',
    // "Add a draw + 1 effect" (Silas, card review #1419).
    1: stage('Fresh Skin', [on('enter', draw(1))]),
    2: stage('Tougher Hide', [
      on('enter', armor(1, 'target'), cleanse('target'), draw(1)),
    ]),
    3: stage('Husk Burst', [
      on('enter', armor(1, 'target'), damage(3, 'across'), draw(1)),
    ]),
  },
  // Arc: one stolen stealth trick -> the trick spreads down the line -> the
  // whole strike team gains Ambush and a temporary surge.
  // Trajectory: LATE BLOOMER (a team play). Counterplay: a lone fighter
  // gets little from it; stun the crew before the strike phase.
  's2-catgirls-needle-thread-ambush': {
    levelOneText: 'Give one fighter an early, stolen opening.',
    2: stage('Threaded Team', [on('enter', grant('ambush', 'adjacentAllies'))]),
    3: stage('Needle Strike Team', [
      on('enter', grant('ambush', 'allies'), power(1, 'allies')),
    ]),
  },
  // Arc: one hospital suture across the alley -> a sterile field that
  // dresses our wounds -> the quarantine line that freezes the block.
  // Trajectory: STEADY. Counterplay: scan it; spread out so the quarantine
  // catches only one fighter.
  // Matron Gauze (was Sterile Alley Wire). Silas, card review #1420: "just
  // gear with a gun ... needs a character, a rename and better stats; maybe
  // upgrades cards in the discard pile when played." Stats in
  // clashCardNotes.ts.
  's2-catgirls-sterile-alley-wire': {
    levelOneText: 'A night-shift matron who patches up the discard pile.',
    base: 'Matron Gauze',
    1: stage('Rounds of the Discards', [on('enter', refit(1))]),
    2: stage('Sterile Field', [on('enter', refit(2))]),
    3: stage('Whole Ward Discharged', [on('enter', refit(3))]),
  },
  // Arc: an atlas with every weakness in red -> the wearer exploits each one
  // -> when the runner falls, the atlas passes to the next.
  // Trajectory: SITUATIONAL (stunned prey), then a parting gift.
  // Counterplay: no stuns, no bonus; kill the wearer last.
  // Silas, card review #1421: "too conditional; +1 card, upgrade and
  // discard a card, L3 draw 2 discard 1."
  's2-catgirls-lab-escape-atlas': {
    levelOneText: 'A stolen map: a fresh route, a better plan, one dead end.',
    1: stage('Fresh Route', [on('enter', draw(1), splice())]),
    2: stage('Red Ink', [on('enter', draw(1), splice())]),
    3: stage('Every Exit Marked', [on('enter', draw(2), splice())]),
  },
  // Arc: a corporate saboteur -> a wrench in the rival's works -> the night
  // the patent office burns.
  // Trajectory: LATE BLOOMER (a 2-play finisher). Counterplay: spread thin
  // fighters can survive the fire; armor still blunts the arrival.
  's3-catgirls-patent-saboteur': {
    levelOneText: 'A field agent laying groundwork for a coup.',
    2: stage('Wrench in the Works', [on('enter', grant('snare', 'self'))]),
    3: stage('Burn the Patent Office', [
      on('enter', damage(1, 'allFoes'), boss(2)),
    ]),
  },
  // Arc: a vet who runs a noodle cart -> bone broth for the wounded -> the
  // midnight kitchen that feeds the whole crew, boss included.
  // Trajectory: STEADY SUPPORT. Counterplay: burst the hurt fighter before
  // the broth arrives; the kitchen cannot save the cart itself.
  's3-catgirls-alley-vet': {
    levelOneText: 'The noodle cart is a clinic with wheels.',
    2: stage('Bone Broth', [on('turnStart', heal(2, 'woundedAlly'))]),
    3: stage('Midnight Noodle Kitchen', [
      on('enter', mend(4)),
      on('turnStart', heal(2, 'woundedAlly')),
    ]),
  },
  // Arc: a captain's brutal first cut -> hit and fade into the dark -> the
  // velvet coup that picks off the weakest guard first.
  // Trajectory: ROLE SHIFT (bruiser to assassin). Counterplay: keep no
  // weak fighter on the board; she has no armor once the shadows lift.
  's3-catgirls-scalpel-captain': {
    levelOneText: 'Fast steel, fragile escape routes.',
    2: stage('Hit and Fade', [
      on('strike', guard(2, 'self'), shift('self', 'safe')),
    ]),
    3: stage('Velvet Coup', [
      on('enter', duel('weakestFoe')),
      on('kill', guard(2, 'self')),
    ]),
  },
  // Arc: a bicycle ambulance with stolen blood bags -> house calls between
  // fights -> a whole convoy of medic bikes.
  // Trajectory: LATE BLOOMER (wide). Counterplay: fill its neighboring
  // alleys first and the convoy has nowhere to park.
  's3-catgirls-bicycle-clinic': {
    levelOneText: 'A mobile medic; protect the bicycle lane.',
    2: stage('House Calls', [on('tap', heal(2, 'woundedAlly'))]),
    3: stage('Convoy', [
      on('enter', summon('neighbors', 1, 3, ['regen'])),
      on('tap', heal(3, 'woundedAlly')),
    ]),
  },
  // Arc: a street surgeon's two stitches -> a running stitch down the line
  // -> the field hospital that shields everyone she touched.
  // Trajectory: STEADY. Counterplay: the shield ends on her next turn; wait
  // it out and strike then.
  's3-catgirls-sidewalk-stitches': {
    levelOneText: 'A fast stitch for a fighter still standing.',
    1: stage('Quick Stitch', [on('enter', heal(2, 'adjacentAllies'))]),
    2: stage('Running Stitch', [
      on('enter', heal(1, 'adjacentAllies'), cleanse('adjacentAllies')),
    ]),
    3: stage('Field Hospital', [
      on('enter', guard(2, 'allies'), heal(1, 'adjacentAllies')),
    ]),
  },
  // Arc: a black-market saw -> it cuts through the cage bars -> the hand
  // that strips a corporate guard of all its plating.
  // Trajectory: LATE BLOOMER (a weak 2-play that becomes a removal tool).
  // Counterplay: leave the alley across empty; armor only matters if worn.
  's3-catgirls-stolen-saw': {
    levelOneText: 'Give a fighter the tools to pierce plating.',
    // Level 1 (t-041 dead-card pass): the first cut lands at once on the
    // fighter across, not only on some future armored foe.
    1: stage('First Cut', [
      on('enter', damage(1, 'across'), sharpen(1, 'target')),
    ]),
    2: stage('Cut the Bars', [
      on('enter', damage(2, 'across'), sharpen(1, 'target')),
    ]),
    3: stage('Strip the Plating', [
      on(
        'enter',
        armor(-3, 'across'),
        damage(3, 'across'),
        sharpen(1, 'target'),
      ),
    ]),
  },
  // Arc: a climb up the fire escape -> a drop onto the foe below -> the
  // high ground: an open alley makes a sniper, a filled one a crash landing.
  // Trajectory: SITUATIONAL (rewards either board). Counterplay: the drop is
  // small; deny the open alley to deny the lasting power.
  's3-catgirls-fire-escape': {
    levelOneText: 'Take a temporary surge up the fire escape.',
    2: stage('Drop From Above', [
      on(
        'enter',
        damage(1, 'across'),
        when('acrossEmpty', grant('ambush', 'target')),
      ),
    ]),
    3: stage('King of the Fire Escape', [
      on(
        'enter',
        when('acrossEmpty', sharpen(2, 'target')),
        damage(2, 'across'),
      ),
    ]),
  },
  // Arc: an illegal transplant -> a black-market pump that beats harder ->
  // a counterfeit heart that refuses to stop.
  // Trajectory: EARNED ONE-SHOT at L3 (the rescue only matters if the rival
  // commits a lethal hit). Counterplay: chip it twice instead.
  's3-catgirls-counterfeit-heart': {
    levelOneText: 'An illegal transplant buys time, not immortality.',
    2: stage('Black-Market Pump', [
      on('enter', sharpen(1, 'target'), heal(1, 'target')),
    ]),
    3: stage('Beats On', [on('enter', life(3, 'target'), rescue('target'))]),
  },
  // Arc: a spare-life graft -> the graft is shared down the line -> spare
  // lives for the whole crew.
  // Trajectory: LOCAL DEFENSE into TEAM TRIAGE. Counterplay: the
  // outer lanes remain unprotected; rescue leaves a fighter at 1 life.
  's3-catgirls-spare-lives': {
    levelOneText: 'Regeneration is slow: choose the patient.',
    2: stage('Shared Graft', [
      on('enter', grant('regen', 'adjacentAllies'), heal(1, 'woundedAlly')),
    ]),
    3: stage('Lives for Everyone', [
      on('enter', rescue('adjacentAllies'), heal(2, 'woundedAllies')),
    ]),
  },
  // Arc: a hollow blade -> a serum reservoir that feeds the wielder -> the
  // blade that mends the whole crew with every knockout.
  // Trajectory: STEADY into SNOWBALL. Counterplay: deny knockouts with
  // armored, high-life blockers.
  's3-catgirls-hollow-scalpel': {
    levelOneText: 'Fit piercing steel to a fighter who can finish.',
    2: stage('Serum Reservoir', [on('enter', grant('leech', 'self'))]),
    3: stage('Blade That Mends', [on('kill', heal(2, 'allies'))]),
  },
}
