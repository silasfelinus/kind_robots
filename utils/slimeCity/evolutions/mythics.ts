// Crafted evolutions: the mythic wave (Conductor slime-city/t-080). Silas,
// 2026-12-01 PT: "Mythics should really feel like mythics." Every mythic
// level three changes the board, and every crew holds a rare answer
// (banish, devolve, charm or knockout) that can take one apart.
// Counterplay is noted per card, as in the other evolution files.
import {
  armor,
  banish,
  boss,
  charm,
  damage,
  devolve,
  draw,
  duel,
  execute,
  grant,
  handSize,
  heal,
  life,
  mend,
  on,
  pounce,
  promote,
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

export const MYTHIC_EVOLUTIONS: Record<string, CardEvolution> = {
  // Arc: a rumor in the rafters -> a ghost who punishes the open lane ->
  // she owns every alley and the whole litter learns to prowl.
  // Counterplay: crowd her lanes so PROWL has nowhere to go; any banish,
  // devolve or charm ends the turn-start pounce.
  'm1-catgirls-nine-alley-phantom': {
    levelOneText: 'A PROWL stalker who hunts whichever alley is open.',
    2: stage('Rooftop Ghost', [on('boss', damage(2, 'weakestFoe'))], {
      lone: 1,
    }),
    3: stage('Every Alley Is Mine', [
      on('enter', grant('prowl', 'allies')),
      on('turnStart', pounce()),
    ]),
  },
  // Arc: she survives -> the litter survives with her -> the ninth life:
  // the whole crew shrugs off one death and she brings one back as she goes.
  // Counterplay: banish skips every spare life; strike her last.
  'm1-catgirls-mother-of-nine': {
    levelOneText: 'A matriarch who keeps one spare life for herself.',
    1: stage('Specimen Zero', [on('enter', rescue('self'))]),
    2: stage('Litter Keeper', [
      on('enter', rescue('self'), rescue('adjacentAllies')),
    ]),
    3: stage('The Ninth Life', [
      on('enter', rescue('allies')),
      on('death', revive(4, 5)),
    ]),
  },
  // Answer: devolve any fighter; at level three a 2-play fighter is gone.
  'm1-catgirls-memory-wipe': {
    levelOneText: 'Reset a grown rival back one level.',
    1: stage('Reset Serum', [on('enter', devolve('target'))]),
    2: stage('Double Dose', [on('enter', devolve('target'), stun('target'))]),
    3: stage('Back to the Petri Dish', [
      on('enter', devolve('target'), when('targetHeavy', banish('target'))),
    ]),
  },
  // Arc: a fan crosses the barricade -> the pit sways -> the headliner
  // takes the strongest rival home. Counterplay: charm needs a free alley
  // on her side, so pin her lanes full; or kill her before the third play.
  'm1-bloodfairies-velvet-headliner': {
    levelOneText: 'A LEECH singer whose fans cross the barricade.',
    stats: { 1: { hp: -2 }, 2: { hp: -2 }, 3: { hp: -2 } },
    2: stage('Sold-Out Show', [on('enter', charm('weakestFoe', 3))], {
      aura: { n: 1, to: 'adjacentAllies' },
    }),
    3: stage('Stage Dive', [on('enter', charm('strongestFoe', 9))]),
  },
  // Arc: the band counts back in -> louder -> the encore never ends and
  // brings two backing ghosts. Counterplay: an empty discard pile gives her
  // nothing; trash and banish keep cards out of it.
  'm1-bloodfairies-encore-drummer': {
    levelOneText: 'A ghost drummer who counts a fallen card back in.',
    stats: { 1: { hp: -3 }, 2: { hp: -3 }, 3: { hp: -3 } },
    1: stage('Count-In', [on('enter', promote('discard'))]),
    2: stage('Second Encore', [
      on('enter', promote('discard'), sharpen(1, 'adjacentAllies')),
    ]),
    3: stage('The Encore Never Ends', [
      on('enter', promote('discard'), summon('nearest', 2, 3, ['leech'])),
    ]),
  },
  // Answer: charm a small rival, then a bigger one, then anything.
  'm1-bloodfairies-heartbreak-ballad': {
    levelOneText: 'A slow song that steals a small rival.',
    1: stage('Last Dance', [on('enter', charm('target', 3))]),
    2: stage('Power Ballad', [on('enter', charm('target', 5))]),
    3: stage('Everyone Cries', [on('enter', charm('target'))]),
  },
  // Arc (the Scorch egg): a 0-power egg with a thick shell -> a hatchling
  // that bites and heals -> the apex lizard, whose arrival hits every rival
  // and plates the crew. Counterplay: kill or devolve the hatchling before
  // its third play; spread thin so the arrival hits less.
  'm1-ironjaw-cold-clutch-egg': {
    levelOneText: 'A cold egg: no strike, all shell. Play it again.',
    stats: { 1: { attack: -9, hp: 3 }, 2: { attack: 1 }, 3: { attack: 2 } },
    1: stage('Cold Clutch Egg', [], { pacifist: true }),
    2: stage('Hatchling Tyrant', [on('hit', heal(2, 'self'))]),
    3: stage('Apex of the Bio-Lab', [
      on('enter', damage(3, 'allFoes'), armor(1, 'allies')),
    ]),
  },
  // Arc: a sewer lizard -> drags its kills down and heals -> swallows the
  // alley across whole. Counterplay: leave its lane empty or bait it with
  // a token; devolve it before the third play.
  'm1-ironjaw-sewer-leviathan': {
    levelOneText: 'A sewer-sized lizard whose overkill floods the boss.',
    2: stage('Drags the Line', [on('kill', armor(1, 'self'), heal(2, 'self'))]),
    3: stage('Swallows the Alley', [
      on('enter', banish('across')),
      on('kill', life(2, 'self')),
    ]),
  },
  // Answer: devolve the foe across, then the lane, then the whole street.
  'm1-ironjaw-containment-warden': {
    levelOneText: 'A warden who knocks the rival across down a level.',
    1: stage('Cattle Prod', [on('enter', devolve('across'))]),
    2: stage('Pen the Lane', [on('enter', devolve('laneFoes'))]),
    3: stage('Total Lockdown', [
      on('enter', devolve('allFoes'), stun('strongestFoe')),
    ]),
  },
  // Arc: one burst -> she lights her neighbors -> the whole troupe is a
  // fuse and, while she stands, every burst doubles. Counterplay: kill her first, and keep
  // big fighters out of the lanes beside her fuses.
  'm1-riot-ringmistress': {
    levelOneText: 'The ringmistress who lights every fuse in the tent.',
    stats: { 1: { hp: -2 }, 2: { hp: -3 }, 3: { hp: -4 } },
    2: stage('Three-Ring Fuse', [
      on('enter', grant('volatile', 'adjacentAllies')),
    ]),
    3: stage('The Big Top Burns', [on('enter', grant('volatile', 'allies'))], {
      doubleBurst: true,
    }),
  },
  // Arc: sparks -> a real finale -> the troupe becomes the fireworks.
  // Counterplay: spread fighters and keep life high; the burst lands on
  // whoever stands across from her fallen.
  'm1-riot-final-act': {
    levelOneText: 'A grand finale that sparks every rival.',
    1: stage('Opening Sparks', [on('enter', damage(1, 'allFoes'))]),
    2: stage('The Finale', [on('enter', damage(2, 'allFoes'))]),
    3: stage('Everyone Takes a Bow', [
      on('enter', grant('volatile', 'allies'), damage(3, 'allFoes')),
    ]),
  },
  // Answer: a 2-play fighter shrinks a level; at level three, anything in
  // the cabinet vanishes.
  'm1-riot-vanishing-cabinet': {
    levelOneText: 'A magic cabinet sized for a 2-play fighter.',
    1: stage('Step Inside', [
      on('enter', when('targetHeavy', devolve('target'))),
    ]),
    2: stage('Three Taps', [
      on('enter', when('targetHeavy', devolve('target')), draw(1)),
    ]),
    3: stage('Nobody Asks', [on('enter', banish('target'), draw(1))]),
  },
  // Arc: soaks the rival deck -> both decks, growing -> the tide comes in.
  // Counterplay: race it; its slow strike and turn-start growth need time.
  'm1-undertow-drowned-archive': {
    levelOneText: 'A walking vault that soaks the top of the rival deck.',
    1: stage('Water Damage', [on('turnStart', trash(1, 'rival'))]),
    2: stage('Waterlogged Stacks', [
      on('turnStart', trash(1, 'rival'), trash(1, 'own'), sharpen(1, 'self')),
    ]),
    3: stage('Library of the Deep', [
      on('enter', stun('allFoes')),
      on('turnStart', trash(2, 'rival'), sharpen(1, 'self')),
    ]),
  },
  // Arc: the rival hand shrinks -> you find your way through it -> blue
  // hour: every rival stands stunned while your hand grows. Counterplay: spend cards fast; the floor is a 3-card hand.
  'm1-undertow-blue-hour-fog': {
    levelOneText: 'A fog that stuns a rival and shrinks their hand.',
    1: stage('Canal Mist', [on('enter', handSize(-1, 'rival'))]),
    2: stage('Pea Soup', [on('enter', handSize(-1, 'rival'), draw(1))]),
    3: stage('Blue Hour', [
      on('enter', handSize(-1, 'rival'), handSize(1, 'own'), stun('allFoes')),
    ]),
  },
  // Answer: devolve, then trash, then the target goes under for good.
  'm1-undertow-riptide': {
    levelOneText: 'An undertow that drags a grown rival down a level.',
    1: stage('Undercurrent', [on('enter', devolve('target'))]),
    2: stage('Drag Line', [on('enter', devolve('target'), trash(1, 'rival'))]),
    3: stage('Drag Them Under', [on('enter', banish('target'))]),
  },
  // Arc: a tip -> a card and a bite of the rival every turn -> a takeover
  // that shrinks the rival hand and bleeds their boss each turn.
  // Counterplay: kill him before the third play; he is a soft 2-play body.
  'm1-exchange-futures-broker': {
    levelOneText: 'A broker who sells you a card on arrival.',
    1: stage('Insider Tip', [on('enter', draw(1), damage(2, 'strongestFoe'))]),
    2: stage('Long Position', [on('turnStart', draw(1), boss(2))]),
    3: stage('Hostile Takeover', [
      on('enter', handSize(-1, 'rival')),
      on('turnStart', draw(1), boss(2)),
    ]),
  },
  // Arc: steal a level -> steal two -> the eternal clause takes a level
  // from every rival. Counterplay: keep low-level fighters on the board.
  'm1-exchange-level-contract': {
    levelOneText: 'Take a level from a rival and give it to your hand.',
    1: stage('Fine Print', [
      on('enter', devolve('target'), promote('hand'), heal(3, 'woundedAlly')),
    ]),
    2: stage('Penalty Clause', [
      on('enter', devolve('target'), promote('hand'), mend(2)),
    ]),
    3: stage('Eternal Clause', [
      on('enter', devolve('allFoes'), promote('hand'), mend(3)),
    ]),
  },
  // Answer: knock out a wounded rival and feed your own; at level three,
  // banish one.
  'm1-exchange-foreclosure': {
    levelOneText: 'Repossess a badly wounded rival.',
    1: stage('Late Notice', [on('enter', execute(6), heal(3, 'woundedAlly'))]),
    2: stage('Final Notice', [on('enter', execute(7), heal(4, 'woundedAlly'))]),
    3: stage('Repossessed', [
      on('enter', banish('target'), heal(4, 'woundedAlly')),
    ]),
  },
  // Arc: a fallen card climbs out -> a comeback act -> a two-act tour.
  // Counterplay: banish and trash keep the graveyard empty.
  'm1-merc-graveyard-promoter': {
    levelOneText: 'A promoter who books a comeback when he falls.',
    1: stage('Comeback Clause', [on('death', promote('discard'))]),
    2: stage('Reunion Show', [on('enter', revive(2, 3))]),
    3: stage('Resurrection Tour', [on('enter', revive(3, 4), revive(3, 4))]),
  },
  // Arc: the strongest rival freezes -> shrinks -> and is simply gone.
  // Counterplay: spread value so "strongest" is not your best card.
  'm1-merc-neutral-exorcist': {
    levelOneText: 'An exorcist whose bell silences the strongest rival.',
    stats: { 1: { hp: -2 }, 2: { hp: -2 }, 3: { hp: -2 } },
    1: stage('First Bell', [on('enter', stun('strongestFoe'))]),
    2: stage('Second Bell', [on('enter', devolve('strongestFoe'))]),
    3: stage('Clean Slate', [on('enter', banish('strongestFoe'))]),
  },
  // Zuzu, Koala Assassin (Silas, 2026-12-07 PT). Arc: a finishing cut on
  // anything he wounds -> he picks off the weakest rival on arrival -> he
  // walks up to the strongest, cuts, and slips into a safe alley.
  // Counterplay: armor and guard soak the opening cut so the finish misses its
  // threshold; rescue survives it; stun or charm him before he strikes.
  'm1-merc-zuzu-koala-assassin': {
    levelOneText: 'A ronin for hire whose blow finishes a badly hurt rival.',
    1: stage('Stranger in the Rain', [on('hit', execute(3))]),
    2: stage('One Cut', [
      on('enter', duel('weakestFoe')),
      on('hit', execute(4)),
    ]),
    3: stage('The Last Bow', [
      on('enter', duel('strongestFoe')),
      on('hit', execute(5)),
      on('kill', shift('self', 'safe')),
    ]),
  },
}
