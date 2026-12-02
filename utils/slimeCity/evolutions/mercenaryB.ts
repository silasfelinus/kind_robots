// Crafted evolutions: mercenaryB (CLASH-EVOLUTION-PLAN.md in conductor). Each card is
// designed one at a time, story first, following evolutions/catgirls.ts.
// Mercenaries are wandering hired help: one weird city-life joke each, gentle
// numbers, and nothing that belongs to a single crew. This half is all
// spells, traps and gear, so every arc lives in what the card DOES (no
// stat curves). Choose-one level threes sit only on spells: a trap or a
// piece of gear keeps running its main stage after the play.
import {
  armor,
  boss,
  cleanse,
  damage,
  devolve,
  draw,
  duel,
  grant,
  guard,
  heal,
  life,
  mend,
  on,
  once,
  pounce,
  power,
  promote,
  push,
  retreat,
  revive,
  sharpen,
  stage,
  stun,
  summon,
  trash,
  when,
  type CardEvolution,
} from './dsl'

export const MERCENARY_B_EVOLUTIONS: Record<string, CardEvolution> = {
  // Arc: a landlord fumigates the neighborhood -> the cedar closet keeps
  // your crew's coats safe from the cloud -> the whole block goes under:
  // fumigate every rival, or mothball your own wardrobe.
  // Trajectory: ROLE SHIFT into a choose-one (offense or shelter).
  // Counterplay: spread out so the splash and the closet both miss; the
  // shields end on the caster's next turn.
  'merc-mothball-storm': {
    levelOneText: 'A heavy cloud that drops a big fighter and dusts its flank.',
    2: stage('Cedar Closet', [on('enter', guard(2, 'adjacentAllies'))]),
    3: stage('Whole-Block Fumigation', [on('enter', damage(2, 'allFoes'))]),
    // Choose one: or seal the crew in mothballs. The CPU fumigates while its
    // own crew is mostly whole, else it shelters.
    choice: {
      stage: stage('Mothballed Wardrobe', [
        on('enter', guard(2, 'allies'), cleanse('allies')),
      ]),
      cpu: 'crewWhole',
    },
  },
  // Arc: a festival that forbids refunds -> the crowd surges and the
  // front row gets hurt but hyped -> the final encore, where everyone pays
  // and the rival boss pays most.
  // Trajectory: PRICE (your own crew takes the splash). Counterplay: kill
  // the hurt front row first; a thin rival crew makes the encore cheap.
  'merc-festival-no-refunds': {
    levelOneText: 'A cheap crowd crush for a lane of small fighters.',
    2: stage('Crowd Surge', [
      on('enter', damage(1, 'adjacentAllies'), power(2, 'adjacentAllies')),
    ]),
    3: stage('Final Encore, No Refunds', [
      on('enter', damage(1, 'allies'), damage(1, 'allFoes'), boss(3)),
    ]),
  },
  // Arc: one worker learns the shove -> the union local joins in -> the
  // general strike: everyone shoves, or the strike fund pays out.
  // Trajectory: SITUATIONAL (pays off with a crowd), choose-one at L3.
  // Counterplay: thin the crew first; bulldoze needs overkill, so big
  // blockers absorb the shove.
  'merc-union-solidarity': {
    levelOneText: "A shove that sends a fighter's overkill on to the boss.",
    2: stage('Union Local', [on('enter', grant('bulldoze', 'adjacentAllies'))]),
    3: stage('General Strike', [
      on(
        'enter',
        grant('bulldoze', 'allies'),
        when('crowd', power(1, 'allies')),
      ),
    ]),
    // Choose one: or pay out the strike fund. The CPU strikes with a crowd
    // on the field, else it banks the fund.
    choice: {
      stage: stage('Strike Fund', [on('enter', draw(1), mend(3))]),
      cpu: 'crowd',
    },
  },
  // Arc: a hole under every postcard -> the gift shop sells whatever fell
  // in -> the whole tour group follows the guide down.
  // Trajectory: SITUATIONAL (L3 pays off against a crowded rival line).
  // Counterplay: scan it, or step in where no rival neighbors stand.
  'merc-tourist-trapdoor': {
    levelOneText: 'A cheap pit that cracks the next armored tourist.',
    1: stage('Lost Luggage', [on('spring', trash(2, 'rival'))]),
    2: stage('Gift Shop Exit', [on('spring', trash(2, 'rival'), mend(2))]),
    3: stage('The Whole Tour Group', [
      on('spring', trash(3, 'rival'), damage(2, 'adjacentFoes')),
    ]),
  },
  // Arc: a hostile meter -> it writes a ticket and pockets the coins ->
  // clamped and towed: the victim cannot move and the boss pays the fine.
  // Trajectory: LATE BLOOMER (small boss swing that grows into a lockdown).
  // Counterplay: scan it; the clamp lasts one strike.
  'merc-parking-meter': {
    levelOneText: 'A cheap meter that defuses the next volatile arrival.',
    2: stage('Ticketed', [on('spring', boss(1), mend(1))]),
    3: stage('Clamped and Towed', [on('spring', boss(2), mend(2))]),
  },
  // Arc: a detour sign planned by a vengeful committee -> its curse wanders
  // the block -> the committee convenes and condemns the biggest name.
  // Trajectory: ROLE SHIFT (alley trap to a curse that finds the strongest).
  // Counterplay: keep no single star; the curse lands on your toughest
  // fighter, so give it life to spare.
  'merc-cursed-sign': {
    levelOneText: 'A one-cost curse that dents the next fighter in.',
    1: stage('Detour', [on('spring', push('target'))]),
    2: stage('Wandering Curse', [
      on('spring', push('target'), damage(2, 'weakestFoe')),
    ]),
    3: stage('The Committee Convenes', [
      on('spring', push('target'), damage(3, 'strongestFoe')),
    ]),
  },
  // Arc: foreclosed land bites back -> a restless tenant crawls out -> the
  // ghouls come to collect, feeding as they fight.
  // Trajectory: LATE BLOOMER (a trap that leaves bodies). Counterplay: full
  // alleys beside it leave the ghouls nowhere to rise; they are only 2/2.
  'merc-ghoul-et-lot': {
    levelOneText: 'A guarded lot that bites whoever claims it next.',
    1: stage('Repossessed', [on('spring', devolve('target'), promote('hand'))]),
    2: stage('Restless Tenant', [
      on('spring', devolve('target'), promote('hand'), summon('nearest', 2, 2)),
    ]),
    3: stage('The Ghouls Collect', [
      on(
        'spring',
        devolve('target'),
        promote('hand'),
        summon('neighbors', 2, 2, ['leech']),
      ),
    ]),
  },
  // Arc: borrowed kneepads -> passed down when the wearer falls -> a family
  // heirloom that toughens the whole alley.
  // Trajectory: PRICE (the payoff needs the wearer to fall). Counterplay:
  // stun the wearer instead of killing it, or kill its neighbors first.
  'merc-borrowed-kneepads': {
    levelOneText: 'One-cost pads that blunt chip damage on a frontliner.',
    2: stage('Pass It Down', [on('death', life(2, 'adjacentAllies'))]),
    3: stage('Family Heirloom', [on('death', armor(1, 'adjacentAllies'))]),
  },
  // Arc: a whole clinic in one locked case -> house calls up and down the
  // alley -> the case opens and the neighbors get their own kits.
  // Trajectory: ROLE SHIFT (self-care to street clinic). Counterplay: kill
  // the wearer before round end; regen is slow against focused damage.
  'merc-theftproof-toolkit': {
    levelOneText: 'A locked kit that keeps one fighter healing every round.',
    1: stage('House Call', [on('tap', heal(2, 'adjacentAllies'))]),
    2: stage('House Calls', [on('tap', heal(3, 'adjacentAllies'))]),
    3: stage('Clinic in a Case', [
      on('enter', grant('regen', 'adjacentAllies')),
      on('tap', heal(3, 'adjacentAllies')),
    ]),
  },
  // Arc: a forged permission slip -> laminated, it grows with every
  // knockout -> diplomatic immunity: the first fatal blow bounces off.
  // Trajectory: LATE BLOOMER. Counterplay: chip it twice instead of one
  // big hit; armored blockers deny the knockouts.
  'merc-counterfeit-license': {
    levelOneText: 'A forged permit that marks your lead fighter for growth.',
    1: stage('Permit to Brawl', [on('tap', duel('weakestFoe'))]),
    2: stage('Laminated', [
      on('tap', duel('weakestFoe')),
      on('kill', sharpen(1, 'self')),
    ]),
    3: stage('Diplomatic Immunity', [
      on('tap', duel('strongestFoe')),
      on('kill', sharpen(1, 'self')),
    ]),
  },
  // Arc: every ledge marked -> the map shows a card's worth of shortcuts
  // -> shared with the neighbors, the whole block drops in at once.
  // Trajectory: ROLE SHIFT (solo ambusher to group ambush). Counterplay:
  // ambush is one first strike; block with high-life fighters.
  'merc-rooftop-map': {
    levelOneText: 'A map that lets a new fighter strike the moment it lands.',
    2: stage('Marked Ledges', [on('enter', draw(1))]),
    3: stage('Every Rooftop Known', [
      on('enter', grant('ambush', 'adjacentAllies')),
    ]),
  },
}
