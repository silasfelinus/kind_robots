/**
 * Save the Plumber's campaign: eight worlds of four, from Bluebell Pipeworks to
 * the Stardrain Citadel, built for height. The heroine moves freely, and a
 * seeded generator stacks each leg with climbs: terraces, towers with ledges up
 * their faces, pits crossed on staggered blocks, lifts, pistons and bridges,
 * springsteps up tall walls, and split routes with a corridor below and a high
 * road above. Each leg's Golden Gear sits on a harder route each world.
 * Tiles are 16px; legs are 24 rows tall with the lowest ground on row 21.
 * verifySavePlumberLevels.test.ts plays every leg through, and
 * verifySavePlumberGears.test.ts proves every gear can be reached.
 *
 *   .  empty          #  ground           B  block           =  one-way ledge
 *   g  valve gate     v  valve switch     o  brass token     c  wooden crate
 *   p  pumpbug        r  rivet roller     ^  steam vent      s  springstep
 *   P  piston (rises and falls)           L  brass lift (slides side to side)
 *   K  checkpoint     G  goal valve       D  pipe door       E  secret-room pipe
 *   @  start          X  boss gate        M  the world's boss
 *   f  slippery ice   b  breakable snowbank   d  fragile ice   e  falling icicle   q  rolling snowball
 *   w  water          F  bobbing raft     m  clockwork minnow (leaps from water)
 *   k  cork crab      u  glass gull       l  moss lantern     h  spring hare
 *   <  belt carrying left                 >  belt carrying right
 *   j  gasket golem   y  paper kite       n  umbrella mite
 *   ~  wind corridor (the whole column gusts a headwind)
 *   Q  cargo drop (crates fall here and rest a moment as steps)
 *   :  crystal bridge (solid only while it glows)
 *   |  rope ladder (up or down grabs it, A hops off; stand on its top rung)
 *   / and \\  walkable uphill and downhill ramps
 *   0  brass key (she carries one at a time; a hit sends it home)
 *   [  padlocked bolt (a wall; touch it holding a key to open the whole bolt)
 *   i  puddle mimic   z  siphon sprite    t  chimney spirit   T  tea-kettle knight
 *   1  Springstep power   2  Bottled Storm power   3  Pocket Lift power
 *   4  Sailwing power (hold jump during descent to glide)
 *   5  Ballast Boots power (heavy: headwinds and gales cannot push her)
 *   6  Tidecoat power (swim with Up/Jump, dive with Down)
 *   7  Bellows Glider power (hold jump to glide, tap jump to pump a lift)
 *   +  water heart (restores a heart)
 *   *  the stage's Golden Gear (one per stage, harder to reach each world)
 *   !  a glider: flies at her at head height (duck under it, swing or stomp)
 *   ?  gravity well (space course): draws the heroine toward its center
 *   %  compressed-air canister: restores jet pressure in space
 *   ;  recharge dock: continuously tops up pressure when nearby
 *   &  orbiting space debris: circles its anchor and hurts on contact
 *   _  scale plate: weighed down by Ballast Boots, a parked Gurgle, a crate or springfruit
 *   x  springfruit (land on it to bounce; X lifts and tosses it, Down+X sets it down)
 *   {  carryable moss lantern: lights a radius around it; X lifts, tosses and sets it
 *      like springfruit and it weighs a scale plate, but she never bounces on it
 *   Z  sluice gate (a wall that lifts while every scale plate is weighed down)
 *   $  solar gust: pulses outward after a visible warning
 *   (  teacup haunt: floats in formation toward the nearest open valve (tap)
 */

import { CLOUDWELL } from './savePlumberCloudwell'
import { CURATORS_GALLERY } from './savePlumberCuratorsGallery'
import { PAGODA_STEEPWELL } from './savePlumberPagoda'
import { HEADWATER } from './savePlumberHeadwater'
import { LANTERN_COMET } from './savePlumberLanternComet'
import { ORCHARD_UPDRAFT } from './savePlumberOrchardUpdraft'
import { PRISM_RAIN } from './savePlumberPrismRain'
import { SPILLWAY_BASTION } from './savePlumberSpillwayBastion'
import { VALVEHEART_DEF, valveheartRows } from './savePlumberValveheart'
import {
  SIPHON_ROSE_RAILS,
  SIPHON_STALLS,
  SKY_SIPHON_LIFT,
  SKY_SIPHON_PISTON_PHASES,
  SKY_SIPHON_UPDRAFTS,
  skySiphonRows,
} from './savePlumberSkySiphon'

export const TILE = 16

/** A rail point: a cart's deck rides on the top edge of `row` at `col`. */
export type RailPoint = { col: number; row: number }

export type CartLine = {
  /** The rail polyline, west to east. */
  rails: RailPoint[]
  speed: number
  /**
   * A switch to a lower track: the lever's flag hangs over the line at
   * `lever`, and a jump from the cart that bonks it throws the switch (a
   * second bonk throws it back). A cart that reaches the fork, `rails[0]`,
   * with the switch thrown follows these rails until they rejoin the line.
   * A `weighed` fork (Cottongear Coaster) has no lever: a cart that reaches
   * it carrying a rider in Ballast Boots takes the lower track, and one that
   * rides light (empty, or a rider without the boots or in the air) stays on
   * the line.
   */
  switch?: { lever?: RailPoint; weighed?: true; rails: RailPoint[] }
  /**
   * More weighed forks along the line (Cottongear Coaster's five-fork Test),
   * west to east, each a lower track that leaves the line at `rails[0]` and
   * rejoins it at its last point. Each is decided on its own as the cart
   * reaches it: a booted rider aboard drops it onto the lower track, and a
   * rider in the air (or no boots, or no rider) keeps it on the line.
   */
  forks?: { rails: RailPoint[] }[]
}

export type CartSnag = {
  col: number
  kind: 'bough' | 'hanging'
  line: number
  lower?: true
  /** On the lower track of the line's weighed fork `fork` (`forks` index). */
  fork?: number
}

/** The rail's row at a (fractional) column, between the polyline's points. */
export function railRowAt(rails: readonly RailPoint[], col: number): number {
  if (col <= rails[0]!.col) return rails[0]!.row
  for (let i = 1; i < rails.length; i++) {
    const a = rails[i - 1]!
    const b = rails[i]!
    if (col <= b.col)
      return a.row + ((b.row - a.row) * (col - a.col)) / (b.col - a.col)
  }
  return rails[rails.length - 1]!.row
}

export type MazeRoom = {
  name: string
  /** First column of a room; compact rooms retain their original layout. */
  col: number
  width?: number
  entry?: number
  /** Paired floor/ceiling obstacles in the long Drip Parlour galleries. */
  hops?: readonly number[]
  drip: 'left' | 'right'
  /**
   * Room-relative columns where the drips reverse. Each line flips the
   * direction once per visit, the first time she crosses it.
   */
  flips?: readonly number[]
  /** Cider House: neither door leads on until the chipped haunt passes one. */
  sealed?: true
  /** Cider House Test: the chipped haunt never waits and the decoy trails it. */
  chase?: true
}

/**
 * A Becalmed Inn window (GEN2-WORLDS.md 5-h). Its frame hangs on the back
 * wall with its top-left cell at `col`/`row`. X beside its latch cord (the
 * cord's column, with her feet resting on row `latchRow`) opens it, and every
 * window sharing that cord, for `ticks`; then it slams shut. While open, the
 * weathervanes over its Hush House room's doors point the forward way, and
 * its draught fills the inclusive tile rectangle `draught`, catching a
 * gliding Sailwing: she sinks only INN_DRAUGHT_SINK px a tick and is carried
 * `push` (east 1, west -1) by the draught.
 */
export type InnWindow = {
  col: number
  row: number
  latch: number
  latchRow: number
  ticks: number
  draught: {
    from: number
    to: number
    top: number
    bottom: number
    push: 1 | -1
  }
}

export type WildwaterDef = {
  name: string
  tap: { col: number; row: number }
  pearl: { col: number; row: number }
  steps: { row: number; from: number; to: number }[]
  bloomPistons?: boolean
  barnacles?: { col: number; top: number; bottom: number }[]
  greenhouseSpin?: boolean
  /**
   * Greenhouse Spin's square room interior, `size` cells on a side from
   * (`left`, `top`): the tap turns it 90 degrees clockwise, tiles, heroine and
   * the planters hanging inside it, so they hang still as stairs; the Pearl
   * (or a death) turns it back.
   */
  spin?: { left: number; top: number; size: number }
  /** A repeating downhill cascade of bouncing orchard fruit. */
  harvestWind?: { from: number; to: number; top: number; bottom: number }
  reverseLifts?: boolean
  /**
   * Tailwind (GEN2-WORLDS.md 5-2 Windmill Platform): every wind corridor
   * reverses into a steady tailwind while Wildwater lasts, so the course
   * becomes a high-speed glide race. Only a heroine wearing a glider (the
   * Bellows Glider, or the Sailwing) may turn the tap.
   */
  tailwind?: true
  /**
   * Cargo Rains Up (GEN2-WORLDS.md 5-3 Airship Sorting Yard): every sorting
   * crate that gives way falls upward instead, carrying her with it, and
   * lodges in the rigging at its run's `ceiling` row for a while.
   */
  rainsUp?: true
  paradeReversal?: boolean
  tentCollapse?: { from: number; to: number; row: number }
  musicBox?: boolean
  clockStops?: boolean
  /**
   * Eye of the Storm (Thunder Station): dead calm over the columns `from` to
   * `to`. While it lasts and she is inside them she is weightless, as on a
   * space stage, and every foe there floats; leaving them ends the calm.
   */
  eyeOfStorm?: { from: number; to: number }
  /**
   * Blackout Beat (GEN2-WORLDS.md 6-2 Glowpipe Caverns): the light pulses to
   * the Wildwater score, so the crystal bridges in columns `from` to `to`
   * stand only on the beat's pulse while it lasts.
   */
  blackoutBeat?: { from: number; to: number }
  /**
   * Sound Made Solid (GEN2-WORLDS.md 6-3 Echo Sluice): in columns `from` to
   * `to`, each footstep (a landing) leaves a solid ring-wave under her that
   * rises and widens, and she can stand on it while it lasts.
   */
  soundSolid?: { from: number; to: number }
  /**
   * Through the Pool (Silica Steps): she steps into the reflection, so
   * gravity reverses and she plays the crystal roof (its lowest row `roof`)
   * over columns `from`..`to` upside down until the Pearl. Leaving those
   * columns, or rising up into a skylight past the roof, ends it.
   */
  throughPool?: { from: number; to: number; roof: number }
  /** Three linked refracted figures light separate ascending bridges. */
  prismSplit?: {
    bridges: {
      offset: number
      color: string
      plate: { col: number; row: number }
      row: number
      from: number
      to: number
    }[]
  }
  mirrorPair?: { left: number; right: number; row: number; hold: number }
  /** Spun Sugar: replace a coaster line with bouncy candy-floss clouds. */
  spunSugar?: { line: number; clouds: { col: number; row: number }[] }
  /**
   * Washday Wind (GEN2-WORLDS.md 7-4 Laundry Line Leap): the washing on the
   * lines inflates into floating sails, each a bouncy canvas whose top edge
   * sits on its cell's `row` (like a spring pad) and that bobs gently. They
   * fold back onto the lines on the Pearl or a death.
   */
  washdayWind?: { sails: { col: number; row: number }[] }
  clockHands?: {
    col: number
    row: number
    hands: { radius: number; period: number; phase: number }[]
  }
  ceilingLoop?: boolean
  /** Roll the sealed Drydock hull; gravity reverses until its Pearl. */
  hullRoll?: boolean
  lightsOn?: boolean
  /**
   * Sleeping spring hares (3-3 Lights On): unseen in the dark, they wake on
   * these cells when the lights come on and vanish again when they go out.
   */
  hares?: { col: number; row: number }[]
  lampOut?: { shades: { col: number; row: number }[] }
  /**
   * Storm Indoors (GEN2-WORLDS.md 5-h The Becalmed Inn): every window of the
   * inn bursts open while Wildwater lasts, and each piece of `furniture`, a
   * deck `w` tiles wide, flies to and fro between its two cells (deck left
   * column, standing row) as a platform, easing through `travel` ticks and
   * resting `dwell` ticks at each end; `phase` offsets its schedule. The
   * windows shut and the furniture is put back on the Pearl or a death.
   */
  /**
   * Hush Breaks (GEN2-WORLDS.md 6-h Hall of Hums): every haunt sings at once,
   * every wallpaper shade in the house wakes and drifts after her, and more
   * shades rise at `chasers`; the house is a chase until the Pearl or a death
   * puts them back to sleep.
   */
  hushBreaks?: { chasers: { col: number; row: number }[] }
  stormIndoors?: {
    furniture: {
      kind: 'chair' | 'table' | 'dresser'
      w: number
      from: { col: number; row: number }
      to: { col: number; row: number }
      travel: number
      dwell: number
      phase: number
    }[]
  }
  tilt?: {
    ramps: { col: number; row: number }[]
    supports: { row: number; from: number; to: number }[]
    roller: { col: number; row: number }
  }
  assembly?: {
    belt: { row: number; from: number; to: number }
    crates: { col: number; row: number }[]
  }
  /**
   * Bubbling Over: buoyant cider wells up through columns `from`..`to`, from
   * row `bottom` to row `top`, over `rise` ticks. It floats her to its
   * surface, and a jump from the surface launches her far higher than any
   * ordinary jump. It drains on the Pearl or a death.
   */
  bubbling?: {
    from: number
    to: number
    top: number
    bottom: number
    rise: number
  }
  /**
   * Roots Wake: root spans that grow as one-way ledges wherever a moss
   * lantern's light reaches them while Wildwater lasts, and retract once it
   * leaves (never from under her feet). They wither on the Pearl or a death.
   */
  rootsWake?: { row: number; from: number; to: number }[]
  /**
   * Juice Flood (GEN2-WORLDS.md 3-f Pressroom Keep): sticky juice fills
   * columns `from`..`to` from row `bottom` up to row `top` over `rise` ticks.
   * Wading in it slows her walk, and while in it she clings to any wall she
   * presses against and can hop up it. It drains on the Pearl or a death.
   */
  juiceFlood?: {
    from: number
    to: number
    top: number
    bottom: number
    rise: number
  }
  /**
   * Siphon Stalls (GEN2-WORLDS.md 8-3 The Sky Siphon): the siphon stalls and
   * its water hangs in the column over columns `from`..`to`, rows `top`..
   * `bottom`, while Wildwater lasts. Any heroine swims up it. It falls away
   * on the Pearl or a death.
   */
  siphonStalls?: { from: number; to: number; top: number; bottom: number }
  /**
   * Backflow (GEN2-WORLDS.md 8-f Spillway Bastion): the spillway runs uphill
   * as a moving staircase. `count` water steps, each `width` tiles wide,
   * ride evenly spaced from cell `from` (top-left, bottom of the spillway) to
   * cell `to` every `period` ticks while Wildwater lasts, then start again at
   * the bottom. They drain away on the Pearl or a death.
   */
  backflow?: {
    from: { col: number; row: number }
    to: { col: number; row: number }
    count: number
    period: number
    width: number
  }
  /**
   * Paint Runs (GEN2-WORLDS.md 8-h The Curator's Gallery): the paintings run,
   * flooding columns `from`..`to` with paint from row `bottom` up to row
   * `top` over `rise` ticks. She floats at its surface and can hop from it,
   * and its current carries her `flow` pixels a tick (east +, west -). It
   * drains on the Pearl or a death.
   */
  paintRuns?: {
    from: number
    to: number
    top: number
    bottom: number
    rise: number
    flow: number
  }
  /**
   * Teo's Tap (GEN2-WORLDS.md 8-castle Valveheart): the tap is out of her
   * reach. Teo turns it from inside once Lady Spigot falls, and again if she
   * loses a life on the way out.
   */
  teosTap?: true
  /** Spillway sheets that run upward while Wildwater lasts and carry her. */
  escalators?: { col: number; width: number; top: number; bottom: number }[]
  /**
   * High Tide: the sea rises to `row`, filling every empty cell from there
   * down across columns `from`..`to` with water while Wildwater lasts. Only a
   * swimmer (Tidecoat or Gurgle) may turn the tap.
   */
  tide?: { row: number; from: number; to: number }
  /**
   * Rapids Freeze: the river surface on `row`, across columns `from`..`to`,
   * freezes to slick ice while Wildwater lasts, so she can slide the reach on
   * foot. It thaws back to open water on the Pearl or a death.
   */
  freeze?: { row: number; from: number; to: number }
  /** Moonpool's water moves from the basin to a ceiling band of equal depth. */
  inversion?: {
    from: number
    to: number
    top: number
    bottom: number
    depth: number
  }
  /**
   * Low Tide: the sea drains out of the rectangle (inclusive tile bounds),
   * one row at a time from the surface down, over two seconds, except inside
   * any `keep` rectangle, whose sealed water stays. Once it is dry, every fish
   * left on the bed (`fish`, tile columns on row `bed`) flops as a bouncy
   * platform. The sea floods back on the Pearl or a death. Like the tide, only
   * a swimmer (Tidecoat or Gurgle) may turn the tap.
   */
  drain?: {
    from: number
    to: number
    top: number
    bottom: number
    keep?: { from: number; to: number; top: number; bottom: number }[]
    bed: number
    fish: number[]
  }
  /**
   * Ghost Fleet Sails: the wrecks refloat as ghost ships beside the tap and,
   * after `refloat` ticks, sail east together at `speed` px/tick while the
   * camera rides along with them. Each ship is a deck `width` tiles wide at
   * tile `col`/`row`, and sinks `sinks` ticks after the tap is turned, so she
   * must hop ship to ship. When the last ship sinks without the Pearl taken,
   * Wildwater ends and the tap can be turned again.
   */
  fleet?: {
    refloat: number
    speed: number
    ships: { col: number; row: number; width: number; sinks: number }[]
  }
  /**
   * Orchard Takes Flight: a cart on line `line` boarded while Wildwater runs
   * sprouts seed sails and flies instead of following its rails. It lifts to
   * the band of deck rows `top`..`bottom`, drifts up on its sails and sinks
   * while she ducks, and from column `landing` glides down to its end
   * station. Storm `clouds` (inclusive tile rectangles two columns wide) hurt
   * a rider who touches one.
   */
  seedSails?: {
    line: number
    top: number
    bottom: number
    landing: number
    clouds: { col: number; top: number; bottom: number }[]
  }
  /**
   * Big Top Gravity (GEN2-WORLDS.md 4-2 Strongman Alley): gravity triples
   * while Wildwater lasts, so every jump is tiny, but Ballast Boots smash
   * through any crate she walks into or lands on. Only a heroine wearing the
   * boots may turn the tap. Gravity returns on the Pearl or a death.
   */
  bigTop?: true
  /**
   * Cables Snap Loose (GEN2-WORLDS.md 5-1 Ropeway Home): every cable car whose
   * cable `snaps` stops running, and each of these loose cables whips round
   * over a Wildwater step like a skipping rope, `phase` ticks into the shared
   * beat. When it sweeps along the step it trips her unless she is in the air.
   */
  skipRopes?: { row: number; from: number; to: number; phase: number }[]
  /**
   * Charged (GEN2-WORLDS.md 5-4 Lightning Rod Run): she is magnetized to the
   * tower's iron while Wildwater lasts. Pressing into a wall walks her up it,
   * and once her head meets a ceiling she sticks to it and walks along it
   * upside down until she presses Down or jump, or the ceiling ends.
   */
  charged?: true
  /**
   * Dead Calm (GEN2-WORLDS.md 5-f Gondola Keep): every wind in the keep
   * stops and every updraft dies while Wildwater lasts, so the glider routes
   * fail and the `steps` make a precise jump course instead. The calm holds
   * only over columns `from` to `to`; leaving them ends it.
   */
  deadCalm?: { from: number; to: number }
  /**
   * Crystal Growth (GEN2-WORLDS.md 6-f Quartz Keep): over columns `from` to
   * `to`, each landing plants a crystal two tiles wide under her feet. Once
   * she is off it, it grows two rows tall, leaving a ledge for the rest of
   * the section. Leaving the columns, the Pearl or a death shatters them.
   */
  crystalGrowth?: { from: number; to: number }
  /**
   * Neon Rush (GEN2-WORLDS.md 7-1 Neon Tiles): the letter signs over columns
   * `from` to `to` come alive and slide. While Wildwater lasts each sign is
   * lit only under a marquee band that runs east at full sprint pace, so she
   * must cross every sign riding a band: a forced-speed rhythm sprint.
   */
  neonRush?: { from: number; to: number }
  /**
   * Lanterns Fly (GEN2-WORLDS.md 7-2 Chimney Lantern Chase): every paper
   * lantern on the roofs lifts off while Wildwater lasts. Each swarm is a
   * column `width` tiles wide at `col` that rises from row `bottom` to its
   * crest row `top` and carries her upward with it, ahead of the soot.
   */
  lanternsFly?: { col: number; width: number; top: number; bottom: number }[]
  /**
   * Market Folds Up (GEN2-WORLDS.md 7-3 Midnight Plumbing Bazaar): the stalls
   * fold into one tall tower while Wildwater lasts. The tower stands over
   * columns `from`..`to` from its crown row `top` down to the street row
   * `bottom`; its folded awnings are the Wildwater-only `steps`.
   */
  marketFolds?: { from: number; to: number; top: number; bottom: number }
  /**
   * Steeping (GEN2-WORLDS.md 7-f Pagoda Keep): the keep fills with rising
   * tea while Wildwater lasts. Tea wells up through columns `from`..`to`
   * from the floor under row `bottom` to the top of row `top` over `rise`
   * ticks, and each floating cup, a deck `width` tiles wide from column
   * `col`, rides its surface as a boat. The tea drains on the Pearl or a death.
   */
  steeping?: {
    from: number
    to: number
    top: number
    bottom: number
    rise: number
    cups: { col: number; width: number }[]
  }
  /**
   * Fruit Becomes Moons (GEN2-WORLDS.md sky-2 Orchard Updraft): over columns
   * `from`..`to` gravity drops to `gravity` of normal and `count` springfruit
   * moons orbit her, circling the height she last stood or bounced at.
   * Falling onto a moon bounces her, so moon by moon she climbs.
   */
  fruitMoons?: { from: number; to: number; gravity: number; count: number }
  /**
   * Well Fills (GEN2-WORLDS.md sky-3 Cloudwell): cloud water wells up through
   * columns `from`..`to` from row `bottom` to row `top` over `rise` ticks.
   * Any heroine swims in it. It drains on the Pearl or a death.
   */
  wellFills?: {
    from: number
    to: number
    top: number
    bottom: number
    rise: number
  }
  /**
   * Rain Splits Light (GEN2-WORLDS.md sky-4 Prism Rain): in each of `lanes`
   * (left tile columns) raindrops become coloured platforms `width` tiles
   * wide, `gap` rows apart, that sink `speed` pixels a tick from row `top` to
   * row `bottom` while Wildwater lasts.
   */
  rainSplits?: {
    lanes: readonly number[]
    top: number
    bottom: number
    width: number
    gap: number
    speed: number
  }
  /**
   * Tail Catches (GEN2-WORLDS.md sky-5 Lantern Comet): a comet `width` tiles
   * wide waits at the first cell of `path` (its left column and the row she
   * stands on). Once she steps on, it flies the path at `speed` pixels a tick
   * and rests at the last cell. It leaves on the Pearl or a death.
   */
  cometRide?: {
    path: readonly { col: number; row: number }[]
    speed: number
    width: number
  }
  /**
   * Source Turns (GEN2-WORLDS.md sky-6 The Headwater): the course plays in
   * reverse, downhill. Its winds and updrafts die, the `steps` are a river
   * that runs back west over the whole course, and the water carries her
   * `flow` pixels a tick that way, in the air as well. The Pearl at the far
   * end sets her down at `home` (the row under her feet), by the tap.
   */
  sourceTurns?: { flow: number; home: { col: number; row: number } }
}

/**
 * A fruit press (GEN2-WORLDS.md 3-f Pressroom Keep). Its plate spans `width`
 * tiles from column `col`, rests with its underside at the top of row `top`
 * and, every `period` ticks (offset by `phase`), drips while it gathers
 * (the tell), slams down onto the floor whose top is row `bed`, holds and
 * lifts again. A plate that comes down on her crushes her, unless she holds
 * a springfruit overhead: the fruit props the plate. A resting springfruit it
 * lands on is pressed and squirts out to the `squirt` side (default east)
 * as the plate lifts; for a while that pressed fruit rebounds her far higher
 * than a plain bounce.
 */
export type FruitPress = {
  col: number
  width: number
  top: number
  bed: number
  period: number
  phase?: number
  squirt?: 1 | -1
}

export type StageDef = {
  code: string
  name: string
  /**
   * The campaign world whose palette, tiles, music and foes an Upstream Sky
   * course (code `sky-N`, no world number of its own) borrows: the world its
   * spout rises from.
   */
  hostWorld?: number
  /** Descending shafts show more of the fall than the ceiling. */
  descent?: true
  /** A rising soot tide pursues the heroine through an ascending roof run. */
  sootChase?: {
    from: number
    to: number
    bell: number
    rise: number
    finalRise: number
  }
  /** Whole brittle crystal spans shatter on a hard Ballast Boots landing. */
  crystalFloors?: { row: number; from: number; to: number }[]
  rows: string[]
  /**
   * Pipes that lead somewhere in particular: `from` is the top cell of a `D`
   * pipe and `to` the top cell of an `E` pipe. Pipes left out still pair up
   * left to right.
   */
  pipeLinks?: {
    from: { col: number; row: number }
    to: { col: number; row: number }
  }[]
  secretExit?: { col: number; row: number }
  /**
   * The secret exit is a Bypass Valve no unlit view reveals (GEN2-WORLDS.md 3-2
   * Rootcellar): hidden and unusable until a carryable moss lantern's light
   * reaches it, then shown for the rest of the visit.
   */
  lanternValve?: true
  /** The secret exit is hidden and unusable until every prism lock is open. */
  prismValve?: true
  /**
   * Glowpipes (GEN2-WORLDS.md 6-2 Glowpipe Caverns): pipes from `top` to
   * `bottom` at column `col` that pulse with the crystal bridges. The `dead`
   * one stays dark until a glowstone is carried to it; lit, it shows the
   * Bypass Valve (with `lanternValve`) for the rest of the visit.
   */
  glowpipes?: { col: number; top: number; bottom: number; dead?: true }[]
  /**
   * The stage's carryable moss lanterns are glowstones: only Pocket Lift
   * lifts one (GEN2-WORLDS.md 6-2 Glowpipe Caverns).
   */
  glowstones?: true
  /**
   * Still pools whose surface is row `surface` across columns `from`..`to`:
   * the crystal bridges above them show only in the pool's reflection.
   */
  glowPools?: { from: number; to: number; surface: number }[]
  /**
   * Echo Sluice noise gates (GEN2-WORLDS.md 6-3): the sluice gate (`Z`)
   * cells in column `col` from `top` to `bottom` lift for a while when a
   * loud noise (a ground pound, a Ballast Boots landing, a Bottled Storm
   * gust) sounds near them; loud noise also wakes puddle mimics in range. A
   * `hush` gate is the quietest: only the soft thud of a dropped crate lifts
   * it, and loud noise shuts it again.
   */
  echoGates?: { col: number; top: number; bottom: number; hush?: true }[]
  /** A carried valve wheel required at the bypass valve. */
  secretWheel?: { col: number; row: number }
  stormPanel?: { col: number; top: number; bottom: number }
  /**
   * Power booths that refill (8-2 Pump Archives): a stage-placed power she
   * has taken stocks again a second later, and a booth never trades her
   * current power for the same one, so a gate that needs a booth's power can
   * never strand her.
   */
  restockingBooths?: true
  hushCellar?: {
    entrance: number
    exit: number
    first: number
    last: number
    shades: number[]
  }
  gurgleBarrel?: { col: number; row: number }
  /**
   * Gurgle will not come along on this course (GEN2-WORLDS: he waits at the
   * node). A traveling Gurgle sits on the start ledge instead of carrying
   * her, can't be mounted, and rejoins her after the clear. Used where his
   * surface swim would skate over a course built for diving.
   */
  gurgleWaits?: true
  /**
   * The Golden Gear hangs on a mooring buoy's chain, above plain-jump reach:
   * only a Gurgle spout hop (jump, then A again in the air with a charged
   * Gurgle) gets her there. Exempt from the plain-move gear check, which
   * instead proves the gear is out of plain reach.
   */
  buoyGear?: boolean
  /**
   * The Golden Gear waits in a sluice-sealed nook of a canopy crown (3-1
   * Apricot Slope) that opens only while three scale plates up its branches
   * each hold a springfruit. Exempt from the plain-move gear check, which
   * instead proves the gear is out of plain reach.
   */
  canopyGear?: boolean
  /**
   * The Golden Gear crowns a roof lantern (3-4 Hanging Conservatory), seven
   * rows above the roof walk: only a springfruit carried out of its potting
   * nook and set down beside the lantern bounces her high enough. Exempt from
   * the plain-move gear check, which instead proves it is out of plain reach.
   */
  roofLanternGear?: boolean
  /**
   * A run of sinking piers over open water: each pier (two tiles wide, its
   * left column listed) settles under her weight and bobs back up once she
   * leaves it, and the cross-current across columns `from`..`to` pushes her
   * by `push` pixels per tick while she rides a pier or swims there.
   */
  sinkingPiers?: {
    row: number
    cols: number[]
    current: { from: number; to: number; push: number }
    /** Later pier rooms on the same course, each with its own row and current. */
    rooms?: {
      row: number
      cols: number[]
      current: { from: number; to: number; push: number }
    }[]
  }
  /**
   * Comet tails (GEN2-WORLDS.md sky-5 Lantern Comet): crystal-bridge signs in
   * columns `from`..`to` stand only under a comet's tail. Its head runs east
   * at `speed` pixels a tick, one every `spacing` pixels, and a sign stays lit
   * for `length` pixels behind it.
   */
  cometTails?: {
    from: number
    to: number
    speed: number
    length: number
    spacing: number
  }[]
  /**
   * Signs in these columns stay lit with the `autoScroll` view: they go out as
   * its trailing edge nears them.
   */
  cometScroll?: { from: number; to: number }
  /**
   * Rectangles (inclusive tile bounds) whose empty cells are seawater, so an
   * item may sit underwater and an air bell may stay dry inside the sea.
   */
  flooded?: { from: number; to: number; top: number; bottom: number }[]
  /**
   * Glass-kelp stalks: solid columns from `top` to `bottom` (inclusive), drawn
   * as glass kelp rather than blocks.
   */
  glassKelp?: { col: number; top: number; bottom: number }[]
  /**
   * Underwater currents that run like rivers: a Tidecoat swimmer inside a
   * rectangle is carried `push` pixels per tick (positive east). Her swim
   * stroke (2.8) beats any current weaker than that.
   */
  currents?: {
    from: number
    to: number
    top: number
    bottom: number
    push: number
    blockedByChapel?: string
    /**
     * A switching current (sky-1's current-switch slalom): on the course
     * clock it runs `push` for `every` ticks, then `flip.push` for `every`
     * ticks, and so on. For the last `warn` ticks (default 50) before each
     * switch its streaks flash amber and arrows point the coming way.
     */
    flip?: { push: number; every: number; warn?: number }
  }[]
  /**
   * A drifting raft ride over open water: a three-tile driftwood raft waits
   * at column `from` on the water surface at `row` until she boards it, then
   * drifts east `speed` pixels per tick until its right edge reaches column
   * `to` + 1, the far dock. It never turns back, so she must stay aboard.
   */
  raftRide?: { row: number; from: number; to: number; speed: number }
  /**
   * Later driftwood reaches on a course with a `raftRide`: each has its own
   * raft that waits at `from` and drifts east to its own far dock.
   */
  raftLegs?: { row: number; from: number; to: number; speed: number }[]
  /** A boardable orchard cart follows a descending track to the depot. */
  cartRide?: {
    row: number
    endRow: number
    from: number
    to: number
    speed: number
  }
  /**
   * Orchard carts on rails over open air (Windfall Ridge). Each cart waits
   * at its line's first rail point until she stands on it, then rolls east
   * `speed` pixels per tick and stops with its right edge at the last point.
   * Rails are not ground: a heroine who leaves the cart falls.
   */
  cartLines?: CartLine[]
  /**
   * Storm snags over a cart line, at tile column `col` on line `line` (on its
   * lower track when `lower`). A bough lies across the rails at her shins and
   * must be jumped; a hanging bough sweeps at head height and must be ducked.
   * Either one hurts on contact.
   */
  snags?: CartSnag[]
  /** Cart station sheds (scenery): a roof over `from`..`to` on ground `row`. */
  cartStations?: { from: number; to: number; row: number; name: string }[]
  /**
   * Airship Sorting Yard (GEN2-WORLDS.md 5-3) crate runs: crates that are the
   * only floor on an airship deck. Each crate is two tiles wide, its left
   * column listed, with its top on row `row`. Once she stands on one it
   * creaks for a moment (SORTING_CRATE_REST ticks), then falls away through
   * the open hull, and the yard crane restocks its slot a while later. While
   * Cargo Rains Up lasts a crate falls upward instead, to row `ceiling`.
   */
  sortingCrates?: { row: number; cols: number[]; ceiling: number }[]
  /**
   * The Gear's parcel (5-3 secret): a stamped crate resting on row `row` at
   * column `col`, carried like springfruit (X lifts and tosses it, Down+X
   * sets it down) though she never bounces on it. It opens only once it
   * comes to rest on the next ship's sorting bay, columns `bay.from` to
   * `bay.to` on deck row `bay.row`, and the Golden Gear inside drops out
   * there. Lost overboard, it turns up again where it started.
   */
  gearParcel?: {
    col: number
    row: number
    bay: { from: number; to: number; row: number }
  }
  /**
   * Airship Sorting Yard scenery: each moored ship's open hull (ribs and keel
   * under its crate deck) and envelope over deck row `deck`, the sorting
   * crane's tower rising from its cab at `crane`, and the final sorting
   * chute's frame. Code-drawn behind the tiles.
   */
  sortingYard?: {
    ships: { from: number; to: number; deck: number; name: string }[]
    crane: { col: number; row: number }
    chute: { from: number; to: number; top: number; bottom: number }
  }
  /**
   * A waterspout rising out of a lagoon across columns `from`..`to`: a
   * driftwood log rests ashore at `log`, X lifts it with free hands and X
   * throws it. A log that splashes down into the spout rides it up as a deck
   * from the water surface (`surface`, the first water row) to row `top`,
   * holds there a few seconds and sinks back, washing the log ashore again.
   * `nest` is the wreck's crow's nest ledge the spout reaches beside. A
   * waterspout Gear is the stage's secret: exempt from the plain-move gear
   * check, which instead proves it is out of plain reach.
   */
  waterspout?: {
    from: number
    to: number
    surface: number
    top: number
    log: { col: number; row: number }
    nest: { from: number; to: number; row: number }
  }
  /** Suspended planters swing in arcs until Greenhouse Spin aligns them. */
  planters?: { col: number; row: number; direction: 1 | -1 }[]
  /** A rideable pendulum platform; chimes mark the two swing endpoints. */
  trapeze?: { col: number; row: number; radius: number; period: number }
  trapezeGear?: true
  /**
   * Admiral Gust's Thunder Station arena: his second phase turns the
   * station's deck, the square `deck` (Greenhouse Spin's turn), a quarter
   * turn; his third is fought inside the eye, weightless.
   */
  galeStation?: { deck: { left: number; top: number; size: number } }
  /**
   * Silica Steps (GEN2-WORLDS.md 6-1): reflecting pools. Each pool is an open
   * pit across columns `from`..`to` whose still water starts at row
   * `surface`. Its `stones` are solid one-way ledges drawn only in the pool's
   * reflection, and a Gear hanging over a pool shows only there too.
   */
  silicaPools?: {
    from: number
    to: number
    surface: number
    stones: { row: number; from: number; to: number }[]
  }[]
  /**
   * Crystal faces a Bottled Storm gust ricochets off. `/` turns a gust
   * heading east to the north (and north to the east); `\` turns east to
   * the south (and north to the west).
   */
  crystalFaces?: { col: number; row: number; face: '/' | '\\' }[]
  /**
   * Prism locks: a gust that reaches a prism lights it, and once every prism
   * of a lock is lit at the same time the lock's crystal door (column `col`,
   * rows `top`..`bottom`, authored solid) opens for good. With `hold`, a
   * prism goes dark again `hold` ticks after it is lit (a time limit). Each
   * prism's `shot` is a floor stretch (feet on row `row`, columns `from`..
   * `to`) from which a gust fired east reaches it; `vial` is a Bottled Storm
   * that waits on the floor west of the lock whenever she has none.
   */
  prismLocks?: {
    prisms: {
      col: number
      row: number
      shot: { row: number; from: number; to: number }
    }[]
    door: { col: number; top: number; bottom: number }
    vial: { col: number; row: number }
    hold?: number
  }[]
  /** Rotating rideable gondolas around a fixed brass wheel hub. */
  clockWheel?: {
    col: number
    row: number
    radiusX: number
    radiusY: number
    count: number
    period: number
  }
  /**
   * Windmill Platform's turning wheels (GEN2-WORLDS.md 5-2): the sails
   * outside and the gear wheels of its interiors. `count` decks, each `deck`
   * tiles wide, ride a circle `radius` tiles round the hub at pixel
   * (`col` * TILE, `row` * TILE), one turn every `period` ticks, rising on
   * the east side. `look` says whether it is drawn as sails or a gear.
   */
  millWheels?: {
    col: number
    row: number
    radius: number
    count: number
    period: number
    deck: number
    look: 'sail' | 'gear'
  }[]
  /**
   * Updrafts (inclusive tile rectangles): a heroine gliding on the Bellows
   * Glider or the Sailwing (jump held) inside one is lifted instead of
   * sinking, and the Bellows Glider's gauge refills there.
   */
  updrafts?: { from: number; to: number; top: number; bottom: number }[]
  /** A pipe entrance which unlocks between beats, not on the beat. */
  offbeatDoor?: { col: number; row: number; period: number }
  /**
   * Calliope's pipe organ and three playable keys. `end` is the arena's east
   * wall, which opens onto the rest of the course once the organ is beaten.
   */
  calliope?: { gate: number; end: number; keys: number[]; keyRow: number }
  /**
   * The Weathercock's arena (GEN2-WORLDS.md 5-f Gondola Keep mid-boss): a
   * brass rooster on a pivot stands on the island between two drops. Its
   * tail rattles before every spin, and each spin swings the wind round and
   * blows a gale over the arena (columns `gate` + 1 to `end` - 1) that only
   * Ballast Boots stand against. A Bottled Storm gust that reaches it while
   * its tail rattles jams the pivot, and a stomp then hurts it. The stands at
   * `boots` and `storm` restock whichever of the two she is not wearing.
   * `end` is the arena's east wall, which opens once it is beaten.
   */
  weathercock?: {
    gate: number
    end: number
    island: { from: number; to: number }
    boots: number
    storm: number
  }
  echoWarden?: { gate: number; end: number }
  /**
   * Undercurator Ewer (GEN2-WORLDS.md 8-f mid-boss): his arena from the gate
   * column to its east wall `end`. He bows before each pour; struck once, he
   * plays the seven earlier fortress mid-bosses' tricks in miniature, in
   * order, and the medley ends in a dizzy bow where the last strike lands.
   */
  ewer?: { gate: number; end: number }
  /**
   * Lady Spigot's valve hall (GEN2-WORLDS.md 8-castle): from the gate column
   * to its east wall `end`, on floor row `floor`. Whichever valve hisses is
   * the one she opens; beaten, the wall opens onto the escape.
   */
  spigot?: { gate: number; end: number; floor: number }
  /**
   * A reversing spillway (8-f): its belt spans run as authored for `every`
   * ticks, then the other way for `every` ticks, and so on; for the last
   * `warn` ticks before each reversal amber chevrons point the coming way.
   */
  spillwayFlow?: {
    every: number
    warn: number
    spans: { row: number; from: number; to: number }[]
  }
  gearPress?: { period: number; open: number }
  /** Fruit presses (3-f Pressroom Keep); see FruitPress. */
  presses?: FruitPress[]
  /**
   * Old Pulpjaw's arena (3-f Pressroom Keep mid-boss): he is a living press
   * whose plate, `width` tiles wide, hovers with its underside on row `hover`
   * and slams to the arena floor after drips gather under it. Only the
   * rebound of a springfruit he has pressed carries her up to the release
   * valve on his crown, the one place he can be hurt.
   */
  pulpjaw?: { hover: number; width: number }
  /** Authored piston phase offsets in ticks, keyed by spawn column. */
  pistonPhases?: Record<number, number>
  /** Final dam escape: a rising reservoir and individually linked gates. */
  reservoir?: {
    from: number
    to: number
    startRow: number
    topRow: number
    ticksPerRow: number
    gates: Record<number, number>
  }
  /**
   * A rusted valve (GEN2-WORLDS.md 1-1): the wrench and gusts can't budge
   * it; only a kicked or thrown rivet roller striking it turns it, raising
   * `ledges` (one-way) up to the gutter high road. Its Gear is the stage's
   * secret: exempt from the plain-move gear check, which instead proves it is
   * out of plain reach. Feet rest on row `row + 1`, like any valve tile.
   */
  rustValve?: {
    col: number
    row: number
    ledges: { row: number; from: number; to: number }[]
  }
  /**
   * A flooded valve lock (GEN2-WORLDS.md 2-4 Moonpool Locks secret): a sealed
   * tank of water whose Gear only drains out when its valve wheels are turned
   * in the order listed (X beside each wheel; feet rest on row `row + 1`).
   * The wheels are marked waxing crescent, half and full moon in that order.
   * A wrong wheel shuts them all again. Once drained, the `gate` cells in the
   * tank wall open. A death refills the lock. Its Gear is the stage's secret:
   * exempt from the plain-move gear check, which proves it out of reach.
   */
  valveLock?: {
    valves: { col: number; row: number }[]
    basin: { from: number; to: number; top: number; bottom: number }
    gate: { col: number; from: number; to: number }
  }
  /**
   * A flight of tide locks (GEN2-WORLDS.md 2-4 Moonpool Locks Test): each
   * lock's gate is a sheet of water `gate.col` from `gate.from` to `gate.to`
   * that only its own wheel (X beside it; feet rest on row `row + 1`) opens.
   * Crossing column `start` starts the tide clock; if all three gates are not
   * open within `ticks`, the tide comes in and sweeps her away. The gates are
   * added at load time, so the static reachability checks and the autopilot
   * see the flight open.
   */
  tideLocks?: {
    start: number
    ticks: number
    locks: {
      col: number
      row: number
      gate: { col: number; from: number; to: number }
    }[]
  }
  /**
   * A sea fort's tide (GEN2-WORLDS.md 2-f Barnacle Bulwark): every `period`
   * ticks each basin runs dry (low water), floods from row `bed` up to row
   * `high`, holds, then drains again. Only open cells (or the tide's own
   * water) change, so walls and chambers keep their shape. A runner without a
   * Tidecoat crosses at low water; with one she can swim it at any time. Like
   * the tide locks, the autopilot sees the basins dry.
   */
  fortTide?: {
    period: number
    basins: { from: number; to: number; bed: number; high: number }[]
  }
  /**
   * The downhill finish (GEN2-WORLDS.md 1-1 Test): pumpbugs spawned between
   * columns `from` and `to` lie in wait on a hill crest until she reaches
   * column `wake`, then charge down the wet ramp at her one after another,
   * picking up speed while they are on a slope.
   */
  slopeRush?: { from: number; to: number; wake: number }
  /**
   * One-way ledges only the autopilot sees (3-1 Apricot Slope's spring-hare
   * Test): the attract demo and the clear-time pilot cannot time a hare
   * stomp, so, like the tide locks, they climb a plain staircase instead.
   * Real runs and the static reachability checks never get these ledges.
   */
  pilotLedges?: { row: number; from: number; to: number }[]
  /**
   * The attract demo and the clear-time pilot cannot carry springfruit, so
   * on this stage they find its sluice gates already lifted (3-4's
   * irrigation sluice). Real runs must weigh every scale plate as usual.
   */
  pilotSluiceOpen?: boolean
  /**
   * A hare hutch (3-1 Apricot Slope's Test): spring hares spawned between
   * columns `from` and `to` stay inside them, so a hare chasing her can never
   * wander off or plug the doorway and strand the bounce chain.
   */
  hareHutch?: { from: number; to: number }
  /**
   * Light-shy root curtains (3-2 Rootcellar): each hangs in column `col` from
   * row `top` to row `bottom` as a wall that withdraws while any moss
   * lantern's light reaches one of its cells, and creeps back once the light
   * leaves (never onto her, a fruit or a lantern). The autopilot, which
   * carries no lantern, finds them withdrawn.
   */
  rootCurtains?: { col: number; top: number; bottom: number }[]
  /**
   * Independent scale-plate locks: the plates and sluice cells in columns
   * `from`..`to` form their own lock, which opens while every plate in it is
   * weighed. Plates and sluices outside every lock share the stage's lock
   * (`sluiceOpen`). The autopilot finds every listed lock open.
   */
  plateLocks?: { from: number; to: number }[]
  /**
   * Fragile tiles (`d`) are crumbling roots: they give way after
   * ROOT_CRUMBLE_TICKS underfoot and regrow ROOT_REGROW_TICKS later.
   */
  crumblingRoots?: true
  /**
   * Damp air (3-2's Test): a moss lantern carried within columns
   * `from`..`to` burns down over `ticks`, flickering as it goes, then dims to
   * nothing. Carried out of the stretch, or regrown at home, it relights.
   */
  lanternFlicker?: { from: number; to: number; ticks: number }
  /**
   * A pitch-black alcove (inclusive tile bounds) no light reaches, with a
   * hare at `hare` whose thump carries: heard louder the nearer she stands,
   * and seen as a faint ring through the dark.
   */
  hareAlcove?: {
    hare: { col: number; row: number }
    from: number
    to: number
    top: number
    bottom: number
  }
  /** Two-by-two cider barrels drawn over the blocks at each top-left cell. */
  ciderBarrels?: { col: number; row: number }[]
  wildwater?: WildwaterDef
  /** Connected Hush House rooms; their rising drips identify the forward door. */
  mazeRooms?: readonly MazeRoom[]
  /** Cider House doors ferment whenever a teacup haunt passes through one. */
  fermentDoors?: true
  /**
   * The Curator's Gallery (8-h): the world painted over each maze room's two
   * doors. The room's `drip` side hangs it with its river running downhill;
   * the door that leads on is the painting that matches her save, downhill
   * once she has cleared that world's castle and uphill before.
   */
  galleryWorlds?: readonly number[]
  /**
   * The chipped haunt's one detour per life (3-h Gear): in maze room `room`
   * it first drifts down the pipe hatch at column `hatch`, which only carries
   * her while its trail is fresh, and circles the attic Gear. It gives up and
   * comes back out after `ticks` unless she follows it.
   */
  ciderDetour?: { room: number; hatch: number; ticks: number }
  /** Storm gusts rotate a lighthouse room's lens to illuminate its doors. */
  lighthouseLens?: true
  /** A roof hatch over a lens room that opens on the beam's nth turn. */
  lighthouseHatch?: { room: number; col: number; row: number; turns: number }
  lighthouseStair?: {
    room: number
    ticks: number
    steps: { row: number; from: number; to: number }[]
  }
  /**
   * The Becalmed Inn's windows (GEN2-WORLDS.md 5-h); see InnWindow. With any
   * listed, no wind blows indoors: the Sailwing is dead weight anywhere but
   * inside an open window's draught.
   */
  innWindows?: readonly InnWindow[]
  /** The Hall of Hums' singing haunts, humming doors and quiet floors; see HumHall. */
  humHall?: HumHall
  /** A forced-scroll stretch, in tile columns, with speed in pixels per tick. */
  autoScroll?: { from: number; to: number; speed: number }
  /**
   * A parade of conveyor floats over an open street (GEN2-WORLDS.md 4-1
   * Parade Street). Each float's deck, `w` tiles wide, starts with its left
   * edge at column `col` with its top at row `row`. The whole parade waits
   * until the course's forced scroll begins (or she steps aboard), then rolls
   * east `speed` pixels per tick, slower than the scroll, until it has
   * travelled `travel` tiles. Falling between floats drops her into the
   * street, so she hops forward from float to float to keep up.
   */
  /** A hall whose one-way ledges and reflected exit swap on a turn. */
  beatPlatforms?: { from: number; to: number; period: number }[]
  /** Trampolines in Big Top Rigging cannot launch Ballast Boots. */
  ballastSprings?: true
  mirrorHall?: {
    from: number
    to: number
    floor: number
    ledges: { from: number; to: number; row: number }[]
  }
  paradeFloats?: {
    row: number
    speed: number
    travel: number
    decks: { col: number; w: number }[]
    bandstand?: number
    /** Float indices with optional reward compartments beneath their decks. */
    interiors?: number[]
    golems?: { float: number; offset: number }[]
    /** Brass ledges fixed to the balloon float, in deck-local pixels. */
    balloon?: {
      float: number
      steps: { x: number; rise: number; w: number }[]
      gear: { x: number; rise: number }
    }
    /**
     * A stilt-walker striding down the street with the parade, its head a
     * small perch `rise` pixels above the decks and `x` pixels from the left
     * edge of float `float` (negative: over the hop just behind it). A
     * well-timed hop off the head reaches the balloon Gear without the brass.
     */
    stiltWalker?: { float: number; x: number; rise: number; w: number }
  }
  /**
   * Fairground high-strikers: a Ballast Boots landing on the pad (`row` is the
   * solid row underfoot) sends the puck up to ring the bell. A striker with
   * `reveal` raises that ledge row once rung.
   */
  strikers?: {
    pad: { from: number; to: number; row: number }
    bell: { col: number; row: number }
    reveal?: { from: number; to: number; row: number }
  }[]
  /**
   * Fairground seesaws: a plank of one-way boards `arm` tiles either side of
   * the fulcrum column `pivot`. The `down` end's boards sit on tile row
   * `row`, the other end's `lift` rows higher. A heavy landing on the raised
   * end (Ballast Boots, or a tossed gasket golem coming back down) flips the
   * plank and launches whatever stands on the other end.
   */
  seesaws?: {
    pivot: number
    arm: number
    row: number
    lift: number
    down: 'left' | 'right'
  }[]
  /** Optional solid steps powered by a cleared Valve Chapel. */
  switchBlocks?: { chapel: string; row: number; from: number; to: number }[]
  chapelCache?: true
  fireflies?: {
    col: number
    row: number
    count: 1 | 3 | 4
    blue?: true
    /**
     * Cells the swarm flits on to, in order, each time she comes within
     * three tiles of where it hovers (3-3's blue firefly leads to a secret).
     */
    trail?: { col: number; row: number }[]
  }[]
  /**
   * Ziplines: a cable from `from` down to `to` (tile cells, where her hands
   * hold). Walking or jumping into the handle at `from` hooks her on; she
   * slides along it, speeding up downhill, and lets go at `to` or on A.
   */
  ziplines?: {
    from: { col: number; row: number }
    to: { col: number; row: number }
  }[]
  /**
   * Ropeway Home cable cars: a three-tile deck (its left column and the row
   * she stands on) that shuttles from `from` to `to` and back for ever,
   * easing through `travel` ticks each way and waiting `dwell` ticks at each
   * dock. `phase` offsets its schedule.
   */
  cableCars?: {
    from: { col: number; row: number }
    to: { col: number; row: number }
    travel: number
    dwell: number
    phase?: number
    /** Cables Snap Loose: this car's cable whips free while Wildwater lasts. */
    snaps?: boolean
  }[]
  /**
   * Ropeway Home haul cables: one-way spans along `row` from `from` to `to`
   * that she can run along, drawn as a slack cable instead of brass ledges.
   */
  cableWalks?: { row: number; from: number; to: number }[]
  /**
   * Ropeway Home's Test: while she is between columns `from` and `to`, an
   * umbrella mite floats down from the top of the view every `period` ticks,
   * `offsets` tiles (in turn) from her column, with at most `max` aloft.
   * Each drifts toward her unless `drift` sets its way (1 east, -1 west).
   */
  miteRain?: {
    from: number
    to: number
    period: number
    offsets: readonly number[]
    max: number
    drift?: 1 | -1
  }
  /** Unlit: only the heroine and moss lanterns cast light. */
  dark?: boolean
  /**
   * Unlit only inside these tile rectangles (inclusive): the screen goes dark
   * while the heroine is in one, as in Windfall Ridge's lantern tunnels.
   */
  darkZones?: { from: number; to: number; top: number; bottom: number }[]
  /** Moss lanterns fixed to tunnel walls: each lights the dark around it. */
  mossSconces?: { col: number; row: number }[]
  /**
   * Lightning rods (GEN2-WORLDS.md 5-4 Lightning Rod Run). Each stands on the
   * floor whose top is row `row` at column `col`. Every `period` ticks
   * (offset by `phase`) it hums for a moment, the telegraph, then takes a
   * strike that fills the air of its storey near the rod. Ballast Boots draw
   * the strike to a heroine from much further away.
   */
  lightningRods?: { col: number; row: number; period: number; phase: number }[]
  /**
   * Echo bells (GEN2-WORLDS.md 6-f Quartz Keep's echo corridor Test). Each
   * hangs over column `col` above the floor whose top is row `row`. Every
   * `period` ticks (offset by `phase`) it tilts for a moment, the telegraph,
   * then rings: a shockwave runs each way along the floor from the bell and
   * dies at the walls of its chamber, columns `from` to `to`. Each ring takes
   * the next height of `peal` in turn: `high` is ducked, `low` is jumped.
   */
  echoBells?: {
    col: number
    row: number
    period: number
    phase: number
    peal: readonly ('high' | 'low')[]
    from: number
    to: number
  }[]
  /**
   * Wind rooms (GEN2-WORLDS.md 5-f Gondola Keep): the wind blows over the
   * columns `from` to `to` toward `dir` (east 1, west -1). It gusts for half
   * of every cycle like a wind corridor, or blows `steady` all the time;
   * `gust` overrides the push (pixels a tick) of an ordinary gust.
   */
  windRooms?: {
    from: number
    to: number
    dir: 1 | -1
    gust?: number
    steady?: true
  }[]
  /** Rain blows across the screen. */
  storm?: true
  snow?: boolean
  /** Optional zero-gravity jetpack course, never applied to campaign stages. */
  space?: boolean
}

// The courtyard's six landscaped stretches connect the original gutter
// route to the downhill pumpbug finish. Each has a recoverable lower road
// and a different combination of banks, jumps, hazards and token routes.
export const RAINY_GARDEN_START = 268
const RAINY_GARDEN_WIDTH = 156
const RAINY_GARDENS = [
  { floors: [21, 19, 19, 20, 21], ramps: [1, 3, 4], foes: [66], vent: 0 },
  { floors: [21, 21, 18, 18, 21], ramps: [2, 4], foes: [18, 96], vent: 0 },
  { floors: [21, 18, 20, 17, 21], ramps: [2, 4], foes: [69], vent: 112 },
  {
    floors: [21, 20, 17, 19, 21],
    ramps: [1, 2, 3, 4],
    foes: [12, 74],
    vent: 0,
  },
  { floors: [21, 19, 21, 18, 21], ramps: [1, 2, 4], foes: [72], vent: 119 },
  { floors: [21, 18, 18, 20, 21], ramps: [2, 3, 4], foes: [70], vent: 0 },
] as const
export const RAINY_GARDEN_LENGTH = RAINY_GARDENS.length * RAINY_GARDEN_WIDTH

function rainyGardenRow(row: number): string {
  return Array.from({ length: RAINY_GARDEN_LENGTH }, (_, index) => {
    const gardenIndex = Math.floor(index / RAINY_GARDEN_WIDTH)
    const garden = RAINY_GARDENS[gardenIndex]!
    const local = index % RAINY_GARDEN_WIDTH
    const step = Math.min(4, Math.floor(local / 30))
    let floor: number = garden.floors[step]!
    const previous = garden.floors[Math.max(0, step - 1)]!
    const delta = floor - previous
    const transition = local - step * 30
    if (
      step > 0 &&
      (garden.ramps as readonly number[]).includes(step) &&
      transition < Math.abs(delta)
    ) {
      floor = delta < 0 ? previous - transition - 1 : previous + transition
      if (row === floor) return delta < 0 ? '/' : '\\'
    }
    if (row >= floor) return '#'
    if (row === floor - 1) {
      if ([1, 3, 5].includes(gardenIndex) && local === 138) return 'K'
      if ((garden.foes as readonly number[]).includes(local)) return 'p'
      if (garden.vent === local && local > 0) return '^'
      if (local > 9 && local < 145 && (local + gardenIndex * 3) % 13 === 0)
        return 'o'
    }
    // Elevated garden walls and optional token routes are clear of the
    // lower-road transitions, leaving enough room to land below them.
    for (const offset of [12, 78]) {
      const base = garden.floors[Math.floor(offset / 30)]!
      if (local >= offset && local <= offset + 6) {
        if (row === base - 5) return '='
        if (row === base - 6 && local % 2 === 0) return 'o'
      }
    }
    return '.'
  }).join('')
}

// Six growing houses: irrigated lower paths and optional moving decks.
export const COPPER_HOUSE_START = 270
const COPPER_HOUSE_WIDTH = 156
const COPPER_HOUSES = [
  { floors: [14, 12, 14, 16, 14], ramps: [1, 2, 3], deck: 'P', foe: 70 },
  { floors: [14, 16, 13, 13, 14], ramps: [1, 3, 4], deck: 'L', foe: 98 },
  { floors: [14, 13, 11, 14, 14], ramps: [1, 2, 3], deck: 'P', foe: 65 },
  { floors: [14, 15, 12, 15, 14], ramps: [1, 3, 4], deck: 'P', foe: 105 },
  { floors: [14, 12, 14, 12, 14], ramps: [1, 2, 4], deck: 'L', foe: 70 },
  { floors: [14, 16, 14, 11, 14], ramps: [1, 2, 4], deck: 'P', foe: 65 },
] as const
export const COPPER_HOUSE_LENGTH = COPPER_HOUSES.length * COPPER_HOUSE_WIDTH

function copperHouseRow(row: number): string {
  return Array.from({ length: COPPER_HOUSE_LENGTH }, (_, index) => {
    const houseIndex = Math.floor(index / COPPER_HOUSE_WIDTH)
    const house = COPPER_HOUSES[houseIndex]!
    const local = index % COPPER_HOUSE_WIDTH
    const step = Math.min(4, Math.floor(local / 30))
    let floor: number = house.floors[step]!
    const previous = house.floors[Math.max(0, step - 1)]!
    const delta = floor - previous
    const transition = local - step * 30
    if (
      step > 0 &&
      (house.ramps as readonly number[]).includes(step) &&
      transition < Math.abs(delta)
    ) {
      floor = delta < 0 ? previous - transition - 1 : previous + transition
      if (row === floor) return delta < 0 ? '/' : '\\'
    }
    if (row >= floor) return '#'
    if (row === floor - 1) {
      if ([1, 3, 5].includes(houseIndex) && local === 140) return 'K'
      if (local === house.foe) return 'p'
      if (houseIndex % 2 === 1 && local === 42) return '^'
      if (local > 8 && local < 145 && (local + houseIndex * 5) % 13 === 0)
        return 'o'
    }
    if (local === 15 && row === 10) return house.deck
    if (local >= 20 && local <= 25) {
      if (row === 9) return '='
      if (row === 8 && local % 2 === 0) return 'o'
    }
    if (local >= 82 && local <= 88) {
      const base = house.floors[2]
      if (row === base - 4) return '='
      if (row === base - 5 && local % 2 === 0) return 'o'
    }
    return '.'
  }).join('')
}

// Mandatory meter-works expedition, between the dial and final descent.
// Each sector changes the movement problem rather than extending one corridor.
export const METER_WORKS_START = 330
const METER_SECTOR_WIDTH = 200
export const METER_WORKS_LENGTH = 9 * METER_SECTOR_WIDTH
export const METER_RAIL = {
  from: METER_WORKS_START + 410,
  to: METER_WORKS_START + 585,
  speed: 2,
}

function meterWorksRow(row: number): string {
  return Array.from({ length: METER_WORKS_LENGTH }, (_, index) => {
    const sector = Math.floor(index / METER_SECTOR_WIDTH)
    const col = index % METER_SECTOR_WIDTH
    let floor = 14
    let belt = '#'
    let ramp = ''
    // Intake: counterflow and forward belts, with low inspection beams.
    if (sector === 0) {
      if ((col >= 20 && col < 48) || (col >= 104 && col < 132)) belt = '<'
      if ((col >= 58 && col < 88) || (col >= 148 && col < 174)) belt = '>'
      if (row === 12 && ((col >= 34 && col < 44) || (col >= 113 && col < 123)))
        return 'B'
    }
    // Sump: descend beneath the intake and climb back to the dial level.
    if (sector === 1) {
      if (col >= 28 && col < 33) {
        floor = 14 + col - 28
        ramp = '\\'
      } else if (col >= 33 && col < 154) floor = 19
      else if (col >= 154 && col < 159) {
        floor = 18 - (col - 154)
        ramp = '/'
      }
      if (col === 65 && row === 15) return 'L'
      if (col === 124 && row === 15) return 'L'
      if (col >= 85 && col < 98 && row === 15) return '='
      if (col >= 87 && col < 97 && row === 14 && col % 2 === 1) return 'o'
    }
    // Governor: the camera advances through a timing corridor. The
    // floor stays recoverable and the belts assist rather than trap her.
    if (sector === 2) {
      if (col >= 42 && col < 44) {
        floor = 13 - (col - 42)
        ramp = '/'
      } else if (col >= 44 && col < 106) floor = 12
      else if (col >= 106 && col < 108) {
        floor = 12 + col - 106
        ramp = '\\'
      }
      if (col >= 65 && col < 92) belt = '>'
      if (col >= 132 && col < 153 && row === 10) return '='
    }
    // Pressure gallery: alternating high and low routes, with powered
    // maintenance decks and steam vents before the existing roller descent.
    if (sector === 3) {
      if (col >= 30 && col < 33) {
        floor = 13 - (col - 30)
        ramp = '/'
      } else if (col >= 33 && col < 76) floor = 11
      else if (col >= 76 && col < 79) {
        floor = 11 + col - 76
        ramp = '\\'
      }
      if (col === 101 && row === 9) return 'P'
      if (col === 146 && row === 9) return 'L'
      if (row === 9 && ((col >= 111 && col < 120) || (col >= 159 && col < 170)))
        return '='
      if (row === floor - 1 && (col === 53 || col === 181)) return '^'
    }
    // Exhaust ducts: pulsing headwinds change jump timing. Sheltered
    // pockets between ducts let the player recover without a countdown.
    if (sector === 4) {
      if (col >= 23 && col < 53 && row === 9) return '~'
      if (col >= 81 && col < 113 && row === 9) return '~'
      if (col >= 143 && col < 175 && row === 9) return '~'
      if (col >= 35 && col < 45 && row === 10) return '='
      if (col >= 93 && col < 103 && row === 10) return '='
      if (col >= 155 && col < 165 && row === 10) return '='
      if (row === 13 && (col === 17 || col === 75 || col === 137)) return 's'
    }
    // Surge chambers: spring-assisted high roads, with a low route for
    // players who miss the launch. Slopes change the landing elevation.
    if (sector === 5) {
      if (col >= 42 && col < 46) {
        floor = 13 - (col - 42)
        ramp = '/'
      } else if (col >= 46 && col < 92) floor = 10
      else if (col >= 92 && col < 96) {
        floor = 10 + col - 92
        ramp = '\\'
      }
      if (row === 13 && (col === 20 || col === 116 || col === 158)) return 's'
      if (row === 8 && ((col >= 27 && col < 36) || (col >= 123 && col < 135)))
        return '='
      if (row === 7 && ((col >= 28 && col < 35) || (col >= 124 && col < 134)))
        return col % 2 === 0 ? 'o' : '.'
      if (col === 173 && row === 13) return 'p'
    }
    // Settling tanks: step off the high road and commit to low troughs;
    // moving decks and short ramps offer different recovery lines.
    if (sector === 6) {
      for (const entry of [22, 83, 144]) {
        const local = col - entry
        if (local >= 0 && local < 4) {
          floor = 14 + local
          ramp = '\\'
        } else if (local >= 4 && local < 24) floor = 18
        else if (local >= 24 && local < 28) {
          floor = 17 - (local - 24)
          ramp = '/'
        }
        if (local === 12 && row === 12) return 'L'
        if (local >= 15 && local < 21 && row === 14) return '='
      }
    }
    // Compression tunnels: switch from upright running to crouch
    // traversal, then emerge into open fighting pockets.
    if (sector === 7) {
      if (
        row === 12 &&
        ((col >= 24 && col < 39) ||
          (col >= 83 && col < 98) ||
          (col >= 142 && col < 157))
      )
        return 'B'
      if (col >= 17 && col < 46) belt = '>'
      // The reverse belt slows the approach, not the crawl itself:
      // crawling against it would pin the player under the tunnel roof.
      if (col >= 66 && col < 83) belt = '<'
      if (col >= 135 && col < 164) belt = '>'
      if (row === 13 && (col === 61 || col === 123 || col === 178)) return 'p'
    }
    // Discharge race: return to open running, alternate belt direction
    // and descending ramps, and give the player a checkpoint before the
    // original moving-step roller finale.
    if (sector === 8) {
      if (col >= 30 && col < 34) {
        floor = 14 + col - 30
        ramp = '\\'
      } else if (col >= 34 && col < 96) floor = 18
      else if (col >= 96 && col < 100) {
        floor = 17 - (col - 96)
        ramp = '/'
      }
      if ((col >= 42 && col < 74) || (col >= 143 && col < 166)) belt = '>'
      if (col >= 112 && col < 136) belt = '<'
      if (col === 61 && row === 14) return 'L'
      if (row === floor - 1 && (col === 105 || col === 175)) return '^'
      if (col === 182 && row === 13) return '+'
    }
    if (row === floor && ramp) return ramp
    if (row === floor) return belt
    if (row > floor) return '#'
    if (row === floor - 1) {
      if (col === 190 && sector !== 2) return 'K'
      if (col > 7 && col < 186 && col % 13 === 0) return 'o'
    }
    return '.'
  }).join('')
}

// The castle approach climbs through seven pressure systems before the
// original arena. Every section returns to the same landing elevation,
// making checkpoint respawns and the original Tower Tilt room independent.
export const PUMP_TOWER_START = 330
const PUMP_TOWER_SECTOR_WIDTH = 200
export const PUMP_TOWER_LENGTH = 7 * PUMP_TOWER_SECTOR_WIDTH
export const PUMP_TOWER_RAIL = {
  from: PUMP_TOWER_START + 1010,
  to: PUMP_TOWER_START + 1185,
  speed: 2.1,
}

const TOWER_LANDINGS = [
  { floors: [14, 11, 8, 10, 14], ramps: [1, 2, 3, 4] },
  { floors: [14, 14, 14, 14, 14], ramps: [] },
  { floors: [14, 10, 7, 10, 14], ramps: [1, 2, 3, 4] },
  { floors: [14, 17, 19, 17, 14], ramps: [1, 2, 3, 4] },
  { floors: [14, 11, 11, 13, 14], ramps: [1, 2, 3, 4] },
  { floors: [14, 12, 12, 15, 14], ramps: [1, 2, 3, 4] },
  { floors: [14, 11, 14, 17, 14], ramps: [1, 2, 3, 4] },
] as const

function pumpTowerRow(row: number): string {
  return Array.from({ length: PUMP_TOWER_LENGTH }, (_, index) => {
    const sector = Math.floor(index / PUMP_TOWER_SECTOR_WIDTH)
    const col = index % PUMP_TOWER_SECTOR_WIDTH
    const landings = TOWER_LANDINGS[sector]!
    const step = Math.min(4, Math.floor(col / 40))
    let floor: number = landings.floors[step]!
    const previous = landings.floors[Math.max(0, step - 1)]!
    const delta = floor - previous
    const transition = col - step * 40
    let ramp = ''
    if (
      step > 0 &&
      (landings.ramps as readonly number[]).includes(step) &&
      transition < Math.abs(delta)
    ) {
      floor = delta < 0 ? previous - transition - 1 : previous + transition
      ramp = delta < 0 ? '/' : '\\'
    }
    let belt = '#'
    // Boiler staircase: climb seven tile rows, with pressure vents and
    // moving inspection platforms above the main stairs.
    if (sector === 0) {
      if (col === 18 && row === 10) return 'P'
      if (col === 114 && row === 4) return 'L'
      if (row === floor - 1 && (col === 62 || col === 145)) return '^'
    }
    // Inspection ducts: duck beneath low beams, then cross moving belts
    // in the open maintenance pockets.
    if (sector === 1) {
      if (row === 12 && ((col >= 24 && col < 39) || (col >= 94 && col < 109)))
        return 'B'
      if (col >= 16 && col < 46) belt = '<'
      if (col >= 85 && col < 120) belt = '>'
      if (row === 13 && (col === 65 || col === 149)) return 'p'
    }
    // The exterior face: climb to the highest landing. Gusts are confined
    // to exposed stretches, not the enclosed approach or the arena.
    if (sector === 2) {
      if (row === 2 && ((col >= 20 && col < 34) || (col >= 98 && col < 114)))
        return '~'
      if (col === 59 && row === 5) return 'P'
      if (row === 4 && col >= 85 && col < 93) return '='
      if (row === 3 && col >= 86 && col < 92 && col % 2 === 0) return 'o'
    }
    // Condenser descent: a deep trough with lift-assisted high lines,
    // followed by a ramp ascent out of the condensate.
    if (sector === 3) {
      if (row === 13 && (col === 63 || col === 103)) return 'L'
      if (row === 14 && col >= 78 && col < 94) return '='
      if (row === floor - 1 && (col === 75 || col === 145)) return 'p'
    }
    // Flywheel gallery: launch from springs, ride pistons, or take the
    // lower bank; keep the landings clear of the moving decks.
    if (sector === 4) {
      if (col === 17 && row === 13) return 's'
      if (col === 67 && row === 7) return 'P'
      if (col === 105 && row === 7) return 'L'
      if (row === 8 && col >= 29 && col < 36) return '='
      if (row === 7 && col >= 30 && col < 35 && col % 2 === 0) return 'o'
      if (row === floor - 1 && col === 151) return '^'
    }
    // Emergency exhaust: a forced camera rail replaces the deliberate
    // exploration pace. Forward belts help escape, while ramps and vent
    // timing break up the sprint.
    if (sector === 5) {
      if ((col >= 19 && col < 35) || (col >= 91 && col < 114)) belt = '>'
      if (row === floor - 1 && (col === 68 || col === 152)) return '^'
      if (row === 8 && col >= 82 && col < 90) return '='
    }
    // Final landings: a last rise and fall, heart and checkpoint before
    // the untouched boss approach. No forced scrolling inside the arena.
    if (sector === 6) {
      if (col === 17 && row === 10) return 'P'
      if (col === 132 && row === 13) return 'L'
      if (row === floor - 1 && (col === 66 || col === 118)) return 'p'
      if (col === 180 && row === 13) return '+'
    }
    if (row === floor && ramp) return ramp
    if (row === floor) return belt
    if (row > floor) return '#'
    if (row === floor - 1) {
      if ([0, 2, 4, 6].includes(sector) && col === 190) return 'K'
      if (col > 8 && col < 185 && (col + sector * 3) % 13 === 0) return 'o'
    }
    return '.'
  }).join('')
}

export const WORLD_ONE: StageDef[] = [
  {
    code: '1-1',
    name: 'Rainy Courtyard',
    wildwater: {
      name: 'Rain Stands Still',
      tap: { col: 29, row: 8 },
      pearl: { col: 35, row: 3 },
      steps: [
        { row: 18, from: 6, to: 9 },
        { row: 15, from: 9, to: 12 },
        { row: 12, from: 12, to: 15 },
        { row: 9, from: 15, to: 18 },
        { row: 6, from: 18, to: 21 },
        { row: 3, from: 21, to: 23 },
      ],
    },
    // The secret: the gutter ledges lie folded until a kicked rivet roller
    // slams the rusted valve against the plateau wall.
    rustValve: {
      col: 123,
      row: 18,
      ledges: [
        { row: 13, from: 115, to: 117 },
        { row: 10, from: 119, to: 121 },
      ],
    },
    // The Test: a wet hill before the goal. Three pumpbugs wait on the crest
    // and rush down the climb at her, faster the further they slide.
    slopeRush: {
      from: 288 + RAINY_GARDEN_LENGTH,
      to: 293 + RAINY_GARDEN_LENGTH,
      wake: 272 + RAINY_GARDEN_LENGTH,
    },
    switchBlocks: [
      { chapel: '1-c', row: 18, from: 10, to: 13 },
      { chapel: '1-c', row: 15, from: 19, to: 23 },
    ],
    rows: [
      '..................................................................................................................................................................................................................................................................................................................................',
      '..................................................................................................................................................................................................................................................................................................................................',
      '..................................................................................................................................................................................................................................................................................................................................',
      '........................BBBBBBBBBBBBBBBBBBBB......................................................................................................................................................................................................................................................................................',
      '........................B..................B......................................................................................................................................................................................................................................................................................',
      '........................B..................B......................................................................................................................................................................................................................................................................................',
      '........................B..................B............................................................................*.........................................................................................................................................................................................................',
      '........................B.....o.o.o...1....B......................................................................................................................................................................................................................................................................................',
      '........................B##E###############B......................................................................................................................................................................................................................................................................................',
      '........................BBBBBBBBBBBBBBBBBBBB......................................................................................................................................................................................................................................................................................',
      '........................................................................................................................................ooo......................................................................................................................................................oooo.............................',
      '...........................................................ooo.....................................................ooo.........................................ooo..ooo...........................................................................................................................................................',
      '...........................................................................................oooo..................................................................................................................................................................................................p.p.p............................',
      '..........................................................=====.......................................................................##########...........oo..BBB..BBB......................................................................................................................../######\\...........................',
      '................BBB.......................................................................######......................................##########.................................#######....................................................................................................../########\\..........................',
      '................BBB....................................ooooooooooo........................######.................................#######################...BB.............##############.............................................................................oooo..................../##########\\.........................',
      '................BBB.......................................................................######...............===...............#######################..................###################.................................................oooo........................................../############\\........................',
      '................BBB...................................BBBBBBBBBBBBB...................====######............................############################..................###################........................ooo..ooo........................................====................../##############\\.......................',
      '................BBB...............................===.....................................######............r...............############################..................#######################............................................######......................................./################\\......................',
      '................BBB...................#######...............p................K............######........################################################..................#######################...............oo...BBB..BBB................######....................................../##################\\.....................',
      '..@...../\\......ooo................^..##################################################################################################################..................#######################.p.......................................############........................!........./####################\\...............G....',
      '#####D##################################################################################################################################################..................####################################..BB.............###################################################################################################',
      '########################################################################################################################################################..................####################################.................###################################################################################################',
      '########################################################################################################################################################..................####################################.................###################################################################################################',
    ].map(
      (line, row) =>
        line.slice(0, RAINY_GARDEN_START) +
        rainyGardenRow(row) +
        line.slice(RAINY_GARDEN_START),
    ),
  },
  {
    code: '1-2',
    name: 'Copper Greenhouses',
    pistonPhases: {
      ...Object.fromEntries(
        COPPER_HOUSES.flatMap((house, index) =>
          house.deck === 'P'
            ? [
                [
                  COPPER_HOUSE_START + index * COPPER_HOUSE_WIDTH + 15,
                  (index * 73) % 220,
                ],
              ]
            : [],
        ),
      ),
      [303 + COPPER_HOUSE_LENGTH]: 0,
      [307 + COPPER_HOUSE_LENGTH]: 73,
      [313 + COPPER_HOUSE_LENGTH]: 147,
    },
    wildwater: {
      name: 'Overgrowth',
      tap: { col: 32, row: 5 },
      pearl: { col: 19, row: 3 },
      steps: [{ row: 18, from: 6, to: 9 }],
      bloomPistons: true,
    },
    switchBlocks: [{ chapel: '1-c', row: 17, from: 7, to: 11 }],
    rows: [
      '...............................................................................................................................................................................................................................................................................................................................................................',
      '......g....................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB......BBBBBBBBBBBBBBBBB.............................................................................................................................................................................................................................................................................',
      '......g....................B.......................o......B......B...............B...................................................................................................oooo......................................................................................................................................................................',
      '......g............P.......B..............................B......B...............B.............................................................................................................................................................................................................................................................................',
      '......g....................B......3.o.o....c..............B......B.E######|......B....................................................................................*..............====........................................................................oooooo........................................................................................',
      '......g....................B##E###########################B......B........|......B...................................................................................===.......................................................................................................................................................................................',
      '......g....................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB......B........|......B...............................................................................ooo............................................oooo............................................########...................oooo................................................................',
      '......g.......................................oooo...............B........|......B.................................................................................................oooooooooo...................................................................########.......................................................................................',
      '......g.......P..................................................B........|......B...............................................................................===..............BBBBBBBBBBBB.................######...........................................########..................######...............................................................',
      '......g.......................................====...............B........|......B.............................................................................................==..............................######...........................................########..................######...............................................................',
      '......g..........................................................B........|......B.....................................oooo............................................................p.......................######.................oooo......................########..................######...............................................................',
      '......g...................................[......................B........|..o.o.B............................................................ooo............===...............BBBBBBBBBBBBBBB.............====######...........................................########..............====######..............oo..ooo...ooo....................................',
      '......g................................|..[.oooooooooo...........BBBBBBBBBBBBBBBBB....................................######...............................................===.................................######.................====......................########..................######...............................................................',
      '......g................................|..[BBBBBBBBBBBB..........BBBBBBBBBBBBBBBBB....................................######............................................+.............p........................######........................................s..########..................######...............P...P.....P.....................................',
      '......g................................|==[.........................................oooo..............................######...............##################################################################################.......................########################################################.................#######...........................',
      '......g...P............................|..[.....p.................................................................====######............#####################################################################################..................!....########################################################.................###########.......................',
      '......g................................|BB[BBBBBBBBBBBB.............................====..............................######........########################################################################################################################################################################.................###########.......................',
      '......g.............................===|.................................................................K............######........########################################################################################################################################################################.................###########.......................',
      '......g............................0...|.......p..................................................##########################################################################################################################################################################################################.................###############...................',
      '......g........................##################################............................!....##########################################################################################################################################################################################################.................###############...................',
      '..@.v.g........................##################################..r.......#################################################################################################################################################################################################################################.................###############..............G....',
      '#########D##D###############################################################################################################################################################################################################################################################################################.................##################################',
      '############################################################################################################################################################################################################################################################################################################.^...^....^....^.##################################',
      '###############################################################################################################################################################################################################################################################################################################################################################',
    ].map(
      (line, row) =>
        line.slice(0, COPPER_HOUSE_START) +
        copperHouseRow(row) +
        line.slice(COPPER_HOUSE_START),
    ),
  },
  {
    code: '1-3',
    name: 'Buried Meter',
    wildwater: {
      name: 'Meter Runs Backward',
      tap: { col: 40, row: 4 },
      pearl: { col: 2, row: 9 },
      steps: [
        { row: 18, from: 8, to: 11 },
        { row: 15, from: 10, to: 13 },
        { row: 9, from: 2, to: 5 },
      ],
      reverseLifts: true,
    },
    secretExit: { col: 165, row: 6 },
    secretWheel: { col: 55, row: 8 },
    autoScroll: METER_RAIL,
    // The final meter descent: shifting maintenance steps above a long ramp.
    // Rollers approach uphill underneath the platforms, so the high line is safer.
    rows: [
      '....................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.....................................BBBBBBBBBBBBBBBBBBBBBB..................................................................................................................................BBBBBBBBBBBBBBBB.......................................................................................................................................................................................................................',
      '.....................................B....................B..................................................................................................................................B..........BB..B.......................................................................................................................................................................................................................',
      '.....................................B....................B..................................................................................................................................B..........BB..B.......................................................................................................................................................................................................................',
      '.....................................BE######|............B..................................................................................................................................B..........BB..B.......................................................................................................................................................................................................................',
      '.....................................B.......|............B..................................................................................................................................B..........BB..B........................................................................................................ooo............................................................................................................',
      '.....................................B.......|............B.........................................................................................................*........................B..........BB..B.......................................................................................................................................................................................................................',
      '.....................................B.......|............B..............................................ooo...........................oooo........................===.......................B...........oo.B.......................................................................................................=====...........................................................................................................',
      '.....................................B.......|....o..o.0..B....................................................................................................ooo...........................B##E##ww#######B.....oooo.......................................................................................................................oooo...................................................................................',
      '.......................oooo..........B####################B....................BBB......................=====.........................######.................................................B#####ww#######B.................................................................................oooo...............ooooooooooo........................................................................................................',
      '.....................................BBBBBBBBBBBBBBBBBBBBBB....................BBB....................................................######...................===...........................BBBBBBBBBBBBBBBB....######................oooo..................................................................................................====...................................................................................',
      '.......................====....................................................BBB...................ooooooooooo......................######.....................................................................######..........................................oo...ooo......................p................BBBBBBBBBBBBB..................................o..o.................................................................',
      '..........L....................................................................BBB................................................====######.....................................................................######.................r....................................................BBBBBB.........===...................................................L.................................................................',
      '...............................................................................BBB..................BBBBBBBBBBBBB.....................######...............===...............................................====######...............BBBBBB...............ooo...BB...BBB............................p................p...............................!....................o..o.....................................................',
      '.....................oooooooooo................................ooo.............BBB..............===...................................######..................................ooo...ooo...ooo....................######...........................................................#############################################################################\\..............L.....................................................',
      '....................BBBBBBBBBBBB...............................................ooo..........K.............p.............############################.............................................................######.......................r............BBB....................##################################################################################\\..r............................................................',
      '.................==....................................................#####################################################################################################..BBB...BBB...BBB...########################################################...................##############################################################################################\\..............o..o........................................',
      '.........................p....................................##############################################################################################################....................########################################################...................###################################################################################################\\............L........................................',
      '.................BBBBBBBBBBBBBBB...........................#################################################################################################################....................########################################################...................########################################################################################################\\..r.............................................',
      '.............===.......................#######.............#################################################################################################################....................########################################################...................#############################################################################################################\\...........................................',
      '..@.....................p..............#######..r.......####################################################################################################################....................########################################################...................##################################################################################################################\\........o...o.....r.........o....G....',
      '#########D########################D#########################################################################################################################################....................########################################################...................#########################################################################################################################################################',
      '############################################################################################################################################################################....................########################################################...................#########################################################################################################################################################',
      '############################################################################################################################################################################....................########################################################...................#########################################################################################################################################################',
    ].map(
      (line, row) =>
        line.slice(0, METER_WORKS_START) +
        meterWorksRow(row) +
        line.slice(METER_WORKS_START),
    ),
  },
  {
    code: '1-4',
    name: 'The Pump Tower',
    wildwater: {
      name: 'Tower Tilt',
      tap: { col: 34, row: 7 },
      pearl: { col: 17, row: 18 },
      steps: [{ row: 18, from: 14, to: 15 }],
      tilt: {
        ramps: [
          { col: 11, row: 20 },
          { col: 12, row: 19 },
          { col: 13, row: 18 },
        ],
        supports: [{ row: 19, from: 13, to: 15 }],
        roller: { col: 16, row: 18 },
      },
    },
    autoScroll: PUMP_TOWER_RAIL,
    rows: [
      '......................................................................................................................................................................................................................................................................................................................................................................................................................',
      '......................................................................................................................................................................................................................................................................................................................................................................................................................',
      '..........................BBBBBBBBBBBBBBB.............................................................................................................................................................................................................................................................................................................................................................................',
      '..........................B.............B.............................................................................................................................................................................................................................................................................................................................................................................',
      '..........................B.............B.............................................................................................................................................................................................................................................................................................................................................................................',
      '..........................B.............B.............................................................................................................................................................................................................................................................................................................................................................................',
      '..........................B......o..+.o.B.............................................................................................................................................................................................................................................................................ooo.............................................................................................',
      '..........................B#E###########B.........................................................................................................................................*.....................................................................................................................................................................................................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      '..........................BBBBBBBBBBBBBBB........................................................................................................................................===.................................................................................................................................=====...........................................................................................B',
      '..........................................oooo...............................................................................................................................ooo................................................ooo..............................................................................................................oooo................................................................B',
      '..........................................................................................ooo.................................................................................................................................................................................................BBB.................ooooooooooo........................................................................................B',
      '.........................................######..............................................................................................................................===............................BBB................=====....................oooo..................................BBB.................................................r..................................................................B',
      '.........................................######.............................................................................................................................................................BBB...............................................................................BBB................BBBBBBBBBBBBB..................BBBBBB...............................................................B',
      '.........................................######.........................................##########.......K..................................................................................................BBB.............ooooooooooo.................====..................................BBB............===........................................r............................................................B',
      '.....................................====######.........................................#######################..........................................................===................o...............BBB...............................................................................BBB......................p.............#############################...................................................B',
      '...................ooo...................######...............ooo...oo...oo..........##########################.............................................................................c...............BBB............BBBBBBBBBBBBB......................................................BBB.......##########################################################...................................................B',
      '.........................................######......................................##############################.................................................................1.......c...............BBB........===.......................................!............................ooo.......##########################################################...........................===..............===....B',
      '...........................################################...BBB...BB...BB...#####################################.........................ooo..oo...ooo.........##################################........ooo..................p.............###########################..P...P..###################################################################################...............................................B',
      '................###########################################...................########################################............................................########################################################################################################.........###################################################################################...............................................B',
      '................###########################################...................########################################............########..BBB..BB...BBB..###############################################################################################################.........###################################################################################...............................................B',
      '..@.........###############################################...................###########################################.r.......########.................###############################################################################################################.........#######################################################################################............X...................M..........B',
      '#######D###################################################...................############################################################.................###############################################################################################################.........###################################################################################################################################',
      '###########################################################...................############################################################.................###############################################################################################################.........###################################################################################################################################',
      '###########################################################...................############################################################.................###############################################################################################################.........###################################################################################################################################',
    ].map(
      (line, row) =>
        line.slice(0, PUMP_TOWER_START) +
        pumpTowerRow(row) +
        line.slice(PUMP_TOWER_START),
    ),
  },
]

// Keep the original authored wharf landmarks and split the expansion around
// the market, so the companion is still earned midway through the course.
export const WHARF_APPROACH_LENGTH = 480
export const WHARF_CARGO_LENGTH = 480

export function wharfCol(col: number): number {
  return (
    col +
    (col >= 140 ? WHARF_APPROACH_LENGTH : 0) +
    (col >= 300 ? WHARF_CARGO_LENGTH : 0)
  )
}

function wharfExpansionRow(row: number, cargo: boolean): string {
  const length = cargo ? WHARF_CARGO_LENGTH : WHARF_APPROACH_LENGTH
  const base = cargo ? 21 : 16
  return Array.from({ length }, (_, index) => {
    const sector = Math.floor(index / 160)
    const col = index % 160
    let floor = base
    let ramp = ''
    let belt = '#'
    // Dry harbour: rising breakwater, sheltered warehouse and crane bank.
    // Cargo return: lower loading bays, hoists and wind-exposed launch road.
    if (sector !== 1) {
      const depth = cargo ? 4 : sector === 0 ? 3 : 4
      const rise = cargo || sector === 0
      if (col >= 28 && col < 28 + depth) {
        floor = rise ? base - 1 - (col - 28) : base + col - 28
        ramp = rise ? '/' : '\\'
      } else if (col >= 28 + depth && col < 108) {
        floor = base + (rise ? -depth : depth)
      } else if (col >= 108 && col < 108 + depth) {
        floor = rise ? base - depth + col - 108 : base + depth - 1 - (col - 108)
        ramp = rise ? '\\' : '/'
      }
      if (col === 70 && row === floor - 4) return cargo ? 'P' : 'L'
      if (row === floor - 4 && col >= 83 && col < 95) return '='
      if (row === floor - 5 && col >= 84 && col < 95 && col % 2 === 0)
        return 'o'
      if (col === 124 && row === floor - 1) return 'p'
      if (sector === 2 && row === base - 8 && col >= 15 && col < 39) return '~'
    } else if (!cargo) {
      // Inspection sheds: duck on a forward belt, then cross a counterflow
      // stretch in the open before another sheltered beam.
      if (
        row === base - 2 &&
        ((col >= 26 && col < 40) || (col >= 104 && col < 116))
      )
        return 'B'
      if ((col >= 20 && col < 45) || (col >= 98 && col < 122)) belt = '>'
      if (col >= 64 && col < 85) belt = '<'
      if (row === base - 1 && col === 91) return 'p'
    } else {
      // Three short loading slips. Dry players can hop the narrow channels;
      // mounted Gurgle can swim and charge a spout under the floating ledges.
      for (const start of [30, 77, 124]) {
        if (col >= start && col < start + 4) {
          if (row === base - 3 && col === start + 1) return '='
          if (row === base || row === base + 1) return 'w'
          if (row > base + 1) return '#'
          if (row === base - 1) return 'o'
          return '.'
        }
      }
      if (row === base - 1 && (col === 22 || col === 69 || col === 116))
        return 's'
    }
    if (row === floor && ramp) return ramp
    if (row === floor) return belt
    if (row > floor) return '#'
    if (row === floor - 1) {
      if (col === 151) return 'K'
      if (col > 8 && col < 145 && col % 13 === 0) return 'o'
    }
    return '.'
  }).join('')
}

// Four wreck and salvage sectors separate the lagoon from the final raft.
// Keep every original hull, Gear and fleet coordinate fixed; only the east
// dock and the final raft ride move. Each sector returns to deck height.
export const BONEYARD_WRECK_LENGTH = 1120
const BONEYARD_WRECK_START = 260

function boneyardWreckRow(row: number): string {
  return Array.from({ length: BONEYARD_WRECK_LENGTH }, (_, index) => {
    const sector = Math.floor(index / 280)
    const col = index % 280
    const base = 19
    let floor = base
    let ramp = ''
    let deck = '#'
    if (sector === 0 || sector === 2) {
      // Two broken ship decks: climb to the exposed bow, then descend into
      // the sheltered stern. On the second ship, the shape is reversed.
      const rise = sector === 0
      const depth = 3
      for (const start of [24, 150]) {
        if (col >= start && col < start + depth) {
          floor = rise ? base - 1 - (col - start) : base + col - start
          ramp = rise ? '/' : '\\'
        } else if (col >= start + depth && col < start + 89) {
          floor = base + (rise ? -depth : depth)
        } else if (col >= start + 89 && col < start + 89 + depth) {
          floor = rise
            ? base - depth + col - start - 89
            : base + depth - 1 - (col - start - 89)
          ramp = rise ? '\\' : '/'
        }
      }
      if (row === floor - 3 && col % 58 >= 36 && col % 58 < 48) return '='
      if (row === floor - 4 && col % 58 >= 37 && col % 58 < 48 && col % 2 === 0)
        return 'o'
      if (row === floor - 1 && (col === 122 || col === 254)) return 'p'
      if (sector === 0 && row === base - 8 && col >= 45 && col < 75) return '~'
    } else if (sector === 1) {
      // Salvage yard: alternate moving cargo decks and sheltered beams.
      if ((col >= 23 && col < 47) || (col >= 152 && col < 178)) deck = '>'
      if ((col >= 79 && col < 98) || (col >= 211 && col < 230)) deck = '<'
      if (
        row === base - 2 &&
        ((col >= 25 && col < 40) || (col >= 155 && col < 170))
      )
        return 'B'
      for (const start of [60, 132, 200, 248]) {
        if (col >= start && col < start + 3) {
          // Covered salvage slips: a solid timber bridge carries the
          // runner above the flooded hold, even when a belt changes speed.
          if (row === base - 1) return 'o'
          if (row === base) return 'B'
          if (row === base + 1 || row === base + 2) return 'w'
          if (row > base + 2) return '#'
          return '.'
        }
      }
      if (row === base - 1 && (col === 52 || col === 124 || col === 191))
        return 's'
    } else {
      // Rigging yard: a safe lower walkway under suspended sail platforms.
      // Climb the raised dock, descend, then duck through its storage sheds.
      if (col >= 32 && col < 34) {
        floor = base - 1 - (col - 32)
        ramp = '/'
      } else if (col >= 34 && col < 114) {
        floor = base - 2
      } else if (col >= 114 && col < 116) {
        floor = base - 2 + col - 114
        ramp = '\\'
      }
      if (row === floor - 4 && (col === 51 || col === 185)) return 'L'
      if (row === floor - 4 && (col === 91 || col === 222)) return 'P'
      if (
        row === floor - 5 &&
        ((col >= 60 && col < 73) || (col >= 194 && col < 208))
      )
        return '='
      if (
        row === floor - 6 &&
        ((col >= 60 && col < 73) || (col >= 194 && col < 208)) &&
        col % 2 === 0
      )
        return 'o'
      if (
        row === base - 2 &&
        ((col >= 138 && col < 150) || (col >= 247 && col < 258))
      )
        return 'B'
    }
    if (row === floor && ramp) return ramp
    if (row === floor) return deck
    if (row > floor) return '#'
    if (row === floor - 1) {
      if (col === 271) return 'K'
      if (col > 8 && col < 268 && col % 15 === 0) return 'o'
    }
    return '.'
  }).join('')
}

// Moonpool's chambers stay west of the expansion. The expedition is a
// chain of ten canal galleries, each returning to the original towpath.
// Mandatory stairs and crawlways are interleaved with optional high routes;
// the final timed flight retains its original eleven-second challenge.
const MOONPOOL_APPROACH_START = 204
const MOONPOOL_GALLERY_WIDTH = 240
export const MOONPOOL_GALLERIES = [
  {
    name: 'Intake terraces',
    floors: [21, 19, 17, 19, 21],
    decks: ['L', 'P'],
    crawl: false,
  },
  {
    name: 'Counterweight hall',
    floors: [21, 21, 19, 19, 21],
    decks: ['P', 'P'],
    crawl: true,
  },
  {
    name: 'Overflow aqueduct',
    floors: [21, 19, 21, 19, 21],
    decks: ['L', 'L'],
    crawl: false,
  },
  {
    name: 'Silt dredger',
    floors: [21, 20, 21, 20, 21],
    decks: ['P', 'L'],
    crawl: true,
  },
  {
    name: 'Moonlit cistern',
    floors: [21, 19, 17, 19, 21],
    decks: ['L', 'L'],
    crawl: false,
  },
  {
    name: 'Chain hoist',
    floors: [21, 19, 19, 21, 21],
    decks: ['P', 'L'],
    crawl: true,
  },
  {
    name: 'Flooded foundations',
    floors: [21, 21, 20, 19, 21],
    decks: ['L', 'P'],
    crawl: false,
  },
  {
    name: 'Inspection gallery',
    floors: [21, 20, 18, 20, 21],
    decks: ['P', 'P'],
    crawl: true,
  },
  {
    name: 'Spillway stairs',
    floors: [21, 19, 17, 19, 21],
    decks: ['P', 'L'],
    crawl: false,
  },
  {
    name: 'Upper lock approach',
    floors: [21, 20, 19, 20, 21],
    decks: ['L', 'P'],
    crawl: true,
  },
] as const
export const MOONPOOL_APPROACH_LENGTH =
  MOONPOOL_GALLERIES.length * MOONPOOL_GALLERY_WIDTH

export function moonpoolCol(col: number): number {
  return col >= MOONPOOL_APPROACH_START ? col + MOONPOOL_APPROACH_LENGTH : col
}

function moonpoolGalleryRow(row: number): string {
  return Array.from({ length: MOONPOOL_APPROACH_LENGTH }, (_, index) => {
    const sector = Math.floor(index / MOONPOOL_GALLERY_WIDTH)
    const col = index % MOONPOOL_GALLERY_WIDTH
    const gallery = MOONPOOL_GALLERIES[sector]!
    const floor = gallery.floors[Math.min(4, Math.floor(col / 48))]!
    if (row >= floor) {
      // Submerged channels have a solid towpath over the water. They must
      // not force the dry runner into a Tidecoat-only route.
      if (sector === 6 && col >= 18 && col < 36 && row === floor + 1) return 'w'
      if (row === floor && sector === 3 && col >= 105 && col < 130) return '>'
      if (row === floor && sector === 5 && col >= 155 && col < 180) return '<'
      return '#'
    }
    if (row === floor - 1) {
      if (col === 230 && sector % 2 === 1) return 'K'
      if (col > 8 && col < 232 && (col + sector * 3) % 13 === 0) return 'o'
    }
    if (gallery.crawl && row === floor - 2 && col >= 65 && col < 81) return 'B'
    for (const [slot, at] of [23, 121].entries()) {
      const deckFloor = gallery.floors[Math.floor(at / 48)]!
      if (col === at && row === deckFloor - 4) return gallery.decks[slot]!
      if (col >= at + 7 && col <= at + 16) {
        if (row === deckFloor - 5) return '='
        if (row === deckFloor - 6 && col % 2 === 0) return 'o'
      }
    }
    return '.'
  }).join('')
}

export const DRYDOCK_APPROACH_START = 400
export const DRYDOCK_DECK_WIDTH = 240
export const DRYDOCK_DECKS = [
  {
    name: 'Slipway stairs',
    floors: [21, 19, 17, 19, 21],
    deck: 'L',
    crawl: false,
    belt: '>',
  },
  {
    name: 'Rivet workshop',
    floors: [21, 20, 19, 20, 21],
    deck: 'P',
    crawl: true,
    belt: '<',
  },
  {
    name: 'Crane gantry',
    floors: [21, 19, 18, 19, 21],
    deck: 'L',
    crawl: false,
    belt: '<',
  },
  {
    name: 'Ballast galleries',
    floors: [21, 21, 19, 20, 21],
    deck: 'P',
    crawl: false,
    belt: '>',
  },
  {
    name: 'Chain locker',
    floors: [21, 20, 21, 19, 21],
    deck: 'P',
    crawl: true,
    belt: '<',
  },
  {
    name: 'Stern scaffolding',
    floors: [21, 19, 17, 19, 21],
    deck: 'L',
    crawl: false,
    belt: '>',
  },
  {
    name: 'Cargo inspection',
    floors: [21, 20, 18, 20, 21],
    deck: 'P',
    crawl: false,
    belt: '<',
  },
  {
    name: 'Captain’s gangway',
    floors: [21, 19, 18, 19, 21],
    deck: 'L',
    crawl: false,
    belt: '>',
  },
] as const
export const DRYDOCK_APPROACH_LENGTH = DRYDOCK_DECKS.length * DRYDOCK_DECK_WIDTH

export function drydockCol(col: number): number {
  return col >= DRYDOCK_APPROACH_START ? col + DRYDOCK_APPROACH_LENGTH : col
}

function drydockApproachRow(row: number): string {
  return Array.from({ length: DRYDOCK_APPROACH_LENGTH }, (_, index) => {
    const sector = Math.floor(index / DRYDOCK_DECK_WIDTH)
    const col = index % DRYDOCK_DECK_WIDTH
    const deck = DRYDOCK_DECKS[sector]!
    const floor = deck.floors[Math.floor(col / 48)]!
    if (row >= floor) {
      if (row === floor && col >= 106 && col < 124) return deck.belt
      return '#'
    }
    if (row === floor - 1) {
      if (col === 230 && (sector === 3 || sector === 7)) return 'K'
      if (col > 8 && col < 232 && (col + sector * 3) % 13 === 0) return 'o'
    }
    if (deck.crawl && row === floor - 2 && col >= 65 && col < 81) return 'B'
    for (const at of [25, 145]) {
      const deckFloor = deck.floors[Math.floor(at / 48)]!
      if (col === at && row === deckFloor - 4) return deck.deck
      if (col >= at + 7 && col <= at + 16) {
        if (row === deckFloor - 5) return '='
        if (row === deckFloor - 6 && col % 2 === 0) return 'o'
      }
    }
    return '.'
  }).join('')
}

export const DRYDOCK_KEEL = {
  entry: { col: 139, row: 19 },
  exit: { col: 146, row: 22 },
  left: 143,
  right: 161,
  roof: 19,
  bottom: 23,
  gear: { col: 157, row: 21 },
} as const

export const DRYDOCK_ROLL = {
  entry: { col: 263, row: 14 },
  exit: { col: 266, row: 22 },
  left: 264,
  right: 274,
  roof: 14,
  bottom: 23,
  tap: { col: 267, row: 22 },
  pearl: { col: 272, row: 16 },
} as const

export const WORLD_TWO: StageDef[] = [
  {
    code: '2-1',
    name: 'Floating Wharves',
    // The first half's currents and bobbing piers are crossed alone; Gurgle
    // hatches from a rain barrel in the fish market on the midpoint plateau,
    // just before its checkpoint, so the second half teaches slurp, spit and
    // the spout hop over open water.
    gurgleBarrel: { col: wharfCol(168), row: 13 },
    // The Gear rides a buoy chain over the far bank, past the wharf pool that
    // charges Gurgle: a spout hop is the only way up to it.
    buoyGear: true,
    // The test: the last channel before the goal is crossed on piers that
    // sink under her while the current shoves her back west, and clockwork
    // minnows leap through the gaps.
    sinkingPiers: {
      row: 21,
      cols: [309, 313, 317, 321].map(wharfCol),
      current: { from: wharfCol(307), to: wharfCol(324), push: -0.6 },
    },
    wildwater: {
      name: 'High Tide',
      // The tap sits on the dry pierhead; the pits and wharves beyond flood
      // into a swim course where the old blocks stand up like crane tops.
      tap: { col: 42, row: 19 },
      pearl: { col: 116, row: 16 },
      // The crane top that holds the Pearl, a leap from the high water.
      steps: [{ row: 16, from: 114, to: 117 }],
      tide: { row: 19, from: 47, to: 124 },
    },
    rows: [
      '...................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................',
      '..............................................................................................................................................................o.....................................oooo...........................................................................................................................................................',
      '.............................................................................................................................................................===...................................................................................................................................................................................................',
      '.........................................................................................................................................................ooo........................................====...........................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................',
      '.........................................................................................................................................................===...........oooo........................................................................................................................................................................................',
      '.......................oooo.......................................................................................................................................................................oooooooooo....................oooo...............................................................................................................................',
      '.......................................................................................................................................................................====......................BBBBBBBBBBBB......................................................................................................................................................',
      '.......................====..........................................................................................................................===......................................==.................................k.................................................................................................................................',
      '......................................................................................................................................................................................................k........................BBBBBB............................*................................oooo.............................................................',
      '......................................................................................................................................ooo.......................................!.............BBBBBBBBBBBBBBB..........................k...........................................................................................................................',
      '.....................oooooooooo...............................................................................................................#######################################.....===.......................#############################........................BBB.....................######............................................................',
      '....................BBBBBBBBBBBB..................oo..........................................................................................#######################################................k..............#BBBBBBBBBBBBBBBBBBBBBBBBBBB#........................BBB.....................######............................................................',
      '.................==....................................ooo..ooo.....................................................................##########################################################D######################B.........................B#........................BBB.....................######............................................................',
      '.........................k........................BB.................................................ooo..oo........................#################################################################################B.........................B#........................BBB.................====######............................................................',
      '.................BBBBBBBBBBBBBBB.......................BBB..BBB.................................ooo............................######################################################################################B....ooo........ooo.......B#.......ooo..............BBB.....................######................oo..oo..oo..o...............................',
      '.............===.......................########..................###########.........................BBB..BB...................######################################################################################B...=====......=====......B#........................BBB.....................######.....................................####...................',
      '..@.....6...............k..............########..................###########....................BBB......................K..#########################################################################################B.......o.o.o.......o.o..+B#........................ooo.......################################..................###########..............G....',
      '#########wwww##################################..................##############....###########.................######################################################################################################B#E#######################B####.....F....#####################################################wwwwwwwwwwwwwwwwww##############################',
      '#########wwww##################################..................##############wwww###########.................######################################################################################################BBBBBBBBBBBBBBBBBBBBBBBBBBB####wwwwwwwwww#####################################################wwwwwwwwwwwwwwwwww##############################',
      '###############################################..................##############wwmw###########.................#####################################################################################################################################wwwwwwwwww#####################################################wwwwmwwwmwwwmwwwmw##############################',
    ].map(
      (line, row) =>
        line.slice(0, 140) +
        wharfExpansionRow(row, false) +
        line.slice(140, 300) +
        wharfExpansionRow(row, true) +
        line.slice(300),
    ),
  },
  {
    code: '2-2',
    name: 'Glassboat Boneyard',
    // The test (GEN2-WORLDS.md 2-3): the last stretch to the goal is open
    // water crossed on a drifting raft while glass gulls dive-bomb her from
    // above. A gull that touches her steals tokens instead of a heart, and
    // drops every one of them when the wrench or a stomp catches it.
    raftRide: {
      row: 21,
      from: 274 + BONEYARD_WRECK_LENGTH,
      to: 339 + BONEYARD_WRECK_LENGTH,
      speed: 0.9,
    },
    // Wildwater (GEN2-WORLDS.md 2-3, "Ghost Fleet Sails"): the Wild Tap sits
    // in the crow's nest. Turned, the wrecks of the boneyard refloat as ghost
    // ships beside the nest and sail east in a ship-to-ship auto-scroll high
    // over the beach; each sinks in turn, and the Pearl hangs over the far
    // end of the flagship's voyage.
    wildwater: {
      name: 'Ghost Fleet Sails',
      tap: { col: 112, row: 7 },
      pearl: { col: 190, row: 1 },
      steps: [],
      fleet: {
        refloat: 90,
        speed: 0.9,
        ships: [
          { col: 118, row: 7, width: 4, sinks: 220 },
          { col: 124, row: 5, width: 4, sinks: 440 },
          { col: 130, row: 7, width: 4, sinks: 660 },
          { col: 136, row: 4, width: 5, sinks: 1100 },
        ],
      },
    },
    // The secret (GEN2-WORLDS.md 2-3): the Golden Gear sits in a wreck's
    // crow's nest high over the lagoon, reached only by throwing the
    // driftwood log into the waterspout and riding it up.
    waterspout: {
      from: 108,
      to: 110,
      surface: 22,
      top: 8,
      log: { col: 100, row: 18 },
      nest: { from: 112, to: 116, row: 7 },
    },
    rows: [
      '.....................................................................................................................................................................................................................................................................................................................................................................',
      '.....................BBBBBBBBBBBBBBBBBBBBBBB......BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB....................................................................................................................................................................................................................................................................',
      '.....................B.....................B......B...............B..............B..............B....................................................................................................................................................................................................................................................................',
      '.....................B.....................B......B...............B..............B..ooo...oo+...B....................................................................................................................................................................................................................................................................',
      '.....................B.....................B......B...............B..............B..===.|.===...B....................................................................................................................................................................................................................................................................',
      '.....................B.....................B......B...............B..............B......|.......B....................................................................................................................................................................................................................................................................',
      '.....................B.....................B......B...............B....oooo......B......|.......B.................*..................................................................................................................................................................................................................................................',
      '.....................B....6..........o.o...B......B...............B...======.....B......|.......B...............=====................................................................................................................................................................................................................................................',
      '.....................B##E####wwwwww########B......B.....................................|.......B....................................................................................................................................................................................................................................................................',
      '.....................B#######wwwwww########B......B.....o.o.o.o.........................|.......B.......................................oooo.........................................................................................................................................................................................................................',
      '.....................B#####################B......B##E##########################################B..........................................................................................................................................................ooo.......................................................................................................',
      '.....................BBBBBBBBBBBBBBBBBBBBBBB......BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.......................................====............................o............................................................................................................................................................................................',
      '.......................................................................................................................................................................===................................................................................=====......................................................................................................',
      '.....................................oooo........................................oooo..............................................................................ooo............................................................................................................................u...........u...........u...........u..............................',
      '................BBB...................................................................................................................oooooooooo................................ooo...........o....................................BBB.................ooooooooooo...................................................................................................',
      '................BBB.................######.......................................====................................................BBBBBBBBBBBB..................===........................c.......#######......................BBB...............................................................................................................................',
      '................BBB.................######........................................................................................==..........................................................c.......#######......................BBB................BBBBBBBBBBBBB.....................................ooo...............ooo...............oo.......................',
      '................BBB.................######................................................................................................k....................................#################################...................BBB............===................................................................................................................',
      '................BBB.............====######................................................!.......K.............ooo...............BBBBBBBBBBBBBBB..............===.............#################################...................BBB......................k.............########...................................................................................',
      '................BBB.................######..............................##############################D##.....................===...........................................####################################...................BBB.......#####################################..........oo....................oo..............oo.................................',
      '..@.............ooo.................######........########..............#################################................................k..................................#########################################..k...........ooo.......#####################################..............................................................................G....',
      '#######D#####################################################....###########################################.....F....############################################################################################################################################################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww#################',
      '#############################################################wwww###########################################wwwwwwwwww############################################################################################################################################################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww#################',
      '#############################################################wwmw###########################################wwwwwwwwww############################################################################################################################################################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww#################',
    ].map(
      (line, row) =>
        line.slice(0, BONEYARD_WRECK_START) +
        boneyardWreckRow(row) +
        line.slice(BONEYARD_WRECK_START),
    ),
  },
  {
    code: '2-3',
    name: 'Moonpool Locks',
    wildwater: {
      name: 'Moonpool Inversion',
      tap: { col: 162, row: 6 },
      pearl: { col: 169, row: 4 },
      steps: [],
      inversion: { from: 164, to: 172, top: 2, bottom: 9, depth: 4 },
    },
    // Secret: the Golden Gear sits at the bottom of a sealed, flooded valve
    // lock on the high road. Crescent, half, then full moon drains it.
    valveLock: {
      valves: [
        { col: 136, row: 9 },
        { col: 139, row: 9 },
        { col: 133, row: 9 },
      ],
      basin: { from: 119, to: 130, top: 4, bottom: 9 },
      gate: { col: 131, from: 8, to: 9 },
    },
    // The test: a flight of three tide locks climbs toward the goal. Each
    // lock's wheel opens only its own gate, clockwork minnows leap from the
    // lock pools, and the tide comes in if the flight is not open in time.
    tideLocks: {
      start: moonpoolCol(315),
      ticks: 660,
      locks: [
        {
          col: moonpoolCol(323),
          row: 20,
          gate: { col: moonpoolCol(325), from: 2, to: 19 },
        },
        {
          col: moonpoolCol(333),
          row: 19,
          gate: { col: moonpoolCol(336), from: 2, to: 18 },
        },
        {
          col: moonpoolCol(345),
          row: 18,
          gate: { col: moonpoolCol(347), from: 2, to: 18 },
        },
      ],
    },
    switchBlocks: [{ chapel: '4-c', row: 21, from: 59, to: 62 }],
    rows: [
      '.............................................................................................................................................................................................................................................................................................................................................................................',
      '..............................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.......BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.....................................BBBBBBBBBBBBBBBBBBBBBBBBBBBB.......................................................................................................................................................................................',
      '..............................B...Z.....................................B.......B...................................B.....................................B..........................B.......................................................................................................................................................................................',
      '..............................B...Z.....................................B.......B...................................B.BBBBBBBBBBBBBB......................B..........................B.......................................................................................................................................................................................',
      '..............................B...Z.....................................B.......B...................................B.BwwwwwwwwwwwwB......................B..........................B.......................................................................................................................................................................................',
      '..............................B...Z.....................................B.......B...................................B.BwwwwwwwwwwwwB......................B......6.............oo....B.......................................................................................................................................................................................',
      '..............................B...Z...........................oo........B.......B...................................B.BwwwwwwwwwwwwB......................B###E#####wwwwwwwww########B.......................................................................................................................................................................................',
      '..............................BoooZ....6..............x._...............B.......B........6..............oo..........B.BwwwwwwwwwwwwB......................B#########wwwwwwwww########B.......................................................................................................................................................................................',
      '..............................B#####E#####wwwwwwww######################B.......B#####E######wwwwwwww###############B.BwwwwwwwwwwwwB......................B#########wwwwwwwww########B.......................................................................................................................................................................................',
      '.......................oooo...B###########wwwwwwww######################B.......B############wwwwwwww###############B.Bww*wwwwwwwwwB..........oooo........B#########wwwwwwwww########B.......................................................................................................................................................................................',
      '..............................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.......BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.BBBBBBBBBBBBBB==========............BBBBBBBBBBBBBBBBBBBBBBBBBBBB.......................................................................................................................................................................................',
      '.......................====...................................................................................................................====...........................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................===...............................................................................................................................................................................',
      '.......................................................................................................................................................................................ooo....................................................oooo..................BBB......................................................................................................',
      '.....................oooooooooo.............................................................................................................oooooooooo..............................................................................................................BBB..................ooo.................................................................................',
      '....................BBBBBBBBBBBB...........................................................................................................BBBBBBBBBBBB................................===....................................................====..................BBB............................................................................ooo.......................',
      '.................==.....................................................................................................................==..........................................................................................................................BBB..........................########...............................ooo..................................',
      '.........................k.................................................................ooo..................................................k........................................................................ooo........................................BBB...............###################.....................ooo............................oo..............',
      '.................BBBBBBBBBBBBBBB......................................................ooo...........................ooooo...............BBBBBBBBBBBBBBB.................o..........===.................................................................!............BBB...............###################.......ooo..........................................................',
      '.............===.......................#######...................................ooo.......BBB......................................===.................................c.......................................ooo..oo..BBB.........#######################........ooo...........#######################.......................................###www###########............',
      '..@.....................k..............#######.k......................................BBB.................K....................................k........................c.....................2..k...................................#########################################....#######################...............K............###www########wmw###########.......G....',
      '##########D################################################....###############...BBB............###D#############.....L.....###################################D#############################################...BBB..BB.......##############################################################################.....F....########www#######wmw########www#######################',
      '###########################################################wwww###############..................#################...........#################################################################################.................##############################################################################wwwwwwwwww########wmw#######www########www#######################',
      '###########################################################wwmw###############..................#################...........#################################################################################.................##############################################################################wwwwwwwwww########www#######www########www#######################',
    ].map(
      (line, row) =>
        line.slice(0, MOONPOOL_APPROACH_START) +
        moonpoolGalleryRow(row) +
        line.slice(MOONPOOL_APPROACH_START),
    ),
  },
  {
    code: '2-4',
    name: 'Tidal Drydock',
    gurgleWaits: true,
    wildwater: {
      name: 'Hull Roll',
      tap: DRYDOCK_ROLL.tap,
      pearl: DRYDOCK_ROLL.pearl,
      steps: [],
      hullRoll: true,
    },
    rows: [
      '.........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '......................................................................................................................................................................................................................................................................................oooo...............................................................................................................................................................',
      '..................................................................................................................................................................................oooo....................................................................................................................................................oooo.............................................................................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      '.....................................................................................................................................................................................................................................................................................######.............................................................................................................................................................B',
      '...................................................................................................................................................................*..............====...............................................................................................######...............................................====...........................................ooo............................................................B',
      '..................................................................................................................................................................===................................................................................................................######.............................................................................................................................................................B',
      '..............................................................................................................................................................ooo.................................................................ooo............................................====######.............................................................................................................................................................B',
      '................................................................................................................................................................................oooooooooo.....................................................................ooo...................######.............................................oooooooooo.....................................##########.......................................................B',
      '.........................................................................................................................................oooo.................===..............BBBBBBBBBBBB......................................=====...............................................######............................................BBBBBBBBBBBB............oooo....................##########.......................................................B',
      '......................ooo.........................................................................................ooo.......................................................==.........................................................................................################################.............................==..............................................#################...................................................B',
      '....................................oo..oo...oo..........................................................................................====.......................................k.........................................ooooooooooo....................##########################################.....................................k..................====.................#################...................................................B',
      '..........................................................................................................................................................===...............BBBBBBBBBBBBBBB..................................................................##########################################.............................BBBBBBBBBBBBBBB..............................####################...........................===..............===....B',
      '....................##############..BB..BB...BB...#######........................................................#########..............................................===..................................................BBBBBBBBBBBBB...............##############################################.........................===..............................................########################...............................................B',
      '................##################................###############.........................ooooo..............#############.......K................!................................k........................o............===.............................##############################################.......ooo..........................k............................!....############################...............................................B',
      '................##################................###############............................................#####################################################################################..........c......................k.................##################################################....................##############################################################################...............................................B',
      '..@.........######################................###############........................................#########################################################################################..........c.......#############################....##################################################....................##################################################################################............X...................M..........B',
      '##################################................##################....###############.....L.....########################################################################################################################################################################################################.....F....#####################################################################################################################################',
      '##################################................##################wwww###############...........########################################################################################################################################################################################################wwwwwwwwww#####################################################################################################################################',
      '##################################................##################wwmw###############...........########################################################################################################################################################################################################wwwwwwwwww#####################################################################################################################################',
    ].map((line, row) => {
      const cells = [...line]
      const keel = DRYDOCK_KEEL
      if (row === 9) cells[163] = '.'
      if (row === keel.entry.row) cells[keel.entry.col] = 'D'
      if (row >= keel.roof && row <= keel.bottom) {
        for (let col = keel.left; col <= keel.right; col++) {
          cells[col] =
            row === keel.roof ||
            row === keel.bottom ||
            col === keel.left ||
            col === keel.right
              ? 'B'
              : row === keel.exit.row
                ? '#'
                : '.'
        }
      }
      if (row === keel.exit.row) cells[keel.exit.col] = 'E'
      if (row === keel.gear.row) {
        cells[149] = 'o'
        cells[152] = 'o'
        cells[keel.gear.col] = '*'
      }
      const roll = DRYDOCK_ROLL
      if (row === roll.entry.row) cells[roll.entry.col] = 'D'
      if (row >= roll.roof && row <= roll.bottom) {
        for (let col = roll.left; col <= roll.right; col++) {
          cells[col] =
            row === roll.roof ||
            row === roll.bottom ||
            col === roll.left ||
            col === roll.right
              ? 'B'
              : row === roll.exit.row
                ? '#'
                : '.'
        }
      }
      if (row === roll.exit.row) cells[roll.exit.col] = 'E'
      return (
        cells.slice(0, DRYDOCK_APPROACH_START).join('') +
        drydockApproachRow(row) +
        cells.slice(DRYDOCK_APPROACH_START).join('')
      )
    }),
  },
]

/**
 * Apricot Slope's orchard groves (GEN2-WORLDS 3-1 length): six sectors spliced
 * into the hilltop plateau between the stump pipe and the hare cliff, so the
 * picker's ladder stays the midpoint of the first half and the hare cliff
 * stays the Test at the end. Every sector starts and ends on the plateau's
 * floor (row 17) and its required line is a plain-jump route; springfruit,
 * ladders and hares only lift her to optional coin shelves and a heart.
 */
export const APRICOT_GROVE = {
  start: 167,
  length: 960,
  floor: 17,
  /** Checkpoints at the barn and in the low orchard (stage columns). */
  checkpoints: [
    { col: 167 + 330, row: 16 },
    { col: 167 + 700, row: 20 },
  ],
} as const

/** A column of the authored 3-1 spine after the grove splice. */
export function apricotCol(col: number): number {
  return col >= APRICOT_GROVE.start ? col + APRICOT_GROVE.length : col
}

interface GroveFloor {
  floor: number | null
  ramp?: '/' | '\\'
}

function groveFloor(col: number): GroveFloor {
  const base = APRICOT_GROVE.floor
  // Sector 0, terraced rows: three two-tile terraces, a slope down, two pits.
  if (col >= 20 && col < 40) return { floor: 15 }
  if (col >= 40 && col < 60) return { floor: 13 }
  if (col >= 60 && col < 80) return { floor: 11 }
  if (col >= 80 && col < 86) return { floor: 11 + (col - 80), ramp: '\\' }
  if ((col >= 100 && col < 104) || (col >= 130 && col < 133))
    return { floor: null }
  // Sector 1, ladder grove: a raised orchard bank and a short pit.
  if (col >= 240 && col < 280) return { floor: 14 }
  if (col >= 295 && col < 299) return { floor: null }
  // Sector 2, midway barn: a slope up to the barn plateau and back down.
  if (col >= 360 && col < 364)
    return { floor: base - 1 - (col - 360), ramp: '/' }
  if (col >= 364 && col < 440) return { floor: 13 }
  if (col >= 440 && col < 444) return { floor: 13 + (col - 440), ramp: '\\' }
  // Sector 3, stepping stones: two wide pits crossed on floating blocks.
  if ((col >= 500 && col < 514) || (col >= 540 && col < 554))
    return { floor: null }
  // Sector 4, low orchard: slope down to row 21 and back up.
  if (col >= 650 && col < 654) return { floor: base + (col - 650), ramp: '\\' }
  if (col >= 654 && col < 740) return { floor: 21 }
  if (col >= 740 && col < 744) return { floor: 20 - (col - 740), ramp: '/' }
  // Sector 5, ridge return: two hills and a last pit before the cliff run.
  if (col >= 820 && col < 840) return { floor: 15 }
  if (col >= 860 && col < 880) return { floor: 14 }
  if (col >= 900 && col < 904) return { floor: null }
  return { floor: base }
}

/** One row of the grove splice. */
function orchardGroveRow(row: number): string {
  const { length } = APRICOT_GROVE
  // Optional extras, by column: [row, glyph].
  const extras = new Map<string, string>()
  const put = (col: number, r: number, glyph: string) =>
    extras.set(`${col},${r}`, glyph)
  const span = (r: number, from: number, to: number, glyph: string) => {
    for (let col = from; col <= to; col++) put(col, r, glyph)
  }
  // Terraced rows: a hare on the middle terrace; a springfruit on the top
  // terrace bounces her to a coin shelf nine tiles up.
  put(50, 12, 'h')
  put(66, 10, 'x')
  span(2, 64, 70, '=')
  span(1, 64, 70, 'o')
  span(9, 22, 26, 'o')
  put(118, 16, 'l')
  // Ladder grove: a low bough of coins, then a picker's ladder to a canopy
  // shelf, and a pumpbug patrolling the raised bank.
  span(13, 180, 190, '=')
  span(12, 181, 189, 'o')
  span(8, 205, 225, '=')
  span(7, 206, 224, 'o')
  for (let r = 8; r <= 16; r++) put(212, r, '|')
  put(260, 13, 'p')
  span(10, 248, 252, 'o')
  // Midway barn: two hares on the plateau and a springfruit that bounces her
  // up to a heart on the barn's weathervane ledge.
  put(380, 12, 'h')
  put(412, 12, 'h')
  put(395, 12, 'x')
  span(4, 397, 401, '=')
  put(399, 3, '+')
  put(460, 16, 'l')
  // Stepping stones: floating blocks over two pits, and a springfruit between
  // them under a high coin arc.
  span(16, 505, 508, 'B')
  span(14, 545, 548, 'B')
  put(525, 16, 'x')
  span(7, 522, 528, 'o')
  put(580, 16, 'h')
  put(610, 16, 'p')
  // Low orchard: hares among the windfall, a ladder to a coin bough.
  put(680, 20, 'h')
  put(725, 20, 'h')
  span(13, 706, 718, '=')
  span(12, 707, 717, 'o')
  for (let r = 13; r <= 20; r++) put(712, r, '|')
  // Ridge return: coins over each hill and a moss lantern on the far side.
  span(12, 824, 835, 'o')
  span(11, 864, 875, 'o')
  put(890, 16, 'l')
  for (const cp of APRICOT_GROVE.checkpoints)
    put(cp.col - APRICOT_GROVE.start, cp.row, 'K')
  return Array.from({ length }, (_, col) => {
    const extra = extras.get(`${col},${row}`)
    if (extra) return extra
    const { floor, ramp } = groveFloor(col)
    if (floor === null) return '.'
    if (row === floor) return ramp ?? '#'
    if (row > floor) return '#'
    // Ground coins every eleven columns on open floor.
    if (row === floor - 1 && !ramp && col % 11 === 5) return 'o'
    return '.'
  }).join('')
}

/**
 * Apricot Slope's canopy crown (GEN2-WORLDS 3-1 secret): a hilltop stump pipe
 * leads into a sealed crown past the flag. Three springfruit grow on its floor
 * and a scale plate waits on the floor, the low branch and the high branch;
 * the Golden Gear sits in a nook behind a sluice that lifts only while all
 * three plates hold a fruit. Each branch is six tiles over the last (a plain
 * jump rises about five, a fruit bounce about eleven), so she throws one fruit
 * onto the floor plate, bounces up carrying a second for the low plate, and
 * carries the third up the two-fruit chain to the high plate. The sluice, not
 * height, keeps the Gear: a Springstep jump cannot skip the chain.
 */
export const APRICOT_CROWN = {
  entry: { col: 150, row: 17 },
  exit: { col: apricotCol(357), row: 22 },
  left: apricotCol(356),
  right: apricotCol(368),
  roof: 0,
  floor: 22,
  fruits: [apricotCol(359), apricotCol(360), apricotCol(361)],
  low: { row: 16, from: apricotCol(363), to: apricotCol(367) },
  high: { row: 10, from: apricotCol(363), to: apricotCol(367) },
  /** Plate cells: each sits on the floor or a branch below it. */
  plates: [
    { col: apricotCol(363), row: 21 },
    { col: apricotCol(364), row: 15 },
    { col: apricotCol(365), row: 9 },
  ],
  gear: { col: apricotCol(367), row: 2 },
  /** The nook's sluice cells (Z) beside and under the Gear. */
  sluice: [
    { col: apricotCol(366), row: 1 },
    { col: apricotCol(366), row: 2 },
    { col: apricotCol(366), row: 3 },
    { col: apricotCol(367), row: 3 },
  ],
} as const

/**
 * Apricot Slope's Test (GEN2-WORLDS 3-1): a spring-hare bounce chain up a
 * cliff. Past the gap's checkpoint she drops into a basin and walks through a
 * floor-level doorway into a six-wide shaft against the cliff. One hare hops
 * on the shaft floor and another on a one-way ledge halfway up; each tier is
 * nine tiles, about a tile and a half beyond a Springstep jump (seven and a
 * half) but inside a hare stomp's bounce (about ten), so she stomps the floor
 * hare up to the ledge, then the ledge hare up onto the cliff top. Both hares
 * live in a hutch (the shaft's columns), so neither can wander out of the
 * doorway, and her rising bounce butts the ledge hare aside instead of
 * hurting her.
 */
export const APRICOT_HARE_CLIFF = {
  /** The landing past the gap, raised a tile, with its checkpoint. */
  step: { from: apricotCol(235), to: apricotCol(237), top: 18 },
  checkpoint: { col: apricotCol(236), row: 17 },
  /** A walled basin at the shaft floor's level: no sill to jump from. */
  pit: { from: apricotCol(238), to: apricotCol(243) },
  /** Full-height wall with a doorway at the basin floor (rows 18-22). */
  wall: { col: apricotCol(244), doorTop: 18 },
  shaft: { from: apricotCol(245), to: apricotCol(250), floor: 23 },
  ledge: { row: 14, from: apricotCol(245), to: apricotCol(250) },
  hares: [
    { col: apricotCol(247), row: 22 },
    { col: apricotCol(248), row: 13 },
  ],
  cliff: { from: apricotCol(251), to: apricotCol(255), top: 5 },
  coins: { row: 4, from: apricotCol(252), to: apricotCol(254) },
  /** The autopilot's plain staircase up the shaft (never in real runs). */
  pilotLedges: [20, 17, 11, 8].map((row) => ({
    row,
    from: apricotCol(245),
    to: apricotCol(250),
  })),
} as const

/**
 * 3-2 Rootcellar's cellars (GEN2-WORLDS.md 3-2), east of the Gen-1 spine:
 * the Root Gate Walk over the hare's pitch-black Gear alcove, the Crumbleroot
 * Run, the shelf ferry, the cider-barrel room (mid, with its checkpoint), the
 * root stair, the flickering-lantern Test, the Roots Wake cavern and a last
 * curtain before the goal valve. Root curtains withdraw from lantern light,
 * so a lantern travels with her; scale plates take fruit, a lantern or a
 * parked Gurgle.
 */
export const ROOTCELLAR = {
  /** The first cellar column; the Gen-1 spine lies west of it. */
  spine: 404,
  walk: {
    lantern: { col: 406, row: 20 },
    curtains: [
      { col: 416, top: 17, bottom: 20 },
      { col: 456, top: 17, bottom: 20 },
    ],
    roofGap: { row: 17, from: 432, to: 434 },
  },
  alcove: {
    hare: { col: 437, row: 16 },
    from: 429,
    to: 442,
    top: 12,
    bottom: 17,
  },
  gear: { col: 440, row: 16 },
  run: { from: 470, to: 569, curtain: { col: 515, top: 8, bottom: 17 } },
  shelf: {
    lock: { from: 570, to: 679 },
    curtain: { col: 589, top: 10, bottom: 12 },
    fruit: { col: 594, row: 12 },
    plate: { col: 650, row: 20 },
    sluice: { col: 672, top: 6, bottom: 20 },
    ledge: { row: 17, from: 574, to: 577 },
    plateau: { row: 13, from: 582, to: 597 },
  },
  gate: {
    curtain: { col: 682, top: 17, bottom: 20 },
    checkpoint: { col: 687, row: 20 },
    lantern: { col: 690, row: 20 },
  },
  barrelRoom: {
    from: 700,
    to: 849,
    lock: { from: 700, to: 849 },
    curtain: { col: 762, top: 4, bottom: 20 },
    fruits: [
      { col: 710, row: 14 },
      { col: 725, row: 16 },
      { col: 752, row: 20 },
    ],
    plates: [
      { col: 778, row: 14 },
      { col: 796, row: 20 },
      { col: 813, row: 16 },
    ],
    vat: { from: 803, to: 805, row: 21 },
    sluice: { col: 840, top: 4, bottom: 20 },
    barrels: [
      { col: 706, row: 19 },
      { col: 709, row: 19 },
      { col: 709, row: 17 },
      { col: 709, row: 15 },
      { col: 712, row: 19 },
      { col: 724, row: 19 },
      { col: 724, row: 17 },
      { col: 736, row: 19 },
      { col: 738, row: 19 },
      { col: 737, row: 17 },
      { col: 774, row: 19 },
      { col: 777, row: 19 },
      { col: 777, row: 17 },
      { col: 777, row: 15 },
      { col: 780, row: 19 },
      { col: 812, row: 19 },
      { col: 812, row: 17 },
      { col: 824, row: 19 },
      { col: 826, row: 19 },
      { col: 825, row: 17 },
    ],
  },
  stair: { from: 850, curtain: { col: 880, top: 2, bottom: 5 } },
  test: {
    checkpoint: { col: 903, row: 20 },
    lantern: { col: 906, row: 20 },
    flicker: { from: 912, to: 980, ticks: 540 },
    spans: [
      { row: 21, from: 912, to: 920 },
      { row: 19, from: 923, to: 929 },
      { row: 17, from: 933, to: 939 },
      { row: 19, from: 942, to: 949 },
      { row: 16, from: 953, to: 959 },
      { row: 18, from: 962, to: 973 },
    ],
    ledge: 974,
    curtain: { col: 979, top: 14, bottom: 17 },
  },
  wake: {
    lantern: { col: 994, row: 20 },
    tap: { col: 998, row: 21 },
    pearl: { col: 1011, row: 5 },
    roots: [
      { row: 17, from: 1002, to: 1005 },
      { row: 13, from: 1008, to: 1011 },
      { row: 9, from: 1003, to: 1006 },
      { row: 5, from: 1009, to: 1013 },
    ],
  },
  finale: {
    from: 1060,
    curtain: { col: 1074, top: 9, bottom: 14 },
    goal: { col: 1114, row: 20 },
  },
} as const

/** Every Rootcellar root curtain, west to east. */
export const ROOTCELLAR_CURTAINS = [
  ...ROOTCELLAR.walk.curtains,
  ROOTCELLAR.run.curtain,
  ROOTCELLAR.shelf.curtain,
  ROOTCELLAR.gate.curtain,
  ROOTCELLAR.barrelRoom.curtain,
  ROOTCELLAR.stair.curtain,
  ROOTCELLAR.test.curtain,
  ROOTCELLAR.finale.curtain,
] as const

const ROOTCELLAR_CELLARS = [
  '......######################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################',
  '......######################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################',
  '......########################################################################################################################################################################################################################################################################################################################################################################################################################################################..............................................................##############################################################################............................................................................####################..................................',
  '......########################################################################################################################################################################################################################################################################################################################################################################################################################################################..............................................................##############################################################################............................................................................####################..................................',
  '......##################################################################################################################################################################################################################################################################################################............................................................................................................................................Z.................................oooo..................................##############################################################################............................................................................####################..................................',
  '......##################################################################################################################################################################################################################################################################################################............................................................................................................................................Z.......................................................................##############################################################################............................................................................####################..................................',
  '......################################################################################################################################################################..............##############..........................................................................Z###########################............................................................................................................................................Z..............................###################......................##############################################################################............................................................................####################..................................',
  '......################################################################################################################################################################..............##############..........................................................................Z###########################............................................................................................................................................Z..............................###################......................##############################################################################............................................................................####################..................................',
  '......############################################################..................................................................................................................##############..........................................................................Z###########################............................................................................................................................................Z..............................###################......................##############################################################################............................................................................####################..................................',
  '......############################################################..................................................................................................................##############..........................................................................Z###########################............................................................................................................................................Z..............................###################......................##############################################################################..................................................................................................................................',
  '......############################################################...............................................................................................................................#..........................................................................Z###########################............................................................................................................................................Z...........................######################....................................................................................################..................................................................................................................................',
  '......############################################################.........................................................................................................................oo....#..........................................................................Z###########################............................................................................................................................................Z...........................######################....................................................................................################..................................................................................................................................',
  '......############################################################............................................................................................................................x..#..........................................................................Z###########################............................................................................................................................................Z........................oo.######################....................................................................................################..................................................................................................................................',
  '......####################............############################................................................................................................................################..........................................................................Z###########################............................................................................................................................................Z...........................######################....................................................................................################........................................................................................ooooo.....................................',
  '......####################............############################............................................................o...................................................################..........................................................................Z###########################..........x..................................................................._.............................................................Z.......................dddd######################..................................................................o...................................................................................................................................................................',
  '......####################............############################..........................................................................................................................................................................................................Z###########################.........BB..........................oo......................................BB..............................................oo.............Z...................####....######################..............................................o.................................................................................................................................####################..................................',
  '......####################..........*.############################.................................o...............o.......ddddddd.....o....................................................................................................................................Z###########################.........BB..............x...................................................BB.................................._..........................Z...................####....######################...............................................................ddddddd.......o..................................................................................................####################..................................',
  '.....................#######...############.............................................o..................................................................o..............====................................oooooo........................................................Z....................................BB.............BB...........BB......................................BB.................................BB...........BB.............Z...................####....######################....................................o......ddddddd.....o........................................................................................................................####################..................................',
  '................................................................................................dddddddd..#####ddddddddd............dddddddd.....o................................................................................oooo......................................Z....................................BB.............BB...........BB......................................BB.......ooooo.........ooooo.......BB...........BB.............Z...............##################################........................................................................dddddddddddd################......................................................................################################............................',
  '................oooo......................oooo..............................o........dddddddd.............#####.........................................dddddddd............................................................................................................Z.................................BB.BB.BB..........BB..........BBBB..................................BB.BB.BB..............................BB..........BBBB............Z...............##################################..........................o......ddddddd............dddddddd........................################..............................oooooo........oooooo....................################################............................',
  '..{.......................................................................................................#####...............................dddddddd................................................................................................_.....................Z..............K..{...............BB.BB.BB..........BB..........BBBB............x.....................BB.BB.BB.............._...............BB..........BBBB............Z...............##################################.............K..{...................................................................################....{.................................................................################################......................G.....',
  '########################################################################dddddddddd........................#####.................................................###############################################################################################################################################################################################################################################www##########################################################################################################ddddddddd.....................................................##################################################################################################################################################',
  '########################################################################..................................#####.................................................###############################################################################################################################################################################################################################################www##########################################################################################################..............................................................##################################################################################################################################################',
  '########################################################################..................................#####.................................................###############################################################################################################################################################################################################################################www##########################################################################################################..............................................................##################################################################################################################################################',
]

/**
 * 4-3 Cottongear Coaster's yard (GEN2-WORLDS.md 4-3), east of the Gen-1 spine
 * (stage code 4-2, map node 4-3). Ballast Boots wait on a prize shelf over
 * the midway. The Cotton Line's fork is weighed, not switched: a car that
 * reaches it carrying a booted rider drops onto the lower track through the
 * roofed maintenance tunnel, and a car that rides light climbs to the broken
 * loop, whose snapped-off upper rail holds the Golden Gear over the apex.
 * Cottongear Station is the mid checkpoint; the Sugar Line runs on to the
 * goal valve.
 */
// Between the original scrolling spine and the two weighed coaster lines:
// a maintenance fairground with five distinct route sections. All local
// coaster coordinates shift together, preserving the original scroll rail.
export const COTTONGEAR_APPROACH_START = 379
export const COTTONGEAR_ACT_WIDTH = 112
export const COTTONGEAR_ACTS = [
  {
    name: 'Ratchet terraces',
    floors: [21, 20, 19, 20, 21],
    belt: '>',
    deck: 'P',
    foe: 'r',
  },
  {
    name: 'Grease tunnels',
    floors: [21, 20, 19, 20, 21],
    belt: '<',
    deck: 'L',
    foe: 'j',
    crawl: true,
  },
  {
    name: 'Inspection bridges',
    floors: [21, 20, 20, 20, 21],
    belt: '>',
    deck: 'L',
    foe: 'n',
    pits: [32, 76],
  },
  {
    name: 'Flywheel galleries',
    floors: [21, 20, 19, 20, 21],
    belt: '<',
    deck: 'P',
    foe: 'y',
  },
  {
    name: 'Loading gantries',
    floors: [21, 20, 19, 20, 21],
    belt: '>',
    deck: 'P',
    foe: 'r',
    pits: [34, 76],
  },
] as const
export const COTTONGEAR_SPINE =
  COTTONGEAR_APPROACH_START + COTTONGEAR_ACTS.length * COTTONGEAR_ACT_WIDTH

function cottongearApproachRow(row: number): string {
  return Array.from(
    { length: COTTONGEAR_SPINE - COTTONGEAR_APPROACH_START },
    (_, index) => {
      const actIndex = Math.floor(index / COTTONGEAR_ACT_WIDTH)
      const act = COTTONGEAR_ACTS[actIndex]!
      const col = index % COTTONGEAR_ACT_WIDTH
      const floor = act.floors[Math.min(4, Math.floor(col / 22))]!
      if (
        'pits' in act &&
        act.pits.some((from) => col >= from && col < from + 2)
      )
        return '.'
      if (row >= floor) {
        if (row === floor && col >= 7 && col <= 18) return act.belt
        if (row === floor && col >= 80 && col <= 92)
          return act.belt === '>' ? '<' : '>'
        return '#'
      }
      if ('crawl' in act && row === floor - 2 && col >= 9 && col <= 19)
        return 'B'
      if (row === floor - 1) {
        if (col === 104 && (actIndex === 1 || actIndex === 3)) return 'K'
        if (col === 96) return act.foe
        if (col > 8 && col < 102 && (col + actIndex * 3) % 11 === 0) return 'o'
      }
      const prizeFloor = act.floors[2]
      if (col === 54 && row === prizeFloor - 4) return act.deck
      if (col >= 60 && col <= 66) {
        if (row === prizeFloor - 5) return '='
        if (row === prizeFloor - 6 && col % 2 === 0) return 'o'
      }
      return '.'
    },
  ).join('')
}
const cotton = (local: number) => COTTONGEAR_SPINE + local
const COTTONGEAR_YARD_COLS = 330
const COTTONGEAR_FLOOR = 21
/** The prize shelf: a one-way shelf over the midway holding the boots. */
export const COTTONGEAR_SHELF = {
  from: cotton(10),
  to: cotton(13),
  row: 18,
  boots: { col: cotton(11), row: 17 },
} as const
/** The Cotton Line: boarding, the weighed fork, the broken loop, station. */
export const COTTONGEAR_LINE: CartLine = {
  rails: [
    { col: cotton(40), row: 21 },
    { col: cotton(46), row: 21 },
    { col: cotton(66), row: 15 },
    { col: cotton(80), row: 15 },
    { col: cotton(92), row: 10 },
    { col: cotton(100), row: 7 },
    { col: cotton(108), row: 7 },
    { col: cotton(116), row: 10 },
    { col: cotton(128), row: 11 },
    { col: cotton(140), row: 11 },
    { col: cotton(150), row: 21 },
    { col: cotton(158), row: 21 },
  ],
  speed: 1.2,
  switch: {
    weighed: true,
    rails: [
      { col: cotton(80), row: 15 },
      { col: cotton(88), row: 19 },
      { col: cotton(140), row: 19 },
      { col: cotton(150), row: 21 },
    ],
  },
}
/**
 * The five-fork Test (GEN2-WORLDS.md 4-3): five weighed forks along the Sugar
 * Line's high run, taken at speed. Each fork's sign points at its clear
 * track; a snag waits on the other. `heavy` forks are cleared by sitting the
 * car down in Ballast Boots (a hanging bough sweeps the line above); light
 * forks by jumping as the car reaches the fork, so it rides the line over a
 * bough lying across the lower track.
 */
export const COTTONGEAR_FORK_TEST = {
  forks: [206, 222, 238, 254, 270].map(cotton),
  heavy: [true, false, true, true, false],
  line: 13,
  low: 17,
} as const
const sugarFork = (col: number) => ({
  rails: [
    { col, row: COTTONGEAR_FORK_TEST.line },
    { col: col + 3, row: COTTONGEAR_FORK_TEST.low },
    { col: col + 10, row: COTTONGEAR_FORK_TEST.low },
    { col: col + 13, row: COTTONGEAR_FORK_TEST.line },
  ],
})
/** The Sugar Line: Cottongear Station, the five-fork Test, the goal. */
export const COTTONGEAR_SUGAR_LINE: CartLine = {
  rails: [
    { col: cotton(190), row: 21 },
    { col: cotton(196), row: 21 },
    { col: cotton(204), row: COTTONGEAR_FORK_TEST.line },
    { col: cotton(288), row: COTTONGEAR_FORK_TEST.line },
    { col: cotton(296), row: 21 },
    { col: cotton(300), row: 21 },
  ],
  speed: 1.7,
  forks: COTTONGEAR_FORK_TEST.forks.map(sugarFork),
}
/** The Test's snags: on the line over heavy forks, low under light ones. */
export const COTTONGEAR_FORK_SNAGS: readonly CartSnag[] =
  COTTONGEAR_FORK_TEST.forks.map((col, fork) =>
    COTTONGEAR_FORK_TEST.heavy[fork]
      ? { col: col + 6, kind: 'hanging' as const, line: 1 }
      : { col: col + 6, kind: 'bough' as const, line: 1, fork },
  )
/** The maintenance tunnel: a roof over the lower track, tokens and a heart. */
export const COTTONGEAR_TUNNEL = {
  from: cotton(90),
  to: cotton(138),
  roof: [14, 15],
  tokens: [94, 100, 106, 112, 118, 124, 130].map(cotton),
  heart: { col: cotton(115), row: 18 },
} as const
/**
 * The broken loop: its upper rail snapped off west of the apex. A jump from
 * a light car at the apex (`window`) lands on it; it runs east past the
 * Golden Gear and ends in a drop to the station.
 */
export const COTTONGEAR_LOOP = {
  ledge: { row: 3, from: cotton(102), to: cotton(162) },
  gear: { col: cotton(106), row: 2 },
  window: { from: cotton(98), to: cotton(110) },
} as const
/** Cottongear Station, mid-course: the checkpoint between the two lines. */
export const COTTONGEAR_STATION = {
  from: cotton(158),
  to: cotton(189),
  checkpoint: { col: cotton(166), row: 20 },
  /** Ballast Boots for the Test, on the platform before the Sugar Line. */
  boots: { col: cotton(186), row: 20 },
} as const
export const COTTONGEAR_GOAL = { col: cotton(322), row: 20 } as const

export const COTTONGEAR_SPUN_SUGAR: WildwaterDef = {
  name: 'Spun Sugar',
  tap: { col: cotton(174), row: 21 },
  pearl: { col: cotton(306), row: 21 },
  steps: [],
  spunSugar: {
    line: 1,
    clouds: Array.from({ length: 19 }, (_, i) => ({
      col: cotton(188 + i * 6),
      row: [21, 20, 19, 20][i % 4]!,
    })),
  },
}

/** Ground under the yard: the midway, the station and the goal platform. */
function cottongearFloor(col: number): number | null {
  if (col < cotton(40)) return COTTONGEAR_FLOOR
  if (col >= COTTONGEAR_STATION.from && col <= COTTONGEAR_STATION.to)
    return COTTONGEAR_FLOOR
  if (col >= cotton(300)) return COTTONGEAR_FLOOR
  return null
}

function cottongearYardRows(): string[] {
  const grid = Array.from({ length: 24 }, () =>
    Array.from({ length: COTTONGEAR_YARD_COLS }, () => '.'),
  )
  const put = (col: number, row: number, glyph: string) => {
    grid[row]![col - COTTONGEAR_SPINE] = glyph
  }
  for (let col = cotton(0); col < cotton(COTTONGEAR_YARD_COLS); col++) {
    const top = cottongearFloor(col)
    if (top !== null) for (let row = top; row < 24; row++) put(col, row, '#')
  }
  const shelf = COTTONGEAR_SHELF
  for (let col = shelf.from; col <= shelf.to; col++) put(col, shelf.row, '=')
  put(shelf.boots.col, shelf.boots.row, '5')
  for (const col of [4, 8, 16, 20, 24, 30, 34].map(cotton)) put(col, 19, 'o')
  const tunnel = COTTONGEAR_TUNNEL
  for (let col = tunnel.from; col <= tunnel.to; col++)
    for (const row of tunnel.roof) put(col, row, '#')
  for (const col of tunnel.tokens) put(col, 18, 'o')
  put(tunnel.heart.col, tunnel.heart.row, '+')
  const { ledge, gear } = COTTONGEAR_LOOP
  for (let col = ledge.from; col <= ledge.to; col++) put(col, ledge.row, '=')
  put(gear.col, gear.row, '*')
  for (const col of [116, 128, 140, 152].map(cotton))
    put(col, ledge.row - 1, 'o')
  // Token trails on the open rails, at a rider's chest.
  const ride = (line: CartLine, cols: number[]) => {
    for (const col of cols)
      put(col, Math.floor(railRowAt(line.rails, col + 0.5)) - 1, 'o')
  }
  ride(COTTONGEAR_LINE, [50, 56, 62, 70, 76, 120, 132].map(cotton))
  ride(COTTONGEAR_SUGAR_LINE, [198, 202, 286, 290].map(cotton))
  const station = COTTONGEAR_STATION
  put(station.checkpoint.col, station.checkpoint.row, 'K')
  put(station.boots.col, station.boots.row, '5')
  for (const col of [176, 180, 184].map(cotton)) put(col, 19, 'o')
  for (const col of [306, 310, 314].map(cotton)) put(col, 19, 'o')
  put(COTTONGEAR_GOAL.col, COTTONGEAR_GOAL.row, 'G')
  return grid.map((line) => line.join(''))
}

const COTTONGEAR_YARD = cottongearYardRows()

/** The Gen-1 castle spine of 3-4, before the wings are let in. */
const CONSERVATORY_SPINE: readonly string[] = [
  '..............................................................................................................................................................................................................................................................................................................................................................................................................................................',
  '....................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB......................................................................................................................................................................................................................................................................................................................................................................................',
  '....................B..................................B......................................................................................................................................................................................................................................................................................................................................................................................',
  '....................B......................o.o.o.......B......................................................................................................................................................................................................................................................................................................................................................................................',
  '....................B.................===========......B...............................................................................................................................................................*......................................................................................................................................................................................................................',
  '....................B..................................B.............................................................................................................................................................====.....................................................................................................................................................................................................................',
  '....................B..................................B.........................................................................................................................................................ooo..........................................................................................................................................................................................................................',
  '....................B..................................B......................................................................................................................................................................................................................................................................................BBB...............................................................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
  '....................B..................................B.........................................................................................................................................................===..............................................................................................oooo........................BBB............................................................................................B',
  '....................B..................................B......................................................................................................................................................................................................................................................................................BBB............................................................................................B',
  '....................B..................................B....................................................................................................................................................................................................................................oooo..................====........ooo.............BBB............................................................................................B',
  '....................B##E###############################B.........................................................................................................................................oooo................===..........................................oooo........................h...............................................BBB......................ooo...ooo.............................................................B',
  '....................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB...................................................................................................................................................................................................................................######.............................................BBB..................oo........................................................................B',
  '.............................................................................................................................................................................ooo..................h...............................................................====.....................######..........................###########........ooo......................BBB...BBB.............................................................B',
  '............................................................................................................................................................oooo................................BBBBBB...........===.............................ooo....................................############............l..........#####################################...BB..............#######...................................................B',
  '.......................................................................................................oooo.....................oooo..................................................................................................oo...ooo..................................################################################################################...................#######...................................................B',
  '..............................................................................ooo.................................................h.........................====............#########...................h........................................BBB.......................!....################################################################################...................#######...........................===..............===....B',
  '.........................................................................oo.............................h......................######....................................###########################################################..BB...BBB........##########################################################################################################...................###########...............................................B',
  '..............................ooo..................................ooo........BBB.....................BBBBBB...................######....................................###########################################################..................##########################################################################################################...................###########...............................................B',
  '...................ooo..ooo..............................................BB.................................................############.............................###############################################################..................##########################################################################################################...................###########...............................................B',
  '..@...........................BBB...............h..................BBB........................................h.............############.........K........l..........###############################################################..................##########################################################################################################...................###############............X...................M..........B',
  '########D#######...BBB..BBB.........############################....................################################################################################################################################################..................##########################################################################################################...................###########################################################',
  '################....................############################....................################################################################################################################################################..................##########################################################################################################...................###########################################################',
  '################....................############################....................################################################################################################################################################..................##########################################################################################################...................###########################################################',
]

/**
 * 3-4 Hanging Conservatory (GEN2-WORLDS 3-castle; the map's 3-4 node is
 * Windfall Ridge). The Gen-1 castle spine climbs the orchard to its gate;
 * at CONSERVATORY_WINGS_START a glasshouse climb of swinging planters is let
 * in: the fern wing, the palm house mid (its roof lantern holds the Golden
 * Gear) and the orchid gallery over a chasm. The square Greenhouse Spin room
 * hangs over the first pit, and the Overripe Baron waits past the gate.
 */
export const CONSERVATORY_WINGS_START = 300
export const CONSERVATORY_WINGS_LENGTH = 1850

/** A column of the Gen-1 spine, in the expanded course. */
export function conservatoryCol(col: number): number {
  return col >= CONSERVATORY_WINGS_START ? col + CONSERVATORY_WINGS_LENGTH : col
}

const wing = (local: number) => CONSERVATORY_WINGS_START + local

type PlanterDef = { col: number; row: number; direction: 1 | -1 }
const planterRun = (
  cells: readonly (readonly [number, number])[],
  first: 1 | -1 = 1,
): PlanterDef[] =>
  cells.map(([local, row], index) => ({
    col: wing(local),
    row,
    direction: index % 2 === 0 ? first : first === 1 ? -1 : 1,
  }))

/**
 * Greenhouse Spin: a square glass room over the first pit, entered by the
 * pipe at the start. Three planters swing from its trellis; the tap turns
 * the room 90 degrees, so they hang still as a stair from the floor to the
 * trellis, now a shelf, where the Pearl waits.
 */
export const CONSERVATORY_GREENHOUSE = {
  left: 20,
  right: 33,
  roof: 0,
  floor: 13,
  bottom: 14,
  entry: { col: 8, row: 21 },
  exit: { col: 22, row: 13 },
  spin: { left: 21, top: 1, size: 12 },
  tap: { col: 25, row: 13 },
  pearl: { col: 31, row: 4 },
  trellis: { col: 24, top: 1, bottom: 3 },
  planters: [
    { col: 26, row: 8, direction: 1 },
    { col: 24, row: 7, direction: -1 },
    { col: 22, row: 7, direction: 1 },
  ] as PlanterDef[],
  stairs: [
    { col: 27, row: 11 },
    { col: 28, row: 9 },
    { col: 28, row: 7 },
  ],
  shelf: { row: 4, from: 30, to: 32 },
} as const

/**
 * The fern wing: an open glass hall over a bottomless fern well. From the
 * checkpoint ledge four planters climb to a frond catwalk, five more swing
 * across the hall to the landing over the east wall.
 */
export const CONSERVATORY_FERN_WING = {
  ledge: { from: wing(0), to: wing(6), row: 15 },
  checkpoint: { col: wing(6), row: 14 },
  from: wing(7),
  to: wing(96),
  wall: { from: wing(97), to: wing(104), top: 6 },
  climb: planterRun([
    [9, 15],
    [16, 12],
    [23, 9],
    [30, 6],
  ]),
  catwalk: { row: 5, from: wing(36), to: wing(46) },
  span: planterRun([
    [50, 6],
    [57, 4],
    [64, 6],
    [71, 4],
    [78, 6],
  ]),
  landing: { row: 5, from: wing(85), to: wing(96) },
} as const

/**
 * The palm house, the mid: she drops through its west skylight to the
 * checkpoint, then crosses the sunken bed on planters and two palm crowns to
 * the east dais and door. A ladder climbs to its roof, where a lantern stands
 * seven rows high with the Golden Gear on top; a springfruit waits in the
 * potting nook at the roof's east end.
 */
export const CONSERVATORY_PALM_HOUSE = {
  left: wing(105),
  right: wing(215),
  wall: wing(216),
  skylight: { from: wing(105), to: wing(120) },
  roof: 9,
  floor: 21,
  ladder: { col: wing(122), top: 9, bottom: 20 },
  checkpoint: { col: wing(132), row: 20 },
  bed: { from: wing(136), to: wing(198) },
  crowns: [
    { row: 17, from: wing(151), to: wing(158), trunk: wing(154) },
    { row: 17, from: wing(182), to: wing(189), trunk: wing(185) },
  ],
  planters: planterRun([
    [138, 19],
    [145, 17],
    [162, 18],
    [169, 17],
    [176, 18],
    [192, 17],
  ]),
  dais: { from: wing(199), to: wing(215), top: 16 },
  door: { top: 13, bottom: 15 },
  lantern: { from: wing(160), to: wing(162), top: 1, bottom: 6 },
  gear: { col: wing(161), row: 0 },
  nook: { from: wing(204), to: wing(212), top: 7, bottom: 8 },
  shed: { from: wing(204), to: wing(215), top: 1 },
  fruit: { col: wing(210), row: 8 },
} as const

/**
 * The orchid gallery: nineteen planters swing over a bottomless chasm, by
 * way of a hanging potting bench and a high basket perch, to the far shore
 * that rejoins the Gen-1 spine.
 */
export const CONSERVATORY_ORCHID_GALLERY = {
  sill: { from: wing(217), to: wing(222), row: 16 },
  from: wing(223),
  to: wing(377),
  bench: { from: wing(266), to: wing(276), row: 12 },
  perch: { from: wing(320), to: wing(326), row: 7 },
  shore: { from: wing(378), row: 15 },
  planters: planterRun([
    [225, 13],
    [232, 11],
    [239, 9],
    [246, 11],
    [253, 13],
    [260, 11],
    [280, 10],
    [287, 8],
    [294, 10],
    [301, 12],
    [308, 10],
    [315, 8],
    [330, 9],
    [337, 11],
    [344, 13],
    [351, 11],
    [358, 13],
    [365, 14],
    [372, 13],
  ]),
} as const

type Bed = { from: number; to: number; top: number }
const beds = (cells: readonly (readonly [number, number, number])[]): Bed[] =>
  cells.map(([from, to, top]) => ({ from: wing(from), to: wing(to), top }))
const spots = (
  cells: readonly (readonly [number, number, string])[],
): { col: number; row: number; tile: string }[] =>
  cells.map(([local, row, tile]) => ({ col: wing(local), row, tile }))

/**
 * The potting terraces: past the gallery shore and the third checkpoint,
 * stepped potting beds climb and fall over bottomless gaps, each bed worked
 * by a pumpbug, cork crab or spring hare, with planters swinging across the
 * wider gaps.
 */
export const CONSERVATORY_POTTING_TERRACES = {
  checkpoint: { col: wing(403), row: 14 },
  beds: beds([
    [400, 409, 15],
    [414, 425, 13],
    [430, 441, 11],
    [452, 463, 9],
    [488, 499, 12],
    [504, 515, 14],
    [547, 589, 15],
  ]),
  benches: beds([
    [559, 562, 13],
    [569, 572, 11],
  ]),
  planters: planterRun([
    [445, 10],
    [467, 10],
    [474, 12],
    [481, 10],
    [519, 13],
    [526, 11],
    [533, 13],
    [540, 11],
  ]),
  foes: spots([
    [420, 12, 'p'],
    [436, 10, 'h'],
    [458, 8, 'p'],
    [494, 11, 'k'],
    [510, 13, 'p'],
    [554, 14, 'p'],
    [566, 14, 'h'],
    [580, 14, 'k'],
  ]),
} as const

/**
 * The trellis tower: she drops into a misting well and climbs a stair of
 * planters up its west face to the trellis shelf, crosses the gapped roof
 * girders past the bugs that patrol them, and swings back down on planters.
 */
export const CONSERVATORY_TRELLIS_TOWER = {
  well: { from: wing(590), to: wing(603), floor: 21 },
  climb: planterRun(
    [
      [594, 18],
      [601, 15],
      [608, 12],
      [615, 9],
      [622, 6],
    ],
    -1,
  ),
  shelf: { from: wing(629), to: wing(645), row: 4 },
  girders: beds([
    [646, 655, 4],
    [660, 668, 4],
    [673, 681, 4],
    [686, 694, 4],
  ]),
  foes: spots([
    [664, 3, 'p'],
    [677, 3, 'k'],
  ]),
  descent: planterRun([
    [698, 7],
    [705, 10],
  ]),
} as const

/**
 * The mist house: brick islands over a bottomless mist bed, linked by
 * rising-and-falling pistons and planters.
 */
export const CONSERVATORY_MIST_HOUSE = {
  islands: beds([
    [712, 727, 13],
    [736, 743, 12],
    [756, 763, 10],
    [780, 787, 8],
    [804, 811, 11],
    [836, 851, 14],
    [868, 904, 15],
  ]),
  pistons: spots([
    [731, 12, 'P'],
    [791, 9, 'P'],
    [798, 11, 'P'],
    [856, 13, 'P'],
  ]),
  planters: planterRun([
    [747, 11],
    [767, 11],
    [774, 9],
    [815, 12],
    [822, 14],
    [829, 12],
    [860, 12],
  ]),
  foes: spots([
    [720, 12, 'h'],
    [740, 11, 'p'],
    [784, 7, 'k'],
    [844, 13, 'h'],
    [878, 14, 'p'],
    [890, 14, 'k'],
  ]),
} as const

/**
 * The vine gallery: eighteen planters over the vine chasm by way of a
 * hanging basket and a potting bench, to the watering walk.
 */
export const CONSERVATORY_VINE_GALLERY = {
  basket: { from: wing(950), to: wing(957), row: 9 },
  bench: { from: wing(1003), to: wing(1012), row: 11 },
  planters: planterRun([
    [908, 13],
    [915, 11],
    [922, 9],
    [929, 7],
    [936, 9],
    [943, 11],
    [961, 10],
    [968, 8],
    [975, 6],
    [982, 8],
    [989, 10],
    [996, 12],
    [1016, 12],
    [1023, 10],
    [1030, 12],
    [1037, 14],
    [1044, 13],
    [1051, 14],
  ]),
} as const

/**
 * The irrigation sluice: a sluice wall, floor to roof, closes the watering
 * walk. Its gate lifts only while the scale plate before it is weighed down,
 * so she climbs to the potting shelf, lifts the springfruit there, carries
 * it to the plate and sets it down (GEN2-WORLDS 3-1/3-2's plates and
 * springfruit, in glass).
 */
export const CONSERVATORY_SLUICE = {
  shelf: { from: wing(1112), to: wing(1116), row: 12 },
  fruit: { col: wing(1114), row: 11 },
  plate: { col: wing(1142), row: 14 },
  gate: { col: wing(1150), top: 8, bottom: 14 },
  checkpoint: { col: wing(1170), row: 14 },
} as const

/**
 * The palm spire: four planters climb from the watering walk to the palm
 * canopy, and she crosses five crowns high and low, by planter between each,
 * down to the misting benches.
 */
export const CONSERVATORY_PALM_SPIRE = {
  walk: { from: wing(1058), to: wing(1189), top: 15 },
  crowns: [
    { from: wing(1220), to: wing(1228), row: 4, trunk: wing(1224) },
    { from: wing(1239), to: wing(1247), row: 5, trunk: wing(1243) },
    { from: wing(1265), to: wing(1273), row: 8, trunk: wing(1269) },
    { from: wing(1291), to: wing(1299), row: 12, trunk: wing(1295) },
    { from: wing(1331), to: wing(1340), row: 7, trunk: wing(1335) },
  ],
  planters: planterRun([
    [1192, 13],
    [1199, 10],
    [1206, 7],
    [1213, 5],
    [1232, 6],
    [1251, 7],
    [1258, 9],
    [1277, 10],
    [1284, 12],
    [1303, 14],
    [1310, 12],
    [1317, 10],
    [1324, 8],
    [1344, 9],
    [1351, 11],
    [1358, 13],
    [1365, 14],
  ]),
  foes: spots([
    [1224, 3, 'p'],
    [1269, 7, 'k'],
    [1295, 11, 'h'],
    [1336, 6, 'p'],
  ]),
} as const

/**
 * The misting benches: the last glasshouse before the gate. Misting vents
 * in the bench tops and the floor puff steam on a three-second cycle, so she
 * times each crossing between puffs while planters link the high benches and
 * the floor, down to the shore that rejoins the Gen-1 spine.
 */
export const CONSERVATORY_MISTING_BENCHES = {
  benches: beds([
    [1372, 1419, 15],
    [1423, 1449, 12],
    [1467, 1490, 7],
    [1515, 1560, 15],
    [1592, 1610, 6],
    [1642, 1665, 15],
    [1690, 1712, 6],
    [1737, 1760, 12],
  ]),
  vents: spots([
    [1388, 14, '^'],
    [1404, 14, '^'],
    [1433, 11, '^'],
    [1442, 11, '^'],
    [1474, 6, '^'],
    [1484, 6, '^'],
    [1524, 14, '^'],
    [1534, 14, '^'],
    [1544, 14, '^'],
    [1650, 14, '^'],
    [1658, 14, '^'],
    [1697, 5, '^'],
    [1705, 5, '^'],
    [1744, 11, '^'],
    [1752, 11, '^'],
  ]),
  planters: planterRun([
    [1453, 10],
    [1460, 8],
    [1494, 9],
    [1501, 11],
    [1508, 13],
    [1564, 13],
    [1571, 11],
    [1578, 9],
    [1585, 7],
    [1614, 8],
    [1621, 10],
    [1628, 12],
    [1635, 14],
    [1669, 13],
    [1676, 10],
    [1683, 8],
    [1716, 8],
    [1723, 11],
    [1730, 13],
    [1764, 13],
    [1771, 14],
  ]),
  foes: spots([
    [1446, 11, 'p'],
    [1480, 6, 'k'],
    [1552, 14, 'h'],
    [1600, 5, 'p'],
    [1709, 5, 'k'],
    [1756, 11, 'p'],
  ]),
  shore: { from: wing(1778), row: 15 },
} as const

/**
 * The Overripe Baron's arena. Phase two's seeds sprout at three spots, each
 * a low leaf (row 18) and a high leaf (row 16); phase three's stem hangs
 * from the roof, its tip out of jump reach from the floor.
 */
export const BARON_ARENA = {
  gate: conservatoryCol(398),
  checkpoint: conservatoryCol(390),
  floorRow: 21,
  sprouts: [conservatoryCol(404), conservatoryCol(413), conservatoryCol(422)],
  lowLeaf: 18,
  highLeaf: 16,
  stem: { col: conservatoryCol(413), row: 9 },
  juiceTicks: 70,
} as const

function conservatoryWingsRows(): string[][] {
  const grid = Array.from({ length: 24 }, () =>
    Array.from({ length: CONSERVATORY_WINGS_LENGTH }, () => '.'),
  )
  const put = (col: number, row: number, tile: string) => {
    grid[row]![col - CONSERVATORY_WINGS_START] = tile
  }
  const paint = (
    from: number,
    to: number,
    top: number,
    bottom: number,
    tile: string,
  ) => {
    for (let row = top; row <= bottom; row++)
      for (let col = from; col <= to; col++) put(col, row, tile)
  }
  const fern = CONSERVATORY_FERN_WING
  const palm = CONSERVATORY_PALM_HOUSE
  const orchid = CONSERVATORY_ORCHID_GALLERY
  // The fern wing: the checkpoint ledge, the well and the east wall.
  paint(fern.ledge.from, fern.ledge.to, fern.ledge.row, 23, '#')
  put(fern.checkpoint.col, fern.checkpoint.row, 'K')
  paint(fern.wall.from, fern.wall.to, fern.wall.top, 23, '#')
  for (const ledge of [fern.catwalk, fern.landing])
    paint(ledge.from, ledge.to, ledge.row, ledge.row, '=')
  put(wing(42), fern.catwalk.row - 1, 'l')
  for (const planter of [...fern.climb, ...fern.span])
    put(planter.col + 2, planter.row - 2, 'o')
  for (const local of [37, 40, 45, 87, 90, 93])
    put(wing(local), fern.catwalk.row - 1, 'o')
  // The palm house: the roof past its skylight and the roof ladder, floors
  // either side of the sunken bed, the palm crowns and trunks, the east dais
  // and door.
  paint(palm.skylight.to + 1, palm.right, palm.roof, palm.roof, 'B')
  paint(palm.wall, palm.wall, 1, 23, 'B')
  paint(palm.wall, palm.wall, palm.door.top, palm.door.bottom, '.')
  paint(palm.left, palm.bed.from - 1, palm.floor, 23, '#')
  paint(palm.dais.from, palm.dais.to, palm.dais.top, 23, '#')
  paint(
    palm.ladder.col,
    palm.ladder.col,
    palm.ladder.top,
    palm.ladder.bottom,
    '|',
  )
  // The roof cell east of the ladder is a one-way hatch lid, so she can
  // climb through (her body overlaps it) and still walk on it.
  put(palm.ladder.col + 1, palm.roof, '=')
  put(palm.checkpoint.col, palm.checkpoint.row, 'K')
  for (const crown of palm.crowns) {
    paint(crown.from, crown.to, crown.row, crown.row, '=')
    paint(crown.trunk, crown.trunk + 1, crown.row + 1, 23, 'B')
  }
  for (const local of [116, 126]) put(wing(local), palm.floor - 1, 'h')
  for (const planter of palm.planters)
    put(planter.col + 2, planter.row - 2, 'o')
  for (const local of [204, 207, 210]) put(wing(local), palm.dais.top - 1, 'o')
  // The roof: the lantern, its Gear, and the potting nook with its fruit.
  paint(
    palm.lantern.from,
    palm.lantern.to,
    palm.lantern.top,
    palm.lantern.bottom,
    'B',
  )
  put(palm.gear.col, palm.gear.row, '*')
  paint(palm.shed.from, palm.shed.to, palm.shed.top, palm.nook.top - 1, 'B')
  paint(palm.nook.to + 1, palm.shed.to, palm.nook.top, palm.nook.bottom, 'B')
  put(palm.fruit.col, palm.fruit.row, 'x')
  for (const local of [130, 140, 150, 180, 190])
    put(wing(local), palm.roof - 1, 'o')
  // The orchid gallery: the sill, the bench, the perch and the far shore.
  paint(orchid.sill.from, orchid.sill.to, orchid.sill.row, 23, '#')
  paint(
    orchid.bench.from,
    orchid.bench.to,
    orchid.bench.row,
    orchid.bench.row + 1,
    'B',
  )
  paint(
    orchid.perch.from,
    orchid.perch.to,
    orchid.perch.row,
    orchid.perch.row,
    '=',
  )
  paint(orchid.shore.from, wing(399), orchid.shore.row, 23, '#')
  put(wing(271), orchid.bench.row - 1, 'l')
  put(wing(386), orchid.shore.row - 2, '!')
  for (const planter of orchid.planters)
    put(planter.col + 2, planter.row - 2, 'o')
  for (const col of [orchid.bench.from + 2, orchid.bench.to - 2])
    put(col, orchid.bench.row - 1, 'o')
  for (let col = orchid.perch.from + 1; col < orchid.perch.to; col += 2)
    put(col, orchid.perch.row - 1, 'o')
  const terraces = CONSERVATORY_POTTING_TERRACES
  const tower = CONSERVATORY_TRELLIS_TOWER
  const mist = CONSERVATORY_MIST_HOUSE
  const vine = CONSERVATORY_VINE_GALLERY
  // Beds and islands stand from their tops to the bottom of the course.
  for (const bed of [...terraces.beds, ...mist.islands])
    paint(bed.from, bed.to, bed.top, 23, '#')
  for (const bench of terraces.benches)
    paint(bench.from, bench.to, bench.top, terraces.beds[6]!.top - 1, 'B')
  put(terraces.checkpoint.col, terraces.checkpoint.row, 'K')
  // The trellis tower: the well floor, the shelf and the roof girders.
  paint(tower.well.from, tower.well.to, tower.well.floor, 23, '#')
  paint(tower.shelf.from, tower.shelf.to, tower.shelf.row, tower.shelf.row, '=')
  for (const girder of tower.girders)
    paint(girder.from, girder.to, girder.top, girder.top + 1, 'B')
  // The vine gallery: the basket, the bench and the shore to the spine.
  paint(vine.basket.from, vine.basket.to, vine.basket.row, vine.basket.row, '=')
  paint(vine.bench.from, vine.bench.to, vine.bench.row, vine.bench.row + 1, 'B')
  // The watering walk, its sluice, and the palm spire to the spine.
  const sluice = CONSERVATORY_SLUICE
  const spire = CONSERVATORY_PALM_SPIRE
  paint(spire.walk.from, spire.walk.to, spire.walk.top, 23, '#')
  paint(
    sluice.shelf.from,
    sluice.shelf.to,
    sluice.shelf.row,
    sluice.shelf.row,
    '=',
  )
  put(sluice.fruit.col, sluice.fruit.row, 'x')
  put(sluice.plate.col, sluice.plate.row, '_')
  paint(sluice.gate.col, sluice.gate.col, 0, sluice.gate.top - 1, 'B')
  paint(
    sluice.gate.col,
    sluice.gate.col,
    sluice.gate.top,
    sluice.gate.bottom,
    'Z',
  )
  put(sluice.checkpoint.col, sluice.checkpoint.row, 'K')
  for (const crown of spire.crowns) {
    paint(crown.from, crown.to, crown.row, crown.row, '=')
    paint(crown.trunk, crown.trunk + 1, crown.row + 1, 23, 'B')
  }
  const benches = CONSERVATORY_MISTING_BENCHES
  for (const bench of benches.benches)
    paint(bench.from, bench.to, bench.top, 23, '#')
  paint(
    benches.shore.from,
    wing(CONSERVATORY_WINGS_LENGTH - 1),
    benches.shore.row,
    23,
    '#',
  )
  put(wing(1007), vine.bench.row - 1, 'l')
  for (const spot of [
    ...terraces.foes,
    ...tower.foes,
    ...mist.pistons,
    ...mist.foes,
    ...spire.foes,
    ...benches.vents,
    ...benches.foes,
  ])
    put(spot.col, spot.row, spot.tile)
  for (const planter of [
    ...terraces.planters,
    ...tower.climb,
    ...tower.descent,
    ...mist.planters,
    ...vine.planters,
    ...spire.planters,
    ...benches.planters,
  ])
    put(planter.col + 2, planter.row - 2, 'o')
  for (const local of [646, 650, 662, 666, 677, 690]) put(wing(local), 3, 'o')
  for (const local of [952, 955, 1005, 1010]) put(wing(local), 8, 'o')
  return grid
}

function hangingConservatoryRows(): string[] {
  const room = CONSERVATORY_GREENHOUSE
  const wings = conservatoryWingsRows()
  return CONSERVATORY_SPINE.map((line, row) => {
    const cells = [...line]
    // The Gen-1 greenhouse room gives way to the square Greenhouse Spin room.
    if (row <= 12) for (let col = 20; col <= 55; col++) cells[col] = '.'
    if (row >= room.roof && row <= room.bottom)
      for (let col = room.left; col <= room.right; col++) {
        const edge =
          row === room.roof ||
          row === room.bottom ||
          col === room.left ||
          col === room.right
        cells[col] = edge ? 'B' : row === room.floor ? '#' : '.'
      }
    if (row === room.floor) cells[room.exit.col] = 'E'
    if (row >= room.trellis.top && row <= room.trellis.bottom)
      cells[room.trellis.col] = 'B'
    // Tokens trace the stair the spin hangs.
    for (const [col, at] of [
      [28, 10],
      [30, 8],
      [29, 6],
    ] as const)
      if (row === at) cells[col] = 'o'
    // The Gear left its old ledge for the roof lantern; a token stays.
    if (cells[215] === '*') cells[215] = 'o'
    // The Baron's arena is bare floor: phase two's seeds grow its platforms.
    if (row === 16)
      for (const col of [405, 406, 407, 422, 423, 424]) cells[col] = '.'
    if (row === BARON_ARENA.floorRow - 1) cells[390] = 'K'
    return [
      ...cells.slice(0, CONSERVATORY_WINGS_START),
      ...wings[row]!,
      ...cells.slice(CONSERVATORY_WINGS_START),
    ].join('')
  })
}

export const HANGING_CONSERVATORY: StageDef = {
  code: '3-4',
  name: 'Hanging Conservatory',
  roofLanternGear: true,
  pilotSluiceOpen: true,
  planters: [
    ...CONSERVATORY_GREENHOUSE.planters,
    ...CONSERVATORY_FERN_WING.climb,
    ...CONSERVATORY_FERN_WING.span,
    ...CONSERVATORY_PALM_HOUSE.planters,
    ...CONSERVATORY_ORCHID_GALLERY.planters,
    ...CONSERVATORY_POTTING_TERRACES.planters,
    ...CONSERVATORY_TRELLIS_TOWER.climb,
    ...CONSERVATORY_TRELLIS_TOWER.descent,
    ...CONSERVATORY_MIST_HOUSE.planters,
    ...CONSERVATORY_VINE_GALLERY.planters,
    ...CONSERVATORY_PALM_SPIRE.planters,
    ...CONSERVATORY_MISTING_BENCHES.planters,
  ].map((planter) => ({ ...planter })),
  wildwater: {
    name: 'Greenhouse Spin',
    tap: { ...CONSERVATORY_GREENHOUSE.tap },
    pearl: { ...CONSERVATORY_GREENHOUSE.pearl },
    greenhouseSpin: true,
    spin: { ...CONSERVATORY_GREENHOUSE.spin },
    steps: [],
  },
  rows: hangingConservatoryRows(),
}

/**
 * Firefly Canopies' long expedition (GEN2-WORLDS 3-3), spliced into the Gen-1
 * spine at CANOPY_START, before its last clearing and goal. Dark groves, each
 * a different mix of root steps, pits, canopy ledges, moss lanterns and spring
 * hares, string together four set pieces: the dark canopy drop that hides the
 * Golden Gear (a moss lantern's glow is the tell), the treehouse village whose
 * houses are linked by ziplines over a ravine, the lantern bridge (the mid
 * checkpoint) and the false-swarm crossing Test. Swarms of exactly three
 * fireflies hover over every safe landing; a swarm of four marks a pit.
 */
export const CANOPY_START = 330
const CANOPY_GROVE_WIDTH = 120
type CanopyGrove = {
  name: string
  /** Floor row of each 24-column step. */
  floors: readonly [number, number, number, number, number]
  /** Pit width opening each step (the first never has one). */
  gaps: readonly [0, number, number, number, number]
  /** A one-way canopy ledge (step index) with a token row above it. */
  ledge: number
  /** Step whose head-high roots she crawls under, or -1. */
  crawl: number
  /** The gap a swarm of four hovers over. */
  lure: number
  foes: readonly { step: number; kind: 'l' | 'h' }[]
}
export const CANOPY_GROVES: readonly CanopyGrove[] = [
  {
    name: 'Glowworm hollow',
    floors: [21, 19, 19, 17, 21],
    gaps: [0, 3, 0, 4, 3],
    ledge: 2,
    crawl: -1,
    lure: 1,
    foes: [{ step: 2, kind: 'l' }],
  },
  {
    name: 'Mossback roots',
    floors: [21, 21, 18, 20, 21],
    gaps: [0, 0, 3, 3, 0],
    ledge: 1,
    crawl: 4,
    lure: 3,
    foes: [{ step: 1, kind: 'l' }],
  },
  {
    name: 'Hare warren',
    floors: [21, 20, 18, 18, 21],
    gaps: [0, 4, 0, 3, 4],
    ledge: 3,
    crawl: -1,
    lure: 4,
    foes: [{ step: 2, kind: 'h' }],
  },
  {
    name: 'Lantern copse',
    floors: [21, 19, 17, 19, 21],
    gaps: [0, 3, 3, 3, 3],
    ledge: 0,
    crawl: -1,
    lure: 2,
    foes: [
      { step: 1, kind: 'l' },
      { step: 3, kind: 'l' },
    ],
  },
  {
    name: 'Rootknot steps',
    floors: [21, 18, 18, 20, 21],
    gaps: [0, 2, 4, 0, 3],
    ledge: 3,
    crawl: 0,
    lure: 2,
    foes: [{ step: 4, kind: 'h' }],
  },
  {
    name: 'Owl hollow',
    floors: [21, 20, 17, 17, 21],
    gaps: [0, 3, 3, 0, 4],
    ledge: 1,
    crawl: 3,
    lure: 4,
    foes: [{ step: 3, kind: 'l' }],
  },
  {
    name: 'Bramble dip',
    floors: [21, 21, 19, 21, 19],
    gaps: [0, 4, 0, 4, 3],
    ledge: 2,
    crawl: -1,
    lure: 3,
    foes: [{ step: 2, kind: 'h' }],
  },
  {
    name: 'Sap terraces',
    floors: [21, 19, 17, 18, 21],
    gaps: [0, 0, 3, 3, 3],
    ledge: 0,
    crawl: 1,
    lure: 2,
    foes: [{ step: 4, kind: 'l' }],
  },
  {
    name: 'Dewfall glade',
    floors: [21, 18, 20, 18, 21],
    gaps: [0, 3, 3, 3, 3],
    ledge: 4,
    crawl: -1,
    lure: 1,
    foes: [
      { step: 2, kind: 'l' },
      { step: 4, kind: 'h' },
    ],
  },
  {
    name: 'Last light',
    floors: [21, 20, 19, 20, 21],
    gaps: [0, 3, 0, 3, 0],
    ledge: 2,
    crawl: 3,
    lure: 1,
    foes: [{ step: 1, kind: 'l' }],
  },
  {
    name: 'Glowcap shelf',
    floors: [21, 18, 18, 21, 20],
    gaps: [0, 3, 4, 3, 0],
    ledge: 1,
    crawl: -1,
    lure: 3,
    foes: [
      { step: 2, kind: 'h' },
      { step: 4, kind: 'l' },
    ],
  },
  {
    name: 'Spore stair',
    floors: [21, 20, 19, 18, 21],
    gaps: [0, 2, 2, 2, 4],
    ledge: 4,
    crawl: -1,
    lure: 4,
    foes: [{ step: 1, kind: 'l' }],
  },
  {
    name: 'Fallen log',
    floors: [21, 21, 21, 19, 21],
    gaps: [0, 4, 4, 0, 3],
    ledge: 1,
    crawl: 3,
    lure: 2,
    foes: [{ step: 3, kind: 'h' }],
  },
  {
    name: 'Moth hollow',
    floors: [21, 19, 18, 20, 21],
    gaps: [0, 3, 0, 3, 3],
    ledge: 2,
    crawl: 4,
    lure: 1,
    foes: [
      { step: 2, kind: 'l' },
      { step: 4, kind: 'h' },
    ],
  },
]

/** How many groves lead into each set piece, and out of the last. */
const CANOPY_GROVE_RUNS = [3, 3, 5, 5] as const
/** The dark canopy drop: a leaf deck over a ravine, holed twice. */
const CANOPY_DROP_LOCAL = CANOPY_GROVE_RUNS[0] * CANOPY_GROVE_WIDTH
const CANOPY_DROP_WIDTH = 60
/** The treehouse village: six houses linked by ziplines over a ravine. */
const VILLAGE_LOCAL =
  CANOPY_DROP_LOCAL +
  CANOPY_DROP_WIDTH +
  CANOPY_GROVE_RUNS[1] * CANOPY_GROVE_WIDTH
const HOUSE_LANDINGS = [19, 17, 15, 17, 15, 13] as const
const HOUSE_SPAN = 32
const VILLAGE_WIDTH = 12 + HOUSE_LANDINGS.length * HOUSE_SPAN + 26
/** The lantern bridge, with the mid checkpoint on its middle tower. */
const BRIDGE_LOCAL = VILLAGE_LOCAL + VILLAGE_WIDTH
const BRIDGE_WIDTH = 100
/** The false-swarm crossing Test. */
const CROSSING_LOCAL =
  BRIDGE_LOCAL + BRIDGE_WIDTH + CANOPY_GROVE_RUNS[2] * CANOPY_GROVE_WIDTH
const CROSSING_WIDTH = 100
export const CANOPY_LENGTH =
  CROSSING_LOCAL + CROSSING_WIDTH + CANOPY_GROVE_RUNS[3] * CANOPY_GROVE_WIDTH

/** A spine column once the expedition is spliced in. */
export function canopyCol(col: number): number {
  return col >= CANOPY_START ? col + CANOPY_LENGTH : col
}

const at = (local: number) => CANOPY_START + local

/** The Golden Gear's ledge under the leaf deck (absolute columns). */
export const CANOPY_DROP = {
  deck: {
    row: 15,
    from: at(CANOPY_DROP_LOCAL + 8),
    to: at(CANOPY_DROP_LOCAL + 53),
  },
  /** Fall through this hole holding right: the lantern ledge catches her. */
  hole: { from: at(CANOPY_DROP_LOCAL + 22), to: at(CANOPY_DROP_LOCAL + 25) },
  ledge: {
    row: 21,
    from: at(CANOPY_DROP_LOCAL + 26),
    to: at(CANOPY_DROP_LOCAL + 31),
  },
  lantern: { col: at(CANOPY_DROP_LOCAL + 27), row: 20 },
  gear: { col: at(CANOPY_DROP_LOCAL + 29), row: 20 },
  /** The springstep at the ledge's end bounces her back up through this hole. */
  spring: { col: at(CANOPY_DROP_LOCAL + 31), row: 20 },
  exit: { from: at(CANOPY_DROP_LOCAL + 30), to: at(CANOPY_DROP_LOCAL + 32) },
  ravine: { from: at(CANOPY_DROP_LOCAL + 6), to: at(CANOPY_DROP_LOCAL + 53) },
} as const

/** Each treehouse: landing deck, middle branch, top deck and zipline handle. */
export const CANOPY_TREEHOUSES = HOUSE_LANDINGS.map((landing, index) => {
  const base = VILLAGE_LOCAL + 12 + index * HOUSE_SPAN
  return {
    landing: { row: landing, from: at(base), to: at(base + 6) },
    branch: { row: landing - 3, from: at(base + 5), to: at(base + 10) },
    top: { row: landing - 6, from: at(base + 9), to: at(base + 14) },
    trunk: { from: at(base + 2), to: at(base + 3) },
    handle: { col: at(base + 14), row: landing - 8 },
  }
})
export const CANOPY_VILLAGE = {
  ravine: {
    from: at(VILLAGE_LOCAL + 10),
    to: at(VILLAGE_LOCAL + VILLAGE_WIDTH - 12),
  },
  farBank: at(VILLAGE_LOCAL + VILLAGE_WIDTH - 11),
} as const
export const CANOPY_ZIPLINES = CANOPY_TREEHOUSES.map((house, index) => {
  const next = CANOPY_TREEHOUSES[index + 1]
  return {
    from: house.handle,
    to: next
      ? { col: next.landing.from + 1, row: next.landing.row - 2 }
      : { col: CANOPY_VILLAGE.farBank + 2, row: 19 },
  }
})

/** The lantern bridge: one-way planks over a chasm, broken twice. */
export const LANTERN_BRIDGE = {
  row: 17,
  from: at(BRIDGE_LOCAL + 6),
  to: at(BRIDGE_LOCAL + 93),
  breaks: [
    { from: at(BRIDGE_LOCAL + 20), to: at(BRIDGE_LOCAL + 22) },
    { from: at(BRIDGE_LOCAL + 64), to: at(BRIDGE_LOCAL + 66) },
  ],
  tower: { from: at(BRIDGE_LOCAL + 42), to: at(BRIDGE_LOCAL + 48), top: 15 },
  checkpoint: { col: at(BRIDGE_LOCAL + 45), row: 14 },
  lanterns: [10, 26, 36, 54, 70, 86].map((offset) => ({
    col: at(BRIDGE_LOCAL + offset),
    row: 16,
  })),
} as const

/**
 * The false-swarm crossing: stepping stones over a dark chasm. A swarm of
 * three hovers over every true stone; at each of three forks a swarm of four
 * hovers where the rhythm says the next stone should be, over open air.
 */
const CROSSING_STONES = [
  [10, 18],
  [15, 16],
  [20, 13],
  [26, 14],
  [31, 15],
  [36, 15],
  [41, 12],
  [47, 13],
  [52, 15],
  [58, 14],
  [63, 11],
  [69, 13],
  [75, 15],
  [81, 17],
  [87, 18],
] as const
/** Where each lure says the next stone stands: straight ahead, over the pit. */
const CROSSING_LURES = [
  [23, 16],
  [44, 15],
  [66, 14],
] as const
export const FALSE_SWARM_CROSSING = {
  bank: 19,
  from: at(CROSSING_LOCAL + 6),
  to: at(CROSSING_LOCAL + 91),
  farBank: at(CROSSING_LOCAL + 92),
  stones: CROSSING_STONES.map(([col, row]) => ({
    col: at(CROSSING_LOCAL + col),
    row,
  })),
  lures: CROSSING_LURES.map(([col, row]) => ({
    col: at(CROSSING_LOCAL + col),
    row,
  })),
  checkpoint: { col: at(CROSSING_LOCAL + 5), row: 18 },
} as const

/**
 * The treetop secret (GEN2-WORLDS 3-3, to sky-2): a single blue firefly by
 * the path flits up the hidden branches and through the one gap in the leaf
 * roof, off the top of the screen, to the Bypass Valve in the treetop.
 */
export const CANOPY_TREETOP = {
  firefly: { col: 184, row: 15 },
  trail: [
    { col: 187, row: 12 },
    { col: 191, row: 9 },
    { col: 193, row: 6 },
    { col: 195, row: 5 },
    { col: 198, row: 2 },
  ],
  branches: [
    { row: 14, from: 186, to: 188 },
    { row: 11, from: 190, to: 193 },
  ],
  roof: { row: 8, from: 178, to: 206, gap: { from: 192, to: 194 } },
  crown: { row: 5, from: 196, to: 200 },
  valve: { col: 198, row: 4 },
} as const

/** Lights On wakes two sleeping spring hares in the sealed treehouse. */
export const LIGHTS_ON_HARES = [
  { col: 47, row: 9 },
  { col: 51, row: 3 },
] as const

type Swarm = NonNullable<StageDef['fireflies']>[number]

function buildCanopyExpedition() {
  const width = CANOPY_LENGTH
  const cells = Array.from({ length: 24 }, () =>
    Array.from({ length: width }, () => '.'),
  )
  const fireflies: Swarm[] = []
  const put = (col: number, row: number, ch: string) => {
    if (col >= 0 && col < width && row >= 0 && row < 24) cells[row]![col] = ch
  }
  const fill = (
    from: number,
    to: number,
    top: number,
    bottom: number,
    ch: string,
  ) => {
    for (let row = top; row <= bottom; row++)
      for (let col = from; col <= to; col++) put(col, row, ch)
  }
  const swarm = (col: number, row: number, count: 3 | 4) =>
    fireflies.push({ col: at(col), row, count })
  const local = (col: number) => col - CANOPY_START

  const grove = (start: number, def: CanopyGrove) => {
    for (let step = 0; step < 5; step++) {
      const from = start + step * 24
      const floor = def.floors[step]!
      const gap = def.gaps[step]!
      fill(from + gap, from + 23, floor, 23, '#')
      if (gap) {
        const before = def.floors[step - 1]!
        swarm(from + gap + 1, floor - 3, 3)
        if (step === def.lure)
          swarm(from + Math.floor(gap / 2), Math.max(floor, before) + 1, 4)
        for (let col = from; col < from + gap; col++)
          put(col, Math.min(floor, before) - 4, 'o')
      }
      if (step === def.ledge) {
        fill(from + 8, from + 15, floor - 4, floor - 4, '=')
        for (let col = from + 9; col <= from + 14; col++)
          put(col, floor - 6, 'o')
      }
      if (step === def.crawl)
        fill(from + 6, from + 17, floor - 2, floor - 2, 'B')
      for (const foe of def.foes)
        if (foe.step === step) put(from + 19, floor - 1, foe.kind)
    }
  }

  let groveIndex = 0
  const nextGroves = (start: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const def = CANOPY_GROVES[groveIndex++ % CANOPY_GROVES.length]!
      grove(start + i * CANOPY_GROVE_WIDTH, def)
    }
  }
  nextGroves(0, CANOPY_GROVE_RUNS[0])

  // The dark canopy drop: stairs up to a leaf deck spanning a ravine.
  {
    const d = CANOPY_DROP
    const start = CANOPY_DROP_LOCAL
    fill(start, start + 5, d.deck.row + 3, 23, '#')
    fill(local(d.deck.from), local(d.deck.to), d.deck.row, d.deck.row, 'B')
    fill(local(d.hole.from), local(d.hole.to), d.deck.row, d.deck.row, '.')
    fill(local(d.exit.from), local(d.exit.to), d.deck.row, d.deck.row, '.')
    fill(local(d.ledge.from), local(d.ledge.to), d.ledge.row, d.ledge.row, 'B')
    put(local(d.lantern.col), d.lantern.row, '{')
    put(local(d.gear.col), d.gear.row, '*')
    put(local(d.spring.col), d.spring.row, 's')
    fill(local(d.deck.to) + 1, start + CANOPY_DROP_WIDTH - 1, 21, 23, '#')
    for (let col = local(d.deck.from) + 2; col < local(d.deck.to); col += 4)
      if (col < local(d.hole.from) - 1 || col > local(d.exit.to) + 1)
        put(col, d.deck.row - 2, 'o')
    swarm(local(d.hole.from) - 4, d.deck.row - 3, 3)
    swarm(local(d.exit.to) + 4, d.deck.row - 3, 3)
  }
  nextGroves(CANOPY_DROP_LOCAL + CANOPY_DROP_WIDTH, CANOPY_GROVE_RUNS[1])

  // The treehouse village.
  {
    const start = VILLAGE_LOCAL
    fill(start, start + 9, 21, 23, '#')
    for (const house of CANOPY_TREEHOUSES) {
      fill(
        local(house.trunk.from),
        local(house.trunk.to),
        house.landing.row + 1,
        23,
        'B',
      )
      fill(
        local(house.landing.from),
        local(house.landing.to),
        house.landing.row,
        house.landing.row,
        '=',
      )
      fill(
        local(house.branch.from),
        local(house.branch.to),
        house.branch.row,
        house.branch.row,
        '=',
      )
      fill(
        local(house.top.from),
        local(house.top.to),
        house.top.row,
        house.top.row,
        '=',
      )
      for (
        let col = local(house.top.from);
        col < local(house.top.to) - 1;
        col++
      )
        put(col, house.top.row - 2, 'o')
      swarm(local(house.handle.col), house.handle.row - 2, 3)
    }
    fill(local(CANOPY_VILLAGE.farBank), start + VILLAGE_WIDTH - 1, 21, 23, '#')
  }

  // The lantern bridge.
  {
    const b = LANTERN_BRIDGE
    const start = BRIDGE_LOCAL
    fill(start, start + 5, 21, 23, '#')
    fill(local(b.from) - 1, local(b.from) - 1, b.row, 20, '#')
    fill(local(b.from), local(b.to), b.row, b.row, '=')
    for (const gap of b.breaks) {
      fill(local(gap.from), local(gap.to), b.row, b.row, '.')
      swarm(local(gap.to) + 2, b.row - 3, 3)
      for (let col = local(gap.from); col <= local(gap.to); col++)
        put(col, b.row - 4, 'o')
    }
    swarm(local(b.breaks[1]!.from) + 1, b.row + 3, 4)
    for (const offset of [14, 30, 58, 78])
      fill(start + offset, start + offset, b.row + 1, 23, 'B')
    fill(local(b.tower.from), local(b.tower.to), b.tower.top, 23, 'B')
    put(local(b.checkpoint.col), b.checkpoint.row, 'K')
    for (const lamp of b.lanterns) put(local(lamp.col), lamp.row, '{')
    put(start + 33, b.row - 1, 'l')
    put(start + 74, b.row - 1, 'l')
    fill(local(b.to) + 1, start + BRIDGE_WIDTH - 1, 21, 23, '#')
    fill(local(b.to) + 1, local(b.to) + 1, b.row, 20, '#')
  }
  nextGroves(BRIDGE_LOCAL + BRIDGE_WIDTH, CANOPY_GROVE_RUNS[2])

  // The false-swarm crossing Test.
  {
    const c = FALSE_SWARM_CROSSING
    const start = CROSSING_LOCAL
    fill(start, start + 5, c.bank, 23, '#')
    fill(start, start, 21, 23, '#')
    put(local(c.checkpoint.col), c.checkpoint.row, 'K')
    for (const stone of c.stones) {
      fill(local(stone.col), local(stone.col) + 1, stone.row, stone.row, 'B')
      swarm(local(stone.col), stone.row - 3, 3)
    }
    for (const lure of c.lures) swarm(local(lure.col), lure.row - 2, 4)
    fill(local(c.farBank), start + CROSSING_WIDTH - 1, c.bank, 23, '#')
  }
  nextGroves(CROSSING_LOCAL + CROSSING_WIDTH, CANOPY_GROVE_RUNS[3])

  return { rows: cells.map((line) => line.join('')), fireflies }
}

export const CANOPY_EXPEDITION = buildCanopyExpedition()

export const WORLD_THREE: StageDef[] = [
  {
    code: '3-1',
    name: 'Apricot Slope',
    canopyGear: true,
    pilotLedges: [...APRICOT_HARE_CLIFF.pilotLedges],
    hareHutch: {
      from: APRICOT_HARE_CLIFF.shaft.from,
      to: APRICOT_HARE_CLIFF.shaft.to,
    },
    wildwater: {
      name: 'Harvest Wind',
      tap: { col: 78, row: 5 },
      pearl: { col: 104, row: 9 },
      harvestWind: { from: 81, to: 106, top: 5, bottom: 9 },
      steps: [],
    },
    switchBlocks: [{ chapel: '3-c', row: 18, from: 10, to: 14 }],
    rows: [
      '...........................................................................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.....................................................................................................................................................................................................................................................',
      '.............................BBBBBBBBBBBBBBBBBBBBBB........................B.................................B.....................................................................................................................................................................................................................................................',
      '.............................B....................B........................B.................................B.....................................................................................................................................................................................................................................................',
      '.............................B..............o.o.o.B........................B.................................B.....................................................................................................................................................................................................................................................',
      '.............................B............|#######B........................B.................................B.............................................*.......................................................................................................................................................................................................',
      '.............................B............|.......B........................B#E##|............................B............ooo............................====..................oooo................................................................................................................................................................................',
      '.............................B............|.......B........................B....|............................B..........|=====.......................ooo...........................................................................................................................................................................................................',
      '.............................B............|.......B........................B....|............................B..........|......................................................====................................................................................................................................................................................',
      '.............................B............|.......B........................B....|............................B..........|............................===...........................................................................................................................................................................................................',
      '.............................B............|.......B........................B#################################B..........|.........ooo........................................................................................................................................................................BBB...................................................',
      '.............................B............|.......B........................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB..........|....................................................oooooooooo......................................................................................................................BBB............ooo....................................',
      '.............................B............|.......B.........................oooo........................................|................................===................BBBBBBBBBBBB.....................................................................................................................BBB...................................................',
      '.............................B##E#################B..........................................oooo.......................|......###########...............................==......................................................................................oooo..................oooo..................BBB...................................................',
      '.............................BBBBBBBBBBBBBBBBBBBBBB.........................====........................................|......###########.......................................h...........................................................................................................................BBB...........#########...............................',
      '............................................................................................######......................|.################...........===.................BBBBBBBBBBBBBBB........................................................................######.................====..................BBB...........#############...........................',
      '....................oooo....................................................................######......................|.####################.......................===........................................................................................######.......................................ooo.......#################...........................',
      '....................................................ooo..................................############.............K.x#########################...................1....x.........h....................................................ooo........................######...............................###################################...........................',
      '.....................l....................................................l..............############......####################################################################################.............................ooo..oo.........................====######..........................!....#######################################.......................',
      '...................BBBBBB...................oo..oo..BBB.........######################################################################################################################################...............................BBB........................######........##############################################################.......................',
      '............................................................x...######################################################################################################################################...........########...BBB..BB........#######..............######........##############################################################.......................',
      '..@........................l.....########...BB..BB.......#############################################################################################################################################...l.......########..................#####################################################################################################..............G....',
      '#########D##D############################................################################################################################################################################################################..................########################################################################################################################',
      '#########################################................################################################################################################################################################################..................########################################################################################################################',
      '#########################################................################################################################################################################################################################..................########################################################################################################################',
    ].map((line, row) => {
      const crown = APRICOT_CROWN
      const { start } = APRICOT_GROVE
      const cells = [
        ...(line.slice(0, start) + orchardGroveRow(row) + line.slice(start)),
      ]
      // The old ledge-top Gear becomes coins; the Gear moves into the crown.
      if (row === 4) cells[155] = 'o'
      if (row === crown.entry.row) cells[crown.entry.col] = 'D'
      const hc = APRICOT_HARE_CLIFF
      for (let col: number = hc.step.from; col <= hc.step.to; col++)
        cells[col] = row >= hc.step.top ? '#' : '.'
      if (row === hc.checkpoint.row) cells[hc.checkpoint.col] = 'K'
      for (let col: number = hc.pit.from; col <= hc.pit.to; col++)
        cells[col] = row >= hc.shaft.floor ? '#' : '.'
      cells[hc.wall.col] =
        row >= hc.wall.doorTop && row < hc.shaft.floor ? '.' : '#'
      for (let col: number = hc.shaft.from; col <= hc.shaft.to; col++) {
        let cell = row >= hc.shaft.floor ? '#' : '.'
        if (row === hc.ledge.row) cell = '='
        if (hc.hares.some((h) => h.col === col && h.row === row)) cell = 'h'
        cells[col] = cell
      }
      for (let col: number = hc.cliff.from; col <= hc.cliff.to; col++) {
        let cell = row >= hc.cliff.top ? '#' : '.'
        if (row === hc.coins.row && col >= hc.coins.from && col <= hc.coins.to)
          cell = 'o'
        cells[col] = cell
      }
      cells.push(line[line.length - 1]!)
      for (let col: number = crown.left; col <= crown.right; col++) {
        let cell = '.'
        if (
          row <= crown.roof ||
          row > crown.floor ||
          col === crown.left ||
          col === crown.right
        )
          cell = 'B'
        else if (row === crown.floor) cell = '#'
        else if (
          (row === crown.low.row &&
            col >= crown.low.from &&
            col <= crown.low.to) ||
          (row === crown.high.row &&
            col >= crown.high.from &&
            col <= crown.high.to)
        )
          cell = '='
        else if (
          row === crown.floor - 1 &&
          (crown.fruits as readonly number[]).includes(col)
        )
          cell = 'x'
        else if (row === crown.gear.row && col === crown.gear.col) cell = '*'
        else if (row === crown.gear.row - 1 && col === crown.gear.col)
          cell = 'B'
        if (crown.plates.some((p) => p.col === col && p.row === row)) cell = '_'
        if (crown.sluice.some((z) => z.col === col && z.row === row)) cell = 'Z'
        if (row === crown.exit.row && col === crown.exit.col) cell = 'E'
        cells.push(cell)
      }
      return cells.join('')
    }),
  },
  {
    code: '3-2',
    name: 'Rootcellar',
    // Past the sluice in the sealed, weight-gated root tunnel: set the
    // springfruit on the plate and carry the lantern through to see it.
    secretExit: { col: 85, row: 7 },
    lanternValve: true,
    dark: true,
    rootCurtains: ROOTCELLAR_CURTAINS.map((curtain) => ({ ...curtain })),
    plateLocks: [
      { ...ROOTCELLAR.shelf.lock },
      { ...ROOTCELLAR.barrelRoom.lock },
    ],
    crumblingRoots: true,
    lanternFlicker: { ...ROOTCELLAR.test.flicker },
    hareAlcove: {
      ...ROOTCELLAR.alcove,
      hare: { ...ROOTCELLAR.alcove.hare },
    },
    ciderBarrels: ROOTCELLAR.barrelRoom.barrels.map((barrel) => ({
      ...barrel,
    })),
    wildwater: {
      name: 'Roots Wake',
      tap: { ...ROOTCELLAR.wake.tap },
      pearl: { ...ROOTCELLAR.wake.pearl },
      steps: [],
      rootsWake: ROOTCELLAR.wake.roots.map((root) => ({ ...root })),
    },
    rows: [
      '....................................................................................................................................................................................................................................................................................................................................................................................................................',
      '..............................................................BBBBBBBBBBBBBBBBBBBBBBBBBB....BBBBBBBBBBBBBBBBBBBBBBBBBBB.BBBBBBBBBBBBBBBBBBBBBB......................................................................................................................................................................................................................................................................',
      '..............................................................B........................B....B.......BBBBBB...BBBB.....B.B....................B................................................................................................................................................................................................oooo..................................................................',
      '..............................................................B........................B....B.........................B.B....................B......................................................................................................................................................................................................................................................................',
      '..............................................................B........................B....B....o......o.........o...B.B....................B........................................................................o.......................................................................................................................====..................................................................',
      '..............................................................B........................B....B#E#######################B.B....................B......................................................................====............................................................................................................................................................................................',
      '..............................................................B...............Z........B....BBBBBBBBBBBBBBBBBBBBBBBBBBB.B....................B..................................................................ooo...............................................................................................oooo..............................................................................................',
      '..............................................................B.....x._.......Z...o.o..B..............oooooo............B...............o.o..B..........................................................................................oooooo....................oooo......................................................................oooooooooo..............................................................',
      '..............................................................B##E#####################B................................B..........=========.B..................................................................===..............................................................................................######....................BBBBBBBBBBBB.............................................................',
      '.......................oooo.........................oooooo....BBBBBBBBBBBBBBBBBBBBBBBBBB.............########...........B........o...........B.........................................................................................########...................====...........................................######.................==..........................................................................',
      '.....................................................................................................########...........B.....=======........B.........................................................................................########......................................oooo........................######.........................h...................................................................',
      '.......................====........................########..........................................########...........B....................B......................................................................===................########..............................................................====######.................BBBBBBBBBBBBBBB.............oo..oo..........................................',
      '...................................................########..........................................########...........B#E##################B.........................................................................................########......................................====........................######.............===.....................................ooo.....................................',
      '...................................................########..........................................########...........BBBBBBBBBBBBBBBBBBBBBB...............................................ooo.......................................########..................................................................######........................l....................BB..BB..........................................',
      '.....................oooooooooo....................########..........................................########............................................................oooo........................####.......===....................########..................h.................................###############################################################..........BBB...#######...........................',
      '....................BBBBBBBBBBBB...................########................oooo......................########........................................................................................####..............................########........#####################..................!....###############################################################................#######...........................',
      '.................==................................########.......................................s..########.........................oo.................................====.............###############...........................s..########........###########################################################################################################................#######...........................',
      '.........................h.........................########...............######.........############################......................ooo...ooo.................................#############################################################################################################################################################################................###########.......................',
      '.................BBBBBBBBBBBBBBB................s..########............############......############################.......K.........BB.............................................#############################################################################################################################################################################................###########.......................',
      '.............===.......................############################################################################################........BBB...BBB..#######.....................################################################################################################################################################################################................###########.......................',
      '..@...{.................l..............############################################################################################...................#######..........l..........################################################################################################################################################################################................###############...................',
      '#########D##D##D###################################################################################################################...................############################################################################################################################################################################################################................##################################',
      '###################################################################################################################################...................############################################################################################################################################################################################################................##################################',
      '###################################################################################################################################...................############################################################################################################################################################################################################................##################################',
    ].map((line, row) => line + ROOTCELLAR_CELLARS[row]!),
  },
  {
    code: '3-3',
    name: 'Firefly Canopies',
    secretExit: CANOPY_TREETOP.valve,
    dark: true,
    fireflies: [
      { col: 19, row: 17, count: 3 },
      { col: 25, row: 18, count: 3 },
      { col: 29, row: 19, count: 3 },
      { col: 22, row: 22, count: 4 },
      { col: 35, row: 19, count: 3 },
      {
        ...CANOPY_TREETOP.firefly,
        count: 1,
        blue: true,
        trail: [...CANOPY_TREETOP.trail],
      },
      ...CANOPY_EXPEDITION.fireflies,
    ],
    ziplines: CANOPY_ZIPLINES,
    wildwater: {
      name: 'Lights On',
      tap: { col: 39, row: 10 },
      pearl: { col: 50, row: 4 },
      lightsOn: true,
      steps: [
        { row: 7, from: 42, to: 45 },
        { row: 4, from: 46, to: 52 },
      ],
      hares: [...LIGHTS_ON_HARES],
    },
    switchBlocks: [
      { chapel: '3-c', row: 18, from: 5, to: 8 },
      { chapel: '3-c', row: 16, from: 9, to: 12 },
      { chapel: '3-c', row: 14, from: 13, to: 16 },
    ],
    rows: [
      '..................................BBBBBBBBBBBBBBBBBBBBBBBBBB........................................................................................................................................................................................................................................................................................................................',
      '..................................B........................B........................................................................................................................................................................................................................................................................................................................',
      '..................................B........................B........................................................................................................................................................................................................................................................................................................................',
      '..................................B........................B........................................................................................................................................................................................................................................................................................................................',
      '..................................B........................B.........................................................................................................................................................................................................................................oooooo.........................................................................',
      '..................................B........................B........................................................................................................................................=====...........................................................................................................................................................................',
      '..................................B........................B......................................................................................................................................................................................................................oooo..............########........................................................................',
      '..................................B........................B.........................................................................................................................................o.o.o.o........................................................................................########........................................................................',
      '..................................B........................B......................................................................................................................BBBBBBBBBBBBBB...BBBBBBBBBBBB..........................................oooo.....................====..............########........................................................................',
      '..................................B........................B........................................................................................................................................................................................................................................########........................................................................',
      '..................................B##E#####################B.............................................................................................................................................................................................====.......................................########........................................................................',
      '..................................BBBBBBBBBBBBBBBBBBBBBBBBBB..................................................................................................................................====................ooo...........oo..oo..ooo.........................................................########........................................................................',
      '...............................................................................................................................................................ooo..ooo.............................................................................................................................########........................................................................',
      '.............oooo...................................oooo........................................................................................................................................................................BB..BB..BBB.......................!..............h...............s..########........................................................................',
      '.............................................................................oooo.........................................BBB.............................oo...BBB..BBB...................===...................##############...............##########################################################################............................BBB..............................',
      '...................................................######.....................................oooo........................BBB..............ooo..................................................................##############...............##########################################################################............................BBB..............................',
      '...................................................######....................====...............h.........................BBB.............................BB.....................####...................+..###################...............##########################################################################............................BBB..............................',
      '..................ooo..............................######....................................######.......................BBB....................................................#############################################...............###############################################################################.......................BBB..............................',
      '........................ooo....................====######....................................######.......................BBB............##############...................####################################################...............###############################################################################.......................BBB..............................',
      '..................BBB........oo....................######.................................############....................BBB.......###################...................####################################################...............###############################################################################.......................BBB..............................',
      '..@.....................BBB........................######..................l..............############.............K......ooo.......###################...................####################################################...............####################################################################################..h...............ooo.......####..............G....',
      '########D#######.............BB...#####################################################################################################################...................####################################################...............#######################################################################################################################################',
      '################..................#####################################################################################################################...................####################################################...............#######################################################################################################################################',
      '################..................#####################################################################################################################...................####################################################...............#######################################################################################################################################',
    ].map(
      (line, row) =>
        line.slice(0, CANOPY_START) +
        CANOPY_EXPEDITION.rows[row] +
        line.slice(CANOPY_START),
    ),
  },
  HANGING_CONSERVATORY,
]

/**
 * Parade Street's parade (GEN2-WORLDS.md 4-1: "Introduce auto-scroll on
 * conveyor floats"): a west reviewing stand, an open street the parade rolls
 * down under a forced scroll, and an east stand before the goal valve.
 */
// The original approach ends on the west reviewing stand. Extend it with
// six distinct midway acts, preserving every Gen-1 landmark and moving the
// whole authored parade (including both docks and its optional routes).
export const PARADE_APPROACH_START = 388
export const PARADE_ACT_WIDTH = 144
export const PARADE_ACTS = [
  {
    name: 'Ticket awnings',
    floors: [21, 20, 18, 19, 21],
    belt: '>',
    deck: 'P',
    crawl: true,
    foe: 'n',
  },
  {
    name: 'Clockwork workshop',
    floors: [21, 19, 17, 19, 21],
    belt: '<',
    deck: 'L',
    crawl: false,
    foe: 'j',
  },
  {
    name: 'Paper kite avenue',
    floors: [21, 20, 21, 19, 21],
    belt: '>',
    deck: 'P',
    crawl: false,
    foe: 'y',
  },
  {
    name: 'Costume sheds',
    floors: [21, 19, 18, 20, 21],
    belt: '<',
    deck: 'L',
    crawl: true,
    foe: 'n',
  },
  {
    name: 'Wind-up balconies',
    floors: [21, 19, 17, 19, 21],
    belt: '>',
    deck: 'P',
    crawl: false,
    foe: 'j',
  },
  {
    name: 'Marshal staging yard',
    floors: [21, 20, 18, 20, 21],
    belt: '<',
    deck: 'L',
    crawl: false,
    foe: 'r',
  },
] as const
export const PARADE_APPROACH_LENGTH = PARADE_ACTS.length * PARADE_ACT_WIDTH
export const PARADE_START = PARADE_APPROACH_START + PARADE_APPROACH_LENGTH

function paradeApproachRow(row: number): string {
  return Array.from({ length: PARADE_APPROACH_LENGTH }, (_, index) => {
    const actIndex = Math.floor(index / PARADE_ACT_WIDTH)
    const act = PARADE_ACTS[actIndex]!
    const col = index % PARADE_ACT_WIDTH
    const floor = act.floors[Math.min(4, Math.floor(col / 28))]!
    if (row >= floor) {
      if (row === floor && col >= 7 && col <= 22) return act.belt
      if (row === floor && col >= 96 && col <= 106)
        return act.belt === '>' ? '<' : '>'
      return '#'
    }
    if (act.crawl && row === floor - 2 && col >= 9 && col <= 18) return 'B'
    if (row === floor - 1) {
      if (col === 137 && (actIndex === 1 || actIndex === 3)) return 'K'
      if (col === 121) return act.foe
      if (col > 8 && col < 136 && (col + actIndex * 3) % 13 === 0) return 'o'
    }
    // Optional prize platforms: climb with the lift or piston, or take the
    // floor route. Every act returns to the dock's floor height.
    const prizeFloor = act.floors[2]
    if (col === 66 && row === prizeFloor - 4) return act.deck
    if (col >= 73 && col <= 81) {
      if (row === prizeFloor - 5) return '='
      if (row === prizeFloor - 6 && col % 2 === 0) return 'o'
    }
    return '.'
  }).join('')
}
const PARADE_DOCK = 5
export const PARADE_STREET_WIDTH = 62
export const PARADE_LENGTH = PARADE_DOCK * 2 + PARADE_STREET_WIDTH
const PARADE_FLOOR = 21
/** Float decks: five tiles wide with a two-tile hop between them. */
const PARADE_DECK = 5
const PARADE_HOP = 2
const PARADE_FLOAT_COUNT = 5

function buildParadeStreet(): string[] {
  return Array.from({ length: 24 }, (_, row) => {
    if (row < PARADE_FLOOR) return '.'.repeat(PARADE_LENGTH)
    const dock = '#'.repeat(PARADE_DOCK)
    return dock + '.'.repeat(PARADE_STREET_WIDTH) + dock
  })
}

const PARADE_DECKS = Array.from({ length: PARADE_FLOAT_COUNT }, (_, k) => ({
  col: PARADE_START + PARADE_DOCK + k * (PARADE_DECK + PARADE_HOP),
  w: PARADE_DECK,
}))
const PARADE_LAST_EDGE =
  PARADE_DECKS[PARADE_DECKS.length - 1]!.col + PARADE_DECK

export const PARADE_FLOATS: NonNullable<StageDef['paradeFloats']> = {
  row: PARADE_FLOOR,
  speed: 0.5,
  // The lead float pulls up flush against the east stand.
  travel: PARADE_START + PARADE_DOCK + PARADE_STREET_WIDTH - PARADE_LAST_EDGE,
  decks: PARADE_DECKS,
  bandstand: 2,
  interiors: [1, 3],
  golems: [
    { float: 1, offset: 54 },
    { float: 3, offset: 54 },
  ],
  balloon: {
    float: 4,
    steps: [
      { x: 48, rise: 48, w: 24 },
      { x: 16, rise: 96, w: 32 },
    ],
    gear: { x: 32, rise: 116 },
  },
  // Striding in the hop behind the balloon float, head bobbing with each step.
  stiltWalker: { float: 4, x: -28, rise: 64, w: 22 },
}

export const PARADE_SCROLL: NonNullable<StageDef['autoScroll']> = {
  from: PARADE_START + 2,
  to: PARADE_START + PARADE_LENGTH - 2,
  speed: 1,
}

const PARADE_STREET = buildParadeStreet()

/** The midpoint ticket window on the safe approach beneath the upper rail. */
export const MIRROR_TICKET_WINDOW = { col: 200, row: 20 } as const

/** A sealed mirror above a shallow, safe secret pocket near the ticket window. */
export const MIRROR_CRACK = {
  from: 206,
  to: 208,
  row: 21,
  boots: { col: 209, row: 20 },
  exit: { col: 207, row: 22 },
} as const

/**
 * The Reflection Arcade (GEN2-WORLDS 4-h pacing): a run of funhouse booths
 * between the approach and the ticket hall. Every booth is built mirror-
 * symmetric about its centre, so the way in reads as the way out reflected:
 * a stair of one-way ledges up to a high bridge over a central pit, block
 * pillars and a floor foe. Booths cycle a low variant (a two-tile pit to hop),
 * a middle one and a high one (a six-tile pit only the bridge crosses). The
 * sixth booth holds the arcade checkpoint.
 */
export const MIRROR_ARCADE_START = 370
export const MIRROR_BOOTH_WIDTH = 44
export const MIRROR_BOOTHS = [
  { pit: 2, foe: 'r' },
  { pit: 4, foe: 'p' },
  { pit: 6, foe: 'j' },
  { pit: 2, foe: 'p' },
  { pit: 4, foe: 'j' },
  { pit: 6, foe: 'r', checkpoint: true },
  { pit: 2, foe: 'j' },
  { pit: 4, foe: 'r' },
  { pit: 6, foe: 'p' },
  { pit: 2, foe: 'r' },
  { pit: 4, foe: 'p' },
  { pit: 6, foe: 'j' },
  { pit: 2, foe: 'p' },
  { pit: 4, foe: 'j' },
  { pit: 6, foe: 'r' },
  { pit: 2, foe: 'j' },
] as const
export const MIRROR_ARCADE_WIDTH = MIRROR_BOOTHS.length * MIRROR_BOOTH_WIDTH

/** One booth cell at offset `o` (0..MIRROR_BOOTH_WIDTH - 1) of row `row`. */
function mirrorBoothCell(
  booth: (typeof MIRROR_BOOTHS)[number],
  o: number,
  row: number,
): string {
  const last = MIRROR_BOOTH_WIDTH - 1
  // Mirror symmetry: the east half is the west half reflected.
  const m = Math.min(o, last - o)
  const half = MIRROR_BOOTH_WIDTH / 2
  const inPit = m >= half - booth.pit / 2
  if (row >= 21) return inPit ? '.' : '#'
  if ('checkpoint' in booth && row === 20 && o === 2) return 'K'
  if (row === 20 && o === 10 && booth.foe !== 'j') return booth.foe
  if (row === 20 && o === last - 10 && booth.foe === 'j') return 'j'
  // Block pillars to hop on each side.
  if ((row === 19 || row === 20) && (m === 6 || m === 7)) return 'B'
  // The stair up: a low ledge, then a high one, then the bridge.
  if (row === 17 && m >= 11 && m <= 14) return '='
  if (row === 14 && m >= 16 && m <= 18) return '='
  if (booth.pit >= 4 && row === 12 && m >= 19) return '='
  // Tokens trace the high road; the bridge pays the most.
  if (row === 16 && (m === 12 || m === 13)) return 'o'
  if (row === 13 && m === 17) return 'o'
  if (booth.pit >= 4 && row === 11 && m === 21) return 'o'
  return '.'
}

function mirrorArcadeRow(row: number): string {
  return MIRROR_BOOTHS.map((booth) =>
    Array.from({ length: MIRROR_BOOTH_WIDTH }, (_, o) =>
      mirrorBoothCell(booth, o, row),
    ).join(''),
  ).join('')
}

/** The final reflection chamber, after the Reflection Arcade. */
const MIRROR_HALL_FROM = MIRROR_ARCADE_START + MIRROR_ARCADE_WIDTH
export const MIRROR_HALL: NonNullable<StageDef['mirrorHall']> = {
  from: MIRROR_HALL_FROM,
  to: MIRROR_HALL_FROM + 31,
  floor: 21,
  ledges: [
    { from: MIRROR_HALL_FROM + 6, to: MIRROR_HALL_FROM + 10, row: 17 },
    { from: MIRROR_HALL_FROM + 13, to: MIRROR_HALL_FROM + 16, row: 14 },
  ],
}

/** The Gen-1 tail between the hall and the sealed gallery is 13 columns. */
export const MIRROR_LOOP = {
  start: MIRROR_HALL.to + 14,
  width: 26,
  top: 9,
  floor: 21,
  west: MIRROR_HALL.from + 8,
  east: MIRROR_HALL.to - 8,
  westRoom: MIRROR_HALL.to + 18,
  eastRoom: MIRROR_HALL.to + 35,
} as const

function mirrorLoopRow(row: number): string {
  const room = MIRROR_LOOP
  return Array.from({ length: room.width }, (_, offset) => {
    const col = room.start + offset
    if (row < room.top) return '.'
    if (
      row === room.top ||
      row > room.floor ||
      offset === 0 ||
      offset === room.width - 1
    )
      return 'B'
    if (row === room.floor)
      return col === room.westRoom || col === room.eastRoom ? 'E' : '#'
    if (row === 17 && offset >= 5 && offset <= 10) return '='
    if (row === 17 && offset >= 15 && offset <= 20) return '='
    if (row === 16 && [7, 9, 16, 18].includes(offset)) return 'o'
    if (row === 14 && offset >= 11 && offset <= 14) return '='
    if (row === 13 && [12, 13].includes(offset)) return 'o'
    return '.'
  }).join('')
}

function mirrorTicketRow(row: number): string {
  const hall = MIRROR_HALL
  return Array.from({ length: hall.to - hall.from + 1 }, (_, i) => {
    const col = hall.from + i
    if (
      row === hall.floor &&
      (col === MIRROR_LOOP.west || col === MIRROR_LOOP.east)
    )
      return 'D'
    if (row >= hall.floor) return '#'
    if (row === hall.floor - 1 && i === 1) return 'K'
    return hall.ledges.some(
      (ledge) => ledge.row === row && col >= ledge.from && col <= ledge.to,
    )
      ? '='
      : '.'
  }).join('')
}

/**
 * Clocktop's clockwork galleries (GEN2-WORLDS 4-castle pacing): bays of the
 * castle's own beats. A deck bay is a stair of one-way wheel decks up to a
 * high deck over a central drop (two, four or six tiles; the wide ones only
 * the high deck crosses) between block pillars; a belt bay is the approach's
 * raised drive belt over a short drop. Each bay keeps one clockwork foe. The
 * lower gallery climbs from the Gen-1 approach to the wheel chamber and the
 * upper one runs from the wheel to the Duchess, so the top gondola is the
 * course's mid point. The last bay leaves one heart before her arena.
 */
export const CLOCKTOP_SPLICE = 429
export const CLOCKTOP_BAY_WIDTH = 44
export const CLOCKTOP_LOWER_BAYS = [
  { drop: 2, foe: 'r' },
  { drop: 4, foe: 'j' },
  { belt: true, foe: 'r' },
  { drop: 6, foe: 'j' },
  { drop: 2, foe: 'j' },
  { belt: true, foe: 'j' },
  { drop: 4, foe: 'r' },
  { drop: 6, foe: 'r' },
  { belt: true, foe: 'r' },
  { drop: 4, foe: 'j' },
  { drop: 2, foe: 'r' },
  { belt: true, foe: 'j' },
  { drop: 6, foe: 'r' },
] as const
export const CLOCKTOP_UPPER_BAYS = [
  { belt: true, foe: 'j' },
  { drop: 4, foe: 'r' },
  { drop: 6, foe: 'j' },
  { belt: true, foe: 'r' },
  { drop: 2, foe: 'j' },
  { drop: 6, foe: 'r' },
  { belt: true, foe: 'j' },
  { drop: 4, foe: 'r' },
  { drop: 2, foe: 'j' },
  { belt: true, foe: 'r' },
  { drop: 6, foe: 'j' },
  { drop: 4, foe: 'r' },
  { belt: true, foe: 'j' },
  { drop: 2, foe: 'r' },
  { drop: 6, foe: 'j' },
  { belt: true, foe: 'r' },
  { drop: 4, foe: 'j' },
  { drop: 2, foe: 'r', heart: true },
] as const
type ClocktopBay =
  | (typeof CLOCKTOP_LOWER_BAYS)[number]
  | (typeof CLOCKTOP_UPPER_BAYS)[number]
  | (typeof THUNDER_LOWER_BAYS)[number]
  | (typeof THUNDER_UPPER_BAYS)[number]

/** One bay cell at offset `o` (0..CLOCKTOP_BAY_WIDTH - 1) of row `row`. */
function clocktopBayCell(bay: ClocktopBay, o: number, row: number): string {
  if ('belt' in bay) {
    if (row >= 21) return o === 32 || o === 33 ? '.' : '#'
    if (row === 19 && o >= 14 && o <= 25)
      return o === 14 || o === 25 ? '#' : '>'
    if (row === 20 && o >= 14 && o <= 25) return '#'
    if (row === 18 && o >= 17 && o <= 21) return 'o'
    if (row === 20 && o === 6) return bay.foe
    return '.'
  }
  const m = Math.min(o, CLOCKTOP_BAY_WIDTH - 1 - o)
  const half = CLOCKTOP_BAY_WIDTH / 2
  if (row >= 21) return m >= half - bay.drop / 2 ? '.' : '#'
  if (row === 20 && o === 10) return bay.foe
  if ('heart' in bay && row === 20 && o === 30) return '+'
  if ((row === 19 || row === 20) && (m === 6 || m === 7)) return 'B'
  if (row === 17 && m >= 11 && m <= 14) return '='
  if (row === 14 && m >= 16 && m <= 18) return '='
  if (bay.drop >= 4 && row === 12 && m >= 19) return '='
  if (row === 16 && (m === 12 || m === 13)) return 'o'
  if (bay.drop >= 4 && row === 11 && m === 21) return 'o'
  return '.'
}

function clocktopGalleryRow(bays: readonly ClocktopBay[], row: number) {
  return bays
    .map((bay) =>
      Array.from({ length: CLOCKTOP_BAY_WIDTH }, (_, o) =>
        clocktopBayCell(bay, o, row),
      ).join(''),
    )
    .join('')
}

/** The wheel chamber sits between the two galleries, before the old gate.
 * Preserve the Gen-1 approach and arena; the upper dock is a safe checkpoint. */
const CLOCKTOP_INSERT =
  CLOCKTOP_SPLICE + CLOCKTOP_LOWER_BAYS.length * CLOCKTOP_BAY_WIDTH
export const CLOCKTOP_WHEEL = {
  insert: CLOCKTOP_INSERT,
  width: 40,
  col: CLOCKTOP_INSERT + 20,
  row: 14,
  radiusX: 5,
  radiusY: 6,
  count: 6,
  period: 720,
  dockRow: 8,
}
/** The Duchess arena gate, after the upper gallery. */
export const CLOCKTOP_GATE =
  CLOCKTOP_WHEEL.insert +
  CLOCKTOP_WHEEL.width +
  CLOCKTOP_UPPER_BAYS.length * CLOCKTOP_BAY_WIDTH

export const CLOCKTOP_STOPS = {
  tap: { col: CLOCKTOP_INSERT + 2, row: 21 },
  pearl: { col: CLOCKTOP_INSERT + 9, row: 19 },
  rollers: [CLOCKTOP_INSERT + 6, CLOCKTOP_INSERT + 9, CLOCKTOP_INSERT + 12],
}

function clocktopWheelRow(row: number): string {
  const wheel = CLOCKTOP_WHEEL
  return Array.from({ length: wheel.width }, (_, offset) => {
    const col = wheel.insert + offset
    if (row >= 21) return '#'
    if (row === 20 && CLOCKTOP_STOPS.rollers.includes(col)) return 'r'
    if (row === wheel.dockRow && Math.abs(col - wheel.col) <= 2) return '='
    if (row === wheel.dockRow - 1 && col === wheel.col) return 'K'
    if (row === wheel.row && Math.abs(col - wheel.col) <= 1) return '='
    if (row === wheel.row - 1 && col === wheel.col) return '*'
    return '.'
  }).join('')
}

export const WORLD_FOUR: StageDef[] = [
  {
    code: '4-1',
    name: 'Parade Street',
    autoScroll: PARADE_SCROLL,
    paradeFloats: PARADE_FLOATS,
    wildwater: {
      name: 'Parade Reversal',
      tap: { col: PARADE_START + PARADE_LENGTH - 1, row: PARADE_FLOOR },
      pearl: { col: PARADE_START + 1, row: PARADE_FLOOR },
      steps: [],
      paradeReversal: true,
    },
    switchBlocks: [
      { chapel: '4-c', row: 17, from: 9, to: 12 },
      { chapel: '3-c', row: 18, from: 5, to: 8 },
      { chapel: '3-c', row: 16, from: 9, to: 12 },
      { chapel: '3-c', row: 14, from: 13, to: 16 },
    ],
    rows: [
      '.................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.................................................................................................................................................................................................................................................................................................................................................................................................................',
      '................................................................................................................................................................................................*................................................................................................................................................................................................................',
      '..............................................................................................................................................................................................====...............................................................................................................................................................................................................',
      '..........................................................................................................................................................................................ooo.......................................................ooo..........................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................BBB...................................................................................................................................',
      '..........................................................................................................................................................................................===......................................................=====...................BBB...................................................................................................................................',
      '.......................oooo................................................................................................................................................................................................................................................BBB...................................................................................................................................',
      '......................................................................................................ooo........................................................oooo...........................................................................ooooooooooo................BBB................oooo..........................................................ooo...........o......................................',
      '.......................====........................................................................................................................................j..........................===.........................ooo..............................................BBB............................................................................................c......................................',
      '.....................................................................................................=====......................................................######...............................................oo........................BBBBBBBBBBBBB...............BBB................====........................................................................c......................................',
      '..................................................oooo..........................................................................................................######.........................................ooo........BBB..............===.............................ooo...........................................................................#########################...............................',
      '.....................oooooooooo...................................................................ooooooooooo.........................ooooo..................############.................===........................BB..............................j.............##################...............................................................##################################...........................',
      '....................BBBBBBBBBBBB.................######..............................................................................................##########################................................BBB....................###############################################..................!...............oo...........................##################################...........................',
      '.................==..............................######..........................................BBBBBBBBBBBBB..............K........................##############################...................2...............................######################################################################................ooo..oo..............#####################################...........................',
      '.........................j.......................######......................................===.....................##############.....L.....###############################################################..................#############################################################################...........BB....................#############################################.......................',
      '.................BBBBBBBBBBBBBBB.............====######................................................j.............##############...........###############################################################..................#####################################################################################........BBB..BB...####################################################.......................',
      '.............===.................................######...............#>>>>>>>>>>#......###########################################...........###############################################################..................#####################################################################################..................####################################################.......................',
      '..@.....................j........................######...............############......###########################################...........###############################################################..................#####################################################################################..................########################################################..............G....',
      '###################################################################################################################################...........###############################################################..................#####################################################################################..................###########################################################################',
      '###################################################################################################################################...........###############################################################..................#####################################################################################..................###########################################################################',
      '###################################################################################################################################...........###############################################################..................#####################################################################################..................###########################################################################',
    ].map(
      (line, row) =>
        line.slice(0, PARADE_APPROACH_START) +
        paradeApproachRow(row) +
        PARADE_STREET[row] +
        line.slice(PARADE_APPROACH_START),
    ),
  },
  {
    code: '4-2',
    name: 'Cottongear Coaster',
    autoScroll: { from: 310, to: 364, speed: 1.15 },
    cartLines: [COTTONGEAR_LINE, COTTONGEAR_SUGAR_LINE],
    wildwater: COTTONGEAR_SPUN_SUGAR,
    snags: [...COTTONGEAR_FORK_SNAGS],
    cartStations: [
      {
        from: cotton(160),
        to: cotton(174),
        row: 21,
        name: 'COTTONGEAR STATION',
      },
    ],
    rows: [
      '...........................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................o...............................................................................................................oooo..............................................................',
      '.......................................................................................................................................................................................................====..................oooo.......................................................................ooo................................................................................',
      '...................................................................................................................................................................................................ooo...................................................................................................................====..............................................................',
      '.............................................................................................................................................................................................................................====..........................................................................................................................................................',
      '......................ooo..........................................................oooo............................................................................................................===................................................................................................##########...........................................................................',
      '........................................................................................................................................................................................................................................................oooo.....................oooo.................##########.....K............!...........#<<<<<<<<<<#.................................',
      '....................................................................................r......................................BBB.............................................................................................oooooooooo..............................................j..................#################################.......############.................................',
      '...................##############.................................................BBBBBB...................................BBB.........................................................................===................BBBBBBBBBBBB.................######...................######.............#############################################################...........................',
      '...................##############..........................................................................................BBB........................oo...ooo.........................................................==..............................######...................######.............#################################################################.......................',
      '...................##############.........................................................r........K.......................BBB..................ooo............................................................................j.......................######................############..........#################################################################.......................',
      '...............######################..................................##################################..................BBB........................BB...BBB.....................................===.................BBBBBBBBBBBBBBB.............====######................############......#####################################################################.......................',
      '...............######################..........########..P...P..#########################################..................BBB..................BBB.......................#>>>>>>>>>>#.............................===.................................######........###################################################################################################...................',
      '..@.........#########################..r.......########.........#########################################..r...............ooo............................................############........................................j........................######..r.....###################################################################################################...................',
      '#######################################################.........#############################################################################...................###########################################################################################################################################################################################################################',
      '#######################################################.........#############################################################################...................###########################################################################################################################################################################################################################',
      '#######################################################.........#############################################################################...................###########################################################################################################################################################################################################################',
    ].map(
      (line, row) => line + cottongearApproachRow(row) + COTTONGEAR_YARD[row]!,
    ),
  },
  {
    code: '4-3',
    name: 'Mirror Ticket Hall',
    mirrorHall: MIRROR_HALL,
    wildwater: {
      name: 'Hall of Two',
      tap: { col: MIRROR_HALL.from + 2, row: MIRROR_HALL.floor },
      pearl: { col: MIRROR_HALL.from + 16, row: MIRROR_HALL.floor },
      steps: [],
      mirrorPair: {
        left: MIRROR_HALL.from + 12,
        right: MIRROR_HALL.to - 12,
        row: MIRROR_HALL.floor,
        hold: 24,
      },
    },
    secretExit: MIRROR_CRACK.exit,
    rows: [
      '...............................................................................................................................................................................................................................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................oooo........................................',
      '...............................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................oooo...............................................................*...........................................................................................................................................######.......................................',
      '....................................................................................................................................................................................................====....................................................................................................................ooo...................######.......................................',
      '...................................................................................................................................====.........................................................ooo...............................................................................................................................................######.......................................',
      '..............................................................................................................................................................................................................................................................................................................................................====######.......................................',
      '................................................................................................................................................................................................===.......................................................................................................................##########..............######.......................................',
      '.......................oooo......................................................................................................oooooooooo.....................................oooo........................................................................................................ooo...........................##########..............######..r....................................',
      '........................................BBB.....................................................................................BBBBBBBBBBBB..................................................................................................................................................................o...........##########################################...........................',
      '......................######............BBB..................................................................................==................................................######...............===...............................................oooo....................................................c.......##############################################...........................',
      '......................######............BBB..........................................................................................j.........................................######....................................................................................................###########..........c.......##############################################...........................',
      '......................######............BBB..................................................................................BBBBBBBBBBBBBBB...................................######.................................ooo.............................====....................o..........###############################################################################.......................',
      '..................====######............BBB........................................................oo....................===.................................o.............====######...........===........................ooo...ooo..........................................c.......##################################################################################.......................',
      '......................######............BBB.......................#<<<<<<<<<<#............oo..oo.....................K..............j........................c.................######.................................BBB.....................................................c.......##################################################################################.......................',
      '..@...................######..r.........ooo........r..............############.....................BB.........#####################################..........c.................######..r....................3..............BBB...BBB...........................!....########################################################################################################..............G....',
      '########################################################################################..BB..BB.......############################################################################################################...................#########################################################################################################################################################',
      '########################################################################################...............############################################################################################################...................#########################################################################################################################################################',
      '########################################################################################...............############################################################################################################...................#########################################################################################################################################################',
    ].map((line, row) => {
      const col = MIRROR_TICKET_WINDOW.col
      let approach =
        row === MIRROR_TICKET_WINDOW.row
          ? line.slice(0, col) + 'K' + line.slice(col + 1)
          : line
      const crack = MIRROR_CRACK
      if (row === crack.boots.row)
        approach =
          approach.slice(0, crack.boots.col) +
          '5' +
          approach.slice(crack.boots.col + 1)
      if (row === crack.row + 1)
        approach =
          approach.slice(0, crack.from) +
          '.'.repeat(crack.to - crack.from + 1) +
          approach.slice(crack.to + 1)
      return (
        approach.slice(0, MIRROR_ARCADE_START) +
        mirrorArcadeRow(row) +
        mirrorTicketRow(row) +
        approach.slice(MIRROR_ARCADE_START) +
        mirrorLoopRow(row)
      )
    }),
  },
  {
    code: '4-4',
    name: 'Clocktop Big Wheel',
    clockWheel: CLOCKTOP_WHEEL,
    wildwater: {
      name: 'Clock Stops',
      tap: CLOCKTOP_STOPS.tap,
      pearl: CLOCKTOP_STOPS.pearl,
      steps: [],
      clockStops: true,
    },
    rows: [
      '.............................................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '..................................................................................................................................................................................................................................................................................................................................................................................g..........................................................................................',
      '..................................................................................................................................................................................................................................................................................................................................................................................g..........................................................................................',
      '..................................................................................................................................................................................................................................................................................................................................................................................g..........................................................................................',
      '................................................................................................................................................................oooo........................................................................................*.....................................................................................................................g..........................................................................................',
      '..........................................................................................................................................................................................................................................................====....................................................................................................................g..........................................................................................',
      '................................................................................................................................................................====..................................................................................ooo.........................................................................................................................g..........................................................................................',
      '...........................................................................................oooo...................................................................................................................................................................................................................................................................................g............................................................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      '........................................................................................................................................................................................................oooo..........................................===.........................................................................................................................g.........................................................................................B',
      '...........................................................................................====...............................................................oooooooooo...............ooo......................................................................................oooo...............................................................oooo...........................g.........................................................................................B',
      '.............................................................................................................................................................BBBBBBBBBBBB...............................====......................................................................................................................................................................g.........................................................................................B',
      '..........................................................................................................................................................==..............................................................................................===..................######..............................................................====...........................g.........................................................................................B',
      '.........................................................................................oooooooooo...............................................................j..................##########..........................#>>>>>>>>>>#..........................................######.............................................................................................g.........................................................................................B',
      '..................................................................oooo..................BBBBBBBBBBBB......................................................BBBBBBBBBBBBBBB............##########..................!.......############..........................................######..................................oooo.......................................................g.........................................................................................B',
      '.....................................................................................==...............................................................===.......................###############################################################.......===..................====######..............o.............................................oooooooooo.......................g.........................................................................................B',
      '..................................................................====.......................j....................................................K..............j..............###############################################################................................######..............c....................r.......................BBBBBBBBBBBB......................g.........................................................................................B',
      '.....................................................................................BBBBBBBBBBBBBBB.................ooo...oo...oo.........####################################################################################################................................######..j...........c..................BBBBBB.................==...................................g.................................................................===..............===....B',
      '.................................................................................===.......................................................################################################################################################################################################################..........................................j............................g.........................................................................................B',
      '.................................................o.........................!................j..............########..BBB...BB...BB..#######################################################################################################################################################################...................j..............BBBBBBBBBBBBBBB......................g...................................ooooo.................................................B',
      '..................ooo..oo..ooo...................c.......##########################################################.................################################################################################################################################################################################################.....===......................................g..........#>>>>>>>>>>#...................................................................B',
      '..@..............................................c.......##########################################################.................################################################################################################################################################################################################................j.......................v.....g..........############....................................X...................M..........B',
      '################..BBB..BB..BBB..###################################################################################.................###############################################################################################################################################################################################################################################################################.....L.....###############################################',
      '################................###################################################################################.................###############################################################################################################################################################################################################################################################################...........###############################################',
      '################................###################################################################################.................###############################################################################################################################################################################################################################################################################...........###############################################',
    ].map((line, row) => {
      const approach = line.replace('*', '.')
      return (
        approach.slice(0, CLOCKTOP_SPLICE) +
        clocktopGalleryRow(CLOCKTOP_LOWER_BAYS, row) +
        clocktopWheelRow(row) +
        clocktopGalleryRow(CLOCKTOP_UPPER_BAYS, row) +
        approach.slice(CLOCKTOP_SPLICE)
      )
    }),
  },
]

/**
 * Thunder Station (GEN2-WORLDS.md 5-castle, map node 5-castle, Gen-1 code
 * 5-4). The Gen-1 approach is kept up to its last flat floor; from there
 * storm galleries in Clocktop's bay pattern lead to the signal house, the
 * mid checkpoint, whose roof carries the storm mast with the Gear at its
 * top. East of the house a storm gauge starts Eye of the Storm: dead calm
 * with zero gravity, so she and every foe in the eye float, and only floating
 * reaches the Pearl. The upper galleries lead on to the Gen-1 arena, where
 * Admiral Gust's second phase turns the station deck a quarter turn and his
 * third is fought inside the eye.
 */
export const THUNDER_SPLICE = 400
export const THUNDER_LOWER_BAYS = [
  { drop: 2, foe: 'n' },
  { drop: 4, foe: 'r' },
  { belt: true, foe: 'n' },
  { drop: 6, foe: 'n' },
  { drop: 2, foe: 'r' },
  { belt: true, foe: 'r' },
  { drop: 4, foe: 'n' },
  { drop: 6, foe: 'r' },
  { belt: true, foe: 'n' },
  { drop: 4, foe: 'r' },
  { drop: 2, foe: 'n' },
  { belt: true, foe: 'r' },
  { drop: 4, foe: 'n' },
  { drop: 2, foe: 'r' },
  { drop: 6, foe: 'n' },
] as const
export const THUNDER_UPPER_BAYS = [
  { belt: true, foe: 'r' },
  { drop: 4, foe: 'n' },
  { drop: 6, foe: 'r' },
  { belt: true, foe: 'n' },
  { drop: 2, foe: 'r' },
  { drop: 6, foe: 'n' },
  { belt: true, foe: 'r' },
  { drop: 4, foe: 'n' },
  { drop: 2, foe: 'r' },
  { belt: true, foe: 'n' },
  { drop: 6, foe: 'r' },
  { belt: true, foe: 'n' },
  { drop: 2, foe: 'r' },
  { drop: 4, foe: 'n' },
  { belt: true, foe: 'r' },
  { drop: 6, foe: 'n' },
  { drop: 4, foe: 'r', heart: true },
] as const
const THUNDER_HOUSE_LEFT =
  THUNDER_SPLICE + THUNDER_LOWER_BAYS.length * CLOCKTOP_BAY_WIDTH
/** The signal house: a walk-through hut whose roof carries the storm mast. */
export const THUNDER_HOUSE = {
  left: THUNDER_HOUSE_LEFT,
  width: 36,
  roof: { row: 14, from: THUNDER_HOUSE_LEFT + 4, to: THUNDER_HOUSE_LEFT + 27 },
  /** Wall columns; each wall stands down to the doorway at `door`. */
  walls: [4, 5, 26, 27].map((o) => THUNDER_HOUSE_LEFT + o),
  door: 18,
  checkpoint: THUNDER_HOUSE_LEFT + 16,
  /** The step up to the roof, beside the west door. */
  step: { row: 18, from: THUNDER_HOUSE_LEFT, to: THUNDER_HOUSE_LEFT + 2 },
  mast: { col: THUNDER_HOUSE_LEFT + 20, top: 4 },
  gear: { col: THUNDER_HOUSE_LEFT + 20, row: 3 },
}
const THUNDER_EYE_LEFT = THUNDER_HOUSE_LEFT + THUNDER_HOUSE.width
/** The storm gauge yard, where Eye of the Storm is turned on. */
export const THUNDER_EYE = {
  from: THUNDER_EYE_LEFT,
  to: THUNDER_EYE_LEFT + 47,
  tap: { col: THUNDER_EYE_LEFT + 4, row: 21 },
  pearl: { col: THUNDER_EYE_LEFT + 30, row: 6 },
  floaters: [
    { col: THUNDER_EYE_LEFT + 14, foe: 'j' },
    { col: THUNDER_EYE_LEFT + 40, foe: 'r' },
  ],
  tokens: [9, 12, 15],
}
const THUNDER_UPPER_LEFT = THUNDER_EYE.to + 1
export const THUNDER_INSERT =
  THUNDER_UPPER_LEFT +
  THUNDER_UPPER_BAYS.length * CLOCKTOP_BAY_WIDTH -
  THUNDER_SPLICE
/** Admiral Gust's gate, the Gen-1 arena's, after the upper galleries. */
export const THUNDER_GATE = 408 + THUNDER_INSERT
/** The station deck his second phase turns: the arena's west ledge in it. */
export const THUNDER_DECK = { left: THUNDER_GATE + 5, top: 8, size: 12 }

function thunderHouseCell(col: number, row: number): string {
  const house = THUNDER_HOUSE
  if (row >= 21) return '#'
  if (row === house.roof.row && col >= house.roof.from && col <= house.roof.to)
    return 'B'
  if (house.walls.includes(col) && row > house.roof.row && row < house.door)
    return 'B'
  if (row === house.step.row && col >= house.step.from && col <= house.step.to)
    return '='
  if (col === house.mast.col && row >= house.mast.top && row < house.roof.row)
    return '|'
  if (col === house.gear.col && row === house.gear.row) return '*'
  if (row === 20 && col === house.checkpoint) return 'K'
  const o = col - house.left
  if (row === 18 && (o === 10 || o === 11 || o === 21 || o === 22)) return 'o'
  if (row === house.roof.row - 1 && (o === 8 || o === 9 || o === 13)) return 'o'
  return '.'
}

function thunderEyeCell(col: number, row: number): string {
  const eye = THUNDER_EYE
  if (row >= 21) return '#'
  for (const floater of eye.floaters)
    if (row === 20 && col === floater.col) return floater.foe
  if (col === eye.pearl.col && eye.tokens.includes(row)) return 'o'
  return '.'
}

function thunderRow(line: string, row: number): string {
  const approach = line.replace('*', '.')
  const span = (from: number, to: number, cell: typeof thunderEyeCell) =>
    Array.from({ length: to - from }, (_, o) => cell(from + o, row)).join('')
  return (
    approach.slice(0, THUNDER_SPLICE) +
    clocktopGalleryRow(THUNDER_LOWER_BAYS, row) +
    span(THUNDER_HOUSE_LEFT, THUNDER_EYE_LEFT, thunderHouseCell) +
    span(THUNDER_EYE_LEFT, THUNDER_UPPER_LEFT, thunderEyeCell) +
    clocktopGalleryRow(THUNDER_UPPER_BAYS, row) +
    approach.slice(THUNDER_SPLICE)
  )
}

/**
 * Silica Steps (GEN2-WORLDS.md 6-1, map node 6-1, Gen-1 code 6-1). The Gen-1
 * course is kept up to its last flat floor; from there the cave runs on
 * through crystal step bays, each a stair up to a terrace cut by a still pool
 * whose stepping stones show only in its reflection. The yard hands her a
 * Bottled Storm and a first prism lock: a crystal face turns her gust up to a
 * prism that opens the crystal door. The quartz arch is the mid checkpoint,
 * and a pipe on its deck drops into the drip cave under it. A two-face lock
 * bay and the mirror pool follow: the Gear hangs over the mirror pool where
 * only the water shows it, and a tap on its terrace starts Through the Pool,
 * upside down along the crystal roof to the Pearl. The Test is a ricochet
 * gallery of three prisms that each stay lit for a few seconds only.
 */
export const SILICA_SPLICE = 370
export const SILICA_BAY_WIDTH = 44
/** The still water of a step bay's pool starts at this row. */
export const SILICA_BAY_SURFACE = 17
type SilicaBay = { pool: 8 | 10 | 12; foe: string; heart?: true }
export const SILICA_LOWER_BAYS: readonly SilicaBay[] = [
  { pool: 8, foe: 'i' },
  { pool: 10, foe: 'r' },
  { pool: 8, foe: 'i' },
  { pool: 12, foe: 'i' },
  { pool: 10, foe: 'r' },
  { pool: 8, foe: 'r' },
  { pool: 12, foe: 'i' },
  { pool: 10, foe: 'i' },
  { pool: 12, foe: 'r' },
]
/** The first SILICA_UPPER_SPLIT upper bays come before the lock bay. */
export const SILICA_UPPER_SPLIT = 4
export const SILICA_UPPER_BAYS: readonly SilicaBay[] = [
  { pool: 10, foe: 'r' },
  { pool: 12, foe: 'i' },
  { pool: 8, foe: 'r' },
  { pool: 12, foe: 'i' },
  { pool: 10, foe: 'i' },
  { pool: 8, foe: 'r' },
  { pool: 12, foe: 'i' },
  { pool: 10, foe: 'r' },
  { pool: 12, foe: 'i', heart: true },
]
/** Reflection-only stepping stones for each pool width (offsets in the pool). */
const SILICA_BAY_STONES = {
  8: [{ row: 16, from: 3, to: 4 }],
  10: [
    { row: 16, from: 2, to: 3 },
    { row: 15, from: 6, to: 7 },
  ],
  12: [
    { row: 16, from: 3, to: 4 },
    { row: 15, from: 8, to: 9 },
  ],
} as const

const SILICA_YARD_LEFT = SILICA_SPLICE
const SILICA_LOWER_LEFT = SILICA_YARD_LEFT + 30
const SILICA_ARCH_LEFT =
  SILICA_LOWER_LEFT + SILICA_LOWER_BAYS.length * SILICA_BAY_WIDTH
const SILICA_UPPER_A_LEFT = SILICA_ARCH_LEFT + 40
const SILICA_LOCK_LEFT =
  SILICA_UPPER_A_LEFT + SILICA_UPPER_SPLIT * SILICA_BAY_WIDTH
const SILICA_UPPER_B_LEFT = SILICA_LOCK_LEFT + 40
const SILICA_MIRROR_LEFT =
  SILICA_UPPER_B_LEFT +
  (SILICA_UPPER_BAYS.length - SILICA_UPPER_SPLIT) * SILICA_BAY_WIDTH
const SILICA_TEST_LEFT = SILICA_MIRROR_LEFT + 70
export const SILICA_INSERT = SILICA_TEST_LEFT + 56 - SILICA_SPLICE

/** Every step bay, west to east, with its left column. */
export const SILICA_BAYS = [
  ...SILICA_LOWER_BAYS.map((bay, b) => ({
    ...bay,
    left: SILICA_LOWER_LEFT + b * SILICA_BAY_WIDTH,
  })),
  ...SILICA_UPPER_BAYS.map((bay, b) => ({
    ...bay,
    left:
      b < SILICA_UPPER_SPLIT
        ? SILICA_UPPER_A_LEFT + b * SILICA_BAY_WIDTH
        : SILICA_UPPER_B_LEFT + (b - SILICA_UPPER_SPLIT) * SILICA_BAY_WIDTH,
  })),
]

/** The entry yard: the Bottled Storm and the first, one-face prism lock. */
export const SILICA_YARD = {
  left: SILICA_YARD_LEFT,
  face: { col: SILICA_YARD_LEFT + 14, row: 20 },
  prism: { col: SILICA_YARD_LEFT + 14, row: 13 },
  door: { col: SILICA_YARD_LEFT + 20, top: 13, bottom: 20 },
}

/**
 * The quartz arch, the mid checkpoint: a crystal deck on two legs over the
 * sealed drip cave, entered by the pipe on the deck.
 */
export const SILICA_ARCH = {
  left: SILICA_ARCH_LEFT,
  deck: { row: 14, from: SILICA_ARCH_LEFT + 6, to: SILICA_ARCH_LEFT + 33 },
  legs: [6, 7, 32, 33].map((o) => SILICA_ARCH_LEFT + o),
  checkpoint: SILICA_ARCH_LEFT + 14,
  pipe: { col: SILICA_ARCH_LEFT + 24, row: 13 },
  cave: {
    from: SILICA_ARCH_LEFT + 8,
    to: SILICA_ARCH_LEFT + 31,
    top: 15,
    floor: 21,
    exit: SILICA_ARCH_LEFT + 12,
    drips: [16, 20, 25, 29].map((o) => SILICA_ARCH_LEFT + o),
    heart: SILICA_ARCH_LEFT + 30,
  },
}

/** The lock bay: two faces carry the gust up and over to a high prism. */
export const SILICA_LOCK_BAY = {
  left: SILICA_LOCK_LEFT,
  faces: [
    { col: SILICA_LOCK_LEFT + 10, row: 20, face: '/' as const },
    { col: SILICA_LOCK_LEFT + 10, row: 14, face: '/' as const },
  ],
  /** A face that turns a gust fired from too far east down into the floor. */
  decoy: { col: SILICA_LOCK_LEFT + 16, row: 20, face: '\\' as const },
  prism: { col: SILICA_LOCK_LEFT + 22, row: 14 },
  door: { col: SILICA_LOCK_LEFT + 28, top: 13, bottom: 20 },
}

/**
 * The mirror pool: a wide pool under the crystal roof. Its stones and the
 * Gear show only in the water. The tap on the west terrace starts Through
 * the Pool; upside down she walks the roof's underside, hopping its
 * stalactites and skylights, to the Pearl over the east terrace.
 */
export const SILICA_MIRROR = {
  left: SILICA_MIRROR_LEFT,
  surface: 15,
  pool: { from: SILICA_MIRROR_LEFT + 16, to: SILICA_MIRROR_LEFT + 51 },
  stones: [
    { row: 14, from: 19, to: 20 },
    { row: 13, from: 24, to: 25 },
    { row: 14, from: 29, to: 30 },
    { row: 13, from: 34, to: 35 },
    { row: 14, from: 40, to: 41 },
    { row: 13, from: 45, to: 46 },
    { row: 14, from: 49, to: 50 },
  ].map((s) => ({
    row: s.row,
    from: SILICA_MIRROR_LEFT + s.from,
    to: SILICA_MIRROR_LEFT + s.to,
  })),
  gear: { col: SILICA_MIRROR_LEFT + 38, row: 8 },
  roof: { from: SILICA_MIRROR_LEFT + 4, to: SILICA_MIRROR_LEFT + 65, row: 2 },
  walls: [SILICA_MIRROR_LEFT + 4, SILICA_MIRROR_LEFT + 65],
  wallBottom: 9,
  stalactites: [
    { from: 20, to: 21, bottom: 4 },
    { from: 35, to: 37, bottom: 5 },
    { from: 50, to: 51, bottom: 4 },
  ].map((s) => ({
    from: SILICA_MIRROR_LEFT + s.from,
    to: SILICA_MIRROR_LEFT + s.to,
    bottom: s.bottom,
  })),
  skylights: [
    { from: SILICA_MIRROR_LEFT + 27, to: SILICA_MIRROR_LEFT + 29 },
    { from: SILICA_MIRROR_LEFT + 43, to: SILICA_MIRROR_LEFT + 45 },
  ],
  tap: { col: SILICA_MIRROR_LEFT + 12, row: 15 },
  pearl: { col: SILICA_MIRROR_LEFT + 57, row: 4 },
}

/**
 * The Test: three prisms in a ricochet gallery. Each stays lit for
 * SILICA_TEST_HOLD ticks only, so all three must be lit in one quick run of
 * shots before the gallery door opens.
 */
export const SILICA_TEST_HOLD = 330
export const SILICA_TEST = {
  left: SILICA_TEST_LEFT,
  faces: [
    { col: SILICA_TEST_LEFT + 10, row: 20, face: '/' as const },
    { col: SILICA_TEST_LEFT + 22, row: 20, face: '/' as const },
    { col: SILICA_TEST_LEFT + 22, row: 11, face: '/' as const },
    { col: SILICA_TEST_LEFT + 38, row: 20, face: '/' as const },
    { col: SILICA_TEST_LEFT + 38, row: 12, face: '\\' as const },
  ],
  decoy: { col: SILICA_TEST_LEFT + 18, row: 20, face: '\\' as const },
  prisms: [
    {
      col: SILICA_TEST_LEFT + 10,
      row: 14,
      shot: { row: 21, from: SILICA_TEST_LEFT + 2, to: SILICA_TEST_LEFT + 7 },
    },
    {
      col: SILICA_TEST_LEFT + 30,
      row: 11,
      shot: {
        row: 21,
        from: SILICA_TEST_LEFT + 18,
        to: SILICA_TEST_LEFT + 20,
      },
    },
    {
      col: SILICA_TEST_LEFT + 33,
      row: 12,
      shot: {
        row: 21,
        from: SILICA_TEST_LEFT + 27,
        to: SILICA_TEST_LEFT + 35,
      },
    },
  ],
  door: { col: SILICA_TEST_LEFT + 46, top: 11, bottom: 20 },
}

export const SILICA_POOLS: NonNullable<StageDef['silicaPools']> = [
  ...SILICA_BAYS.map((bay) => ({
    from: bay.left + 16,
    to: bay.left + 15 + bay.pool,
    surface: SILICA_BAY_SURFACE,
    stones: SILICA_BAY_STONES[bay.pool].map((s) => ({
      row: s.row,
      from: bay.left + 16 + s.from,
      to: bay.left + 16 + s.to,
    })),
  })),
  {
    ...SILICA_MIRROR.pool,
    surface: SILICA_MIRROR.surface,
    stones: SILICA_MIRROR.stones,
  },
]

export const SILICA_FACES: NonNullable<StageDef['crystalFaces']> = [
  { ...SILICA_YARD.face, face: '/' },
  ...SILICA_LOCK_BAY.faces,
  SILICA_LOCK_BAY.decoy,
  ...SILICA_TEST.faces,
  SILICA_TEST.decoy,
]

export const SILICA_LOCKS: NonNullable<StageDef['prismLocks']> = [
  {
    prisms: [
      {
        ...SILICA_YARD.prism,
        shot: { row: 21, from: SILICA_YARD_LEFT + 4, to: SILICA_YARD_LEFT + 9 },
      },
    ],
    door: SILICA_YARD.door,
    vial: { col: SILICA_YARD_LEFT + 2, row: 20 },
  },
  {
    prisms: [
      {
        ...SILICA_LOCK_BAY.prism,
        shot: { row: 21, from: SILICA_LOCK_LEFT + 2, to: SILICA_LOCK_LEFT + 7 },
      },
    ],
    door: SILICA_LOCK_BAY.door,
    vial: { col: SILICA_LOCK_LEFT + 1, row: 20 },
  },
  {
    prisms: SILICA_TEST.prisms,
    door: SILICA_TEST.door,
    vial: { col: SILICA_TEST_LEFT + 1, row: 20 },
    hold: SILICA_TEST_HOLD,
  },
]

/** The column's ground top row in a step bay (a pool column has none). */
function silicaBayTop(bay: SilicaBay, o: number): number | null {
  if (o >= 16 && o < 16 + bay.pool) return null
  if (o < 8 || o >= 38) return 21
  if (o < 14) return 20 - Math.floor((o - 8) / 2)
  if (o < 32) return 17
  return 18 + Math.floor((o - 32) / 2)
}

function silicaBayCell(bay: SilicaBay, o: number, row: number): string {
  const top = silicaBayTop(bay, o)
  if (top !== null && row >= top) return '#'
  if (row === 20 && o === 4) return bay.foe
  if (bay.heart && row === 20 && o === 40) return '+'
  for (const stone of SILICA_BAY_STONES[bay.pool])
    if (row === stone.row - 2 && o >= 16 + stone.from && o <= 16 + stone.to)
      return 'o'
  if (row === 16 && (o === 22 + bay.pool / 2 || o === 23 + bay.pool / 2))
    return 'o'
  return '.'
}

/** A crystal knob over each prism, and the locks' crystal doors. */
function silicaLockCell(col: number, row: number): string | null {
  for (const lock of SILICA_LOCKS) {
    const { door } = lock
    if (col === door.col && row >= door.top && row <= door.bottom) return 'B'
    for (const prism of lock.prisms)
      if (col === prism.col && row === prism.row - 1) return 'B'
  }
  return null
}

function silicaArchCell(col: number, row: number): string {
  const arch = SILICA_ARCH
  const o = col - arch.left
  const { cave } = arch
  if (row >= 22) return '#'
  if (arch.legs.includes(col) && row >= arch.deck.row) return 'B'
  if (col >= cave.from && col <= cave.to) {
    if (row === arch.deck.row || row === cave.floor) return 'B'
    if (row === cave.top && (col === cave.from || col === cave.to)) return 'B'
    if (row === cave.floor - 1 && col === cave.exit) return 'E'
    if (row === cave.top && cave.drips.includes(col)) return 'e'
    if (row === cave.floor - 1 && col === cave.heart) return '+'
    if (row === cave.floor - 1 && [18, 19, 22, 23].includes(o)) return 'o'
    if (row === 18 && (o === 26 || o === 27)) return 'o'
    if (row === arch.deck.row - 1 && col === arch.checkpoint) return 'K'
    if (row === arch.pipe.row && col === arch.pipe.col) return 'D'
    if (row === arch.deck.row - 2 && (o === 18 || o === 19)) return 'o'
    return '.'
  }
  const top =
    o < 2 ? 21 : o < 4 ? 19 : o < 6 ? 17 : o < 34 ? 99 : o < 36 ? 17 : 19
  const finish = o >= 38 ? 21 : top
  return row >= finish ? '#' : '.'
}

function silicaMirrorCell(col: number, row: number): string {
  const m = SILICA_MIRROR
  const o = col - m.left
  if (col >= m.roof.from && col <= m.roof.to) {
    const skylight = m.skylights.some((s) => col >= s.from && col <= s.to)
    if (row <= m.roof.row && !skylight) return 'B'
    if (m.walls.includes(col) && row <= m.wallBottom) return 'B'
    for (const s of m.stalactites)
      if (col >= s.from && col <= s.to && row > m.roof.row && row <= s.bottom)
        return 'B'
  }
  if (col >= m.pool.from && col <= m.pool.to) {
    for (const stone of m.stones)
      if (row === stone.row - 2 && col === stone.from) return 'o'
    if (col === m.gear.col && row === m.gear.row) return '*'
    return '.'
  }
  const top =
    o < 2
      ? 21
      : o < 4
        ? 19
        : o < 6
          ? 17
          : o < 62
            ? 15
            : o < 64
              ? 17
              : o < 66
                ? 19
                : 21
  if (row >= top) return '#'
  if (row === m.surface - 1 && (o === 8 || o === 9 || o === 55)) return 'o'
  return '.'
}

function silicaTestCell(col: number, row: number): string {
  const o = col - SILICA_TEST.left
  if (row >= 21) return '#'
  if (row === 19 && o >= 49 && o <= 53 && o % 2 === 1) return 'o'
  return '.'
}

function silicaCell(col: number, row: number): string {
  const lock = silicaLockCell(col, row)
  if (lock) return lock
  if (col < SILICA_LOWER_LEFT) {
    const o = col - SILICA_YARD_LEFT
    if (row >= 21) return '#'
    if (row === 19 && o >= 24 && o <= 27) return 'o'
    return '.'
  }
  if (col >= SILICA_ARCH_LEFT && col < SILICA_UPPER_A_LEFT)
    return silicaArchCell(col, row)
  if (col >= SILICA_LOCK_LEFT && col < SILICA_UPPER_B_LEFT) {
    if (row >= 21) return '#'
    if (
      row === 16 &&
      col - SILICA_LOCK_LEFT >= 33 &&
      col - SILICA_LOCK_LEFT <= 35
    )
      return 'o'
    return '.'
  }
  if (col >= SILICA_MIRROR_LEFT && col < SILICA_TEST_LEFT)
    return silicaMirrorCell(col, row)
  if (col >= SILICA_TEST_LEFT) return silicaTestCell(col, row)
  const bay = SILICA_BAYS.find(
    (b) => col >= b.left && col < b.left + SILICA_BAY_WIDTH,
  )!
  return silicaBayCell(bay, col - bay.left, row)
}

function silicaRow(line: string, row: number): string {
  const approach = line.replace('*', '.')
  let insert = ''
  for (let col = SILICA_SPLICE; col < SILICA_SPLICE + SILICA_INSERT; col++)
    insert += silicaCell(col, row)
  return (
    approach.slice(0, SILICA_SPLICE) + insert + approach.slice(SILICA_SPLICE)
  )
}

export const WORLD_FIVE: StageDef[] = [
  {
    code: '5-1',
    name: 'Ropeway Home',
    switchBlocks: [
      { chapel: '3-c', row: 18, from: 5, to: 8 },
      { chapel: '3-c', row: 16, from: 9, to: 12 },
      { chapel: '3-c', row: 14, from: 13, to: 16 },
    ],
    rows: [
      '........................................................................................................................................................................................................................................................................................................................................~~~~~~~~~~~~~..............................',
      '...................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................................................',
      '.................................................................................................................................................................................................................................................................................oooo..............................................................................................',
      '.......................oooo...............................................oooo.........................................................................................................................................*...........................................................................................................................................................',
      '.........................................................................................................................................................................................................ooooo.........==........................................................====.......................................ooo....................................................',
      '.......................====...............................................====...................................................ooo..oo..........................................................................===..................oooo........................................................................................................................................',
      '...............................................BBBBB...............................................................................................................................ooo.................=========................................................ooo.......................................ooooo....................................................................',
      '...............................................BBBBB................................................ooo.................ooo..oo..BBB..BB..............................................................................................######..............................................!..............................###########...............................................',
      '.....................oooooooooo................BBBBB....................oooooooooo................................................................................................=====...............................................######............................#######################..........................####################...########...........................',
      '....................BBBBBBBBBBBB...............BBBBB...................BBBBBBBBBBBB............................K........BBB..BB.....................................................................................................==######.................##########################################.....L.....###########################...########...........................',
      '.................==............................BBBBB................==.............................###################....................#######..............................ooooooooooo............................................######............###############################################...........###########################...########...........................',
      '.........................n.....................BBBBB........................n......................###################....................##############..............................................................................######............###############################################...........###########################...############.......................',
      '.................BBBBBBBBBBBBBBB...............ooooo................BBBBBBBBBBBBBBB............#######################....................##############......................BBBBBBBBBBBBB.......................................====######........###################################################...........###########################...############.......................',
      '.............===.......................####################.....===.......................############################....................##############..................===.........................................................######........###################################################...........###########################...############.......................',
      '..@.......4.............n..............####################................n..............############################....................#################..n......................n...!............s....................1...........######..n.....###################################################...........###########################...################..............G....',
      '######################################################################################################################....................#############################################################################################################################################################...........###########################...###################################',
      '######################################################################################################################....................#############################################################################################################################################################...........###########################...###################################',
      '######################################################################################################################....................#############################################################################################################################################################...........###########################...###################################',
    ],
  },
  {
    code: '5-2',
    name: 'Windmill Platform',
    secretExit: { col: 197, row: 5 },
    rows: [
      '............................................................~~~~~~~~~~~~~.............................................................................................................................................................................................................................................................................................................................................................',
      '......................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '........................................................................................................................................................................................................................................................................................................................oooo...........................................Q..............................................................',
      '......................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '........................................................................................................................................................................................................................................................................................................................====..........................................................................................................',
      '............................................................................................................................................................ooo.....................................*.................................................................................................................................................................................................................................',
      '......................................................................................................................................................................................ooooo.........==................................................................................................................................................................................................................................',
      '...........................................................................................................................................................=====...............................===....................................................................................................................oooooooooo......................................................................................................',
      '....................................................................................................................................................................................=========........................................................................................................................BBBBBBBBBBBB.....................................................................................................',
      '......................................................................................................................................ooo...............ooooooooooo........................................................................oooo............................................oooo...................==............................BBBBB.................................................................................',
      '..........................................................................................................................................................................................................................................................................................................................n.....................BBBBB.................................................................................',
      '...........................................oooo........................................................................................................BBBBBBBBBBBBB........................................................................n......................ooooo...................====...................BBBBBBBBBBBBBBB...............BBBBB.......................................ooooo.....................................',
      '....................................................................................................................................##########.....===...........................................................oooo.....................BBBBBB..............................................................===...............................BBBBB.................................................................................',
      '..........................................######....................................................................................##########...............n...!.................................................n.....................................................................................................n......................BBBBB.................................................................................',
      '................BBBBB.....................######................................................................................###########################################.....................................######............................n.....########.....L.....#######..................!....###############################........BBBBB.......#############################.....L.....#######...........................',
      '................BBBBB...................==######................................................................................###########################################.....................................######.........#################################...........#############################################################........ooooo.......#############################...........#######...........................',
      '................BBBBB.....................######................................................................................###########################################.......s..........................############......#################################...........##############################################################################################################...........#######...........................',
      '................BBBBB.....................######.................................................ooo...oo...................####################################################################################################################################...........##############################################################################################################...........###########.......................',
      '................BBBBB.................====######.........................................................................K..####################################################################################################################################...........##############################################################################################################...........###########.......................',
      '................BBBBB.....................######.......................................oo...ooo..BBB...BB.........##############################################################################################################################################...........##############################################################################################################...........###########.......................',
      '..@......5......ooooo.....................######..n.....#########...########......................................##############################################################################################################################################...........##############################################################################################################...........###############..............G....',
      '#################################################################...################...BB...BBB............#####################################################################################################################################################...........##############################################################################################################...........##################################',
      '#################################################################...################.......................#####################################################################################################################################################...........##############################################################################################################...........##################################',
      '#################################################################...################.......................#####################################################################################################################################################...........##############################################################################################################...........##################################',
    ],
  },
  {
    code: '5-3',
    name: 'Airship Sorting Yard',
    rows: [
      '...................................................................................................................................................................................................................................................................................................................................................................~~~~~~~~~~~~~........................................................................',
      '........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '...................................................................................................................................................................................................................................................................................................................................................oooo.................................................................................................',
      '........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................oooo.........................................*..........................................................................====.................................................................................................',
      '..........................................................................................................................................................................................................................................................ooooo.........==..............................................................................................................................................................................',
      '...........................................................................................................................................................................................................................====....................................===..................................................................................................................................................................................',
      '........................................................................................................................................................................................................................................................=========...............................oooo.............................................oooooooooo............................BBBBB............................................................',
      '....................................................................................................................................oooo........................................................................................................................................................................................................BBBBBBBBBBBB...........................BBBBB............................................................',
      '.........................................................................................................................................................................................................................oooooooooo.............................................................====..................oooo...................==........................................BBBBB...................oooo.....................................',
      '................................................oooo................................................................................====................................................................................BBBBBBBBBBBB...............................................ooo..................................n............................n.................................BBBBB.....................n......................................',
      '......................ooo.................................................................................ooo........................................................................................................==..............................................................................................######..................BBBBBBBBBBBBBBB...........................BBBBB..................######....................................',
      '...............................................######........................................................................................................................oo.....................ooo......................n...........................................................................!........############...........===...........................................BBBBB...............############.................................',
      '.....................=====.....................######....................................................=====....................oooooooooo.....................................ooo.................................BBBBBBBBBBBBBBB.............................................###################################################................n..................................ooooo.......##########################...........................',
      '.............................................==######............................................................................BBBBBBBBBBBB...........................ooo..BB..................................===.......................####..............................###########################################################################################...######################################################.......................',
      '..................ooooooooooo..................######.................................................ooooooooooo.............==.................................................BBB..............##########................n..............####.......s....................+.###########################################################################################...######################################################.......................',
      '...............................................######.................................................................................n.............................oo..BBB...................##########################################################################################################################################################################...######################################################.......................',
      '.................BBBBBBBBBBBBB.............====######...................oo...........................BBBBBBBBBBBBB............BBBBBBBBBBBBBBB..............K..................................##########################################################################################################################################################################...##########################################################...................',
      '.............===...............................######..............ooo.......oo..oo..............===......................===.......................##############..BB.................#################################################################################################################################################################################...##########################################################...................',
      '..@....................n...!...................######..n................BB.................................n...!.....................n..............##############.....................#################################################################################################################################################################################...##########################################################..............G....',
      '#################################################################..BBB.......BB..BB..#############################################################################.....................#################################################################################################################################################################################...#############################################################################',
      '#################################################################....................#############################################################################.....................#################################################################################################################################################################################...#############################################################################',
      '#################################################################....................#############################################################################.....................#################################################################################################################################################################################...#############################################################################',
    ],
  },
  {
    code: '5-4',
    name: 'Thunder Station',
    galeStation: { deck: THUNDER_DECK },
    wildwater: {
      name: 'Eye of the Storm',
      tap: THUNDER_EYE.tap,
      pearl: THUNDER_EYE.pearl,
      steps: [],
      eyeOfStorm: { from: THUNDER_EYE.from, to: THUNDER_EYE.to },
    },
    rows: [
      '.................................................................................................................................................................................................................................................................~~~~~~~~~~~~~..........................................................................................................................................................................',
      '................................................................................................................................................................................................................................................................................................................................................Q.......................................................................................................',
      '........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '............................................................................................................................................................................................................................................................*...........................................................................................................................................................................................',
      '..............................................................................................................................................................................................................................................ooooo.........==..........................................................................................................................................................................................',
      '.......................................................................................................................................................................................................................................................===..............................................................................................................................BBBBB.............................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      '............................................................................................................................................................................................................................................=========.........................................................ooo.......................................................................BBBBB..........................................................B',
      '.......................oooo......................................................................................................................................................................................................................................................................................................ooo.............................ooooo..................BBBBB..........................................................B',
      '.............................................................................................................................................................................................................................................................................................................=====......................................................................BBBBB..........................................................B',
      '.......................====............................................oooo...........................................................................................................................................................................................................oooo..............................................................................................BBBBB..........................................................B',
      '..........................................................................................................................................................................................................................................................................................................ooooooooooo...........##############################.....L.....#######........BBBBB..........................................................B',
      '......................................................................######..........................................................................................................................................................................................................====......................................##############################...........#######........ooooo..........................................................B',
      '.....................oooooooooo.......................................######......................................................oooo.....................................................oooo..........................................................................................................BBBBBBBBBBBBB.......#################################...........###########################...................................................B',
      '....................BBBBBBBBBBBB...............oooo.................==######......................oooo.......................................................................................n..................ooooo................................................................................===.....................#################################...........###############################...............................................B',
      '.................==...................................................######.......................................................n.................oo...................................######...............................####.......s....................................................!...............n...!.........#################################...........###############################.......................===..............===....B',
      '.........................n......................n.....................######......................====...........................BBBBBB...................ooo..ooo.....................############............................#######################################...#####################################################################################...........###############################...............................................B',
      '.................BBBBBBBBBBBBBBB..............BBBBBB..............====######.........................................................................BB.............oo.........##############################.....L.....##############################################...#####################################################################################...........###################################...........................................B',
      '.............===......................................................######...........................................K.................n................BBB..BBB.............##############################...........##############################################...#####################################################################################...........###################################...........................................B',
      '..@.....................n.............................n...............######..n......n.....................!....###################################.................BB..#####################################...........##############################################...#####################################################################################...........###################################............X...................M..........B',
      '###################################################################################################################################################.....................#####################################...........##############################################...#####################################################################################...........###############################################################################',
      '###################################################################################################################################################.....................#####################################...........##############################################...#####################################################################################...........###############################################################################',
      '###################################################################################################################################################.....................#####################################...........##############################################...#####################################################################################...........###############################################################################',
    ].map(thunderRow),
  },
]

// ---------------------------------------------------------------------------
// Glowpipe Caverns (t-066): Gen-1 6-2 extended in place.
// ---------------------------------------------------------------------------

/**
 * Glowpipe Caverns (GEN2-WORLDS.md 6-2, map node 6-2, Gen-1 code 6-2). The
 * Gen-1 caverns are kept up to a flat floor near their end; there the glow
 * galleries are let in: bays whose crystal bridges stand only while the
 * glowpipes beside them pulse, some showing only in a still pool's
 * reflection. The miners' lamp room is the mid checkpoint; its pipe door
 * leads down into the lower mine, and its shelf holds a glowstone only
 * Pocket Lift lifts. Carried to the dead glowpipe at the end of the spur
 * tunnel, the glowstone lights it and shows the Bypass Valve (to 6-c). Past
 * the Blackout Beat bay, a run of three bridge sections above the upper
 * galleries, one pulse each, ends at the Gear. The Test is a long pulse
 * bridge with a puddle mimic waiting at its far end; then the Gen-1 caverns
 * resume, moved east by `GLOW_INSERT`.
 */
export const GLOW_SPLICE = 388
/** The galleries' floor row: the Gen-1 floor at the splice. */
export const GLOW_FLOOR = 15
export const GLOW_BAY_WIDTH = 36
/** Where each bay's pit (and its crystal bridge) begins, from its left. */
export const GLOW_PIT = 14
export type GlowBay = {
  span: number
  foe?: boolean
  pool?: boolean
  pillar?: boolean
  heart?: boolean
}
export const GLOW_LOWER_BAYS: readonly GlowBay[] = [
  { span: 6 },
  { span: 8, foe: true },
  { span: 7, pillar: true },
  { span: 9, pool: true },
  { span: 10, foe: true },
  { span: 8, pillar: true, pool: true },
  { span: 11, foe: true },
  { span: 9, pool: true, pillar: true },
  { span: 12, foe: true },
  { span: 10, pool: true, heart: true },
]
export const GLOW_UPPER_BAYS: readonly GlowBay[] = [
  { span: 8 },
  { span: 10, foe: true },
  { span: 9, pool: true },
  { span: 11, pillar: true, foe: true },
  { span: 10, pool: true },
  { span: 12, foe: true },
  { span: 9, pool: true, pillar: true },
  { span: 13, foe: true },
  { span: 11, pool: true },
  { span: 12, foe: true, pillar: true },
]
const GLOW_LAMP_LEFT = GLOW_SPLICE + GLOW_LOWER_BAYS.length * GLOW_BAY_WIDTH
/** The miners' lamp room: a walk-through hall, the mid checkpoint. */
export const GLOW_LAMP = {
  left: GLOW_LAMP_LEFT,
  width: 36,
  roof: { row: 8, from: GLOW_LAMP_LEFT + 4, to: GLOW_LAMP_LEFT + 31 },
  /** Wall columns; each wall stands down to the doorway at `door`. */
  walls: [4, 5, 30, 31].map((o) => GLOW_LAMP_LEFT + o),
  door: 12,
  checkpoint: GLOW_LAMP_LEFT + 14,
  lift: { col: GLOW_LAMP_LEFT + 9, row: 14 },
  shelf: { row: 12, from: GLOW_LAMP_LEFT + 23, to: GLOW_LAMP_LEFT + 25 },
  glowstone: { col: GLOW_LAMP_LEFT + 24, row: 11 },
  /** The pipe door down to the lower mine. */
  pipe: GLOW_LAMP_LEFT + 19,
  lamps: [
    { col: GLOW_LAMP_LEFT + 8, row: 10 },
    { col: GLOW_LAMP_LEFT + 27, row: 10 },
  ],
}
/** The lower mine, a sealed gallery under the lamp room. */
export const GLOW_MINE = {
  left: GLOW_LAMP_LEFT + 2,
  width: 32,
  top: 16,
  floor: 22,
  exit: GLOW_LAMP_LEFT + 6,
  carts: [GLOW_LAMP_LEFT + 13, GLOW_LAMP_LEFT + 14],
  foe: GLOW_LAMP_LEFT + 21,
  heart: GLOW_LAMP_LEFT + 30,
  tokens: [9, 10, 11, 23, 24, 25].map((o) => GLOW_LAMP_LEFT + o),
}
const GLOW_SPUR_LEFT = GLOW_LAMP_LEFT + GLOW_LAMP.width
/** The spur tunnel over the main line, a dead end at the dead glowpipe. */
export const GLOW_SPUR = {
  left: GLOW_SPUR_LEFT,
  width: 30,
  /** The tunnel's floor and ceiling rows, and its open (west) mouth. */
  floor: 11,
  ceiling: 7,
  mouth: GLOW_SPUR_LEFT + 6,
  /** The end wall's columns. */
  end: GLOW_SPUR_LEFT + 28,
  pipe: { col: GLOW_SPUR_LEFT + 27, top: 8, bottom: 10 },
  valve: { col: GLOW_SPUR_LEFT + 24, row: 10 },
}
const GLOW_BEAT_LEFT = GLOW_SPUR_LEFT + GLOW_SPUR.width
/** Posts and crystal spans of the Blackout Beat bay, from its left. */
const GLOW_BEAT_POSTS = [10, 15, 20, 25, 30, 35]
/** The Blackout Beat bay: the tap, then posts over the pit to the Pearl. */
export const GLOW_BEAT = {
  left: GLOW_BEAT_LEFT,
  width: 45,
  tap: { col: GLOW_BEAT_LEFT + 4, row: GLOW_FLOOR },
  posts: GLOW_BEAT_POSTS.map((o) => GLOW_BEAT_LEFT + o),
  from: GLOW_BEAT_LEFT + 12,
  to: GLOW_BEAT_LEFT + 34,
  /** The Pearl over the last post, on solid footing when the beat ends. */
  pearl: { col: GLOW_BEAT_LEFT + GLOW_BEAT_POSTS.at(-1)!, row: GLOW_FLOOR },
  /** The first stair up to the Gear's bridge run, on the far bank. */
  stair: { row: 11, from: GLOW_BEAT_LEFT + 40, to: GLOW_BEAT_LEFT + 42 },
}
const GLOW_UPPER_LEFT = GLOW_BEAT_LEFT + GLOW_BEAT.width
/**
 * The Gear's bridge run above the upper galleries: three sections, each too
 * long to cross with the next in one pulse, with landings between.
 */
export const GLOW_GEAR_RUN = {
  row: 7,
  start: GLOW_UPPER_LEFT + 1,
  section: 24,
  landing: 3,
  sections: 3,
}
/** The landing at the run's east end, with the Gear over it. */
export const GLOW_GEAR = {
  col:
    GLOW_GEAR_RUN.start +
    GLOW_GEAR_RUN.sections * (GLOW_GEAR_RUN.section + GLOW_GEAR_RUN.landing) +
    1,
  row: GLOW_GEAR_RUN.row - 1,
}
const GLOW_TEST_LEFT = GLOW_UPPER_LEFT + GLOW_UPPER_BAYS.length * GLOW_BAY_WIDTH
/** The Test: one long pulse bridge, a puddle mimic at its far end. */
export const GLOW_TEST = {
  left: GLOW_TEST_LEFT,
  width: 36,
  from: GLOW_TEST_LEFT + 8,
  to: GLOW_TEST_LEFT + 25,
  mimic: GLOW_TEST_LEFT + 27,
}
export const GLOW_INSERT = GLOW_TEST_LEFT + GLOW_TEST.width - GLOW_SPLICE

/** Each bay's bridge columns, its left edge `left`. */
export function glowBaySpan(bay: GlowBay, left: number) {
  return { from: left + GLOW_PIT, to: left + GLOW_PIT + bay.span - 1 }
}

/** Every gallery bay with its left column, lower then upper. */
export function glowBays(): { bay: GlowBay; left: number }[] {
  return [
    ...GLOW_LOWER_BAYS.map((bay, b) => ({
      bay,
      left: GLOW_SPLICE + b * GLOW_BAY_WIDTH,
    })),
    ...GLOW_UPPER_BAYS.map((bay, b) => ({
      bay,
      left: GLOW_UPPER_LEFT + b * GLOW_BAY_WIDTH,
    })),
  ]
}

/** The Gear run's bridge sections, west to east. */
export function glowGearSections(): { from: number; to: number }[] {
  const run = GLOW_GEAR_RUN
  return Array.from({ length: run.sections }, (_, k) => {
    const from = run.start + run.landing + k * (run.section + run.landing)
    return { from, to: from + run.section - 1 }
  })
}

function glowBayCell(bay: GlowBay, o: number, row: number): string {
  const floor = GLOW_FLOOR
  if (o >= GLOW_PIT && o < GLOW_PIT + bay.span) {
    if (row === floor) return ':'
    const middle = GLOW_PIT + Math.floor(bay.span / 2)
    if (row === floor - 3 && Math.abs(o - middle) <= 1) return 'o'
    return '.'
  }
  if (row >= floor) return '#'
  if (
    bay.pillar &&
    (row === floor - 2 || row === floor - 1) &&
    (o === 5 || o === 6)
  )
    return 'B'
  if (bay.foe && row === floor - 1 && o === GLOW_PIT + bay.span + 3) return 'i'
  if (bay.heart && row === floor - 1 && o === 10) return '+'
  return '.'
}

function glowGearRunCell(col: number, row: number): string | null {
  const run = GLOW_GEAR_RUN
  const end = GLOW_GEAR.col + 1
  if (col < run.start || col > end) return null
  if (col === GLOW_GEAR.col && row === GLOW_GEAR.row) return '*'
  if (row !== run.row) return null
  for (const section of glowGearSections())
    if (col >= section.from && col <= section.to) return ':'
  return '='
}

function glowLampCell(col: number, row: number): string {
  const lamp = GLOW_LAMP
  const mine = GLOW_MINE
  const o = col - lamp.left
  if (row > GLOW_FLOOR) {
    const m = col - mine.left
    if (m < 0 || m >= mine.width) return '#'
    if (m === 0 || m === mine.width - 1 || row === mine.top) return 'B'
    if (row === mine.floor + 1) return 'B'
    if (row === mine.floor) return col === mine.exit ? 'E' : '#'
    if (mine.carts.includes(col) && row === mine.floor - 1) return 'B'
    if (row === mine.floor - 1 && col === mine.foe) return 'i'
    if (row === mine.floor - 1 && col === mine.heart) return '+'
    if (row === mine.floor - 3 && mine.tokens.includes(col)) return 'o'
    return '.'
  }
  if (row === GLOW_FLOOR) return col === lamp.pipe ? 'D' : '#'
  if (row === lamp.roof.row && col >= lamp.roof.from && col <= lamp.roof.to)
    return 'B'
  if (lamp.walls.includes(col) && row > lamp.roof.row && row < lamp.door)
    return 'B'
  if (row === lamp.shelf.row && col >= lamp.shelf.from && col <= lamp.shelf.to)
    return '='
  if (col === lamp.glowstone.col && row === lamp.glowstone.row) return '{'
  if (row === GLOW_FLOOR - 1 && col === lamp.checkpoint) return 'K'
  if (col === lamp.lift.col && row === lamp.lift.row) return '3'
  if (row === GLOW_FLOOR - 2 && (o === 11 || o === 12 || o === 16)) return 'o'
  return '.'
}

function glowSpurCell(col: number, row: number): string {
  const spur = GLOW_SPUR
  if (row >= GLOW_FLOOR) return '#'
  if (col < spur.mouth) return '.'
  if (row === spur.floor || row === spur.ceiling) return 'B'
  if (col >= spur.end && row > spur.ceiling && row < spur.floor) return 'B'
  return '.'
}

function glowBeatCell(col: number, row: number): string {
  const beat = GLOW_BEAT
  const o = col - beat.left
  const post = beat.posts.some((p) => col === p || col === p + 1)
  if (col >= beat.posts[0]! && col <= beat.posts.at(-1)! + 1 && !post) {
    if (row === GLOW_FLOOR) return ':'
    if (row === GLOW_FLOOR - 3 && (col - beat.posts[0]!) % 5 === 3) return 'o'
    return '.'
  }
  if (row >= GLOW_FLOOR) return '#'
  if (row === beat.stair.row && col >= beat.stair.from && col <= beat.stair.to)
    return '='
  if (row === GLOW_FLOOR - 2 && (o === 1 || o === 2)) return 'o'
  return '.'
}

function glowTestCell(col: number, row: number): string {
  const test = GLOW_TEST
  if (col >= test.from && col <= test.to) {
    if (row === GLOW_FLOOR) return ':'
    if (row === GLOW_FLOOR - 3 && (col - test.from) % 4 === 1) return 'o'
    return '.'
  }
  if (row >= GLOW_FLOOR) return '#'
  if (row === GLOW_FLOOR - 1 && col === test.mimic) return 'i'
  return '.'
}

function glowGalleryRow(
  bays: readonly GlowBay[],
  left: number,
  row: number,
): string {
  return bays
    .map((bay, b) =>
      Array.from({ length: GLOW_BAY_WIDTH }, (_, o) => {
        const col = left + b * GLOW_BAY_WIDTH + o
        return glowGearRunCell(col, row) ?? glowBayCell(bay, o, row)
      }).join(''),
    )
    .join('')
}

function glowRow(line: string, row: number): string {
  const approach = line.replace('*', '.')
  const span = (from: number, width: number, cell: typeof glowSpurCell) =>
    Array.from({ length: width }, (_, o) => cell(from + o, row)).join('')
  return (
    approach.slice(0, GLOW_SPLICE) +
    glowGalleryRow(GLOW_LOWER_BAYS, GLOW_SPLICE, row) +
    span(GLOW_LAMP.left, GLOW_LAMP.width, glowLampCell) +
    span(GLOW_SPUR.left, GLOW_SPUR.width, glowSpurCell) +
    span(GLOW_BEAT.left, GLOW_BEAT.width, glowBeatCell) +
    glowGalleryRow(GLOW_UPPER_BAYS, GLOW_UPPER_LEFT, row) +
    span(GLOW_TEST.left, GLOW_TEST.width, glowTestCell) +
    approach.slice(GLOW_SPLICE)
  )
}

/** Glowpipes beside every bridge, at the Gear run's landings, and the dead one. */
export const GLOW_PIPES: NonNullable<StageDef['glowpipes']> = [
  ...glowBays().flatMap(({ bay, left }) => {
    const { from, to } = glowBaySpan(bay, left)
    return [from - 1, to + 1].map((col) => ({
      col,
      top: GLOW_FLOOR - 4,
      bottom: GLOW_FLOOR - 1,
    }))
  }),
  ...[GLOW_BEAT.posts[0]! - 1, GLOW_BEAT.posts.at(-1)! + 2].map((col) => ({
    col,
    top: GLOW_FLOOR - 4,
    bottom: GLOW_FLOOR - 1,
  })),
  ...[GLOW_TEST.from - 1, GLOW_TEST.to + 1].map((col) => ({
    col,
    top: GLOW_FLOOR - 4,
    bottom: GLOW_FLOOR - 1,
  })),
  { ...GLOW_SPUR.pipe, dead: true as const },
]

/** The pools under the reflection bays' bridges. */
export const GLOW_POOLS: NonNullable<StageDef['glowPools']> = glowBays()
  .filter(({ bay }) => bay.pool)
  .map(({ bay, left }) => ({ ...glowBaySpan(bay, left), surface: 20 }))

// ---------------------------------------------------------------------------
// Echo Sluice (t-069): Gen-1 6-3 extended in place.
// ---------------------------------------------------------------------------

/**
 * Echo Sluice (GEN2-WORLDS.md 6-3, map node 6-3, Gen-1 code 6-3). The Gen-1
 * sluice is kept up to the flat floor just past its Bottled Storm vial;
 * there the echo works are let in. Sluice gates lift to noise (a ground
 * pound, a Ballast Boots landing, a Bottled Storm gust), and the same noise
 * wakes the puddle mimics in range: the bell yard, the lock steps over open
 * water, the twin and long culverts, the sluice control (mid checkpoint,
 * whose pipe door leads up into the flooded gallery for the Tidecoat), the
 * echo steps, the hush loft (the quietest gate, which only a dropped crate's
 * thud lifts, with the Gear behind it), the mimic marsh, the Sound Made
 * Solid bay and the Test, a noise-gate sequence over open water. Then the
 * Gen-1 sluice resumes, moved east by `ECHO_INSERT`.
 */
export const ECHO_SPLICE = 286
/** The echo works' floor row: the Gen-1 floor at the splice. */
export const ECHO_FLOOR = 17
/** The first water row of every open-water pit. */
export const ECHO_WATER = 18

type EchoCell = (col: number, row: number) => string

function echoGround(row: number): string {
  return row >= ECHO_FLOOR ? '#' : '.'
}

function echoPit(row: number): string {
  return row >= ECHO_WATER ? 'w' : '.'
}

/** The bell yard: two gates, mimics asleep behind each. Bottled Storm opens them. */
export const ECHO_YARD = {
  left: ECHO_SPLICE,
  width: 44,
  gates: [10, 28].map((o) => ECHO_SPLICE + o),
  mimics: [13, 34, 38].map((o) => ECHO_SPLICE + o),
}

function echoYardCell(col: number, row: number): string {
  const yard = ECHO_YARD
  const o = col - yard.left
  if (row >= ECHO_FLOOR) return '#'
  if (yard.gates.includes(col)) return 'Z'
  if (row === ECHO_FLOOR - 1 && yard.mimics.includes(col)) return 'i'
  if (row === ECHO_FLOOR - 3 && [4, 5, 6, 20, 21, 22].includes(o)) return 'o'
  return '.'
}

/**
 * A lock run: islands over open water, a gate standing one column in from
 * each island's east end. An island's top is `rise` rows above the floor.
 */
export type EchoLockStep = {
  island: number
  pit: number
  rise?: number
  mimic?: true
}
export type EchoLock = {
  island: { from: number; to: number }
  /** The island's top row (where she stands). */
  top: number
  gate: number
  pit: { from: number; to: number }
  mimic?: number
}

/** Each lock of a run starting at column `from`, west to east. */
function echoLockRun(from: number, steps: readonly EchoLockStep[]): EchoLock[] {
  let col = from
  return steps.map((lock) => {
    const island = { from: col, to: col + lock.island - 1 }
    const pit = { from: island.to + 1, to: island.to + lock.pit }
    col = pit.to + 1
    return {
      island,
      top: ECHO_FLOOR - (lock.rise ?? 0),
      gate: island.to - 1,
      pit,
      ...(lock.mimic ? { mimic: island.from + 4 } : {}),
    }
  })
}

function echoLockCell(locks: EchoLock[], col: number, row: number) {
  for (const lock of locks) {
    if (col >= lock.pit.from && col <= lock.pit.to) return echoPit(row)
    if (col < lock.island.from || col > lock.island.to) continue
    if (row >= lock.top) return '#'
    if (col === lock.gate) return 'Z'
    if (row === lock.top - 1 && col === lock.mimic) return 'i'
    if (row === lock.top - 3 && col === lock.island.from + 4) return 'o'
    return '.'
  }
  return null
}

function echoLockWidth(steps: readonly EchoLockStep[]): number {
  return steps.reduce((sum, lock) => sum + lock.island + lock.pit, 0)
}

/** The lock steps: islands over open water, a gate at each island's east end. */
export const ECHO_LOCK_STEPS: readonly EchoLockStep[] = [
  { island: 8, pit: 3 },
  { island: 7, pit: 4, mimic: true },
  { island: 9, pit: 4 },
  { island: 7, pit: 5, mimic: true },
  { island: 8, pit: 4, mimic: true },
  { island: 10, pit: 5 },
]
const ECHO_LOCKS_LEFT = ECHO_YARD.left + ECHO_YARD.width
const ECHO_LOCKS_ENTRY = 6
export const ECHO_LOCKS = {
  left: ECHO_LOCKS_LEFT,
  width: ECHO_LOCKS_ENTRY + echoLockWidth(ECHO_LOCK_STEPS) + 4,
  /** Ballast Boots, on the dry approach. */
  boots: { col: ECHO_LOCKS_LEFT + 3, row: ECHO_FLOOR - 1 },
}

/** Each lock step's island, gate, pit and sleeping mimic, west to east. */
export function echoLocks(): EchoLock[] {
  return echoLockRun(ECHO_LOCKS.left + ECHO_LOCKS_ENTRY, ECHO_LOCK_STEPS)
}

function echoLocksCell(col: number, row: number): string {
  if (col === ECHO_LOCKS.boots.col && row === ECHO_LOCKS.boots.row) return '5'
  return echoLockCell(echoLocks(), col, row) ?? echoGround(row)
}

const ECHO_CULVERT_LEFT = ECHO_LOCKS.left + ECHO_LOCKS.width
/**
 * The culverts: twin gates one noise lifts together (waking the nest between
 * them), then a long low culvert whose two gates lie too far apart for one.
 */
export const ECHO_CULVERT = {
  left: ECHO_CULVERT_LEFT,
  width: 60,
  twin: [8, 12].map((o) => ECHO_CULVERT_LEFT + o),
  nest: [9, 10, 11].map((o) => ECHO_CULVERT_LEFT + o),
  /** The long culvert's low ceiling, and its two gates under it. */
  ceiling: {
    row: 12,
    from: ECHO_CULVERT_LEFT + 18,
    to: ECHO_CULVERT_LEFT + 54,
  },
  long: [24, 44].map((o) => ECHO_CULVERT_LEFT + o),
  mimics: [32, 38, 50].map((o) => ECHO_CULVERT_LEFT + o),
}

function echoCulvertCell(col: number, row: number): string {
  const culvert = ECHO_CULVERT
  const o = col - culvert.left
  if (row >= ECHO_FLOOR) return '#'
  const { ceiling } = culvert
  if (row === ceiling.row && col >= ceiling.from && col <= ceiling.to)
    return 'B'
  if (culvert.twin.includes(col)) return 'Z'
  if (culvert.long.includes(col) && row > ceiling.row) return 'Z'
  if (row === ECHO_FLOOR - 1 && culvert.nest.includes(col)) return 'i'
  if (row === ECHO_FLOOR - 1 && culvert.mimics.includes(col)) return 'i'
  if (row === ECHO_FLOOR - 3 && (o === 3 || o === 15 || o === 57)) return 'o'
  if (row === ECHO_FLOOR - 2 && o > 26 && o < 42 && o % 4 === 0) return 'o'
  return '.'
}

const ECHO_SPILL_LEFT = ECHO_CULVERT.left + ECHO_CULVERT.width
/** The spill locks: a lock run whose islands rise and fall over the water. */
export const ECHO_SPILL_STEPS: readonly EchoLockStep[] = [
  { island: 7, pit: 3, rise: 1 },
  { island: 8, pit: 4, rise: 2, mimic: true },
  { island: 7, pit: 3, rise: 3 },
  { island: 9, pit: 4, rise: 1, mimic: true },
  { island: 7, pit: 4 },
  { island: 8, pit: 3, rise: 2, mimic: true },
  { island: 10, pit: 4 },
]
const ECHO_SPILL_ENTRY = 4
export const ECHO_SPILL = {
  left: ECHO_SPILL_LEFT,
  width: ECHO_SPILL_ENTRY + echoLockWidth(ECHO_SPILL_STEPS) + 4,
}

/** Each spill lock's island, gate, pit and sleeping mimic, west to east. */
export function echoSpillLocks(): EchoLock[] {
  return echoLockRun(ECHO_SPILL.left + ECHO_SPILL_ENTRY, ECHO_SPILL_STEPS)
}

function echoSpillCell(col: number, row: number): string {
  return echoLockCell(echoSpillLocks(), col, row) ?? echoGround(row)
}

const ECHO_BELLS_LEFT = ECHO_SPILL.left + ECHO_SPILL.width
/**
 * The bell chain: a row of narrow chambers between gates, each gate lifted
 * by its own noise, and each noise waking the mimic in the next chamber.
 */
export const ECHO_BELLS = {
  left: ECHO_BELLS_LEFT,
  width: 40,
  gates: [8, 13, 18, 23, 28].map((o) => ECHO_BELLS_LEFT + o),
  mimics: [11, 16, 21, 26].map((o) => ECHO_BELLS_LEFT + o),
}

function echoBellsCell(col: number, row: number): string {
  const bells = ECHO_BELLS
  const o = col - bells.left
  if (row >= ECHO_FLOOR) return '#'
  if (bells.gates.includes(col)) return 'Z'
  if (row === ECHO_FLOOR - 1 && bells.mimics.includes(col)) return 'i'
  if (row === ECHO_FLOOR - 3 && (o === 3 || o === 4 || o === 34)) return 'o'
  return '.'
}

const ECHO_TOWER_LEFT = ECHO_BELLS.left + ECHO_BELLS.width
/**
 * The bell tower: a stair up to a high belfry with a gate and two mimics
 * asleep on it, then a long leap down across open water.
 */
export const ECHO_TOWER = {
  left: ECHO_TOWER_LEFT,
  width: 52,
  steps: [
    { from: 6, to: 10, top: ECHO_FLOOR - 2 },
    { from: 11, to: 15, top: ECHO_FLOOR - 4 },
    { from: 16, to: 33, top: ECHO_FLOOR - 6 },
  ].map((step) => ({
    from: ECHO_TOWER_LEFT + step.from,
    to: ECHO_TOWER_LEFT + step.to,
    top: step.top,
  })),
  gate: ECHO_TOWER_LEFT + 24,
  mimics: [20, 29].map((o) => ECHO_TOWER_LEFT + o),
  pit: { from: ECHO_TOWER_LEFT + 34, to: ECHO_TOWER_LEFT + 39 },
}

function echoTowerCell(col: number, row: number): string {
  const tower = ECHO_TOWER
  const o = col - tower.left
  if (col >= tower.pit.from && col <= tower.pit.to) return echoPit(row)
  const step = tower.steps.find((s) => col >= s.from && col <= s.to)
  const top = step?.top ?? ECHO_FLOOR
  if (row >= top) return '#'
  if (col === tower.gate) return 'Z'
  if (row === top - 1 && tower.mimics.includes(col)) return 'i'
  if (row === top - 3 && (o === 3 || o === 13 || o === 18 || o === 45))
    return 'o'
  return '.'
}

const ECHO_CONTROL_LEFT = ECHO_TOWER.left + ECHO_TOWER.width
/**
 * The sluice control, the mid checkpoint: a walk-through house whose control
 * wheel (a valve switch) lifts the east sluice. Its shelf holds a Tidecoat,
 * and its pipe door leads up into the flooded gallery.
 */
export const ECHO_CONTROL = {
  left: ECHO_CONTROL_LEFT,
  width: 40,
  roof: { row: 10, from: ECHO_CONTROL_LEFT + 4, to: ECHO_CONTROL_LEFT + 35 },
  /** Wall columns; each wall stands down to the doorway at `door`. */
  walls: [4, 5, 34, 35].map((o) => ECHO_CONTROL_LEFT + o),
  door: 13,
  checkpoint: ECHO_CONTROL_LEFT + 10,
  shelf: { row: 13, from: ECHO_CONTROL_LEFT + 14, to: ECHO_CONTROL_LEFT + 16 },
  tidecoat: { col: ECHO_CONTROL_LEFT + 15, row: 12 },
  /** The pipe door up to the flooded gallery. */
  pipe: ECHO_CONTROL_LEFT + 20,
  /** The control wheel, and the sluice it lifts (the east doorway). */
  wheel: { col: ECHO_CONTROL_LEFT + 27, row: ECHO_FLOOR - 1 },
  sluice: ECHO_CONTROL_LEFT + 35,
  /** Bottled Storm, outside the east doorway. */
  storm: { col: ECHO_CONTROL_LEFT + 38, row: ECHO_FLOOR - 1 },
}
/** The flooded gallery, a sealed water room over the sluice control. */
export const ECHO_GALLERY = {
  left: ECHO_CONTROL_LEFT + 2,
  width: 32,
  top: 1,
  floor: 8,
  /** The dry ledge with the exit pipe, at the gallery's west end. */
  exit: ECHO_CONTROL_LEFT + 5,
  water: { from: ECHO_CONTROL_LEFT + 9, to: ECHO_CONTROL_LEFT + 32 },
  /** Pillars up from the floor, and one down from the roof. */
  low: [14, 26].map((o) => ECHO_CONTROL_LEFT + o),
  high: ECHO_CONTROL_LEFT + 20,
  heart: ECHO_CONTROL_LEFT + 30,
  tokens: [11, 17, 23, 29].map((o) => ECHO_CONTROL_LEFT + o),
}

function echoGalleryCell(col: number, row: number): string | null {
  const gallery = ECHO_GALLERY
  const m = col - gallery.left
  if (m < 0 || m >= gallery.width || row < gallery.top) return null
  if (row > gallery.floor + 1) return null
  if (m === 0 || m === gallery.width - 1 || row === gallery.top) return 'B'
  if (row === gallery.floor + 1) return 'B'
  if (row === gallery.floor) return col === gallery.exit ? 'E' : '#'
  const water = col >= gallery.water.from && col <= gallery.water.to
  if (gallery.low.includes(col) && row >= gallery.floor - 2) return 'B'
  if (col === gallery.high && row <= gallery.top + 3) return 'B'
  if (row === gallery.floor - 1 && col === gallery.heart) return '+'
  if (row === gallery.floor - 3 && gallery.tokens.includes(col)) return 'o'
  return water ? 'w' : '.'
}

function echoControlCell(col: number, row: number): string {
  const control = ECHO_CONTROL
  const o = col - control.left
  const gallery = echoGalleryCell(col, row)
  if (gallery) return gallery
  if (row === ECHO_FLOOR) return col === control.pipe ? 'D' : '#'
  if (row > ECHO_FLOOR) return '#'
  const { roof, shelf } = control
  if (row === roof.row && col >= roof.from && col <= roof.to) return 'B'
  if (control.walls.includes(col) && row > roof.row && row < control.door)
    return 'B'
  if (col === control.sluice && row >= control.door) return 'g'
  if (row === shelf.row && col >= shelf.from && col <= shelf.to) return '='
  if (col === control.tidecoat.col && row === control.tidecoat.row) return '6'
  if (col === control.wheel.col && row === control.wheel.row) return 'v'
  if (col === control.storm.col && row === control.storm.row) return '2'
  if (row === ECHO_FLOOR - 1 && col === control.checkpoint) return 'K'
  if (row === ECHO_FLOOR - 3 && (o === 8 || o === 23 || o === 31)) return 'o'
  return '.'
}

const ECHO_SHOT_LEFT = ECHO_CONTROL.left + ECHO_CONTROL.width
/**
 * The long shot: each gate stands past a pit, beyond the reach of any noise
 * she makes on the near lip. A Bottled Storm gust fired across cracks against
 * it, and that rings it open.
 */
export const ECHO_SHOT = {
  left: ECHO_SHOT_LEFT,
  width: 44,
  shots: [8, 26].map((o) => ({
    from: ECHO_SHOT_LEFT + o,
    to: ECHO_SHOT_LEFT + o + 4,
    gate: ECHO_SHOT_LEFT + o + 7,
  })),
  mimic: ECHO_SHOT_LEFT + 20,
}

function echoShotCell(col: number, row: number): string {
  const shot = ECHO_SHOT
  const o = col - shot.left
  if (shot.shots.some((s) => col >= s.from && col <= s.to)) return echoPit(row)
  if (row >= ECHO_FLOOR) return '#'
  if (shot.shots.some((s) => s.gate === col)) return 'Z'
  if (row === ECHO_FLOOR - 1 && col === shot.mimic) return 'i'
  if (row === ECHO_FLOOR - 4 && shot.shots.some((s) => s.from + 2 === col))
    return 'o'
  if (row === ECHO_FLOOR - 3 && (o === 3 || o === 38 || o === 39)) return 'o'
  return '.'
}

const ECHO_STEPS_LEFT = ECHO_SHOT.left + ECHO_SHOT.width
/** The echo steps: three raised steps, a gate and a sleeping mimic on each. */
export const ECHO_STEPS = {
  left: ECHO_STEPS_LEFT,
  width: 48,
  steps: [
    { from: 6, to: 17, top: ECHO_FLOOR - 2, gate: 14, mimic: 9 },
    { from: 18, to: 29, top: ECHO_FLOOR - 4, gate: 26, mimic: 21 },
    { from: 30, to: 41, top: ECHO_FLOOR - 2, gate: 38, mimic: 33 },
  ].map((step) => ({
    from: ECHO_STEPS_LEFT + step.from,
    to: ECHO_STEPS_LEFT + step.to,
    top: step.top,
    gate: ECHO_STEPS_LEFT + step.gate,
    mimic: ECHO_STEPS_LEFT + step.mimic,
  })),
}

function echoStepsCell(col: number, row: number): string {
  const step = ECHO_STEPS.steps.find((s) => col >= s.from && col <= s.to)
  const top = step?.top ?? ECHO_FLOOR
  if (row >= top) return '#'
  if (step && col === step.gate) return 'Z'
  if (step && col === step.mimic && row === top - 1) return 'i'
  if (step && row === top - 3 && col === step.from + 2) return 'o'
  return '.'
}

const ECHO_AQUEDUCT_LEFT = ECHO_STEPS.left + ECHO_STEPS.width
/**
 * The aqueduct: a walkway high over a water trough, up a stair and down
 * again, with three gates and a mimic asleep past each. A swimmer can pass
 * under the gates through the trough.
 */
export const ECHO_AQUEDUCT = {
  left: ECHO_AQUEDUCT_LEFT,
  width: 70,
  walk: { row: 13, from: ECHO_AQUEDUCT_LEFT + 4, to: ECHO_AQUEDUCT_LEFT + 59 },
  trough: { from: ECHO_AQUEDUCT_LEFT + 6, to: ECHO_AQUEDUCT_LEFT + 57 },
  /** The stair blocks up at the west end and down at the east end. */
  stairs: [2, 3, 60, 61].map((o) => ECHO_AQUEDUCT_LEFT + o),
  gates: [16, 32, 48].map((o) => ECHO_AQUEDUCT_LEFT + o),
  mimics: [22, 38, 53].map((o) => ECHO_AQUEDUCT_LEFT + o),
}

function echoAqueductCell(col: number, row: number): string {
  const duct = ECHO_AQUEDUCT
  const o = col - duct.left
  const { walk, trough } = duct
  if (col >= trough.from && col <= trough.to && row > walk.row)
    return echoPit(row)
  if (row >= ECHO_FLOOR) return '#'
  if (row === walk.row && col >= walk.from && col <= walk.to) return 'B'
  if (duct.stairs.includes(col) && row >= ECHO_FLOOR - 2) return 'B'
  if (row < walk.row && duct.gates.includes(col)) return 'Z'
  if (row === walk.row - 1 && duct.mimics.includes(col)) return 'i'
  if (row === walk.row - 3 && o > 8 && o < 56 && o % 8 === 4) return 'o'
  return '.'
}

const ECHO_CISTERN_LEFT = ECHO_AQUEDUCT.left + ECHO_AQUEDUCT.width
/**
 * The cistern: the floor drops into a sunken basin with drain pools in it,
 * three gates and their mimics, and a stair back up at the far side.
 */
export const ECHO_CISTERN = {
  left: ECHO_CISTERN_LEFT,
  width: 70,
  basin: { from: ECHO_CISTERN_LEFT + 6, to: ECHO_CISTERN_LEFT + 53, top: 20 },
  pools: [16, 36].map((o) => ({
    from: ECHO_CISTERN_LEFT + o,
    to: ECHO_CISTERN_LEFT + o + 2,
  })),
  /** The stair up out of the basin: its step's columns and top row. */
  step: { from: ECHO_CISTERN_LEFT + 54, to: ECHO_CISTERN_LEFT + 55, top: 18 },
  gates: [12, 28, 46].map((o) => ECHO_CISTERN_LEFT + o),
  mimics: [22, 32, 50].map((o) => ECHO_CISTERN_LEFT + o),
}

function echoCisternCell(col: number, row: number): string {
  const cistern = ECHO_CISTERN
  const o = col - cistern.left
  const { basin, step } = cistern
  const inBasin = col >= basin.from && col <= basin.to
  const top = inBasin
    ? basin.top
    : col >= step.from && col <= step.to
      ? step.top
      : ECHO_FLOOR
  if (inBasin && cistern.pools.some((p) => col >= p.from && col <= p.to))
    return row > basin.top ? 'w' : '.'
  if (row >= top) return '#'
  if (inBasin && cistern.gates.includes(col)) return 'Z'
  if (row === top - 1 && cistern.mimics.includes(col)) return 'i'
  if (row === top - 3 && inBasin && o % 8 === 2) return 'o'
  return '.'
}
const ECHO_LOFT_LEFT = ECHO_CISTERN.left + ECHO_CISTERN.width
/**
 * The hush loft over the main line: a ledge up to it, Pocket Lift and a
 * crate on its floor, and the quietest gate. Only a dropped crate's thud
 * lifts it; behind it, in a sealed nook, is the Gear.
 */
export const ECHO_LOFT = {
  left: ECHO_LOFT_LEFT,
  width: 34,
  ledge: { row: 13, from: ECHO_LOFT_LEFT + 2, to: ECHO_LOFT_LEFT + 4 },
  floor: 9,
  ceiling: 4,
  from: ECHO_LOFT_LEFT + 6,
  to: ECHO_LOFT_LEFT + 30,
  lift: { col: ECHO_LOFT_LEFT + 9, row: 8 },
  crate: { col: ECHO_LOFT_LEFT + 14, row: 8 },
  hush: ECHO_LOFT_LEFT + 22,
  gear: { col: ECHO_LOFT_LEFT + 27, row: 8 },
}

function echoLoftCell(col: number, row: number): string {
  const loft = ECHO_LOFT
  const o = col - loft.left
  if (row >= ECHO_FLOOR) return '#'
  const { ledge } = loft
  if (row === ledge.row && col >= ledge.from && col <= ledge.to) return '='
  if (col >= loft.from && col <= loft.to) {
    if (row === loft.floor || row === loft.ceiling) return 'B'
    if (col === loft.to && row > loft.ceiling && row < loft.floor) return 'B'
    if (col === loft.hush && row > loft.ceiling && row < loft.floor) return 'Z'
    if (col === loft.lift.col && row === loft.lift.row) return '3'
    if (col === loft.crate.col && row === loft.crate.row) return 'c'
    if (col === loft.gear.col && row === loft.gear.row) return '*'
  }
  if (row === ECHO_FLOOR - 3 && o >= 10 && o <= 24 && o % 2 === 0) return 'o'
  return '.'
}

const ECHO_MARSH_LEFT = ECHO_LOFT.left + ECHO_LOFT.width
/**
 * The mimic marsh: Bottled Storm on the way in, a row of sleeping mimics,
 * then a gate whose noise wakes them.
 */
export const ECHO_MARSH = {
  left: ECHO_MARSH_LEFT,
  width: 46,
  mimics: [8, 12, 16, 20, 24].map((o) => ECHO_MARSH_LEFT + o),
  gate: ECHO_MARSH_LEFT + 31,
  heart: { col: ECHO_MARSH_LEFT + 38, row: ECHO_FLOOR - 1 },
  /** Bottled Storm again, for a heroine who left the loft with Pocket Lift. */
  storm: { col: ECHO_MARSH_LEFT + 2, row: ECHO_FLOOR - 1 },
}

function echoMarshCell(col: number, row: number): string {
  const marsh = ECHO_MARSH
  const o = col - marsh.left
  if (row >= ECHO_FLOOR) return '#'
  if (col === marsh.gate) return 'Z'
  if (row === ECHO_FLOOR - 1 && marsh.mimics.includes(col)) return 'i'
  if (col === marsh.heart.col && row === marsh.heart.row) return '+'
  if (col === marsh.storm.col && row === marsh.storm.row) return '2'
  if (row === ECHO_FLOOR - 3 && (o === 3 || o === 4 || o === 42)) return 'o'
  return '.'
}

const ECHO_DRAINS_LEFT = ECHO_MARSH.left + ECHO_MARSH.width
/**
 * The drain shafts: three water shafts, each with its gate on the far lip,
 * so she must ring it open from the near side before she jumps.
 */
export const ECHO_DRAINS = {
  left: ECHO_DRAINS_LEFT,
  width: 56,
  shafts: [10, 24, 38].map((o) => ({
    from: ECHO_DRAINS_LEFT + o,
    to: ECHO_DRAINS_LEFT + o + 3,
    gate: ECHO_DRAINS_LEFT + o + 5,
    mimic: ECHO_DRAINS_LEFT + o + 9,
  })),
}

function echoDrainsCell(col: number, row: number): string {
  const drains = ECHO_DRAINS
  const o = col - drains.left
  const shaft = drains.shafts.find((s) => col >= s.from && col <= s.to)
  if (shaft) return echoPit(row)
  if (row >= ECHO_FLOOR) return '#'
  if (drains.shafts.some((s) => s.gate === col)) return 'Z'
  if (row === ECHO_FLOOR - 1 && drains.shafts.some((s) => s.mimic === col))
    return 'i'
  if (row === ECHO_FLOOR - 4 && drains.shafts.some((s) => s.from + 1 === col))
    return 'o'
  if (row === ECHO_FLOOR - 3 && (o === 3 || o === 52)) return 'o'
  return '.'
}
const ECHO_BAY_LEFT = ECHO_DRAINS.left + ECHO_DRAINS.width
const ECHO_BAY_POSTS = [14, 20, 26, 32, 38]
/**
 * The Sound Made Solid bay: the tap on the near bank, then open water
 * crossed on posts. High over the middle post hangs the Pearl, which only
 * a climb of rising ring-waves reaches.
 */
export const ECHO_BAY = {
  left: ECHO_BAY_LEFT,
  width: 48,
  tap: { col: ECHO_BAY_LEFT + 5, row: ECHO_FLOOR },
  pit: { from: ECHO_BAY_LEFT + 10, to: ECHO_BAY_LEFT + 41 },
  posts: ECHO_BAY_POSTS.map((o) => ECHO_BAY_LEFT + o),
  pearl: { col: ECHO_BAY_LEFT + ECHO_BAY_POSTS[2]!, row: 5 },
}

function echoBayCell(col: number, row: number): string {
  const bay = ECHO_BAY
  const o = col - bay.left
  const post = bay.posts.some((p) => col === p || col === p + 1)
  if (col >= bay.pit.from && col <= bay.pit.to && !post) {
    if (row === ECHO_FLOOR - 3 && (col - bay.pit.from) % 6 === 2) return 'o'
    return echoPit(row)
  }
  if (row >= ECHO_FLOOR) return '#'
  if (row === ECHO_FLOOR - 3 && (o === 2 || o === 3 || o === 45)) return 'o'
  return '.'
}

const ECHO_TEST_LEFT = ECHO_BAY.left + ECHO_BAY.width
const ECHO_TEST_STRIDE = 11
/**
 * The Test, a noise-gate sequence over open water: Ballast Boots on the near
 * bank, then four gates standing in the water between narrow posts, each
 * lifted by its own noise, with a mimic asleep on each of the first posts.
 */
export const ECHO_TEST = {
  left: ECHO_TEST_LEFT,
  width: 58,
  boots: { col: ECHO_TEST_LEFT + 3, row: ECHO_FLOOR - 1 },
  /** The near bank's last column; four strides of gap, gate, gap, post follow. */
  bank: ECHO_TEST_LEFT + 7,
  gates: [0, 1, 2, 3].map((k) => ECHO_TEST_LEFT + 8 + k * ECHO_TEST_STRIDE + 2),
  posts: [0, 1, 2, 3].map((k) => ({
    from: ECHO_TEST_LEFT + 8 + k * ECHO_TEST_STRIDE + 5,
    to: ECHO_TEST_LEFT + 8 + k * ECHO_TEST_STRIDE + 10,
  })),
  mimics: [0, 1, 2].map((k) => ECHO_TEST_LEFT + 8 + k * ECHO_TEST_STRIDE + 8),
}

function echoTestCell(col: number, row: number): string {
  const test = ECHO_TEST
  const o = col - test.left
  if (col > test.bank && col < test.posts.at(-1)!.from) {
    const post = test.posts.some((p) => col >= p.from && col <= p.to)
    if (!post) {
      if (test.gates.includes(col) && row <= ECHO_FLOOR) return 'Z'
      return echoPit(row)
    }
  }
  if (row >= ECHO_FLOOR) return '#'
  if (col === test.boots.col && row === test.boots.row) return '5'
  if (row === ECHO_FLOOR - 1 && test.mimics.includes(col)) return 'i'
  if (row === ECHO_FLOOR - 3 && (o === 1 || o === 54 || o === 55)) return 'o'
  return '.'
}

export const ECHO_INSERT = ECHO_TEST.left + ECHO_TEST.width - ECHO_SPLICE

const ECHO_SECTIONS: { left: number; width: number; cell: EchoCell }[] = [
  { ...ECHO_YARD, cell: echoYardCell },
  { ...ECHO_LOCKS, cell: echoLocksCell },
  { ...ECHO_CULVERT, cell: echoCulvertCell },
  { ...ECHO_SPILL, cell: echoSpillCell },
  { ...ECHO_BELLS, cell: echoBellsCell },
  { ...ECHO_TOWER, cell: echoTowerCell },
  { ...ECHO_CONTROL, cell: echoControlCell },
  { ...ECHO_SHOT, cell: echoShotCell },
  { ...ECHO_STEPS, cell: echoStepsCell },
  { ...ECHO_AQUEDUCT, cell: echoAqueductCell },
  { ...ECHO_CISTERN, cell: echoCisternCell },
  { ...ECHO_LOFT, cell: echoLoftCell },
  { ...ECHO_MARSH, cell: echoMarshCell },
  { ...ECHO_DRAINS, cell: echoDrainsCell },
  { ...ECHO_BAY, cell: echoBayCell },
  { ...ECHO_TEST, cell: echoTestCell },
]

function echoRow(line: string, row: number): string {
  const approach = line.replace('*', '.')
  return (
    approach.slice(0, ECHO_SPLICE) +
    ECHO_SECTIONS.map(({ left, width, cell }) =>
      Array.from({ length: width }, (_, o) => cell(left + o, row)).join(''),
    ).join('') +
    approach.slice(ECHO_SPLICE)
  )
}

/** Every noise gate in the echo works, west to east (the hush gate too). */
export const ECHO_GATES: NonNullable<StageDef['echoGates']> = [
  ...ECHO_YARD.gates.map((col) => ({ col, top: 0, bottom: ECHO_FLOOR - 1 })),
  ...echoLocks().map(({ gate, top }) => ({
    col: gate,
    top: 0,
    bottom: top - 1,
  })),
  ...ECHO_CULVERT.twin.map((col) => ({ col, top: 0, bottom: ECHO_FLOOR - 1 })),
  ...ECHO_CULVERT.long.map((col) => ({
    col,
    top: ECHO_CULVERT.ceiling.row + 1,
    bottom: ECHO_FLOOR - 1,
  })),
  ...echoSpillLocks().map(({ gate, top }) => ({
    col: gate,
    top: 0,
    bottom: top - 1,
  })),
  ...ECHO_BELLS.gates.map((col) => ({ col, top: 0, bottom: ECHO_FLOOR - 1 })),
  { col: ECHO_TOWER.gate, top: 0, bottom: ECHO_TOWER.steps[2]!.top - 1 },
  ...ECHO_SHOT.shots.map(({ gate }) => ({
    col: gate,
    top: 0,
    bottom: ECHO_FLOOR - 1,
  })),
  ...ECHO_STEPS.steps.map((step) => ({
    col: step.gate,
    top: 0,
    bottom: step.top - 1,
  })),
  ...ECHO_AQUEDUCT.gates.map((col) => ({
    col,
    top: 0,
    bottom: ECHO_AQUEDUCT.walk.row - 1,
  })),
  ...ECHO_CISTERN.gates.map((col) => ({
    col,
    top: 0,
    bottom: ECHO_CISTERN.basin.top - 1,
  })),
  {
    col: ECHO_LOFT.hush,
    top: ECHO_LOFT.ceiling + 1,
    bottom: ECHO_LOFT.floor - 1,
    hush: true as const,
  },
  { col: ECHO_MARSH.gate, top: 0, bottom: ECHO_FLOOR - 1 },
  ...ECHO_DRAINS.shafts.map(({ gate }) => ({
    col: gate,
    top: 0,
    bottom: ECHO_FLOOR - 1,
  })),
  ...ECHO_TEST.gates.map((col) => ({ col, top: 0, bottom: ECHO_FLOOR })),
]

/** Rose Chapel (GEN2-WORLDS.md 6-c): its valve powers pink rails elsewhere. */
export const ROSE_CHAPEL_CODE = '6-c'

/**
 * The map nodes whose courses GEN2-WORLDS.md gives Rose rails, declared as
 * `switchBlocks` and powered by the saved clear (`roseRailsPowered`).
 */
export const ROSE_RAIL_NODES = [
  '6-2',
  '6-4',
  '7-2',
  '7-4',
  '8-3',
  'sky-4',
] as const

/** Whether a save's clears include Rose Chapel, so its rails stand solid. */
export function roseRailsPowered(
  done: Iterable<string> | { has(code: string): boolean },
): boolean {
  if ('has' in done && typeof done.has === 'function')
    return done.has(ROSE_CHAPEL_CODE)
  for (const code of done as Iterable<string>)
    if (code === ROSE_CHAPEL_CODE) return true
  return false
}

/**
 * Rose rails on one row: each [from, to] span stands solid once Rose Chapel
 * is cleared, outlined in pink until then. Put them at the walking surface,
 * across a gap, never at the bottom of a pit she cannot climb out of.
 */
export function roseRails(
  row: number,
  spans: readonly (readonly [number, number])[],
): NonNullable<StageDef['switchBlocks']> {
  return spans.map(([from, to]) => ({ chapel: '6-c', row, from, to }))
}

/** Castle 6-4 (map 6-castle): extend the inherited approach before the
 * original arena. A sealed overhead prism alcove uses the existing pipes.
 * The new checkpoint is on the filter bed at approximately mid-course.
 */
const GEODE_FILTER_BANK = 700
const GEODE_FILTER_ROOM = 70
const GEODE_FILTER_PRE_SPLICE = 286
const GEODE_FILTER_PRISM_WIDTH = 192

export const GEODE_FILTER = {
  insert: 420 + GEODE_FILTER_BANK,
  width: GEODE_FILTER_PRISM_WIDTH + GEODE_FILTER_BANK,
  checkpoint: 330 + GEODE_FILTER_BANK,
  banks: [
    { from: GEODE_FILTER_PRE_SPLICE, width: GEODE_FILTER_BANK },
    {
      from: 420 + GEODE_FILTER_BANK + GEODE_FILTER_PRISM_WIDTH,
      width: GEODE_FILTER_BANK,
    },
  ],
  prism: {
    tap: { col: 508 + GEODE_FILTER_BANK, row: 21 },
    pearl: { col: 541 + GEODE_FILTER_BANK, row: 12 },
    bridges: [
      {
        offset: -3,
        color: '#ff879d',
        plate: { col: 505 + GEODE_FILTER_BANK, row: 21 },
        row: 18,
        from: 511 + GEODE_FILTER_BANK,
        to: 523 + GEODE_FILTER_BANK,
      },
      {
        offset: 0,
        color: '#7af0bc',
        plate: { col: 519 + GEODE_FILTER_BANK, row: 18 },
        row: 15,
        from: 521 + GEODE_FILTER_BANK,
        to: 533 + GEODE_FILTER_BANK,
      },
      {
        offset: 3,
        color: '#89baff',
        plate: { col: 535 + GEODE_FILTER_BANK, row: 15 },
        row: 12,
        from: 531 + GEODE_FILTER_BANK,
        to: 543 + GEODE_FILTER_BANK,
      },
    ],
  },
  alcove: {
    left: 474 + GEODE_FILTER_BANK,
    right: 496 + GEODE_FILTER_BANK,
    top: 2,
    floor: 10,
    door: 470 + GEODE_FILTER_BANK,
    exit: 477 + GEODE_FILTER_BANK,
    gear: 492 + GEODE_FILTER_BANK,
  },
}
// The paired filtration galleries use four alternating obstacle arrangements.
// Each has a low inspection rib, an elevated stepping route and a second
// crossing at a different height. Tokens trace optional upper routes;
// solid ground below them keeps failed jumps recoverable.
function geodeGalleryCell(i: number, row: number, late: boolean): string {
  if (row >= 21) return '#'
  const chamber = Math.floor(i / GEODE_FILTER_ROOM)
  const col = i % GEODE_FILTER_ROOM
  const layout = (chamber + (late ? 2 : 0)) % 4
  const ribs = [
    [
      [14, 2],
      [34, 1],
      [54, 2],
    ],
    [
      [12, 1],
      [29, 2],
      [49, 3],
    ],
    [
      [17, 3],
      [39, 1],
      [55, 2],
    ],
    [
      [10, 2],
      [32, 3],
      [53, 1],
    ],
  ][layout]!
  if (
    ribs.some(
      ([at, height]) => col >= at! && col <= at! + 2 && row >= 21 - height!,
    )
  )
    return 'B'
  const shelf = 20 + layout * 3
  if (row === 16 && col >= shelf && col <= shelf + 7) return '='
  if (row === 15 && col >= shelf + 1 && col <= shelf + 6 && col % 2) return 'o'
  if (row === 20 && col === 64 && chamber % 3 === 1) return '+'
  return '.'
}

function geodeFilterRows(spine: string[]): string[] {
  const { alcove } = GEODE_FILTER
  return spine.map((line, row) => {
    const old = Array.from(line.replace('K', '.').replace('*', '.'))
    if (row === 16) old[330] = 'K'
    // The original filter-bed roof already has a continuous row-17 bank.
    const added = Array.from({ length: GEODE_FILTER_PRISM_WIDTH }, (_, i) => {
      const col = GEODE_FILTER.insert + i
      if (
        col >= alcove.left &&
        col <= alcove.right &&
        row >= alcove.top &&
        row <= alcove.floor
      ) {
        if (
          row === alcove.top ||
          row === alcove.floor ||
          col === alcove.left ||
          col === alcove.right
        )
          return 'B'
        if (row === alcove.floor - 1 && col === alcove.gear) return '*'
        if (col === alcove.exit && row >= alcove.floor - 2) return 'E'
        if (
          row === alcove.floor - 2 &&
          col > alcove.left + 5 &&
          col < alcove.right - 4 &&
          col % 3 === 0
        )
          return 'o'
        return '.'
      }
      if (row >= 21) return '#'
      if (col === alcove.door && (row === 19 || row === 20)) return 'D'
      const local = i % 32
      if (row === 18 && local >= 13 && local <= 17) return '='
      if (row === 20 && local >= 19 && local <= 23 && local % 2 === 1)
        return 'o'
      if (row === 20 && local === 26) return '+'
      return '.'
    }).join('')
    const approach = Array.from({ length: GEODE_FILTER_BANK }, (_, i) =>
      geodeGalleryCell(i, row, false),
    ).join('')
    const finale = Array.from({ length: GEODE_FILTER_BANK }, (_, i) =>
      geodeGalleryCell(i, row, true),
    ).join('')
    return (
      old.slice(0, GEODE_FILTER_PRE_SPLICE).join('') +
      approach +
      old.slice(GEODE_FILTER_PRE_SPLICE, 420).join('') +
      added +
      finale +
      old.slice(420).join('')
    )
  })
}

export const WORLD_SIX: StageDef[] = [
  {
    code: '6-1',
    name: 'Silica Steps',
    switchBlocks: [{ chapel: '6-c', row: 16, from: 10, to: 13 }],
    silicaPools: SILICA_POOLS,
    crystalFaces: SILICA_FACES,
    prismLocks: SILICA_LOCKS,
    wildwater: {
      name: 'Through the Pool',
      tap: SILICA_MIRROR.tap,
      pearl: SILICA_MIRROR.pearl,
      steps: [],
      throughPool: {
        from: SILICA_MIRROR.roof.from + 1,
        to: SILICA_MIRROR.roof.to - 1,
        roof: SILICA_MIRROR.roof.row,
      },
    },
    rows: [
      '..................................................................................................................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................g......................................',
      '...........................................................................................................................................................................................................................................................................................................................................................g......................................',
      '...........................................................................................................................................................................................................................................................................................................................................................g......................................',
      '...........................................................................................................................................................................................................................................................................................................................................................g......................................',
      '...........................................................................................................oooo.........................................................*..................................................................................................................................................................................g......................................',
      '..........................................................................................................................................................ooooo.........==.................................................................................................................................................................................g......................................',
      '...........................................................................................................====....................................................===.....................................................................................................................................................................................g......................................',
      '........................................................................................................................................................=========..........................................................................................................................................................................................g......................................',
      '...................................................................................................................................BBBBB....................................................................................oooo...........................................................................................................................g......................................',
      '........................................................BBBBB............................................oooooooooo................BBBBB...................................................................................................................................................................................................................g......................................',
      '......................................oooo..............BBBBB...........................................BBBBBBBBBBBB...............BBBBB...................................................................................######.................oooo.....................................................................................................g......................................',
      '........................................i...............BBBBB........................................==............................BBBBB...................................................................................######..........................................................................................................................g......................................',
      '.....................................######.............BBBBB................................................i.....................BBBBB.................................................................................==######.................====.....................................................................................................g......................................',
      '.....................................######.............BBBBB........................................BBBBBBBBBBBBBBB...............BBBBB...................................................................................######...................................................................................................ooo..............v.....g.......####...........................',
      '..................ooo.............############..........BBBBB....................................===...............................ooooo...................................................................................######.......................................ooooo...............................................................###########################...........................',
      '..................................############..........ooooo.................o..............K..............i..............####################.......s....................+...........................................====######..........................!..................................................ooo...........................###########################...........................',
      '..........................##########################################..........c.......##########################################################################################...........................................######........#######################...............................ooo................................#########################################.......................',
      '.................###################################################..........c.......##########################################################################################.................ooooo.....................######..i.....###############################:::::#######.................ooo..oo..BBB.............#############################################.......................',
      '............####################################################################################################################################################################.............................###########################################################.....#######...........BBB............................#############################################.......................',
      '..@.........#######################################################################################################################################################################..i.......................###########################################################.....###############.........BBB..BB.......#######....#################################################..............G....',
      '#################################################################################################################################################################################################:::::##################################################################.....###############.......................###############################################################################',
      '#################################################################################################################################################################################################.....##################################################################.....###############.......................###############################################################################',
      '#################################################################################################################################################################################################.....##################################################################.....###############.......................###############################################################################',
    ].map(silicaRow),
  },
  {
    code: '6-2',
    name: 'Glowpipe Caverns',
    secretExit: { ...GLOW_SPUR.valve },
    lanternValve: true,
    glowstones: true,
    glowpipes: GLOW_PIPES,
    glowPools: GLOW_POOLS,
    mossSconces: GLOW_LAMP.lamps,
    dark: true,
    switchBlocks: [{ chapel: '6-c', row: 14, from: 87, to: 91 }],
    wildwater: {
      name: 'Blackout Beat',
      tap: GLOW_BEAT.tap,
      pearl: GLOW_BEAT.pearl,
      steps: [],
      blackoutBeat: { from: GLOW_BEAT.from, to: GLOW_BEAT.to },
    },
    rows: [
      '..........................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '............................................g.............................................................................................................................................................................................................g...............................................................................................................................................................................................',
      '............................................g..................oooo.......................................................................................................................................................................................g...............................................................................................................................................................................................',
      '............................................g.............................................................................................................................................................................................................g................................................................................................................................................oooo...........................................',
      '............................................g..................====...............................................oooo....................................................................................................................................g...............................................................................................................................................................................................',
      '............................................g.............................................................................................................................................................................................................g........................................................ooo.............................................................oooo....................====...........................................',
      '............................................g....................................................................######...................................................................................................................*...............g...............................................................................................................................................................................................',
      '............................................g................oooooooooo..........................................######.....................................................................................................ooooo.........==..............g.......................................................=====...........................................................######..................................................................',
      '............................................g...............BBBBBBBBBBBB.......................................==######...........................................................................ooo................................===..................g.......................................................................................................................######.................oooooooooo.......................................',
      '............................................g............==......................................................######..........................oooo.....................................................................=========.......................g..................................ooo...............ooooooooooo......................................................==######................BBBBBBBBBBBB......................................',
      '.....................ooo....................g....................i...............................................######...............................................oooo.......................=====....................................................g.......................................................................................................................######.............==...................................................',
      '............................................g............BBBBBBBBBBBBBBB...............ooooo.................====######...........................i.....................i.................................................................................g................oooo...............................BBBBBBBBBBBBB.......................................................######.....................i............................................',
      '............................................g........===.........................................................######.........................BBBBBB...............######...................ooooooooooo.................................................g.................................#########.....===...........................ooo...ooo..oo...ooo...................====######.............BBBBBBBBBBBBBBB......................................',
      '...................##########.........v.....g...................i................................................######..i...........................................######...............................................................................g................====.............#########...............i...!.........................................................######.........===......................................................',
      '...................####################################################################:::::###################################.......K.................i.........############...............BBBBBBBBBBBBB................................................g.................................##########################################..BBB...BBB..BB...BBB..#######..............######..i.................i..............####...........................',
      '...................####################################################################.....########################################################################################.....===..............................................................g..............................#############################################.......................##################################################################...........................',
      '...............########################################################################.....########################################################################################...............i...!..................................................g.........................!....#############################################.......................##################################################################...........................',
      '...............########################################################################.....#####################################################################################################################.......s...........................v.....g.......####################################################################.......................######################################################################.......................',
      '............###########################################################################.....##########################################################################################################################################################################################################################################.......................######################################################################.......................',
      '............###########################################################################.....##########################################################################################################################################################################################################################################.......................######################################################################.......................',
      '..@.........###########################################################################.....##########################################################################################################################################################################################################################################.......................##########################################################################..............G....',
      '#######################################################################################.....##########################################################################################################################################################################################################################################.......................#############################################################################################',
      '#######################################################################################.....##########################################################################################################################################################################################################################################.......................#############################################################################################',
      '#######################################################################################.....##########################################################################################################################################################################################################################################.......................#############################################################################################',
    ].map(glowRow),
  },
  {
    code: '6-3',
    name: 'Echo Sluice',
    dark: true,
    switchBlocks: [{ chapel: '4-c', row: 21, from: 53, to: 63 }],
    echoGates: ECHO_GATES,
    wildwater: {
      name: 'Sound Made Solid',
      tap: ECHO_BAY.tap,
      pearl: ECHO_BAY.pearl,
      steps: [],
      soundSolid: { ...ECHO_BAY.pit },
    },
    rows: [
      '.......................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '..............................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.........................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '..............................B..................Z...........B........................................................................................................................................................................oooo..................................................................................................................................................................................................................oooo.......................................',
      '..............................B..................Z...........B.........................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '..............................B..................Z...........B........................................................................................................................................................................====..................................................................................................................................................................................................................====.......................................',
      '..............................B..................Z...........B.................................................................................................................................................................................................................*................................................................................................................................................oooo...................................................................',
      '..............................B..................Z...........B...................................................................................................................................................................................................ooooo.........==......................................................................................................................................................................................................................',
      '..............................B.....x._..x._.....Z..ooooooo..B.............................................................................................................................................BBBBB....................oooooooooo............................===..................................................................................................................................................######.....................oooooooooo...................................',
      '..............................B##E###########################B.............................................................................................................................................BBBBB...................BBBBBBBBBBBB................=========........................................................................BBBBB..........................................................................######....................BBBBBBBBBBBB..................................',
      '..............................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB................................oooo.........................................................................................................BBBBB................==..............................................................................................................BBBBB...................................................oooo.................==######.................==...............................................',
      '...........................................................................................................................................................................................................BBBBB........................i.......................................................................................................BBBBB..........................................................................######.........................i........................................',
      '..............................................................................................====...........................ooo...................ooooo......................ooo..ooo.....................BBBBB................BBBBBBBBBBBBBBB..........................................oooo...................................................BBBBB........................ooo...ooo...................i.....................######.................BBBBBBBBBBBBBBB..................................',
      '.........................................................................................................................................................................ooo............oo.................BBBBB............===............................................................................................oo...................BBBBB..............oo...oo.............................BBBBBB..............====######.............===..................................................',
      '............................................................................................................................................K.................................BBB..BBB.....................ooooo.......................i.................................................====....................oo..ooo........oo..............BBBBB........................BBB...BBB.........................................######........................i.........................................',
      '............................................................................................oooooooooo.....................########################:::::#######..........BBB............BB.........###################################################.....................................................................BB...................ooooo..............BB...BB.....................................i...............######..i.....###############################...........................',
      '....................oooo..............................................ooo..................BBBBBBBBBBBB....................########################.....#######....................................###################################################.................................................########..BB..BBB........BB...###########################.........................#######################################################################################.......................',
      '................................................................ooo.....................==............................#############################.....###############.....................##########################################################.......s....................2...............!....########......................###########################.........................#######################################################################################.......................',
      '.....................i......................................oo........BBB.......................i.....................#############################.....###############.....................###################################################################################################################......................###########################.........................#######################################################################################.......................',
      '...................BBBBBB............ooooo..............oo......BBB.....................BBBBBBBBBBBBBBB...........#################################.....###############.....................###################################################################################################################......................###########################.........................###########################################################################################...................',
      '............................................................BB......................===...........................#################################.....###############.....................###################################################################################################################......................###########################.........................###########################################################################################...................',
      '..@........................i............................BB.....................................i..................#################################.....###############.....................###################################################################################################################......................###########################.........................###########################################################################################..............G....',
      '############D########################:::::###########.......................#######################################################################.....###############.....................###################################################################################################################......................###########################.........................##############################################################################################################',
      '#####################################.....###########.......................#######################################################################.....###############.....................###################################################################################################################......................###########################.........................##############################################################################################################',
      '#####################################.....###########.......................#######################################################################.....###############.....................###################################################################################################################......................###########################.........................##############################################################################################################',
    ].map(echoRow),
  },
  {
    code: '6-4',
    name: 'The Geode Filter',
    wildwater: {
      name: 'Prism Split',
      tap: GEODE_FILTER.prism.tap,
      pearl: GEODE_FILTER.prism.pearl,
      steps: [],
      prismSplit: { bridges: GEODE_FILTER.prism.bridges },
    },
    rows: geodeFilterRows([
      '....................................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '....................................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.....................................................................................................................................................oooo...........................................................................................................................................................................................................................................................................................................',
      '....................................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.....................................................................................................................................................====...........................................................................................................................................................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................*.....................................................................................................................oooo...............................................................................................',
      '.............................................................................................................................................................................................................................ooooo.........==.......................................................................................................................................................................................................................',
      '...................................................................................................................................................oooooooooo.........................................................................===........................................................................................................................====.................................................................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      '..................................................................................................................................................BBBBBBBBBBBB.............................................................=========...............................................................................................................................................................................................................................B',
      '...............................................................................................................................................==.................................................................................................................................................................oooo.............................................................................................................................................B',
      '.......................................................................................................................................................i..............................................ooo..............................................................BBBBB...................................................................................oooooooooo..........................................................................................B',
      '....................................oooo.......................................................................................................BBBBBBBBBBBBBBB.........ooo.............ooooo.........................................................oooo..............BBBBB.....................................######.................oooo..................BBBBBBBBBBBB.........................................................................................B',
      '...........................................................................................................................................===.........................................................................................................................BBBBB.....................................######....................................==......................................................................................................B',
      '...................................######...........................................................................ooooo..............K..............i............................................###########.......................................====..............BBBBB...................................==######.................====.......................i...............................................................................................B',
      '...................................######....................ooo................................................................#######################################################:::::##################.........................................................BBBBB.....................................######....................................BBBBBBBBBBBBBBB.........................................................................................B',
      '.................................==######..................................................ooo..................................#######################################################.....##################.........................................................BBBBB.....................................######................................===................................................oooo.....................................................B',
      '...................................######.......................................ooo..ooo........oo..........########:::::##############################################################.....######################.......s....................................!........ooooo.................................====######..........................!................i........................................................................===..............===....B',
      '...................................######.................###########......................BBB..............########.....##############################################################.....##########################################################################################...........................######........#####################################################......................====.....................................................B',
      '...............................====######.................###################...BBB..BBB........BB...###############.....##############################################################.....##########################################################################################...........................######..i.....#####################################################...............................................................................B',
      '...................................######.................###################........................###############.....##############################################################.....##########################################################################################.............#####################################################################################...........................................................................B',
      '..@..........i.....................######..i.........########################........................###############.....##############################################################.....#############################################################################################..i.......#####################################################################################.i.........................!................X...................M..........B',
      '#############################################################################........................###############.....##############################################################.....########################################################################################################################################################################################################################################################################',
      '#############################################################################........................###############.....##############################################################.....########################################################################################################################################################################################################################################################################',
      '#############################################################################........................###############.....##############################################################.....########################################################################################################################################################################################################################################################################',
    ]),
  },
]

/** Neon Tiles: the Gen-1 roof spine leads into a rhythm of glazed rooftops
 * and blinking letter-sign bridges. Use the shared slip and pulse physics:
 * no new collision glyphs, and the Maker retains its existing tile contract.
 */
export const NEON_ROOF_START = 430
export const NEON_ROOF_WIDTH = 40
export const NEON_ROOF_ROW = 21
const NEON_WORDS = ['NIGHT', 'NOODLE', 'TEA', 'MARKET', 'LANTERN', 'MOON']
export const NEON_SIGNS = NEON_WORDS.map((word, i) => {
  const from = NEON_ROOF_START + i * NEON_ROOF_WIDTH + 22
  return { word, from, to: from + word.length - 1 }
})
/** The Test: a blink-timed sign run at full speed. Past the MOON roof one
 * long sign spans the last gap before the goal. It blinks on the shared
 * crystal-bridge clock, but it is longer than a walk covers in one lit
 * phase: only a full sprint that sets out on the blink crosses it. */
const NEON_TEST_BASE = NEON_ROOF_START + NEON_WORDS.length * NEON_ROOF_WIDTH
const NEON_TEST_WORD = 'NIGHT MARKET * OPEN TILL THE LANTERNS FADE'
export const NEON_TEST = {
  base: NEON_TEST_BASE,
  width: 70,
  word: NEON_TEST_WORD,
  from: NEON_TEST_BASE + 18,
  to: NEON_TEST_BASE + 18 + NEON_TEST_WORD.length - 1,
}
export const NEON_ROOF_END = NEON_TEST.base + NEON_TEST.width
export function neonSignLetter(col: number, row: number): string | undefined {
  if (row !== NEON_ROOF_ROW) return undefined
  const sign = [...NEON_SIGNS, NEON_TEST].find(
    (s) => col >= s.from && col <= s.to,
  )
  return sign?.word[col - sign.from]
}

/** Mid: the noodle-stand roof. A one-way awning over the NOODLE module's
 * glazed tiles, with the midpoint lantern on the roof just past it. */
export const NEON_NOODLE_MODULE = 1
export const NEON_NOODLE_AWNING = {
  row: NEON_ROOF_ROW - 4,
  from: NEON_ROOF_START + NEON_NOODLE_MODULE * NEON_ROOF_WIDTH + 2,
  to: NEON_ROOF_START + NEON_NOODLE_MODULE * NEON_ROOF_WIDTH + 12,
}
export const NEON_MIDPOINT_COL =
  NEON_ROOF_START + NEON_NOODLE_MODULE * NEON_ROOF_WIDTH + 18

/** Sub: the attic laundries. A pipe on a one-way water-tank ledge over the
 * MARKET module's glazed tiles leads into a sealed brass attic high above
 * the signs, hung with laundry-line ledges. The ledge sits above head height
 * so the walking roof route stays clear. The pair sorts after the Gen-1
 * pipe, so the spine chamber stays door 0. */
export const NEON_ATTIC_MODULE = 3
const NEON_ATTIC_BASE = NEON_ROOF_START + NEON_ATTIC_MODULE * NEON_ROOF_WIDTH
export const NEON_ATTIC = {
  left: NEON_ATTIC_BASE,
  right: NEON_ATTIC_BASE + 20,
  top: 2,
  bottom: 10,
  pipeCol: NEON_ATTIC_BASE + 9,
  exitCol: NEON_ATTIC_BASE + 3,
  /** The one-way water-tank ledge the entry pipe stands on. */
  tank: {
    row: NEON_ROOF_ROW - 3,
    from: NEON_ATTIC_BASE + 6,
    to: NEON_ATTIC_BASE + 12,
  },
}
const NEON_ATTIC_LINES = [
  { row: 7, from: 7, to: 10 },
  { row: 5, from: 13, to: 16 },
]

function neonAtticCell(local: number, row: number): string | undefined {
  const a = NEON_ATTIC
  const left = a.left - NEON_ATTIC_BASE
  const right = a.right - NEON_ATTIC_BASE
  if (local < left || local > right || row < a.top || row > a.bottom)
    return undefined
  if (row === a.top || row === a.bottom || local === left || local === right)
    return 'B'
  const exit = a.exitCol - NEON_ATTIC_BASE
  if (local === exit && row >= a.bottom - 2) return 'E'
  for (const line of NEON_ATTIC_LINES) {
    if (row === line.row && local >= line.from && local <= line.to) return '='
    if (row === line.row - 1 && local >= line.from && local <= line.to)
      return 'o'
  }
  if (row === a.bottom - 1 && local >= 7 && local <= 17 && local % 2 === 1)
    return 'o'
  return '.'
}

/** Secret: the Gear is up a brass-block high road over the LANTERN module.
 * Three brass steps climb from the glazed roof to the road, and the Gear's
 * brass perch sits across a gap over the LANTERN sign that only a
 * full-speed long jump clears. A walking jump falls short to the roof. */
export const NEON_GEAR_MODULE = 4
const NEON_GEAR_BASE = NEON_ROOF_START + NEON_GEAR_MODULE * NEON_ROOF_WIDTH
export const NEON_HIGH_ROAD = {
  steps: [
    {
      row: NEON_ROOF_ROW - 3,
      from: NEON_GEAR_BASE + 3,
      to: NEON_GEAR_BASE + 5,
    },
    {
      row: NEON_ROOF_ROW - 6,
      from: NEON_GEAR_BASE + 7,
      to: NEON_GEAR_BASE + 9,
    },
    {
      row: NEON_ROOF_ROW - 9,
      from: NEON_GEAR_BASE + 11,
      to: NEON_GEAR_BASE + 13,
    },
  ],
  road: {
    row: NEON_ROOF_ROW - 12,
    from: NEON_GEAR_BASE + 15,
    to: NEON_GEAR_BASE + 21,
  },
  perch: {
    row: NEON_ROOF_ROW - 12,
    from: NEON_GEAR_BASE + 31,
    to: NEON_GEAR_BASE + 33,
  },
  gear: { col: NEON_GEAR_BASE + 32, row: NEON_ROOF_ROW - 13 },
}

/** Wildwater, "Neon Rush": the tap stands on the NIGHT roof before the
 * first sign, and the Pearl on the MOON roof past the last one, so the rush
 * crosses all six sliding signs. */
export const NEON_RUSH = {
  tap: { col: NEON_ROOF_START + 18, row: NEON_ROOF_ROW },
  pearl: {
    col: NEON_SIGNS.at(-1)!.to + 4,
    row: NEON_ROOF_ROW,
  },
  from: NEON_SIGNS[0]!.from,
  to: NEON_SIGNS.at(-1)!.to,
}

function neonHighRoadCell(col: number, row: number): string | undefined {
  const h = NEON_HIGH_ROAD
  if (col === h.gear.col && row === h.gear.row) return '*'
  for (const run of [...h.steps, h.road, h.perch])
    if (row === run.row && col >= run.from && col <= run.to) return 'B'
  if (row === h.road.row - 1 && col > h.road.from && col < h.road.to) return 'o'
  return undefined
}

function neonTilesRows(spine: string[]): string[] {
  return spine.map((line, row) => {
    const roof = Array.from(
      { length: NEON_ROOF_END - NEON_ROOF_START },
      (_, i) => {
        const col = NEON_ROOF_START + i
        const test = col >= NEON_TEST.base
        const local = test ? col - NEON_TEST.base : i % NEON_ROOF_WIDTH
        const module = test ? -1 : Math.floor(i / NEON_ROOF_WIDTH)
        const gap = [...NEON_SIGNS, NEON_TEST].some(
          (s) => col >= s.from && col <= s.to,
        )
        if (row >= NEON_ROOF_ROW) {
          if (gap) return row === NEON_ROOF_ROW ? ':' : '.'
          return row === NEON_ROOF_ROW && local < 16 ? 'f' : '#'
        }
        if (module === NEON_GEAR_MODULE) {
          const road = neonHighRoadCell(col, row)
          if (road) return road
        }
        if (module === NEON_ATTIC_MODULE) {
          const attic = neonAtticCell(local, row)
          if (attic) return attic
          const tank = NEON_ATTIC.tank
          if (row === tank.row && col >= tank.from && col <= tank.to) return '='
          if (
            col === NEON_ATTIC.pipeCol &&
            row >= tank.row - 2 &&
            row < tank.row
          )
            return 'D'
        }
        if (
          row === NEON_NOODLE_AWNING.row &&
          col >= NEON_NOODLE_AWNING.from &&
          col <= NEON_NOODLE_AWNING.to
        )
          return '='
        if (
          row === NEON_NOODLE_AWNING.row - 1 &&
          col >= NEON_NOODLE_AWNING.from + 2 &&
          col <= NEON_NOODLE_AWNING.to - 2 &&
          (col - NEON_NOODLE_AWNING.from) % 2 === 0
        )
          return 'o'
        if (row !== NEON_ROOF_ROW - 1) return '.'
        if (col === NEON_ROOF_END - 5) return 'G'
        if (col === NEON_MIDPOINT_COL) return 'K'
        return local >= 4 && local <= 16 && local % 3 === 1 ? 'o' : '.'
      },
    ).join('')
    return line.replace('G', '.').replace('*', '.') + roof
  })
}

/** A climb through the chimney district before the rising soot tide.
 * Preserve the inherited spine and Rose rail coordinates. Roof profiles
 * vary, with mandatory jumps between elevations and optional token ledges. */
export const CHIMNEY_DISTRICT_START = 444
export const CHIMNEY_DISTRICT_WIDTH = 96
export const CHIMNEY_DISTRICT_ROOFS = [
  [21, 19, 17, 19, 21],
  [21, 18, 20, 17, 21],
  [21, 20, 18, 16, 21],
  [21, 19, 16, 18, 21],
  [21, 18, 18, 16, 21],
  [21, 19, 21, 18, 21],
  [21, 18, 16, 19, 21],
  [21, 20, 17, 19, 21],
  [21, 19, 17, 15, 21],
  [21, 18, 20, 17, 21],
  [21, 20, 18, 16, 21],
  [21, 19, 16, 18, 21],
] as const
const CHIMNEY_DISTRICT_LENGTH =
  CHIMNEY_DISTRICT_ROOFS.length * CHIMNEY_DISTRICT_WIDTH
const CHIMNEY_CHASE_START = CHIMNEY_DISTRICT_START + CHIMNEY_DISTRICT_LENGTH

export function chimneyDistrictFloor(col: number): number {
  const local = col - CHIMNEY_DISTRICT_START
  const bay = Math.floor(local / CHIMNEY_DISTRICT_WIDTH)
  const step = Math.min(4, Math.floor((local % CHIMNEY_DISTRICT_WIDTH) / 20))
  return CHIMNEY_DISTRICT_ROOFS[bay]?.[step] ?? 21
}

function chimneyDistrictRow(row: number): string {
  return Array.from({ length: CHIMNEY_DISTRICT_LENGTH }, (_, index) => {
    const col = CHIMNEY_DISTRICT_START + index
    const bay = Math.floor(index / CHIMNEY_DISTRICT_WIDTH)
    const local = index % CHIMNEY_DISTRICT_WIDTH
    const floor = chimneyDistrictFloor(col)
    if (row >= floor) return '#'
    if (row === floor - 1) {
      if ((bay === 3 || bay === 7) && local === 88) return 'K'
      if (local % 20 === 6 || local % 20 === 9) return 'o'
    }
    // Overhead chimney balconies leave the main route unobstructed.
    if (local >= 25 && local <= 34) {
      if (row === floor - 4) return '='
      if (row === floor - 5 && local % 2 === 0) return 'o'
    }
    if (bay % 3 === 1 && local >= 65 && local <= 72) {
      if (row === floor - 4) return 'B'
      if (row === floor - 5 && local === 69) return 't'
    }
    return '.'
  }).join('')
}

/** Chimney Lantern Chase: the old spine and optional Rose shortcut lead
 * through the district into an ascending roof run pursued by a rising soot tide. */
export const CHIMNEY_CHASE = {
  from: CHIMNEY_CHASE_START,
  to: CHIMNEY_CHASE_START + 6 * 24 - 1,
  bell: CHIMNEY_CHASE_START + 3 * 24 + 9,
  rise: 0.24,
  finalRise: 0.34,
}
export function chimneyRoofRow(col: number): number {
  return (
    21 -
    2 * Math.max(0, Math.min(5, Math.floor((col - CHIMNEY_CHASE.from) / 24)))
  )
}
/** Sub and secret: a brick flue stands on the second roof, open at the
 * hearth so the ordinary run passes beneath it. Four zigzag soot ledges
 * climb inside to the Gear under the capped crown. The climb and the drop
 * back cost about the slack the rising tide leaves before the bell. */
const FLUE_LEFT = CHIMNEY_CHASE.from + 24 + 14
export const CHIMNEY_FLUE = {
  left: FLUE_LEFT,
  right: FLUE_LEFT + 5,
  cap: 3,
  wallBottom: 14,
  ledges: [
    { row: 16, from: FLUE_LEFT + 1, to: FLUE_LEFT + 2 },
    { row: 13, from: FLUE_LEFT + 3, to: FLUE_LEFT + 4 },
    { row: 10, from: FLUE_LEFT + 1, to: FLUE_LEFT + 2 },
    { row: 7, from: FLUE_LEFT + 3, to: FLUE_LEFT + 4 },
  ],
  gear: { col: FLUE_LEFT + 4, row: 6 },
}
/** Wildwater, "Lanterns Fly": the Wild Tap stands on the first chase roof.
 * Turned, the roof lanterns lift off in two swarms. The first carries her
 * to a lantern-lit perch high over the first roof, the second to a perch
 * level with the flue's capped crown, where the Pearl waits. The perches
 * and swarms are Wildwater-only, so the ordinary climb is unchanged. */
const LANTERN_LEFT = CHIMNEY_CHASE.from
export const LANTERNS_FLY = {
  tap: { col: LANTERN_LEFT + 2, row: chimneyRoofRow(LANTERN_LEFT) },
  pearl: { col: CHIMNEY_FLUE.left + 3, row: CHIMNEY_FLUE.cap },
  swarms: [
    { col: LANTERN_LEFT + 5, width: 2, top: 8, bottom: 20 },
    { col: LANTERN_LEFT + 18, width: 2, top: CHIMNEY_FLUE.cap, bottom: 7 },
  ],
  steps: [
    { row: 8, from: LANTERN_LEFT + 5, to: LANTERN_LEFT + 19 },
    {
      row: CHIMNEY_FLUE.cap,
      from: LANTERN_LEFT + 18,
      to: CHIMNEY_FLUE.left - 1,
    },
  ],
}
function chimneyFlueCell(col: number, row: number): string | undefined {
  const f = CHIMNEY_FLUE
  if (col < f.left || col > f.right) return undefined
  if (col === f.gear.col && row === f.gear.row) return '*'
  if (row === f.cap) return '#'
  if ((col === f.left || col === f.right) && row > f.cap && row <= f.wallBottom)
    return '#'
  for (const ledge of f.ledges)
    if (row === ledge.row && col >= ledge.from && col <= ledge.to) return '='
  return undefined
}
function chimneyChaseRows(spine: string[]): string[] {
  const chase = CHIMNEY_CHASE
  return spine.map((line, row) => {
    const roofs = Array.from({ length: chase.to - chase.from + 1 }, (_, i) => {
      const col = chase.from + i
      const floor = chimneyRoofRow(col)
      if (row >= floor) return '#'
      const flue = chimneyFlueCell(col, row)
      if (flue) return flue
      if (row !== floor - 1) return '.'
      if (col === chase.bell) return 'K'
      if (col === chase.to - 4) return 'G'
      if (i % 24 === 7 || i % 24 === 10 || i % 24 === 13) return 'o'
      return '.'
    }).join('')
    return (
      line.replace('G', '.').replace('*', '.') + chimneyDistrictRow(row) + roofs
    )
  })
}

/** Lantern Row: the night-market approach she walks before the pennant.
 * Fourteen 96-column bays of stall roofs at varied heights, each step a
 * mandatory jump, with awning token ledges, kettle-knight stall guards and
 * two recovery flags. It is prepended to the inherited 452-column bazaar
 * spine, so every later 7-3 coordinate is offset by BAZAAR_SPINE. */
export const BAZAAR_LANE_WIDTH = 96
export const BAZAAR_LANE_STALLS = [
  [21, 19, 17, 19, 21],
  [21, 18, 20, 18, 21],
  [21, 20, 17, 19, 21],
  [21, 18, 16, 18, 21],
  [21, 19, 20, 17, 21],
  [21, 20, 18, 20, 21],
  [21, 18, 17, 19, 21],
  [21, 19, 16, 18, 21],
  [21, 20, 18, 16, 21],
  [21, 18, 20, 17, 21],
  [21, 19, 17, 18, 21],
  [21, 20, 17, 19, 21],
  [21, 18, 16, 19, 21],
  [21, 19, 18, 20, 21],
] as const
export const BAZAAR_LANE_FLAGS = [4, 9] as const
export const BAZAAR_SPINE = BAZAAR_LANE_STALLS.length * BAZAAR_LANE_WIDTH

export function bazaarLaneFloor(col: number): number {
  if (col < 0 || col >= BAZAAR_SPINE) return 21
  const bay = Math.floor(col / BAZAAR_LANE_WIDTH)
  const step = Math.min(4, Math.floor((col % BAZAAR_LANE_WIDTH) / 20))
  return BAZAAR_LANE_STALLS[bay]?.[step] ?? 21
}

function bazaarLaneRow(row: number): string {
  return Array.from({ length: BAZAAR_SPINE }, (_, col) => {
    const bay = Math.floor(col / BAZAAR_LANE_WIDTH)
    const local = col % BAZAAR_LANE_WIDTH
    const floor = bazaarLaneFloor(col)
    if (row >= floor) return '#'
    if (row === floor - 1) {
      if (bay === 0 && local === 2) return '@'
      if (BAZAAR_LANE_FLAGS.includes(bay as 4 | 9) && local === 88) return 'K'
      if (local % 20 === 6 || local % 20 === 10) return 'o'
    }
    // Striped stall awnings overhead leave the street itself clear.
    if (local >= 25 && local <= 33) {
      if (row === floor - 4) return '='
      if (row === floor - 5 && local % 2 === 1) return 'o'
    }
    // Lantern-hung shop signs carry a tea-kettle knight above the street.
    if (bay % 3 === 2 && local >= 66 && local <= 73) {
      if (row === floor - 4) return 'B'
      if (row === floor - 5 && local === 70) return 'T'
    }
    return '.'
  }).join('')
}

const BZ = BAZAAR_SPINE
export const BAZAAR_DRAIN = {
  grate: { col: BZ + 278, row: 16 },
  // The tower is appended directly after the 452-column bazaar spine.
  tower: { left: BZ + 452, right: BZ + 491, floor: 21 },
  outlet: { col: BZ + 458, row: 20 },
  decks: [
    { from: BZ + 460, to: BZ + 468, row: 18 },
    { from: BZ + 467, to: BZ + 475, row: 15 },
    { from: BZ + 474, to: BZ + 482, row: 12 },
    { from: BZ + 480, to: BZ + 488, row: 9 },
  ],
  valve: { col: BZ + 485, row: 8 },
}

// Vendor portals are explicit coordinates, independent of the old pipe pairing.
export const BAZAAR_ROADS = [
  {
    id: 'high',
    vendor: BZ + 159,
    left: BZ + 492,
    right: BZ + 519,
    label: 'HIGH · POWER',
  },
  {
    id: 'middle',
    vendor: BZ + 165,
    left: BZ + 520,
    right: BZ + 547,
    label: 'MID · GURGLE',
  },
  {
    id: 'low',
    vendor: BZ + 170,
    left: BZ + 548,
    right: BZ + 575,
    label: 'LOW · HEART',
  },
] as const
export type BazaarRoad = (typeof BAZAAR_ROADS)[number]['id']
export const BAZAAR_VENDOR_ROW = 14
export const BAZAAR_ROAD_FLOOR = 21
export const BAZAAR_ROAD_RETURN = { col: BZ + 440, row: 21 }

// Each paid road leads to a second, sealed chamber with its own finale.
export const BAZAAR_FINALES = BAZAAR_ROADS.map((road, index) => ({
  id: road.id,
  left: BZ + 576 + index * 32,
  right: BZ + 607 + index * 32,
  exitRow: road.id === 'high' ? 12 : road.id === 'middle' ? 15 : 21,
  label:
    road.id === 'high'
      ? 'ROOF CLIMB'
      : road.id === 'middle'
        ? 'STAIR HOPS'
        : 'STALL HURDLES',
}))

function bazaarFinaleRows(row: number): string {
  return BAZAAR_FINALES.map((room) =>
    Array.from({ length: 32 }, (_, col) => {
      if (col === 0 || col === 31 || row === 0 || row >= BAZAAR_ROAD_FLOOR)
        return 'B'
      if (room.id === 'low') {
        if ((col === 10 || col === 11 || col === 20 || col === 21) && row >= 19)
          return 'B'
        if (row === 18 && (col === 10 || col === 20)) return 'o'
      } else {
        if (row === 18 && col >= 7 && col <= 13) return '='
        if (row === 15 && col >= 13 && col <= (room.id === 'middle' ? 29 : 19))
          return '='
        if (room.id === 'high' && row === 12 && col >= 19 && col <= 29)
          return '='
      }
      return '.'
    }).join(''),
  ).join('')
}

function bazaarRoadRows(row: number): string {
  return BAZAAR_ROADS.map((road) =>
    Array.from({ length: road.right - road.left + 1 }, (_, offset) => {
      if (
        offset === 0 ||
        offset === road.right - road.left ||
        row === 0 ||
        row >= BAZAAR_ROAD_FLOOR
      )
        return 'B'
      // The middle Gear sits two ledge hops up, keeping World 7's height curve.
      if (road.id === 'middle' && row === 11 && offset === 12) return '*'
      if (row === 15 && offset >= 16 && offset <= 19 && road.id === 'middle')
        return '='
      if (row === 12 && offset >= 10 && offset <= 14 && road.id === 'middle')
        return '='
      if (row === 18 && offset >= 8 && offset <= 13 && road.id === 'high')
        return '='
      if (row === 17 && offset >= 15 && offset <= 21 && road.id === 'high')
        return '='
      if (row === 18 && offset >= 8 && offset <= 15 && road.id === 'middle')
        return '='
      if (row === 19 && offset >= 7 && offset <= 20 && road.id === 'low')
        return 'o'
      return '.'
    }).join(''),
  ).join('')
}

function bazaarDrainRows(spine: string[]): string[] {
  const { grate, tower, outlet, decks } = BAZAAR_DRAIN
  return spine.map((line, row) => {
    const main = [...line.replace('@', '.')]
    if (row === grate.row) main[grate.col - BAZAAR_SPINE] = 'D'
    // The sole Gear is now sold access via the middle road, not the old attic.
    if (row === 5) main[265] = '.'
    const chamber = Array.from(
      { length: tower.right - tower.left + 1 },
      (_, index) => {
        const col = tower.left + index
        if (
          col === tower.left ||
          col === tower.right ||
          row === 0 ||
          row >= tower.floor
        )
          return 'B'
        if (col === outlet.col && row === outlet.row) return 'E'
        if (
          decks.some(
            (deck) => row === deck.row && col >= deck.from && col <= deck.to,
          )
        )
          return '='
        return '.'
      },
    ).join('')
    return (
      bazaarLaneRow(row) +
      main.join('') +
      chamber +
      bazaarRoadRows(row) +
      bazaarFinaleRows(row)
    )
  })
}

/** Wildwater, "Market Folds Up": the Wild Tap stands on the bazaar street
 * past the pennant. Turned, the stalls fold into one tall tower whose awnings
 * zigzag up from the street to a crown where the Pearl waits. The awnings are
 * Wildwater-only, so the ordinary street and the three paid roads are
 * unchanged. */
export const MARKET_FOLDS = {
  tap: { col: BZ + 205, row: 16 },
  pearl: { col: BZ + 214, row: 4 },
  tower: { from: BZ + 207, to: BZ + 218, top: 4, bottom: 15 },
  steps: [
    { row: 13, from: BZ + 207, to: BZ + 212 },
    { row: 10, from: BZ + 213, to: BZ + 218 },
    { row: 7, from: BZ + 207, to: BZ + 212 },
    { row: 4, from: BZ + 211, to: BZ + 218 },
  ],
}

/** Six final cabinet bays (the course's Test); the last Bellows dispenser is
 * out of service, so the Bellows for the final gap comes from bay 4. */
export const PUMP_FINAL_BOOTHS = [
  { col: 447, stock: '1' },
  { col: 449, stock: '2' },
  { col: 451, stock: '3' },
  { col: 453, stock: '7' },
  { col: 455, stock: '6' },
  { col: 457, stock: null },
] as const
export const PUMP_FINAL_BOOTH_ROW = 20

/** Pump Archives mid-course reading alcove, before the exhibit entrance. */
export const PUMP_READING_ROOM = {
  from: 247,
  to: 254,
  floor: 17,
  checkpoint: 250,
} as const

/**
 * Every power (GEN2-WORLDS.md 8-2): each section past a booth needs that
 * booth's power. Springstep tops the six-tile stacks; a Bottled Storm gust
 * clears the sealed filing panel; Pocket Lift throws a crate as a step to the
 * six-tile shelf; Sailwing glides the sixteen-tile stacks gap; Ballast Boots
 * break the crystal floor down into the vault tunnel; Tidecoat swims under
 * the reading-pool curtain; Bellows pumps across the twenty-four-tile
 * lightwell.
 */
export const PUMP_SPRING_STACK = { from: 76, to: 81, top: 11 } as const
export const PUMP_STORM_PANEL = { col: 114, top: 4, bottom: 14 } as const
export const PUMP_LIFT_SHELF = {
  crates: [163, 164, 165],
  from: 176,
  to: 180,
  top: 8,
} as const
export const PUMP_SAILWING_GAP = { from: 214, to: 229 } as const
export const PUMP_CRYSTAL_FLOOR = { row: 17, from: 290, to: 297 } as const
export const PUMP_TIDE_POOL = {
  from: 322,
  to: 343,
  curtain: { from: 330, to: 333, bottom: 19 },
} as const
export const PUMP_BELLOWS_WELL = { from: 385, to: 408 } as const
/** The Test's last gap past the broken booth: only Bellows pumps across. */
export const PUMP_FINAL_GAP = { from: 463, to: 481 } as const
/**
 * Secret: the Golden Gear's perch is out of reach of Springstep alone and of
 * Sailwing alone. A Springstep leap off the stacks catches the Sailwing hung
 * in the air (banking Springstep in the Thermos) and glides on to the perch.
 */
export const PUMP_THERMOS_GEAR = {
  takeoff: 81,
  sailwing: { col: 87, row: 3 },
  perch: { from: 99, to: 102, row: 9 },
  gear: { col: 101, row: 8 },
} as const
/**
 * Sub: three framed exhibits she steps into from the gallery floor past the
 * reading room, each a pipe room remixing an earlier course.
 */
export const PUMP_EXHIBITS = [
  { door: 255, room: 232, title: 'RAINY COURTYARD', course: '1-1' },
  { door: 259, room: 258, title: 'ROOTCELLAR', course: '3-2' },
  { door: 263, room: 284, title: 'WINDMILL PLATFORM', course: '5-2' },
] as const
export const PUMP_EXHIBIT_WIDTH = 24
export const PUMP_EXHIBIT_ROWS = { top: 0, bottom: 10 } as const
export const PUMP_CELLAR_DARK = { from: 258, to: 281, top: 0, bottom: 10 }
export const PUMP_WINDMILL_UPDRAFT = { from: 295, to: 297, top: 1, bottom: 8 }

export const CLOCK_SPIRE_GALLERY_START = 468
export const CLOCK_SPIRE_GALLERY_WIDTH = 112
export const CLOCK_SPIRE_GALLERY_FLOORS = [
  [21, 19, 17, 19, 21],
  [21, 18, 20, 18, 21],
  [21, 20, 17, 19, 21],
  [21, 18, 16, 18, 21],
  [21, 19, 20, 17, 21],
  [21, 20, 18, 20, 21],
  [21, 18, 17, 19, 21],
  [21, 19, 16, 18, 21],
  [21, 20, 18, 16, 21],
  [21, 18, 20, 17, 21],
  [21, 19, 17, 18, 21],
  [21, 20, 17, 19, 21],
  [21, 18, 16, 19, 21],
  [21, 19, 18, 20, 21],
] as const
export const CLOCK_SPIRE_GALLERY_LENGTH =
  CLOCK_SPIRE_GALLERY_FLOORS.length * CLOCK_SPIRE_GALLERY_WIDTH

function clockSpireGalleryRow(row: number): string {
  return Array.from({ length: CLOCK_SPIRE_GALLERY_LENGTH }, (_, col) => {
    const bay = Math.floor(col / CLOCK_SPIRE_GALLERY_WIDTH)
    const local = col % CLOCK_SPIRE_GALLERY_WIDTH
    const tier = Math.min(4, Math.floor(local / 24))
    const floor = CLOCK_SPIRE_GALLERY_FLOORS[bay]![tier]!
    if (row >= floor) return '#'
    if (row === floor - 1) {
      if ((bay === 4 || bay === 9) && local === 105) return 'K'
      if (local % 24 === 8 || local % 24 === 12) return 'o'
    }
    if (local >= 29 && local <= 37) {
      if (row === floor - 4) return '='
      if (row === floor - 5 && local % 2 === 1) return 'o'
    }
    if (bay % 3 === 2 && local >= 76 && local <= 83) {
      if (row === floor - 4) return 'B'
      if (row === floor - 5 && local === 80) return 'T'
    }
    return '.'
  }).join('')
}

export const CLOCK_SPIRE_HANDS = {
  tap: { col: 174, row: 19 },
  pearl: { col: 174, row: 8 },
  col: 174,
  row: 13,
  hands: [
    { radius: 4.5, period: 360, phase: 0 },
    { radius: 2.5, period: 720, phase: Math.PI },
  ],
}

export const WORLD_SEVEN: StageDef[] = [
  {
    code: '7-1',
    name: 'Neon Tiles',
    wildwater: {
      name: 'Neon Rush',
      tap: NEON_RUSH.tap,
      pearl: NEON_RUSH.pearl,
      steps: [],
      neonRush: { from: NEON_RUSH.from, to: NEON_RUSH.to },
    },
    switchBlocks: [
      { chapel: '3-c', row: 18, from: 5, to: 8 },
      { chapel: '3-c', row: 16, from: 9, to: 12 },
      { chapel: '3-c', row: 14, from: 13, to: 16 },
    ],
    rows: neonTilesRows([
      '..............................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.................................................................................................................................................................................BBBBBBBBBBBBB................................................................................................................................................................................................................................................',
      '.................................................................................................................................................................................B...........B................................................................................................................................................................................................................................................',
      '.................................................................................................................................................................................B...ooooooo.B......................................................................................................................oooo......................................................................................................................',
      '...............................................................................oooo..............................................................................................B.E.........B....................................................................................................................................................................................................oooo........................................',
      '.................................................................................................................................................................................B.E.......*.B.....................................................................................................................######.....................................................................................................................',
      '...............................................................................====......................................................oooo....................................B====.|.====B.....................................................................................................................######........................................................................######.......................................',
      '.................................................................................................................................................................................B.....|.....B...................................................................................................................==######........................................................................######.......................................',
      '........................................................................................................................................######...................................B.....|.....B.....................................................................................................................######......................................................................==######.......................................',
      '.............................................................................oooooooooo.................................................######...................................B====.|.....B.....................................................................................................................######.................ooo....................................................######.......................................',
      '............................................................................BBBBBBBBBBBB..............................................==######...................................B.....|.....B...................................................................................................ooo...........====######........................................................................######.......................................',
      '.........................................................................==.............................................................######...........ooo.....................B.....|.====B.........................oo..............oooo........................................................................######....................................................................====######.......................................',
      '........................................#####..######............................T......................................................######...................................B.....|.....B....................ooo.................................................ooo...oo.....................................######..T.............#########...............................................######.......................................',
      '......................ooo...............#####..######....................BBBBBBBBBBBBBBB............................................====######...................................B.....|.ooo.B.........................BB..............====....................................................##################################....#############...............................................######..T....................................',
      '..............................########..#####..######...########.....===................................................................######........###########................BBBBBBBBBBBBB..............ooo...BBB......................................ooo..ooo...BBB...BB.................###########################################################..........####...........################################...........................',
      '..............................########..#####..######...########................T..........................................K............######..T.....###############........D........................ooo..................................................................................###############################################################..#####...####...########################################...........................',
      '...................###################..#####..######...#######################################.....................#################################################........D..............................BBB.................................!..........BBB..BBB........................###############################################################..#####...####...########################################...........................',
      '...................###################..#####..######...#######################################..............t......###############################################################################...BBB..................##############################.......................#######....###############################################################..#####...####...############################################.......................',
      '...................###################..#####..######...###########################################################################################################################################........................##############################.......................##########################################################################..#####...####...############################################.......................',
      '...............#######################..#####..######...###########################################################################################################################################........................##############################.......................##########################################################################..#####...####...############################################.......................',
      '..@.........##########################..#####..######...###########################################################################################################################################........................##############################.......................##########################################################################..#####...####...################################################..............G....',
      '######################################..#####..######...###########################################################################################################################################........................##############################.......................##########################################################################..#####...####...###################################################################',
      '######################################..#####..######...###########################################################################################################################################........................##############################.......................##########################################################################..#####...####...###################################################################',
      '######################################..#####..######...###########################################################################################################################################........................##############################.......................##########################################################################..#####...####...###################################################################',
    ]),
  },
  {
    code: '7-2',
    name: 'Chimney Lantern Chase',
    sootChase: CHIMNEY_CHASE,
    wildwater: {
      name: 'Lanterns Fly',
      tap: LANTERNS_FLY.tap,
      pearl: LANTERNS_FLY.pearl,
      steps: LANTERNS_FLY.steps,
      lanternsFly: LANTERNS_FLY.swarms,
    },
    switchBlocks: roseRails(14, [
      [356, 358],
      [362, 363],
      [367, 378],
    ]),
    rows: chimneyChaseRows([
      '............................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................................BBBBBBBBBBBBB......................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................oooo............................B...........B......................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................................B...ooooooo.B......................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................====............................B.E.........B......................................................................................................................................................................................................................',
      '.........................................................................................................................................................................................................................B.E.......*.B......................................................................................................................................................................................................................',
      '...........................................................................................................................................................ooo...........................................................BBBBBBBBBBBBB......................................................................oooo............................................................................................................................................',
      '.......................................................................................................................................................................................oooooooooo.................................................oooo...........................................................................BBBBB......................................................................................................................',
      '..........................................................................................................................................................=====.......................BBBBBBBBBBBB.........................................................................................................######................BBBBB............oooo......................................................................................................',
      '.......................................oooo........................................................................................................................................==............................................................######....................................................######................BBBBB......................................................................................................................',
      '.......................................................................................................................................................ooooooooooo.........................T.....................................................######..................................................==######................BBBBB............====......................................................................................................',
      '.......................................====.....................oooooo.............................................................................................................BBBBBBBBBBBBBBB.............................................==######....................................................######................BBBBB...........................................oo..ooo.............................ooo....................................',
      '......................................................................................................................................................BBBBBBBBBBBBB............===...............................................................######....................................................######................BBBBB.................................ooo..ooo.............................................................................',
      '...............................................................########...........................................................................===.....................................T......................................................######................................................====######................ooooo.....................!.....................BB..BBB....................t...............................................',
      '................BBBBB................oooooooooo................########....................oooo...............................................K.............T...!.........###################################................................====######....................................................######........###########################################...BBB..BBB............######################################...........................',
      '................BBBBB...............BBBBBBBBBBBB...............########......................T....................................###########################################################################........D...........................######....................................................######..T.....###########################################.......................######################################...........................',
      '................BBBBB............==............................########...................######............................####..###########################################################################........D..........1................######..T.....########......................#######################################################################.......................######################################...........................',
      '................BBBBB....................T.....................########...................######...................######...####..#####################################################################################################################################......................#######################################################################.......................##########################################.......................',
      '................BBBBB............BBBBBBBBBBBBBBB...............########................############................######...####..#####################################################################################################################################..####.........##############################################################################.......................##########################################.......................',
      '................BBBBB........===...............................########................############......########..######...####..#####################################################################################################################################..####...####..##############################################################################.......................##########################################.......................',
      '..@.............ooooo...................T...................s..########........##################################..######...####..#####################################################################################################################################..####...####..##############################################################################.......................##############################################..............G....',
      '#################################################################################################################..######...####..#####################################################################################################################################..####...####..##############################################################################.......................#################################################################',
      '#################################################################################################################..######...####..#####################################################################################################################################..####...####..##############################################################################.......................#################################################################',
      '#################################################################################################################..######...####..#####################################################################################################################################..####...####..##############################################################################.......................#################################################################',
    ]),
  },
  {
    code: '7-3',
    name: 'Midnight Plumbing Bazaar',
    secretExit: BAZAAR_DRAIN.valve,
    wildwater: {
      name: 'Market Folds Up',
      tap: MARKET_FOLDS.tap,
      pearl: MARKET_FOLDS.pearl,
      steps: MARKET_FOLDS.steps,
      marketFolds: MARKET_FOLDS.tower,
    },
    rows: bazaarDrainRows([
      '....................................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................BBBBBBBBBBBBB........................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................B...........B........................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................B...ooooooo.B........................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................B.E.........B.....................................................................................................................oooo...............................................................',
      '...............................................................................................................................................................................................................................................................B.E.......*.B........................................................................................................................................................................................',
      '...............................................................................................................................................................................................................................................................BBBBBBBBBBBBB....................................................................................................................######..............................................................',
      '............................................................................................................................................................................BBBBB...............................................................................................................................................................................................................######..............................................................',
      '............................................................................................................................................................................BBBBB.............................................................................................................................................................................................................==######..............................................................',
      '............................................................................................................................................................................BBBBB......................................................BBBBB..............................................................................................................................ooo...................######..............................................................',
      '..........................................................................................ooo...............................................................................BBBBB...................oooo...............................BBBBB..............................................................ooo..........................................oooo.....................................######..............................................................',
      '.......................oooo..................................................................................................................oo...oo........................BBBBB.....................T................................BBBBB......................................oooo...................................................................T..................................====######..............................................................',
      '........................................................................................................................................ooo.................................BBBBB..................######..............................BBBBB............................................................................####..######..................######.............#########..............######..............####...####..########...........................',
      '......................######............................................................##########..............t.................ooo........BB...BB.................K......ooooo..................######..............................BBBBB......................................====..................##############..####..######...............############..........#########..............######..T...........####...####..########...........................',
      '......................######............................................................###############################.................BBB...................##########################........############...........................BBBBB........................................................##################..####..######..############################################################################..####...####..########...........................',
      '....................==######.........................................................##################################...........BBB.........................##########################........############................t..........ooooo...............D....................................######################..####..######..############################################################################..####...####..############.......................',
      '......................######.........................................................##########################################........................############################################################################################........D..........+....................!....######################..####..######..############################################################################..####...####..############.......................',
      '......................######.............................ooo....................###############################################........................###############################################################################################################################################################..####..######..############################################################################..####...####..############.......................',
      '..................====######...................oo..............ooo..............###############################################........................###############################################################################################################################################################..####..######..############################################################################..####...####..################...................',
      '......................######.......................ooo...BBB................###################################################........................###############################################################################################################################################################..####..######..############################################################################..####...####..################...................',
      '..@...................######..T................BB..............BBB..........###################################################........................###############################################################################################################################################################..####..######..############################################################################..####...####..################..............G....',
      '############################################.......BBB...............##########################################################........................###############################################################################################################################################################..####..######..############################################################################..####...####..###################################',
      '############################################.........................##########################################################........................###############################################################################################################################################################..####..######..############################################################################..####...####..###################################',
      '############################################.........................##########################################################........................###############################################################################################################################################################..####..######..############################################################################..####...####..###################################',
    ]),
  },
  {
    code: '7-4',
    name: 'Market Clock Spire',
    wildwater: {
      name: 'Hands Move',
      tap: CLOCK_SPIRE_HANDS.tap,
      pearl: CLOCK_SPIRE_HANDS.pearl,
      steps: [],
      clockHands: CLOCK_SPIRE_HANDS,
    },
    trapeze: { col: 190, row: 3, radius: 4, period: 240 },
    trapezeGear: true,
    rows: [
      '....................................................................................................................................................................................................................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(0) +
        '............................................',
      '....................................................................................................................................................................................................................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(1) +
        '............................................',
      '...................................................................................................................................oooo.............................................................................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(2) +
        '............................................',
      '.......................................................................................................................................................................................BBBBBBBBBBBBB................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(3) +
        '............................................',
      '...................................................................................................................................====................................................B...........B................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(4) +
        '............................................',
      '.......................................................................................................................................................................................B...ooooooo.B................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(5) +
        '............................................',
      '.........................................................ooo...........................................................................................................................B.E.........B................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(6) +
        '............................................',
      '.................................................................................................................................oooooooooo............................................B.E.......*.B................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(7) +
        '..............BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      '........................................................=====...................................................................BBBBBBBBBBBB...........................................BBBBBBBBBBBBB................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(8) +
        '...........................................B',
      '.............................................................................ooo.............................................==...........................................................................................................................................................................oooo........................................................................................oooooo....................oooo................................................' +
        clockSpireGalleryRow(9) +
        '...........................................B',
      '.....................................................ooooooooooo.....................................................................T..............................................................................................................................................................................................................................................................................................................................................' +
        clockSpireGalleryRow(10) +
        '...........................................B',
      '.............................................................................................................................BBBBBBBBBBBBBBB..............................................................................................................................................................====.......................................................................................########..................######...............................................' +
        clockSpireGalleryRow(11) +
        '...........................................B',
      '....................................................BBBBBBBBBBBBB..........##########....................................===........................................................................................................................................................................................................ooo..............................................................########..................######...............................................' +
        clockSpireGalleryRow(12) +
        '...........................................B',
      '................................................===........................##########..........####..................K..............T................................................................................................................................................................................................................................................................########................==######...............................................' +
        clockSpireGalleryRow(13) +
        '...........................................B',
      '..................ooo.....................................T...!.........#####################..####........###########################################......................................................................ooo.........................................................................oooooooooo.................=====.............................................................########..................######.........................####..................' +
        clockSpireGalleryRow(14) +
        '...........................................B',
      '...........................................##################################################..####..####..###########################################................................................................ooo........................................................oooo..................BBBBBBBBBBBB........................................oooo......................................########..................######.........................####..########........' +
        clockSpireGalleryRow(15) +
        '...........................................B',
      '....................................t......##################################################..####..####..################################################......................................................oo.........BBB.....................................................................==..........................ooooooooooo..........................................................########..............====######...................####..####..########........' +
        clockSpireGalleryRow(16) +
        '...................===..............===....B',
      '.................############################################################################..####..####..################################################........................D.......................ooo........BBB........................................................====.......................T...............................................T........................................########..................######...................####..####..############....' +
        clockSpireGalleryRow(17) +
        '...........................................B',
      '.................############################################################################..####..####..#####################################################...................D.............................BB.................................................................................BBBBBBBBBBBBBBB............BBBBBBBBBBBBB..............BBBBBB......................t...........s..########..................######..T.....########...####..####..############....' +
        clockSpireGalleryRow(18) +
        '...........................................B',
      '............#################################################################################..####..####..#####################################################...........##############################..BBB....................#######.................####..................................===........................===..........................................#############################################################################...####..####..############....' +
        clockSpireGalleryRow(19) +
        '...........................................B',
      '..@.........#################################################################################..####..####..#####################################################...T.......##############################.........................###############.........####............K...............!................T.........................T...!........................T.....#############################################################################...####..####..################' +
        clockSpireGalleryRow(20) +
        '............X...................M..........B',
      '#############################################################################################..####..####..##############################################################################################.........................###############..####...####...####################################################################################################################################################################################...####..####..################' +
        clockSpireGalleryRow(21) +
        '############################################',
      '#############################################################################################..####..####..##############################################################################################.........................###############..####...####...####################################################################################################################################################################################...####..####..################' +
        clockSpireGalleryRow(22) +
        '############################################',
      '#############################################################################################..####..####..##############################################################################################.........................###############..####...####...####################################################################################################################################################################################...####..####..################' +
        clockSpireGalleryRow(23) +
        '############################################',
    ],
  },
]

/** Reservoir Assault (8-1) past the inherited basin and dam: a dam walk, a
 * Gurgle lock climb, the intake grille midpoint with its pump gallery, a
 * dam crest and the three-current crossing Test. */
export const RESERVOIR_SPINE_END = 404
export const RESERVOIR_BAY_WIDTH = 96
export const RESERVOIR_DAM_WALK = [
  [21, 19, 17, 19, 21],
  [21, 18, 20, 17, 21],
  [21, 19, 16, 18, 21],
  [21, 20, 18, 16, 21],
  [21, 17, 19, 17, 21],
  [21, 19, 21, 18, 21],
  [21, 18, 16, 19, 21],
] as const
export const RESERVOIR_DAM_CREST = [
  [21, 19, 17, 18, 21],
  [21, 18, 16, 18, 21],
  [21, 17, 19, 16, 21],
] as const
const RESERVOIR_WALK_START = RESERVOIR_SPINE_END
const RESERVOIR_LOCKS_START =
  RESERVOIR_WALK_START + RESERVOIR_DAM_WALK.length * RESERVOIR_BAY_WIDTH

/** The Gurgle locks, a Tideglass Marina remix: Gurgle waits in a rain
 * barrel by a checkpoint, and three lock pools climb behind tall weirs
 * against a westward current, so only a mounted launch from the waterline
 * and a spout hop clear each one. A spillway steps back down. */
const G = RESERVOIR_LOCKS_START
export const RESERVOIR_GURGLE_LOCKS = {
  barrel: { col: G + 3, row: 20 },
  checkpoint: { col: G + 6, row: 20 },
  pools: [
    { from: G + 10, to: G + 21, surface: 21 },
    { from: G + 25, to: G + 36, surface: 17 },
    { from: G + 40, to: G + 51, surface: 13 },
  ],
  weirs: [
    { from: G + 22, to: G + 24, floor: 17 },
    { from: G + 37, to: G + 39, floor: 13 },
    { from: G + 52, to: G + 54, floor: 9 },
  ],
  spillway: [
    { to: G + 62, floor: 9 },
    { to: G + 70, floor: 13 },
    { to: G + 78, floor: 17 },
  ],
  /** The attract demo and clear-time pilot cannot ride Gurgle. */
  pilotLedges: [
    { row: 19, from: G + 13, to: G + 18 },
    { row: 15, from: G + 28, to: G + 33 },
    { row: 11, from: G + 43, to: G + 48 },
  ],
  push: -1,
  end: G + 79,
} as const
const RESERVOIR_POOL_BED = 23

/** Mid: the intake grille. Iron bars hang from a stone lintel over the dam
 * yard and the midpoint flag stands beneath them. */
const M = RESERVOIR_GURGLE_LOCKS.end
export const RESERVOIR_INTAKE_GRILLE = {
  from: M + 8,
  to: M + 22,
  lintel: 12,
  bottom: 16,
  checkpoint: { col: M + 15, row: 20 },
  end: M + 32,
} as const

/** Sub: the pump gallery. A pipe in the grille yard drops into a sealed
 * gallery of rising and falling pump plungers; tokens hang over each
 * plunger's crest and a water heart waits on the far bracket. */
const ROOM = M + 20
export const RESERVOIR_PUMP_GALLERY = {
  door: { col: M + 27, top: 19 },
  left: ROOM,
  right: ROOM + 46,
  ceiling: 2,
  floor: 10,
  exit: { col: ROOM + 3, top: 8 },
  plungers: [ROOM + 10, ROOM + 17, ROOM + 24, ROOM + 31, ROOM + 38],
  plungerRow: 5,
  bracket: { row: 5, from: ROOM + 42, to: ROOM + 45 },
  heart: { col: ROOM + 44, row: 4 },
} as const

const RESERVOIR_CREST_START = RESERVOIR_INTAKE_GRILLE.end
const RESERVOIR_BANK_START =
  RESERVOIR_CREST_START + RESERVOIR_DAM_CREST.length * RESERVOIR_BAY_WIDTH

/** Test: a crossing of three currents. A Tidecoat waits on the west bank by
 * the last checkpoint; the flooded spillway channel beyond runs west, then
 * east, then hard west. Cobalt stepping blocks rest the last current. */
const B = RESERVOIR_BANK_START
export const RESERVOIR_CROSSING = {
  stair: [
    { from: B + 6, to: B + 11, floor: 19 },
    { from: B + 12, to: B + 17, floor: 17 },
  ],
  westBank: { from: B + 18, to: B + 29, floor: 15 },
  checkpoint: { col: B + 20, row: 14 },
  tidecoat: { col: B + 25, row: 14 },
  from: B + 30,
  to: B + 89,
  surface: 15,
  bands: [
    { from: B + 30, to: B + 49, push: -1.6 },
    { from: B + 50, to: B + 69, push: 1.2 },
    { from: B + 70, to: B + 89, push: -2.2 },
  ],
  cobalt: [
    { row: 15, from: B + 74, to: B + 76 },
    { row: 15, from: B + 82, to: B + 84 },
  ],
  eastBank: { from: B + 90, to: B + 101, floor: 15 },
  descent: [
    { to: B + 107, floor: 17 },
    { to: B + 113, floor: 19 },
  ],
  goal: { col: B + 126, row: 20 },
  end: B + 132,
} as const
export const RESERVOIR_COLS = RESERVOIR_CROSSING.end

function reservoirBayFloor(
  bays: readonly (readonly number[])[],
  start: number,
  col: number,
) {
  const local = col - start
  const bay = Math.floor(local / RESERVOIR_BAY_WIDTH)
  const step = Math.min(4, Math.floor((local % RESERVOIR_BAY_WIDTH) / 20))
  return bays[bay]?.[step] ?? 21
}

function reservoirBayCell(
  bays: readonly (readonly number[])[],
  start: number,
  col: number,
  row: number,
  flags: readonly number[],
): string {
  const local = col - start
  const bay = Math.floor(local / RESERVOIR_BAY_WIDTH)
  const inBay = local % RESERVOIR_BAY_WIDTH
  const floor = reservoirBayFloor(bays, start, col)
  if (row === floor && bay % 3 === 2 && inBay >= 41 && inBay <= 54) return '<'
  if (row >= floor) return '#'
  if (row === floor - 1) {
    if (flags.includes(bay) && inBay === 88) return 'K'
    if (inBay % 20 === 6 || inBay % 20 === 9) return 'o'
    if (bay % 3 === 0 && inBay === 52) return 'p'
    if (bay % 3 === 1 && inBay === 46) return 'r'
  }
  if (inBay >= 25 && inBay <= 34) {
    if (row === floor - 4) return '='
    if (row === floor - 5 && inBay % 2 === 0) return 'o'
  }
  if (bay % 3 === 1 && inBay >= 65 && inBay <= 72) {
    if (row === floor - 4) return 'B'
    if (row === floor - 5 && inBay === 69) return 'j'
  }
  return '.'
}

function reservoirLocksColumn(col: number): {
  floor: number
  water?: number
} {
  const locks = RESERVOIR_GURGLE_LOCKS
  const pool = locks.pools.find((p) => col >= p.from && col <= p.to)
  if (pool) return { floor: RESERVOIR_POOL_BED, water: pool.surface }
  const weir = locks.weirs.find((w) => col >= w.from && col <= w.to)
  if (weir) return { floor: weir.floor }
  const top = locks.weirs[locks.weirs.length - 1]!
  const spill = locks.spillway.find((s) => col > top.to && col <= s.to)
  if (spill) return { floor: spill.floor }
  return { floor: 21 }
}

function reservoirLocksCell(col: number, row: number): string {
  const locks = RESERVOIR_GURGLE_LOCKS
  const { floor, water } = reservoirLocksColumn(col)
  if (row >= floor) return '#'
  if (water !== undefined && row >= water) return 'w'
  if (col === locks.checkpoint.col && row === locks.checkpoint.row) return 'K'
  for (const pool of locks.pools)
    if (
      row === pool.surface - 2 &&
      [pool.from + 4, pool.from + 6, pool.from + 8].includes(col)
    )
      return 'o'
  for (const weir of locks.weirs)
    if (col === weir.from + 1 && row === weir.floor - 3) return 'o'
  return '.'
}

function reservoirGalleryCell(col: number, row: number): string | undefined {
  const g = RESERVOIR_PUMP_GALLERY
  if (col < g.left || col > g.right || row < g.ceiling || row > g.floor)
    return undefined
  if (col === g.left || col === g.right || row === g.ceiling || row === g.floor)
    return 'B'
  if (col === g.exit.col && row >= g.exit.top) return 'E'
  if (g.plungers.includes(col) && row === g.plungerRow) return 'P'
  if (
    row === g.plungerRow - 2 &&
    g.plungers.some((p) => Math.abs(col - p) <= 1)
  )
    return 'o'
  const b = g.bracket
  if (row === b.row && col >= b.from && col <= b.to) return 'B'
  if (col === g.heart.col && row === g.heart.row) return '+'
  return '.'
}

function reservoirGrilleCell(col: number, row: number): string {
  const g = RESERVOIR_INTAKE_GRILLE
  const door = RESERVOIR_PUMP_GALLERY.door
  if (row >= 21) return '#'
  if (col === door.col && row >= door.top) return 'D'
  if (col === g.checkpoint.col && row === g.checkpoint.row) return 'K'
  if (row === g.lintel && col >= g.from && col <= g.to) return 'B'
  if ((col === g.from || col === g.to) && row > g.lintel && row <= g.bottom)
    return 'B'
  if (row === g.lintel - 1 && col > g.from + 1 && col < g.to - 1 && col % 2)
    return 'o'
  return '.'
}

function reservoirCrossingCell(col: number, row: number): string {
  const t = RESERVOIR_CROSSING
  if (col === t.goal.col && row === t.goal.row) return 'G'
  if (col === t.checkpoint.col && row === t.checkpoint.row) return 'K'
  if (col === t.tidecoat.col && row === t.tidecoat.row) return '6'
  let floor = 21
  const stair = t.stair.find((s) => col >= s.from && col <= s.to)
  if (stair) floor = stair.floor
  else if (col >= t.westBank.from && col <= t.westBank.to)
    floor = t.westBank.floor
  else if (col >= t.from && col <= t.to) floor = RESERVOIR_POOL_BED
  else if (col >= t.eastBank.from && col <= t.eastBank.to)
    floor = t.eastBank.floor
  else {
    const step = t.descent.find(
      (s, i) => col > (i ? t.descent[i - 1]!.to : t.eastBank.to) && col <= s.to,
    )
    if (step) floor = step.floor
  }
  if (row >= floor) return '#'
  if (col >= t.from && col <= t.to) {
    const band = t.bands.findIndex((b) => col >= b.from && col <= b.to)
    if (row === t.surface + 2 && band === 0 && (col - t.from) % 4 === 2)
      return 'o'
    if (row === t.surface + 4 && band === 1 && (col - t.from) % 4 === 0)
      return 'o'
    return '.'
  }
  if (row === floor - 1 && col > t.eastBank.to && (col - t.from) % 5 === 0)
    return 'o'
  return '.'
}

function reservoirCell(col: number, row: number): string {
  const gallery = reservoirGalleryCell(col, row)
  if (gallery) return gallery
  if (col < RESERVOIR_LOCKS_START)
    return reservoirBayCell(
      RESERVOIR_DAM_WALK,
      RESERVOIR_WALK_START,
      col,
      row,
      [3],
    )
  if (col < RESERVOIR_GURGLE_LOCKS.end) return reservoirLocksCell(col, row)
  if (col < RESERVOIR_INTAKE_GRILLE.end) return reservoirGrilleCell(col, row)
  if (col < RESERVOIR_BANK_START)
    return reservoirBayCell(
      RESERVOIR_DAM_CREST,
      RESERVOIR_CREST_START,
      col,
      row,
      [1],
    )
  return reservoirCrossingCell(col, row)
}

function reservoirAssaultRows(spine: string[]): string[] {
  return spine.map(
    (line, row) =>
      line.replace('G', '.') +
      Array.from({ length: RESERVOIR_COLS - RESERVOIR_SPINE_END }, (_, i) =>
        reservoirCell(RESERVOIR_SPINE_END + i, row),
      ).join(''),
  )
}

export const WORLD_EIGHT: StageDef[] = [
  {
    code: '8-1',
    name: 'Reservoir Assault',
    wildwater: {
      name: 'Reservoir Empties',
      tap: { col: 97, row: 14 },
      pearl: { col: 110, row: 23 },
      steps: [
        { row: 20, from: 113, to: 115 },
        { row: 17, from: 116, to: 118 },
      ],
      drain: {
        from: 99,
        to: 119,
        top: 14,
        bottom: 22,
        bed: 23,
        fish: [],
      },
    },
    flooded: [
      { from: 99, to: 105, top: 18, bottom: 22 },
      { from: 106, to: 119, top: 14, bottom: 22 },
      { from: 120, to: 131, top: 20, bottom: 22 },
      {
        from: RESERVOIR_CROSSING.from,
        to: RESERVOIR_CROSSING.to,
        top: RESERVOIR_CROSSING.surface,
        bottom: RESERVOIR_POOL_BED - 1,
      },
    ],
    gurgleBarrel: { ...RESERVOIR_GURGLE_LOCKS.barrel },
    pilotLedges: RESERVOIR_GURGLE_LOCKS.pilotLedges.map((ledge) => ({
      ...ledge,
    })),
    pistonPhases: Object.fromEntries(
      RESERVOIR_PUMP_GALLERY.plungers.map((col, i) => [col, i * 44]),
    ),
    currents: [
      { from: 99, to: 105, top: 18, bottom: 22, push: -0.8 },
      { from: 106, to: 112, top: 14, bottom: 22, push: 1.1 },
      { from: 113, to: 119, top: 14, bottom: 22, push: -1.3 },
      // Secret: the turbine intake. A low tunnel off the basin floor draws
      // water east toward the turbine; the Golden Gear rides its far end, so
      // a Tidecoat swimmer is carried in easily and must swim the stroke
      // (2.8) against the pull to get back out.
      { from: 120, to: 131, top: 20, bottom: 22, push: 2.2 },
      ...RESERVOIR_GURGLE_LOCKS.pools.map((pool) => ({
        from: pool.from,
        to: pool.to,
        top: pool.surface - 1,
        bottom: RESERVOIR_POOL_BED - 1,
        push: RESERVOIR_GURGLE_LOCKS.push,
      })),
      ...RESERVOIR_CROSSING.bands.map((band) => ({
        ...band,
        top: RESERVOIR_CROSSING.surface - 1,
        bottom: RESERVOIR_POOL_BED - 1,
      })),
    ],
    switchBlocks: [
      { chapel: '4-c', row: 17, from: 99, to: 105 },
      ...RESERVOIR_CROSSING.cobalt.map((rest) => ({ chapel: '4-c', ...rest })),
    ],
    rows: reservoirAssaultRows([
      '....................................................................................................................................................................................................................................................................................................................................................................................................................',
      '.................................................................................................................................................................................................BBBBBBBBBBBBB......................................................................................................................................................................................................',
      '.................................................................................................................................................................................................B...........B...............................oooo.......................Q..................................................................Q...................................Q....................................',
      '.................................................................................................................................................................................................B...ooooooo.B......................................................................................................................................................................................................',
      '.......................................oooo......................................................................................................................................................B.E.........B...............................====............................................oooo...................................................................................................................',
      '.................................................................................................................................................................................................B.E.......+.B......................................................................................................................................................................................................',
      '.......................................====......................................................................................................................................................BBBBBBBBBBBBB..............................................................................######..................................................................................................................',
      '.............................................................................oooo..........................................................................................................................................................oooooooooo.......................................######..................................................................................................................',
      '..............................................................................................................................................oooo........................................................................................BBBBBBBBBBBB....................................==######........................................................oooo......................................................',
      '.....................................oooooooooo..............................====......................................................................................................................................................==...................................................######..................................................................................................................',
      '....................................BBBBBBBBBBBB................ooo...........................................................................====.............................................................................................j............................................######....................oooo................................====......................................................',
      '.................................==...................................................................oo..ooo..ooo..oo.................................................................................................................BBBBBBBBBBBBBBB..................................====######......................j...........................................................................................',
      '.........................................p............................................!.......6................................................................#<<<<<<<<<<#........................................................===......................................................######...................######.........................................................................................',
      '....................ooo..........BBBBBBBBBBBBBBB..............#############################...........BB..BBB..BBB..BB................K................!.......############...................................................................p.............................................######..r.............############.....................................!................................................',
      '.............................===..............................#####################################.....................#############################################################.........................................###########################################################################################################################################################...........................',
      '........................................p..................########################################.....................#############################################################........D.........................##################################################################################################################################################################...........................',
      '.................######################################....########################################.....................#############################################################........D......................^..##################################################################################################################################################################...........................',
      '.................######################################....########################################.....................#####################################################################################################################################################################################################################################################################.......................',
      '............#######################################################################################.....................#####################################################################################################################################################################################################################################################################.......................',
      '............#######################################################################################.....................#####################################################################################################################################################################################################################################################################.......................',
      '..@.........#######################################################################################.................................#############################################################################################################################################################################################################################################################..............G....',
      '###################################################################################################...............................*.################################################################################################################################################################################################################################################################################',
      '###################################################################################################.................................################################################################################################################################################################################################################################################################################',
      '####################################################################################################################################################################################################################################################################################################################################################################################################################',
    ]),
  },
  {
    code: '8-2',
    name: 'The Pump Archives',
    wildwater: {
      name: 'Archives Open',
      tap: { col: 34, row: 21 },
      pearl: { col: 47, row: 9 },
      steps: [
        { row: 18, from: 34, to: 37 },
        { row: 15, from: 38, to: 41 },
        { row: 12, from: 42, to: 45 },
        { row: 9, from: 46, to: 49 },
      ],
    },
    switchBlocks: [
      { chapel: '3-c', row: 18, from: 5, to: 8 },
      { chapel: '3-c', row: 16, from: 9, to: 12 },
      { chapel: '3-c', row: 14, from: 13, to: 16 },
    ],
    restockingBooths: true,
    // The attract demo and clear-time pilot carry no crate and cannot time a
    // glide or a pump: a pilot-only step under the lift shelf and bridges
    // over the three long gaps. Real runs never get them.
    pilotLedges: [
      { row: 11, from: 172, to: 174 },
      { row: 14, from: 214, to: 229 },
      { row: 21, from: 385, to: 408 },
      { row: 21, from: 463, to: 481 },
    ],
    stormPanel: PUMP_STORM_PANEL,
    crystalFloors: [PUMP_CRYSTAL_FLOOR],
    crumblingRoots: true,
    darkZones: [PUMP_CELLAR_DARK],
    updrafts: [PUMP_WINDMILL_UPDRAFT],
    rows: [
      '........................................................................................................................................................................................................................................BBBBBBBBBBBBBBBBBBBBBBBB..BBBBBBBBBBBBBBBBBBBBBBBB..BBBBBBBBBBBBBBBBBBBBBBBB.....................................................................................................................................................................................................',
      '........................................................................................................................................................................................................................................B......................B..B......................B..B......................B.....................................................................................................................................................................................................',
      '........................................................................................................................................................................................................................................B......................B..B......................B..B..............oooo+...B.....................................................................................................................................................................................................',
      '.......................................................................................4................................................................................................................................................B........ooooo.........B..B...ooo...........ooo..B..B..............BBBBBB..B.....................................................................................................................................................................................................',
      '..................................................................................................................B.....................................................................................................................B......................B..B..dddd...........dddd.B..B......................B......................####...........................................................................................................................................................................',
      '..................................................................................................................B.....................................................................................................................B.......BBBBBBB....+...B..B......................B..B......................B......................####...........................................................................................................................................................................',
      '..................................................................................................................B.....................................................................................................................B.................===..B..B.......dddddddd.......B..B......................B......................####...........................................................................................................................................................................',
      '..................................................................................................................B..............................................................ooo....................................................B..ooo.....p...........B..B........o.o.o.o.......B..B..............ooo.....B......................####...........................................................................................................................................................................',
      '...................................................................................................oo*............B...BBBBB.....................................................#####...................................................B...../\\.....p.../\\....B..B....l.................B..B...4..................B......................####............................................................................................oooo...........................................................................',
      '.......................oooo........................................................................BBBB...........B...BBBBB.....................................................#####...................................................B#E####################B..B#E####################B..B#E####################B......................####...........................................................................................................................................................................',
      '.............................................................................oooo.................................B...BBBBB...........................................oooo......#####......................................ooo..........BBBBBBBBBBBBBBBBBBBBBBBB..BBBBBBBBBBBBBBBBBBBBBBBB..BBBBBBBBBBBBBBBBBBBBBBBB......................####............................................................................................====...........................................................................',
      '.......................====.................................................######................................B...BBBBB.....................................................#####...................................oo.....oo.....................................................oooo................##..............................####...........................................................................................................................................................................',
      '............................................................................######................................B...BBBBB.....................................................#####...........#>>>>>>>>>>#..............................................................................................###.............................####...........................................................................................................................................................................',
      '............................................................................######................................B...BBBBB..............K....................3....ccc..........#####.....p.....############....4......................ooo............................................====................###.............................####..........................................................................................oooooooooo.......................................................................',
      '.....................oooooooooo.............................................######..............oooo..............B...ooooo.......##############..P...P..#############################################################................BBBBBB#######.......................................................###........................ooo..####...ooo....########..........................................oooo.........................BBBBBBBBBBBB.....................................oooo.............................',
      '....................BBBBBBBBBBBB....................................oooo....######....ooo.....................##################################.........#############################################################......................###########........D...D...D..................................###.............................####..........########................................................ooo.................==............................................ooo.........ooo........................',
      '.................==..............................................1..........######..........p...............2.##################################.........#############################################################......................###########...K....D...D...D..3........5......................###....j.........6...###wwwwwwww####wwwwwwwwww########.....................................ooo....................................p............................................................................',
      '.........................j................................######################################################################################.........#############################################################......................######################################################BBBBBBBB#########.......########wwwwwwww####wwwwwwwwww########.....................................................oo.............BBBBBBBBBBBBBBB......................................................................',
      '.................BBBBBBBBBBBBBBB..........................######################################################################################.........#############################################################......................######################################################........................########wwwwwwww####wwwwwwwwww########................................................................===.......................####........................................oooo...............',
      '.............===...................................#############################################################################################.........#############################################################......................######################################################....................##..########wwwwwwww####wwwwwwwwww########...........................................................................j..............####...........................................................',
      '..@.....................j.......................^..#############################################################################################.........#############################################################......................######################################################..ooo.......oooo....##..########wwwwwwwwwwwwwwwwwwwwww########..........K..7.............................................###################################.1.2.3.7.6.........................................G.......',
      '################################################################################################################################################.........#############################################################......................######################################################################################wwwwwwwwwwwwwwoooowwww###########.....#########################........................######################################################...................#######################',
      '################################################################################################################################################.........#############################################################......................######################################################################################wwwwwwwwwwwwwwwwwwwwww###########wwwww#########################........................######################################################...................#######################',
      '################################################################################################################################################.........#############################################################......................#######################################################################################################################wwmww#########################........................######################################################...................#######################',
    ],
  },
  {
    code: '8-3',
    name: 'The Sky Siphon',
    switchBlocks: [
      ...roseRails(SKY_SIPHON_LIFT + 14, [
        [152, 158],
        [162, 173],
      ]),
      ...SIPHON_ROSE_RAILS.flatMap((rail) =>
        roseRails(rail.row, [[rail.from, rail.to]]),
      ),
    ],
    updrafts: SKY_SIPHON_UPDRAFTS,
    pistonPhases: SKY_SIPHON_PISTON_PHASES,
    wildwater: {
      name: 'Siphon Stalls',
      tap: SIPHON_STALLS.tap,
      pearl: SIPHON_STALLS.pearl,
      steps: [SIPHON_STALLS.perch],
      siphonStalls: SIPHON_STALLS.column,
    },
    rows: skySiphonRows([
      '..........................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '....................................................................................................................................................................................................g...................BBBBBBBBBBBBB......................................................................................................................................................................................................................................g..............................',
      '...................................................................................................................................oooo.............................................................g...................B...........B......................................................................................................................................................................................................................................g..............................',
      '....................................................................................................................................................................................................g...................B...ooooooo.B...................................................................................................................oooo...............................................................................................................g..............................',
      '..................................................................................................................................######............................................................g...................B.E.........B......................................................................................................................................................................................................................................g..............................',
      '..................................................................................................................................######............................................................g...................B.E.......*.B...............................................................oooo................................................====...............................................................................................................g..............................',
      '................................................................................................................................==######............................................................g...................BBBBBBBBBBBBB......................................................................................................................................................................................................................................g..............................',
      '..................................................................................................................................######............................................................g............................................oooo...............................................====............................................................................................................oooo...................................................g..............................',
      '..................................................................................................................................######............................................................g.............................................K...................................................................................................oooooooooo......................ooo..................................................................................g..............................',
      '...................Q..........................................................oooo........................ooo.................====######............................................................g...........................................######...............................................................................................BBBBBBBBBBBB...................................................====...................................................g..............................',
      '..................................................................................................................................######............................................................g...........................................######............................................oooooooooo......................................==.................................=====.................................................................................g..............................',
      '..............................................................................====...................................K............######..j...............ooo.......oo..ooo.........................g.........................................==######...........................................BBBBBBBBBBBB...............oooo..........................p................................................................................................................g..............................',
      '.........................................................................................................#######################################...............ooo..................................g...........................................######........................................==..................................................BBBBBBBBBBBBBBB.................ooooooooooo.....................oooooooooo...............................................g..............................',
      '.........................................................................................................#######################################..........BBB.......BB..BBB...................v.....g...........................................######.................oooo...........................p......................r................===................................................................BBBBBBBBBBBB..............................................g..............................',
      '............................................................................oooooooooo................##################################################.......BBB............##############################................................====######........................................BBBBBBBBBBBBBBB..............BBBBBB........................j.......................BBBBBBBBBBBBB................==.....................................................v.....g..............................',
      '...........................................................................BBBBBBBBBBBB...............##################################################......................##############################........D...........................######.................====...............===............................................###############################.....===......................................p.....................................#######################.......................',
      '........................................................................==........................######################################################......................##############################........D..........2................######..r............................................j.............................p.....###############################...............j...!..................BBBBBBBBBBBBBBB...............................#######################.......................',
      '................................................................................p.................######################################################......................################################################################################.......................################################################################################################################.....===.......................########..P...P..##############################.......................',
      '........................................................................BBBBBBBBBBBBBBB...........######################################################......................################################################################################..................!....################################################################################################################................j..............########.........##################################...................',
      '.............................................#>>>>>>>>>>#...........===.......................##########################################################......................##############################################################################################################################################################################################################################################################.........##################################...................',
      '..@...............................p..........############......................j..............##########################################################......................##############################################################################################################################################################################################################################################################.........##################################..............G....',
      '########################################################################################################################################################......................##############################################################################################################################################################################################################################################################.........#####################################################',
      '########################################################################################################################################################......................##############################################################################################################################################################################################################################################################.........#####################################################',
      '########################################################################################################################################################......................##############################################################################################################################################################################################################################################################.........#####################################################',
    ]),
  },
  {
    code: '8-4',
    name: 'Valveheart',
    ...VALVEHEART_DEF,
    rows: valveheartRows([
      '....................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................',
      '....................................................................................................................................................................................................................................BBBBBBBBBBBBB..........................................................................................................g........................................................................................................................................................................',
      '....................................................................................................................................................................................................................................B...........B..........................................................................................................g........................................................................................................................................................................',
      '....................................................................................................................................................................................................................................B...ooooooo.B..........................................................................................................g........................................................................................................................................................................',
      '....................................................................................................................................................................................................................................B.E.........B..........................................................................................................g........................................................................................................................................................................',
      '....................................................................................................................................................................................................................................B.E.......*.B..........................................................................................................g........................................................................................................................................................................',
      '....................................................................................................................................................................................................................................BBBBBBBBBBBBB..........................................................................................................g........................................................................................................................................................................',
      '...........................................................................................................................................................................................................................................................................................................................................................g.................................BBBBB....................................................................................................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      '............................................................................................................................................................................................................................................................ooo............................................................................................g.................................BBBBB.................................................................................................................................B',
      '............................................................................................Q...............................................................................................................ooo.....................................................................oooo...................................................................g.................................BBBBB.................................................................................................................................B',
      '............................................................................................................................................ooo............................................................................................................=====...........................................................................................g.................................BBBBB.................................................................................................................................B',
      '...........................................oooo........................................................................................................................................oo...........................................................................................====..................ooooo..................ooooo.....................g..............ooooo..............BBBBB.................................................................................................................................B',
      '...........................................................................................................................................=====..........................................................##########....................................ooooooooooo........................................................................................g.................................BBBBB...........................................................ooooo.................................................................B',
      '..........................................######...................................................................................................................................oo..BB.................##########.................................................................................................................................v.....g.................................ooooo........................................ooo......................................................................................B',
      '..........................................######........................................................................................ooooooooooo..................................................###################...............................BBBBBBBBBBBBB.........................!....########:::::###############.....L.....##############################.....L.....##########################................................................................####...................................................B',
      '........................................==######.............................................................................................................................ooo...BB................###################........D..................===.....................###############################.....###############...........##############################...........##########################......................................########.....L.....###########...................................................B',
      '..........................................######.......................................................................................BBBBBBBBBBBBB...................ooo...........................###################........D..........+.................j...!.........###############################.....###############...........##############################...........##############################........................##################...........###########...........................===..............===....B',
      '..........................................######...................................................................................===.......................................BBB..................########################################################################################################.....###############...........##############################...........##############################........................##################...........###############...............................................B',
      '................ooooo.................====######.............................................................................................p...!............K........BBB........................########################################################################################################.....###############...........##############################...........##################################...............#######################...........###############...............................................B',
      '..........................................######...............#>>>>>>>>>>#...................................................#######################################......................###############################################################################################################.....###############...........##############################...........##################################...............#######################...........###############...............................................B',
      '..@.......................................######..r............############...................................................#######################################......................###############################################################################################################.....###############...........##############################...........#######################################..r.......#######################...........###################............X...................M..........B',
      '################:::::#########################################################################################..P...P..##############################################......................###############################################################################################################.....###############...........##############################...........########################################################################...........###############################################################',
      '################.....#########################################################################################.........##############################################......................###############################################################################################################.....###############...........##############################...........########################################################################...........###############################################################',
      '################.....#########################################################################################.........##############################################......................###############################################################################################################.....###############...........##############################...........########################################################################...........###############################################################',
    ]),
  },
]

/**
 * Windmill Platform (5-2, GEN2-WORLDS.md): the Gen-1 spine runs on into the
 * windmill country of Cloudrail Commons. Its old goal and Gear are gone. The
 * Bellows Glider is introduced at the end of the street, and seven wind
 * corridors gust over the pits between the mill posts: one under an aqueduct
 * beam that keeps her glide low, one under mite rain that soaks the canvas,
 * the last with a stilt where she must lean into the gusts. She glides them
 * in the lulls, or pumps the bellows for lift against a gust. The
 * mill door opens on a windmill interior whose two gear wheels turn her up to
 * a loft pipe that comes out on the miller's deck, the mid checkpoint, with a
 * spare glider. The sails turn slowly over the tower; one carries her round
 * to the east gallery, whose door opens on a second gear room with a water
 * heart, and where the Test begins: a long crosswind glide over a gap where
 * paper kites fly. A sail ridden to the top lets her drop into the sail hub
 * for the Gear, or open her fins in the updraft above the top sail and rise
 * into the cloud bank, where the Bypass Valve (to sky-3) stands on a cloud
 * island. Tailwind, the Wildwater, reverses every corridor and raises a stair
 * of race steps: a high-speed glide race to the Pearl over the pits.
 */
export const WINDMILL_NODE_ID = '5-2'
/** Rows of sky added above the Gen-1 spine. */
export const WINDMILL_RISE = 16
const WINDMILL_SPINE_COLS = 422
const WINDMILL_COLS = 705
/** Every row is a solid row she stands on; columns are tile columns. */
export const WINDMILL = {
  floor: 21 + WINDMILL_RISE,
  glider: { col: 416, row: 21 + WINDMILL_RISE - 1 },
  /** The wind corridors: open pits between the mill posts. */
  corridors: [
    { from: 434, to: 442 },
    { from: 450, to: 462 },
    { from: 470, to: 482 },
    { from: 490, to: 502 },
    { from: 510, to: 521 },
    { from: 529, to: 539 },
    { from: 546, to: 561 },
  ],
  posts: [
    { row: 36, from: 443, to: 449 },
    { row: 37, from: 463, to: 469 },
    { row: 36, from: 483, to: 489 },
    { row: 35, from: 503, to: 509 },
    { row: 34, from: 522, to: 528 },
    { row: 37, from: 540, to: 545 },
  ],
  /** A stilt in the last corridor: the gusts blow her off unless she leans. */
  stilt: { row: 35, from: 553, to: 554 },
  /**
   * Mite rain over the fourth post and the fifth corridor: umbrella mites
   * float down ahead of her and drift east across the corridor into its pit.
   * Their rain soaks the glider's canvas, so she waits for a dry lull.
   */
  rain: {
    from: 503,
    to: 521,
    period: 150,
    offsets: [4, 6, 5],
    max: 1,
    drift: 1,
  },
  /** The aqueduct beam over the sixth corridor: a low ceiling. */
  beam: { from: 529, to: 539, top: 28, bottom: 30 },
  /** The mill: its yard runs from the last corridor to the Test gap. */
  yard: { from: 562, to: 603 },
  millDoor: 566,
  /** The miller's deck: the mid checkpoint and a spare glider. */
  deck: {
    row: 31,
    from: 573,
    to: 581,
    checkpoint: 575,
    glider: 577,
    door: 580,
  },
  ledge: { row: 28, from: 579, to: 582 },
  tower: { from: 583, to: 590, top: 26 },
  sails: { col: 587, row: 18, radius: 6, count: 4, period: 1800, deck: 3 },
  /** The sail hub: a hollow box round the hub with a hatch in its roof. */
  hub: { from: 584, to: 589, top: 16, floor: 19, hatch: [586, 587], gear: 588 },
  updraft: { from: 585, to: 589, top: 1, bottom: 9 },
  cloud: { row: 3, from: 590, to: 598, valve: 596 },
  /** The east gallery: a sail sets her down here for the Test. */
  gallery: { row: 18, from: 595, to: 603, door: 597 },
  gap: { from: 604, to: 628 },
  kites: [
    { col: 615, row: 16 },
    { col: 623, row: 20 },
  ],
  landing: { row: 22, from: 629, to: 636 },
  home: { from: 637, to: 659, goal: 651 },
  /**
   * Windmill interiors in the rock past the goal: `left` is the west wall
   * and `exit` the pipe she arrives by. The gear room under the mill door
   * turns her up to a loft pipe that comes out on the miller's deck; the
   * gallery's gear room keeps a water heart for the Test.
   */
  rooms: [
    {
      left: 663,
      top: 16,
      floor: 35,
      width: 16,
      exit: 665,
      shelf: { row: 25, from: 671, to: 673 },
      loft: { row: 20, from: 675, to: 677, pipe: 676 },
      wheels: [
        { col: 669, row: 30 },
        { col: 674, row: 25 },
      ],
    },
    {
      left: 683,
      top: 22,
      floor: 35,
      width: 16,
      exit: 686,
      loft: { row: 25, from: 694, to: 697, heart: 697 },
      wheels: [{ col: 691, row: 30 }],
    },
  ],
  /** Each interior gear wheel's teeth: radius, turn and deck width. */
  gearWheel: { radius: 3, count: 4, period: 720, deck: 2 },
  wildwater: {
    tap: { col: 423, row: 21 + WINDMILL_RISE },
    pearl: { col: 488, row: 26 },
    steps: [
      { row: 33, from: 424, to: 426 },
      { row: 29, from: 420, to: 422 },
      { row: 25, from: 424, to: 426 },
      { row: 21, from: 426, to: 429 },
      { row: 24, from: 457, to: 460 },
      { row: 26, from: 486, to: 489 },
    ],
  },
} as const

function windmillRows(): string[] {
  const spine = WORLD_FIVE.find((stage) => stage.code === '5-2')!.rows
  const rows: string[] = []
  for (let row = 0; row < WINDMILL_RISE + spine.length; row++) {
    const spineRow = row - WINDMILL_RISE
    let line =
      spineRow >= 0
        ? spine[spineRow]!.replace('G', '.').replace('*', '.')
        : '.'.repeat(WINDMILL_SPINE_COLS)
    line = line.padEnd(WINDMILL_COLS, '.')
    const cells = line.split('')
    for (let col = WINDMILL_SPINE_COLS; col < WINDMILL_COLS; col++)
      cells[col] = windmillCell(col, row)
    if (row === WINDMILL.glider.row) cells[WINDMILL.glider.col] = '7'
    rows.push(cells.join(''))
  }
  return rows
}

/** A windmill interior: gear wheels turn her up to a loft. */
function windmillRoomCell(index: number, col: number, row: number): string {
  const room = WINDMILL.rooms[index]!
  const o = col - room.left
  if (
    o === 0 ||
    o === room.width - 1 ||
    row === room.top ||
    row === room.floor + 1
  )
    return 'B'
  if (row === room.floor) return col === room.exit ? 'E' : '#'
  const { loft } = room
  if (row === loft.row && col >= loft.from && col <= loft.to)
    return 'pipe' in loft && col === loft.pipe ? 'E' : '='
  if (row === loft.row - 1 && col >= loft.from && col <= loft.to) {
    if ('heart' in loft && col === loft.heart) return '+'
    return 'pipe' in loft && col === loft.pipe ? '.' : 'o'
  }
  if ('shelf' in room) {
    const { shelf } = room
    if (row === shelf.row && col >= shelf.from && col <= shelf.to) return '='
    if (row === shelf.row - 1 && col === shelf.from + 1) return 'o'
  }
  if (row === room.floor - 1 && (o === 5 || o === 9)) return 'o'
  return '.'
}

function windmillCell(col: number, row: number): string {
  const mill = WINDMILL
  for (const [index, room] of mill.rooms.entries())
    if (
      col >= room.left &&
      col < room.left + room.width &&
      row >= room.top &&
      row <= room.floor + 1
    )
      return windmillRoomCell(index, col, row)
  if (col > mill.home.to) return row >= 12 ? '#' : '.'
  const inGap = col >= mill.gap.from && col <= mill.gap.to
  const corridor = mill.corridors.some((c) => col >= c.from && col <= c.to)
  if (row === 0 && (corridor || inGap)) return '~'
  const { beam } = mill
  if (
    col >= beam.from &&
    col <= beam.to &&
    row >= beam.top &&
    row <= beam.bottom
  )
    return 'B'
  // The mill posts, the Test landing and the open pits between them.
  for (const post of [...mill.posts, mill.stilt, mill.landing])
    if (col >= post.from && col <= post.to) {
      if (row >= post.row) return '#'
      const token = col === post.from + 2 || col === post.to - 2
      return row === post.row - 1 && token ? 'o' : '.'
    }
  if (corridor || inGap) {
    for (const kite of mill.kites)
      if (col === kite.col && row === kite.row) return 'y'
    return '.'
  }
  // The street end, the mill yard and the home stretch share the ground.
  if (row >= mill.floor)
    return col === mill.millDoor && row === mill.floor ? 'D' : '#'
  if (row === mill.floor - 1) {
    if (col === mill.home.goal) return 'G'
    if (col === 427 || col === 429 || col === 432) return 'o'
    if (col >= mill.yard.from + 2 && col <= mill.millDoor - 2) return 'o'
  }
  const { tower, hub, deck, ledge, cloud, gallery } = mill
  if (col >= tower.from && col <= tower.to && row >= tower.top) return 'B'
  if (col >= hub.from && col <= hub.to && row >= hub.top && row <= hub.floor) {
    const hatch = (hub.hatch as readonly number[]).includes(col)
    const wall =
      col === hub.from ||
      col === hub.to ||
      row === hub.floor ||
      (row === hub.top && !hatch)
    if (wall) return 'B'
    return row === hub.floor - 1 && col === hub.gear ? '*' : '.'
  }
  if (row === deck.row && col === deck.door) return 'D'
  if (row === gallery.row && col === gallery.door) return 'D'
  for (const span of [deck, ledge, cloud, gallery])
    if (row === span.row && col >= span.from && col <= span.to) return '='
  if (row === deck.row - 1) {
    if (col === deck.checkpoint) return 'K'
    if (col === deck.glider) return '7'
  }
  if (row === cloud.row - 1 && col >= cloud.from && col <= cloud.to - 3)
    return col % 2 ? 'o' : '.'
  const galleryToken = col > gallery.door && col <= gallery.to && col % 3 === 0
  if (row === gallery.row - 1 && galleryToken) return 'o'
  return '.'
}

export const WINDMILL_PLATFORM: StageDef = {
  code: '5-windmill',
  name: 'Windmill Platform',
  secretExit: { col: WINDMILL.cloud.valve, row: WINDMILL.cloud.row - 1 },
  millWheels: [
    { ...WINDMILL.sails, look: 'sail' },
    ...WINDMILL.rooms.flatMap((room) =>
      room.wheels.map((wheel) => ({
        ...WINDMILL.gearWheel,
        col: wheel.col,
        row: wheel.row,
        look: 'gear' as const,
      })),
    ),
  ],
  updrafts: [{ ...WINDMILL.updraft }],
  miteRain: { ...WINDMILL.rain, offsets: [...WINDMILL.rain.offsets] },
  wildwater: {
    name: 'Tailwind',
    tap: { ...WINDMILL.wildwater.tap },
    pearl: { ...WINDMILL.wildwater.pearl },
    steps: WINDMILL.wildwater.steps.map((step) => ({ ...step })),
    tailwind: true,
  },
  rows: windmillRows(),
}

/** Optional map courses never change the legacy campaign indices. */
export const VERDIGRIS_CHAPEL: StageDef = {
  code: '1-c',
  name: 'Verdigris Chapel',
  // The dormant green stairs preview the reward without blocking the nave.
  switchBlocks: [
    { chapel: '1-c', row: 18, from: 30, to: 38 },
    { chapel: '1-c', row: 15, from: 39, to: 47 },
    { chapel: '1-c', row: 12, from: 48, to: 56 },
    { chapel: '1-c', row: 17, from: 174, to: 183 },
    { chapel: '1-c', row: 14, from: 184, to: 193 },
    { chapel: '1-c', row: 18, from: 322, to: 329 },
    { chapel: '1-c', row: 15, from: 330, to: 337 },
    { chapel: '1-c', row: 12, from: 338, to: 345 },
    { chapel: '1-c', row: 18, from: 574, to: 584 },
    { chapel: '1-c', row: 15, from: 585, to: 595 },
    { chapel: '1-c', row: 12, from: 596, to: 606 },
  ],
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 680 }, () => '.')
    if (row >= 21) line.fill('#')
    if (row < 21) line[679] = 'B'
    if (row === 20) {
      line[2] = '@'
      for (const col of [155, 315, 510]) line[col] = 'K'
      line[672] = 'G'
    }
    // Four distinct sections of the mossy nave: low courtyard steps,
    // a hanging gallery, the garden's stepped balconies, and the altar.
    if (row === 18) {
      for (let col = 65; col <= 75; col++) line[col] = '='
      for (let col = 228; col <= 237; col++) line[col] = '='
      for (let col = 361; col <= 374; col++) line[col] = '='
      for (let col = 620; col <= 630; col++) line[col] = '='
    }
    if (row === 17) {
      for (const col of [
        66, 70, 74, 229, 233, 236, 362, 368, 373, 621, 625, 629,
      ])
        line[col] = 'o'
    }
    if (row === 15) {
      for (let col = 78; col <= 88; col++) line[col] = '='
      for (let col = 377; col <= 388; col++) line[col] = '='
      for (let col = 632; col <= 643; col++) line[col] = '='
    }
    if (row === 14) {
      for (const col of [79, 83, 87, 378, 383, 387, 633, 638, 642])
        line[col] = 'o'
    }
    if (row === 12) {
      for (let col = 92; col <= 103; col++) line[col] = '='
      for (let col = 391; col <= 405; col++) line[col] = '='
      for (let col = 646; col <= 658; col++) line[col] = '='
    }
    if (row === 11) {
      for (const col of [94, 98, 102, 393, 399, 404, 647, 652, 657])
        line[col] = 'o'
    }
    if (row === 10) {
      for (let col = 244; col <= 278; col++) line[col] = 'B'
      for (let col = 430; col <= 462; col++) line[col] = 'B'
    }
    if (row === 20) {
      for (const col of [
        18, 22, 113, 117, 121, 202, 206, 210, 294, 298, 350, 354, 418, 422, 477,
        481, 485, 535, 539, 543, 664, 668,
      ])
        line[col] = 'o'
    }
    return line.join('')
  }),
}

/** Optional chapel courses share the same save and respawn rules. */
export const CHAPEL_COURSES: readonly StageDef[] = [
  VERDIGRIS_CHAPEL,
  {
    code: '3-c',
    name: 'Brass Chapel',
    switchBlocks: [
      { chapel: '3-c', row: 18, from: 27, to: 33 },
      { chapel: '3-c', row: 16, from: 34, to: 40 },
      { chapel: '3-c', row: 14, from: 41, to: 47 },
      { chapel: '3-c', row: 18, from: 225, to: 231 },
      { chapel: '3-c', row: 16, from: 232, to: 238 },
      { chapel: '3-c', row: 14, from: 239, to: 245 },
      { chapel: '3-c', row: 18, from: 430, to: 436 },
      { chapel: '3-c', row: 16, from: 437, to: 443 },
      { chapel: '3-c', row: 14, from: 444, to: 450 },
      { chapel: '3-c', row: 18, from: 638, to: 644 },
      { chapel: '3-c', row: 16, from: 645, to: 651 },
      { chapel: '3-c', row: 14, from: 652, to: 658 },
    ],
    rows: Array.from({ length: 24 }, (_, row) => {
      const line = Array.from({ length: 670 }, () => '.')
      if (row >= 21) line.fill('#')
      else {
        for (const col of [190, 390, 590]) line[col] = '['
        line[669] = 'B'
      }
      if (row === 20) {
        line[2] = '@'
        for (const col of [93, 280, 482]) line[col] = '0'
        for (const col of [201, 401, 602]) line[col] = 'K'
        line[662] = 'G'
      }
      if (row === 17) {
        for (let col = 64; col <= 79; col++) line[col] = '='
        for (let col = 257; col <= 265; col++) line[col] = '='
        for (let col = 462; col <= 474; col++) line[col] = '='
      }
      if (row === 16) {
        for (const col of [66, 69, 72, 75, 78, 259, 262, 265]) line[col] = 'o'
      }
      if (row === 13) {
        for (const col of [42, 44, 46, 240, 242, 244, 445, 447, 449])
          line[col] = 'o'
        for (let col = 652; col <= 658; col++) line[col] = 'o'
      }
      if (row === 12) {
        for (let col = 110; col <= 146; col++) line[col] = 'B'
        for (let col = 306; col <= 352; col++) line[col] = 'B'
        for (let col = 514; col <= 552; col++) line[col] = 'B'
      }
      if (row === 11) {
        for (const col of [115, 121, 127, 133, 139, 312, 324, 336, 348])
          line[col] = 'o'
      }
      return line.join('')
    }),
  },
  {
    code: '4-c',
    name: 'Cobalt Chapel',
    switchBlocks: [
      { chapel: '4-c', row: 21, from: 18, to: 115 },
      { chapel: '4-c', row: 21, from: 145, to: 245 },
      { chapel: '4-c', row: 21, from: 275, to: 375 },
      { chapel: '4-c', row: 21, from: 405, to: 520 },
    ],
    flooded: [
      { from: 18, to: 115, top: 21, bottom: 22 },
      { from: 145, to: 245, top: 21, bottom: 22 },
      { from: 275, to: 375, top: 21, bottom: 22 },
      { from: 405, to: 520, top: 21, bottom: 22 },
    ],
    currents: [
      { from: 20, to: 110, top: 20, bottom: 22, push: -0.5 },
      { from: 150, to: 240, top: 20, bottom: 22, push: -0.8 },
      { from: 280, to: 370, top: 20, bottom: 22, push: -1 },
      { from: 410, to: 510, top: 20, bottom: 22, push: -1.2 },
    ],
    rows: Array.from({ length: 24 }, (_, row) => {
      const line = Array.from({ length: 568 }, () => '.')
      if (row >= 21) line.fill('#')
      if (row === 21 || row === 22) {
        for (const [from, to] of [
          [18, 115],
          [145, 245],
          [275, 375],
          [405, 520],
        ]) {
          for (let col = from!; col <= to!; col++) line[col] = '.'
        }
      }
      if (row === 20) {
        line[2] = '@'
        for (const col of [8, 125, 255, 385]) line[col] = '6'
        for (const col of [120, 250, 380, 529]) line[col] = 'K'
        line[562] = 'G'
      }
      if (row === 19) {
        for (const col of [12, 15, 132, 137, 262, 267, 392, 397])
          line[col] = 'o'
      }
      if (row === 22) {
        for (const col of [
          47, 50, 53, 180, 183, 186, 320, 323, 326, 460, 463, 466,
        ])
          line[col] = 'o'
      }
      return line.join('')
    }),
  },
  {
    code: '6-c',
    name: 'Rose Chapel',
    switchBlocks: [
      { chapel: '6-c', row: 21, from: 90, to: 94 },
      { chapel: '6-c', row: 21, from: 190, to: 195 },
      { chapel: '6-c', row: 21, from: 290, to: 296 },
      { chapel: '6-c', row: 21, from: 390, to: 394 },
      { chapel: '6-c', row: 21, from: 490, to: 495 },
      { chapel: '6-c', row: 21, from: 590, to: 596 },
    ],
    rows: Array.from({ length: 24 }, (_, row) => {
      const line = Array.from({ length: 670 }, () => '.')
      if (row >= 21) line.fill('#')
      else line[669] = 'B'
      for (const [from, to] of [
        [90, 94],
        [190, 195],
        [290, 296],
        [390, 394],
        [490, 495],
        [590, 596],
      ]) {
        if (row >= 21)
          for (let col = from!; col <= to!; col++)
            line[col] = row === 21 ? ':' : '.'
      }
      if (row === 20) {
        line[2] = '@'
        for (const col of [102, 204, 305, 402, 504, 605]) line[col] = 'K'
        for (const col of [
          86, 88, 186, 188, 286, 288, 386, 388, 486, 488, 586, 588,
        ])
          line[col] = 'o'
        line[662] = 'G'
      }
      if (row === 17) {
        for (const start of [42, 142, 242, 342, 442, 542])
          for (let col = start; col <= start + 9; col++) line[col] = '='
      }
      if (row === 16) {
        for (const start of [45, 145, 245, 345, 445, 545])
          for (let col = start; col <= start + 5; col += 2) line[col] = 'o'
      }
      return line.join('')
    }),
  },
]

export function chapelCourse(code: string | undefined): StageDef | undefined {
  return CHAPEL_COURSES.find((course) => course.code === code)
}

export const BRASS_CHAPEL_CACHE: StageDef = {
  code: '3-c',
  name: 'Brass Chapel Cache',
  chapelCache: true,
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 48 }, () => '.')
    if (row >= 21) line.fill('#')
    if (row < 21) {
      line[0] = 'B'
      line[47] = 'B'
    }
    if (row === 20) {
      line[2] = '@'
      line[40] = 'G'
    }
    if (row === 19) for (let col = 9; col <= 15; col++) line[col] = '='
    if (row === 17) for (let col = 16; col <= 22; col++) line[col] = '='
    if (row === 15) for (let col = 23; col <= 30; col++) line[col] = '='
    if (row === 13) for (let col = 31; col <= 36; col++) line[col] = '='
    return line.join('')
  }),
}

export const COBALT_CHAPEL_CACHE: StageDef = {
  code: '4-c',
  name: 'Cobalt Chapel Cache',
  chapelCache: true,
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 48 }, () => '.')
    if (row >= 21) line.fill('#')
    if (row < 21) {
      line[0] = 'B'
      line[47] = 'B'
    }
    if (row === 20) {
      line[2] = '@'
      line[40] = 'G'
    }
    if (row === 16 || row === 17)
      for (const col of [10, 11, 12, 23, 24, 25, 35, 36, 37]) line[col] = 'B'
    if (row === 18) for (let col = 10; col <= 37; col++) line[col] = '='
    return line.join('')
  }),
}

export const ROSE_CHAPEL_CACHE: StageDef = {
  code: '6-c',
  name: 'Rose Chapel Cache',
  chapelCache: true,
  switchBlocks: [
    { chapel: '6-c', row: 21, from: 12, to: 17 },
    { chapel: '6-c', row: 21, from: 29, to: 34 },
  ],
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 48 }, () => '.')
    if (row >= 21) line.fill('#')
    if (row < 21) {
      line[0] = 'B'
      line[47] = 'B'
    }
    if (row === 20) {
      line[2] = '@'
      line[40] = 'G'
    }
    if (row >= 21)
      for (const start of [12, 29])
        for (let col = start; col < start + 6; col++)
          line[col] = row === 21 ? ':' : '.'
    if (row === 17)
      for (const start of [7, 24, 36])
        for (let col = start; col < start + 5; col++) line[col] = '='
    return line.join('')
  }),
}

export function chapelCacheCourse(
  code: string | undefined,
): StageDef | undefined {
  return [BRASS_CHAPEL_CACHE, COBALT_CHAPEL_CACHE, ROSE_CHAPEL_CACHE].find(
    (cache) => cache.code === code,
  )
}

/**
 * Tinker's Cottage (1-b, GEN2-WORLDS.md): Teo's old workshop, reached by the
 * Drip Parlour's secret exit. Three pipes stand on the workshop floor and hum;
 * their runs climb the back wall and turn off along it, one rising, one level
 * and one falling. Down on the mouth of the one running uphill wins a Tool
 * Roll vial. One pick per stock: the cottage refills each time a new World 1
 * course is cleared. It is a bonus room, not a course: it never counts toward
 * a world's stages, gears or secrets.
 */
export const TINKERS_COTTAGE_NODE_ID = '1-b'
/** The pipe mouths' columns; each pipe is two tiles tall on the floor. */
export const COTTAGE_PIPE_COLS = [8, 16, 24] as const
/** The top tile row of every cottage pipe (she stands on it to enter). */
export const COTTAGE_PIPE_TOP = 19
export type CottageRun = 'uphill' | 'level' | 'downhill'
const COTTAGE_RUN_ORDERS: readonly (readonly CottageRun[])[] = [
  ['level', 'uphill', 'downhill'],
  ['uphill', 'downhill', 'level'],
  ['downhill', 'level', 'uphill'],
  ['level', 'downhill', 'uphill'],
  ['downhill', 'uphill', 'level'],
  ['uphill', 'level', 'downhill'],
]
/** How the three pipes run for a stock, keyed by World 1 courses cleared. */
export function cottageRuns(stock: number): readonly CottageRun[] {
  const n = COTTAGE_RUN_ORDERS.length
  return COTTAGE_RUN_ORDERS[((stock % n) + n) % n]!
}
export const TINKERS_COTTAGE: StageDef = {
  code: TINKERS_COTTAGE_NODE_ID,
  name: "Tinker's Cottage",
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 32 }, () => '.')
    if (row >= 21) line.fill('#')
    else {
      line[0] = 'B'
      line[31] = 'B'
    }
    if (row === 20) line[3] = '@'
    if (row === 16)
      for (const start of [11, 19])
        for (let col = start; col < start + 3; col++) line[col] = '='
    return line.join('')
  }),
}

/**
 * Beekeeper's Cottage (3-b, GEN2-WORLDS.md): reached from Apricot Slope. Hive
 * vents in the cottage ceiling drop honey lanterns for one short round; she
 * holds a jar over her head and catches the ones she stands under, and the
 * rest splat harmlessly on the floorboards. Every five caught is a 1-up (up to
 * three), and a strong round adds a Spare Heart to the Tool Roll. Like
 * Tinker's Cottage it pays once per stock, refilled each time a new World 3
 * course is cleared, and it never counts toward a world's stages.
 */
export const BEEKEEPERS_COTTAGE_NODE_ID = '3-b'
/** The hive vents' centres (pixels), evenly spaced across the ceiling. */
export const HONEY_VENT_X = [5, 10, 15, 20, 25].map((col) => col * TILE)
/** The ceiling's underside, where lanterns leave the vents. */
export const HONEY_CEILING_Y = 8 * TILE
/** The floorboards' top, where a missed lantern splats. */
export const HONEY_FLOOR_Y = 21 * TILE
export const HONEY_ROUND_FRAMES = 1500
export const HONEY_FALL_SPEED = 1.5
export const HONEY_LIFE_EVERY = 5
export const HONEY_LIFE_CAP = 3
export const HONEY_STRONG = 16
export type HoneyLantern = { at: number; vent: number }
/**
 * When and from which vent each lantern drops, seeded by the stock so a
 * replay is identical. The beat tightens from 68 to 48 frames; a hop of two
 * vents only follows a long beat, so a walking catcher can reach every one.
 */
export function honeyLanterns(seed: number): readonly HoneyLantern[] {
  let state = (Math.imul(seed + 1, 2654435761) ^ 0x5bd1e995) >>> 0
  const roll = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const fall = Math.ceil((HONEY_FLOOR_Y - HONEY_CEILING_Y) / HONEY_FALL_SPEED)
  const last = HONEY_VENT_X.length - 1
  const out: HoneyLantern[] = []
  let at = 45
  let vent = 2
  while (at + fall <= HONEY_ROUND_FRAMES - 20) {
    out.push({ at, vent })
    const gap = Math.round(68 - (20 * at) / HONEY_ROUND_FRAMES)
    const step = gap >= 60 && roll() < 0.45 ? 2 : 1
    let dir = roll() < 0.5 ? -1 : 1
    if (vent + dir * step < 0 || vent + dir * step > last) dir = -dir
    vent = Math.max(0, Math.min(last, vent + dir * step))
    at += gap
  }
  return out
}
/** 1-ups for a round's catch: one per five, capped. */
export function honeyLives(caught: number): number {
  return Math.min(HONEY_LIFE_CAP, Math.floor(caught / HONEY_LIFE_EVERY))
}
export const BEEKEEPERS_COTTAGE: StageDef = {
  code: BEEKEEPERS_COTTAGE_NODE_ID,
  name: "Beekeeper's Cottage",
  gurgleWaits: true,
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 30 }, () => '.')
    if (row < 8 || row >= 21) line.fill('#')
    else {
      line[0] = 'B'
      line[29] = 'B'
    }
    if (row === 20) line[15] = '@'
    return line.join('')
  }),
}

/**
 * Kitemaker's Loft (5-b, GEN2-WORLDS.md): reached from Windmill Platform. She
 * holds a paper kite's ribbon for one short round while ribbon rings ride the
 * breeze in from the loft's open east doors; Up and Down reel the kite, and
 * the kite threads every ring it meets. A good round adds a Bellows Glider
 * vial to the Tool Roll and a strong one a Spare Heart too. Like the other
 * bonus rooms it pays once per stock, refilled each time a new World 5
 * course is cleared, and never counts toward a world's stages. After the
 * castle the repaired Admiral Gust keeps the loft and blows a gentler breeze.
 */
export const KITEMAKERS_LOFT_NODE_ID = '5-b'
/** The loft's ceiling underside and floorboards' top (pixels). */
export const KITE_CEILING_Y = 8 * TILE
export const KITE_FLOOR_Y = 21 * TILE
/** How high and how low she can reel the kite (its centre, pixels). */
export const KITE_TOP_Y = 9.5 * TILE
export const KITE_LOW_Y = 17 * TILE
/** Pixels a frame of Up or Down reels the kite. */
export const KITE_REEL = 1.5
/** The kite flies this far downwind (west) of her hand. */
export const KITE_TRAIL = 10
/** The heights the rings ride at (their centres, pixels), top to bottom. */
export const KITE_RING_Y = [10, 11.5, 13, 14.5, 16].map((row) => row * TILE)
/** Where rings come in at the open east doors and leave at the west wall. */
export const KITE_RING_START_X = 28.5 * TILE
export const KITE_RING_END_X = 1.5 * TILE
/** How far off a ring's centre the kite still threads it. */
export const KITE_RING_RADIUS = 10
/** The breeze that carries the rings, and Admiral Gust's gentler one. */
export const KITE_RING_SPEED = 1.25
export const KITE_HOST_SPEED = 1
export const KITE_ROUND_FRAMES = 1500
/** Rings for the Bellows Glider vial, and for a Spare Heart as well. */
export const KITE_GOOD = 8
export const KITE_STRONG = 16
export type KiteRing = { at: number; lane: number }
/**
 * When and at which height each ring comes in, seeded by the stock so a
 * replay is identical. The beat tightens from 60 to 44 frames; a hop of two
 * heights only follows a long beat, so a steady reel can meet every ring.
 */
export function kiteRings(seed: number): readonly KiteRing[] {
  let state = (Math.imul(seed + 7, 2246822519) ^ 0x27d4eb2f) >>> 0
  const roll = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const travel = Math.ceil(
    (KITE_RING_START_X - KITE_RING_END_X) / KITE_RING_SPEED,
  )
  const last = KITE_RING_Y.length - 1
  const out: KiteRing[] = []
  let at = 45
  let lane = 2
  while (at + travel <= KITE_ROUND_FRAMES - 20) {
    out.push({ at, lane })
    const gap = Math.round(60 - (16 * at) / KITE_ROUND_FRAMES)
    const step = gap >= 54 && roll() < 0.4 ? 2 : 1
    let dir = roll() < 0.5 ? -1 : 1
    if (lane + dir * step < 0 || lane + dir * step > last) dir = -dir
    lane = Math.max(0, Math.min(last, lane + dir * step))
    at += gap
  }
  return out
}
export const KITEMAKERS_LOFT: StageDef = {
  code: KITEMAKERS_LOFT_NODE_ID,
  name: "Kitemaker's Loft",
  gurgleWaits: true,
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 30 }, () => '.')
    if (row < 8 || row >= 21) line.fill('#')
    else {
      line[0] = 'B'
      line[29] = 'B'
    }
    if (row === 20) line[15] = '@'
    return line.join('')
  }),
}

export const HUSH_ROOM_WIDTH = 24
export const HUSH_FLOOR_ROW = 21
export const HUSH_CEILING_ROW = 8
export const HUSH_DOOR_OFFSETS = { left: 5, right: 18 } as const

export function hushRoomWidth(room: MazeRoom): number {
  return room.width ?? HUSH_ROOM_WIDTH
}

export function hushDoorOffset(room: MazeRoom, side: 'left' | 'right'): number {
  return side === 'left' ? HUSH_DOOR_OFFSETS.left : hushRoomWidth(room) - 6
}

/** A false door loops backwards; the last correct door is the normal exit. */
export function hushDestination(
  rooms: readonly MazeRoom[],
  room: number,
  side: 'left' | 'right',
  drip: 'left' | 'right' = rooms[room]!.drip,
): number | 'normal' {
  if (side !== drip) return Math.max(0, room - 1)
  return room + 1 === rooms.length ? 'normal' : room + 1
}

/** The drips' direction after she has crossed `crossed` of a room's flip lines. */
export function hushDrip(room: MazeRoom, crossed: number): 'left' | 'right' {
  if (crossed % 2 === 0) return room.drip
  return room.drip === 'left' ? 'right' : 'left'
}

/** Three long wings connect the attic to the final hallway. Each direction
 * cue changes along the way, and the furniture also obstructs inverted travel.
 */
export const DRIP_GALLERIES: readonly MazeRoom[] = [
  {
    name: 'Clock Gallery',
    col: 120,
    width: 400,
    entry: 12,
    drip: 'left',
    flips: [182],
    hops: [39, 76, 114, 158, 205, 243, 291, 334, 370],
  },
  {
    name: 'Mirror Gallery',
    col: 520,
    width: 400,
    entry: 388,
    drip: 'right',
    flips: [218],
    hops: [34, 79, 121, 159, 207, 246, 284, 327, 363],
  },
  {
    name: 'Rain Gallery',
    col: 920,
    width: 400,
    entry: 12,
    drip: 'right',
    flips: [125, 271],
    hops: [46, 88, 139, 177, 225, 266, 305, 349, 376],
  },
]

const DRIP_ROOMS: readonly MazeRoom[] = [
  { name: 'Entrance Hall', col: 0, drip: 'right' },
  { name: 'Music Room', col: 24, drip: 'left' },
  { name: 'Attic Passage', col: 48, drip: 'right' },
  ...DRIP_GALLERIES,
  // The test: rushing right flips the drips left; turning back flips them
  // right again, so she must read the ceiling at the door, not on arrival.
  { name: 'Final Hallway', col: 96, drip: 'right', flips: [15, 8] },
]

/** The looping parlour with its attic secret and sealed cellar. */
export const DRIP_PARLOUR: StageDef = {
  code: '1-h',
  name: 'The Drip Parlour',
  mazeRooms: DRIP_ROOMS,
  wildwater: {
    name: 'Upside Parlour',
    tap: { col: 12, row: HUSH_FLOOR_ROW },
    pearl: { col: 8, row: HUSH_CEILING_ROW + 1 },
    steps: [],
    ceilingLoop: true,
  },
  secretExit: { col: 66, row: 17 },
  stormPanel: { col: 63, top: 16, bottom: 17 },
  hushCellar: {
    entrance: 40,
    exit: 75,
    first: 72,
    last: 95,
    shades: [81, 88],
  },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line: string[] = Array.from({ length: 1320 }, (_, col) => {
      if (row >= HUSH_FLOOR_ROW || row === 7) return 'B'
      if (row < 8) return '.'
      if (col < 120)
        return col % HUSH_ROOM_WIDTH === 0 || col % HUSH_ROOM_WIDTH === 23
          ? 'B'
          : '.'
      const room = DRIP_GALLERIES.find(
        (wing) => col >= wing.col && col < wing.col + hushRoomWidth(wing),
      )!
      const local = col - room.col
      if (local === 0 || local === hushRoomWidth(room) - 1) return 'B'
      if (room.hops?.includes(local) && (row === 20 || row === 8)) return 'B'
      // Each piece of furniture has its own optional token balcony. Clock
      // shelves, mirror frames and rain gutters rise in different patterns.
      for (const hop of room.hops ?? []) {
        const shelf =
          room.name === 'Clock Gallery'
            ? 17
            : room.name === 'Mirror Gallery'
              ? 15
              : 16
        if (local >= hop + 5 && local <= hop + 11) {
          if (row === shelf) return '='
          if (row === shelf - 1 && (local - hop) % 3 === 2) return 'o'
        }
      }
      if (row === 20 && local > 20 && local < 380 && local % 13 === 0)
        return 'o'
      return '.'
    })
    if (row === 20) {
      line[12] = '@'
      line[36] = 'K'
      // The Music Room's tea urn: a valve she can wrench open as a tap.
      line[45] = 'v'
      line[81] = 'z'
      line[88] = 'z'
      line[91] = '*'
    }
    // A teacup formation hangs over the Music Room; opening the urn draws it.
    if (row === 16) line[33] = '('
    if (row === 17) line[31] = line[35] = '('
    if (row === HUSH_FLOOR_ROW) {
      line[40] = 'D'
      line[75] = 'E'
    }
    if (row === HUSH_CEILING_ROW) line[16] = 'B'
    if (row >= 18 && row <= 20) line[60] = '|'
    if (row === 18) for (let col = 61; col <= 68; col++) line[col] = '='
    if (row === 17) line[61] = '2'
    if (row === 16 || row === 17) line[63] = 'B'
    return line.join('')
  }),
}

/** Ticks for the chipped cup to reach a compact room's door after she enters. */
export const CIDER_GUIDE_CROSSING = 96
/** Ticks for the decoy to scramble a compact room's other door. */
export const CIDER_DECOY_CROSSING = 160
/** Ticks for the chipped cup's dip down the attic hatch on its detour. */
export const CIDER_HATCH_CROSSING = 60
/** Gallery speeds (px per tick): the guide outpaces her, the decoy trails. */
export const CIDER_GALLERY_SPEED = 3.6
export const CIDER_DECOY_SPEED = 2.2
/** The Test chase: the guide crosses each door this long after the last. */
export const CIDER_CHASE_CROSSING = 75
/** ...and the decoy scrambles the same door this long after the guide. */
export const CIDER_CHASE_LAG = 45

/** A long Cider House gallery and the furniture she must clear along it. */
export type CiderGallery = MazeRoom & {
  /** Barrel stacks: room-relative column and height in tiles. */
  barrels: readonly (readonly [number, 1 | 2 | 3])[]
  /** Open mash vats: room-relative first column and width in tiles. */
  vats?: readonly (readonly [number, number])[]
}

/**
 * Three sealed galleries between the still passage and the Test. Neither
 * door of a gallery leads on until the chipped cup flies its length and
 * through the far door, and the decoy chases her down the gallery to
 * scramble that door if she dawdles.
 */
export const CIDER_GALLERIES: readonly CiderGallery[] = [
  {
    name: 'Rack Cellar',
    col: 168,
    width: 350,
    entry: 12,
    drip: 'right',
    sealed: true,
    barrels: [
      [30, 1],
      [52, 2],
      [71, 1],
      [95, 2],
      [118, 1],
      [136, 1],
      [160, 2],
      [183, 1],
      [205, 2],
      [229, 1],
      [247, 2],
      [270, 1],
      [292, 2],
      [314, 1],
    ],
  },
  {
    name: 'Apple Loft',
    col: 518,
    width: 350,
    entry: 338,
    drip: 'left',
    sealed: true,
    barrels: [
      [320, 1],
      [298, 2],
      [279, 3],
      [255, 1],
      [236, 2],
      [212, 3],
      [190, 1],
      [171, 2],
      [148, 3],
      [126, 1],
      [104, 2],
      [83, 3],
      [60, 1],
      [38, 2],
    ],
  },
  {
    name: 'Press Gallery',
    col: 868,
    width: 350,
    entry: 12,
    drip: 'right',
    sealed: true,
    barrels: [
      [56, 1],
      [99, 2],
      [143, 1],
      [188, 2],
      [232, 1],
      [277, 2],
      [318, 1],
    ],
    vats: [
      [34, 2],
      [77, 3],
      [120, 2],
      [166, 3],
      [210, 2],
      [255, 3],
      [300, 2],
    ],
  },
]

/** The attic still: hatch, return pipe, mash vat, ladder, ledge and Gear. */
export const CIDER_ATTIC = {
  room: 3,
  hatch: 81,
  pipe: 147,
  vat: { from: 150, to: 152 },
  ladder: 155,
  ledge: { row: 17, from: 156, to: 163 },
  gear: { col: 159, row: 16 },
} as const

const CIDER_ROOMS: readonly MazeRoom[] = [
  { name: 'Orchard Vestibule', col: 0, drip: 'right' },
  { name: 'Fermentation Hall', col: 24, drip: 'left' },
  { name: 'Vat Room', col: 48, drip: 'right' },
  { name: 'Cider Still Passage', col: 72, drip: 'left' },
  ...CIDER_GALLERIES,
  // The Test: a six-door chase. The guide flies on without waiting and the
  // decoy dives through each door after it, scrambling it two rooms back.
  { name: 'Barrel Gallery', col: 96, drip: 'right', sealed: true, chase: true },
  {
    name: 'Pressing Parlour',
    col: 120,
    drip: 'left',
    sealed: true,
    chase: true,
  },
  { name: 'Cooperage', col: 1218, drip: 'left', sealed: true, chase: true },
  {
    name: 'Bottling Room',
    col: 1242,
    drip: 'right',
    sealed: true,
    chase: true,
  },
  {
    name: 'Corking Closet',
    col: 1266,
    drip: 'left',
    sealed: true,
    chase: true,
  },
  { name: 'Tasting Room', col: 1290, drip: 'right', sealed: true, chase: true },
]

function ciderCell(col: number, row: number): string {
  const room = CIDER_ROOMS.find(
    (each) => col >= each.col && col < each.col + hushRoomWidth(each),
  )
  const gallery = CIDER_GALLERIES.find((each) => each === room)
  const local = room ? col - room.col : -1
  const vat = gallery?.vats?.some(
    ([from, width]) => local >= from && local < from + width,
  )
  if (row >= HUSH_FLOOR_ROW) return vat && row <= 22 ? 'w' : 'B'
  if (row === 7) return 'B'
  if (row < HUSH_CEILING_ROW) return '.'
  if (!room)
    return col % HUSH_ROOM_WIDTH === 0 || col % HUSH_ROOM_WIDTH === 23
      ? 'B'
      : '.'
  if (local === 0 || local === hushRoomWidth(room) - 1) return 'B'
  if (!gallery) return '.'
  for (const [at, tall] of gallery.barrels) {
    if (local === at && row >= HUSH_FLOOR_ROW - tall) return 'B'
    // A rack above each tall stack: reached only from the stack's top.
    if (tall > 1 && local >= at - 2 && local <= at + 3) {
      const rack = HUSH_FLOOR_ROW - tall - 4
      if (row === rack) return '='
      if (row === rack - 1 && (local - at) % 2 !== 0) return 'o'
    }
  }
  const clear = (span: number) =>
    gallery.barrels.every(([at]) => Math.abs(local - at) > span) &&
    !(gallery.vats ?? []).some(
      ([from, width]) => local >= from - span && local < from + width + span,
    )
  if (row === 20 && local > 20 && local < hushRoomWidth(room) - 20)
    if (local % 17 === 0 && clear(2)) return 'o'
  return '.'
}

/**
 * Twelve fermenting rooms: four that teach the chipped guide, the sub-area
 * attic still behind its one detour, three long galleries and the six-door
 * chase Test before the normal exit. A checkpoint stands in the Vat Room.
 */
export const HOLLOW_CIDER_HOUSE: StageDef = {
  code: '3-h',
  name: 'Hollow Cider House',
  mazeRooms: CIDER_ROOMS,
  fermentDoors: true,
  ciderDetour: { room: CIDER_ATTIC.room, hatch: CIDER_ATTIC.hatch, ticks: 300 },
  wildwater: {
    name: 'Bubbling Over',
    tap: { col: 52, row: HUSH_FLOOR_ROW },
    pearl: { col: 66, row: 9 },
    steps: [],
    bubbling: { from: 49, to: 70, top: 16, bottom: 20, rise: 90 },
  },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line: string[] = Array.from({ length: 1314 }, (_, col) =>
      ciderCell(col, row),
    )
    if (row === 20) {
      line[12] = '@'
      line[60] = 'K'
      for (const col of [8, 31, 56, 80, 103, 127]) line[col] = 'o'
      for (const room of CIDER_ROOMS.slice(-4)) line[room.col + 9] = 'o'
    }
    if (row === HUSH_FLOOR_ROW) {
      line[CIDER_ATTIC.hatch] = 'D'
      for (let col = 145; col < 167; col++) line[col] = '#'
      line[CIDER_ATTIC.pipe] = 'E'
    }
    // The still's open mash vat: she jumps it on the way to the ladder.
    if (row === HUSH_FLOOR_ROW || row === 22)
      for (let col = CIDER_ATTIC.vat.from; col <= CIDER_ATTIC.vat.to; col++)
        line[col] = 'w'
    if (row >= CIDER_ATTIC.ledge.row && row <= 20)
      line[CIDER_ATTIC.ladder] = '|'
    if (row === CIDER_ATTIC.ledge.row)
      for (let col = CIDER_ATTIC.ledge.from; col <= CIDER_ATTIC.ledge.to; col++)
        line[col] = '='
    if (row === CIDER_ATTIC.gear.row) {
      line[157] = 'o'
      line[CIDER_ATTIC.gear.col] = '*'
      line[162] = 'o'
    }
    return line.join('')
  }),
}

export const LIGHTHOUSE_GALLERIES: readonly MazeRoom[] = [
  {
    name: 'Fresnel Workshop',
    col: 120,
    width: 340,
    entry: 12,
    drip: 'right',
    hops: [38, 65, 101, 129, 160, 198, 235, 269, 308],
  },
  {
    name: 'Stormwatch Passage',
    col: 460,
    width: 340,
    entry: 328,
    drip: 'left',
    hops: [31, 67, 88, 122, 157, 192, 226, 251, 291, 317],
  },
]

const LIGHTHOUSE_ROOMS: readonly MazeRoom[] = [
  { name: 'Breakwater Vestibule', col: 0, drip: 'right' },
  { name: "Keeper's Study", col: 24, drip: 'left' },
  { name: 'Spiral Stair Chamber', col: 48, drip: 'right' },
  ...LIGHTHOUSE_GALLERIES,
  { name: 'Lantern Gallery', col: 72, drip: 'left' },
]

export const LIGHTHOUSE_LENS_OFFSET = 15

/** The lighthouse beam initially illuminates the way back, not onward. */
export const LIGHTHOUSE_HUSH: StageDef = {
  code: '2-h',
  name: 'The Lighthouse Hush',
  mazeRooms: LIGHTHOUSE_ROOMS,
  wildwater: {
    name: 'Lamp Out',
    tap: { col: 102, row: HUSH_FLOOR_ROW },
    pearl: { col: 113, row: 15 },
    steps: [],
    lampOut: {
      shades: [
        { col: 115, row: HUSH_FLOOR_ROW },
        { col: 117, row: HUSH_FLOOR_ROW },
      ],
    },
  },
  hushCellar: { entrance: 64, exit: 100, first: 96, last: 119, shades: [] },
  lighthouseLens: true,
  gurgleWaits: true,
  // Secret (⇢ sky-1): the third turn of the Lantern Gallery's beam unseals
  // the roof hatch; the rungs climb past the lamp onto the outside gallery,
  // where the Bypass Valve in the lens housing waits.
  lighthouseHatch: { room: 5, col: 92, row: 7, turns: 3 },
  // Two steps of solid light lead to the elevated normal exit. Each turn
  // lights them for two seconds; the roof secret remains a separate route.
  lighthouseStair: {
    room: 5,
    ticks: 120,
    steps: [
      { row: 18, from: 80, to: 83 },
      { row: 15, from: 76, to: 79 },
    ],
  },
  secretExit: { col: 85, row: 6 },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line: string[] = Array.from({ length: 800 }, (_, col) => {
      if (row >= HUSH_FLOOR_ROW || row === 7) return 'B'
      if (row < HUSH_CEILING_ROW) return '.'
      if (col < 120)
        return col % HUSH_ROOM_WIDTH === 0 || col % HUSH_ROOM_WIDTH === 23
          ? 'B'
          : '.'
      const room = LIGHTHOUSE_GALLERIES.find(
        (gallery) =>
          col >= gallery.col && col < gallery.col + hushRoomWidth(gallery),
      )!
      const local = col - room.col
      if (local === 0 || local === hushRoomWidth(room) - 1) return 'B'
      if (room.hops?.includes(local) && row === 20) return 'B'
      for (const hop of room.hops ?? []) {
        const shelf = room.drip === 'right' ? 17 : 15
        if (local >= hop + 5 && local <= hop + 10) {
          if (row === shelf) return '='
          if (row === shelf - 1 && (local - hop) % 3 === 2) return 'o'
        }
      }
      if (row === 20 && local > 20 && local < 320 && local % 17 === 0)
        return 'o'
      return '.'
    })
    if (row === 20) {
      line[12] = '@'
      line[10] = '2'
      line[36] = 'K'
      line[34] = '2'
      line[58] = '2'
      line[82] = '2'
      for (const col of [8, 31, 54, 79]) line[col] = 'o'
    }
    // An optional oil cellar below the spiral stair's service hatch.
    if (row === HUSH_FLOOR_ROW) {
      line[64] = 'D'
      line[100] = 'E'
    }
    if (row >= 15 && row <= 20) line[108] = '|'
    if (row === 15) for (let col = 109; col <= 115; col++) line[col] = '='
    if (row === 14) {
      line[110] = 'o'
      line[112] = '*'
      line[114] = 'o'
    }
    // The Lantern Gallery's service rungs end at the sealed roof hatch.
    if (row >= HUSH_CEILING_ROW && row <= 20) line[92] = '|'
    // The outside gallery: a railed walk on the lantern roof.
    if (row === 6) {
      line[80] = line[95] = 'B'
      line[88] = line[90] = 'o'
    }
    return line.join('')
  }),
}

/**
 * The Becalmed Inn (5-h, GEN2-WORLDS.md): a Hush House on Cloudrail Commons
 * where no wind blows indoors. The Sailwing she finds in the Taproom is dead
 * weight anywhere but inside an open window's draught, and the weathervanes
 * over each room's doors point the true route only while one of its windows
 * is open; a pulled window stays open a few seconds, then slams shut in the
 * still air. The Stair Hall's trapdoor pipe climbs into the bell tower (the
 * sub-area). Stairwell gaps in the Guest Corridor and the Dining Room are
 * crossed only on a window's draught, and the corridor's high window carries
 * a glider from the wardrobe over to the linen loft and its Gear. The Dining
 * Room holds the mid checkpoint and the Storm Indoors tap, whose flying
 * furniture climbs to the Pearl. The Test is the window relay: one cord opens
 * four windows whose draughts carry her across four rooms over the open
 * stairwell on one glide, to the normal exit (the only exit).
 */
export const BECALMED_INN_NODE_ID = '5-h'
/** Ticks a pulled window stays open, and the relay cord's longer breath. */
export const INN_WINDOW_TICKS = 420
export const INN_RELAY_TICKS = 480
const INN_BOOT_ROOM = 48
const INN_CORRIDOR = 72
const INN_CORRIDOR_WIDTH = 620
const INN_DINING = INN_CORRIDOR + INN_CORRIDOR_WIDTH
const INN_DINING_WIDTH = 580
const INN_PANTRY = INN_DINING + INN_DINING_WIDTH
const INN_RELAY = INN_PANTRY + 24
const INN_RELAY_WIDTH = 96
const INN_TOWER = INN_RELAY + INN_RELAY_WIDTH

export const INN_ROOMS: readonly MazeRoom[] = [
  { name: 'Taproom', col: 0, drip: 'right' },
  { name: 'Stair Hall', col: 24, drip: 'left' },
  { name: 'Boot Room', col: INN_BOOT_ROOM, drip: 'right' },
  {
    name: 'Guest Corridor',
    col: INN_CORRIDOR,
    width: INN_CORRIDOR_WIDTH,
    entry: 12,
    drip: 'right',
  },
  {
    name: 'Dining Room',
    col: INN_DINING,
    width: INN_DINING_WIDTH,
    entry: INN_DINING_WIDTH - 12,
    drip: 'left',
  },
  { name: 'Pantry', col: INN_PANTRY, drip: 'left' },
  {
    name: 'Window Relay',
    col: INN_RELAY,
    width: INN_RELAY_WIDTH,
    entry: 12,
    drip: 'right',
  },
]

/** Every authored place in the inn, in absolute tile columns and rows. */
export const INN = {
  rooms: {
    taproom: 0,
    stairHall: 1,
    bootRoom: 2,
    corridor: 3,
    dining: 4,
    pantry: 5,
    relay: 6,
  },
  start: 12,
  /** Bellows Glider pickups on the floor: the Taproom's, and one by the checkpoint. */
  gliders: [9, INN_DINING + 558],
  /** The Stair Hall trapdoor pipe up to the bell tower. */
  bellPipe: 24 + 9,
  /** Stairwell gaps are this many columns wide; a draught crosses each. */
  gap: 13,
  corridor: {
    /** First column of each stairwell gap; each window blows east. */
    bays: [44, 120, 300, 380, 460, 540].map((local) => INN_CORRIDOR + local),
    hops: [
      24, 84, 100, 150, 170, 230, 250, 270, 340, 356, 420, 436, 500, 516, 570,
      586, 600,
    ].map((local) => INN_CORRIDOR + local),
  },
  /**
   * The Gear: a dresser and a chest either side of a wardrobe she climbs
   * (from either side), a high window over it and the linen loft.
   */
  loft: {
    dresser: { from: INN_CORRIDOR + 196, to: INN_CORRIDOR + 197, top: 18 },
    wardrobe: { from: INN_CORRIDOR + 198, to: INN_CORRIDOR + 199, top: 15 },
    chest: { from: INN_CORRIDOR + 200, to: INN_CORRIDOR + 201, top: 18 },
    shelf: { row: 12, from: INN_CORRIDOR + 211, to: INN_CORRIDOR + 216 },
    gear: { col: INN_CORRIDOR + 214, row: 11 },
  },
  dining: {
    checkpoint: INN_DINING + 564,
    /** First column of each stairwell gap; each window blows west. */
    bays: [480, 400, 220, 140, 60].map((local) => INN_DINING + local),
    /**
     * The long stairwell: twice a bay's width, two windows on one cord, a
     * small rehearsal for the relay.
     */
    stairwell: {
      from: INN_DINING + 288,
      to: INN_DINING + 313,
      latch: INN_DINING + 316,
    },
    hops: [
      520, 506, 460, 446, 380, 366, 350, 270, 256, 200, 186, 120, 104, 40, 24,
    ].map((local) => INN_DINING + local),
    tap: INN_DINING + 554,
    pearl: { col: INN_DINING + 537, row: 9 },
  },
  relay: {
    latch: INN_RELAY + 9,
    step: { row: 18, from: INN_RELAY + 12, to: INN_RELAY + 14 },
    ledge: { row: 16, from: INN_RELAY + 15, to: INN_RELAY + 21 },
    /** Partition walls between the four rooms; each has an open window. */
    partitions: [INN_RELAY + 24, INN_RELAY + 48, INN_RELAY + 72],
    hole: { top: 9, bottom: 15 },
    /** The open stairwell under the two middle rooms. */
    pits: [
      { from: INN_RELAY + 25, to: INN_RELAY + 47 },
      { from: INN_RELAY + 49, to: INN_RELAY + 71 },
    ],
    names: ['Coat Room', 'Snug', 'Card Room', 'Landing'],
  },
  /** The bell tower: a sealed room set beside the inn, reached by pipe. */
  tower: {
    left: INN_TOWER,
    width: 16,
    top: 1,
    floor: 20,
    exit: INN_TOWER + 3,
    ladder: { col: INN_TOWER + 12, top: 7 },
    ledges: [
      { row: 16, from: INN_TOWER + 3, to: INN_TOWER + 8 },
      { row: 12, from: INN_TOWER + 5, to: INN_TOWER + 10 },
      { row: 7, from: INN_TOWER + 3, to: INN_TOWER + 11 },
    ],
    heart: { col: INN_TOWER + 9, row: 6 },
    bell: { col: INN_TOWER + 7, row: 3 },
  },
} as const

/** The inn's windows: one per compact room, the bays, the loft and the relay. */
function becalmedInnWindows(): InnWindow[] {
  const room = (col: number, latch: number, push: 1 | -1): InnWindow => ({
    col,
    row: 11,
    latch,
    latchRow: HUSH_FLOOR_ROW,
    ticks: INN_WINDOW_TICKS,
    draught: { from: latch - 6, to: latch + 6, top: 12, bottom: 17, push },
  })
  const corridorEnd = INN_CORRIDOR + INN_CORRIDOR_WIDTH
  const diningEnd = INN_DINING + INN_DINING_WIDTH
  const { loft, relay, gap } = INN
  const { stairwell } = INN.dining
  return [
    room(15, 15, 1),
    room(24 + 14, 24 + 14, -1),
    room(INN_BOOT_ROOM + 15, INN_BOOT_ROOM + 15, 1),
    room(INN_CORRIDOR + 9, INN_CORRIDOR + 9, 1),
    ...INN.corridor.bays.map((bay): InnWindow => ({
      col: bay - 3,
      row: 13,
      latch: bay - 3,
      latchRow: HUSH_FLOOR_ROW,
      ticks: INN_WINDOW_TICKS,
      draught: {
        from: bay - 3,
        to: bay + gap + 1,
        top: 14,
        bottom: 20,
        push: 1,
      },
    })),
    {
      col: loft.wardrobe.from,
      row: 9,
      latch: loft.wardrobe.from,
      latchRow: loft.wardrobe.top,
      ticks: INN_WINDOW_TICKS,
      draught: {
        from: loft.wardrobe.from,
        to: loft.shelf.to,
        top: 8,
        bottom: 14,
        push: 1,
      },
    },
    room(corridorEnd - 10, corridorEnd - 10, 1),
    room(diningEnd - 11, diningEnd - 11, -1),
    ...INN.dining.bays.map((bay): InnWindow => ({
      col: bay + gap + 1,
      row: 13,
      latch: bay + gap + 2,
      latchRow: HUSH_FLOOR_ROW,
      ticks: INN_WINDOW_TICKS,
      draught: {
        from: bay - 2,
        to: bay + gap + 2,
        top: 14,
        bottom: 20,
        push: -1,
      },
    })),
    ...[
      {
        col: stairwell.latch - 1,
        from: stairwell.to - 12,
        to: stairwell.latch,
      },
      {
        col: stairwell.from + 12,
        from: stairwell.from - 2,
        to: stairwell.to - 13,
      },
    ].map(({ col, from, to }): InnWindow => ({
      col,
      row: 13,
      latch: stairwell.latch,
      latchRow: HUSH_FLOOR_ROW,
      ticks: INN_WINDOW_TICKS,
      draught: { from, to, top: 14, bottom: 20, push: -1 },
    })),
    room(INN_DINING + 9, INN_DINING + 9, -1),
    room(INN_PANTRY + 8, INN_PANTRY + 8, -1),
    ...[
      { col: INN_RELAY + 17, from: relay.ledge.from, to: relay.partitions[0] },
      {
        col: INN_RELAY + 35,
        from: relay.pits[0].from,
        to: relay.partitions[1],
      },
      {
        col: INN_RELAY + 59,
        from: relay.pits[1].from,
        to: relay.partitions[2],
      },
      {
        col: INN_RELAY + 77,
        from: relay.partitions[2] + 1,
        to: INN_RELAY + 80,
      },
    ].map(({ col, from, to }): InnWindow => ({
      col,
      row: 10,
      latch: relay.latch,
      latchRow: HUSH_FLOOR_ROW,
      ticks: INN_RELAY_TICKS,
      draught: {
        from,
        to,
        top: relay.hole.top,
        bottom: relay.hole.bottom,
        push: 1,
      },
    })),
  ]
}

function innTowerCell(local: number, row: number): string {
  const tower = INN.tower
  const col = tower.left + local
  if (row < tower.top) return '.'
  if (row === tower.top || row > tower.floor) return 'B'
  if (local === 0 || local === tower.width - 1) return 'B'
  if (row === tower.floor) return col === tower.exit ? 'E' : '#'
  if (col === tower.ladder.col && row >= tower.ladder.top) return '|'
  for (const ledge of tower.ledges)
    if (row === ledge.row && col >= ledge.from && col <= ledge.to) return '='
  if (row === tower.heart.row && col === tower.heart.col) return '+'
  for (const ledge of tower.ledges)
    if (
      row === ledge.row - 1 &&
      col > ledge.from &&
      col < ledge.to &&
      (col - ledge.from) % 2 === 1
    )
      return 'o'
  return '.'
}

function becalmedInnCell(col: number, row: number): string {
  if (col >= INN.tower.left) return innTowerCell(col - INN.tower.left, row)
  const { relay, loft, gap } = INN
  const bays = [...INN.corridor.bays, ...INN.dining.bays]
  const pit =
    bays.some((bay) => col >= bay && col < bay + gap) ||
    (col >= INN.dining.stairwell.from && col <= INN.dining.stairwell.to) ||
    relay.pits.some((span) => col >= span.from && col <= span.to)
  if (row >= HUSH_FLOOR_ROW) return pit ? '.' : 'B'
  if (row === 7) return 'B'
  if (row < HUSH_CEILING_ROW) return '.'
  const room = INN_ROOMS.find(
    (each) => col >= each.col && col < each.col + hushRoomWidth(each),
  )!
  const local = col - room.col
  if (local === 0 || local === hushRoomWidth(room) - 1) return 'B'
  if (
    (relay.partitions as readonly number[]).includes(col) &&
    (row < relay.hole.top || row > relay.hole.bottom)
  )
    return 'B'
  const hops: readonly number[] = [...INN.corridor.hops, ...INN.dining.hops]
  if (row === 20 && hops.includes(col)) return 'B'
  for (const stack of [loft.dresser, loft.wardrobe, loft.chest])
    if (col >= stack.from && col <= stack.to && row >= stack.top) return 'B'
  for (const ledge of [loft.shelf, relay.step, relay.ledge])
    if (row === ledge.row && col >= ledge.from && col <= ledge.to) return '='
  if (row === loft.gear.row && col === loft.gear.col) return '*'
  if (
    row === loft.shelf.row - 1 &&
    (col === loft.shelf.from + 1 || col === loft.shelf.to)
  )
    return 'o'
  // The relay's glide line: tokens through the middle of each room.
  if (
    row === 12 &&
    relay.pits.some((span) => col > span.from && col < span.to) &&
    (col - INN_RELAY) % 6 === 0
  )
    return 'o'
  // A token on either side of each hop.
  if (row === 19 && hops.some((hop) => Math.abs(hop - col) === 2)) return 'o'
  return '.'
}

/** Seven Hush House rooms and the bell tower beside them. */
export const BECALMED_INN: StageDef = {
  code: BECALMED_INN_NODE_ID,
  name: 'The Becalmed Inn',
  mazeRooms: INN_ROOMS,
  innWindows: becalmedInnWindows(),
  gurgleWaits: true,
  wildwater: {
    name: 'Storm Indoors',
    tap: { col: INN.dining.tap, row: HUSH_FLOOR_ROW },
    pearl: { ...INN.dining.pearl },
    steps: [],
    stormIndoors: {
      furniture: [
        {
          kind: 'chair',
          w: 2,
          from: { col: INN_DINING + 547, row: 18 },
          to: { col: INN_DINING + 547, row: 16 },
          travel: 60,
          dwell: 40,
          phase: 0,
        },
        {
          kind: 'table',
          w: 3,
          from: { col: INN_DINING + 540, row: 15 },
          to: { col: INN_DINING + 540, row: 13 },
          travel: 70,
          dwell: 40,
          phase: 25,
        },
        {
          kind: 'dresser',
          w: 2,
          from: { col: INN_DINING + 536, row: 12 },
          to: { col: INN_DINING + 536, row: 10 },
          travel: 60,
          dwell: 40,
          phase: 50,
        },
      ],
    },
  },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line: string[] = Array.from({ length: INN_TOWER + 16 }, (_, col) =>
      becalmedInnCell(col, row),
    )
    if (row === 20) {
      line[INN.start] = '@'
      for (const col of INN.gliders) line[col] = '7'
      line[INN.dining.checkpoint] = 'K'
      for (const col of [7, 20, 27, 44]) line[col] = 'o'
    }
    if (row === HUSH_FLOOR_ROW) line[INN.bellPipe] = 'D'
    return line.join('')
  }),
}

// --- 6-h Hall of Hums (conductor save-the-plumber t-068) ---------------------

/**
 * Hall of Hums (6-h, GEN2-WORLDS.md): a Hush House under the Crystal
 * Underworks where every door hums a pitch. In each room a chipped haunt sings
 * one note and a plain haunt another; the door that answers the chipped
 * haunt's note leads on, the other loops back a room. Quiet floors run through
 * the long rooms: stepping upright or landing on one wakes the wallpaper shades
 * asleep over it, who drift after her until she leaves the room, so she
 * crouch-walks across. A floor pipe in the Wallpaper Gallery climbs into the
 * whispering gallery (the sub-area): the Bottled Storm on its floor, the Gear
 * on its upper ring. The Organ Alcove holds the mid checkpoint, the Hush
 * Breaks tap and, at the far end of the organ loft, the Pearl. In the Listening Room the left
 * wall gives no echo when the haunts sing; a Bottled Storm gust breaks it open
 * on the Bypass Valve, the secret exit up to sky-4. The Test is three rooms:
 * the Score Room's chipped haunt sings a three-note phrase, each room's
 * forward door hums the next note of it, and a shade stalks her throughout.
 */
export const HALL_OF_HUMS_NODE_ID = '6-h'

/** The five pitches the hall's doors hum and its haunts sing. */
export const HUM_NOTES = [
  { name: 'DO', freq: 262, color: '#ff7a7a' },
  { name: 'RE', freq: 294, color: '#ffb35c' },
  { name: 'MI', freq: 330, color: '#ffe66d' },
  { name: 'SOL', freq: 392, color: '#7be08f' },
  { name: 'LA', freq: 440, color: '#7cc8ff' },
] as const

/**
 * A Hall of Hums (StageDef.humHall). `hums[i]` belongs to maze room `i`: its
 * forward door (the room's `drip` side) hums `sing`, the note its chipped
 * haunt sings, and its back door hums `decoy`, the note its plain haunt
 * sings. The Test rooms carry no haunts of their own: the first one's chipped
 * haunt sings all three Test rooms' `sing` notes in order. Walking upright or
 * landing on a quiet floor (inclusive columns) wakes the shades sleeping over
 * it; `shades` are their resting cells on the wallpaper. `silentRoom` is the
 * room whose left wall, the storm panel, gives no echo.
 */
export type HumHall = {
  hums: readonly { sing: number; decoy: number }[]
  test: readonly [number, number, number]
  quietFloors: readonly { from: number; to: number }[]
  shades: readonly { col: number; row: number }[]
  silentRoom: number
}

const HUM_WALLPAPER = 48
const HUM_WALLPAPER_WIDTH = 360
const HUM_ORGAN = HUM_WALLPAPER + HUM_WALLPAPER_WIDTH
const HUM_ORGAN_WIDTH = 200
const HUM_LISTENING = HUM_ORGAN + HUM_ORGAN_WIDTH
const HUM_PORTRAITS = HUM_LISTENING + HUSH_ROOM_WIDTH
const HUM_PORTRAITS_WIDTH = 360
const HUM_ANTECHAMBER = HUM_PORTRAITS + HUM_PORTRAITS_WIDTH
const HUM_TEST = HUM_ANTECHAMBER + HUSH_ROOM_WIDTH
const HUM_WHISPER = HUM_TEST + 3 * HUSH_ROOM_WIDTH

export const HUM_ROOMS: readonly MazeRoom[] = [
  { name: 'Foyer', col: 0, drip: 'right' },
  { name: 'Tuning Parlour', col: 24, drip: 'left' },
  {
    name: 'Wallpaper Gallery',
    col: HUM_WALLPAPER,
    width: HUM_WALLPAPER_WIDTH,
    entry: 12,
    drip: 'right',
  },
  {
    name: 'Organ Alcove',
    col: HUM_ORGAN,
    width: HUM_ORGAN_WIDTH,
    entry: HUM_ORGAN_WIDTH - 12,
    drip: 'left',
  },
  { name: 'Listening Room', col: HUM_LISTENING, drip: 'right' },
  {
    name: 'Portrait Gallery',
    col: HUM_PORTRAITS,
    width: HUM_PORTRAITS_WIDTH,
    entry: HUM_PORTRAITS_WIDTH - 12,
    drip: 'left',
  },
  { name: 'Antechamber', col: HUM_ANTECHAMBER, drip: 'left' },
  { name: 'Score Room', col: HUM_TEST, drip: 'right' },
  { name: 'Coda Room', col: HUM_TEST + 24, drip: 'right' },
  { name: 'Cadence Room', col: HUM_TEST + 48, drip: 'left' },
]

const humSpans = (
  base: number,
  spans: readonly (readonly [number, number])[],
) => spans.map(([from, to]) => ({ from: base + from, to: base + to }))

/** Every authored place in the hall, in absolute tile columns and rows. */
export const HUM = {
  rooms: {
    foyer: 0,
    parlour: 1,
    wallpaper: 2,
    organ: 3,
    listening: 4,
    portraits: 5,
    antechamber: 6,
    score: 7,
    coda: 8,
    cadence: 9,
  },
  start: 12,
  /** The Tuning Parlour's quiet floor, the first, under one sleeping shade. */
  parlour: { quiet: humSpans(24, [[7, 17]]) },
  wallpaper: {
    quiet: humSpans(HUM_WALLPAPER, [
      [40, 70],
      [100, 134],
      [170, 200],
      [236, 270],
      [316, 344],
    ]),
    /** Side tables she hops on the plain boards between the quiet floors. */
    hops: [24, 84, 150, 216].map((local) => HUM_WALLPAPER + local),
    /** A landing stair, up three steps and down again, four columns a step. */
    stair: { from: HUM_WALLPAPER + 284, heights: [1, 2, 3, 2, 1] },
    /** The floor pipe up into the whispering gallery. */
    pipe: HUM_WALLPAPER + 90,
  },
  organ: {
    checkpoint: HUM_ORGAN + 182,
    tap: HUM_ORGAN + 125,
    quiet: humSpans(HUM_ORGAN, [
      [130, 160],
      [20, 50],
    ]),
    hops: [170].map((local) => HUM_ORGAN + local),
    /** Organ pipes, two columns wide, stepping up to the loft and down again. */
    pipes: [
      [118, 2],
      [113, 4],
      [108, 6],
      [103, 8],
      [97, 6],
      [92, 4],
      [87, 2],
    ].map(([local, height]) => ({ col: HUM_ORGAN + local!, height: height! })),
    loft: { row: 10, from: HUM_ORGAN + 86, to: HUM_ORGAN + 101 },
    pearl: { col: HUM_ORGAN + 87, row: 10 },
    /** Hush Breaks: shades rise out of the alcove's wallpaper behind her. */
    chasers: [
      { col: HUM_ORGAN + 178, row: 14 },
      { col: HUM_ORGAN + 190, row: 11 },
      { col: HUM_ORGAN + 166, row: 10 },
    ],
  },
  listening: {
    /** The silent wall: solid to the ceiling, its foot the storm panel. */
    wall: HUM_LISTENING + 3,
    panel: { top: 19, bottom: 20 },
    valve: HUM_LISTENING + 2,
  },
  portraits: {
    /** Portraits hung to knee height: she crawls under each. */
    frames: humSpans(HUM_PORTRAITS, [
      [320, 332],
      [240, 254],
      [160, 172],
      [80, 92],
    ]),
    quiet: humSpans(HUM_PORTRAITS, [
      [268, 302],
      [190, 225],
      [104, 140],
      [20, 50],
    ]),
    hops: [340, 311, 150, 60].map((local) => HUM_PORTRAITS + local),
  },
  /** The whispering gallery: a sealed dome beside the hall, reached by pipe. */
  whisper: {
    left: HUM_WHISPER,
    width: 20,
    top: 1,
    floor: 20,
    exit: HUM_WHISPER + 3,
    storm: HUM_WHISPER + 9,
    ladder: { col: HUM_WHISPER + 15, top: 8 },
    ledges: [
      { row: 16, from: HUM_WHISPER + 3, to: HUM_WHISPER + 9 },
      { row: 12, from: HUM_WHISPER + 5, to: HUM_WHISPER + 12 },
      { row: 8, from: HUM_WHISPER + 3, to: HUM_WHISPER + 14 },
    ],
    heart: { col: HUM_WHISPER + 11, row: 11 },
    gear: { col: HUM_WHISPER + 4, row: 7 },
  },
} as const

const HUM_QUIET = [
  ...HUM.parlour.quiet,
  ...HUM.wallpaper.quiet,
  ...HUM.organ.quiet,
  ...HUM.portraits.quiet,
]
const HUM_HOPS: readonly number[] = [
  ...HUM.wallpaper.hops,
  ...HUM.organ.hops,
  ...HUM.portraits.hops,
]

/** Two shades sleep over each long quiet floor, one over the parlour's. */
function humShades(): { col: number; row: number }[] {
  return HUM_QUIET.flatMap((span, i) =>
    span.to - span.from < 20
      ? [{ col: Math.round((span.from + span.to) / 2), row: 16 }]
      : [
          { col: span.from + 8, row: 16 + (i % 2) },
          { col: span.to - 8, row: 17 - (i % 2) },
        ],
  )
}

function humWhisperCell(local: number, row: number): string {
  const dome = HUM.whisper
  const col = dome.left + local
  if (row < dome.top) return '.'
  if (row === dome.top || row > dome.floor) return 'B'
  if (local === 0 || local === dome.width - 1) return 'B'
  if (row === dome.floor) return col === dome.exit ? 'E' : '#'
  if (col === dome.ladder.col && row >= dome.ladder.top) return '|'
  for (const ledge of dome.ledges)
    if (row === ledge.row && col >= ledge.from && col <= ledge.to) return '='
  if (row === dome.heart.row && col === dome.heart.col) return '+'
  if (row === dome.gear.row && col === dome.gear.col) return '*'
  if (row === dome.floor - 1 && col === dome.storm) return '2'
  for (const ledge of dome.ledges)
    if (
      row === ledge.row - 1 &&
      col > ledge.from + 1 &&
      col < ledge.to &&
      (col - ledge.from) % 3 === 0
    )
      return 'o'
  return '.'
}

function hallOfHumsCell(col: number, row: number): string {
  if (col >= HUM.whisper.left)
    return humWhisperCell(col - HUM.whisper.left, row)
  if (row >= HUSH_FLOOR_ROW || row === 7) return 'B'
  if (row < HUSH_CEILING_ROW) return '.'
  const room = HUM_ROOMS.find(
    (each) => col >= each.col && col < each.col + hushRoomWidth(each),
  )!
  const local = col - room.col
  if (local === 0 || local === hushRoomWidth(room) - 1) return 'B'
  if (col === HUM.listening.wall) return 'B'
  for (const frame of HUM.portraits.frames)
    if (col >= frame.from && col <= frame.to && row < 20) return 'B'
  if (row === 20 && HUM_HOPS.includes(col)) return 'B'
  const { stair } = HUM.wallpaper
  const step = Math.floor((col - stair.from) / 4)
  const rise = col >= stair.from ? stair.heights[step] : undefined
  if (rise && row >= HUSH_FLOOR_ROW - rise) return 'B'
  if (rise && row === HUSH_FLOOR_ROW - rise - 1 && (col - stair.from) % 4 === 1)
    return 'o'
  for (const pipe of HUM.organ.pipes)
    if (
      col >= pipe.col &&
      col <= pipe.col + 1 &&
      row >= HUSH_FLOOR_ROW - pipe.height
    )
      return 'B'
  const { loft } = HUM.organ
  if (row === loft.row && col >= loft.from && col <= loft.to) return '='
  // Tokens: on each organ pipe, along the loft, beside each hop, and in a
  // line across each quiet floor that a crouch-walk gathers.
  for (const pipe of HUM.organ.pipes)
    if (col === pipe.col && row === HUSH_FLOOR_ROW - pipe.height - 1) return 'o'
  if (
    row === loft.row - 1 &&
    col > loft.from + 3 &&
    col < loft.to &&
    (col - loft.from) % 4 === 0
  )
    return 'o'
  if (row === 19 && HUM_HOPS.some((hop) => Math.abs(hop - col) === 2))
    return 'o'
  if (
    row === 20 &&
    HUM_QUIET.some(
      (span) =>
        col > span.from + 1 && col < span.to - 1 && (col - span.from) % 6 === 3,
    )
  )
    return 'o'
  return '.'
}

/** Ten humming rooms, the whispering gallery beside them. */
export const HALL_OF_HUMS: StageDef = {
  code: HALL_OF_HUMS_NODE_ID,
  name: 'Hall of Hums',
  mazeRooms: HUM_ROOMS,
  gurgleWaits: true,
  humHall: {
    hums: [
      { sing: 2, decoy: 0 },
      { sing: 4, decoy: 1 },
      { sing: 0, decoy: 3 },
      { sing: 3, decoy: 2 },
      { sing: 1, decoy: 4 },
      { sing: 2, decoy: 4 },
      { sing: 3, decoy: 0 },
      // The Test phrase is LA, DO, MI; each back door hums another of its notes.
      { sing: 4, decoy: 2 },
      { sing: 0, decoy: 4 },
      { sing: 2, decoy: 0 },
    ],
    test: [HUM.rooms.score, HUM.rooms.coda, HUM.rooms.cadence],
    quietFloors: HUM_QUIET,
    shades: humShades(),
    silentRoom: HUM.rooms.listening,
  },
  secretExit: { col: HUM.listening.valve, row: 20 },
  stormPanel: {
    col: HUM.listening.wall,
    top: HUM.listening.panel.top,
    bottom: HUM.listening.panel.bottom,
  },
  wildwater: {
    name: 'Hush Breaks',
    tap: { col: HUM.organ.tap, row: HUSH_FLOOR_ROW },
    pearl: { ...HUM.organ.pearl },
    steps: [],
    hushBreaks: { chasers: HUM.organ.chasers.map((cell) => ({ ...cell })) },
  },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line: string[] = Array.from(
      { length: HUM.whisper.left + HUM.whisper.width },
      (_, col) => hallOfHumsCell(col, row),
    )
    if (row === 20) {
      line[HUM.start] = '@'
      line[HUM.organ.checkpoint] = 'K'
      for (const col of [7, 17, 31, 41]) line[col] = 'o'
    }
    if (row === HUSH_FLOOR_ROW) line[HUM.wallpaper.pipe] = 'D'
    return line.join('')
  }),
}

// 7-h is a separate node-bound Hush House, not the Gen-1 Bazaar course.
// Twelve wide paper-screen rooms (4.5 min course profile): she arrives at the
// sliding screen in the middle of each room, and lacquered folding screens
// stand across both halves, so either door is a furnished crossing.
export const TEAHOUSE_NODE_ID = '7-h'
export const TEAHOUSE_ROOM_WIDTH = 256
export const TEAHOUSE_SCREEN_OFFSET = 128
// The wide Whistling Screen's expert crossing measures about 713 ticks, so
// the kettle keeps roughly the same ~3 s of slack the compact room had.
export const TEAHOUSE_WHISTLE_TICKS = 900
export const TEAHOUSE_PATROLS = [
  { room: 1, from: 140, to: 155, knight: 147 },
  { room: 10, from: 100, to: 115, knight: 108 },
] as const
/** Room-relative folding screens: one-tile lacquer panels on the floor. */
const TEAHOUSE_HOPS: readonly (readonly number[])[] = [
  [30, 66, 98, 160, 194, 226],
  [24, 58, 92, 168, 200, 232],
  [20, 44, 70, 96, 158, 184, 210, 236],
  [28, 52, 80, 104, 152, 176, 202, 228],
  [22, 48, 74, 100, 156, 182, 208, 234],
  [36, 72, 100, 164, 196, 230],
  [26, 60, 90, 166, 198, 228],
  [32, 64, 96, 162, 192, 224],
  [30, 62, 94, 166, 198, 230],
  [20, 46, 72, 98, 158, 186, 212, 238],
  [24, 56, 80, 170, 204, 236],
  [34, 70, 102, 154, 188, 222],
]
export const TEAHOUSE_ROOMS: readonly MazeRoom[] = [
  'Lantern Foyer',
  'Silk Screen Gallery',
  'Parasol Cloakroom',
  'Ink Brush Study',
  'Lacquer Stair Hall',
  'Tea Room',
  'Garden Pavilion',
  'Shadow Cabinet',
  'Moonlit Veranda',
  'Incense Loft',
  'Kettle Corridor',
  'Whistling Screen',
].map((name, index) => ({
  name,
  col: index * TEAHOUSE_ROOM_WIDTH,
  width: TEAHOUSE_ROOM_WIDTH,
  entry: TEAHOUSE_SCREEN_OFFSET,
  hops: TEAHOUSE_HOPS[index],
  drip: index % 2 === 0 ? 'left' : 'right',
}))
const teaRoom = (name: string) =>
  TEAHOUSE_ROOMS.findIndex((room) => room.name === name)
const TEA_VERANDA = teaRoom('Moonlit Veranda') * TEAHOUSE_ROOM_WIDTH
export const TEAHOUSE: StageDef = {
  code: TEAHOUSE_NODE_ID,
  name: 'The Paper Lantern Teahouse',
  mazeRooms: TEAHOUSE_ROOMS,
  wildwater: {
    name: 'Shadow Play',
    tap: { col: TEA_VERANDA + 112, row: HUSH_FLOOR_ROW },
    pearl: { col: TEA_VERANDA + 129, row: 12 },
    steps: [
      { row: 18, from: TEA_VERANDA + 113, to: TEA_VERANDA + 119 },
      { row: 15, from: TEA_VERANDA + 119, to: TEA_VERANDA + 125 },
      { row: 12, from: TEA_VERANDA + 125, to: TEA_VERANDA + 131 },
    ],
  },
  gurgleWaits: true,
  rows: Array.from({ length: 24 }, (_, row) =>
    Array.from(
      { length: TEAHOUSE_ROOMS.length * TEAHOUSE_ROOM_WIDTH },
      (_, col) => {
        const room = Math.floor(col / TEAHOUSE_ROOM_WIDTH)
        const local = col % TEAHOUSE_ROOM_WIDTH
        const name = TEAHOUSE_ROOMS[room]!.name
        if (row >= HUSH_FLOOR_ROW || row === 7) return 'B'
        if (row < 8) return '.'
        if (local === 0 || local === TEAHOUSE_ROOM_WIDTH - 1) return 'B'
        const hops = TEAHOUSE_ROOMS[room]!.hops ?? []
        if (row === 20 && hops.includes(local)) return 'B'
        if (row === 20) {
          if (room === 0 && local === TEAHOUSE_SCREEN_OFFSET) return '@'
          if (name === 'Tea Room' && local === TEAHOUSE_SCREEN_OFFSET)
            return 'K'
          if (name === 'Shadow Cabinet' && local === TEAHOUSE_SCREEN_OFFSET + 8)
            return '*'
          if (local > 8 && local < 248 && local % 13 === 0) return 'o'
        }
        const patrol = TEAHOUSE_PATROLS.find((p) => p.room === room)
        if (patrol) {
          if (row === 13 && local >= patrol.from && local <= patrol.to)
            return 'B'
          if (row === 12 && local === patrol.knight) return 'T'
          if (
            row === 12 &&
            (local === patrol.from + 1 || local === patrol.to - 1)
          )
            return 'o'
          if (
            row === 17 &&
            local >= patrol.from - 5 &&
            local <= patrol.from - 1
          )
            return '='
          if (
            row === 15 &&
            local >= patrol.from - 2 &&
            local <= patrol.from + 2
          )
            return '='
        }
        if (name === 'Garden Pavilion') {
          if (row === 17 && local >= 104 && local <= 113) return '='
          if (row === 16 && local >= 105 && local <= 112 && local % 2)
            return 'o'
        }
        // Each folding screen has a little lacquer shelf just past it,
        // with an optional token pair for a cleaner hop.
        for (const hop of hops) {
          const shelf = 17 - (room % 3)
          if (local >= hop + 6 && local <= hop + 10) {
            if (row === shelf) return '='
            if (row === shelf - 1 && (local - hop) % 4 === 2) return 'o'
          }
        }
        return '.'
      },
    ).join(''),
  ),
}

const RUSTBOLT_APPROACH_START = 68
const RUSTBOLT_BAY_WIDTH = 144
const RUSTBOLT_BAYS = [
  { floors: [21, 19, 17, 19, 21], decks: ['P', 'L'], belt: '>' },
  { floors: [21, 20, 18, 16, 21], decks: ['L', 'P'], belt: '<' },
  { floors: [21, 18, 20, 17, 21], decks: ['P', 'P'], belt: '>' },
  { floors: [21, 19, 16, 18, 21], decks: ['L', 'P'], belt: '>' },
  { floors: [21, 18, 18, 16, 21], decks: ['P', 'L'], belt: '<' },
  { floors: [21, 20, 17, 19, 21], decks: ['L', 'L'], belt: '>' },
  { floors: [21, 19, 21, 18, 21], decks: ['P', 'P'], belt: '<' },
  { floors: [21, 18, 16, 19, 21], decks: ['P', 'P'], belt: '>' },
] as const
const RUSTBOLT_BAY_CUTS = [0, 28, 56, 84, 112] as const
const RUSTBOLT_APPROACH_LENGTH = RUSTBOLT_BAYS.length * RUSTBOLT_BAY_WIDTH
export const RUSTBOLT_APPROACH_RISES = RUSTBOLT_BAYS.flatMap((bay, index) =>
  RUSTBOLT_BAY_CUTS.slice(1).flatMap((cut, step) =>
    bay.floors[step + 1]! < bay.floors[step]!
      ? [RUSTBOLT_APPROACH_START + index * RUSTBOLT_BAY_WIDTH + cut]
      : [],
  ),
)

function rustboltApproachRow(row: number): string {
  return Array.from({ length: RUSTBOLT_APPROACH_LENGTH }, (_, index) => {
    const bayIndex = Math.floor(index / RUSTBOLT_BAY_WIDTH)
    const bay = RUSTBOLT_BAYS[bayIndex]!
    const local = index % RUSTBOLT_BAY_WIDTH
    const step = Math.min(4, Math.floor(local / 28))
    const floor = bay.floors[step]!
    if (row >= floor) {
      if (row === floor && local >= 4 && local <= 10) return bay.belt
      return '#'
    }
    if (row === floor - 1) {
      if ([2, 5].includes(bayIndex) && local === 126) return 'K'
      if (local > 12 && local < 136 && (local + bayIndex * 3) % 13 === 0)
        return 'o'
    }
    for (const [deck, offset] of [14, 70].entries()) {
      const base = bay.floors[Math.floor(offset / 28)]!
      if (local === offset && row === base - 4) return bay.decks[deck]!
      if (local >= offset + 6 && local <= offset + 10) {
        if (row === base - 5) return '='
        if (row === base - 6 && local % 2 === 0) return 'o'
      }
      if (bayIndex % 2 === 1 && local === offset + 9 && row === base - 6)
        return '^'
    }
    return '.'
  }).join('')
}

/** Rustbolt's two key chambers and Foreman Flange's roller arena. */
export const RUSTBOLT_KEEP: StageDef = {
  code: '1-f',
  name: 'Rustbolt Keep',
  gearPress: { period: 180, open: 60 },
  pistonPhases: Object.fromEntries(
    RUSTBOLT_BAYS.flatMap((bay, index) =>
      [14, 70].flatMap((offset, deck) =>
        bay.decks[deck] === 'P'
          ? [
              [
                RUSTBOLT_APPROACH_START + index * RUSTBOLT_BAY_WIDTH + offset,
                (index * 37 + deck * 73) % 220,
              ],
            ]
          : [],
      ),
    ),
  ),
  wildwater: {
    name: 'Assembly Line',
    tap: { col: 33, row: 7 },
    pearl: { col: 44, row: 12 },
    steps: [],
    assembly: {
      belt: { row: 21, from: 36, to: 45 },
      crates: [
        { col: 38, row: 18 },
        { col: 41, row: 15 },
        { col: 44, row: 12 },
      ],
    },
  },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 122 }, () => '.')
    if (row >= 21) line.fill('#')
    else {
      line[28] = '['
      line[64] = '['
      line[121] = 'B'
    }
    if (row === 20) {
      line[2] = '@'
      line[8] = '0'
      line[40] = 'K'
      line[47] = '0'
      line[69] = 'p'
      line[89] = 'r'
      line[92] = 'X'
      line[113] = 'M'
    }
    if (row === 17) {
      for (let col = 12; col <= 18; col++) line[col] = '='
      for (let col = 49; col <= 55; col++) line[col] = '='
      for (let col = 75; col <= 82; col++) line[col] = '='
    }
    if (row === 16) {
      for (const col of [13, 15, 17, 50, 52, 54, 76, 78, 80]) line[col] = 'o'
    }
    if (row === 13) {
      for (let col = 19; col <= 24; col++) line[col] = '='
      for (let col = 56; col <= 61; col++) line[col] = '='
      for (let col = 83; col <= 88; col++) line[col] = '='
    }
    if (row === 12) {
      line[22] = '^'
      line[59] = '^'
      line[86] = '^'
    }
    if (row === 15) {
      line[20] = 'P'
      line[57] = 'P'
      line[84] = 'P'
    }
    if (row === 21) line[35] = 'D'
    if (row >= 2 && row <= 8) {
      line[30] = 'B'
      line[45] = 'B'
      if (row === 2 || row === 8) {
        for (let col = 30; col <= 45; col++) line[col] = 'B'
      }
      if (row === 7) {
        for (let col = 31; col < 45; col++) line[col] = '#'
        line[32] = 'E'
      }
      if (row === 5) {
        for (let col = 36; col <= 39; col++) line[col] = 'B'
      }
      if (row === 6) {
        line[41] = 'o'
        line[42] = '*'
        line[43] = 'o'
      }
    }
    return (
      line.slice(0, RUSTBOLT_APPROACH_START).join('') +
      rustboltApproachRow(row) +
      line.slice(RUSTBOLT_APPROACH_START).join('')
    )
  }),
}

/** Pressroom Keep's fruit press beside the rebound wall (3-f Press gallery). */
export const PRESSROOM_WALL_PRESS: FruitPress = {
  col: 137,
  width: 3,
  top: 16,
  bed: 21,
  period: 150,
}
/** The press-gallery rebound wall: too tall for a plain springfruit bounce. */
export const PRESSROOM_REBOUND_WALL = { from: 143, to: 144, top: 8 }
/** A press over the high road: cross between its slams. */
export const PRESSROOM_HIGH_ROAD_PRESS: FruitPress = {
  col: 156,
  width: 2,
  top: 4,
  bed: 8,
  period: 140,
  phase: 70,
}
/** The press beside the chimney whose bed holds the Golden Gear. */
export const PRESSROOM_GEAR_PRESS: FruitPress = {
  col: 173,
  width: 2,
  top: 16,
  bed: 21,
  period: 140,
  phase: 40,
}
/**
 * The press-bed Gear (3-f secret): it sits at the top of a sealed chimney
 * over the low passage, far above a plain springfruit bounce; only the
 * rebound of a fruit the chimney press has pressed reaches it.
 */
export const PRESSROOM_GEAR = {
  gear: { col: 178, row: 4 },
  chimney: { from: 176, to: 179, top: 3, bottom: 18 },
}
export const PRESSROOM_CHECKPOINT = { col: 186, row: 20 }
/**
 * The bottling line (3-f mid): a conveyor carries springfruit west, against
 * her, under four bottling presses and drops them into the pulp pit, where
 * they grow back at the hopper. At its east end the capping press presses
 * the fruit whose rebound reaches the key gantry.
 */
export const PRESSROOM_BOTTLING = {
  pit: { from: 190, to: 191 },
  belt: { from: 192, to: 250 },
  presses: [196, 205, 214, 223, 232, 241].map((col, i): FruitPress => ({
    col,
    width: 2,
    top: 16,
    bed: 21,
    period: 150,
    phase: i * 31,
    squirt: -1,
  })),
  cap: { col: 252, width: 3, top: 16, bed: 21, period: 150 } as FruitPress,
  gantry: { row: 7, from: 257, to: 272 },
  key: { col: 266, row: 6 },
  bolt: 280,
}
/** The vat hall where the Juice Flood Wildwater rises. */
export const PRESSROOM_VAT_HALL = {
  from: 281,
  to: 344,
  ceiling: 3,
  tap: { col: 285, row: 21 },
  pearl: { col: 348, row: 6 },
  wall: { from: 345, to: 350, top: 6, door: 18 },
  /**
   * A fruit belt feeding the foot of the tall middle vat: a plain
   * springfruit bounce clears it (or, in the flood, a cling up its face).
   */
  feeder: { from: 300, to: 309 },
  vats: [
    { from: 295, to: 298, top: 18 },
    { from: 310, to: 313, top: 12 },
    { from: 326, to: 329, top: 18 },
  ],
}
/**
 * The crusher corridor (3-f Test): a low hall of crushers that slam in a
 * ripple, longer than a sprint between slams, over two pulp pits and a
 * backward belt. Only a springfruit carried overhead props each plate.
 */
/**
 * The pressing floor: lure the floor press with one fruit while carrying a
 * second, ride the rebound up to the loft (beyond a plain bounce), set the
 * carried fruit down there and bounce from it to the key shelf under the
 * roof (beyond the rebound alone), then drop to the fourth bolt.
 */
export const PRESSROOM_PRESSING_FLOOR = {
  press: {
    col: 362,
    width: 2,
    top: 15,
    bed: 21,
    period: 150,
  } as FruitPress,
  fruit: 363,
  spare: 357,
  loft: { row: 9, from: 365, to: 386 },
  shelf: { row: 2, from: 379, to: 400 },
  key: { col: 396, row: 1 },
  bolt: 410,
}
/**
 * The pulp pit: a gap no running jump spans, with a low press bed in the
 * middle too deep to jump out of. Toss a fruit down onto the bed between
 * slams and bounce off it to the far rim; a slam presses the fruit and
 * squirts it into the pit, and a heroine on the bed is crushed.
 */
export const PRESSROOM_PULP_PIT = {
  rim: 14,
  near: { from: 418, to: 425 },
  pit: { from: 426, to: 441 },
  bed: { from: 432, to: 433, top: 20 },
  far: { from: 442, to: 451 },
  fruit: [423, 425],
  press: {
    col: 432,
    width: 2,
    top: 11,
    bed: 20,
    period: 160,
  } as FruitPress,
}
const CORRIDOR_AT = 462
export const PRESSROOM_CORRIDOR = {
  fruit: [CORRIDOR_AT - 5, CORRIDOR_AT - 3],
  ceiling: 17,
  from: CORRIDOR_AT,
  to: CORRIDOR_AT + 31,
  pits: [
    { from: CORRIDOR_AT + 8, to: CORRIDOR_AT + 9 },
    { from: CORRIDOR_AT + 22, to: CORRIDOR_AT + 23 },
  ],
  belt: { from: CORRIDOR_AT + 14, to: CORRIDOR_AT + 19 },
  presses: Array.from({ length: 16 }, (_, i): FruitPress => ({
    col: CORRIDOR_AT + i * 2,
    width: 2,
    top: 18,
    bed: 21,
    period: 132,
    phase: (i % 2) * 6,
  })),
}
/** Old Pulpjaw's arena: the boss gate, his start and the fruit he presses. */
export const PRESSROOM_ARENA = {
  gate: CORRIDOR_AT + 38,
  boss: CORRIDOR_AT + 62,
  fruit: [CORRIDOR_AT + 46, CORRIDOR_AT + 54],
  wall: CORRIDOR_AT + 69,
  hover: 11,
  width: 4,
}

function pressroomRows(): string[] {
  const cols = PRESSROOM_ARENA.wall + 1
  const grid = Array.from({ length: 24 }, (_, row) =>
    Array.from({ length: cols }, (): string => (row >= 21 ? '#' : '.')),
  )
  const put = (col: number, row: number, ch: string) => {
    grid[row]![col] = ch
  }
  const fill = (
    from: number,
    to: number,
    top: number,
    bottom: number,
    ch: string,
  ) => {
    for (let row = top; row <= bottom; row++)
      for (let col = from; col <= to; col++) put(col, row, ch)
  }
  // Gatehouse: the first key, the fruit conveyor and the pulp drain pipe.
  put(2, 20, '@')
  put(8, 20, '0')
  put(23, 20, 'x')
  put(14, 21, 'D')
  fill(20, 39, 21, 21, '>')
  // Sealed pulp drain (the sub): a fruit bounce to its token ledge.
  fill(12, 41, 1, 12, 'B')
  fill(13, 40, 2, 10, '.')
  fill(13, 40, 11, 11, '#')
  put(15, 11, 'E')
  put(28, 10, 'x')
  fill(29, 36, 4, 4, '=')
  for (const col of [31, 33, 35]) put(col, 3, 'o')
  for (const col of [18, 21, 24]) put(col, 10, 'o')
  // Key hall: the second key between two fruit belts.
  put(74, 20, '0')
  put(85, 20, 'x')
  put(105, 20, 'x')
  fill(82, 97, 21, 21, '>')
  fill(101, 116, 21, 21, '<')
  for (const start of [28, 88, 108]) {
    fill(start, start + 4, 17, 17, '=')
    put(start + 1, 16, 'o')
    put(start + 3, 16, 'o')
  }
  for (const start of [34, 94, 114]) {
    fill(start, start + 3, 14, 14, '=')
    put(start + 1, 13, 'o')
    put(start + 2, 13, 'o')
  }
  // Press gallery: a belt feeds the wall press; its pressed fruit squirts
  // to the foot of the rebound wall and the high road runs over the hall.
  put(130, 20, 'x')
  fill(128, 136, 21, 21, '>')
  const wall = PRESSROOM_WALL_PRESS
  fill(wall.col, wall.col + wall.width - 1, wall.top - 1, wall.top - 1, 'B')
  const rebound = PRESSROOM_REBOUND_WALL
  fill(rebound.from, rebound.to, rebound.top, 20, 'B')
  fill(rebound.to + 1, 166, rebound.top, rebound.top, 'B')
  for (let col = 148; col <= 164; col += 4) put(col, rebound.top - 1, 'o')
  const road = PRESSROOM_HIGH_ROAD_PRESS
  fill(road.col, road.col + road.width - 1, road.top - 1, road.top - 1, 'B')
  fill(150, 151, 17, 17, '=')
  fill(157, 158, 14, 14, '=')
  // The press-bed chimney over the low passage, and its press.
  const gear = PRESSROOM_GEAR
  const chimney = gear.chimney
  fill(chimney.from - 1, chimney.to + 1, chimney.top - 1, chimney.top - 1, 'B')
  fill(chimney.from - 1, chimney.from - 1, chimney.top, chimney.bottom, 'B')
  fill(chimney.to + 1, chimney.to + 1, chimney.top, chimney.bottom, 'B')
  put(gear.gear.col, gear.gear.row, '*')
  const gearPress = PRESSROOM_GEAR_PRESS
  fill(
    gearPress.col,
    gearPress.col + gearPress.width - 1,
    gearPress.top - 1,
    gearPress.top - 1,
    'B',
  )
  put(gearPress.col + 1, 20, 'x')
  // Bottling line (mid): checkpoint, pulp pit, the westward fruit belt,
  // four bottling presses, the capping press and the key gantry.
  const line = PRESSROOM_BOTTLING
  put(PRESSROOM_CHECKPOINT.col, PRESSROOM_CHECKPOINT.row, 'K')
  fill(line.pit.from, line.pit.to, 21, 23, '.')
  fill(line.belt.from, line.belt.to, 21, 21, '<')
  for (const col of [226, 238, 248]) put(col, 20, 'x')
  for (const press of [...line.presses, line.cap])
    fill(
      press.col,
      press.col + press.width - 1,
      press.top - 1,
      press.top - 1,
      'B',
    )
  put(line.cap.col + 1, 20, 'x')
  fill(line.gantry.from, line.gantry.to, line.gantry.row, line.gantry.row, '=')
  put(line.key.col, line.key.row, '0')
  for (const col of [260, 263, 269]) put(col, line.gantry.row - 1, 'o')
  for (const col of [201, 210, 219, 228, 237, 246]) put(col, 14, 'o')
  // Vat hall (Juice Flood): low vats on the floor and the tall pearl wall.
  const hall = PRESSROOM_VAT_HALL
  fill(hall.from, hall.wall.to, hall.ceiling, hall.ceiling, 'B')
  for (const vat of hall.vats) {
    fill(vat.from, vat.to, vat.top, 20, 'B')
    put(vat.from + 1, vat.top - 1, 'o')
    put(vat.to - 1, vat.top - 1, 'o')
  }
  fill(hall.wall.from, hall.wall.to, hall.wall.top, hall.wall.door - 1, 'B')
  fill(hall.feeder.from, hall.feeder.to, 21, 21, '>')
  put(hall.feeder.from + 1, 20, 'x')
  put(320, 20, 'p')
  // Pressing floor: the floor press, its fruit, the spare, loft and shelf.
  const floor = PRESSROOM_PRESSING_FLOOR
  fill(
    floor.press.col,
    floor.press.col + floor.press.width - 1,
    floor.press.top - 1,
    floor.press.top - 1,
    'B',
  )
  put(floor.fruit, 20, 'x')
  put(floor.spare, 20, 'x')
  fill(floor.loft.from, floor.loft.to, floor.loft.row, floor.loft.row, '=')
  fill(floor.shelf.from, floor.shelf.to, floor.shelf.row, floor.shelf.row, '=')
  put(floor.key.col, floor.key.row, '0')
  for (const col of [369, 373, 377]) put(col, floor.loft.row - 1, 'o')
  for (const col of [384, 388, 392]) put(col, floor.shelf.row - 1, 'o')
  fill(floor.bolt, floor.bolt, 0, 20, '[')
  // Pulp pit: stairs up to the near rim, the deep pit and its press bed.
  const pulp = PRESSROOM_PULP_PIT
  fill(413, 414, 18, 20, 'B')
  fill(415, 417, 16, 20, 'B')
  fill(pulp.near.from, pulp.near.to, pulp.rim, 23, 'B')
  fill(pulp.pit.from, pulp.pit.to, pulp.rim, 23, '.')
  fill(pulp.bed.from, pulp.bed.to, pulp.bed.top, 23, 'B')
  fill(pulp.far.from, pulp.far.to, pulp.rim, 23, 'B')
  fill(pulp.far.to + 1, pulp.far.to + 2, 17, 20, 'B')
  for (const col of pulp.fruit) put(col, pulp.rim - 1, 'x')
  fill(
    pulp.press.col,
    pulp.press.col + pulp.press.width - 1,
    pulp.press.top - 1,
    pulp.press.top - 1,
    'B',
  )
  for (const col of [428, 430, 437, 439]) put(col, 9, 'o')
  // Crusher corridor (Test): two fruit, a low ceiling, pits and a belt.
  const corridor = PRESSROOM_CORRIDOR
  for (const col of corridor.fruit) put(col, 20, 'x')
  fill(
    corridor.from - 2,
    corridor.to + 2,
    corridor.ceiling,
    corridor.ceiling,
    'B',
  )
  fill(corridor.from - 2, corridor.to + 2, 0, corridor.ceiling - 1, 'B')
  for (const pit of corridor.pits) fill(pit.from, pit.to, 21, 23, '.')
  fill(corridor.belt.from, corridor.belt.to, 21, 21, '<')
  // Bolts, the boss gate, Old Pulpjaw and his arena's fruit.
  fill(48, 48, 0, 20, '[')
  fill(124, 124, 0, 20, '[')
  fill(line.bolt, line.bolt, 0, 20, '[')
  const arena = PRESSROOM_ARENA
  put(arena.gate, 20, 'X')
  put(arena.boss, 20, 'M')
  for (const col of arena.fruit) put(col, 20, 'x')
  fill(arena.wall, arena.wall, 0, 20, 'B')
  return grid.map((line) => line.join(''))
}

/**
 * Pressroom Keep (GEN2-WORLDS.md 3-f), the Orchard fortress: fruit presses,
 * conveyors of springfruit and key doors. A pressed fruit rebounds her over
 * the press-gallery wall, up the chimney to the press-bed Gear and onto the
 * bottling line's key gantry; the Juice Flood fills the vat hall; a carried
 * fruit props the crusher corridor's plates; and Old Pulpjaw falls only to
 * the rebound of fruit he has pressed himself.
 */
export const PRESSROOM_KEEP: StageDef = {
  code: '3-f',
  name: 'Pressroom Keep',
  presses: [
    PRESSROOM_WALL_PRESS,
    PRESSROOM_HIGH_ROAD_PRESS,
    PRESSROOM_GEAR_PRESS,
    ...PRESSROOM_BOTTLING.presses,
    PRESSROOM_BOTTLING.cap,
    PRESSROOM_PRESSING_FLOOR.press,
    PRESSROOM_PULP_PIT.press,
    ...PRESSROOM_CORRIDOR.presses,
  ],
  pulpjaw: { hover: PRESSROOM_ARENA.hover, width: PRESSROOM_ARENA.width },
  wildwater: {
    name: 'Juice Flood',
    tap: { ...PRESSROOM_VAT_HALL.tap },
    pearl: { ...PRESSROOM_VAT_HALL.pearl },
    steps: [],
    juiceFlood: {
      from: PRESSROOM_VAT_HALL.from,
      to: PRESSROOM_VAT_HALL.to,
      top: PRESSROOM_VAT_HALL.ceiling + 1,
      bottom: 20,
      rise: 300,
    },
  },
  rows: pressroomRows(),
}

/**
 * Rows of tide water standing in a fort basin `clock` ticks into its cycle:
 * dry for the first 40%, rising over 15%, high for 30%, falling over 15%.
 */
export function fortTideDepth(
  period: number,
  rows: number,
  clock: number,
): number {
  const phase = (((clock % period) + period) % period) / period
  if (phase < 0.4) return 0
  if (phase < 0.55) return Math.ceil(((phase - 0.4) / 0.15) * rows)
  if (phase < 0.85) return rows
  return Math.ceil(((1 - phase) / 0.15) * rows)
}

export const BULWARK_APPROACH_START = 142
export const BULWARK_WING_WIDTH = 180
export const BULWARK_WINGS = [
  {
    name: 'Lower battlements',
    floors: [21, 20, 19, 18, 19, 20, 19, 20, 21],
    crawl: false,
    belt: '>',
    deck: 'L',
  },
  {
    name: 'Powder conveyor',
    floors: [21, 21, 20, 20, 21, 21, 20, 20, 21],
    crawl: true,
    belt: '<',
    deck: 'P',
  },
  {
    name: 'Counterweight gallery',
    floors: [21, 19, 18, 19, 21, 19, 18, 19, 21],
    crawl: false,
    belt: '>',
    deck: 'P',
  },
  {
    name: 'Smugglers’ passage',
    floors: [21, 20, 21, 20, 19, 20, 21, 20, 21],
    crawl: true,
    belt: '<',
    deck: 'L',
  },
  {
    name: 'Chainbridge ramparts',
    floors: [21, 19, 19, 18, 19, 20, 18, 19, 21],
    crawl: false,
    belt: '<',
    deck: 'L',
  },
  {
    name: 'Upper drain approach',
    floors: [21, 20, 19, 20, 21, 19, 20, 19, 21],
    crawl: false,
    belt: '>',
    deck: 'P',
  },
] as const
export const BULWARK_APPROACH_LENGTH = BULWARK_WINGS.length * BULWARK_WING_WIDTH

function bulwarkWingTile(index: number, row: number): string {
  const wingIndex = Math.floor(index / BULWARK_WING_WIDTH)
  const col = index % BULWARK_WING_WIDTH
  const wing = BULWARK_WINGS[wingIndex]!
  const floor = wing.floors[Math.floor(col / 20)]!
  if (row >= floor) {
    if (row === floor && col >= 105 && col < 118) return wing.belt
    return '#'
  }
  if (row === floor - 1) {
    if (wingIndex === 2 && col === 170) return 'K'
    if (col > 8 && col < 172 && (col + wingIndex * 3) % 13 === 0) return 'o'
  }
  if (wing.crawl && row === floor - 2 && col >= 44 && col < 56) return 'B'
  if (col === 85 && row === floor - 4) return wing.deck
  if (col >= 91 && col <= 97 && row === floor - 4) return '='
  if (col >= 92 && col <= 96 && row === floor - 5 && col % 2 === 0) return 'o'
  if (col === 145 && row === floor - 3) return wing.deck
  return '.'
}

/** Barnacle Bulwark's layout, shared with its tests. */
export const BULWARK = {
  cols: 200 + BULWARK_APPROACH_LENGTH,
  period: 600,
  /** Tide basins sunk two rows into the fort floor (bed row 22). */
  basins: [
    { from: 16, to: 27 },
    { from: 72, to: 91 },
    { from: 130, to: 141 },
  ],
  /** The low-water cell under the inner yard; its Gear floods at high tide. */
  cell: { from: 86, to: 91, gear: 90 },
  locks: [48, 124],
  keys: [8, 63],
  tidecoat: { col: 36, row: 16, ledge: { from: 34, to: 38, row: 17 } },
  powderRoom: { left: 52, right: 66, roof: 15, door: 18, checkpoint: 56 },
  magazine: {
    left: 96,
    right: 120,
    top: 1,
    floor: 11,
    entry: 100,
    exit: 98,
    tank: { wall: 104, from: 105, to: 119, top: 7 },
  },
  bloom: { tap: 41, col: 43, top: 6, bottom: 20, wall: 44 },
  shaft: {
    from: 143 + BULWARK_APPROACH_LENGTH,
    to: 148 + BULWARK_APPROACH_LENGTH,
    ladder: 145 + BULWARK_APPROACH_LENGTH,
    gate: 149 + BULWARK_APPROACH_LENGTH,
    top: 8,
    bottom: 20,
    warning: 60,
    rise: 28,
  },
  gate: 150 + BULWARK_APPROACH_LENGTH,
  boss: 188 + BULWARK_APPROACH_LENGTH,
} as const

/**
 * The Tideglass fortress (GEN2-WORLDS.md 2-f): tide basins rise and fall
 * inside the sea fort, the powder room is the midpoint, a flooded magazine
 * hides Tidecoat treasure and the Golden Gear waits in a cell that is dry only
 * at low water. Bosun Brine holds the drain arena.
 */
export const BARNACLE_BULWARK: StageDef = {
  code: '2-f',
  name: 'Barnacle Bulwark',
  wildwater: {
    name: 'Barnacle Bloom',
    tap: { col: BULWARK.bloom.tap, row: 21 },
    pearl: { col: BULWARK.bloom.col, row: BULWARK.bloom.top },
    steps: [],
    barnacles: [
      {
        col: BULWARK.bloom.col,
        top: BULWARK.bloom.top,
        bottom: BULWARK.bloom.bottom,
      },
    ],
  },
  fortTide: {
    period: BULWARK.period,
    basins: BULWARK.basins.map((basin) => ({ ...basin, bed: 22, high: 21 })),
  },
  flooded: [
    {
      from: BULWARK.magazine.tank.from,
      to: BULWARK.magazine.tank.to,
      top: BULWARK.magazine.tank.top,
      bottom: BULWARK.magazine.floor - 1,
    },
  ],
  rows: Array.from({ length: 24 }, (_, row) => {
    const { magazine: mag, powderRoom: powder, cell } = BULWARK
    const line = Array.from({ length: BULWARK.cols }, () => '.')
    if (row >= 21) {
      line.fill('#')
      // The basins (and the cell beneath the yard) are sunk into the floor.
      if (row <= 22)
        for (const basin of BULWARK.basins)
          for (let col = basin.from; col <= basin.to; col++) line[col] = '.'
    } else {
      for (const col of BULWARK.locks) line[col] = '['
      line[BULWARK.cols - 1] = 'B'
    }
    // The cell's roof is a sill across the yard floor.
    if (row === 20)
      for (let col = cell.from; col <= cell.to; col++) line[col] = 'B'
    if (row === 22) line[cell.gear] = '*'
    if (row === 20) {
      line[2] = '@'
      line[BULWARK.keys[0]] = '0'
      line[powder.checkpoint] = 'K'
      line[BULWARK.keys[1]] = '0'
      line[BULWARK.gate] = 'X'
      line[BULWARK.boss] = 'M'
    }
    // Tokens lead down through each basin's dry bed.
    if (row === 22)
      for (const col of [19, 22, 25, 75, 79, 83, 133, 136, 139]) line[col] = 'o'
    // The optional Tidecoat rests on the bastion's lookout ledge.
    const coat = BULWARK.tidecoat
    if (row === coat.ledge.row)
      for (let col = coat.ledge.from; col <= coat.ledge.to; col++)
        line[col] = '='
    if (row === coat.row) line[coat.col] = '6'
    if (row >= BULWARK.bloom.top && row <= 16) line[BULWARK.bloom.wall] = 'B'
    // The powder room: a roofed chamber with low doorways at either end.
    if (row === powder.roof)
      for (let col = powder.left; col <= powder.right; col++) line[col] = 'B'
    if (row > powder.roof && row <= powder.door) {
      line[powder.left] = 'B'
      line[powder.right] = 'B'
    }
    if (row === 18) for (const col of [58, 60, 62]) line[col] = 'o'
    // The flooded magazine, sealed above the inner yard.
    if (row === mag.top || row === mag.floor + 1)
      for (let col = mag.left; col <= mag.right; col++) line[col] = 'B'
    if (row > mag.top && row <= mag.floor + 1) {
      line[mag.left] = 'B'
      line[mag.right] = 'B'
    }
    if (row === mag.floor) {
      for (let col = mag.left + 1; col < mag.right; col++) line[col] = '#'
      line[mag.exit] = 'E'
    }
    if (row === 21) line[mag.entry] = 'D'
    // The tank's lip keeps the sea in the magazine's flooded bay.
    if (row >= mag.tank.top && row < mag.floor) line[mag.tank.wall] = 'B'
    if (row === mag.floor - 1) {
      for (const col of [108, 111, 114]) line[col] = 'o'
      line[117] = '+'
    }
    if (row === mag.floor - 1) for (const col of [100, 102]) line[col] = 'o'
    // Flood escape shaft: the dry lower entrance leads to a tall rope.
    const shaft = BULWARK.shaft
    if (row >= shaft.top && row <= shaft.bottom) line[shaft.ladder] = '|'
    if (row >= shaft.top && row <= 16) line[shaft.from - 1] = 'B'
    // Arena ledges for dodging the bosun's lunges.
    if (row === 17)
      for (const start of [160, 176])
        for (let col = start; col <= start + 4; col++)
          line[col + BULWARK_APPROACH_LENGTH] = '='
    for (let index = 0; index < BULWARK_APPROACH_LENGTH; index++)
      line[BULWARK_APPROACH_START + index] = bulwarkWingTile(index, row)
    return line.join('')
  }),
}

// The map's 1-4 node is distinct from the original castle stage code 1-4.
export const SLUICEGATE_NODE_ID = '1-4'
// Ten dam-face terraces, with moving high routes above recoverable stairs.
// The original crest and inspection room stay intact; the final flood
// sequence moves east of the new approach.
const SLUICE_APPROACH_START = 52
const SLUICE_SECTION_WIDTH = 144
export const SLUICE_SECTIONS = [
  {
    name: 'Intake staircase',
    floors: [13, 11, 9, 11, 13],
    decks: ['P', 'L'],
  },
  {
    name: 'Counterweight walk',
    floors: [13, 13, 11, 9, 13],
    decks: ['L', 'P'],
  },
  {
    name: 'Pump terraces',
    floors: [13, 10, 12, 9, 13],
    decks: ['P', 'P'],
  },
  {
    name: 'Spillway catwalk',
    floors: [13, 11, 13, 10, 13],
    decks: ['L', 'L'],
  },
  {
    name: 'Sluice gallery',
    floors: [13, 12, 9, 12, 13],
    decks: ['P', 'L'],
  },
  {
    name: 'Pressure chamber',
    floors: [13, 10, 13, 11, 13],
    decks: ['P', 'P'],
  },
  {
    name: 'Overflow terraces',
    floors: [13, 12, 10, 11, 13],
    decks: ['L', 'P'],
  },
  {
    name: 'Upper counterweights',
    floors: [13, 11, 9, 12, 13],
    decks: ['L', 'L'],
  },
  {
    name: 'Valve service walk',
    floors: [13, 10, 12, 10, 13],
    decks: ['P', 'L'],
  },
  {
    name: 'Reservoir overlook',
    floors: [13, 11, 13, 10, 13],
    decks: ['P', 'P'],
  },
] as const
const SLUICE_FLOOR_CUTS = [0, 28, 56, 84, 112] as const
const SLUICE_APPROACH_LENGTH = SLUICE_SECTIONS.length * SLUICE_SECTION_WIDTH
export const SLUICE_APPROACH_END =
  SLUICE_APPROACH_START + SLUICE_APPROACH_LENGTH
export const SLUICE_APPROACH_RISES = SLUICE_SECTIONS.flatMap((section, index) =>
  SLUICE_FLOOR_CUTS.slice(1).flatMap((cut, step) =>
    section.floors[step + 1]! < section.floors[step]!
      ? [SLUICE_APPROACH_START + index * SLUICE_SECTION_WIDTH + cut]
      : [],
  ),
)
export const SLUICE_ESCAPE_STEPS = [68, 88].map(
  (col) => col + SLUICE_APPROACH_LENGTH,
)
export const SLUICE_ESCAPE_GATES = [61, 81, 99].map(
  (col) => col + SLUICE_APPROACH_LENGTH,
)

function sluiceApproachRow(row: number): string[] {
  return Array.from({ length: SLUICE_APPROACH_LENGTH }, (_, index) => {
    const sectionIndex = Math.floor(index / SLUICE_SECTION_WIDTH)
    const section = SLUICE_SECTIONS[sectionIndex]!
    const local = index % SLUICE_SECTION_WIDTH
    const step = Math.min(4, Math.floor(local / 28))
    const floor = section.floors[step]!
    if (row >= floor) return '#'
    if (row === floor - 1) {
      if ([3, 6, 8].includes(sectionIndex) && local === 120) return 'K'
      if (local > 4 && local < 138 && (local + sectionIndex * 3) % 13 === 0)
        return 'o'
    }
    // Piston and lateral lift routes over the lower walkway. Their upper
    // decks reach a token shelf; the lower stairs are always recoverable.
    for (const [deckIndex, offset] of [14, 70].entries()) {
      const baseFloor = section.floors[Math.floor(offset / 28)]!
      if (local === offset && row === baseFloor - 4)
        return section.decks[deckIndex]!
      if (local >= offset + 6 && local <= offset + 10) {
        if (row === baseFloor - 5) return '='
        if (row === baseFloor - 6 && local % 2 === 0) return 'o'
      }
    }
    return '.'
  })
}

export const SLUICEGATE_STEPS: StageDef = {
  code: '1-sluice',
  name: 'Sluicegate Steps',
  reservoir: {
    from: SLUICE_APPROACH_END,
    to: 115 + SLUICE_APPROACH_LENGTH,
    startRow: 16,
    topRow: 7,
    ticksPerRow: 90,
    gates: {
      [58 + SLUICE_APPROACH_LENGTH]: 61 + SLUICE_APPROACH_LENGTH,
      [77 + SLUICE_APPROACH_LENGTH]: 81 + SLUICE_APPROACH_LENGTH,
      [95 + SLUICE_APPROACH_LENGTH]: 99 + SLUICE_APPROACH_LENGTH,
    },
  },
  pistonPhases: Object.fromEntries(
    SLUICE_SECTIONS.flatMap((section, index) =>
      [14, 70].flatMap((offset, deck) =>
        section.decks[deck] === 'P'
          ? [
              [
                SLUICE_APPROACH_START + index * SLUICE_SECTION_WIDTH + offset,
                (index * 37 + deck * 73) % 220,
              ],
            ]
          : [],
      ),
    ),
  ),
  wildwater: {
    name: 'Spillway Opens',
    tap: { col: 38, row: 13 },
    pearl: { col: 47, row: 4 },
    // A crest ledge appears beside the rising sheet; the Pearl waits on it.
    steps: [{ row: 4, from: 45, to: 49 }],
    escalators: [{ col: 42, width: 2, top: 2, bottom: 12 }],
  },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: 116 }, () => '.')
    if (row >= 21) line.fill('#')
    if (row >= 13 && row < 21) {
      for (let col = 30; col < line.length; col++) line[col] = '#'
      line[29] = '|'
    }
    if (row === 20) {
      line[2] = '@'
      for (const col of [8, 12, 16, 20, 24]) line[col] = 'o'
    }
    if (row === 12) {
      line[44] = 'K'
    }
    if (row === 13) line[47] = 'D'
    // An optional dry inspection room inside the dam, reached from the spillway.
    if (row === 2 || row === 11) {
      for (let col = 8; col <= 24; col++) line[col] = 'B'
    }
    if (row >= 3 && row <= 10) {
      line[8] = 'B'
      line[24] = 'B'
    }
    if (row === 5) {
      for (let col = 9; col <= 14; col++) line[col] = '#'
      line[10] = 'E'
    }
    if (row >= 5 && row <= 9) line[15] = '|'
    if (row === 10) {
      for (let col = 9; col <= 23; col++) line[col] = '#'
    }
    if (row === 9) {
      line[19] = 'o'
      line[21] = '*'
      line[22] = 'o'
    }
    if (row === 9) {
      for (let col = 34; col <= 40; col++) line[col] = '='
      for (let col = 54; col <= 61; col++) line[col] = '='
    }
    if (row === 8) {
      for (const col of [35, 39, 55, 57, 59]) line[col] = 'o'
      line[37] = 's'
    }
    if (row === 6) {
      for (let col = 62; col <= 67; col++) line[col] = '='
    }
    if (row === 5) {
      line[63] = 'o'
      line[65] = 'o'
      line[67] = 'o'
    }
    for (const [from, floor] of [
      [68, 11],
      [88, 9],
    ] as const)
      if (row >= floor)
        for (let col = from; col < line.length; col++) line[col] = '#'
    for (const [col, gate, floor] of [
      [58, 61, 13],
      [77, 81, 11],
      [95, 99, 9],
    ] as const) {
      if (row === floor - 1) line[col] = 'v'
      if (row < floor) line[gate] = 'g'
    }
    if (row === 8) line[113] = 'G'
    return [
      ...line.slice(0, SLUICE_APPROACH_START),
      ...sluiceApproachRow(row),
      ...line.slice(SLUICE_APPROACH_START),
    ].join('')
  }),
}

// Gen-2 node 2-2 is a new underwater course (GEN2-WORLDS.md 2-2), distinct
// from the Gen-1 stage code 2-2 (Glassboat Boneyard, now node 2-3).
export const KELPGLASS_NODE_ID = '2-2'
const KELP_COLS = 790
// The reef shelf: the old shore, now a dry ledge with a checkpoint between the
// eastern basin and the vent channel.
const KELP_SHORE = 184
/** The air bell: a dome of blocks over a dry pocket, entered through its floor. */
export const KELP_BELL = {
  left: 64,
  right: 76,
  roof: 11,
  floor: 18,
  hole: [66, 67],
} as const
const BELL = KELP_BELL
const SECRET = { cap: 96, end: 112, top: 9, bottom: 12 }
/**
 * The wreck's hold sub-area: a sunken hull on the seabed. A hatch in its deck
 * lets a swimmer dive into the hold, three bulkheads make her weave low, high
 * and low again past the cargo, and a stern porthole lets her out the far end.
 * The main road swims over the deck, so the hold is optional.
 */
export const KELP_WRECK = {
  left: 136,
  right: 172,
  deck: 14,
  hatch: [140, 141],
  stern: [18, 19, 20],
  bulkheads: [
    { col: 148, top: 15, bottom: 17 },
    { col: 156, top: 18, bottom: 20 },
    { col: 164, top: 15, bottom: 17 },
  ],
  mast: { col: 154, top: 12, bottom: 13 },
} as const
const WRECK = KELP_WRECK
/**
 * The Test: past the reef shelf, a vent channel whose current runs west
 * against her. Glass kelp makes a slalom: trailing stalks force her down to
 * the seabed, right over a sea vent each, and rising stalks send her back up.
 * A cork crab beside every vent pulls its cork in bursts, so each low pass
 * must be timed (or the crab stomped, which corks its vent for good).
 */
export const KELP_VENTS = {
  shelf: { from: KELP_SHORE, to: 193, checkpoint: 190, oilskin: 192 },
  from: 194,
  to: 233,
  shore: 774,
  goal: 785,
  trailing: [200, 210, 220, 230],
  rising: [205, 215, 225],
  crabOffset: 2,
  push: -1,
} as const
const VENTS = KELP_VENTS

// Beyond the cork-crab channel, three distinct reef passages test buoyancy
// and counter-current control. Keep the original bell, wreck and vent
// coordinates stable so their secrets and checkpoints do not move.
export const KELP_REEF_PASSAGES = [
  {
    from: 234,
    to: 413,
    gates: [
      { col: 255, top: 9, bottom: 16 },
      { col: 287, top: 14, bottom: 20 },
      { col: 319, top: 9, bottom: 16 },
      { col: 351, top: 14, bottom: 20 },
      { col: 384, top: 9, bottom: 16 },
    ],
    currents: [
      { from: 234, to: 413, top: 9, bottom: 13, push: -0.6 },
      { from: 234, to: 413, top: 17, bottom: 20, push: 0.9 },
    ],
  },
  {
    from: 414,
    to: 593,
    gates: [
      { col: 433, top: 14, bottom: 20 },
      { col: 463, top: 9, bottom: 16 },
      { col: 492, top: 14, bottom: 20 },
      { col: 529, top: 9, bottom: 16 },
      { col: 565, top: 14, bottom: 20 },
    ],
    currents: [
      { from: 414, to: 593, top: 9, bottom: 13, push: 0.8 },
      { from: 414, to: 593, top: 17, bottom: 20, push: -0.9 },
    ],
  },
  {
    from: 594,
    to: 773,
    gates: [
      { col: 612, top: 9, bottom: 16 },
      { col: 637, top: 14, bottom: 20 },
      { col: 665, top: 9, bottom: 16 },
      { col: 697, top: 14, bottom: 20 },
      { col: 728, top: 9, bottom: 16 },
      { col: 751, top: 14, bottom: 20 },
    ],
    currents: [
      { from: 594, to: 645, top: 9, bottom: 20, push: -0.6 },
      { from: 646, to: 705, top: 9, bottom: 20, push: 0.6 },
      { from: 706, to: 773, top: 9, bottom: 20, push: -0.8 },
    ],
  },
]
export const KELPGLASS_SHALLOWS: StageDef = {
  code: '2-kelp',
  name: 'Kelpglass Shallows',
  // A deep-water course that introduces the Tidecoat: Gurgle only swims the
  // surface, which would skate him over the kelp, bell, wreck and vents.
  gurgleWaits: true,
  switchBlocks: [{ chapel: '4-c', row: 20, from: 44, to: 53 }],
  // The sea fills the basin from row 9 to the seabed, except the air bell.
  flooded: [
    { from: 14, to: KELP_SHORE - 1, top: 9, bottom: BELL.roof },
    { from: 14, to: BELL.left - 1, top: BELL.roof + 1, bottom: 20 },
    { from: BELL.left, to: BELL.right, top: BELL.floor, bottom: 20 },
    {
      from: BELL.right + 1,
      to: KELP_SHORE - 1,
      top: BELL.roof + 1,
      bottom: 20,
    },
    { from: VENTS.from, to: VENTS.to, top: 9, bottom: 20 },
    ...KELP_REEF_PASSAGES.map(({ from, to }) => ({
      from,
      to,
      top: 9,
      bottom: 20,
    })),
  ],
  // Glass-kelp forests: stalks rise from the seabed (swim over) or trail
  // from the surface mat (swim under), so the first half is a slalom.
  glassKelp: [
    { col: 20, top: 13, bottom: 20 },
    { col: 24, top: 9, bottom: 16 },
    { col: 28, top: 14, bottom: 20 },
    { col: 32, top: 9, bottom: 16 },
    { col: 36, top: 12, bottom: 20 },
    { col: 84, top: 13, bottom: 20 },
    { col: 90, top: 13, bottom: 20 },
    { col: 118, top: 9, bottom: 15 },
    { col: 122, top: 14, bottom: 20 },
    // A last stand of kelp between the wreck's stern and the reef shelf.
    { col: 178, top: 9, bottom: 15 },
    // The vent channel's slalom: down under each trailing stalk, up over
    // each rising one.
    ...VENTS.trailing.map((col) => ({ col, top: 9, bottom: 16 })),
    ...VENTS.rising.map((col) => ({ col, top: 14, bottom: 20 })),
    ...KELP_REEF_PASSAGES[0]!.gates,
    ...KELP_REEF_PASSAGES[2]!.gates,
  ],
  currents: [
    // A river along the seabed that carries her east toward the air bell.
    { from: 40, to: 43, top: 15, bottom: 20, push: 1.2 },
    {
      from: 44,
      to: 53,
      top: 15,
      bottom: 20,
      push: 1.2,
      blockedByChapel: '4-c',
    },
    { from: 54, to: 60, top: 15, bottom: 20, push: 1.2 },
    // The secret channel's current pours east out of its mouth: only a
    // swimmer stroking west against it reaches the Golden Gear at its end.
    {
      from: SECRET.cap + 1,
      to: SECRET.end,
      top: SECRET.top + 1,
      bottom: SECRET.bottom - 1,
      push: 2,
    },
    // The vent channel's current runs west, against her.
    { from: VENTS.from, to: VENTS.to, top: 9, bottom: 20, push: VENTS.push },
    ...KELP_REEF_PASSAGES.flatMap((passage) => passage.currents),
  ],
  wildwater: {
    name: 'Low Tide',
    // The tap stands on the air bell's dry floor; it pulls the plug on the
    // whole eastern basin, so she runs the seabed where she swam.
    tap: { col: 69, row: BELL.floor },
    // The Pearl crowns the wreck's mast stump, up from the dry deck.
    pearl: { col: WRECK.mast.col, row: WRECK.mast.top },
    // A barnacle ledge on the shore face, bared by the low water.
    steps: [{ row: 13, from: 181, to: KELP_SHORE - 1 }],
    drain: {
      from: BELL.left,
      to: KELP_SHORE - 1,
      top: 9,
      bottom: 20,
      // The secret channel is sealed, so its current keeps the Gear.
      keep: [
        {
          from: SECRET.cap + 1,
          to: SECRET.end,
          top: SECRET.top + 1,
          bottom: SECRET.bottom - 1,
        },
      ],
      bed: 21,
      // A fish at the foot of every wall too tall to jump: the two rising
      // stalks, stalk 122, the wreck's bow and the shore.
      fish: [81, 89, 120, 133, 179],
    },
  },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from({ length: KELP_COLS }, () => '.')
    if (row >= 21) line.fill('#')
    // The harbour shelf she starts on, the reef shelf, and the far shore
    // with the goal.
    if (row >= 9) {
      for (let col = 0; col <= 13; col++) line[col] = '#'
      for (let col = KELP_SHORE; col <= VENTS.shelf.to; col++) line[col] = '#'
      for (let col = VENTS.shore; col < KELP_COLS; col++) line[col] = '#'
    }
    if (row === 8) {
      line[2] = '@'
      line[8] = '6'
      for (const col of [4, 6, 11, KELP_SHORE + 3, KELP_SHORE + 5])
        line[col] = 'o'
      // The shelf checkpoint, with a spare oilskin for the channel.
      line[VENTS.shelf.checkpoint] = 'K'
      line[VENTS.shelf.oilskin] = '6'
      for (const col of [VENTS.shore + 3, VENTS.shore + 5]) line[col] = 'o'
      line[VENTS.goal] = 'G'
    }
    // The middle passage is a drowned stone arcade, not another kelp forest.
    for (const gate of KELP_REEF_PASSAGES[1]!.gates)
      if (row >= gate.top && row <= gate.bottom)
        for (let col = gate.col; col < gate.col + 2; col++) line[col] = 'B'
    // Token trails mark the navigable side of each obstruction.
    for (const passage of KELP_REEF_PASSAGES)
      for (const gate of passage.gates)
        if (row === (gate.top === 9 ? 18 : 11))
          for (const col of [gate.col - 3, gate.col + 3]) line[col] = 'o'
    if (row === 16) for (const col of [405, 585, 765]) line[col] = '+'
    // A sea vent on the seabed under every trailing stalk, its cork crab
    // just east of it; tokens tempt her low through each vent's lane and
    // reward each climb over a rising stalk.
    if (row === 20)
      for (const col of VENTS.trailing) {
        line[col] = '^'
        line[col + VENTS.crabOffset] = 'k'
      }
    if (row === 18) for (const col of VENTS.trailing) line[col - 2] = 'o'
    if (row === 12) for (const col of VENTS.rising) line[col] = 'o'
    // Tokens trace the slalom: over rising stalks, under trailing ones.
    if (row === 11) for (const col of [18, 20, 28, 36]) line[col] = 'o'
    if (row === 18) for (const col of [24, 32]) line[col] = 'o'
    if (row === 17) for (const col of [44, 48, 52, 56]) line[col] = 'o'
    // The air bell: a dome of blocks over a dry pocket, entered through a
    // hole in its floor. A spare oilskin waits by the checkpoint so a
    // respawn here never begins in the sea without the Tidecoat.
    if (row === BELL.roof || row === BELL.floor)
      for (let col = BELL.left; col <= BELL.right; col++) line[col] = 'B'
    if (row > BELL.roof && row < BELL.floor) {
      line[BELL.left] = 'B'
      line[BELL.right] = 'B'
    }
    if (row === BELL.floor) for (const col of BELL.hole) line[col] = '.'
    if (row === BELL.floor - 1) {
      line[71] = 'K'
      line[74] = '6'
    }
    if (row === BELL.floor - 4) for (const col of [69, 70, 71]) line[col] = 'o'
    // The secret channel: sealed above, below and at its west end.
    if (row === SECRET.top || row === SECRET.bottom)
      for (let col = SECRET.cap; col <= SECRET.end; col++) line[col] = 'B'
    if (row > SECRET.top && row < SECRET.bottom) line[SECRET.cap] = 'B'
    if (row === SECRET.bottom - 1) line[SECRET.cap + 2] = '*'
    if (row === 16) for (const col of [100, 106, 112]) line[col] = 'o'
    if (row === 13) line[121] = '+'
    // The wreck: deck, hull sides and keel-to-seabed walls, a deck hatch, a
    // stern porthole, the stump of its mast and three bulkheads in the hold.
    if (row === WRECK.deck)
      for (let col = WRECK.left; col <= WRECK.right; col++)
        if (!(WRECK.hatch as readonly number[]).includes(col)) line[col] = 'B'
    if (row > WRECK.deck && row <= 20) {
      line[WRECK.left] = 'B'
      if (!(WRECK.stern as readonly number[]).includes(row))
        line[WRECK.right] = 'B'
      for (const wall of WRECK.bulkheads)
        if (row >= wall.top && row <= wall.bottom) line[wall.col] = 'B'
    }
    if (row >= WRECK.mast.top && row <= WRECK.mast.bottom)
      line[WRECK.mast.col] = 'B'
    // Cargo in the hold, laid along the weave: low, high, low.
    if (row === 17) for (const col of [143, 145]) line[col] = 'o'
    if (row === 19) for (const col of [150, 166]) line[col] = 'o'
    if (row === 16) for (const col of [152, 158, 160]) line[col] = 'o'
    if (row === 19) line[169] = '+'
    // Tokens over the deck mark the main road past the wreck.
    if (row === 11) for (const col of [138, 146, 162, 170]) line[col] = 'o'
    return line.join('')
  }),
}

// Windfall Ridge (GEN2-WORLDS.md 3-4), a distinct Gen-2 course played at map
// node 3-4 (the code 3-4 is still the legacy castle). The world combined on
// orchard carts that run downhill through a storm: she crosses the ridge-top
// orchard on foot past spring hares and umbrella mites, boards the first
// cart, hops storm-felled boughs and ducks hanging ones, rides through a
// lantern tunnel whose wall moss lanterns light the next snag, and passes
// under a broken trestle whose high track holds the Golden Gear. The depot
// is the checkpoint. A second cart can be switched onto a lower track under
// the orchard roots that rejoins the main line before the dark-tunnel jump
// sequence (the Test); from the lower station she walks to the goal. The
// depot's Wild Tap, Orchard Takes Flight, turns the second cart into a seed-
// sailed flyer that floats over the storm to the Pearl.
export const WINDFALL_NODE_ID = '3-4'
const WINDFALL_COLS = 754
/** The lower station, where the second cart stops and the walk home starts. */
const WINDFALL_END = 642
/** The first cart: ridge-top station, lantern tunnel, broken trestle, depot. */
export const WINDFALL_RIDGE_LINE: CartLine = {
  rails: [
    { col: 130, row: 9 },
    { col: 136, row: 9 },
    { col: 154, row: 10 },
    { col: 200, row: 12 },
    { col: 234, row: 13 },
    { col: 270, row: 13 },
    { col: 280, row: 16 },
    { col: 298, row: 18 },
    { col: 316, row: 18 },
  ],
  speed: 1.15,
}
/** The second cart: depot, the lower-track switch, the Test tunnel. */
export const WINDFALL_DOWN_LINE: CartLine = {
  rails: [
    { col: 356, row: 18 },
    { col: 372, row: 18 },
    { col: 384, row: 15 },
    { col: 422, row: 14 },
    { col: 446, row: 16 },
    { col: 460, row: 18 },
    { col: 482, row: 18 },
    { col: 598, row: 19 },
    { col: 620, row: 20 },
    { col: WINDFALL_END, row: 20 },
  ],
  speed: 1.25,
  switch: {
    lever: { col: 367, row: 14 },
    rails: [
      { col: 372, row: 18 },
      { col: 382, row: 21 },
      { col: 450, row: 21 },
      { col: 460, row: 18 },
    ],
  },
}
/** Rock-roofed lantern tunnels: dark inside, rails over a chasm. */
export const WINDFALL_TUNNELS = [
  { line: 0, from: 156, to: 200, roof: 0 },
  { line: 1, from: 484, to: 596, roof: 4 },
] as const
/**
 * The broken trestle: a high track whose west end is snapped off over the
 * first line. Only a jump from the passing cart in the `window` columns
 * reaches it; it runs east past the Gear and ends in a drop to the depot.
 */
export const WINDFALL_TRESTLE = {
  ledge: { row: 9, from: 266, to: 322 },
  gear: { col: 310, row: 8 },
  window: { from: 260, to: 271 },
} as const
/** The cart depot, mid-course: checkpoint and the Wild Tap. */
export const WINDFALL_DEPOT = {
  from: 316,
  to: 355,
  row: 18,
  checkpoint: { col: 322, row: 17 },
  tap: { col: 344, row: 18 },
} as const
/** The Test: a dark-tunnel jump sequence, one wall lantern before each snag. */
export const WINDFALL_TEST_SNAGS: readonly CartSnag[] = [
  [492, 'bough'],
  [500, 'bough'],
  [508, 'hanging'],
  [515, 'bough'],
  [522, 'bough'],
  [530, 'hanging'],
  [538, 'bough'],
  [546, 'hanging'],
  [553, 'bough'],
  [560, 'bough'],
  [568, 'hanging'],
  [576, 'bough'],
  [584, 'hanging'],
  [591, 'bough'],
].map(([col, kind]) => ({
  col: col as number,
  kind: kind as CartSnag['kind'],
  line: 1,
}))
/** The lower track runs dark under the orchard roots. */
export const WINDFALL_LOWER_SNAGS: readonly CartSnag[] = [
  { col: 394, kind: 'hanging', line: 1, lower: true },
  { col: 412, kind: 'bough', line: 1, lower: true },
  { col: 430, kind: 'hanging', line: 1, lower: true },
]
export const WINDFALL_SNAGS: readonly CartSnag[] = [
  { col: 146, kind: 'bough', line: 0 },
  { col: 164, kind: 'bough', line: 0 },
  { col: 176, kind: 'bough', line: 0 },
  { col: 186, kind: 'hanging', line: 0 },
  { col: 194, kind: 'bough', line: 0 },
  { col: 240, kind: 'bough', line: 0 },
  { col: 252, kind: 'hanging', line: 0 },
  { col: 394, kind: 'bough', line: 1 },
  { col: 410, kind: 'bough', line: 1 },
  { col: 432, kind: 'hanging', line: 1 },
  ...WINDFALL_LOWER_SNAGS,
  ...WINDFALL_TEST_SNAGS,
]
/** Snags inside a dark stretch each have a wall lantern three tiles west. */
const WINDFALL_LIT_SNAGS = WINDFALL_SNAGS.filter(
  (snag) =>
    snag.lower ||
    WINDFALL_TUNNELS.some(
      (tunnel) =>
        tunnel.line === snag.line &&
        snag.col > tunnel.from &&
        snag.col < tunnel.to,
    ),
)
function windfallRails(line: number, lower?: true) {
  const course = [WINDFALL_RIDGE_LINE, WINDFALL_DOWN_LINE][line]!
  return lower ? course.switch!.rails : course.rails
}
export const WINDFALL_SCONCES = [
  ...WINDFALL_LIT_SNAGS.map((snag) => ({
    col: snag.col - 3,
    row:
      Math.round(railRowAt(windfallRails(snag.line, snag.lower), snag.col)) - 3,
  })),
  { col: 434, row: 18 },
]
/** Orchard Takes Flight: the depot's tap, the flying band and the Pearl. */
export const WINDFALL_FLIGHT = {
  tap: WINDFALL_DEPOT.tap,
  pearl: { col: 578, row: 7 },
  sails: {
    line: 1,
    top: 3,
    bottom: 7,
    landing: 598,
    clouds: [
      { col: 428, top: 5, bottom: 7 },
      { col: 500, top: 1, bottom: 4 },
      { col: 550, top: 5, bottom: 7 },
    ],
  },
} as const
/** The lower track's token trail and water heart. */
export const WINDFALL_LOWER_HEART = { col: 438, row: 20 } as const
export const WINDFALL_LOWER_TOKENS = Array.from(
  { length: 22 },
  (_, i) => 384 + i * 3,
).filter(
  (col) =>
    col !== WINDFALL_LOWER_HEART.col &&
    !WINDFALL_LOWER_SNAGS.some((snag) => snag.col === col),
)
export const WINDFALL_GOAL = { col: 746, row: 19 } as const

/** Ground top row by column on foot, or null over open air. */
function windfallFloor(col: number): number | null {
  if (col <= 13) return 9
  if (col <= 19) return 8
  if (col <= 22) return null
  if (col <= 31) return 8
  if (col <= 41) return 6
  if (col <= 47) return 7
  if (col <= 51) return null
  if (col <= 71) return 8
  if (col <= 76) return null
  if (col <= 84) return 8
  if (col <= 88) return 6
  if (col <= 92) return null
  if (col <= 100) return 7
  if (col <= 129) return 9
  if (col >= WINDFALL_DEPOT.from && col <= WINDFALL_DEPOT.to)
    return WINDFALL_DEPOT.row
  const walk = col - WINDFALL_END
  if (walk < 0) return null
  if (walk <= 11) return 20
  if (walk <= 19) return 18
  if (walk <= 23) return null
  if (walk <= 33) return 17
  if (walk <= 41) return 19
  if (walk <= 49) return 20
  if (walk <= 53) return null
  if (walk <= 61) return 18
  if (walk <= 69) return 16
  if (walk <= 73) return null
  if (walk <= 89) return 18
  return 20
}

function windfallRows(): string[] {
  const grid = Array.from({ length: 24 }, () =>
    Array.from({ length: WINDFALL_COLS }, () => '.'),
  )
  const put = (col: number, row: number, glyph: string) => {
    grid[row]![col] = glyph
  }
  for (let col = 0; col < WINDFALL_COLS; col++) {
    const top = windfallFloor(col)
    if (top !== null) for (let row = top; row < 24; row++) put(col, row, '#')
  }
  for (const tunnel of WINDFALL_TUNNELS) {
    const rails = windfallRails(tunnel.line)
    for (let col = tunnel.from; col <= tunnel.to; col++) {
      const high = Math.min(
        ...[col - 1, col, col + 1, col + 2].map((c) => railRowAt(rails, c)),
      )
      const interior = Math.floor(high) - 6
      const roof = tunnel.roof ? interior - tunnel.roof : 0
      for (let row = roof; row < interior; row++) put(col, row, '#')
    }
  }
  const { ledge, gear } = WINDFALL_TRESTLE
  for (let col = ledge.from; col <= ledge.to; col++) put(col, ledge.row, '=')
  put(gear.col, gear.row, '*')
  for (const col of [274, 286, 298]) put(col, ledge.row - 1, 'o')
  put(2, 8, '@')
  for (const col of [6, 8, 10]) put(col, 8, 'o')
  put(30, 7, 'h')
  put(37, 5, 'n')
  for (const col of [34, 36, 38]) put(col, 4, 'o')
  put(58, 7, 'x')
  for (let col = 56; col <= 61; col++) put(col, 3, '=')
  for (const col of [57, 59, 61]) put(col, 2, 'o')
  put(66, 7, 'n')
  for (const col of [80, 86, 87]) put(col, windfallFloor(col)! - 1, 'o')
  put(96, 6, 'h')
  for (const col of [112, 114]) put(col, 8, 'o')
  // Token trails on the open rails, at a rider's chest.
  const ride = (line: CartLine, cols: number[]) => {
    for (const col of cols)
      put(col, Math.floor(railRowAt(line.rails, col + 0.5)) - 1, 'o')
  }
  ride(WINDFALL_RIDGE_LINE, [140, 142, 150, 206, 220, 234, 258])
  ride(WINDFALL_DOWN_LINE, [388, 400, 416, 424, 440, 466, 470, 474, 478])
  for (const col of WINDFALL_LOWER_TOKENS) put(col, 20, 'o')
  put(WINDFALL_LOWER_HEART.col, WINDFALL_LOWER_HEART.row, '+')
  put(214, 6, 'u')
  put(228, 6, 'u')
  put(WINDFALL_DEPOT.checkpoint.col, WINDFALL_DEPOT.checkpoint.row, 'K')
  for (const col of [334, 336]) put(col, 17, 'o')
  for (const walk of [4, 14, 16, 26, 28, 46, 56, 64, 66, 76, 84, 96]) {
    const col = WINDFALL_END + walk
    const top = windfallFloor(col)!
    put(col, top - 1, 'o')
  }
  put(WINDFALL_END + 30, 16, 'h')
  put(WINDFALL_END + 38, 18, 'n')
  put(WINDFALL_END + 66, 15, 'h')
  put(WINDFALL_END + 80, 17, 'n')
  put(WINDFALL_END + 86, 17, 'n')
  put(WINDFALL_GOAL.col, WINDFALL_GOAL.row, 'G')
  return grid.map((line) => line.join(''))
}

export const WINDFALL_RIDGE: StageDef = {
  code: '3-windfall',
  name: 'Windfall Ridge',
  storm: true,
  cartLines: [WINDFALL_RIDGE_LINE, WINDFALL_DOWN_LINE],
  snags: [...WINDFALL_SNAGS],
  mossSconces: WINDFALL_SCONCES,
  cartStations: [
    { from: 116, to: 128, row: 9, name: 'RIDGE STATION' },
    { from: 318, to: 334, row: 18, name: 'WINDFALL DEPOT' },
    {
      from: WINDFALL_END + 1,
      to: WINDFALL_END + 10,
      row: 20,
      name: 'ORCHARD GATE',
    },
  ],
  darkZones: [
    { from: 156, to: 200, top: 3, bottom: 23 },
    { from: 376, to: 438, top: 15, bottom: 23 },
    { from: 484, to: 596, top: 11, bottom: 23 },
  ],
  wildwater: {
    name: 'Orchard Takes Flight',
    tap: { ...WINDFALL_FLIGHT.tap },
    pearl: { ...WINDFALL_FLIGHT.pearl },
    steps: [],
    seedSails: {
      ...WINDFALL_FLIGHT.sails,
      clouds: WINDFALL_FLIGHT.sails.clouds.map((cloud) => ({ ...cloud })),
    },
  },
  rows: windfallRows(),
}

// Upstream Sky sky-1 Lamplight Rapids (GEN2-WORLDS.md §5), the spout from
// 2-h's lantern roof. Rising rapids ridden on driftwood and Gurgle. The lower
// river climbs east up three cascade terraces, 2-1's bobbing pier room
// crosses a westward current, and a driftwood raft carries her up the first
// reach under diving glass gulls. The upper river repeats the pattern higher
// each time: a longer pier wharf with a Cobalt rest, a raft leg under lamp
// gantries she must hop onto and off as the raft slides beneath, an eddy pier
// room, and a raft leg through a gull rookery. At the barrel dock Gurgle
// hatches and carries her up the Gurgle rapids, three pools each a weir higher
// than the last against a westward current. Past the spillway the Lamplight
// Flume teaches the current switch in the Turning Pool, and the Test, a
// current-switch slalom, weaves her over posts and under low culverts while
// the river turns from downstream to a sweeping upstream on a readable clock.
export const LAMPLIGHT_NODE_ID = 'sky-1'
/**
 * The Gurgle half (barrel dock, rapids and spillway) sits this many columns
 * east of where the first slices built it, past the upper driftwood river.
 */
const LAMPLIGHT_SHIFT = 532
/** 2-1's pier room: two-tile piers over a channel with a westward current. */
export const LAMPLIGHT_PIERS = {
  water: [75, 100],
  cols: [77, 81, 85, 89, 93, 97],
} as const
/** The driftwood reach: the raft waits at `from` and docks at `to` + 1. */
export const LAMPLIGHT_RAFT = {
  row: 21,
  from: 153,
  to: 223,
  speed: 0.9,
} as const
const lamplightSpan = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) =>
    Math.round(from + i * step),
  )
/**
 * The upper driftwood river, crossed on foot. Past the top raft dock's
 * checkpoint, the wharf is a longer pier room against a stronger westward
 * current, with a 4-c Cobalt rest between two piers. Two raft legs climb the
 * river two rows at a time: each raft waits below a west dock two rows above
 * its water and drifts east to its own far dock. Low lamp gantries (`spans`,
 * two blocks two rows above the water) cross each leg at head height: she
 * hops onto a gantry and drops back aboard once the raft slides out beneath
 * it, or the gantry sweeps her into the river. Glass gulls dive at each leg,
 * and 4-c Cobalt rests stand three rows above the water. Between the legs, the
 * eddy pier room runs an eastward back-current.
 */
export const LAMPLIGHT_UPPER = {
  checkpoint: { col: 236, row: 20 },
  wharf: {
    row: 21,
    water: [240, 281],
    cols: lamplightSpan(242, 278, 4),
    push: -0.9,
    cobalt: { from: 256, to: 257 },
  },
  legs: [
    {
      row: 19,
      dock: 302,
      from: 308,
      to: 467,
      speed: 0.9,
      spans: [336, 368, 400, 432],
      gulls: [322, 352, 384, 416, 448],
      rests: [
        { from: 350, to: 352 },
        { from: 414, to: 416 },
      ],
    },
    {
      row: 17,
      dock: 518,
      from: 524,
      to: 683,
      speed: 0.9,
      spans: [550, 582, 614, 646],
      gulls: [536, 562, 574, 596, 626, 638, 662, 674],
      rests: [
        { from: 566, to: 568 },
        { from: 630, to: 632 },
      ],
    },
  ],
  midCheckpoint: { col: 474, row: 18 },
  eddy: {
    row: 19,
    water: [480, 505],
    cols: lamplightSpan(482, 502, 4),
    push: 0.8,
  },
} as const
/**
 * The Lantern Terraces: past the rookery leg's far dock the river falls in
 * cascades from a high summit. She climbs terrace by terrace and leaps the
 * narrow chutes of white water between them (`floor` null), then steps down
 * to the barrel dock.
 */
export const LAMPLIGHT_TERRACES = (() => {
  let col = LAMPLIGHT_UPPER.legs[1].to + 11
  return (
    [
      [6, 15],
      [6, 13],
      [3, null],
      [8, 11],
      [6, 9],
      [3, null],
      [8, 11],
      [6, 13],
      [3, null],
      [6, 15],
      [6, 17],
      [6, 19],
    ] as const
  ).map(([width, floor]) => {
    const step = { from: col, to: col + width - 1, floor }
    col += width
    return step
  })
})()
/** The chutes between terraces run white from this row down. */
const LAMPLIGHT_TERRACE_WATER = 19
/**
 * The Gurgle rapids: past the upper river, Gurgle waits in a rain barrel
 * just before a checkpoint. Each pool's surface stands four tiles above the
 * last, behind a weir as high as the next pool, so only a mounted launch from
 * the waterline followed by a spout hop clears it; a westward current runs
 * through every pool. Without a swimmer the pools are deadly.
 */
export const LAMPLIGHT_GURGLE_RAPIDS = {
  barrel: { col: 236 + LAMPLIGHT_SHIFT, row: 20 },
  checkpoint: { col: 238 + LAMPLIGHT_SHIFT, row: 20 },
  pools: [
    { from: 241 + LAMPLIGHT_SHIFT, to: 252 + LAMPLIGHT_SHIFT, surface: 21 },
    { from: 256 + LAMPLIGHT_SHIFT, to: 267 + LAMPLIGHT_SHIFT, surface: 17 },
    { from: 271 + LAMPLIGHT_SHIFT, to: 282 + LAMPLIGHT_SHIFT, surface: 13 },
  ],
  weirs: [
    { from: 253 + LAMPLIGHT_SHIFT, to: 255 + LAMPLIGHT_SHIFT, floor: 17 },
    { from: 268 + LAMPLIGHT_SHIFT, to: 270 + LAMPLIGHT_SHIFT, floor: 13 },
    { from: 283 + LAMPLIGHT_SHIFT, to: 285 + LAMPLIGHT_SHIFT, floor: 9 },
  ],
  push: -1,
  /** The spillway steps down from the top weir to the flume bank. */
  spillway: [
    { to: 295 + LAMPLIGHT_SHIFT, floor: 9 },
    { to: 305 + LAMPLIGHT_SHIFT, floor: 13 },
    { to: 315 + LAMPLIGHT_SHIFT, floor: 17 },
  ],
} as const
/** Lay out a climb of rapids pools east from `start`, then its spillway. */
function lamplightStair(start: number, steps: readonly [number, number][]) {
  const pools: { from: number; to: number; surface: number }[] = []
  const weirs: { from: number; to: number; floor: number }[] = []
  let col = start
  for (const [surface, crest] of steps) {
    pools.push({ from: col, to: col + 11, surface })
    weirs.push({ from: col + 12, to: col + 16, floor: crest })
    col += 17
  }
  const spillway = [9, 13, 17].map((floor, i) => ({
    to: col + 8 * (i + 1) - 1,
    floor,
  }))
  return { pools, weirs, spillway, end: col + 24 }
}
/**
 * The Weir Stair: past the spillway landing, a second and higher Gurgle
 * climb. Five pools, each against a westward current, behind weirs that
 * alternate low (two rows: a launch) and tall (four rows: a launch and a
 * spout hop), up to a crest five rows below the sky; then a long spillway
 * down past cork crabs for Gurgle to slurp.
 */
export const LAMPLIGHT_WEIR_STAIR = {
  ...lamplightStair(324 + LAMPLIGHT_SHIFT, [
    [21, 19],
    [19, 15],
    [15, 13],
    [13, 9],
    [9, 5],
  ]),
  push: -1,
}
/** The bed under every rapids pool and flume reach. */
const LAMPLIGHT_POOL_BED = 23
function lamplightPool(col: number) {
  return [...LAMPLIGHT_GURGLE_RAPIDS.pools, ...LAMPLIGHT_WEIR_STAIR.pools].find(
    (pool) => col >= pool.from && col <= pool.to,
  )
}
/** Where the Lamplight Flume begins, past the Weir Stair's spillway. */
const LAMPLIGHT_FLUME_START = LAMPLIGHT_WEIR_STAIR.end + 8
type LamplightFlumeSegment = {
  kind: 'open' | 'culvert' | 'post'
  from: number
  to: number
  /** A post's top row. */
  top: number
}
/** Lay a flume reach out east from `start`: open water, culverts and posts. */
function lamplightFlume(
  start: number,
  plan: readonly (
    readonly ['open' | 'culvert', number] | readonly ['post', number, number]
  )[],
): LamplightFlumeSegment[] {
  let col = start
  return plan.map((step) => {
    const [kind, width] = step
    const top = step.length === 3 ? step[2] : 0
    const segment = { kind, from: col, to: col + width - 1, top }
    col += width
    return segment
  })
}
/** Each run of water between posts carries one switching current. */
function lamplightStretches(segments: LamplightFlumeSegment[]) {
  const stretches: { from: number; to: number }[] = []
  for (const segment of segments) {
    const last = stretches[stretches.length - 1]
    if (segment.kind === 'post') continue
    if (last && last.to === segment.from - 1) last.to = segment.to
    else stretches.push({ from: segment.from, to: segment.to })
  }
  return stretches
}
const LAMPLIGHT_SLALOM_CULVERTS = [
  18, 22, 20, 24, 18, 22, 20, 24, 18, 22, 20, 24,
]
const LAMPLIGHT_SLALOM_PLAN = [
  ['open', 6] as const,
  ...LAMPLIGHT_SLALOM_CULVERTS.flatMap((width, i) => [
    ['culvert', width] as const,
    ['open', 4] as const,
    ...(i < LAMPLIGHT_SLALOM_CULVERTS.length - 1
      ? [['post', 2, i % 2 ? 17 : 19] as const, ['open', 5] as const]
      : []),
  ]),
]
const LAMPLIGHT_TURNING = lamplightFlume(LAMPLIGHT_FLUME_START, [
  ['open', 6],
  ['culvert', 16],
  ['open', 4],
  ['post', 2, 19],
  ['open', 5],
  ['culvert', 18],
  ['open', 4],
  ['post', 2, 17],
  ['open', 5],
  ['culvert', 20],
  ['open', 4],
])
const LAMPLIGHT_TURNING_END =
  LAMPLIGHT_TURNING[LAMPLIGHT_TURNING.length - 1]!.to
/**
 * The Lamplight Flume: past the spillway the river runs through low stone
 * culverts between posts. Every reach of flume water carries a switching
 * current: downstream (east) for `every` ticks, then a sweeping upstream
 * (west) stronger than Gurgle's stroke for `every` ticks, with flashing amber
 * streaks and arrows `warn` ticks before each turn. A culvert's roof stands
 * three rows above the surface, so a mounted swimmer fits under it but can't
 * launch there; a low post (two rows above the water) takes a launch, a tall
 * one (four rows) a launch and a spout hop. Each post's east face is the only
 * shelter from the upstream sweep.
 *
 * The Turning Pool teaches it against a safe west bank. The slalom Test
 * starts across the falls: its entry pool's west lip pours into a chasm, so
 * the upstream sweep carries a rider caught there over the falls.
 */
export const LAMPLIGHT_FLUME = {
  surface: 21,
  roof: 18,
  downstream: 1.4,
  upstream: -4.4,
  every: 150,
  warn: 50,
  turning: LAMPLIGHT_TURNING,
  /** The Turning Pool's exit bank, with the checkpoint before the Test. */
  bank: {
    from: LAMPLIGHT_TURNING_END + 1,
    to: LAMPLIGHT_TURNING_END + 15,
    floor: 19,
  },
  checkpoint: { col: LAMPLIGHT_TURNING_END + 8, row: 18 },
  falls: { from: LAMPLIGHT_TURNING_END + 16, to: LAMPLIGHT_TURNING_END + 18 },
  slalom: lamplightFlume(LAMPLIGHT_TURNING_END + 19, LAMPLIGHT_SLALOM_PLAN),
}
const LAMPLIGHT_SLALOM_END =
  LAMPLIGHT_FLUME.slalom[LAMPLIGHT_FLUME.slalom.length - 1]!.to
/** The goal bank: a tall wall out of the last slalom reach, then the goal. */
export const LAMPLIGHT_GOAL = {
  bank: { from: LAMPLIGHT_SLALOM_END + 1, floor: 17 },
  goal: { col: LAMPLIGHT_SLALOM_END + 9, row: 16 },
} as const
const LAMPLIGHT_COLS = LAMPLIGHT_GOAL.goal.col + 10
/** Every flume reach's switching currents, Turning Pool first. */
export const LAMPLIGHT_FLUME_CURRENTS = [
  ...lamplightStretches(LAMPLIGHT_FLUME.turning),
  // The slalom's first current runs on over the falls, so its sweep carries
  // a rider who bobs off the lip out over the chasm.
  ...lamplightStretches(LAMPLIGHT_FLUME.slalom).map((stretch, i) =>
    i ? stretch : { ...stretch, from: LAMPLIGHT_FLUME.falls.from },
  ),
].map((stretch) => ({
  ...stretch,
  // A mounted swimmer's body rides a row above the waterline.
  top: LAMPLIGHT_FLUME.surface - 1,
  bottom: LAMPLIGHT_POOL_BED - 1,
  push: LAMPLIGHT_FLUME.downstream,
  flip: {
    push: LAMPLIGHT_FLUME.upstream,
    every: LAMPLIGHT_FLUME.every,
    warn: LAMPLIGHT_FLUME.warn,
  },
}))
function lamplightFlumeSegment(col: number) {
  return [...LAMPLIGHT_FLUME.turning, ...LAMPLIGHT_FLUME.slalom].find(
    (segment) => col >= segment.from && col <= segment.to,
  )
}
type LamplightColumn = {
  /** The top row of ground (or a pool's bed); null for open water or air. */
  floor: number | null
  /** The top row of water, which runs down to the floor. */
  water?: number
  /** Culvert roof: solid from the top of the stage down to this row. */
  roof?: number
}
/** Terrace floors, water and roofs, column by column, west to east. */
function lamplightColumn(col: number): LamplightColumn {
  const { wharf, legs, eddy } = LAMPLIGHT_UPPER
  const reaches: [number, number, number][] = [
    [LAMPLIGHT_PIERS.water[0], LAMPLIGHT_PIERS.water[1], LAMPLIGHT_RAFT.row],
    [LAMPLIGHT_RAFT.from, LAMPLIGHT_RAFT.to, LAMPLIGHT_RAFT.row],
    [wharf.water[0], wharf.water[1], wharf.row],
    [eddy.water[0], eddy.water[1], eddy.row],
    ...legs.map((leg): [number, number, number] => [leg.from, leg.to, leg.row]),
  ]
  for (const [from, to, row] of reaches)
    if (col >= from && col <= to) return { floor: null, water: row }
  if (col >= 27 && col <= 34) return { floor: 19 }
  if (col >= 35 && col <= 42) return { floor: 17 }
  if (col >= 43 && col <= 52) return { floor: 15 }
  if (col >= 53 && col <= 60) return { floor: 17 }
  if (col >= 61 && col <= 68) return { floor: 19 }
  // The raft's west dock stands above the reach, so she drops onto the deck.
  if (col >= 141 && col <= 145) return { floor: 19 }
  if (col >= 146 && col < LAMPLIGHT_RAFT.from) return { floor: 18 }
  // Steps up to each raft leg's west dock, two rows above its water.
  for (const leg of legs) {
    if (col >= leg.dock && col < leg.from) return { floor: leg.row - 2 }
    if (col >= leg.dock - 4 && col < leg.dock) return { floor: leg.row }
    // Each far dock sits level with its raft's deck.
    if (col > leg.to && col <= leg.to + 10) return { floor: leg.row }
  }
  if (col > legs[0].to && col < legs[1].dock - 4) return { floor: legs[0].row }
  const terrace = LAMPLIGHT_TERRACES.find(
    (step) => col >= step.from && col <= step.to,
  )
  if (terrace)
    return terrace.floor === null
      ? { floor: null, water: LAMPLIGHT_TERRACE_WATER }
      : { floor: terrace.floor }
  const pool = lamplightPool(col)
  if (pool) return { floor: LAMPLIGHT_POOL_BED, water: pool.surface }
  for (const climb of [LAMPLIGHT_GURGLE_RAPIDS, LAMPLIGHT_WEIR_STAIR]) {
    const weir = climb.weirs.find((step) => col >= step.from && col <= step.to)
    if (weir) return { floor: weir.floor }
    const top = climb.weirs[climb.weirs.length - 1]!
    const spill = climb.spillway.find((step) => col > top.to && col <= step.to)
    if (spill) return { floor: spill.floor }
  }
  const segment = lamplightFlumeSegment(col)
  if (segment?.kind === 'post') return { floor: segment.top }
  if (segment)
    return {
      floor: LAMPLIGHT_POOL_BED,
      water: LAMPLIGHT_FLUME.surface,
      ...(segment.kind === 'culvert' ? { roof: LAMPLIGHT_FLUME.roof } : {}),
    }
  const { bank, falls } = LAMPLIGHT_FLUME
  if (col >= bank.from && col <= bank.to) return { floor: bank.floor }
  if (col >= falls.from && col <= falls.to) return { floor: null }
  if (col >= LAMPLIGHT_GOAL.bank.from)
    return { floor: LAMPLIGHT_GOAL.bank.floor }
  return { floor: 21 }
}
/** Rapids Freeze: the tap on the west raft dock, the Pearl on the top dock. */
export const LAMPLIGHT_FREEZE = {
  tap: { col: 148, row: 18 },
  pearl: { col: 228, row: 21 },
} as const
/** The summit Gear: two one-way ledges climb from the top cascade terrace. */
export const LAMPLIGHT_GEAR = {
  ledges: [
    { row: 11, from: 44, to: 45 },
    { row: 7, from: 49, to: 50 },
  ],
  gear: { col: 50, row: 3 },
} as const
/** Cobalt rests: 4-c's switch blocks stand over the reach once it is cleared. */
export const LAMPLIGHT_COBALT_RESTS = [
  { chapel: '4-c', row: 18, from: 186, to: 188 },
  { chapel: '4-c', row: 18, from: 204, to: 206 },
] as const
/** The upper river's Cobalt rests: the wharf's and each raft leg's. */
export const LAMPLIGHT_UPPER_COBALT = [
  {
    chapel: '4-c',
    // A stone a row above the water, a step up from the piers either side.
    row: LAMPLIGHT_UPPER.wharf.row - 1,
    ...LAMPLIGHT_UPPER.wharf.cobalt,
  },
  ...LAMPLIGHT_UPPER.legs.flatMap((leg) =>
    leg.rests.map((rest) => ({ chapel: '4-c', row: leg.row - 3, ...rest })),
  ),
]
const lamplightLine = (cols: readonly number[], row: number, glyph: string) =>
  cols.map((col): [number, number, string] => [col, row, glyph])
const LAMPLIGHT_ITEMS: [number, number, string][] = [
  [2, 20, '@'],
  ...lamplightLine([8, 9, 10, 11, 12], 18, 'o'),
  [20, 20, 'k'],
  [30, 18, 'o'],
  [38, 16, 'o'],
  ...lamplightLine([46, 47, 48, 49], 14, 'o'),
  ...LAMPLIGHT_GEAR.ledges.flatMap(({ row, from, to }) =>
    lamplightLine(
      Array.from({ length: to - from + 1 }, (_, i) => from + i),
      row,
      '=',
    ),
  ),
  [LAMPLIGHT_GEAR.gear.col, LAMPLIGHT_GEAR.gear.row, '*'],
  [57, 16, 'k'],
  [64, 18, 'o'],
  ...lamplightLine([...LAMPLIGHT_PIERS.cols], 18, 'o'),
  [84, 23, 'm'],
  [92, 23, 'm'],
  [106, 20, 'K'],
  ...lamplightLine([116, 117, 118, 119, 120, 121], 17, '='),
  ...lamplightLine([117, 118, 119, 120], 16, 'o'),
  [124, 20, '+'],
  [132, 13, 'u'],
  [140, 20, 'k'],
  ...lamplightLine([165, 177, 189, 201, 213], 13, 'u'),
  ...lamplightLine([161, 169, 185, 193, 209, 217], 17, 'o'),
  ...lamplightLine([230, 231, 232], 18, 'o'),
  // The upper river: wharf, two raft legs and the eddy room.
  [LAMPLIGHT_UPPER.checkpoint.col, LAMPLIGHT_UPPER.checkpoint.row, 'K'],
  ...lamplightLine(LAMPLIGHT_UPPER.wharf.cols, 18, 'o'),
  [262, 13, 'u'],
  [286, 20, '+'],
  [292, 20, 'k'],
  ...LAMPLIGHT_UPPER.legs.flatMap((leg) => [
    ...leg.spans.flatMap((col) => [
      ...lamplightLine([col, col + 1], leg.row - 2, 'B'),
      [col, leg.row - 3, 'o'] as [number, number, string],
    ]),
    ...lamplightLine(leg.gulls, leg.row - 8, 'u'),
    ...lamplightLine(
      leg.spans.map((col) => col + 16),
      leg.row - 2,
      'o',
    ),
  ]),
  [LAMPLIGHT_UPPER.midCheckpoint.col, LAMPLIGHT_UPPER.midCheckpoint.row, 'K'],
  ...lamplightLine(LAMPLIGHT_UPPER.eddy.cols, 16, 'o'),
  [510, 18, '+'],
  ...LAMPLIGHT_TERRACES.filter((step) => step.floor === 11).map(
    (step): [number, number, string] => [step.from + 4, 10, 'k'],
  ),
  ...LAMPLIGHT_TERRACES.filter((step) => step.floor === 9).flatMap((step) =>
    lamplightLine([step.from + 1, step.from + 3, step.from + 5], 6, 'o'),
  ),
  // The Gurgle half: barrel dock, rapids and spillway.
  [LAMPLIGHT_GURGLE_RAPIDS.checkpoint.col, 20, 'K'],
  ...LAMPLIGHT_GURGLE_RAPIDS.pools.flatMap((pool) =>
    lamplightLine(
      [pool.from + 4, pool.from + 6, pool.from + 8],
      pool.surface - 2,
      'o',
    ),
  ),
  ...LAMPLIGHT_GURGLE_RAPIDS.weirs.map((weir): [number, number, string] => [
    weir.from + 1,
    weir.floor - 3,
    'o',
  ]),
  ...lamplightLine(
    [290, 291, 292].map((col) => col + LAMPLIGHT_SHIFT),
    7,
    'o',
  ),
  [300 + LAMPLIGHT_SHIFT, 12, 'k'],
  [310 + LAMPLIGHT_SHIFT, 16, 'k'],
  [320 + LAMPLIGHT_SHIFT, 20, '+'],
  ...LAMPLIGHT_WEIR_STAIR.pools.flatMap((pool) =>
    lamplightLine(
      [pool.from + 4, pool.from + 6, pool.from + 8],
      pool.surface - 2,
      'o',
    ),
  ),
  ...LAMPLIGHT_WEIR_STAIR.spillway.map((step, i): [number, number, string] => [
    step.to - 3,
    8 + 4 * i,
    'k',
  ]),
  // The flume: a lamplit coin line through every culvert.
  ...[...LAMPLIGHT_FLUME.turning, ...LAMPLIGHT_FLUME.slalom]
    .filter((segment) => segment.kind === 'culvert')
    .flatMap((segment) =>
      lamplightLine(
        lamplightSpan(segment.from + 2, segment.to - 2, 4),
        LAMPLIGHT_FLUME.surface - 1,
        'o',
      ),
    ),
  [LAMPLIGHT_FLUME.checkpoint.col, LAMPLIGHT_FLUME.checkpoint.row, 'K'],
  [LAMPLIGHT_FLUME.bank.from + 3, LAMPLIGHT_FLUME.bank.floor - 1, '+'],
  [LAMPLIGHT_GOAL.goal.col, LAMPLIGHT_GOAL.goal.row, 'G'],
]
function lamplightRows(): string[] {
  const grid = Array.from({ length: 24 }, (_, row) =>
    Array.from({ length: LAMPLIGHT_COLS }, (_, col): string => {
      const { floor, water, roof } = lamplightColumn(col)
      if (roof !== undefined && row <= roof) return '#'
      if (floor !== null && row >= floor) return '#'
      return water !== undefined && row >= water ? 'w' : '.'
    }),
  )
  for (const [col, row, glyph] of LAMPLIGHT_ITEMS) grid[row]![col] = glyph
  return grid.map((line) => line.join(''))
}
export const LAMPLIGHT_RAPIDS: StageDef = {
  code: LAMPLIGHT_NODE_ID,
  name: 'Lamplight Rapids',
  hostWorld: 2,
  sinkingPiers: {
    row: 21,
    cols: [...LAMPLIGHT_PIERS.cols],
    current: {
      from: LAMPLIGHT_PIERS.water[0],
      to: LAMPLIGHT_PIERS.water[1],
      push: -0.6,
    },
    rooms: [LAMPLIGHT_UPPER.wharf, LAMPLIGHT_UPPER.eddy].map((room) => ({
      row: room.row,
      cols: [...room.cols],
      current: { from: room.water[0], to: room.water[1], push: room.push },
    })),
  },
  raftRide: { ...LAMPLIGHT_RAFT },
  raftLegs: LAMPLIGHT_UPPER.legs.map(({ row, from, to, speed }) => ({
    row,
    from,
    to,
    speed,
  })),
  gurgleBarrel: { ...LAMPLIGHT_GURGLE_RAPIDS.barrel },
  currents: [
    ...LAMPLIGHT_GURGLE_RAPIDS.pools.map((pool) => ({
      from: pool.from,
      to: pool.to,
      // A mounted swimmer's body rides a row above the waterline.
      top: pool.surface - 1,
      bottom: LAMPLIGHT_POOL_BED - 1,
      push: LAMPLIGHT_GURGLE_RAPIDS.push,
    })),
    ...LAMPLIGHT_WEIR_STAIR.pools.map((pool) => ({
      from: pool.from,
      to: pool.to,
      top: pool.surface - 1,
      bottom: LAMPLIGHT_POOL_BED - 1,
      push: LAMPLIGHT_WEIR_STAIR.push,
    })),
    ...LAMPLIGHT_FLUME_CURRENTS,
  ],
  switchBlocks: [...LAMPLIGHT_COBALT_RESTS, ...LAMPLIGHT_UPPER_COBALT].map(
    (rest) => ({ ...rest }),
  ),
  wildwater: {
    name: 'Rapids Freeze',
    tap: { ...LAMPLIGHT_FREEZE.tap },
    pearl: { ...LAMPLIGHT_FREEZE.pearl },
    steps: [],
    freeze: {
      row: LAMPLIGHT_RAFT.row,
      from: LAMPLIGHT_RAFT.from,
      to: LAMPLIGHT_RAFT.to,
    },
  },
  rows: lamplightRows(),
}

// Gen-2 node 4-2 is a new fairground course (GEN2-WORLDS.md 4-2), distinct
// from the Gen-1 stage code 4-2 (Cottongear Coaster, now node 4-3).
export const STRONGMAN_NODE_ID = '4-2'
const STRONGMAN_FLOOR = 21
/** Ballast Boots wait on the midway's first stall. */
export const STRONGMAN_BOOTS = { col: 12, row: 20 } as const
/** The midway belts: west-running conveyors the boots stride straight across. */
export const STRONGMAN_BELTS = [
  { from: 30, to: 69, dir: '<' },
  { from: 226, to: 249, dir: '<' },
  { from: 256, to: 275, dir: '>' },
] as const
/**
 * The strongman stage: a raised boardwalk whose cracked boards break under a
 * Ballast Boots slam, dropping her into the under-stage basement. Its east
 * end climbs back up through a one-way hatch, so the basement is optional.
 */
export const STRONGMAN_STAGE = {
  left: 90,
  right: 170,
  deck: 15,
  cracked: [110, 111, 112],
  steps: [
    { from: 84, to: 85, top: 19 },
    { from: 87, to: 88, top: 17 },
  ],
  basement: { from: 92, to: 168, top: 16, bottom: 20 },
  stairs: [
    { from: 160, to: 161, top: 20 },
    { from: 163, to: 164, top: 19 },
  ],
  hatch: [162, 163, 164, 165, 166],
} as const
/** The weigh-in tent: the mid checkpoint under a striped canvas roof. */
export const STRONGMAN_TENT = {
  from: 192,
  to: 212,
  roof: 14,
  checkpoint: 202,
} as const
/**
 * The tallest high-striker: its bell tops a mast too high for a plain jump.
 * A Ballast Boots landing on its pad rings the bell and raises the high
 * ledge; Springstep from the Thermos beyond it then banks the boots in the
 * reserve and clears the last leap to the Golden Gear.
 */
export const STRONGMAN_STRIKER = {
  pad: { from: 270, to: 272, row: STRONGMAN_FLOOR },
  bell: { col: 271, row: 9 },
  springstep: 277,
  low: { from: 280, to: 282, row: 17 },
  high: { from: 287, to: 289, row: 13 },
  mast: { cols: [294, 295], top: 7, bottom: 16 },
  gear: { col: 294, row: 6 },
} as const
/** The midway's practice striker: the boots' first bell, before the belts. */
export const STRONGMAN_PRACTICE_STRIKER = {
  pad: { from: 20, to: 22, row: STRONGMAN_FLOOR },
  bell: { col: 21, row: 12 },
} as const
/**
 * The golem catapult (the course's Test): a gasket golem rests on the low
 * east end of a seesaw. Fresh boots wait on the stall before it (Springstep
 * from the high-striker climb is still on). A Ballast Boots landing on the raised west end tosses
 * the golem straight up; it comes back down on the east end, now raised, and
 * its weight flips the plank again, launching her from the west end up to
 * the prize ledge above the hopping block.
 */
export const STRONGMAN_SEESAW = {
  pivot: 314,
  arm: 3,
  row: 20,
  lift: 2,
  down: 'right',
  boots: 300,
  block: { from: 305, to: 306, top: 17 },
  golem: 316,
  prize: { from: 307, to: 313, row: 8 },
} as const
/** A second pair of boots past the tent, for a run resumed at the checkpoint. */
export const STRONGMAN_TENT_BOOTS = { col: 218, row: 20 } as const
/**
 * Big Top Gravity (the course's Wildwater), between the stage and the tent:
 * fresh boots, the Wild Tap, a crate wall too tall for a tripled-gravity hop
 * and the crate cage that holds the Pearl. Under ordinary gravity she hops
 * both; under the Big Top only the boots' smash gets her through.
 */
export const STRONGMAN_BIG_TOP = {
  boots: 173,
  tap: { col: 176, row: STRONGMAN_FLOOR },
  wall: { col: 182, top: 18 },
  cage: { from: 185, to: 189, top: 17 },
  pearl: { col: 187, row: STRONGMAN_FLOOR },
} as const
const STRONGMAN_GOLEMS = [78, 222, 240, 262] as const
/**
 * The fairground finale: four authored acts east of the golem catapult that
 * carry the course to its full length. Ring-Toss Row hops stall roofs over
 * sawdust pits; the Barker Belts run both ways under ballast-proof boots;
 * the Funhouse floor's cracked boards drop a booted heroine into a mirror
 * hall of tokens with a one-way hatch back up, past a second checkpoint;
 * the Ferris Steps climb and fall to the closing gate.
 */
export const STRONGMAN_FINALE = {
  start: 330,
  ringToss: {
    pits: [
      { from: 344, to: 346 },
      { from: 362, to: 364 },
      { from: 380, to: 382 },
      { from: 398, to: 400 },
    ],
    stalls: [
      { from: 350, to: 355, roof: 16 },
      { from: 368, to: 373, roof: 16 },
      { from: 386, to: 391, roof: 16 },
    ],
    crabs: [358, 376, 394],
  },
  barker: {
    boots: 410,
    belts: [
      { from: 416, to: 439, dir: '<' },
      { from: 446, to: 469, dir: '>' },
      { from: 476, to: 499, dir: '<' },
    ],
    golems: [442, 472, 503],
  },
  funhouse: {
    checkpoint: 512,
    boots: 518,
    steps: [
      { from: 522, to: 523, top: 19 },
      { from: 525, to: 526, top: 17 },
    ],
    left: 528,
    right: 600,
    deck: 15,
    cracked: [540, 541, 542],
    hall: { from: 530, to: 598, top: 16, bottom: 20 },
    stairs: [
      { from: 588, to: 589, top: 20 },
      { from: 591, to: 592, top: 19 },
    ],
    hatch: [590, 591, 592, 593, 594],
    exit: [
      { from: 601, to: 602, top: 17 },
      { from: 603, to: 604, top: 19 },
    ],
  },
  ferris: {
    steps: [
      { from: 616, to: 621, top: 19 },
      { from: 622, to: 627, top: 17 },
      { from: 628, to: 633, top: 15 },
      { from: 634, to: 639, top: 13 },
      { from: 640, to: 645, top: 15 },
      { from: 646, to: 651, top: 17 },
      { from: 652, to: 657, top: 19 },
    ],
    gondolas: [
      { from: 629, to: 632, row: 9 },
      { from: 641, to: 644, row: 9 },
    ],
    gulls: [626, 648],
  },
  gate: { golems: [1268, 1284], goal: 1300 },
  cols: 1306,
} as const
const STRONGMAN_COLS = STRONGMAN_FINALE.cols
/**
 * The sideshow encore: five more authored acts between the Ferris Steps and
 * the closing gate, so the full course plays at medium expert pacing. The
 * Carousel Rise climbs painted-horse steps under a ring of prize ledges;
 * Dunk Tank Row hops open tanks past a patrolling golem; the Tightrope
 * Trestles cross narrow pillars over the void under circling gulls, past the
 * third checkpoint; the Calliope Belts run both ways under fresh boots; and
 * the Coconut Shy hops stall roofs over its pits past scuttling crabs.
 */
export const STRONGMAN_SIDESHOW_START = 662
export const STRONGMAN_SIDESHOW_ACT_WIDTH = 120
export const STRONGMAN_SIDESHOW = [
  {
    name: 'Carousel Rise',
    steps: [
      { from: 14, to: 21, top: 19 },
      { from: 22, to: 29, top: 17 },
      { from: 30, to: 37, top: 15 },
      { from: 38, to: 45, top: 17 },
      { from: 46, to: 53, top: 19 },
      { from: 70, to: 77, top: 19 },
      { from: 78, to: 85, top: 17 },
      { from: 86, to: 93, top: 19 },
    ],
    ledges: [{ from: 31, to: 36, row: 10 }],
    crabs: [60, 104],
  },
  {
    name: 'Dunk Tank Row',
    pits: [
      { from: 12, to: 14 },
      { from: 32, to: 34 },
      { from: 52, to: 54 },
      { from: 72, to: 74 },
      { from: 92, to: 94 },
    ],
    golems: [42, 82],
  },
  {
    name: 'Tightrope Trestles',
    checkpoint: 4,
    pillars: { from: 14, to: 103, top: 17, width: 4, gap: 3 },
    gulls: [36, 70],
  },
  {
    name: 'Calliope Belts',
    boots: 6,
    belts: [
      { from: 12, to: 35, dir: '>' },
      { from: 42, to: 65, dir: '<' },
      { from: 72, to: 95, dir: '>' },
    ],
    golems: [38, 68, 100],
  },
  {
    name: 'Coconut Shy',
    pits: [
      { from: 16, to: 18 },
      { from: 40, to: 42 },
      { from: 64, to: 66 },
      { from: 88, to: 90 },
    ],
    stalls: [
      { from: 22, to: 27, roof: 16 },
      { from: 46, to: 51, roof: 16 },
      { from: 70, to: 75, roof: 16 },
    ],
    golems: [],
    crabs: [32, 56, 80, 104],
  },
] as const
export const STRONGMAN_SIDESHOW_END =
  STRONGMAN_SIDESHOW_START +
  STRONGMAN_SIDESHOW.length * STRONGMAN_SIDESHOW_ACT_WIDTH

function strongmanRows(): string[] {
  const grid: string[][] = Array.from({ length: 24 }, (_, row) =>
    Array.from({ length: STRONGMAN_COLS }, () =>
      row >= STRONGMAN_FLOOR ? '#' : '.',
    ),
  )
  const put = (col: number, row: number, glyph: string) => {
    grid[row]![col] = glyph
  }
  const fill = (
    from: number,
    to: number,
    top: number,
    bottom: number,
    glyph: string,
  ) => {
    for (let row = top; row <= bottom; row++)
      for (let col = from; col <= to; col++) put(col, row, glyph)
  }
  for (const belt of STRONGMAN_BELTS)
    fill(belt.from, belt.to, STRONGMAN_FLOOR, STRONGMAN_FLOOR, belt.dir)
  const stage = STRONGMAN_STAGE
  for (const step of stage.steps) fill(step.from, step.to, step.top, 20, '#')
  fill(stage.left, stage.right, stage.deck, 20, '#')
  const { basement } = stage
  fill(basement.from, basement.to, basement.top, basement.bottom, '.')
  for (const stair of stage.stairs)
    fill(stair.from, stair.to, stair.top, basement.bottom, '#')
  for (const col of stage.cracked) put(col, stage.deck, 'c')
  for (const col of stage.hatch) put(col, stage.deck, '=')
  for (let col = basement.from + 2; col < stage.stairs[0].from; col += 3)
    put(col, 19, 'o')
  put(140, 20, '+')
  const tent = STRONGMAN_TENT
  fill(tent.from, tent.to, tent.roof, tent.roof, 'B')
  for (let col = tent.from + 3; col < tent.to - 2; col += 4) put(col, 18, 'o')
  put(tent.checkpoint, 20, 'K')
  const striker = STRONGMAN_STRIKER
  fill(striker.low.from, striker.low.to, striker.low.row, striker.low.row, '=')
  for (const col of striker.mast.cols)
    fill(col, col, striker.mast.top, striker.mast.bottom, 'B')
  put(striker.springstep, 20, '1')
  put(striker.gear.col, striker.gear.row, '*')
  const seesaw = STRONGMAN_SEESAW
  fill(seesaw.block.from, seesaw.block.to, seesaw.block.top, 20, '#')
  const prize = seesaw.prize
  fill(prize.from, prize.to, prize.row, prize.row, '=')
  for (let col = prize.from; col <= prize.to; col += 2)
    put(col, prize.row - 1, 'o')
  // The plank at rest (the engine relays it as it flips): west end raised.
  const high = seesaw.row - seesaw.lift
  fill(seesaw.pivot - seesaw.arm, seesaw.pivot - 1, high, high, '=')
  fill(seesaw.pivot + 1, seesaw.pivot + seesaw.arm, seesaw.row, seesaw.row, '=')
  put(seesaw.golem, seesaw.row - 1, 'j')
  const bigTop = STRONGMAN_BIG_TOP
  put(bigTop.boots, 20, '5')
  fill(bigTop.wall.col, bigTop.wall.col, bigTop.wall.top, 20, 'c')
  const cage = bigTop.cage
  fill(cage.from, cage.to, cage.top, cage.top, 'c')
  fill(cage.from, cage.from, cage.top, 20, 'c')
  fill(cage.to, cage.to, cage.top, 20, 'c')
  put(seesaw.boots, 20, '5')
  for (let col = 36; col <= 64; col += 4) put(col, 18, 'o')
  for (let col = 96; col <= 160; col += 8) put(col, 13, 'o')
  for (const col of STRONGMAN_GOLEMS) put(col, 20, 'j')
  for (let col = 8; col <= 11; col++) put(col, 17, 'o')
  put(2, 20, '@')
  put(STRONGMAN_BOOTS.col, STRONGMAN_BOOTS.row, '5')
  put(STRONGMAN_TENT_BOOTS.col, STRONGMAN_TENT_BOOTS.row, '5')
  const finale = STRONGMAN_FINALE
  const ring = finale.ringToss
  for (const pit of ring.pits) fill(pit.from, pit.to, STRONGMAN_FLOOR, 23, '.')
  for (const stall of ring.stalls) {
    fill(stall.from, stall.to, stall.roof, stall.roof, 'B')
    for (let col = stall.from + 1; col < stall.to; col += 2)
      put(col, stall.roof - 1, 'o')
  }
  for (const col of ring.crabs) put(col, 20, 'k')
  const barker = finale.barker
  put(barker.boots, 20, '5')
  for (const belt of barker.belts) {
    fill(belt.from, belt.to, STRONGMAN_FLOOR, STRONGMAN_FLOOR, belt.dir)
    for (let col = belt.from + 4; col <= belt.to - 4; col += 5)
      put(col, 18, 'o')
  }
  for (const col of barker.golems) put(col, 20, 'j')
  const fun = finale.funhouse
  put(fun.checkpoint, 20, 'K')
  put(fun.boots, 20, '5')
  for (const step of fun.steps) fill(step.from, step.to, step.top, 20, '#')
  fill(fun.left, fun.right, fun.deck, 20, '#')
  fill(fun.hall.from, fun.hall.to, fun.hall.top, fun.hall.bottom, '.')
  for (const stair of fun.stairs)
    fill(stair.from, stair.to, stair.top, fun.hall.bottom, '#')
  for (const col of fun.cracked) put(col, fun.deck, 'c')
  for (const col of fun.hatch) put(col, fun.deck, '=')
  for (let col = fun.hall.from + 2; col < fun.stairs[0].from; col += 3)
    put(col, 19, 'o')
  put(566, 20, '+')
  for (const step of fun.exit) fill(step.from, step.to, step.top, 20, '#')
  for (let col = fun.left + 2; col <= fun.right - 2; col += 8)
    put(col, fun.deck - 2, 'o')
  const ferris = finale.ferris
  for (const step of ferris.steps) {
    fill(step.from, step.to, step.top, 20, '#')
    put(step.from + 3, step.top - 2, 'o')
  }
  for (const car of ferris.gondolas) {
    fill(car.from, car.to, car.row, car.row, '=')
    for (let col = car.from; col <= car.to; col++) put(col, car.row - 1, 'o')
  }
  for (const col of ferris.gulls) put(col, 8, 'u')
  STRONGMAN_SIDESHOW.forEach((act, index) => {
    const base = STRONGMAN_SIDESHOW_START + index * STRONGMAN_SIDESHOW_ACT_WIDTH
    const end = base + STRONGMAN_SIDESHOW_ACT_WIDTH
    if ('steps' in act) {
      for (const step of act.steps) {
        fill(base + step.from, base + step.to, step.top, 20, '#')
        put(base + step.from + 3, step.top - 2, 'o')
      }
      for (const ledge of act.ledges) {
        fill(base + ledge.from, base + ledge.to, ledge.row, ledge.row, '=')
        for (let col = ledge.from; col <= ledge.to; col++)
          put(base + col, ledge.row - 1, 'o')
      }
      for (const col of act.crabs) put(base + col, 20, 'k')
    }
    if ('pits' in act) {
      for (const pit of act.pits) {
        fill(base + pit.from, base + pit.to, STRONGMAN_FLOOR, 23, '.')
        put(base + pit.from + 1, 17, 'o')
      }
      for (const col of act.golems) put(base + col, 20, 'j')
      if ('stalls' in act) {
        for (const stall of act.stalls) {
          fill(base + stall.from, base + stall.to, stall.roof, stall.roof, 'B')
          for (let col = stall.from + 1; col < stall.to; col += 2)
            put(base + col, stall.roof - 1, 'o')
        }
        for (const col of act.crabs) put(base + col, 20, 'k')
      }
    }
    if ('pillars' in act) {
      const p = act.pillars
      put(base + act.checkpoint, 20, 'K')
      fill(base + p.from, base + p.to, STRONGMAN_FLOOR, 23, '.')
      for (
        let col = p.from;
        col + p.width - 1 <= p.to;
        col += p.width + p.gap
      ) {
        fill(base + col, base + col + p.width - 1, p.top, 23, '#')
        put(base + col + 1, p.top - 2, 'o')
      }
      // The trestles land on a pillar flush with the far platform.
      fill(base + p.to - p.width + 1, base + p.to, p.top, 23, '#')
      fill(base + p.to + 1, end - 1, p.top, 20, '#')
      for (const col of act.gulls) put(base + col, 8, 'u')
    }
    if ('belts' in act) {
      put(base + act.boots, 20, '5')
      for (const belt of act.belts) {
        fill(
          base + belt.from,
          base + belt.to,
          STRONGMAN_FLOOR,
          STRONGMAN_FLOOR,
          belt.dir,
        )
        for (let col = belt.from + 4; col <= belt.to - 4; col += 5)
          put(base + col, 18, 'o')
      }
      for (const col of act.golems) put(base + col, 20, 'j')
    }
  })
  for (const col of finale.gate.golems) put(col, 20, 'j')
  put(finale.gate.goal, 20, 'G')
  return grid.map((line) => line.join(''))
}

export const STRONGMAN_ALLEY: StageDef = {
  code: '4-alley',
  name: 'Strongman Alley',
  strikers: [
    {
      pad: { ...STRONGMAN_PRACTICE_STRIKER.pad },
      bell: { ...STRONGMAN_PRACTICE_STRIKER.bell },
    },
    {
      pad: { ...STRONGMAN_STRIKER.pad },
      bell: { ...STRONGMAN_STRIKER.bell },
      reveal: { ...STRONGMAN_STRIKER.high },
    },
  ],
  seesaws: [
    {
      pivot: STRONGMAN_SEESAW.pivot,
      arm: STRONGMAN_SEESAW.arm,
      row: STRONGMAN_SEESAW.row,
      lift: STRONGMAN_SEESAW.lift,
      down: STRONGMAN_SEESAW.down,
    },
  ],
  wildwater: {
    name: 'Big Top Gravity',
    tap: { ...STRONGMAN_BIG_TOP.tap },
    pearl: { ...STRONGMAN_BIG_TOP.pearl },
    steps: [],
    bigTop: true,
  },
  rows: strongmanRows(),
}

/**
 * Airship Sorting Yard (5-3, GEN2-WORLDS.md): the Gen-1 yard spine ends at a
 * row of moored airships whose decks are nothing but cargo crates over open
 * hulls, under a forced scroll. A crate holds her only a moment once she
 * stands on it, then falls away (the subversion of Gen-1's falling cargo).
 * Ship one's bow hatch drops into the cargo hold, where the Gear waits sealed
 * in a parcel that opens only on the next ship's sorting bay, so she carries
 * it across ship one's crates, the sorting crane (the mid checkpoint, whose
 * hook swings her over the gap) and onto ship two. A tap under ship two's
 * foremast starts Cargo Rains Up: crates fall upward, lifting her to a
 * rigging walk and the Pearl. The Test is the final sorting chute, crate steps
 * down under a hopper dropping cargo, to the goal in the sorted-cargo bin.
 */
export const AIRSHIP_NODE_ID = '5-3'
const AIRSHIP_SPINE_COLS = 440
const AIRSHIP_COLS = 720
export const AIRSHIP = {
  /** The yard's ground (the row she stands on) runs on past the spine. */
  yard: { to: 445, row: 21, gangway: { row: 19, from: 442, to: 444 } },
  ships: [
    { name: 'PARCEL POST', from: 446, to: 539, deck: 17 },
    { name: 'SKY SORTER', from: 564, to: 656, deck: 15 },
  ],
  /** Solid deck between the crate runs: bow, masts, stern. */
  islands: [
    { from: 446, to: 452, row: 17, hull: 3 },
    { from: 467, to: 473, row: 17, hull: 3 },
    { from: 490, to: 496, row: 17, hull: 3 },
    { from: 514, to: 519, row: 17, hull: 3 },
    { from: 533, to: 539, row: 17, hull: 3 },
    { from: 564, to: 571, row: 15, hull: 3 },
    { from: 585, to: 591, row: 15, hull: 2, hullTo: 588 },
    { from: 606, to: 613, row: 15, hull: 3 },
    { from: 630, to: 636, row: 15, hull: 3 },
    { from: 650, to: 656, row: 15, hull: 3 },
  ],
  /** The bow hatch down into the cargo hold. */
  hatch: { col: 449, row: 17 },
  /** Ship one's first run teaches over a keel catwalk with a step back up. */
  catwalk: { row: 21, from: 453, to: 466 },
  climb: { row: 19, from: 465, to: 466 },
  crates: [
    { row: 17, cols: [454, 457, 460], ceiling: 13 },
    { row: 17, cols: [475, 478, 481, 484, 487], ceiling: 13 },
    { row: 16, cols: [499, 508], ceiling: 12 },
    { row: 15, cols: [502, 505], ceiling: 11 },
    { row: 17, cols: [511, 521, 530], ceiling: 13 },
    { row: 16, cols: [524, 527], ceiling: 12 },
    { row: 15, cols: [573, 576, 579, 582], ceiling: 11 },
    { row: 15, cols: [594, 597, 600, 603], ceiling: 6 },
    { row: 15, cols: [615, 627, 638, 641], ceiling: 11 },
    { row: 14, cols: [618, 624], ceiling: 10 },
    { row: 13, cols: [621], ceiling: 9 },
    { row: 16, cols: [644, 647], ceiling: 12 },
    // The Test: the final sorting chute steps down to the bin.
    { row: 16, cols: [658], ceiling: 12 },
    { row: 17, cols: [661, 664], ceiling: 13 },
    { row: 18, cols: [667], ceiling: 14 },
    { row: 19, cols: [675, 678], ceiling: 15 },
    { row: 20, cols: [681], ceiling: 16 },
  ],
  /**
   * The sorting crane: its cab stands on a pylon past ship one's stern, and
   * its hook, hung from the jib tip, swings a crate pallet over to ship two.
   */
  crane: {
    cab: { from: 541, to: 546, row: 15 },
    pylon: { from: 542, to: 545 },
    checkpoint: 543,
    hook: { col: 556, row: 4, radius: 11, period: 200 },
  },
  /** Ship two's bow, where the parcel is addressed. */
  bay: { from: 564, to: 571, row: 15 },
  wildwater: {
    /** On a keel ledge under the foremast's east end, off the deck line. */
    tap: { col: 592, row: 19 },
    ledge: { row: 19, from: 589, to: 593 },
    pearl: { col: 611, row: 6 },
    /** The rigging walk the lodged crates reach, only while it lasts. */
    walk: { row: 6, from: 596, to: 612 },
  },
  chute: {
    hopper: { from: 657, to: 683, top: 0, bottom: 1 },
    /** Cargo drops over two of the chute's crates. */
    drops: [665, 679],
    dropRow: 3,
    baffle: { from: 670, to: 673, row: 18 },
  },
  bin: { from: 684, to: 695, row: 21, goal: 690 },
  warehouse: { from: 696, top: 9 },
  /** The cargo hold, set in the yard warehouse: reached by the bow hatch. */
  hold: { left: 699, top: 10, floor: 18, width: 18, exit: 702 },
  parcel: { col: 710, row: 14 },
  scroll: { from: 453, to: 694, speed: 0.7 },
} as const

/** Whether a tile lies in a solid deck island or the hull tapering below it. */
function airshipIsland(col: number, row: number): boolean {
  for (const island of AIRSHIP.islands) {
    if (row === island.row && col >= island.from && col <= island.to)
      return true
    const depth = row - island.row
    if (depth < 1 || depth > island.hull) continue
    const to = 'hullTo' in island ? island.hullTo : island.to - depth
    if (col >= island.from + depth && col <= to) return true
  }
  return false
}

/** The cargo hold: crate stacks, tokens, a water heart and the exit pipe. */
function airshipHoldCell(col: number, row: number): string {
  const hold = AIRSHIP.hold
  const o = col - hold.left
  if (o === 0 || o === hold.width - 1 || row === hold.top) return 'B'
  if (row === hold.floor + 1) return 'B'
  if (row === hold.floor) return col === hold.exit ? 'E' : '#'
  if (row >= 16 && (o === 7 || o === 8)) return 'B'
  if (row >= 14 && (o === 11 || o === 12)) return 'B'
  if (row === 15 && (o === 7 || o === 8)) return 'o'
  if (row === 13 && o === 12) return 'o'
  if (row === hold.floor - 1 && (o === 5 || o === 13 || o === 14)) return 'o'
  if (row === hold.floor - 1 && o === 15) return '+'
  return '.'
}

function airshipCell(col: number, row: number): string {
  const { yard, catwalk, climb, crane, chute, bin, warehouse, hold } = AIRSHIP
  const wild = AIRSHIP.wildwater
  if (
    col >= hold.left &&
    col < hold.left + hold.width &&
    row >= hold.top &&
    row <= hold.floor + 1
  )
    return airshipHoldCell(col, row)
  if (col >= warehouse.from) return row >= warehouse.top ? '#' : '.'
  if (col <= yard.to) {
    if (row >= yard.row) return '#'
    const { gangway } = yard
    if (row === gangway.row && col >= gangway.from && col <= gangway.to)
      return '='
    return '.'
  }
  if (col === AIRSHIP.hatch.col && row === AIRSHIP.hatch.row) return 'D'
  if (airshipIsland(col, row)) return 'B'
  if (row === catwalk.row && col >= catwalk.from && col <= catwalk.to)
    return '='
  if (row === climb.row && col >= climb.from && col <= climb.to) return '='
  if (col >= crane.cab.from && col <= crane.cab.to && row === crane.cab.row)
    return 'B'
  if (col >= crane.pylon.from && col <= crane.pylon.to && row > crane.cab.row)
    return 'B'
  if (col === crane.checkpoint && row === crane.cab.row - 1) return 'K'
  if (row === wild.ledge.row && col >= wild.ledge.from && col <= wild.ledge.to)
    return '='
  const { hopper, baffle } = chute
  if (
    col >= hopper.from &&
    col <= hopper.to &&
    row >= hopper.top &&
    row <= hopper.bottom
  )
    return 'B'
  if (row === chute.dropRow && (chute.drops as readonly number[]).includes(col))
    return 'Q'
  if (col >= baffle.from && col <= baffle.to && row >= baffle.row) {
    if (row === baffle.row) return 'B'
    if (row === baffle.row + 1 && col > baffle.from && col < baffle.to)
      return 'B'
  }
  if (col >= bin.from && col <= bin.to) {
    if (row >= bin.row) return '#'
    if (row === bin.row - 1 && col === bin.goal) return 'G'
  }
  return airshipToken(col, row)
}

/** Tokens: a pair over each deck island, and one over some runs' gaps. */
function airshipToken(col: number, row: number): string {
  for (const island of AIRSHIP.islands) {
    const middle = Math.floor((island.from + island.to) / 2)
    if (row === island.row - 2 && (col === middle || col === middle + 1))
      return 'o'
  }
  for (const run of AIRSHIP.crates)
    for (const left of run.cols)
      if (row === run.row - 3 && col === left + 2 && left % 2 === 0) return 'o'
  return '.'
}

function airshipRows(): string[] {
  const spine = WORLD_FIVE.find((stage) => stage.code === '5-3')!.rows
  return spine.map((line, row) => {
    const cells = line
      .replace('G', '.')
      .replace('*', '.')
      .padEnd(AIRSHIP_COLS, '.')
      .split('')
    for (let col = AIRSHIP_SPINE_COLS; col < AIRSHIP_COLS; col++)
      cells[col] = airshipCell(col, row)
    return cells.join('')
  })
}

export const AIRSHIP_SORTING_YARD: StageDef = {
  code: '5-airship',
  name: 'Airship Sorting Yard',
  autoScroll: { ...AIRSHIP.scroll },
  sortingCrates: AIRSHIP.crates.map((run) => ({
    row: run.row,
    cols: [...run.cols],
    ceiling: run.ceiling,
  })),
  trapeze: { ...AIRSHIP.crane.hook },
  gearParcel: {
    col: AIRSHIP.parcel.col,
    row: AIRSHIP.parcel.row,
    bay: { ...AIRSHIP.bay },
  },
  sortingYard: {
    ships: AIRSHIP.ships.map((ship) => ({ ...ship })),
    crane: { col: AIRSHIP.crane.checkpoint, row: AIRSHIP.crane.cab.row },
    chute: { from: 657, to: 683, top: 2, bottom: 20 },
  },
  wildwater: {
    name: 'Cargo Rains Up',
    tap: { ...AIRSHIP.wildwater.tap },
    pearl: { ...AIRSHIP.wildwater.pearl },
    steps: [{ ...AIRSHIP.wildwater.walk }],
    rainsUp: true,
  },
  rows: airshipRows(),
}

/**
 * Calliope Keep (GEN2-WORLDS 4-f). Every piston changes height only on a
 * beat. The teaching room, the beat measures and the organ loft keep the
 * normal beat up to The Calliope; once it is beaten its east wall opens on
 * the Test, a corridor of the same pits at double tempo, and the goal. Every
 * pit is the teaching room's: five tiles wide, a piston at its centre, one
 * pit every eighteen columns; every third measure adds an organ-pipe ledge.
 */
export const CALLIOPE_PIT_STEP = 18
export const CALLIOPE_MEASURES = { beforeLoft: 44, afterLoft: 16, test: 30 }
const calliopePitRun = (first: number, count: number) =>
  Array.from({ length: count }, (_, i) => first + i * CALLIOPE_PIT_STEP)
const CALLIOPE_OPENING_PITS = calliopePitRun(24, CALLIOPE_MEASURES.beforeLoft)
/** The organ loft: the mid checkpoint between the two pipe doors. */
export const CALLIOPE_LOFT = (() => {
  const token = CALLIOPE_OPENING_PITS.at(-1)! + 16
  return {
    token,
    bellowsDoor: token + 2,
    from: token + 4,
    to: token + 12,
    checkpoint: token + 8,
    offbeatDoor: token + 16,
    firstPit: token + 30,
  }
})()
const CALLIOPE_MEASURE_PITS = calliopePitRun(
  CALLIOPE_LOFT.firstPit,
  CALLIOPE_MEASURES.afterLoft,
)
const CALLIOPE_GATE = CALLIOPE_MEASURE_PITS.at(-1)! + 12
export const CALLIOPE_ARENA = {
  gate: CALLIOPE_GATE,
  end: CALLIOPE_GATE + 16,
  keys: [CALLIOPE_GATE + 4, CALLIOPE_GATE + 7, CALLIOPE_GATE + 10],
  keyRow: 20,
  boss: CALLIOPE_GATE + 13,
}
/** The double-tempo Test corridor past the organ's east wall. */
export const CALLIOPE_TEST = (() => {
  const pits = calliopePitRun(CALLIOPE_ARENA.end + 12, CALLIOPE_MEASURES.test)
  const goal = pits.at(-1)! + 12
  return { from: CALLIOPE_ARENA.end + 1, pits, goal, to: goal + 7 }
})()
export const CALLIOPE_BEATS = [
  { from: 16, to: CALLIOPE_ARENA.gate - 1, period: 48 },
  { from: CALLIOPE_TEST.from, to: CALLIOPE_TEST.to, period: 24 },
]
const CALLIOPE_PITS = [
  ...CALLIOPE_OPENING_PITS,
  ...CALLIOPE_MEASURE_PITS,
  ...CALLIOPE_TEST.pits,
]
/** Pits followed by an organ-pipe ledge: every third normal-beat measure. */
const CALLIOPE_LEDGE_PITS = [
  ...CALLIOPE_OPENING_PITS.slice(4),
  ...CALLIOPE_MEASURE_PITS.slice(0, -1),
].filter((_, i) => i % 3 === 2)
/** The main course: start to the Test goal, before the pipe rooms. */
const CALLIOPE_COURSE_WIDTH = CALLIOPE_TEST.to + 1

function calliopeCourseCell(col: number, row: number): string {
  const loft = CALLIOPE_LOFT
  const arena = CALLIOPE_ARENA
  const pit = CALLIOPE_PITS.find((start) => col >= start && col < start + 5)
  if (pit !== undefined) return col === pit + 2 && row === 17 ? 'P' : '.'
  if (row === 21 && (col === loft.bellowsDoor || col === loft.offbeatDoor))
    return 'D'
  if (row >= 21) return '#'
  if (col === arena.end) return 'B'
  const ledge = CALLIOPE_LEDGE_PITS.find(
    (start) => col >= start + 9 && col <= start + 13,
  )
  if (ledge !== undefined) {
    if (row === 18) return '='
    if (row === 17 && col === ledge + 11) return 'o'
  }
  if (row === 20) {
    if (col === 2) return '@'
    if (col === loft.checkpoint) return 'K'
    if (col === arena.gate) return 'X'
    if (col === arena.boss) return 'M'
    if (col === CALLIOPE_TEST.goal) return 'G'
    if (arena.keys.includes(col)) return '='
    if ([14, loft.token, loft.token + 18].includes(col)) return 'o'
  }
  if (row === 18 && col >= loft.from && col <= loft.to) return '='
  if (row === 17 && col === loft.checkpoint + 1) return 'o'
  return '.'
}

const CALLIOPE_BELLOWS_START = CALLIOPE_COURSE_WIDTH
export const CALLIOPE_BELLOWS = {
  start: CALLIOPE_BELLOWS_START,
  width: 26,
  top: 8,
  floor: 21,
  entry: CALLIOPE_LOFT.bellowsDoor,
  exit: CALLIOPE_BELLOWS_START + 4,
  vents: [CALLIOPE_BELLOWS_START + 12, CALLIOPE_BELLOWS_START + 20],
} as const

function calliopeBellowsRow(row: number): string {
  const room = CALLIOPE_BELLOWS
  return Array.from({ length: room.width }, (_, offset) => {
    const col = room.start + offset
    if (row < room.top) return '.'
    if (
      row === room.top ||
      row > room.floor ||
      offset === 0 ||
      offset === room.width - 1
    )
      return 'B'
    if (row === room.floor) return col === room.exit ? 'E' : '#'
    if (row === room.floor - 1) {
      if (room.vents.some((vent) => vent === col)) return '^'
      if (offset === 16 || offset === 23) return 'o'
    }
    if (
      row === 16 &&
      ((offset >= 5 && offset <= 9) || (offset >= 17 && offset <= 21))
    )
      return '='
    if (row === 15 && (offset === 7 || offset === 19)) return 'o'
    return '.'
  }).join('')
}

export const CALLIOPE_OFFBEAT = {
  start: CALLIOPE_BELLOWS.start + CALLIOPE_BELLOWS.width,
  width: 12,
  top: 12,
  floor: 21,
  entry: CALLIOPE_LOFT.offbeatDoor,
  exit: CALLIOPE_BELLOWS_START + CALLIOPE_BELLOWS.width + 3,
  gear: CALLIOPE_BELLOWS_START + CALLIOPE_BELLOWS.width + 8,
  period: 48,
}

function calliopeOffbeatRow(row: number): string {
  const room = CALLIOPE_OFFBEAT
  return Array.from({ length: room.width }, (_, offset) => {
    const col = room.start + offset
    if (row < room.top) return '.'
    if (
      row === room.top ||
      row > room.floor ||
      offset === 0 ||
      offset === room.width - 1
    )
      return 'B'
    if (row === room.floor) return col === room.exit ? 'E' : '#'
    if (row === room.floor - 1 && col === room.gear) return '*'
    return '.'
  }).join('')
}

export const CALLIOPE_KEEP: StageDef = {
  code: '4-f',
  name: 'Calliope Keep',
  beatPlatforms: CALLIOPE_BEATS,
  calliope: CALLIOPE_ARENA,
  offbeatDoor: {
    col: CALLIOPE_OFFBEAT.entry,
    row: CALLIOPE_OFFBEAT.floor,
    period: CALLIOPE_OFFBEAT.period,
  },
  wildwater: {
    name: 'Music Box',
    tap: { col: 14, row: 21 },
    pearl: { col: 32, row: 21 },
    steps: [],
    musicBox: true,
  },
  rows: Array.from(
    { length: 24 },
    (_, row) =>
      Array.from({ length: CALLIOPE_COURSE_WIDTH }, (_, col) =>
        calliopeCourseCell(col, row),
      ).join('') +
      calliopeBellowsRow(row) +
      calliopeOffbeatRow(row),
  ),
}

/** Big Top Rigging: a vertical ascent from the sawdust to the high wire.
 * Each tier has a light-power vial and a trampoline near the next ledge. */
export const RIGGING_NODE_ID = '4-4'
export const RIGGING_TIERS = [
  { from: 0, to: 19, floor: 33, spring: 14, light: 18 },
  { from: 20, to: 39, floor: 27, spring: 34, light: 28 },
  { from: 40, to: 59, floor: 21, spring: 54, light: 48 },
  { from: 60, to: 79, floor: 15, spring: 74, light: 68 },
  { from: 80, to: 99, floor: 9, spring: 94, light: 88 },
]
export const RIGGING_TRAPEZE = {
  col: 48,
  row: 11,
  radius: 8,
  period: 240,
}
export const RIGGING_HIGH_WIRE = { from: 86, to: 90, row: 6, gear: 88 }
export const RIGGING_POLE = {
  start: 100,
  width: 13,
  top: 8,
  floor: 28,
  entry: 46,
  exit: 106,
} as const

/**
 * Pacing acts east of the tent pole (conductor save-the-plumber t-054). The
 * summit no longer holds the goal: she hops onto the pole's roof and crosses
 * the upper rigging, where each act drops her down a staircase of sandbag
 * ledges into the sawdust and makes her climb back to the high rigging on
 * Ballast-sensitive trampolines. Each climb opens with a Ballast Boots shelf
 * (a bounce-killing heavy step) and a light-power vial, so she switches heavy
 * to light on every ascent, exactly like the opening tiers. Every tier uses
 * the opening tiers' proven geometry: 20 columns wide, six rows apart, vial at
 * +8 and trampoline at +14.
 */
export const RIGGING_ACT_START = RIGGING_POLE.start + RIGGING_POLE.width
export const RIGGING_ACT_LANDING = 8
export const RIGGING_ACT_STEP = 8
export const RIGGING_ACT_TIER = 20
export const RIGGING_ACTS = [
  { name: 'Lion-cage catwalk', depth: 3, checkpoint: false },
  { name: 'Sawdust ring', depth: 4, checkpoint: false },
  { name: 'Costume loft', depth: 3, checkpoint: true },
  { name: 'Cannon gallery', depth: 4, checkpoint: false },
  { name: 'Calliope balcony', depth: 3, checkpoint: false },
  { name: 'Sky-sail mast', depth: 4, checkpoint: true },
  { name: 'Spotlight rail', depth: 3, checkpoint: false },
  { name: 'Popcorn scaffold', depth: 4, checkpoint: true },
  { name: 'Tightrope tower', depth: 3, checkpoint: false },
  { name: 'Elephant ramp', depth: 3, checkpoint: false },
  { name: 'Ringmaster crown', depth: 4, checkpoint: false },
] as const
/** The high rigging she enters each act from and climbs back up to. */
export const RIGGING_ACT_FLOOR = RIGGING_TIERS.at(-1)!.floor

export function riggingActWidth(depth: number): number {
  return RIGGING_ACT_LANDING + depth * (RIGGING_ACT_STEP + RIGGING_ACT_TIER)
}

/** Absolute standing floors and trampolines for every act, west to east. */
export const RIGGING_ACT_LAYOUT = (() => {
  let start = RIGGING_ACT_START
  return RIGGING_ACTS.map((act, index) => {
    const steps = Array.from({ length: act.depth }, (_, k) => ({
      from: start + RIGGING_ACT_LANDING + k * RIGGING_ACT_STEP,
      floor: RIGGING_ACT_FLOOR + 6 * (k + 1),
    }))
    const climbFrom = start + RIGGING_ACT_LANDING + act.depth * RIGGING_ACT_STEP
    const tiers = Array.from({ length: act.depth }, (_, k) => {
      const from = climbFrom + k * RIGGING_ACT_TIER
      return {
        from,
        to: from + RIGGING_ACT_TIER - 1,
        floor: RIGGING_ACT_FLOOR + 6 * (act.depth - k),
        light: from + 8,
        spring: from + 14,
      }
    })
    const layout = {
      ...act,
      index,
      start,
      end: start + riggingActWidth(act.depth) - 1,
      steps,
      boots: climbFrom + 4,
      tiers,
    }
    start = layout.end + 1
    return layout
  })
})()
export const RIGGING_FINALE = {
  from: RIGGING_ACT_LAYOUT.at(-1)!.end + 1,
  width: 12,
  goal: RIGGING_ACT_LAYOUT.at(-1)!.end + 8,
} as const
const RIGGING_COLS = RIGGING_FINALE.from + RIGGING_FINALE.width

function riggingActCell(col: number, row: number): string {
  if (col >= RIGGING_FINALE.from) {
    if (row >= RIGGING_ACT_FLOOR) return '#'
    if (row === RIGGING_ACT_FLOOR - 1 && col === RIGGING_FINALE.goal) return 'G'
    return '.'
  }
  const act = RIGGING_ACT_LAYOUT.find((a) => col >= a.start && col <= a.end)!
  const offset = col - act.start
  if (offset < RIGGING_ACT_LANDING) {
    if (row >= RIGGING_ACT_FLOOR) return '#'
    if (row === RIGGING_ACT_FLOOR - 1 && offset === 3 && act.checkpoint)
      return 'K'
    if (row === RIGGING_ACT_FLOOR - 2 && offset % 2 === 1) return 'o'
    return '.'
  }
  const step = act.steps.find(
    (s) => col >= s.from && col < s.from + RIGGING_ACT_STEP,
  )
  if (step) {
    if (row >= step.floor) return '#'
    if (row === step.floor - 1 && col === step.from + 4) return 'o'
    return '.'
  }
  const tier = act.tiers.find((t) => col >= t.from && col <= t.to)!
  if (row >= tier.floor) return '#'
  if (row === tier.floor - 1) {
    if (tier === act.tiers[0] && col === act.boots) return '5'
    if (col === tier.light) return '1'
    if (col === tier.spring) return 's'
  }
  if (row === tier.floor - 3 && (col - tier.from + act.index) % 5 === 0)
    return 'o'
  return '.'
}

function riggingPoleRow(row: number): string {
  const pole = RIGGING_POLE
  return Array.from({ length: pole.width }, (_, offset) => {
    const col = pole.start + offset
    if (row < pole.top) return '.'
    if (
      row === pole.top ||
      row > pole.floor ||
      offset === 0 ||
      offset === pole.width - 1
    )
      return 'B'
    if (row === pole.floor) return col === pole.exit ? 'E' : '#'
    if (
      (row === 24 || row === 16) &&
      ((offset >= 1 && offset <= 4) || (offset >= 8 && offset <= 11))
    )
      return '='
    if ((row === 20 || row === 12) && offset >= 4 && offset <= 8) return '='
    if (
      (row === 23 || row === 15 || row === 27) &&
      (offset === 3 || offset === 9)
    )
      return 'o'
    if ((row === 19 || row === 11) && offset === 6) return 'o'
    return '.'
  }).join('')
}

export const BIG_TOP_RIGGING: StageDef = {
  code: '4-rigging',
  name: 'Big Top Rigging',
  trapeze: RIGGING_TRAPEZE,
  ballastSprings: true,
  wildwater: {
    name: 'Tent Collapse',
    tap: { col: 81, row: 9 },
    pearl: { col: 84, row: 3 },
    steps: [],
    tentCollapse: { from: 82, to: 85, row: 9 },
  },
  rows: Array.from(
    { length: 36 },
    (_, row) =>
      Array.from({ length: 100 }, (_, col) => {
        const tier = RIGGING_TIERS.find(
          (tier) => col >= tier.from && col <= tier.to,
        )!
        if (row === tier.floor && col === RIGGING_POLE.entry) return 'D'
        if (row >= tier.floor) return '#'
        const wire = RIGGING_HIGH_WIRE
        if (row === wire.row - 1 && col === wire.gear) return '*'
        if (row === wire.row && col >= wire.from && col <= wire.to) return '='
        if (row === tier.floor - 1) {
          if (col === 2) return '@'
          if (col === 5) return '5'
          if (col === 43) return 'K'
          if (col === tier.spring && tier.to !== 99) return 's'
          if (col === tier.light && tier.to !== 99) return '1'
        }
        if (row === tier.floor - 2 && col % 7 === 0) return 'o'
        return '.'
      }).join('') +
      riggingPoleRow(row) +
      Array.from({ length: RIGGING_COLS - RIGGING_ACT_START }, (_, offset) =>
        riggingActCell(RIGGING_ACT_START + offset, row),
      ).join(''),
  ),
}

/**
 * Ropeway Home (5-1, GEN2-WORLDS.md): the Gen-1 street spine is now the foot
 * of a cliff of hanging homes. Its old goal and Gear are gone. Two cable cars
 * carry her from the base station to the first home's porch and on to the
 * cable station (the mid checkpoint); a miss there drops her on a porch or
 * the valley floor, never into a pit. The porch and the station each have a
 * hanging home she enters through its front door. Past the station the Test
 * gorge opens: five more cars hop perch to perch over a drop while umbrella
 * mites rain on her, the last lifting her up the shaft to the summit goal. A
 * haul cable strung over the gorge leads west to the Gear for a heroine who
 * runs along it. Cables Snap Loose, the Wildwater, stops the two lower cars
 * and turns their cables into skipping ropes over a stair of steps.
 */
export const ROPEWAY_NODE_ID = '5-1'
/** Rows of cliff added above the Gen-1 spine. */
export const ROPEWAY_RISE = 21
const ROPEWAY_SPINE_COLS = 371
const ROPEWAY_COLS = 600
/** Standing rows, top to bottom, and the docks of each car (left column). */
export const ROPEWAY = {
  floor: 20 + ROPEWAY_RISE,
  porch: { row: 31, from: 393, to: 404, door: 398 },
  station: { row: 20, from: 426, to: 441, checkpoint: 432, door: 436 },
  /** The Test gorge: no floor between these columns. */
  gorge: { from: 443, to: 552 },
  /** Hanging-home perches across the gorge, west to east. */
  perches: [
    { row: 26, from: 463, to: 468 },
    { row: 26, from: 490, to: 495 },
    { row: 14, from: 517, to: 522 },
    { row: 10, from: 544, to: 549 },
  ],
  /** The goal stands on the cliff top past the shaft: its touch reaches
   * down like a flagpole, so nothing she can stand on lies beneath it. */
  summit: { row: 4, goal: 555 },
  wall: 553,
  /** The haul cable over the gorge, with the Gear at its west end. */
  haul: { row: 13, from: 470, to: 516, gear: 473 },
  cars: [
    {
      from: { col: 372, row: 21 + ROPEWAY_RISE },
      to: { col: 390, row: 31 },
      travel: 180,
      dwell: 80,
      snaps: true,
    },
    {
      from: { col: 405, row: 31 },
      to: { col: 423, row: 20 },
      travel: 180,
      dwell: 80,
      phase: 260,
      snaps: true,
    },
    {
      from: { col: 442, row: 20 },
      to: { col: 460, row: 26 },
      travel: 220,
      dwell: 80,
      phase: 90,
    },
    {
      from: { col: 469, row: 26 },
      to: { col: 487, row: 26 },
      travel: 240,
      dwell: 80,
      phase: 200,
    },
    {
      from: { col: 496, row: 26 },
      to: { col: 514, row: 14 },
      travel: 240,
      dwell: 80,
      phase: 40,
    },
    {
      from: { col: 523, row: 14 },
      to: { col: 541, row: 10 },
      travel: 240,
      dwell: 80,
      phase: 150,
    },
    {
      from: { col: 550, row: 10 },
      to: { col: 550, row: 4 },
      travel: 180,
      dwell: 90,
      phase: 120,
    },
  ],
  /** The hanging homes under each porch: left, right, top, bottom. */
  homes: [
    { from: 396, to: 402, top: 32, bottom: 35 },
    { from: 429, to: 438, top: 21, bottom: 25 },
    { from: 464, to: 467, top: 27, bottom: 29 },
    { from: 491, to: 494, top: 27, bottom: 29 },
    { from: 518, to: 521, top: 15, bottom: 17 },
    { from: 545, to: 548, top: 11, bottom: 13 },
  ],
  /**
   * Inside the porch home and the station home, reached through their front
   * doors: rooms set in the cliff rock, `left` their west wall, `exit` the
   * pipe she comes up through. The station home keeps a water heart for the
   * mite rain ahead.
   */
  rooms: [
    { left: 562, top: 28, floor: 38, width: 16, exit: 565 },
    { left: 582, top: 28, floor: 38, width: 16, exit: 585 },
  ],
  wildwater: {
    tap: { col: 368, row: 21 + ROPEWAY_RISE },
    pearl: { col: 440, row: 17 },
    steps: [
      { row: 38, from: 377, to: 381, phase: 0 },
      { row: 35, from: 386, to: 390, phase: 22 },
      { row: 28, from: 406, to: 410, phase: 44 },
      { row: 25, from: 412, to: 416, phase: 66 },
      { row: 22, from: 418, to: 422, phase: 0 },
    ],
  },
  rain: {
    from: 445,
    to: 552,
    period: 80,
    offsets: [1, -2, 2, 0, -1, 3],
    max: 3,
  },
} as const

function ropewayRows(): string[] {
  const spine = WORLD_FIVE.find((stage) => stage.code === '5-1')!.rows
  const rows: string[] = []
  for (let row = 0; row < ROPEWAY_RISE + spine.length; row++) {
    const spineRow = row - ROPEWAY_RISE
    let line =
      spineRow >= 0
        ? spine[spineRow]!.replace('G', '.').replace('*', '.')
        : '.'.repeat(ROPEWAY_SPINE_COLS)
    line = line.padEnd(ROPEWAY_COLS, '.')
    const cells = line.split('')
    for (let col = ROPEWAY_SPINE_COLS; col < ROPEWAY_COLS; col++)
      cells[col] = ropewayCliff(col, row)
    rows.push(cells.join(''))
  }
  return rows
}

/** A hanging home's interior: tokens on a loft, and the exit pipe. */
function ropewayRoomCell(index: number, col: number, row: number): string {
  const room = ROPEWAY.rooms[index]!
  const o = col - room.left
  if (
    o === 0 ||
    o === room.width - 1 ||
    row === room.top ||
    row === room.floor + 1
  )
    return 'B'
  if (row === room.floor) return col === room.exit ? 'E' : '#'
  if (index === 0) {
    if (row === 34 && o >= 5 && o <= 8) return '='
    if (row === 31 && o >= 9 && o <= 12) return '='
    if (row === 33 && (o === 6 || o === 7)) return 'o'
    if (row === 30 && (o === 10 || o === 11)) return 'o'
    if (row === room.floor - 1 && (o === 7 || o === 9 || o === 11)) return 'o'
  } else {
    if (row === 34 && o >= 6 && o <= 9) return '='
    if (row === 33 && (o === 7 || o === 8)) return 'o'
    if (row === room.floor - 1 && o === 12) return '+'
    if (row === room.floor - 1 && (o === 5 || o === 7 || o === 9)) return 'o'
  }
  return '.'
}

function ropewayCliff(col: number, row: number): string {
  const { porch, station, summit, wall, homes, perches, haul, gorge } = ROPEWAY
  for (const [index, room] of ROPEWAY.rooms.entries())
    if (
      col >= room.left &&
      col < room.left + room.width &&
      row >= room.top &&
      row <= room.floor + 1
    )
      return ropewayRoomCell(index, col, row)
  if (row > ROPEWAY.floor)
    return col >= gorge.from && col <= gorge.to ? '.' : '#'
  if (row === summit.row - 1 && col === summit.goal) return 'G'
  if (col >= wall && row >= summit.row) return '#'
  if (row === porch.row && col === porch.door) return 'D'
  if (row === porch.row && col >= porch.from && col <= porch.to) return '='
  if (row === station.row && col === station.door) return 'D'
  if (row === station.row && col >= station.from && col <= station.to)
    return '='
  for (const perch of perches)
    if (row === perch.row && col >= perch.from && col <= perch.to) return '='
  if (row === haul.row && col >= haul.from && col <= haul.to) return '='
  if (row === haul.row - 1 && col === haul.gear) return '*'
  if (row === station.row - 1 && col === station.checkpoint) return 'K'
  for (const home of homes)
    if (
      col >= home.from &&
      col <= home.to &&
      row >= home.top &&
      row <= home.bottom
    )
      return 'B'
  // Tokens: a trail across the valley, a pair on each porch and perch, and a
  // line along the haul cable.
  if (row === ROPEWAY.floor && col >= 378 && col <= 386 && col % 2 === 0)
    return 'o'
  if (row === porch.row - 1 && (col === 400 || col === 402)) return 'o'
  if (row === station.row - 1 && (col === 428 || col === 434)) return 'o'
  for (const perch of perches)
    if (
      row === perch.row - 1 &&
      (col === perch.from + 2 || col === perch.from + 3)
    )
      return 'o'
  if (row === haul.row - 1 && col >= 480 && col <= 504 && col % 8 === 0)
    return 'o'
  return '.'
}

export const ROPEWAY_HOME: StageDef = {
  code: '5-ropeway',
  name: 'Ropeway Home',
  switchBlocks: WORLD_FIVE.find(
    (stage) => stage.code === '5-1',
  )!.switchBlocks!.map((block) => ({
    ...block,
    row: block.row + ROPEWAY_RISE,
  })),
  cableCars: ROPEWAY.cars.map((car) => ({
    from: { ...car.from },
    to: { ...car.to },
    travel: car.travel,
    dwell: car.dwell,
    phase: 'phase' in car ? car.phase : 0,
    ...('snaps' in car ? { snaps: true } : {}),
  })),
  cableWalks: [
    { row: ROPEWAY.haul.row, from: ROPEWAY.haul.from, to: ROPEWAY.haul.to },
  ],
  miteRain: { ...ROPEWAY.rain, offsets: [...ROPEWAY.rain.offsets] },
  wildwater: {
    name: 'Cables Snap Loose',
    tap: { ...ROPEWAY.wildwater.tap },
    pearl: { ...ROPEWAY.wildwater.pearl },
    steps: ROPEWAY.wildwater.steps.map(({ row, from, to }) => ({
      row,
      from,
      to,
    })),
    skipRopes: ROPEWAY.wildwater.steps.map((step) => ({ ...step })),
  },
  rows: ropewayRows(),
}

/**
 * Lightning Rod Run (5-4, GEN2-WORLDS.md): a storm-tower climb under
 * lightning. She starts in the tower's iron atrium and climbs the lower
 * tower storey by storey, east and west in turn, hopping up through the
 * one-way girder at the end of each storey. Every storey above the ground
 * has a lightning rod that hums before each strike: she passes it between
 * strikes. The lower tower tops out on the transformer landing, the mid
 * checkpoint, where a pipe door leads down into the coil room and Ballast
 * Boots wait at the edge of the storm gallery. Gusts sweep the gallery's
 * girders over the drop; the boots hold her against them, but they draw a
 * strike from five tiles away. The upper tower climbs on to the roof,
 * where the Test is four rods on rising perches striking in sequence, and
 * the summit goal beyond them. The Gear sits at the tip of the top rod over
 * the summit, reached in the gap between two strikes. Charged, the
 * Wildwater, magnetizes her: she walks up the atrium wall and along its
 * ceiling to the Pearl.
 */
export const ROD_RUN_NODE_ID = '5-4'
/** Rows from one storey's floor to the next. */
export const ROD_STOREY = 4
/** Storeys in each tower; even, so she tops out each tower at its west end. */
export const ROD_STOREYS = 16
const ROD_ROOF = 30
const ROD_LANDING = ROD_ROOF + ROD_STOREY * ROD_STOREYS
const ROD_BASE = ROD_LANDING + ROD_STOREY * ROD_STOREYS
const ROD_COLS = 202
const ROD_TEST_PERIOD = 160
const ROD_TEST_STEP = 40
export const ROD_RUN = {
  base: ROD_BASE,
  roof: ROD_ROOF,
  /** The iron atrium she starts in: walled at column 0, roofed at `ceiling`. */
  atrium: { wall: 0, ceiling: ROD_BASE - 11, start: 3 },
  /** The lower and upper towers: walls, and the floor of each one's ground storey. */
  towers: [
    { west: 14, east: 55, ground: ROD_BASE },
    { west: 120, east: 161, ground: ROD_LANDING },
  ],
  landing: {
    row: ROD_LANDING,
    to: 64,
    checkpoint: 58,
    door: 61,
    boots: 63,
  },
  /** The storm gallery's girders, west to east; the last runs into the upper tower. */
  girders: [
    { from: 70, to: 74 },
    { from: 80, to: 84 },
    { from: 90, to: 94 },
    { from: 100, to: 104 },
    { from: 110, to: 119 },
  ],
  wind: { from: 65, to: 109 },
  /** The roof runs on east of the upper tower as a terrace under the Test. */
  terrace: { to: 190 },
  /** The Test: four rods on rising perches over the terrace, striking in turn. */
  perches: [166, 172, 178, 184].map((col, index) => ({
    col,
    row: ROD_ROOF - ROD_STOREY * (index + 1),
  })),
  test: { period: ROD_TEST_PERIOD, step: ROD_TEST_STEP },
  /** The summit stands out over the open sky: nothing lies under its goal. */
  summit: { row: ROD_ROOF - 20, from: 187, to: 198, goal: 197 },
  /** The top rod's perch over the summit, and the Gear at the rod's tip. */
  gearPerch: { row: ROD_ROOF - 24, col: 191, gear: ROD_ROOF - 27 },
  /** The tower's coil room, a sealed chamber off the transformer landing. */
  coil: {
    left: 18,
    width: 20,
    top: 44,
    floor: 52,
    exit: 21,
    heart: 36,
    rods: [25, 32],
  },
  wildwater: {
    tap: { col: 6, row: ROD_BASE },
    pearl: { col: 8, row: ROD_BASE - 9 },
  },
} as const

type RodTower = (typeof ROD_RUN.towers)[number]

/** Whether storey `k` - 1 climbs to floor `k` at the tower's east end. */
const rodClimbsEast = (k: number) => (k - 1) % 2 === 0

/** The one-way girder in floor `k` (k >= 1) she hops up through. */
export function rodClimbSpan(
  tower: RodTower,
  k: number,
): { from: number; to: number } {
  const from = rodClimbsEast(k) ? tower.east - 5 : tower.west + 2
  return { from, to: from + 3 }
}

/** The rods on floor `k` of a tower: every even floor has a second rod. */
const rodStoreyCols = (tower: RodTower, k: number) =>
  k % 2 === 0
    ? [tower.west + 14, tower.west + 27]
    : [tower.west + 14 + (k % 3) * 6]

export const ROD_RUN_RODS: NonNullable<StageDef['lightningRods']> = [
  ...ROD_RUN.towers.flatMap((tower) =>
    Array.from({ length: ROD_STOREYS - 1 }, (_, index) => {
      const k = index + 1
      const period = 150 + 30 * (k % 3)
      return rodStoreyCols(tower, k).map((col, second) => ({
        col,
        row: tower.ground - ROD_STOREY * k,
        period,
        phase: (k * 53 + second * (period / 2)) % period,
      }))
    }).flat(),
  ),
  { col: 142, row: ROD_ROOF, period: 180, phase: 70 },
  { col: 82, row: ROD_LANDING, period: 180, phase: 0 },
  { col: 102, row: ROD_LANDING, period: 180, phase: 90 },
  ...ROD_RUN.perches.map((perch, index) => ({
    col: perch.col,
    row: perch.row,
    period: ROD_TEST_PERIOD,
    phase: (ROD_TEST_PERIOD - ROD_TEST_STEP * index) % ROD_TEST_PERIOD,
  })),
  {
    col: ROD_RUN.gearPerch.col,
    row: ROD_RUN.gearPerch.row,
    period: 120,
    phase: 30,
  },
  ...ROD_RUN.coil.rods.map((col, index) => ({
    col,
    row: ROD_RUN.coil.floor,
    period: 120,
    phase: index * 60,
  })),
]

function rodTowerCell(tower: RodTower, col: number, row: number): string {
  const { west, east, ground } = tower
  if (col === west || col === east)
    return col === west && row >= ground - 3 && row < ground ? '.' : 'B'
  if (row === ground) return ground === ROD_BASE ? '#' : 'B'
  const k = (ground - row) / ROD_STOREY
  if (Number.isInteger(k)) {
    const span = rodClimbSpan(tower, k)
    return col >= span.from && col <= span.to ? '=' : 'B'
  }
  const floor = ground - ROD_STOREY * Math.floor((ground - row) / ROD_STOREY)
  if (row === floor - 1 && (col === west + 7 || col === east - 9)) return 'o'
  return '.'
}

function rodCoilCell(col: number, row: number): string {
  const room = ROD_RUN.coil
  const o = col - room.left
  if (
    o === 0 ||
    o === room.width - 1 ||
    row === room.top ||
    row === room.floor + 1
  )
    return 'B'
  if (row === room.floor) return col === room.exit ? 'E' : '#'
  if (row === room.floor - 1 && col === room.heart) return '+'
  if (row === room.floor - 1 && (o === 6 || o === 10 || o === 15)) return 'o'
  return '.'
}

function rodRunCell(col: number, row: number): string {
  const R = ROD_RUN
  const room = R.coil
  if (
    col >= room.left &&
    col < room.left + room.width &&
    row >= room.top &&
    row <= room.floor + 1
  )
    return rodCoilCell(col, row)
  const [lower, upper] = R.towers
  if (row >= R.base) return col <= lower.east ? '#' : '.'
  if (col === R.atrium.wall && row >= R.atrium.ceiling) return 'B'
  if (row === R.atrium.ceiling && col <= lower.west) return 'B'
  if (row === R.base - 1 && col === R.atrium.start) return '@'
  for (const tower of [lower, upper])
    if (
      col >= tower.west &&
      col <= tower.east &&
      row >= tower.ground - ROD_STOREY * ROD_STOREYS &&
      row <= tower.ground
    )
      return rodTowerCell(tower, col, row)
  const { landing } = R
  if (row === landing.row && col > lower.east && col <= landing.to)
    return col === landing.door ? 'D' : 'B'
  if (row === landing.row - 1 && col === landing.checkpoint) return 'K'
  if (row === landing.row - 1 && col === landing.boots) return '5'
  for (const [index, girder] of R.girders.entries()) {
    if (col < girder.from || col > girder.to) continue
    if (row === landing.row) return 'B'
    if (row === landing.row - 1 && index % 2 === 0 && col === girder.from + 2)
      return 'o'
  }
  if (row === 0 && col >= R.wind.from && col <= R.wind.to) return '~'
  if (row === R.roof && col > upper.east && col <= R.terrace.to) return 'B'
  for (const perch of R.perches)
    if (row === perch.row && Math.abs(col - perch.col) <= 1) return '='
  const { summit, gearPerch } = R
  if (row === summit.row && col >= summit.from && col <= summit.to) return '='
  if (row === summit.row - 1 && col === summit.goal) return 'G'
  if (row === gearPerch.row && Math.abs(col - gearPerch.col) <= 1) return '='
  if (row === gearPerch.gear && col === gearPerch.col) return '*'
  return '.'
}

export const LIGHTNING_ROD_RUN: StageDef = {
  code: '5-rod',
  name: 'Lightning Rod Run',
  storm: true,
  lightningRods: ROD_RUN_RODS,
  wildwater: {
    name: 'Charged',
    tap: { ...ROD_RUN.wildwater.tap },
    pearl: { ...ROD_RUN.wildwater.pearl },
    steps: [],
    charged: true,
  },
  rows: Array.from({ length: ROD_BASE + 2 }, (_, row) =>
    Array.from({ length: ROD_COLS }, (_, col) => rodRunCell(col, row)).join(''),
  ),
}

/**
 * Gondola Keep (5-f, GEN2-WORLDS.md): a fortress on the cable line where the
 * wind changes direction room by room. The gate yard gusts east; she takes
 * the Bellows Glider at the door and glides the updraft hall's draught up
 * over its high wall. The winch room is the mid checkpoint: its winch hauls
 * a gondola across the well, and its pipe door leads out onto the walkway
 * round the outside of the keep, where Ballast Boots wait and a steady gale
 * blows from the Gear's end: only the boots walk her upwind to it. Past the
 * winch the wind rooms alternate west and east, pits and gondola wells in
 * turn, up to the vane loft, where The Weathercock turns on its island. Its
 * tail rattles before each spin, and each spin swings the wind round in a
 * gale over the loft; the boots hold her in place, and a Bottled Storm gust
 * fired into the rattle jams its pivot for a stomp. Beaten, it opens the
 * loft's east wall on the Test: two windmills whose blades carry her over
 * the drop to the summit goal. Dead Calm, the Wildwater, stops every wind
 * and the updraft with it, so the glider route up the hall fails and a
 * stair of narrow ledges makes the keep a precise jump course to the Pearl
 * on the wall top.
 */
export const GONDOLA_NODE_ID = '5-f'
const GONDOLA_FLOOR = 21
/** A bulkhead between rooms is wall from the top down to this row. */
const GONDOLA_LINTEL = 16
/** Wind rooms past the winch room, each this many columns, bulkhead last. */
export const GONDOLA_ROOM_WIDTH = 40
export const GONDOLA_ROOM_COUNT = 18
const GONDOLA_ROOMS_FROM = 136
/** Ordinary pits are five tiles wide. */
const GONDOLA_PIT = 5

export const GONDOLA = (() => {
  const rooms = Array.from({ length: GONDOLA_ROOM_COUNT }, (_, k) => {
    const start = GONDOLA_ROOMS_FROM + k * GONDOLA_ROOM_WIDTH
    const gondola = k % 2 === 1
    return {
      start,
      wall: start + GONDOLA_ROOM_WIDTH - 1,
      dir: (k % 2 === 0 ? -1 : 1) as 1 | -1,
      pits: gondola ? [start + 6] : [start + 8, start + 19, start + 30],
      well: gondola ? { from: start + 16, to: start + 31 } : null,
    }
  })
  const gate = GONDOLA_ROOMS_FROM + GONDOLA_ROOM_COUNT * GONDOLA_ROOM_WIDTH + 8
  const test = gate + 27
  const goal = test + 36
  const width = test + 48
  const walkway = width + 2
  return {
    floor: GONDOLA_FLOOR,
    start: 2,
    glider: 5,
    /** The gate yard: the wind gusts east over three pits. */
    yard: { from: 0, wall: 47, pits: [15, 26, 37], dir: 1 as const },
    /** The updraft hall: a draught rises before a wall too high to jump. */
    hall: {
      from: 48,
      wall: 84,
      cliff: { from: 66, to: 71, top: 9 },
      updraft: { from: 60, to: 65, top: 3, bottom: 20 },
    },
    /** The winch room: the checkpoint, the walkway door and the gondola well. */
    winch: {
      from: 85,
      wall: 135,
      ceiling: 8,
      checkpoint: 88,
      door: 92,
      drum: 95,
      well: { from: 98, to: 115 },
      heart: 120,
    },
    rooms,
    gate,
    /** The vane loft: The Weathercock's island between two drops. */
    arena: {
      gate,
      end: gate + 26,
      boots: gate + 3,
      storm: gate + 6,
      pits: [gate + 9, gate + 16],
      island: { from: gate + 11, to: gate + 15 },
      cock: gate + 13,
    },
    /** The Test: two windmills carry her over the drop to the summit. */
    test: {
      from: test,
      landing: { from: test, to: test + 13 },
      post: { from: test + 18, to: test + 22, top: 15 },
      summit: { from: test + 28, to: width - 1, top: 8, goal },
      mills: [
        { col: test + 11, row: 14 },
        { col: test + 20, row: 6 },
      ],
      blade: { radius: 5, count: 4, period: 600, deck: 3 },
    },
    width,
    /** The outside walkway round the keep: the Gear waits upwind. */
    walkway: {
      left: walkway,
      width: 36,
      top: 12,
      floor: GONDOLA_FLOOR,
      exit: walkway + 3,
      boots: walkway + 5,
      wind: { from: walkway + 7, to: walkway + 34, gust: 4.6 },
      gear: walkway + 32,
    },
    wildwater: {
      tap: { col: 9, row: GONDOLA_FLOOR },
      pearl: { col: 69, row: 9 },
      steps: [
        { row: 18, from: 55, to: 56 },
        { row: 15, from: 59, to: 60 },
        { row: 12, from: 63, to: 64 },
      ],
      calm: { from: 0, to: 84 },
    },
  }
})()

/** The gondola that crosses each well, and the winch room's. */
export const GONDOLA_CARS: NonNullable<StageDef['cableCars']> = [
  {
    from: { col: GONDOLA.winch.well.from, row: GONDOLA_FLOOR },
    to: { col: GONDOLA.winch.well.to - 2, row: GONDOLA_FLOOR },
    travel: 150,
    dwell: 60,
  },
  ...GONDOLA.rooms.flatMap((room, k) =>
    room.well
      ? [
          {
            from: { col: room.well.from, row: GONDOLA_FLOOR },
            to: { col: room.well.to - 2, row: GONDOLA_FLOOR },
            travel: 150,
            dwell: 70,
            phase: k * 37,
          },
        ]
      : [],
  ),
]

/** The wind of every room: the yard, the rooms past the winch, the walkway. */
export const GONDOLA_WIND: NonNullable<StageDef['windRooms']> = [
  { from: GONDOLA.yard.from, to: GONDOLA.yard.wall - 1, dir: GONDOLA.yard.dir },
  ...GONDOLA.rooms.map((room) => ({
    from: room.start,
    to: room.wall - 1,
    dir: room.dir,
  })),
  {
    from: GONDOLA.arena.gate + 1,
    to: GONDOLA.arena.end - 1,
    dir: -1,
  },
  {
    from: GONDOLA.walkway.wind.from,
    to: GONDOLA.walkway.wind.to,
    dir: -1,
    gust: GONDOLA.walkway.wind.gust,
    steady: true,
  },
]

const inSpan = (col: number, from: number, length: number) =>
  col >= from && col < from + length

function gondolaWalkwayCell(col: number, row: number): string {
  const walk = GONDOLA.walkway
  const o = col - walk.left
  if (o < 0 || o >= walk.width || row < walk.top) return '.'
  if (o === 0 || o === walk.width - 1 || row === walk.top || row > walk.floor)
    return 'B'
  if (row === walk.floor) return col === walk.exit ? 'E' : '#'
  if (row === walk.floor - 1) {
    if (col === walk.boots) return '5'
    if (col === walk.gear) return '*'
    if (col > walk.boots + 3 && col < walk.gear - 1 && o % 4 === 0) return 'o'
  }
  return '.'
}

function gondolaTestCell(col: number, row: number): string {
  const { landing, post, summit } = GONDOLA.test
  if (col >= landing.from && col <= landing.to)
    return row >= GONDOLA_FLOOR ? '#' : '.'
  if (col >= post.from && col <= post.to) return row >= post.top ? 'B' : '.'
  if (col >= summit.from && col <= summit.to) {
    if (row >= summit.top) return '#'
    if (row === summit.top - 1 && col === summit.goal) return 'G'
    if (row === summit.top - 1 && col > summit.goal && col % 2 === 0) return 'o'
  }
  return '.'
}

function gondolaArenaCell(col: number, row: number): string {
  const arena = GONDOLA.arena
  if (arena.pits.some((pit) => inSpan(col, pit, 2))) return '.'
  if (row >= GONDOLA_FLOOR) return '#'
  if (col === arena.end) return 'B'
  if (row !== GONDOLA_FLOOR - 1) return '.'
  if (col === arena.gate) return 'X'
  if (col === arena.boots) return '5'
  if (col === arena.storm) return '2'
  if (col === arena.cock) return 'M'
  return '.'
}

function gondolaCell(col: number, row: number): string {
  const K = GONDOLA
  if (col >= K.walkway.left) return gondolaWalkwayCell(col, row)
  if (col >= K.width) return '.'
  if (col >= K.test.from) return gondolaTestCell(col, row)
  if (col >= K.arena.gate) return gondolaArenaCell(col, row)
  const { yard, hall, winch, rooms } = K
  const walls = [yard.wall, hall.wall, winch.wall, ...rooms.map((r) => r.wall)]
  if (walls.includes(col) && row <= GONDOLA_LINTEL) return 'B'
  if (col > winch.from && col < winch.wall && row <= winch.ceiling) return 'B'
  const { cliff } = hall
  if (col >= cliff.from && col <= cliff.to && row >= cliff.top) return 'B'
  const pits = [...yard.pits, ...rooms.flatMap((room) => room.pits)]
  const wells = [winch.well, ...rooms.flatMap((r) => (r.well ? [r.well] : []))]
  const pit =
    pits.some((start) => inSpan(col, start, GONDOLA_PIT)) ||
    wells.some((well) => col >= well.from && col <= well.to)
  if (pit) return row === GONDOLA_FLOOR - 4 && col % 2 === 1 ? 'o' : '.'
  if (row === GONDOLA_FLOOR && col === winch.door) return 'D'
  if (row >= GONDOLA_FLOOR) return '#'
  if (row !== GONDOLA_FLOOR - 1) return '.'
  if (col === K.start) return '@'
  if (col === K.glider) return '7'
  if (col === winch.checkpoint) return 'K'
  if (col === winch.heart) return '+'
  if (col > hall.cliff.to && col < hall.wall && col % 3 === 0) return 'o'
  if (rooms.some((room) => col === room.start + 3)) return 'o'
  return '.'
}

export const GONDOLA_KEEP: StageDef = {
  code: GONDOLA_NODE_ID,
  name: 'Gondola Keep',
  windRooms: GONDOLA_WIND,
  updrafts: [{ ...GONDOLA.hall.updraft }],
  cableCars: GONDOLA_CARS,
  millWheels: GONDOLA.test.mills.map((mill) => ({
    ...GONDOLA.test.blade,
    ...mill,
    look: 'sail' as const,
  })),
  weathercock: {
    gate: GONDOLA.arena.gate,
    end: GONDOLA.arena.end,
    island: { ...GONDOLA.arena.island },
    boots: GONDOLA.arena.boots,
    storm: GONDOLA.arena.storm,
  },
  wildwater: {
    name: 'Dead Calm',
    tap: { ...GONDOLA.wildwater.tap },
    pearl: { ...GONDOLA.wildwater.pearl },
    steps: GONDOLA.wildwater.steps.map((step) => ({ ...step })),
    deadCalm: { ...GONDOLA.wildwater.calm },
  },
  rows: Array.from({ length: 24 }, (_, row) =>
    Array.from(
      { length: GONDOLA.walkway.left + GONDOLA.walkway.width },
      (_, col) => gondolaCell(col, row),
    ).join(''),
  ),
}

/**
 * Quartz Keep (6-f, GEN2-WORLDS.md): a fortress of ricochet halls in the
 * Crystal Underworks. Every hall is shut by a crystal door that only a prism
 * opens, and only a Bottled Storm gust turned off the hall's crystal faces
 * reaches the prism: one face straight up, two faces up and over past a
 * decoy, or up and back west to a prism over her head. The cutting room is
 * the mid checkpoint, and the pipe on its floor drops into the geode vault,
 * where the Gear waits behind a crystal door whose prism hangs three bounces
 * away: east into the first face, up the vault wall, over to the third face
 * and up to the prism, too high for any jump shot to cut the corner. Past
 * the cutting room more halls lead to the Echo Warden, whose repeated
 * action echoes can backfire when she varies her moves. Crystal Growth, the
 * Wildwater, is tapped in the cutting room: every landing there plants a
 * crystal that grows into a ledge once she steps off it, and two stacked
 * crystals reach the Pearl. Past the Warden, the echo corridor Test is a
 * row of bell chambers in three parts: low peals she jumps, high peals she
 * ducks, then changing peals whose bell's tilt names the height to come.
 */
export const QUARTZ_NODE_ID = '6-f'
const QUARTZ_FLOOR = 21
/** A bulkhead between halls is wall from the top down to this row. */
const QUARTZ_LINTEL = 16
export const QUARTZ_HALL_WIDTH = 48
/** Ordinary pits are five tiles wide. */
const QUARTZ_PIT = 5

type QuartzFace = { col: number; row: number; face: '/' | '\\' }
type QuartzHallKind = 'one' | 'two' | 'back'
/**
 * The ricochet hall layouts, as offsets from a hall's left column: its
 * faces (the decoy last, if any), its prism, the floor stretch the shot is
 * fired from, the crystal door and what follows the door.
 */
const QUARTZ_HALL_KINDS = {
  /** One face turns the gust straight up to the prism. */
  one: {
    faces: [{ col: 14, row: 20, face: '/' }],
    prism: { col: 14, row: 13 },
    shot: { from: 4, to: 9 },
    door: 20,
    pit: 25,
    foe: 33,
  },
  /** Two faces carry it up and over; a shot fired too far east sinks. */
  two: {
    faces: [
      { col: 10, row: 20, face: '/' },
      { col: 10, row: 14, face: '/' },
      { col: 16, row: 20, face: '\\' },
    ],
    prism: { col: 22, row: 14 },
    shot: { from: 2, to: 7 },
    door: 26,
    pit: 30,
    foe: null,
  },
  /** Up one face and back west off a second to a prism over her head. */
  back: {
    faces: [
      { col: 12, row: 20, face: '/' },
      { col: 12, row: 12, face: '\\' },
    ],
    prism: { col: 5, row: 12 },
    shot: { from: 2, to: 8 },
    door: 22,
    pit: 27,
    foe: 34,
  },
} as const satisfies Record<
  QuartzHallKind,
  {
    faces: readonly QuartzFace[]
    prism: { col: number; row: number }
    shot: { from: number; to: number }
    door: number
    pit: number
    foe: number | null
  }
>

/** The halls before the cutting room, then the halls after it. */
export const QUARTZ_LOWER_HALLS: readonly QuartzHallKind[] = [
  'one',
  'two',
  'back',
  'one',
  'back',
  'two',
  'back',
  'one',
]
export const QUARTZ_UPPER_HALLS: readonly QuartzHallKind[] = [
  'two',
  'back',
  'two',
  'one',
  'back',
  'two',
]

/**
 * The echo corridor Test: bell chambers QUARTZ_CHAMBER_WIDTH tiles wide,
 * each a lintel she walks under and one bell near its east end. A ring's
 * shockwaves die at the chamber's walls before its bell tilts again.
 */
export const QUARTZ_CHAMBER_WIDTH = 28
export const QUARTZ_BELL_PERIOD = 180
/** Where a chamber's bell hangs, from its west lintel. */
const QUARTZ_BELL_AT = 22
type QuartzPeal = readonly ('high' | 'low')[]
/** The corridor's three parts, chamber by chamber. */
export const QUARTZ_CORRIDOR: readonly {
  part: 'low' | 'high' | 'changing'
  peals: readonly QuartzPeal[]
}[] = [
  { part: 'low', peals: [['low'], ['low'], ['low'], ['low']] },
  { part: 'high', peals: [['high'], ['high'], ['high'], ['high']] },
  {
    part: 'changing',
    peals: [
      ['low', 'high'],
      ['high', 'low'],
      ['low', 'low', 'high'],
      ['high', 'high', 'low'],
      ['low', 'high', 'high'],
    ],
  },
]

export const QUARTZ = (() => {
  const entry = { from: 0, wall: 23 }
  const lowerFrom = entry.wall + 1
  const hall = (kind: QuartzHallKind, left: number, k: number) => {
    const t = QUARTZ_HALL_KINDS[kind]
    return {
      kind,
      left,
      wall: left + QUARTZ_HALL_WIDTH - 1,
      faces: t.faces.map((f) => ({
        col: left + f.col,
        row: f.row,
        face: f.face,
      })),
      prism: { col: left + t.prism.col, row: t.prism.row },
      shot: {
        row: QUARTZ_FLOOR,
        from: left + t.shot.from,
        to: left + t.shot.to,
      },
      vial: { col: left + 1, row: QUARTZ_FLOOR - 1 },
      door: { col: left + t.door, top: 13, bottom: QUARTZ_FLOOR - 1 },
      pit: left + t.pit,
      foe: t.foe === null ? null : left + t.foe,
      look: k % 2 === 0 ? ('i' as const) : ('r' as const),
    }
  }
  const lower = QUARTZ_LOWER_HALLS.map((kind, k) =>
    hall(kind, lowerFrom + k * QUARTZ_HALL_WIDTH, k),
  )
  const cutFrom = lowerFrom + lower.length * QUARTZ_HALL_WIDTH
  const cutting = {
    from: cutFrom,
    wall: cutFrom + 43,
    ceiling: 8,
    checkpoint: cutFrom + 4,
    door: cutFrom + 12,
    heart: cutFrom + 30,
    /**
     * Crystal Growth: the tap by the checkpoint, and the Pearl high over the
     * east floor, out of reach of a plain jump from the floor or from one
     * grown crystal. Two stacked crystals put it in reach.
     */
    tap: { col: cutFrom + 8, row: QUARTZ_FLOOR },
    pearl: { col: cutFrom + 36, row: 11 },
  }
  const upperFrom = cutting.wall + 1
  const upper = QUARTZ_UPPER_HALLS.map((kind, k) =>
    hall(kind, upperFrom + k * QUARTZ_HALL_WIDTH, k + 1),
  )
  const gate = upperFrom + upper.length * QUARTZ_HALL_WIDTH
  const arena = { gate, end: gate + 24, warden: gate + 16 }
  const corridorFrom = arena.end + 1
  const chambers = QUARTZ_CORRIDOR.flatMap(({ part, peals }) =>
    peals.map((peal) => ({ part, peal })),
  ).map(({ part, peal }, k) => {
    const left = corridorFrom + k * QUARTZ_CHAMBER_WIDTH
    return {
      part,
      peal,
      left,
      wall: left + QUARTZ_CHAMBER_WIDTH - 1,
      bell: left + QUARTZ_BELL_AT,
      /** Staggered, so no two neighbouring bells ring together. */
      phase: (k * 67) % QUARTZ_BELL_PERIOD,
    }
  })
  const corridor = {
    from: corridorFrom,
    end: corridorFrom + chambers.length * QUARTZ_CHAMBER_WIDTH,
    chambers,
  }
  const finishFrom = corridor.end + 1
  const finish = { from: finishFrom, goal: finishFrom + 14 }
  const width = finishFrom + 28
  const left = width + 2
  return {
    floor: QUARTZ_FLOOR,
    start: 2,
    entry,
    halls: [...lower, ...upper],
    lower,
    upper,
    cutting,
    arena,
    corridor,
    finish,
    width,
    /** The geode vault under the cutting room: three bounces to the Gear. */
    vault: {
      left,
      width: 34,
      top: 3,
      floor: QUARTZ_FLOOR,
      exit: left + 3,
      vial: { col: left + 5, row: QUARTZ_FLOOR - 1 },
      shot: { row: QUARTZ_FLOOR, from: left + 6, to: left + 8 },
      faces: [
        { col: left + 12, row: 20, face: '/' as const },
        { col: left + 12, row: 10, face: '/' as const },
        { col: left + 20, row: 10, face: '/' as const },
      ],
      prism: { col: left + 20, row: 6 },
      door: { col: left + 25, top: 4, bottom: QUARTZ_FLOOR - 1 },
      gear: left + 29,
    },
  }
})()

export const QUARTZ_FACES: NonNullable<StageDef['crystalFaces']> = [
  ...QUARTZ.halls.flatMap((hall) => hall.faces),
  ...QUARTZ.vault.faces,
]

/** The halls' prism locks in course order, the geode vault's last. */
export const QUARTZ_LOCKS: NonNullable<StageDef['prismLocks']> = [
  ...QUARTZ.halls.map((hall) => ({
    prisms: [{ ...hall.prism, shot: { ...hall.shot } }],
    door: { ...hall.door },
    vial: { ...hall.vial },
  })),
  {
    prisms: [{ ...QUARTZ.vault.prism, shot: { ...QUARTZ.vault.shot } }],
    door: { ...QUARTZ.vault.door },
    vial: { ...QUARTZ.vault.vial },
  },
]

/** The crystal doors (authored solid) and the crystal knob over each prism. */
function quartzLockCell(col: number, row: number): string | null {
  for (const lock of QUARTZ_LOCKS) {
    const { door } = lock
    if (col === door.col && row >= door.top && row <= door.bottom) return 'B'
    for (const prism of lock.prisms)
      if (col === prism.col && row === prism.row - 1) return 'B'
  }
  return null
}

function quartzVaultCell(col: number, row: number): string {
  const v = QUARTZ.vault
  const o = col - v.left
  if (o < 0 || o >= v.width || row < v.top) return '.'
  if (o === 0 || o === v.width - 1 || row === v.top || row > v.floor) return 'B'
  const lock = quartzLockCell(col, row)
  if (lock) return lock
  if (row === v.floor) return col === v.exit ? 'E' : '#'
  if (row === v.floor - 1 && col === v.gear) return '*'
  if (row === 17 && o >= 15 && o <= 17) return 'o'
  if (row === v.floor - 1 && (o === 27 || o === 31)) return 'o'
  return '.'
}

type QuartzHall = (typeof QUARTZ.halls)[number]

function quartzHallCell(hall: QuartzHall, col: number, row: number): string {
  if (col === hall.wall && row <= QUARTZ_LINTEL) return 'B'
  if (col >= hall.pit && col < hall.pit + QUARTZ_PIT)
    return row === QUARTZ_FLOOR - 4 && (col - hall.pit) % 2 === 1 ? 'o' : '.'
  if (row >= QUARTZ_FLOOR) return '#'
  if (row === QUARTZ_FLOOR - 1 && col === hall.foe) return hall.look
  if (row === QUARTZ_FLOOR - 3 && col === hall.door.col + 2) return 'o'
  return '.'
}

function quartzArenaCell(col: number, row: number): string {
  const { arena } = QUARTZ
  if (row >= QUARTZ_FLOOR) return '#'
  if (col === arena.end) return 'B'
  if (row !== QUARTZ_FLOOR - 1) return '.'
  if (col === arena.gate) return 'X'
  if (col === arena.warden) return 'M'
  return '.'
}

/** The echo bells, one per corridor chamber, in course order. */
export const QUARTZ_BELLS: NonNullable<StageDef['echoBells']> =
  QUARTZ.corridor.chambers.map((chamber) => ({
    col: chamber.bell,
    row: QUARTZ_FLOOR,
    period: QUARTZ_BELL_PERIOD,
    phase: chamber.phase,
    peal: chamber.peal,
    from: chamber.left,
    to: chamber.wall,
  }))

function quartzCorridorCell(col: number, row: number): string {
  const { corridor } = QUARTZ
  if (row >= QUARTZ_FLOOR) return '#'
  if (col === corridor.end) return row <= QUARTZ_LINTEL ? 'B' : '.'
  const o = (col - corridor.from) % QUARTZ_CHAMBER_WIDTH
  if (o === 0 && row <= QUARTZ_LINTEL) return 'B'
  if (row === QUARTZ_FLOOR - 4 && o >= 6 && o <= 12 && o % 3 === 0) return 'o'
  return '.'
}

function quartzFinishCell(col: number, row: number): string {
  const { finish, width } = QUARTZ
  if (col === width - 1) return 'B'
  if (row >= QUARTZ_FLOOR) return '#'
  if (row === QUARTZ_FLOOR - 1 && col === finish.goal) return 'G'
  const o = col - finish.from
  if (row === QUARTZ_FLOOR - 2 && o > 3 && o < 14 && o % 2 === 0) return 'o'
  return '.'
}

function quartzCuttingCell(col: number, row: number): string {
  const c = QUARTZ.cutting
  if (col === c.wall && row <= QUARTZ_LINTEL) return 'B'
  if (col > c.from && col < c.wall && row <= c.ceiling) return 'B'
  if (row === QUARTZ_FLOOR && col === c.door) return 'D'
  if (row >= QUARTZ_FLOOR) return '#'
  if (row === QUARTZ_FLOOR - 1 && col === c.checkpoint) return 'K'
  if (row === QUARTZ_FLOOR - 1 && col === c.heart) return '+'
  const o = col - c.from
  if (row === QUARTZ_FLOOR - 3 && o >= 18 && o <= 26 && o % 2 === 0) return 'o'
  return '.'
}

function quartzCell(col: number, row: number): string {
  const K = QUARTZ
  if (col >= K.vault.left) return quartzVaultCell(col, row)
  if (col >= K.width) return '.'
  const lock = quartzLockCell(col, row)
  if (lock) return lock
  if (col >= K.finish.from) return quartzFinishCell(col, row)
  if (col >= K.corridor.from) return quartzCorridorCell(col, row)
  if (col >= K.arena.gate) return quartzArenaCell(col, row)
  if (col >= K.cutting.from && col <= K.cutting.wall)
    return quartzCuttingCell(col, row)
  if (col <= K.entry.wall) {
    if (col === K.entry.wall && row <= QUARTZ_LINTEL) return 'B'
    if (row >= QUARTZ_FLOOR) return '#'
    if (row === QUARTZ_FLOOR - 1 && col === K.start) return '@'
    if (row === QUARTZ_FLOOR - 2 && col >= 10 && col <= 16 && col % 2 === 0)
      return 'o'
    return '.'
  }
  const hall = K.halls.find((h) => col >= h.left && col <= h.wall)!
  return quartzHallCell(hall, col, row)
}

export const QUARTZ_KEEP: StageDef = {
  code: QUARTZ_NODE_ID,
  name: 'Quartz Keep',
  echoWarden: { gate: QUARTZ.arena.gate, end: QUARTZ.arena.end },
  wildwater: {
    name: 'Crystal Growth',
    tap: { ...QUARTZ.cutting.tap },
    pearl: { ...QUARTZ.cutting.pearl },
    steps: [],
    crystalGrowth: {
      from: QUARTZ.cutting.from + 1,
      to: QUARTZ.cutting.wall - 1,
    },
  },
  crystalFaces: QUARTZ_FACES,
  prismLocks: QUARTZ_LOCKS,
  echoBells: QUARTZ_BELLS,
  rows: Array.from({ length: 24 }, (_, row) =>
    Array.from({ length: QUARTZ.vault.left + QUARTZ.vault.width }, (_, col) =>
      quartzCell(col, row),
    ).join(''),
  ),
}

/**
 * The Long Drop (6-4, GEN2-WORLDS.md): a descending mine. The separate course
 * code preserves Gen-1 6-4 for the castle. Upper windward shelf, brittle
 * intermediate crystal floors, inspection checkpoint and lower Rose rails.
 * Falling Up reverses the descent beneath a sealed crystal ceiling.
 * The final Test offers an upper glide deck or a lower mimic-puddle run.
 */
export const LONG_DROP_NODE_ID = '6-4'
export const LONG_DROP = (() => {
  // Each terrace has its own elevation and a generous landing bank. The
  // first fall is substantially deeper, allowing a glide against the wind.
  const heights = [
    12, 36, 48, 58, 68, 80, 90, 102, 112, 126, 136, 146, 158, 168, 180, 190,
    202, 212, 224, 236,
  ]
  const widths = [
    60, 80, 84, 100, 112, 104, 108, 106, 116, 118, 112, 110, 104, 116, 112, 108,
    106, 110, 108, 110,
  ]
  let next = 0
  const terraces = heights.map((row, i) => {
    const from = next
    next += widths[i]!
    return { from, to: next - 1, row }
  })
  // Eleven rows above the lower bank: a normal jump cannot reach the Gear.
  const cave = { from: 78, to: 95, row: 25, gear: 86 }
  const crystals = [2, 5, 7, 12, 16].map((i) => ({
    row: terraces[i - 1]!.row + 7,
    from: terraces[i]!.from,
    to: terraces[i]!.from + 9,
  }))
  const mid = terraces[9]!
  const fallingUp = {
    roof: mid.row - 10,
    from: mid.from + 32,
    to: mid.from + 65,
    tap: { col: mid.from + 37, row: mid.row },
    pearl: { col: mid.from + 60, row: mid.row - 8 },
  }
  const finish = terraces[terraces.length - 1]!
  // Low inspection ribs interrupt the banks with ordinary jump tests.
  // Keep the windward cave, Falling Up chamber and Rose rail bank clear.
  const ribs = terraces.flatMap((terrace, index) => {
    if (index < 2 || terrace === mid || terrace === finish) return []
    return [37, 72].map((offset, rib) => ({
      from: terrace.from + offset,
      to: terrace.from + offset + 1,
      row: terrace.row,
      height: (index + rib) % 2 === 0 ? 2 : 1,
    }))
  })
  const test = {
    from: next,
    to: next + 79,
    floor: finish.row + 12,
    deck: { from: next + 7, to: next + 57, row: finish.row + 4 },
    mimics: [22, 36, 50].map((offset) => next + offset),
  }
  const rails = [
    [finish.from + 29, finish.from + 31],
    [finish.from + 53, finish.from + 55],
  ] as const
  return {
    terraces,
    cave,
    fallingUp,
    crystals,
    ribs,
    checkpoint: { col: mid.from + 25, row: mid.row },
    finish,
    rails,
    test,
    goal: test.to - 5,
    rows: test.floor + 3,
    width: test.to + 1,
  }
})()

function longDropCell(col: number, row: number): string {
  const drop = LONG_DROP
  const test = drop.test
  if (col >= test.from) {
    if (row >= test.floor) return '#'
    if (row === test.floor - 1 && test.mimics.includes(col)) return 'i'
    if (row === test.floor - 1 && col === drop.goal) return 'G'
    if (row === test.deck.row && col >= test.deck.from && col <= test.deck.to)
      return '='
    if (
      row === test.deck.row - 1 &&
      col >= test.deck.from &&
      col <= test.deck.to
    )
      return col % 6 === 0 ? 'o' : '.'
    return '.'
  }
  const terrace = drop.terraces.find((t) => col >= t.from && col <= t.to)!
  if (
    drop.rails.some(([from, to]) => col >= from && col <= to) &&
    row >= terrace.row
  )
    return '.'
  if (
    drop.crystals.some(
      (span) => row === span.row && col >= span.from && col <= span.to,
    )
  )
    return 'B'
  if (col >= drop.cave.from && col <= drop.cave.to) {
    if (row === drop.cave.row) return 'B'
    if (row === drop.cave.row - 1 && col === drop.cave.gear) return '*'
    if (row === drop.cave.row - 1 && (col === 81 || col === 91)) return 'o'
  }
  if (
    row === drop.fallingUp.roof &&
    col >= drop.fallingUp.from &&
    col <= drop.fallingUp.to
  )
    return 'B'
  if (row >= terrace.row) return '#'
  if (
    drop.ribs.some(
      (rib) =>
        col >= rib.from &&
        col <= rib.to &&
        row >= rib.row - rib.height &&
        row < rib.row,
    )
  )
    return 'B'
  if (row !== terrace.row - 1) return '.'
  if (col === 2) return '@'
  if (col === 8) return '7'
  if (drop.crystals.some((span) => col === span.from - 8)) return '5'
  if (col === drop.checkpoint.col) return 'K'
  // Fresh bellows before the second half and after the brittle floors.
  if (col === drop.checkpoint.col - 20 || col === drop.finish.from + 10)
    return '7'
  if (col === terrace.from + 18 && terrace !== drop.terraces[0]) return '+'
  if (col >= terrace.to - 15 && col < terrace.to - 4 && col % 3 === 0)
    return 'o'
  return '.'
}

export const LONG_DROP_COURSE: StageDef = {
  code: '6-drop',
  name: 'The Long Drop',
  descent: true,
  wildwater: {
    name: 'Falling Up',
    tap: LONG_DROP.fallingUp.tap,
    pearl: LONG_DROP.fallingUp.pearl,
    steps: [],
    throughPool: {
      from: LONG_DROP.fallingUp.from + 1,
      to: LONG_DROP.fallingUp.to - 1,
      roof: LONG_DROP.fallingUp.roof,
    },
  },
  crystalFloors: LONG_DROP.crystals.map((span) => ({ ...span })),
  switchBlocks: roseRails(LONG_DROP.finish.row, LONG_DROP.rails),
  windRooms: [{ from: 60, to: 95, dir: -1, steady: true }],
  rows: Array.from({ length: LONG_DROP.rows }, (_, row) =>
    Array.from({ length: LONG_DROP.width }, (_, col) =>
      longDropCell(col, row),
    ).join(''),
  ),
}

/**
 * Laundry Line Leap (7-4, GEN2-WORLDS.md): a new rooftop course at a map node
 * whose id is also the Gen-1 code of the 7-castle spire, so it carries its
 * own course code. Tenement roofs share one walking row; every gap between
 * them is strung with a one-way laundry line three rows up. Short gaps are a
 * plain hop; wide ones need the line. Rose rails span each gap at the roof
 * row once Rose Chapel is cleared. Mid: the water-tower roof, climbed from a
 * one-way step. Sub: the drying loft, a sealed room high above the roofs
 * reached by a pipe on a head-height one-way chimney ledge. The Umbrella
 * Dragon's shadow chase forces the scroll over the last roofs; its dive cuts
 * the high Gear line over the final roof. Wildwater, Washday Wind: the Tap
 * on roof 1 inflates the washing into a chain of floating sails that bounce
 * her across the next wide gaps to a Pearl above them. The three-dive Test
 * is still to be built on this layout.
 */
export const LAUNDRY_NODE_ID = '7-4'
export const LAUNDRY = (() => {
  const row = 20
  const lineRise = 3
  // [gap before this roof, roof width]; the first roof has no gap.
  // Keep the Washday Wind district intact, then cross a second washing
  // district before the water tower and a longer chase after the loft.
  const approach: readonly (readonly [number, number])[] = [
    [0, 40],
    [4, 30],
    [9, 32],
    [5, 28],
    [10, 34],
    [5, 30],
    [10, 34],
    [4, 28],
    [9, 36],
    [5, 30],
    [10, 34],
    [4, 28],
    [9, 36],
  ]
  const towerAndLoft: readonly (readonly [number, number])[] = [
    [4, 44],
    [9, 30],
    [5, 46],
  ]
  const chase: readonly (readonly [number, number])[] = [
    [10, 30],
    [4, 30],
    [9, 34],
    [5, 28],
    [10, 36],
    [4, 30],
    [9, 34],
    [5, 28],
    [10, 36],
    [4, 28],
    [9, 40],
  ]
  const towerIndex = approach.length
  const chaseIndex = towerIndex + towerAndLoft.length
  const plan = [...approach, ...towerAndLoft, ...chase]
  let next = 0
  const roofs = plan.map(([gap, width]) => {
    const from = next + gap
    next = from + width
    return { from, to: next - 1 }
  })
  const gaps = roofs
    .slice(1)
    .map((roof, i) => ({ from: roofs[i]!.to + 1, to: roof.from - 1 }))
  const lines = gaps.map((gap) => ({
    row: row - lineRise,
    from: gap.from - 2,
    to: gap.to + 2,
  }))
  // Mid: the water tower stands between the two districts.
  const towerRoof = roofs[towerIndex]!
  const tower = {
    from: towerRoof.from + 14,
    to: towerRoof.from + 22,
    top: row - 6,
    step: { row: row - 3, from: towerRoof.from + 9, to: towerRoof.from + 13 },
  }
  // Sub: the chimney ledge on the last roof before the chase carries the loft pipe.
  const loftRoof = roofs[chaseIndex - 1]!
  const ledge = {
    row: row - 3,
    from: loftRoof.from + 12,
    to: loftRoof.from + 18,
  }
  const loft = {
    left: loftRoof.from + 6,
    right: loftRoof.from + 32,
    top: 2,
    bottom: 10,
    pipeCol: loftRoof.from + 15,
    exitCol: loftRoof.from + 9,
    lines: [
      { row: 7, from: loftRoof.from + 12, to: loftRoof.from + 17 },
      { row: 5, from: loftRoof.from + 20, to: loftRoof.from + 25 },
      { row: 7, from: loftRoof.from + 27, to: loftRoof.from + 30 },
    ],
    ledge,
  }
  // Secret: high over the last roof a lone washing line, out of reach,
  // carries the Gear at its far end. Only an Umbrella Dragon dive struck
  // under the line cuts it, and the Gear drops onto the roof ahead of her.
  const lastRoof = roofs[roofs.length - 1]!
  const gearLine = {
    row: row - 10,
    from: lastRoof.from + 4,
    to: lastRoof.from + 24,
    gearCol: lastRoof.from + 24,
  }
  // Wildwater, Washday Wind: the Tap is on roof 1. Its washing inflates into
  // a chain of sails, one every `sailStep` columns at `sailRow`, from the
  // first wide gap to the third, and the Pearl floats above the last sail,
  // higher than any jump from a roof reaches.
  const sailRow = row - 4
  const sailStep = 9
  const firstSail = gaps[1]!.from + 2
  const lastSail = gaps[3]!.from + 2
  const sails: { col: number; row: number }[] = []
  for (let col = firstSail; col <= lastSail; col += sailStep)
    sails.push({ col, row: sailRow })
  const finalSail = sails[sails.length - 1]!
  const washday = {
    tap: { col: roofs[1]!.from + 19, row },
    sails,
    pearl: { col: finalSail.col + 3, row: row - 12 },
  }
  const testLine = { from: next + 1, to: next + 24, row: row - 3 }
  const width = next + 36
  lastRoof.to = width - 1
  return {
    row,
    roofs,
    chaseStart: roofs[chaseIndex]!.from + 5,
    gaps,
    lines,
    testLine,
    tower,
    checkpoint: tower.from + 4,
    loft,
    gearLine,
    washday,
    goal: width - 6,
    width,
    rows: 24,
  }
})()

function laundryLoftCell(col: number, row: number): string | undefined {
  const a = LAUNDRY.loft
  if (col < a.left || col > a.right || row < a.top || row > a.bottom)
    return undefined
  if (row === a.top || row === a.bottom || col === a.left || col === a.right)
    return 'B'
  if (col === a.exitCol && row >= a.bottom - 2) return 'E'
  for (const line of a.lines) {
    if (row === line.row && col >= line.from && col <= line.to) return '='
    if (row === line.row - 1 && col >= line.from && col <= line.to) return 'o'
  }
  if (row === a.bottom - 1 && col > a.exitCol + 2 && col < a.right - 1)
    return col % 2 ? 'o' : '.'
  return '.'
}

function laundryCell(col: number, row: number): string {
  const L = LAUNDRY
  const loft = laundryLoftCell(col, row)
  if (loft) return loft
  const onRoof = L.roofs.some((roof) => col >= roof.from && col <= roof.to)
  if (row >= L.row) return onRoof ? '#' : '.'
  const t = L.tower
  if (col >= t.from && col <= t.to && row >= t.top) return 'B'
  if (row === t.top - 1 && col === L.checkpoint) return 'K'
  if (row === t.step.row && col >= t.step.from && col <= t.step.to) return '='
  const ledge = L.loft.ledge
  if (row === ledge.row && col >= ledge.from && col <= ledge.to) return '='
  if (col === L.loft.pipeCol && row >= ledge.row - 2 && row < ledge.row)
    return 'D'
  for (const line of L.lines) {
    if (row === line.row && col >= line.from && col <= line.to) return '='
    // Washing pegged on the line: a token above every other peg.
    if (row === line.row - 1 && col > line.from && col < line.to && col % 2)
      return 'o'
  }
  const test = L.testLine
  if (row === test.row && col >= test.from && col <= test.to) return '='
  if (row === L.gearLine.row + 1 && col === L.gearLine.gearCol) return '*'
  if (row === L.row - 1) {
    if (col === 2) return '@'
    if (col === L.goal) return 'G'
    const roof = L.roofs.find((r) => col >= r.from + 6 && col <= r.to - 6)
    if (roof && (col - roof.from) % 7 === 3) return 'o'
  }
  return '.'
}

// The final roofs become a forced-scroll escape after the drying loft.
export const LAUNDRY_DRAGON = {
  from: LAUNDRY.chaseStart,
  to: LAUNDRY.testLine.from - 6,
  speed: 2.6,
  tell: 42,
  dive: 12,
  rest: 60,
  radius: 22,
}

export const LAUNDRY_LINE_LEAP: StageDef = {
  code: '7-laundry',
  name: 'Laundry Line Leap',
  autoScroll: LAUNDRY_DRAGON,
  wildwater: {
    name: 'Washday Wind',
    tap: { ...LAUNDRY.washday.tap },
    pearl: { ...LAUNDRY.washday.pearl },
    steps: [],
    washdayWind: { sails: LAUNDRY.washday.sails.map((sail) => ({ ...sail })) },
  },
  switchBlocks: roseRails(
    LAUNDRY.row,
    LAUNDRY.gaps.map(({ from, to }) => [from, to] as const),
  ),
  rows: Array.from({ length: LAUNDRY.rows }, (_, row) =>
    Array.from({ length: LAUNDRY.width }, (_, col) =>
      laundryCell(col, row),
    ).join(''),
  ),
}

/** New Gen-2 courses that play at a map node whose id is also a Gen-1 code. */
const NODE_COURSES: ReadonlyMap<string, StageDef> = new Map([
  [SLUICEGATE_NODE_ID, SLUICEGATE_STEPS],
  [KELPGLASS_NODE_ID, KELPGLASS_SHALLOWS],
  [WINDFALL_NODE_ID, WINDFALL_RIDGE],
  [STRONGMAN_NODE_ID, STRONGMAN_ALLEY],
  [RIGGING_NODE_ID, BIG_TOP_RIGGING],
  [ROPEWAY_NODE_ID, ROPEWAY_HOME],
  [WINDMILL_NODE_ID, WINDMILL_PLATFORM],
  [AIRSHIP_NODE_ID, AIRSHIP_SORTING_YARD],
  [ROD_RUN_NODE_ID, LIGHTNING_ROD_RUN],
  [LONG_DROP_NODE_ID, LONG_DROP_COURSE],
  [LAUNDRY_NODE_ID, LAUNDRY_LINE_LEAP],
])

export function optionalCourse(code: string | undefined): StageDef | undefined {
  if (code === DRIP_PARLOUR.code) return DRIP_PARLOUR
  if (code === HOLLOW_CIDER_HOUSE.code) return HOLLOW_CIDER_HOUSE
  if (code === LIGHTHOUSE_HUSH.code) return LIGHTHOUSE_HUSH
  if (code === BECALMED_INN.code) return BECALMED_INN
  if (code === HALL_OF_HUMS.code) return HALL_OF_HUMS
  if (code === TEAHOUSE.code) return TEAHOUSE
  if (code === RUSTBOLT_KEEP.code) return RUSTBOLT_KEEP
  if (code === PRESSROOM_KEEP.code) return PRESSROOM_KEEP
  if (code === BARNACLE_BULWARK.code) return BARNACLE_BULWARK
  if (code === LAMPLIGHT_RAPIDS.code) return LAMPLIGHT_RAPIDS
  if (code === ORCHARD_UPDRAFT.code) return ORCHARD_UPDRAFT
  if (code === CLOUDWELL.code) return CLOUDWELL
  if (code === PRISM_RAIN.code) return PRISM_RAIN
  if (code === LANTERN_COMET.code) return LANTERN_COMET
  if (code === HEADWATER.code) return HEADWATER
  if (code === CALLIOPE_KEEP.code) return CALLIOPE_KEEP
  if (code === GONDOLA_KEEP.code) return GONDOLA_KEEP
  if (code === QUARTZ_KEEP.code) return QUARTZ_KEEP
  if (code === PAGODA_STEEPWELL.code) return PAGODA_STEEPWELL
  if (code === SPILLWAY_BASTION.code) return SPILLWAY_BASTION
  if (code === CURATORS_GALLERY.code) return CURATORS_GALLERY
  for (const course of NODE_COURSES.values())
    if (code === course.code) return course
  return chapelCourse(code)
}

export function optionalCourseAtNode(
  id: string | undefined,
): StageDef | undefined {
  return (id && NODE_COURSES.get(id)) || optionalCourse(id)
}

/** The map node a node-bound course is played from, by its course code. */
export function nodeOfCourse(code: string): string | undefined {
  for (const [id, course] of NODE_COURSES) if (course.code === code) return id
  return undefined
}

/** Every playable stage, in campaign order. */
export const CAMPAIGN: StageDef[] = [
  ...WORLD_ONE,
  ...WORLD_TWO,
  ...WORLD_THREE,
  ...WORLD_FOUR,
  ...WORLD_FIVE,
  ...WORLD_SIX,
  ...WORLD_SEVEN,
  ...WORLD_EIGHT,
]

/**
 * World 5's first three spines, by the course their nodes play now. Only the
 * course she can walk to has a Gear to find; a Gear saved under the old code
 * counts as the new one.
 */
export const REBUILT_SPINES: ReadonlyMap<string, string> = new Map([
  ['5-1', ROPEWAY_HOME.code],
  ['5-2', WINDMILL_PLATFORM.code],
  ['5-3', AIRSHIP_SORTING_YARD.code],
])

export const WILDWATER_COURSE_CODES: readonly string[] = [
  ...CAMPAIGN.filter((course) => course.wildwater).map((course) => course.code),
  DRIP_PARLOUR.code,
  HOLLOW_CIDER_HOUSE.code,
  LIGHTHOUSE_HUSH.code,
  BECALMED_INN.code,
  HALL_OF_HUMS.code,
  RUSTBOLT_KEEP.code,
  PRESSROOM_KEEP.code,
  BARNACLE_BULWARK.code,
  SLUICEGATE_STEPS.code,
  KELPGLASS_SHALLOWS.code,
  WINDFALL_RIDGE.code,
  LAMPLIGHT_RAPIDS.code,
  ORCHARD_UPDRAFT.code,
  CLOUDWELL.code,
  PRISM_RAIN.code,
  LANTERN_COMET.code,
  HEADWATER.code,
  STRONGMAN_ALLEY.code,
  CALLIOPE_KEEP.code,
  BIG_TOP_RIGGING.code,
  ROPEWAY_HOME.code,
  WINDMILL_PLATFORM.code,
  AIRSHIP_SORTING_YARD.code,
  LIGHTNING_ROD_RUN.code,
  GONDOLA_KEEP.code,
  QUARTZ_KEEP.code,
  LONG_DROP_COURSE.code,
  TEAHOUSE.code,
  PAGODA_STEEPWELL.code,
  LAUNDRY_LINE_LEAP.code,
  SPILLWAY_BASTION.code,
  CURATORS_GALLERY.code,
]

export const GEAR_COURSE_CODES: readonly string[] = [
  ...CAMPAIGN.map((stage) => stage.code).filter(
    (code) => !REBUILT_SPINES.has(code),
  ),
  TEAHOUSE.code,
  DRIP_PARLOUR.code,
  HOLLOW_CIDER_HOUSE.code,
  LIGHTHOUSE_HUSH.code,
  BECALMED_INN.code,
  HALL_OF_HUMS.code,
  RUSTBOLT_KEEP.code,
  PRESSROOM_KEEP.code,
  BARNACLE_BULWARK.code,
  SLUICEGATE_STEPS.code,
  KELPGLASS_SHALLOWS.code,
  WINDFALL_RIDGE.code,
  LAMPLIGHT_RAPIDS.code,
  ORCHARD_UPDRAFT.code,
  CLOUDWELL.code,
  PRISM_RAIN.code,
  LANTERN_COMET.code,
  HEADWATER.code,
  STRONGMAN_ALLEY.code,
  CALLIOPE_KEEP.code,
  BIG_TOP_RIGGING.code,
  ROPEWAY_HOME.code,
  WINDMILL_PLATFORM.code,
  AIRSHIP_SORTING_YARD.code,
  LIGHTNING_ROD_RUN.code,
  GONDOLA_KEEP.code,
  QUARTZ_KEEP.code,
  LONG_DROP_COURSE.code,
  PAGODA_STEEPWELL.code,
  LAUNDRY_LINE_LEAP.code,
  SPILLWAY_BASTION.code,
  CURATORS_GALLERY.code,
]

export function stageWorld(code: string): number {
  return Number(code.split('-')[0])
}

export const SOLID_EMPTY = 0
export const SOLID_GROUND = 1
export const SOLID_BLOCK = 2
export const SOLID_LEDGE = 3
export const SOLID_GATE = 4
export const SOLID_PIPE = 5
export const SOLID_CRATE = 6
export const SOLID_WATER = 7
export const SOLID_ICE = 11
export const SOLID_SNOWBANK = 12
export const SOLID_FRAGILE_ICE = 13
export const SOLID_BELT_LEFT = 8
export const SOLID_BELT_RIGHT = 9
export const SOLID_BRIDGE = 10
/** Climbable, never a wall; its topmost rung is a one-way ledge to stand on. */
export const SOLID_LADDER = 14
/** A wall until the heroine touches it holding a brass key; the whole bolt opens. */
export const SOLID_LOCK = 15
/** One-way, walkable 45-degree terrain surfaces. */
export const SOLID_SLOPE_UP = 16
export const SOLID_SLOPE_DOWN = 17
/** A wall that lifts while every scale plate on the stage is weighed down. */
export const SOLID_SLUICE = 18

export function isSlope(solid: number): boolean {
  return solid === SOLID_SLOPE_UP || solid === SOLID_SLOPE_DOWN
}

export function slopeHeight(solid: number, localX: number): number {
  const x = Math.max(0, Math.min(TILE, localX))
  return solid === SOLID_SLOPE_UP ? TILE - x : x
}

export type SpawnKind =
  | 'token'
  | 'pumpbug'
  | 'rivet-roller'
  | 'steam-vent'
  | 'springstep'
  | 'piston'
  | 'lift'
  | 'checkpoint'
  | 'goal'
  | 'valve'
  | 'boss'
  | 'minnow'
  | 'cork-crab'
  | 'glass-gull'
  | 'moss-lantern'
  | 'spring-hare'
  | 'raft'
  | 'gasket-golem'
  | 'paper-kite'
  | 'umbrella-mite'
  | 'wind'
  | 'cargo'
  | 'puddle-mimic'
  | 'siphon-sprite'
  | 'chimney-spirit'
  | 'tea-kettle-knight'
  | 'power-springstep'
  | 'power-storm'
  | 'power-lift'
  | 'power-sailwing'
  | 'power-ballast'
  | 'power-tidecoat'
  | 'power-bellows'
  | 'heart'
  | 'gear'
  | 'glider'
  | 'icicle'
  | 'snowball'
  | 'gravity-well'
  | 'air-canister'
  | 'air-dock'
  | 'orbital-debris'
  | 'solar-gust'
  | 'key'
  | 'scale-plate'
  | 'springfruit'
  | 'carry-lantern'
  | 'teacup-haunt'

export type Spawn = {
  kind: SpawnKind
  col: number
  row: number
  giant?: boolean
}

export type Door = { col: number; row: number; to: number }

export type PipeRoom = {
  left: number
  top: number
  right: number
  bottom: number
}

export type Stage = {
  code: string
  name: string
  /** StageDef.hostWorld: the world an Upstream Sky course borrows. */
  hostWorld?: number
  cols: number
  rows: number
  /** One SOLID_* per tile, row-major. */
  solid: Uint8Array
  start: { col: number; row: number }
  spawns: Spawn[]
  /** Pipe doors: standing on top of one and pressing down leads to `to`. */
  doors: Door[]
  /** The boss gate column, if the stage ends in a boss arena. */
  gate: number | null
  dark: boolean
  snow: boolean
  space: boolean
}

const SPAWNS: Record<string, SpawnKind> = {
  o: 'token',
  p: 'pumpbug',
  r: 'rivet-roller',
  '^': 'steam-vent',
  s: 'springstep',
  P: 'piston',
  L: 'lift',
  K: 'checkpoint',
  G: 'goal',
  v: 'valve',
  M: 'boss',
  m: 'minnow',
  k: 'cork-crab',
  u: 'glass-gull',
  l: 'moss-lantern',
  h: 'spring-hare',
  F: 'raft',
  j: 'gasket-golem',
  y: 'paper-kite',
  n: 'umbrella-mite',
  '~': 'wind',
  Q: 'cargo',
  i: 'puddle-mimic',
  z: 'siphon-sprite',
  t: 'chimney-spirit',
  T: 'tea-kettle-knight',
  '1': 'power-springstep',
  '2': 'power-storm',
  '3': 'power-lift',
  '4': 'power-sailwing',
  '5': 'power-ballast',
  '6': 'power-tidecoat',
  '7': 'power-bellows',
  '+': 'heart',
  '*': 'gear',
  '!': 'glider',
  e: 'icicle',
  q: 'snowball',
  '?': 'gravity-well',
  '%': 'air-canister',
  ';': 'air-dock',
  '&': 'orbital-debris',
  $: 'solar-gust',
  '0': 'key',
  _: 'scale-plate',
  x: 'springfruit',
  '{': 'carry-lantern',
  '(': 'teacup-haunt',
}

/** Giant versions of the original foe roster. Each glyph plays with the base AI. */
export const GIANT_FOES = {
  a: 'pumpbug',
  A: 'rivet-roller',
  C: 'minnow',
  H: 'cork-crab',
  I: 'glass-gull',
  J: 'moss-lantern',
  N: 'spring-hare',
  O: 'gasket-golem',
  R: 'paper-kite',
  S: 'umbrella-mite',
  U: 'puddle-mimic',
  V: 'siphon-sprite',
  W: 'chimney-spirit',
  Y: 'tea-kettle-knight',
} as const satisfies Record<string, SpawnKind>

const SOLIDS: Record<string, number> = {
  '#': SOLID_GROUND,
  B: SOLID_BLOCK,
  '=': SOLID_LEDGE,
  g: SOLID_GATE,
  D: SOLID_PIPE,
  E: SOLID_PIPE,
  c: SOLID_CRATE,
  w: SOLID_WATER,
  f: SOLID_ICE,
  b: SOLID_SNOWBANK,
  d: SOLID_FRAGILE_ICE,
  '<': SOLID_BELT_LEFT,
  '>': SOLID_BELT_RIGHT,
  ':': SOLID_BRIDGE,
  '|': SOLID_LADDER,
  '[': SOLID_LOCK,
  Z: SOLID_SLUICE,
  '/': SOLID_SLOPE_UP,
  '\\': SOLID_SLOPE_DOWN,
}

/** Parser-supported symbols: the Maker must expose every mechanic when the engine grows. */
export const STAGE_GLYPHS = Object.freeze([
  '.',
  '@',
  'X',
  ...Object.keys(SPAWNS),
  ...Object.keys(GIANT_FOES),
  ...Object.keys(SOLIDS),
])

/** The top cell of each vertical run of `mark`, left to right. */
function pipeTops(def: StageDef, mark: string) {
  const tops: { col: number; row: number }[] = []
  def.rows.forEach((line, row) => {
    for (let col = 0; col < line.length; col++)
      if (line[col] === mark && def.rows[row - 1]?.[col] !== mark)
        tops.push({ col, row })
  })
  return tops.sort((a, b) => a.col - b.col || a.row - b.row)
}

export function parseStage(def: StageDef): Stage {
  const rows = def.rows.length
  const cols = def.rows[0]!.length
  if (def.rows.some((line) => line.length !== cols))
    throw new Error(`stage ${def.code}: ragged rows`)
  const solid = new Uint8Array(cols * rows)
  const spawns: Spawn[] = []
  let start: { col: number; row: number } | null = null
  let gate: number | null = null
  def.rows.forEach((line, row) => {
    for (let col = 0; col < cols; col++) {
      const ch = line[col]!
      if (SOLIDS[ch]) solid[row * cols + col] = SOLIDS[ch]!
      else if (GIANT_FOES[ch as keyof typeof GIANT_FOES])
        spawns.push({
          kind: GIANT_FOES[ch as keyof typeof GIANT_FOES],
          col,
          row,
          giant: true,
        })
      else if (SPAWNS[ch]) spawns.push({ kind: SPAWNS[ch]!, col, row })
      else if (ch === '@') start = { col, row }
      else if (ch === 'X') gate = col
      else if (ch !== '.') throw new Error(`stage ${def.code}: unknown "${ch}"`)
      if (ch === 'm' || ch === 'C') solid[row * cols + col] = SOLID_WATER
    }
  })
  for (const kelp of def.glassKelp ?? [])
    for (let row = kelp.top; row <= kelp.bottom; row++)
      solid[row * cols + kelp.col] = SOLID_BLOCK
  for (const curtain of def.rootCurtains ?? [])
    for (let row = curtain.top; row <= curtain.bottom; row++)
      solid[row * cols + curtain.col] = SOLID_BLOCK
  for (const pool of def.silicaPools ?? [])
    for (const stone of pool.stones)
      for (let col = stone.from; col <= stone.to; col++)
        solid[stone.row * cols + col] = SOLID_LEDGE
  for (const sea of def.flooded ?? [])
    for (let row = sea.top; row <= sea.bottom; row++)
      for (let col = sea.from; col <= sea.to; col++)
        if (!solid[row * cols + col]) solid[row * cols + col] = SOLID_WATER
  if (!start) throw new Error(`stage ${def.code}: no start`)
  const entries = pipeTops(def, 'D')
  const exits = pipeTops(def, 'E')
  if (entries.length !== exits.length)
    throw new Error(`stage ${def.code}: unpaired pipe doors`)
  const doors: Door[] = []
  const pair = (
    entry: { col: number; row: number },
    exit: { col: number; row: number },
  ) => {
    doors.push({ ...entry, to: doors.length + 1 })
    doors.push({ ...exit, to: doors.length - 1 })
  }
  for (const link of def.pipeLinks ?? []) {
    const take = (tops: typeof entries, cell: typeof link.from) => {
      const at = tops.findIndex(
        (top) => top.col === cell.col && top.row === cell.row,
      )
      if (at < 0) throw new Error(`stage ${def.code}: pipe link to no pipe`)
      return tops.splice(at, 1)[0]!
    }
    pair(take(entries, link.from), take(exits, link.to))
  }
  entries.forEach((entry, i) => pair(entry, exits[i]!))
  return {
    code: def.code,
    name: def.name,
    ...(def.hostWorld ? { hostWorld: def.hostWorld } : {}),
    cols,
    rows,
    solid,
    start,
    spawns,
    doors,
    gate,
    dark: def.dark === true,
    snow: def.snow === true,
    space: def.space === true,
  }
}

/** Identify sealed rectangular chambers around pipe endpoints, not open-air pipes. */
export function enclosedPipeRooms(stage: Stage): PipeRoom[] {
  const rooms: PipeRoom[] = []
  const block = (col: number, row: number) =>
    stage.solid[row * stage.cols + col] === SOLID_BLOCK
  for (const door of stage.doors) {
    let left = door.col - 1
    let right = door.col + 1
    while (left >= 0 && !block(left, door.row)) left--
    while (right < stage.cols && !block(right, door.row)) right++
    if (left < 0 || right >= stage.cols || right - left < 3) continue
    const sealed = (row: number) => {
      for (let col = left; col <= right; col++)
        if (!block(col, row)) return false
      return true
    }
    let top = door.row - 1
    let bottom = door.row + 1
    while (top >= 0 && !sealed(top)) {
      if (!block(left, top) || !block(right, top)) break
      top--
    }
    while (bottom < stage.rows && !sealed(bottom)) {
      if (!block(left, bottom) || !block(right, bottom)) break
      bottom++
    }
    if (
      top < 0 ||
      bottom >= stage.rows ||
      !sealed(top) ||
      !sealed(bottom) ||
      door.row - top < 2 ||
      bottom - door.row < 1
    )
      continue
    const room = {
      left: left * TILE,
      top: top * TILE,
      right: (right + 1) * TILE,
      bottom: (bottom + 1) * TILE,
    }
    if (
      !rooms.some(
        (existing) => existing.left === room.left && existing.top === room.top,
      )
    )
      rooms.push(room)
  }
  return rooms
}
