// /utils/arcade/games/zuzuGhostTrail.ts
//
// Zuzu: Ghost Trail -- the Kind Robots Arcade's Ghosts 'n Goblins riff (conductor kr-arcade t-009 game
// factory; the campaign, t-015..t-020 and ghost-trail/CAMPAIGN-BLUEPRINT.md). Zuzu, the koala ronin,
// walks a haunted weird-west trail, a book of stages, each two or three authored acts, each guarded at
// its end by a boss from the thin places.
//
// The poncho rule, as in the classic: the first hit knocks Zuzu's poncho and kasa off, leaving him in
// his tunic; a second hit sends him back to the last checkpoint. Crates hide a fresh poncho. Jumps are
// committed once he leaves the ground. Left/right walk, Up or B jumps, A throws.
//
// Gear, as in the classic's weapon pickups: crates and the bundles some flyers carry hold a new
// throwable, and picking one up replaces the current one. Shuriken fly three ways, the spare kasa
// boomerangs back through everything in its path, a lantern lobs and leaves a ground fire that even
// catches spirits still in the dirt, and the iai cut is a short, strong katana slash.
//
// The trail is authored, not generated (ghostTrail/world.ts, campaign.ts, acts/): each act's ground and
// pits, ledges, solid blocks, moving platforms, hazards, updrafts and tide, its crates and relics, its
// checkpoints, and the squads waiting along it. A squad appears when Zuzu reaches it; every member has
// a stable id and, once put down, stays down for the run, through deaths and checkpoint retries, so
// nothing can be farmed. A thin ambient trickle is earned only by forward progress (the encounter
// budget below). Foes (ghostTrail/foes.ts) and bosses (ghostTrail/bosses.ts) all telegraph: a tell,
// an active window, a recovery to punish. Two friends wait along the way: the River Croc, a ferry who
// surfaces once the squad bothering him is down, and the abbey's caged novice, freed by breaking the
// lock and surviving the ambush it was bait for (kept with the relics; it adds to the ending page).
//
// Zuzu's canon (CAST-PICKS.md, VIDEO-GUARDRAILS.md): short and stocky, rust-brown poncho with orange
// zigzag trim, a wide straw kasa that shades his eyes, the katana across his back with the hilt over
// his right shoulder, and never a smile.

import { playEventCue } from '../eventCue'
import {
  BELL_ROAD,
  bellRoadCompletion,
  bellRoadGraph,
  readGhostRoadProgress,
  type GhostRoadProgress,
} from '../ghostTrail/bellRoad'
import { drawText } from '../font'
import type { MapDirection, MapPath } from '../overworldGraph'
import {
  BELL_ROOMS,
  BELL_SPECIAL_ID,
  optionalBellRoomForNode,
  shrineForSource,
} from '../ghostTrail/bellShrines'
import {
  drawFlyingKasa,
  drawFlyingPoncho,
  drawZuzu,
  drawZuzuFallen,
  drawZuzuPortrait,
} from '../ghostTrail/heroArt'
import {
  drawBoss,
  drawFire,
  drawFoe,
  drawPickup,
  drawShot,
  drawWeaponIcon,
} from '../ghostTrail/foeArt'
import { drawBanner, drawHud, hitsFor } from '../ghostTrail/hudArt'
import {
  drawBackdrop,
  drawCheckpoint,
  drawCrate,
  drawForeground,
  drawGate,
  drawSecret,
  drawTerrain,
  type StageKey,
  type TerrainStage,
} from '../ghostTrail/stageArt'
import {
  drawBlock,
  drawCliffFace,
  drawBolt,
  drawCage,
  drawCard,
  drawHazard,
  drawLightning,
  drawMover,
  drawStandInBoss,
  drawTowerInterior,
  drawUpdraft,
  drawWater,
  type Card,
} from '../ghostTrail/worldArt'
import {
  ACTS,
  CREDITS,
  RELIC_COUNT,
  RESCUE_ENDING,
  TRUE_ENDING,
  stageInfo,
} from '../ghostTrail/campaign'
import {
  FOES,
  makeFoe,
  stepBolt,
  type Bolt,
  type Foe,
  type FoeCtx,
} from '../ghostTrail/foes'
import {
  BOSSES,
  makeBoss,
  type Boss,
  type BossCtx,
  type BossDef,
} from '../ghostTrail/bosses'
import {
  blockTop,
  ferryAt,
  groundAt,
  hazardLive,
  LIGHTNING_TELL,
  lightningTell,
  memberId,
  moverAt,
  tideAt,
  type Act,
  type Captive,
  type Encounter,
  type Hazard,
  type Holding,
  type Secret,
  type SquadMember,
  type StageTheme,
} from '../ghostTrail/world'
import {
  BOSS_MUSIC,
  ENDING_MUSIC,
  FINALE_MUSIC,
  SFX,
  STAGE_MUSIC,
  type SfxName,
} from '../ghostTrail/music'
import {
  ambienceAt,
  ambienceFor,
  type AmbienceBed,
} from '../ghostTrail/ambience'
import type { MusicLoop } from '../sound'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'

const W = 320
const H = 240
const GROUND_Y = 208
const GRAVITY = 0.3
const JUMP_VY = -5.4
/** Walk pace (Silas, 2026-10-10: the original 1.3 felt slow over long acts). */
const WALK = 1.7
/** A jump's committed sideways speed: every authored gap, updraft and lift is tuned to it. */
const JUMP_VX = 2
const KUNAI_SPEED = 4.5
const INVULN_TICKS = 100
const DEATH_TICKS = 110
const CLEAR_TICKS = 160
const START_LIVES = 3
const EXTRA_EVERY = 20_000
const BOSS_POINTS = 5000
const BOSS_DYING_TICKS = 70
/** The clock is topped up to at least this when a boss appears (a long finale needs time). */
const BOSS_CLOCK = 60 * 240
/** Zuzu's body: half width, height. */
const BODY_HW = 5
const BODY_H = 22
/** Ticks Zuzu can stay under the tide before it costs him a hit. */
const BREATH_TICKS = 150
/** A title card and a story page close themselves after this long. */
const CARD_TICKS = 420
/** A ferry pushes off this long after Zuzu boards, and floats up to FERRY_FLOAT px on a flood. */
const FERRY_WAIT = 24
const FERRY_FLOAT = 30
/** A hanging cage's half width and height (its lock is anywhere on the front). */
const CAGE_HW = 15
const CAGE_H = 40

/** Ambient pressure is budgeted by forward progress, so standing still can never farm. */
export const ENCOUNTER_STEP = 112
export const ENCOUNTERS_PER_STEP = 2
export const MAX_ENCOUNTER_CREDITS = 6

export function advanceEncounterBudget(
  frontier: number,
  credits: number,
  x: number,
): { frontier: number; credits: number } {
  const reached = Math.max(0, Math.floor((x - 40) / ENCOUNTER_STEP))
  if (reached <= frontier) return { frontier, credits }
  return {
    frontier: reached,
    credits: Math.min(
      MAX_ENCOUNTER_CREDITS,
      credits + (reached - frontier) * ENCOUNTERS_PER_STEP,
    ),
  }
}

/** Enemy pace by stage: a little brisker through the book, never a twitch test. */
export const TRAIL_CURVES = {
  enemySpeed: { start: 1, step: 0.06, limit: 1.3 },
  ambientEvery: { start: 260, step: -15, limit: 170 },
}

function curve(
  stage: number,
  c: { start: number; step: number; limit: number },
) {
  const v = c.start + (Math.max(1, stage) - 1) * c.step
  return c.step < 0 ? Math.max(c.limit, v) : Math.min(c.limit, v)
}

type Weapon = 'kunai' | 'shuriken' | 'kasa' | 'lantern' | 'katana'
const WEAPONS: Record<
  Weapon,
  { label: string; cooldown: number; max: number; damage: number }
> = {
  kunai: { label: 'KUNAI', cooldown: 14, max: 3, damage: 1 },
  shuriken: { label: 'SHURIKEN', cooldown: 22, max: 3, damage: 1 },
  kasa: { label: 'KASA', cooldown: 20, max: 2, damage: 1 },
  lantern: { label: 'LANTERN', cooldown: 24, max: 2, damage: 2 },
  katana: { label: 'IAI CUT', cooldown: 26, max: 1, damage: 3 },
}
const WEAPON_LIST = Object.keys(WEAPONS) as Weapon[]
const FIRE_TICKS = 70
/**
 * The iai cut (Silas, 2026-10-11: it "needs to have something going for it"): a quick-draw lunge and
 * a great crescent that hits everything in front of him hard, cuts hostile shots out of the air, and
 * guards him through the stroke. The kunai stays the safe ranged pick; the cut is the brave one.
 */
const IAI = {
  /** Lunge: ticks and speed of the step-in. */
  lungeTicks: 7,
  lungeSpeed: 3.2,
  /** The crescent's centre ahead of him, and its half extents. */
  ahead: 20,
  hw: 22,
  hh: 18,
  /** Frames the edge bites (the rest is follow-through). */
  active: 6,
  /** Guarded through the stroke. */
  guard: 12,
}
const MAX_FIRES = 2
/** Ticks a fire tap waits out the weapon's cooldown before it is dropped. */
const FIRE_BUFFER = 6

type Shot = {
  weapon: Weapon
  x: number
  y: number
  vx: number
  vy: number
  life: number
  t: number
  /** Everything this throw has already struck (a kasa or a cut passes through, but hits each once). */
  struck: Array<Foe | Boss>
}
type Fire = { x: number; y: number; life: number }
type Crate = { x: number; holds: Holding; open: boolean }
type Pickup = {
  x: number
  y: number
  vy: number
  kind: 'poncho' | 'nugget' | 'coin' | Weapon
  life: number
}
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }
type Flying = {
  x: number
  y: number
  vx: number
  vy: number
  spin: number
  life: number
}
type Pending = { id: string; member: SquadMember; due: number }
/** What happens when the card on screen closes. */
type CardThen = 'play' | 'next' | 'end' | 'choose' | 'revive'

/** Each theme's painted world (stageArt paints all six). */
const ART_KEY: Record<StageTheme, StageKey> = {
  town: 'town',
  boneyard: 'boneyard',
  waterhole: 'waterhole',
  stormpass: 'stormpass',
  belltower: 'belltower',
  abbey: 'abbey',
}

const BOSS_COLOR: Record<string, string> = {
  marshal: '#fbbf24',
  ferryman: '#2dd4bf',
  matriarch: '#94a3b8',
  heretic: '#f97316',
  abbess: '#e879f9',
}

/**
 * A saved run (utils/arcade/saves.ts): the last checkpoint reached, with the score, lives and gear at
 * that moment and the act's squad members already put down and crates already opened, so a reload
 * picks up at the checkpoint and nothing can be collected twice. After a game over the player declines
 * to continue, the save is marked `continued`: the trail and relics are kept, the score is not.
 */
export type GhostSave = {
  v: 1
  act: string
  score: number
  lives: number
  weapon: Weapon
  relics: string[]
  continued: boolean
  /** New Game+ tier: 1 on a first run; each campaign clear unlocks the next. */
  tier: number
  /** The checkpoint reached in the act (40 = its start). */
  checkpoint?: number
  /** Squad members of this act already put down. */
  down?: string[]
  /** Crates of this act already broken (indices). */
  opened?: number[]
  road?: GhostRoadProgress
}

/** The hardest New Game+ tier. */
const MAX_TIER = 5

/** A stored save, validated against this build's campaign; null when unusable. */
export function readSave(raw: unknown): GhostSave | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const count = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
  if (r.v !== 1 || typeof r.act !== 'string') return null
  const act = ACTS.find((a) => a.id === r.act)
  if (!act) return null
  if (!count(r.score, 99_999_999) || !count(r.lives, 99)) return null
  if (typeof r.weapon !== 'string' || !Object.hasOwn(WEAPONS, r.weapon))
    return null
  if (!Array.isArray(r.relics)) return null
  const known = new Set(
    ACTS.flatMap((a) => [
      ...a.secrets.map((x) => x.id),
      // A rescue is kept with the relics (it is not one, and never counts toward RELIC_COUNT).
      ...(a.captive ? [a.captive.id] : []),
    ]),
  )
  return {
    v: 1,
    act: r.act,
    road: readGhostRoadProgress(r.act, r.road),
    score: r.score as number,
    lives: Math.max(1, r.lives as number),
    weapon: r.weapon as Weapon,
    relics: [
      ...new Set(
        r.relics.filter(
          (x): x is string => typeof x === 'string' && known.has(x),
        ),
      ),
    ],
    continued: r.continued === true,
    tier:
      count(r.tier, MAX_TIER) && (r.tier as number) >= 1
        ? (r.tier as number)
        : 1,
    checkpoint: act.checkpoints.includes(r.checkpoint as number)
      ? (r.checkpoint as number)
      : 40,
    down: Array.isArray(r.down)
      ? r.down.filter(
          (x): x is string =>
            typeof x === 'string' && x.startsWith(`${act.id}/`),
        )
      : [],
    opened: Array.isArray(r.opened)
      ? r.opened.filter((i): i is number => count(i, act.crates.length - 1))
      : [],
  }
}

class ZuzuGhostTrail implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = START_LIVES
  over = false
  won = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number

  private tick = 0
  /** Ticks since the act began (movers, hazards and the tide run on it). */
  private actTick = 0
  private actIndex = 0
  private act: Act = ACTS[0]!
  private terrain: TerrainStage = terrainOf(ACTS[0]!)
  private x = 40
  private y = GROUND_Y
  private vx = 0
  private vy = 0
  private onGround = true
  /** The mover he is standing on, if any. */
  private riding: number | null = null
  private facing: 1 | -1 = 1
  private poncho = true
  private weapon: Weapon = 'kunai'
  private invuln = 0
  private throwCooldown = 0
  /** Ticks a tap made during the cooldown stays queued (so a quick tap is not lost). */
  private fireQueued = 0
  private throwPose = 0
  private pilotHotelRetreat = false
  /** Attract pilot: recent left/right reversals on one spot, and ticks left pressing on. */
  private pilotFlips: number[] = []
  private pilotLastDir = 0
  private pilotPush = 0
  private pilotEdgeHold = 0
  private pilotCloseHold = 0
  private pilotHopThrow = false
  /** Attract pilot: where the boss stood last tick (its pace, for the forecast). */
  private pilotBossX: number | null = null
  /** Attract pilot: last tick's one-tick reaches (to tell how they move). */
  private pilotChains: Array<{ x: number; y: number; hw: number; hh: number }> =
    []
  /** Attract pilot: the takeoff it is walking to for a sealed exit's relic, and when it chose it. */
  private pilotRelicPlan: {
    x: number
    dir: 1 | 0 | -1
    score: number
    at: number
  } | null = null
  private walkPhase = 0
  private underwater = 0
  private checkpoint = 40
  private dead = 0
  private lastDeathCause: string | null = null
  private clear = 0
  private timer = 0
  private camX = 0
  /** Vertical scroll (0 at ground level; negative looks up a tower). */
  private camY = 0
  private foes: Foe[] = []
  private shots: Shot[] = []
  private fires: Fire[] = []
  private boss: Boss | null = null
  private bossDone = false
  private bolts: Bolt[] = []
  private crates: Crate[] = []
  private pickups: Pickup[] = []
  private flying: Flying[] = []
  private ambientTimer = 200
  private encounterFrontier = 0
  private encounterCredits = 2
  /** Squad members put down this run: they never come back. */
  private defeated = new Set<string>()
  /** Encounters already sprung in this attempt at the act. */
  private triggered = new Set<string>()
  private pending: Pending[] = []
  private foundSecrets = new Set<string>()
  /** Captives freed this run (saved with the relics), and cages whose lock is already broken. */
  private rescued = new Set<string>()
  private unlocked = new Set<string>()
  /** Each ferry's bank and the tick it pushed off (null: docked), for this attempt at the act. */
  private ferries: Array<{ side: 0 | 1; left: number | null }> = []
  /** Ferries up in this attempt (the tick each surfaced); and, run-wide, hellos and gifts given. */
  private risen = new Map<number, number>()
  private greeted = new Set<string>()
  /** Squad members lost to a pit or the river in this attempt (not put down, but gone). */
  private lost = new Set<string>()
  private gifted = new Set<string>()
  private nextExtra = EXTRA_EVERY
  private particles: Particle[] = []
  private floaters: Floater[] = []
  private banner: { text: string; sub?: string; ticks: number } | null = null
  /** Render bookkeeping: which banner is up and the tick it appeared (for its unfurl). */
  private bannerSeen: ZuzuGhostTrail['banner'] = null
  private bannerFrom = 0
  private card: (Card & { then: CardThen; max: number }) | null = null
  /** Progress the cabinet keeps for this player (see GhostSave); demos never save. */
  save: GhostSave | null = null
  /** The tide's warning was already sounded this cycle. */
  private tideWarned = false
  /** The iai cut's step-in and guard, in ticks left. */
  private lunge = 0
  private guard = 0
  /** Continues taken after a game over this run. */
  private continues = 0
  /** New Game+ tier (1 on a first run): tougher bosses and brisker foes. */
  private tier = 1
  private road = readGhostRoadProgress(ACTS[0]!.id, null)
  /** A saved run offered on the opening card. */
  private offer: GhostSave | null = null
  private readonly mapEnabled: boolean
  private roadNode: string | null = null
  private roadSeen: Set<MapPath> | null = null
  private roadReveal = new Set<MapPath>()
  private roadRevealTick = 0
  private revisitAnchor: GhostSave | null = null
  private revisitDefeated: Set<string> | null = null

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.mapEnabled = !this.demo && options.selectScreen === true
    this.startAct(0)
    const offer = this.demo ? null : readSave(options.resume)
    const fresh =
      offer &&
      offer.act === ACTS[0]!.id &&
      !offer.relics.length &&
      !offer.road?.cursor &&
      !offer.road?.done.length &&
      !offer.road?.secretExits.length &&
      (offer.checkpoint ?? 40) <= 40
    if (offer && (!fresh || offer.tier > 1)) {
      this.offer = offer
      // Until the player chooses, the stored run stays as it was.
      this.save = offer
      const act = ACTS.find((a) => a.id === offer.act)!
      const plus = offer.tier > 1 ? `NEW GAME+ ${offer.tier - 1}` : null
      const completed =
        this.mapEnabled && offer.road?.done.includes(ACTS.at(-1)!.id)
      this.showCard({
        kind: 'title',
        heading: completed
          ? 'THE TRAIL IS CLEARED'
          : fresh && plus
            ? plus
            : 'CONTINUE?',
        sub: fresh ? 'THE DEAD STIR AGAIN, STRONGER' : 'THE TRAIL REMEMBERS',
        lines: [
          ...(plus && !fresh ? [plus] : []),
          `STAGE ${act.stage} - ACT ${act.act}: ${act.actName}`,
          act.stageName,
          offer.continued
            ? 'SCORE STARTS AGAIN FROM ZERO'
            : `SCORE ${offer.score}  LIVES ${offer.lives}`,
          `${relicsIn(offer.relics).length}/${RELIC_COUNT} RELICS FOUND`,
          '',
          ...(completed
            ? ['A OR UP: EXPLORE BELL ROAD', 'B: START NEW GAME+ (RESET SLOT)']
            : [
                this.mapEnabled && offer.road?.cursor
                  ? 'A: BELL ROAD    B: NEW RUN'
                  : 'A: CONTINUE     B: NEW RUN',
                ...(this.mapEnabled ? ['UP: BELL ROAD MAP'] : []),
              ]),
        ],
        then: 'choose',
      })
    } else if (this.mapEnabled) this.showRoad(this.act.id)
  }

  get menuOpen(): boolean {
    return this.roadNode !== null || this.card?.then === 'choose'
  }

  get scoreBoard(): string | null {
    return this.revisitAnchor ? null : 'zuzu-ghost-trail'
  }

  private get mapProgress() {
    return { done: this.road.done, secrets: this.road.secretExits }
  }

  private showRoad(id: string) {
    this.card = null
    this.offer = null
    this.roadNode = bellRoadGraph.nodeReachable(id, this.mapProgress)
      ? id
      : ACTS[0]!.id
    const paths = new Set(bellRoadGraph.openPaths(this.mapProgress))
    if (this.roadSeen) {
      const opened = [...paths].filter((path) => !this.roadSeen!.has(path))
      if (opened.length) {
        this.roadReveal = new Set(opened)
        this.roadRevealTick = this.tick
      }
    }
    this.roadSeen = paths
    this.persistRoadCursor()
  }

  private persistRoadCursor() {
    if (!this.roadNode || !this.save || this.demo) return
    this.road.cursor = this.roadNode
    // Map travel must not rewrite the saved checkpoint, score or continue flag.
    this.save = {
      ...this.save,
      road: {
        ...this.road,
        done: [...this.road.done],
        secretExits: [...this.road.secretExits],
      },
    }
  }

  private cycleRoadWorld() {
    const maps = BELL_ROAD.filter((map) =>
      bellRoadGraph.nodeReachable(map.nodes[0]!.id, this.mapProgress),
    )
    if (maps.length < 2) return false
    const current = maps.findIndex((map) =>
      map.nodes.some((node) => node.id === this.roadNode),
    )
    this.showRoad(maps[(current + 1) % maps.length]!.nodes[0]!.id)
    this.sound.play('blip')
    return true
  }

  private updateRoad(input: InputFrame) {
    const id = this.roadNode!
    const dirs: MapDirection[] = ['left', 'right', 'up', 'down']
    const dir = dirs.find((direction) => input.pressed[direction])
    if (dir) {
      const step = bellRoadGraph.stepFrom(id, dir, this.mapProgress)
      if (step) {
        this.roadNode = step.to.id
        this.persistRoadCursor()
        this.sound.play('blip')
      }
      return
    }
    if (input.pressed.start && this.cycleRoadWorld()) return
    if (!input.pressed.a && !input.pressed.start && !input.pressed.b) return
    const selected = input.pressed.b ? (this.save?.act ?? this.act.id) : id
    const shrine = optionalBellRoomForNode(selected)
    const index = ACTS.findIndex(
      (act) => act.id === (shrine?.source ?? selected),
    )
    if (index < 0 || !bellRoadGraph.nodeReachable(selected, this.mapProgress))
      return
    this.roadNode = null
    delete this.road.cursor
    if (this.save?.act === selected && !this.road.done.includes(selected)) {
      this.resumeFrom(this.save)
      return
    }
    if ((shrine || this.road.done.includes(selected)) && this.save) {
      this.revisitAnchor = this.save
      this.revisitDefeated = new Set(this.defeated)
      // A revisit is an exploration run; never farm score or overwrite the frontier.
      this.score = 0
      this.lives = START_LIVES
      this.nextExtra = EXTRA_EVERY
      this.defeated = new Set(
        [...this.defeated].filter((id) => !id.startsWith(selected + '/')),
      )
    }
    this.startAct(index, shrine?.act)
  }

  private returnFromRevisit() {
    const anchor = this.revisitAnchor
    if (!anchor) return
    this.keep()
    const kept = this.save ?? anchor
    this.revisitAnchor = null
    this.defeated = this.revisitDefeated ?? new Set()
    this.revisitDefeated = null
    this.dead = 0
    this.clear = 0
    this.resumeFrom(kept)
    this.showRoad(kept.act)
  }

  /** Pick the saved run back up at the start of its act. */
  private resumeFrom(s: GhostSave) {
    this.score = s.continued ? 0 : s.score
    this.lives = s.continued ? START_LIVES : s.lives
    this.nextExtra = (Math.floor(this.score / EXTRA_EVERY) + 1) * EXTRA_EVERY
    this.weapon = s.weapon
    this.foundSecrets = new Set(relicsIn(s.relics))
    this.rescued = new Set(s.relics.filter((id) => CAPTIVE_IDS.has(id)))
    this.tier = s.tier
    this.road = readGhostRoadProgress(s.act, s.road)
    delete this.road.cursor
    this.startAct(ACTS.findIndex((a) => a.id === s.act))
    // Back at the checkpoint, with what was already done there still done.
    for (const id of s.down ?? []) this.defeated.add(id)
    for (const i of s.opened ?? [])
      if (this.crates[i]) this.crates[i]!.open = true
    if (s.checkpoint && s.checkpoint > 40) {
      this.checkpoint = s.checkpoint
      this.respawn()
    }
    this.keep()
  }

  /** One of Ghost Trail's own sounds, or a shared preset where the cabinet only offers those. */
  private sfx(
    name: SfxName,
    fallback?: Parameters<ArcadeGameOptions['sound']['play']>[0],
  ) {
    if (this.sound.playNotes) this.sound.playNotes(SFX[name])
    else if (fallback) this.sound.play(fallback)
  }

  /** The world's ambience bed under the score (a real game only; the attract demo plays silent). */
  get ambience(): AmbienceBed | null {
    return this.demo || this.over ? null : ambienceFor(this.act)
  }

  /** Start whatever the ambience bed plays on this tick of the act (it never draws on the rng). */
  private playAmbience() {
    const bed = this.ambience
    if (!bed || !this.sound.playNotes) return
    const notes = ambienceAt(bed, this.actTick)
    if (notes.length) this.sound.playNotes(notes)
  }

  /** The score for this moment: the world's theme, a boss's, the finale, or the ending. */
  get music(): MusicLoop | null {
    if (this.demo || this.over) return null
    if (this.card?.kind === 'credits') return ENDING_MUSIC
    if (this.card?.then === 'revive' || this.card?.then === 'choose')
      return null
    if (this.boss && this.boss.dying === 0)
      return this.boss.id === 'abbess' ? FINALE_MUSIC : BOSS_MUSIC
    return STAGE_MUSIC[this.act.theme]
  }

  get musicScene(): 'level' | 'level-2' | 'boss' {
    if (this.boss && this.boss.dying === 0) return 'boss'
    return this.act.stage >= 4 ? 'level-2' : 'level'
  }

  /** Remember the run as it stands at this checkpoint (a real game only; demos never save). */
  private keep() {
    if (this.demo) return
    if (this.revisitAnchor) {
      this.save = {
        ...this.revisitAnchor,
        relics: [...this.foundSecrets, ...this.rescued],
        road: {
          ...this.road,
          ...(this.revisitAnchor.road?.cursor
            ? { cursor: this.revisitAnchor.road.cursor }
            : {}),
          done: [...this.road.done],
          secretExits: [...this.road.secretExits],
        },
      }
      return
    }
    const prefix = `${this.act.id}/`
    this.save = {
      v: 1,
      act: this.act.id,
      road: {
        ...this.road,
        done: [...this.road.done],
        secretExits: [...this.road.secretExits],
      },
      score: this.score,
      lives: Math.max(1, this.lives),
      weapon: this.weapon,
      relics: [...this.foundSecrets, ...this.rescued],
      continued: false,
      tier: this.tier,
      checkpoint: this.checkpoint,
      down: [...this.defeated].filter((id) => id.startsWith(prefix)),
      opened: this.crates.flatMap((c, i) => (c.open ? [i] : [])),
    }
  }

  // --- the act ------------------------------------------------------------------

  private get length() {
    return this.act.length
  }

  private get exitOpen() {
    return (
      this.bossDone &&
      (!this.act.exitRelic || this.foundSecrets.has(this.act.exitRelic))
    )
  }

  private get arenaL() {
    return this.act.length - W + 60
  }

  /** Enemy pace: by stage, then brisker on each New Game+ tier. */
  private get speed() {
    return (
      curve(this.act.stage, TRAIL_CURVES.enemySpeed) *
      (1 + (this.tier - 1) * 0.12)
    )
  }

  private startAct(index: number, optionalAct?: Act) {
    this.actIndex = index
    this.act = optionalAct ?? ACTS[index]!
    this.terrain = terrainOf(this.act)
    this.level = this.act.stage
    this.actTick = 0
    this.clear = 0
    this.checkpoint = 40
    this.bossDone = !this.act.boss
    this.encounterFrontier = 0
    this.encounterCredits = 2
    this.crates = this.act.crates.map((c) => ({ ...c, open: false }))
    this.respawn()
    this.showCard({
      kind: 'title',
      heading: this.act.stageName,
      sub: optionalAct
        ? this.act.actName
        : `STAGE ${this.act.stage}  -  ACT ${this.act.act}: ${this.act.actName}`,
      lines: this.act.intro,
      then: 'play',
    })
    this.keep()
  }

  /** Back to the last checkpoint: the act's living foes reset; the defeated stay down. */
  private respawn() {
    this.x = this.checkpoint
    this.camX = Math.max(0, this.x - 120)
    this.y = this.standAt(this.x)
    this.camY = this.act.vertical ? Math.min(0, Math.round(this.y - 150)) : 0
    this.vx = 0
    this.vy = 0
    this.onGround = true
    this.riding = null
    this.facing = 1
    this.pilotHotelRetreat = false
    this.pilotFlips = []
    this.pilotPush = 0
    this.pilotEdgeHold = 0
    this.pilotRelicPlan = null
    this.poncho = true
    this.invuln = INVULN_TICKS
    this.lunge = 0
    this.fireQueued = 0
    this.guard = 0
    this.underwater = 0
    this.timer = this.act.seconds * 60
    this.foes = []
    this.shots = []
    this.fires = []
    this.boss = null
    this.bolts = []
    this.pickups = []
    this.pending = []
    this.ambientTimer = 200
    // Ferries wait at their near banks again (and surface again once their squad is down).
    this.ferries = (this.act.movers ?? []).map(() => ({ side: 0, left: null }))
    this.risen = new Map()
    this.lost = new Set()
    // Squads behind the checkpoint are forgiven; those ahead wait with whoever is left of them.
    this.triggered = new Set(
      this.act.encounters
        .filter((e) => e.at < this.checkpoint)
        .map((e) => e.id),
    )
  }

  private showCard(c: Omit<Card, 'age'> & { then: CardThen }) {
    const max =
      c.then === 'choose'
        ? Infinity
        : c.then === 'revive'
          ? 60 * 10
          : c.kind === 'credits'
            ? 900 + c.lines.length * 34
            : this.demo
              ? 90
              : CARD_TICKS
    this.card = { ...c, age: 0, max }
  }

  private closeCard() {
    const then = this.card?.then
    this.card = null
    if (then === 'next') {
      this.startAct(this.actIndex + 1)
      if (this.mapEnabled) this.showRoad(this.act.id)
    } else if (then === 'end') this.over = true
  }

  // --- the world's surfaces ---------------------------------------------------------

  private groundAt(x: number): boolean {
    return groundAt(this.act, x)
  }

  /** The highest standing surface at x at or below `y` (ledge, block top or ground), else null. */
  private floorAt(x: number, y: number): number | null {
    let best: number | null = null
    const take = (s: number) => {
      if (s >= y - 1 && (best === null || s < best)) best = s
    }
    for (const l of this.act.ledges) if (x > l.x && x < l.x + l.w) take(l.y)
    for (const b of this.act.blocks)
      if (x >= b.x - 2 && x <= b.x + b.w + 2) take(blockTop(b, GROUND_Y))
    if (this.groundAt(x)) take(GROUND_Y)
    return best
  }

  /** Where a checkpoint (or gate) stands: the ground, or up a tower the floor over the void there. */
  private standAt(x: number): number {
    if (this.groundAt(x)) return GROUND_Y
    return this.floorAt(x, -9999) ?? GROUND_Y
  }

  /** Is (x, y) inside a solid block? */
  private blockedAt(x: number, y: number): boolean {
    return this.act.blocks.some((b) => {
      const top = blockTop(b, GROUND_Y)
      const bottom = b.y !== undefined ? top + b.h : GROUND_Y
      return x > b.x && x < b.x + b.w && y > top && y < bottom
    })
  }

  private waterY(): number | null {
    return this.act.tide ? tideAt(this.act.tide, this.actTick).y : null
  }

  private foeCtx(): FoeCtx {
    return {
      px: this.x,
      py: this.y,
      groundY: GROUND_Y,
      speed: this.speed,
      rng: this.rng,
      groundAt: (x) => this.groundAt(x),
      floorAt: (x, y) => this.floorAt(x, y),
      blockedAt: (x, y) => this.blockedAt(x, y),
      waterY: this.waterY(),
      bolt: (b) => this.bolts.push({ ...b, t: 0 }),
      sound: (name) => this.sound.play(name as never),
    }
  }

  private bossCtx(): BossCtx {
    return {
      ...this.foeCtx(),
      arenaL: this.arenaL,
      arenaR: this.length,
      tier: this.tier,
      summon: (kind, x, y) => {
        if (this.foes.length >= 4) return
        this.foes.push(makeFoe(kind, null, x, y, null, this.foeCtx()))
      },
    }
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame) {
    this.tick++
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.over) return
    const controls = this.demo ? this.demoInput() : input
    if (this.roadNode !== null) {
      this.updateRoad(controls)
      return
    }

    if (this.card?.then === 'revive') {
      const c = this.card
      c.age++
      c.lines[0] = `CONTINUE?  ${Math.max(0, Math.ceil((c.max - c.age) / 60))}`
      if (c.age >= 30 && (controls.pressed.a || controls.pressed.start)) {
        // Get up again at the last checkpoint: fresh lives, the trail as it was.
        this.card = null
        this.continues++
        this.lives = START_LIVES
        this.respawn()
        this.banner = { text: 'BACK ON THE TRAIL', ticks: 80 }
        this.sound.play('start')
      } else if ((c.age >= 30 && controls.pressed.b) || c.age >= c.max) {
        this.card = null
        this.gameOver()
      }
      return
    }
    if (this.card?.then === 'choose') {
      this.card.age++
      if (this.card.age < 20) return
      const offer = this.offer
      const completed =
        this.mapEnabled && offer?.road?.done.includes(ACTS.at(-1)!.id)
      if (
        offer &&
        this.mapEnabled &&
        (controls.pressed.up ||
          ((completed || offer.road?.cursor) &&
            (controls.pressed.a || controls.pressed.start)))
      ) {
        this.resumeFrom(offer)
        this.showRoad(offer.road?.cursor ?? this.act.id)
      } else if ((controls.pressed.a || controls.pressed.start) && offer) {
        this.resumeFrom(offer)
        this.offer = null
      } else if (controls.pressed.b) {
        this.offer = null
        if (completed && offer) this.tier = Math.min(MAX_TIER, offer.tier + 1)
        this.road = readGhostRoadProgress(ACTS[0]!.id, null)
        this.roadSeen = null
        this.roadReveal.clear()
        this.startAct(0)
        if (this.mapEnabled) this.showRoad(this.act.id)
      }
      return
    }
    if (this.card) {
      this.card.age++
      const skip =
        this.card.age > 30 &&
        (controls.pressed.a || controls.pressed.start || controls.pressed.b)
      if (skip || this.card.age >= this.card.max) this.closeCard()
      return
    }
    if (this.clear > 0) {
      if (--this.clear === 0) this.advance()
      return
    }
    if (this.dead > 0) {
      if (--this.dead === 0) {
        if (this.lives <= 0) {
          if (this.demo) this.gameOver()
          else
            this.showCard({
              kind: 'title',
              heading: 'GAME OVER',
              sub: 'THE TRAIL IS NOT DONE WITH HIM',
              lines: [
                'CONTINUE?',
                'FROM THE LAST CHECKPOINT',
                '',
                'A: GET UP AGAIN     B: REST',
              ],
              then: 'revive',
            })
        } else this.respawn()
      }
      return
    }

    this.actTick++
    if (!this.demo) this.road.ticks++
    if (this.act.tide) {
      const warning = tideAt(this.act.tide, this.actTick).warning
      if (warning && !this.tideWarned) this.sfx('tide')
      this.tideWarned = warning
    }
    this.playAmbience()
    if (this.invuln > 0) this.invuln--
    if (this.throwCooldown > 0) this.throwCooldown--
    if (this.throwPose > 0) this.throwPose--
    if (--this.timer <= 0) {
      this.die('THE DUSK TOOK HIM')
      return
    }

    this.updateFerries()
    this.move(controls)
    if (this.dead > 0) return
    this.collectSecret()
    if (controls.pressed.up && this.enterSecretExit()) return
    // Every weapon keeps its cooldown, tapped or held: tapping past it used to let the iai cut
    // re-guard every stroke (unbroken guard) and double its damage rate.
    if (controls.pressed.a) this.fireQueued = FIRE_BUFFER
    else if (this.fireQueued > 0) this.fireQueued--
    if ((this.fireQueued > 0 || controls.held.a) && this.throwCooldown === 0) {
      this.fireQueued = 0
      this.throw()
    }
    this.springEncounters()
    this.spawnAmbient()
    this.updateShots()
    this.updateFires()
    this.updateFoes()
    this.updateBolts()
    this.updatePickups()
    this.updateBoss()
    this.updateHazards()
    if (this.dead > 0) return
    this.updateCaptive()

    for (const c of this.act.checkpoints) {
      if (c > this.checkpoint && this.x > c) {
        this.checkpoint = c
        this.banner = { text: 'CHECKPOINT', ticks: 70 }
        this.sfx('checkpoint', 'pickup')
        this.keep()
      }
    }
    if (this.x >= this.length && this.exitOpen) this.actClear()
    this.moveCamera()
  }

  private gameOver() {
    if (this.revisitAnchor) {
      this.returnFromRevisit()
      return
    }
    this.over = true
    this.banner = { text: 'GAME OVER', ticks: 9999 }
    // The trail and relics wait for a later continue; the score does not.
    if (this.save)
      this.save = { ...this.save, continued: true, road: { ...this.road } }
  }

  private moveCamera() {
    // Up a tower the view climbs with him (it never looks below the ground line).
    const wantY = this.act.vertical ? Math.min(0, Math.round(this.y - 150)) : 0
    this.camY += (wantY - this.camY) * 0.12
    if (Math.abs(wantY - this.camY) < 0.5) this.camY = wantY
    const lock = this.activeLock()
    if (this.boss) this.camX += (this.arenaL - this.camX) * 0.15
    else if (lock) {
      const want = Math.max(lock.from, Math.min(lock.to - W, this.x - 120))
      this.camX += (want - this.camX) * 0.2
    } else this.camX = Math.max(0, Math.min(this.length + 80 - W, this.x - 120))
  }

  /** An ambush holds the camera until its squad is down. */
  private activeLock(): Encounter['lock'] | null {
    for (const e of this.act.encounters) {
      if (!e.lock || !this.triggered.has(e.id)) continue
      if (this.squadAlive(e)) return e.lock
    }
    return null
  }

  /** Is any of this encounter's squad on the field or still on its way? */
  private squadAlive(e: Encounter): boolean {
    const prefix = `${this.act.id}/${e.id}/`
    return (
      this.foes.some((f) => f.id?.startsWith(prefix)) ||
      this.pending.some((p) => p.id.startsWith(prefix))
    )
  }

  /**
   * Is this encounter's squad down? Cleared: every member put down (or lost to a pit). Otherwise,
   * unless `cleared` is asked for, a squad that has sprung with none of it left on the field.
   */
  private squadDown(id: string, cleared = false): boolean {
    const e = this.act.encounters.find((x) => x.id === id)
    if (!e) return true
    const gone = e.squad.every((_, i) => {
      const member = memberId(this.act, e, i)
      return this.defeated.has(member) || this.lost.has(member)
    })
    if (gone || cleared) return gone
    return this.triggered.has(e.id) && !this.squadAlive(e)
  }

  // --- ferries (the River Croc) ------------------------------------------------------

  /** Where mover i stands at `tick`; null while a ferry has not surfaced. */
  private moverPos(i: number, tick: number): { x: number; y: number } | null {
    const m = this.act.movers?.[i]
    if (!m) return null
    if (!m.ferry) return moverAt(m, tick)
    if (!this.risen.has(i)) return null
    const f = this.ferries[i] ?? { side: 0, left: null }
    const p = ferryAt(
      m,
      f.side,
      f.left === null ? null : tick - f.left - FERRY_WAIT,
    )
    // He keeps his back above a flood, rising with it (a little).
    if (this.act.tide) {
      const water = tideAt(this.act.tide, tick).y
      p.y = Math.max(p.y - FERRY_FLOAT, Math.min(p.y, water - 1))
    }
    return p
  }

  /** A ferry surfaces once its squad is down, and docks when a crossing is done. */
  private updateFerries() {
    ;(this.act.movers ?? []).forEach((m, i) => {
      if (!m.ferry) return
      const key = `${this.act.id}/${i}`
      if (!this.risen.has(i) && (!m.needs || this.squadDown(m.needs, true))) {
        this.risen.set(i, this.actTick)
        if (m.hello && !this.greeted.has(key)) {
          this.greeted.add(key)
          this.banner = {
            text: m.hello,
            sub: 'A FRIEND IN THE FLOOD',
            ticks: 110,
          }
          this.sfx('relic', 'extra')
        }
      }
      const f = this.ferries[i]
      if (!f || f.left === null) return
      if (this.actTick - f.left - FERRY_WAIT < m.period) return
      f.side = f.side === 0 ? 1 : 0
      f.left = null
      // The first time he brings Zuzu over, he leaves him something from the riverbed.
      if (
        f.side === 1 &&
        m.gift &&
        this.riding === i &&
        !this.gifted.has(key)
      ) {
        this.gifted.add(key)
        const holds = m.gift === 'heart' ? 'poncho' : m.gift
        this.drop(
          holds === 'gear' ? this.otherWeapon() : holds,
          m.x + m.dx + m.w + 12,
          m.y + m.dy - 12,
        )
      }
    })
  }

  /** Zuzu stepped onto mover i: a docked ferry pushes off. */
  private boarded(i: number) {
    const f = this.ferries[i]
    if (this.act.movers?.[i]?.ferry && f && f.left === null)
      f.left = this.actTick
  }

  // --- the captive (the abbey's novice) ------------------------------------------------

  private cageHit(k: Shot, cut: boolean): boolean {
    const c = this.act.captive
    if (!c || this.unlocked.has(c.id) || this.rescued.has(c.id)) return false
    return (
      Math.abs(k.x - c.x) < CAGE_HW + (cut ? IAI.hw : 1) &&
      k.y + (cut ? IAI.hh : 0) > c.y - CAGE_H &&
      k.y - (cut ? IAI.hh : 0) < c.y
    )
  }

  private breakLock(c: Captive) {
    this.unlocked.add(c.id)
    this.burst(c.x, c.y - 12, 12, '#d6b25e')
    this.sfx('cut', 'boom')
  }

  /** Once the ambush the lock sprang is down, the captive is free (kept with the run). */
  private updateCaptive() {
    const c = this.act.captive
    if (!c || !this.unlocked.has(c.id) || this.rescued.has(c.id)) return
    if (!this.triggered.has(c.ambush) || !this.squadDown(c.ambush)) return
    this.rescued.add(c.id)
    this.addScore(2000, c.x, c.y - 40)
    this.banner = {
      text: c.name,
      sub: 'THE NOVICE RUNS FOR THE GATE',
      ticks: 120,
    }
    this.burst(c.x, c.y - 14, 18, '#e7e5e4')
    this.sfx('relic', 'extra')
    this.keep()
  }

  private move(input: InputFrame) {
    const water = this.waterY()
    const wading = water !== null && this.y > water + 6
    const wasRiding = this.riding
    // Riding a mover: it carries him.
    if (this.riding !== null && this.onGround) {
      const now = this.moverPos(this.riding, this.actTick)
      const was = this.moverPos(this.riding, this.actTick - 1)
      if (now && was) {
        this.x += now.x - was.x
        this.y += now.y - was.y
      }
    }
    if (this.lunge > 0) this.lunge--
    if (this.guard > 0) this.guard--
    if (this.onGround && this.lunge > 0) {
      // The quick-draw step-in: never off a ledge or into a pit.
      const ahead = this.x + this.facing * 10
      const floor = this.floorAt(ahead, this.y - 1)
      this.vx =
        floor !== null && Math.abs(floor - this.y) < 2
          ? this.facing * IAI.lungeSpeed
          : 0
    } else if (this.onGround) {
      const walk = wading ? WALK * 0.6 : WALK
      this.vx = 0
      if (input.held.left) {
        this.vx = -walk
        this.facing = -1
      }
      if (input.held.right) {
        this.vx = walk
        this.facing = 1
      }
      if (this.vx !== 0) this.walkPhase += wading ? 0.2 : 0.32
      if (
        input.pressed.up ||
        input.pressed.b ||
        ((input.held.up || input.held.b) && this.onGround)
      ) {
        // A committed jump, as in the classic: no steering once in the air.
        this.vy = wading ? JUMP_VY * 0.85 : JUMP_VY
        this.vx = this.vx === 0 ? 0 : Math.sign(this.vx) * JUMP_VX
        this.onGround = false
        this.riding = null
        this.sound.play('blip')
      }
    }
    const prevY = this.y
    this.vy += GRAVITY
    if (!this.onGround)
      for (const u of this.act.updrafts ?? [])
        if (this.x > u.x && this.x < u.x + u.w && this.y > u.top)
          this.vy = Math.max(-3.4, this.vy - u.lift)
    let nx = this.x + this.vx
    // Blocks stop him at their faces.
    for (const b of this.act.blocks) {
      const top = blockTop(b, GROUND_Y)
      const bottom = b.y !== undefined ? top + b.h : GROUND_Y + 40
      if (this.y > top + 1 && this.y - BODY_H < bottom)
        if (nx + BODY_HW > b.x && nx - BODY_HW < b.x + b.w)
          nx =
            this.x < b.x + b.w / 2
              ? b.x - BODY_HW - 0.01
              : b.x + b.w + BODY_HW + 0.01
    }
    // The gate stays barred until the boss falls; an ambush holds him on screen.
    const gate = this.exitOpen ? this.length + 40 : this.length - 12
    const right = this.activeLock() ? Math.min(gate, this.camX + W - 6) : gate
    this.x = Math.max(this.camX + 6, Math.min(right, nx))
    this.y += this.vy
    this.onGround = false
    this.riding = null
    if (this.vy >= 0) {
      let land: number | null = null
      let mover: number | null = null
      const take = (s: number, m: number | null = null) => {
        if (land === null || s < land) {
          land = s
          mover = m
        }
      }
      for (const l of this.act.ledges)
        if (this.x > l.x && this.x < l.x + l.w && prevY <= l.y && this.y >= l.y)
          take(l.y)
      ;(this.act.movers ?? []).forEach((m, i) => {
        const p = this.moverPos(i, this.actTick)
        if (
          p &&
          this.x > p.x &&
          this.x < p.x + m.w &&
          prevY <= p.y + 3 &&
          this.y >= p.y
        )
          take(p.y, i)
      })
      for (const b of this.act.blocks) {
        const top = blockTop(b, GROUND_Y)
        if (
          this.x > b.x - 3 &&
          this.x < b.x + b.w + 3 &&
          prevY <= top &&
          this.y >= top
        )
          take(top)
      }
      if (this.y >= GROUND_Y && prevY <= GROUND_Y && this.groundAt(this.x))
        take(GROUND_Y)
      if (land !== null) {
        this.y = land
        this.vy = 0
        this.onGround = true
        this.riding = mover
        if (mover !== null && mover !== wasRiding) this.boarded(mover)
      }
    } else {
      // Bonk on the underside of a floating block.
      for (const b of this.act.blocks) {
        if (b.y === undefined) continue
        const bottom = b.y + b.h
        if (
          this.x > b.x - 3 &&
          this.x < b.x + b.w + 3 &&
          prevY - BODY_H >= bottom &&
          this.y - BODY_H < bottom
        ) {
          this.y = bottom + BODY_H
          this.vy = 0
        }
      }
    }
    if (this.y > H + 20) {
      this.die('INTO THE DARK')
      return
    }
    // Held under the tide too long, he loses a hit.
    if (water !== null && this.y - BODY_H + 4 > water) {
      if (++this.underwater > BREATH_TICKS) {
        this.underwater = 0
        this.hit('drowning')
      }
    } else this.underwater = 0
  }

  private updateHazards() {
    const grounded = this.onGround && this.y >= GROUND_Y - 1
    for (const h of this.act.hazards ?? []) {
      // Lightning gathers over its column with a crackle: heard only while the column is in view.
      if (
        h.kind === 'lightning' &&
        this.actTick % h.period! === h.period! - LIGHTNING_TELL &&
        h.x + h.w > this.camX - 20 &&
        h.x < this.camX + W + 20
      )
        this.sfx('thunder', 'warn')
      // Ground fire burns only underfoot; a lightning strike finds him at any height in its column.
      if (!grounded && h.kind !== 'lightning') continue
      if (this.x > h.x && this.x < h.x + h.w && hazardLive(h, this.actTick)) {
        this.hit(`hazard:${h.kind}`)
        return
      }
    }
  }

  private throw() {
    const spec = WEAPONS[this.weapon]
    const inAir = this.shots.filter((k) => k.weapon === this.weapon).length
    const count = this.weapon === 'shuriken' ? 3 : 1
    if (inAir + count > spec.max) return
    this.throwCooldown = spec.cooldown
    this.throwPose = this.weapon === 'katana' ? 12 : 8
    const f = this.facing
    const shot = (vx: number, vy: number, life: number): Shot => ({
      weapon: this.weapon,
      x: this.x + f * 8,
      y: this.y - 12,
      vx,
      vy,
      life,
      t: 0,
      struck: [],
    })
    if (this.weapon === 'kunai') this.shots.push(shot(f * KUNAI_SPEED, 0, 70))
    else if (this.weapon === 'shuriken')
      for (const vy of [-1.1, 0, 1.1]) this.shots.push(shot(f * 3.8, vy, 36))
    else if (this.weapon === 'kasa') this.shots.push(shot(f * 5, 0, 120))
    else if (this.weapon === 'lantern') this.shots.push(shot(f * 3.2, -2, 90))
    else {
      this.shots.push(shot(0, 0, 12))
      this.lunge = IAI.lungeTicks
      this.guard = IAI.guard
    }
    if (this.weapon === 'katana') this.sfx('cut', 'boom')
    else this.sound.play('shoot')
  }

  // --- encounters -----------------------------------------------------------------

  /** Squads spring when Zuzu reaches them; members already put down this run stay down. */
  private springEncounters() {
    const cage = this.act.captive
    for (const e of this.act.encounters) {
      if (this.triggered.has(e.id) || this.x < e.at) continue
      // A cage's ambush only springs once its lock is broken.
      if (cage && e.id === cage.ambush && !this.unlocked.has(cage.id)) continue
      this.triggered.add(e.id)
      let fresh = 0
      e.squad.forEach((member, i) => {
        const id = memberId(this.act, e, i)
        if (this.defeated.has(id) || this.foes.some((f) => f.id === id)) return
        this.pending.push({
          id,
          member,
          due: this.actTick + (member.delay ?? 0),
        })
        fresh++
      })
      if (fresh && e.title) this.banner = { text: e.title, ticks: 80 }
      if (fresh && e.lock) playEventCue(this.sound, 'danger')
    }
    if (!this.pending.length) return
    const ctx = this.foeCtx()
    this.pending = this.pending.filter((p) => {
      if (p.due > this.actTick) return true
      const m = p.member
      const def = FOES[m.kind]
      const y = def.flies
        ? (m.y ?? 110)
        : (this.floorAt(m.x, m.y ?? -999) ?? GROUND_Y)
      this.foes.push(makeFoe(m.kind, p.id, m.x, y, m.drops ?? null, ctx))
      return false
    })
  }

  /** A thin trickle of the act's ambient foes, paid for by forward progress only. */
  private spawnAmbient() {
    if (this.boss || this.x > this.arenaL - 40 || !this.act.ambient.length)
      return
    const budget = advanceEncounterBudget(
      this.encounterFrontier,
      this.encounterCredits,
      this.x,
    )
    this.encounterFrontier = budget.frontier
    this.encounterCredits = budget.credits
    if (this.encounterCredits <= 0 || this.activeLock()) return
    if (--this.ambientTimer > 0) return
    this.ambientTimer = Math.round(
      (curve(this.act.stage, TRAIL_CURVES.ambientEvery) /
        (1 + (this.tier - 1) * 0.2)) *
        (0.7 + this.rng() * 0.6),
    )
    const kind =
      this.act.ambient[Math.floor(this.rng() * this.act.ambient.length)]!
    const def = FOES[kind]
    let sx: number
    let sy: number
    if (def.rises) {
      const side = this.rng() < 0.7 ? 1 : -1
      sx = this.x + side * (50 + this.rng() * 90)
      // Risers never claw up right at a pit's edge (a landing spot) or inside a block.
      if (
        !this.groundAt(sx - 24) ||
        !this.groundAt(sx + 24) ||
        sx > this.length - 40 ||
        this.blockedAt(sx, GROUND_Y - 4) ||
        this.act.blocks.some((b) => sx > b.x - 10 && sx < b.x + b.w + 10)
      )
        return
      sy = GROUND_Y
    } else if (def.flies) {
      sx = this.camX + W + 10
      sy = this.camY + 70 + this.rng() * 60
    } else {
      sx = this.camX + W + 10
      if (!this.groundAt(sx) || this.blockedAt(sx, GROUND_Y - 4)) return
      sy = GROUND_Y
    }
    this.encounterCredits--
    const carrying: Holding | null =
      kind === 'crow' && this.rng() < 0.3 ? 'gear' : null
    this.foes.push(makeFoe(kind, null, sx, sy, carrying, this.foeCtx()))
  }

  // --- combat -------------------------------------------------------------------

  private updateShots() {
    for (const k of this.shots) {
      k.t++
      k.life--
      if (k.weapon === 'katana') {
        // The crescent rides in front of him through the lunge.
        k.x = this.x + this.facing * IAI.ahead
        k.y = this.y - 13
        if (k.t <= IAI.active) this.cutBolts(k)
      } else if (k.weapon === 'kasa') {
        // Out, slowing, then home on Zuzu; caught when it reaches him.
        if (k.t < 30) k.x += k.vx * (1 - k.t / 36)
        else {
          const dx = this.x - k.x
          const dy = this.y - 12 - k.y
          const d = Math.hypot(dx, dy) || 1
          k.x += (dx / d) * 5
          k.y += (dy / d) * 5
          if (d < 8) k.life = 0
        }
      } else {
        k.x += k.vx
        k.y += k.vy
        if (k.weapon === 'lantern') {
          k.vy += 0.25
          const floor = this.floorAt(k.x, k.y - k.vy)
          if (floor !== null && k.y >= floor - 2) {
            this.ignite(k.x, floor)
            k.life = 0
          } else if (k.y > H + 10) k.life = 0
        }
      }
      if (
        (k.weapon === 'kunai' || k.weapon === 'shuriken') &&
        this.blockedAt(k.x, k.y)
      )
        k.life = 0
      // The iai cut only bites on its first few frames; the rest is follow-through.
      if (k.life <= 0 || (k.weapon === 'katana' && k.t > IAI.active)) continue
      const cut = k.weapon === 'katana'
      const pad = k.weapon === 'kasa' ? 2 : 0
      const foes = this.foes.filter((f) => {
        if (f.hp <= 0 || k.struck.includes(f)) return false
        const def = FOES[f.kind]
        // A riser can be hit once it is mostly out of the dirt.
        if (def.rises && f.phase === 'rise' && f.y > f.baseY + 6) return false
        return (
          Math.abs(f.x - k.x) < def.hw + (cut ? IAI.hw : pad) &&
          Math.abs(f.y - def.cy - k.y) < def.hh + (cut ? IAI.hh : pad)
        )
      })
      const pierce = k.weapon === 'katana' || k.weapon === 'kasa'
      for (const foe of pierce ? foes : foes.slice(0, 1)) {
        k.struck.push(foe)
        this.strike(foe, WEAPONS[k.weapon].damage, k.x, k.y)
      }
      if (foes.length && !pierce) {
        if (k.weapon === 'lantern') this.ignite(k.x, this.floorAt(k.x, k.y))
        k.life = 0
        continue
      }
      const b = this.boss
      if (b && b.dying === 0 && !k.struck.includes(b)) {
        const def = bossDef(b)
        if (
          Math.abs(b.x - k.x) < def.hw + (cut ? IAI.hw : pad) &&
          k.y + (cut ? IAI.hh : 0) > b.y - def.height &&
          k.y - (cut ? IAI.hh : 0) < b.y
        ) {
          k.struck.push(b)
          this.hurtBoss(WEAPONS[k.weapon].damage, k.x, k.y)
          if (!pierce) {
            if (k.weapon === 'lantern') this.ignite(k.x, this.floorAt(k.x, k.y))
            k.life = 0
            continue
          }
        }
      }
      const crate = this.crates.find(
        (c) => !c.open && Math.abs(c.x - k.x) < 9 + pad && k.y > GROUND_Y - 18,
      )
      if (crate) {
        if (!pierce) k.life = 0
        this.openCrate(crate)
      }
      if (this.act.captive && this.cageHit(k, cut)) {
        if (!pierce) k.life = 0
        this.breakLock(this.act.captive)
      }
    }
    this.shots = this.shots.filter(
      (k) => k.life > 0 && Math.abs(k.x - this.x) < W,
    )
  }

  /** The iai edge cuts hostile shots out of the air (not ground fire, waves or a boss's own reach). */
  private cutBolts(k: Shot) {
    for (const b of this.bolts) {
      if (b.kind === 'pillar' || b.kind === 'wave' || b.kind === 'chain')
        continue
      if (b.life <= 0) continue
      if (
        Math.abs(b.x - k.x) < b.hw + IAI.hw &&
        Math.abs(b.y - k.y) < b.hh + IAI.hh
      ) {
        b.life = 0
        this.burst(b.x, b.y, 6, '#e0f2fe')
        this.sfx('deflect', 'blip')
      }
    }
  }

  private ignite(x: number, floor: number | null) {
    if (floor === null) return
    this.fires.push({ x, y: floor, life: FIRE_TICKS })
    if (this.fires.length > MAX_FIRES) this.fires.shift()
    this.burst(x, floor - 4, 8, '#f97316')
    this.sound.play('pop')
  }

  /** Ground fire burns anything standing in it, even spirits still in the dirt. */
  private updateFires() {
    for (const fire of this.fires) {
      fire.life--
      if (fire.life % 8 !== 0) continue
      for (const f of this.foes)
        if (
          f.hp > 0 &&
          Math.abs(f.x - fire.x) < 14 &&
          Math.abs(f.y - fire.y) < 24
        )
          this.strike(f, 1, f.x, fire.y - 10)
      // Only a boss standing in it (a perched or flying boss is out of reach), and more slowly:
      // a boss shrugs off most of the flame.
      if (
        this.boss &&
        fire.life % 24 === 0 &&
        Math.abs(this.boss.x - fire.x) < 16 &&
        Math.abs(this.boss.y - fire.y) < 24
      )
        this.hurtBoss(1, this.boss.x, fire.y - 10)
    }
    this.fires = this.fires.filter((f) => f.life > 0)
  }

  private updateFoes() {
    const ctx = this.foeCtx()
    for (const f of this.foes) {
      f.t++
      const def = FOES[f.kind]
      def.update(f, ctx)
      // A diving harpy that meets solid rock pulls up: caves and overhangs are real cover.
      if (f.phase === 'dive' && this.blockedAt(f.x, f.y - def.cy)) {
        f.phase = 'rest'
        f.vy = -1.6
      }
      if (f.y > H + 20) {
        f.hp = -99
        if (f.id) this.lost.add(f.id)
      }
      if (f.hp <= 0) continue
      if (def.rises && f.phase === 'rise') continue
      if (
        Math.abs(f.x - this.x) < def.hw &&
        Math.abs(f.y - def.cy - (this.y - 11)) < def.hh + 6
      )
        this.hit(`foe:${f.id ?? f.kind}`)
    }
    this.foes = this.foes.filter((f) => {
      if (f.hp <= 0) return false
      // Squads wait wherever they were placed; strays and ambient foes leave with the screen.
      const ahead = f.id ? this.length + 100 : this.camX + W + 80
      return f.x > this.camX - 80 && f.x < ahead
    })
  }

  private updateBolts() {
    for (const b of this.bolts) {
      const prevY = b.y
      stepBolt(b)
      if (
        b.arm === 0 &&
        Math.abs(b.x - this.x) < b.hw + BODY_HW &&
        b.y + b.hh > this.y - BODY_H &&
        b.y - b.hh < this.y
      ) {
        this.hit(`bolt:${b.kind}`)
        if (b.kind !== 'pillar' && b.kind !== 'wave') b.life = 0
      }
      if (b.grav > 0 && b.vy > 0) {
        const floor = this.floorAt(b.x, prevY)
        if (floor !== null && b.y >= floor) {
          this.burst(
            b.x,
            floor - 2,
            4,
            b.kind === 'ember' ? '#f97316' : '#a07a45',
          )
          b.life = 0
        }
      }
      if (
        b.kind !== 'pillar' &&
        (this.blockedAt(b.x, b.y) ||
          b.y > H + 20 ||
          Math.abs(b.x - this.camX - W / 2) > W)
      )
        b.life = 0
    }
    this.bolts = this.bolts.filter((b) => b.life > 0)
  }

  private strike(foe: Foe, damage: number, x: number, y: number) {
    foe.hp -= damage
    this.burst(x, y, 4, '#e5e7eb')
    if (foe.hp > 0 && foe.kind === 'hyena') {
      // A surviving coyote flinches visibly instead of reading as invincible.
      this.burst(foe.x, foe.y - FOES.hyena.cy, 4, '#fbbf24')
      this.sfx('hit', 'pop')
    }
    if (foe.hp <= 0) this.defeat(foe)
  }

  private defeat(f: Foe) {
    this.foes = this.foes.filter((o) => o !== f)
    if (f.id) this.defeated.add(f.id)
    const def = FOES[f.kind]
    this.addScore(def.points, f.x, f.y - 20)
    const color =
      f.kind === 'spirit'
        ? '#a5f3fc'
        : f.kind === 'crow'
          ? '#475569'
          : '#f5f5f4'
    this.burst(f.x, f.y - def.cy, 10, color)
    this.sound.play('pop')
    if (f.carrying === 'gear') this.drop(this.otherWeapon(), f.x, f.y - def.cy)
    else if (f.carrying === 'poncho' || f.carrying === 'heart')
      this.drop('poncho', f.x, f.y - def.cy)
    else if (f.carrying === 'nugget') this.drop('nugget', f.x, f.y - def.cy)
    else if (f.kind === 'spirit' && this.rng() < 0.12)
      this.drop('coin', f.x, f.y - 10)
  }

  private openCrate(crate: Crate) {
    crate.open = true
    const holds = crate.holds === 'heart' ? 'poncho' : crate.holds
    this.drop(
      holds === 'gear' ? this.otherWeapon() : holds,
      crate.x,
      GROUND_Y - 10,
    )
    this.burst(crate.x, GROUND_Y - 8, 10, '#a16207')
    this.sound.play('pop')
  }

  private otherWeapon(): Weapon {
    const choices = WEAPON_LIST.filter((w) => w !== this.weapon)
    return choices[Math.floor(this.rng() * choices.length)] ?? 'kunai'
  }

  private drop(kind: Pickup['kind'], x: number, y: number) {
    this.pickups.push({ x, y, vy: -3, kind, life: 60 * 8 })
  }

  // --- bosses -------------------------------------------------------------------

  private updateBoss() {
    const b = this.boss
    const id = this.act.boss
    if (!b) {
      if (id && !this.bossDone && this.x > this.arenaL + 60) this.spawnBoss(id)
      return
    }
    const def = bossDef(b)
    b.t++
    if (b.flash > 0) b.flash--
    if (b.dying > 0) {
      if (b.dying % 6 === 0)
        this.burst(
          b.x + (this.rng() - 0.5) * 24,
          b.y - this.rng() * def.height,
          8,
          BOSS_COLOR[b.id] ?? '#d6b25e',
        )
      if (--b.dying === 0) {
        this.boss = null
        this.bossDone = true
        this.banner = { text: 'THE WAY IS OPEN', ticks: 90 }
        playEventCue(this.sound, 'victory')
      }
      return
    }
    def.update(b, this.bossCtx())
    const touch = def.contact?.(b)
    if (
      touch &&
      Math.abs(b.x - this.x) < touch.hw &&
      this.y > b.y - touch.height + 4 &&
      this.y - BODY_H < b.y
    )
      this.hit(`boss:${b.id}`)
  }

  private spawnBoss(id: NonNullable<Act['boss']>) {
    const b = makeBoss(id, this.length - 50, GROUND_Y, this.bossCtx())
    this.boss = b
    // The arena is the boss's alone.
    this.foes = this.foes.filter((f) => f.x < this.arenaL)
    const def = bossDef(b)
    // The fight is never lost to a clock run down on the way there, and a fall in it starts again
    // at the arena gate, not back down the trail.
    this.timer = Math.max(this.timer, BOSS_CLOCK)
    if (this.checkpoint < this.arenaL + 30) {
      this.checkpoint = this.arenaL + 30
      this.keep()
    }
    this.banner = { text: def.name, sub: def.title, ticks: 100 }
    playEventCue(this.sound, 'danger')
    this.sfx('toll')
  }

  private hurtBoss(damage: number, x: number, y: number) {
    const b = this.boss
    if (!b || b.dying > 0) return
    const def = bossDef(b)
    if (def.immune?.(b)) {
      this.burst(x, y, 3, '#9ca3af')
      this.sound.play('blip')
      return
    }
    b.hp -= damage
    b.flash = 6
    this.burst(x, y, 5, '#e5e7eb')
    if (b.hp > 0) return
    // A two-phase boss may refuse death here and transform instead.
    if (def.onDefeat?.(b, this.bossCtx())) return
    b.dying = BOSS_DYING_TICKS
    this.bolts = []
    this.foes = []
    this.addScore(BOSS_POINTS * this.act.stage, b.x, b.y - 50)
    playEventCue(this.sound, 'impact')
  }

  // --- pickups, hits and progress ---------------------------------------------------

  private updatePickups() {
    for (const p of this.pickups) {
      const prevY = p.y
      p.vy += GRAVITY
      p.y += p.vy
      // Pickups settle on whatever is under them; over a pit they are lost.
      const floor = this.floorAt(p.x, prevY + 6)
      if (floor !== null && p.y >= floor - 6) {
        p.y = floor - 6
        p.vy = 0
      }
      if (p.y > H + 10) p.life = 0
      p.life--
      if (Math.abs(p.x - this.x) < 10 && Math.abs(p.y - (this.y - 8)) < 16) {
        p.life = 0
        if (p.kind === 'poncho') {
          this.poncho = true
          this.floaters.push({ x: p.x, y: p.y - 14, text: 'PONCHO!', life: 50 })
          this.sound.play('extra')
        } else if (p.kind === 'nugget' || p.kind === 'coin') {
          this.addScore(p.kind === 'nugget' ? 500 : 200, p.x, p.y - 14)
          playEventCue(this.sound, 'pickup')
        } else {
          this.weapon = p.kind
          this.throwCooldown = 0
          this.floaters.push({
            x: p.x,
            y: p.y - 14,
            text: WEAPONS[p.kind].label,
            life: 50,
          })
          playEventCue(this.sound, 'pickup')
        }
      }
    }
    this.pickups = this.pickups.filter((p) => p.life > 0)
  }

  /** The poncho rule: first hit knocks the poncho and kasa off; the next one ends him. */
  private hit(source = 'unknown') {
    if (this.invuln > 0 || this.guard > 0 || this.dead > 0) return
    if (this.poncho) {
      this.poncho = false
      this.invuln = INVULN_TICKS
      this.flying.push({
        x: this.x,
        y: this.y - 18,
        vx: -this.facing * 1.5,
        vy: -3,
        spin: 0,
        life: 70,
      })
      this.vy = -2.5
      this.vx = -this.facing * 0.6
      this.onGround = false
      this.riding = null
      playEventCue(this.sound, 'danger')
      return
    }
    this.die('STRUCK DOWN', source)
  }

  private die(text: string, cause = text) {
    if (this.dead > 0) return
    this.lastDeathCause = cause
    this.lives--
    if (!this.demo) this.road.deaths++
    this.dead = DEATH_TICKS
    this.burst(this.x, this.y - 10, 14, '#a16207')
    if (this.poncho)
      this.flying.push({
        x: this.x,
        y: this.y - 18,
        vx: this.facing * 1.2,
        vy: -3.5,
        spin: 0,
        life: 80,
      })
    this.sound.play('die')
    if (this.lives > 0)
      this.banner = { text, sub: 'BACK TO THE CHECKPOINT', ticks: 90 }
  }

  private collectSecret() {
    for (const s of this.act.secrets) {
      if (this.foundSecrets.has(s.id)) continue
      if (Math.abs(this.x - s.x) >= 12 || Math.abs(this.y - 14 - s.y) >= 13)
        continue
      this.foundSecrets.add(s.id)
      if (this.revisitAnchor || this.act.exitRelic === s.id) this.keep()
      this.addScore(800, s.x, s.y)
      this.banner = {
        text: s.name,
        sub: `${this.foundSecrets.size}/${RELIC_COUNT} RELICS FOUND`,
        ticks: 110,
      }
      this.burst(s.x, s.y, 18, '#7dd3fc')
      this.sfx('relic', 'extra')
    }
  }

  /** A relic is a key, not the exit itself: climb back to the relic's hiding place
   * and press UP at the revealed bell door. The normal frontier is preserved. */
  private enterSecretExit(): boolean {
    if (!this.mapEnabled || this.demo) return false
    const shrine = shrineForSource(this.act.id)
    const relic = this.act.secrets.find((entry) => entry.id === shrine?.relic)
    if (
      !shrine ||
      !relic ||
      !this.foundSecrets.has(relic.id) ||
      Math.abs(this.x - relic.x) >= 16 ||
      Math.abs(this.y - 14 - relic.y) >= 18
    )
      return false
    if (!this.road.secretExits.includes(this.act.id))
      this.road.secretExits.push(this.act.id)
    this.keep()
    if (this.revisitAnchor) this.returnFromRevisit()
    this.showRoad(shrine.act.id)
    this.sound.play('extra')
    return true
  }

  private actClear() {
    const timeBonus = Math.floor(this.timer / 60) * 50
    const bonus = 2000 * this.act.stage + timeBonus
    this.addScore(bonus, this.x, this.y - 30)
    this.clear = CLEAR_TICKS
    if (!this.demo && !this.road.done.includes(this.act.id))
      this.road.done.push(this.act.id)
    this.foes = []
    this.bolts = []
    const last = this.actIndex + 1 >= ACTS.length
    const stageDone = last || ACTS[this.actIndex + 1]!.stage !== this.act.stage
    this.banner = {
      text:
        this.act.id === BELL_SPECIAL_ID
          ? 'SECRET ROAD CLEARED'
          : optionalBellRoomForNode(this.act.id)
            ? 'SHRINE CLEARED'
            : stageDone
              ? 'STAGE CLEARED'
              : 'ACT CLEARED',
      sub: `BONUS ${bonus}`,
      ticks: CLEAR_TICKS,
    }
    playEventCue(this.sound, 'victory')
  }

  /** After the clear interlude: the next act, a stage's closing page, or the ending. */
  private advance() {
    if (this.revisitAnchor) {
      this.returnFromRevisit()
      return
    }
    const next = ACTS[this.actIndex + 1]
    const stage = stageInfo(this.act.stage)
    if (!next) {
      this.won = true
      // The cabinet preserves the completed map. New Game+ is an explicit reset.
      // Non-map callers retain the legacy automatic New Game+ offer.
      if (this.mapEnabled) {
        this.keep()
        this.road.cursor = this.act.id
        if (this.save) this.save = { ...this.save, road: { ...this.road } }
      } else
        this.save = {
          v: 1,
          act: ACTS[0]!.id,
          road: {
            done: [],
            secretExits: [],
            deaths: this.road.deaths,
            ticks: this.road.ticks,
          },
          score: 0,
          lives: START_LIVES,
          weapon: 'kunai',
          relics: [],
          continued: false,
          tier: Math.min(MAX_TIER, this.tier + 1),
        }
      const all = this.foundSecrets.size >= RELIC_COUNT
      this.showCard({
        kind: 'credits',
        heading: all ? 'THE TRUE ENDING' : 'THE TRAIL ENDS',
        lines: [
          ...(stage?.outro ?? []),
          // The novice freed from the abbey cage walks out with him.
          ...(this.rescued.size ? ['', ...RESCUE_ENDING] : []),
          '',
          ...(all
            ? TRUE_ENDING
            : [
                'EVERY RELIC HOLDS A MEMORY.',
                'FIND THEM ALL FOR THE TRUE END.',
              ]),
          '',
          'NEW GAME+ UNLOCKED',
          '',
          `RELICS FOUND: ${this.foundSecrets.size}/${RELIC_COUNT}`,
          `FINAL SCORE: ${this.score}`,
          this.continues ? `CONTINUES: ${this.continues}` : 'NO CONTINUES',
          '',
          ...CREDITS,
        ],
        then: 'end',
      })
      return
    }
    if (next.stage !== this.act.stage && stage?.outro.length)
      this.showCard({
        kind: 'story',
        heading: stage.name,
        sub: `STAGE ${stage.stage} CLEARED`,
        lines: stage.outro,
        then: 'next',
      })
    else {
      this.startAct(this.actIndex + 1)
      if (this.mapEnabled) this.showRoad(this.act.id)
    }
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number) {
    if (this.demo || this.revisitAnchor) return
    this.score += points
    this.floaters.push({ x, y, text: String(points), life: 40 })
    if (this.score >= this.nextExtra) {
      this.lives++
      this.nextExtra += EXTRA_EVERY
      this.banner = { text: 'ONE MORE LIFE', ticks: 90 }
      this.sound.play('extra')
    }
  }

  private burst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2
      const s = 0.5 + this.rng() * 1.6
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 0.6,
        life: 18 + Math.floor(this.rng() * 16),
        color,
      })
    }
  }

  private updateEffects() {
    for (const p of this.particles) {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.05
      p.life--
    }
    this.particles = this.particles.filter((p) => p.life > 0)
    for (const f of this.flying) {
      f.x += f.vx
      f.vy += 0.15
      f.y += f.vy
      f.spin += 0.3
      f.life--
    }
    this.flying = this.flying.filter((f) => f.life > 0)
    for (const f of this.floaters) {
      f.y -= 0.4
      f.life--
    }
    this.floaters = this.floaters.filter((f) => f.life > 0)
  }

  // --- attract-mode pilot -----------------------------------------------------

  private demoInput(): InputFrame {
    const frame = this.demoPolicy()
    if (this.card || this.boss || !this.onGround) return frame
    // Two rules that disagree on one spot (turn to face a foe / step away from it) leave him
    // dithering forever. Once he has turned back and forth a dozen times there, he presses on.
    if (this.pilotPush > 0) {
      this.pilotPush--
      const push: InputFrame = {
        held: { ...frame.held, left: false, right: false },
        pressed: { ...frame.pressed },
      }
      return this.pilotAdvance(push)
    }
    const dir = frame.held.right ? 1 : frame.held.left ? -1 : 0
    if (dir !== 0 && this.pilotLastDir !== 0 && dir !== this.pilotLastDir)
      this.pilotFlips.push(this.actTick)
    if (dir !== 0) this.pilotLastDir = dir
    this.pilotFlips = this.pilotFlips.filter((t) => this.actTick - t < 40)
    if (this.pilotFlips.length >= 12) {
      this.pilotFlips = []
      this.pilotPush = 40
    }
    return frame
  }

  /** In the air: let a throw go when its line meets a foe ahead (a hop to reach one up high). */
  private pilotAirThrow(frame: InputFrame) {
    if (this.onGround || this.throwCooldown > 0 || this.weapon === 'katana')
      return
    const lineY = this.y - 12
    const target = this.foes.some((f) => {
      const def = FOES[f.kind]
      const dx = (f.x - this.x) * this.facing
      return (
        f.hp > 0 &&
        dx > 4 &&
        dx < 100 &&
        Math.abs(f.y - def.cy - lineY) < def.hh - 2
      )
    })
    if (target) frame.pressed.a = true
  }

  private demoPolicy(): InputFrame {
    const held = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
      start: false,
    }
    const frame: InputFrame = { held, pressed: { ...held } }
    if (this.card) return frame
    if (this.boss && this.boss.dying === 0) return this.pilotBoss(frame)
    if (this.onGround) this.pilotHopThrow = false
    else if (this.pilotHopThrow) this.pilotAirThrow(frame)
    // Vault the optional Crypts charge before a ranged duel turns into contact.
    if (this.pilotCryptCharge(frame)) return frame
    // Hop what comes in low, step out from under what falls, and clear a diving harpy's mark,
    // before trading shots.
    if (
      this.dodgeLightning(frame) ||
      this.hopIncoming(frame) ||
      this.dodgeBolts(frame) ||
      this.dodgeDives(frame)
    )
      return frame
    // A required route takes priority over optional fights on the street.
    if (this.pilotHotelKey(frame) || this.pilotRelic(frame)) return frame
    // Deal with whatever is closest, facing it.
    const near = this.foes
      .filter((f) => {
        const def = FOES[f.kind]
        // One standing right on top of him can't be faced (he would only turn on the spot): he
        // walks on out of it instead.
        const dy = f.y - def.cy - (this.y - 12)
        // A straight throw sails over anything lower (a leech in the mud): he vaults those.
        const straight = this.weapon === 'kunai' || this.weapon === 'kasa'
        return (
          !(def.rises && f.phase === 'rise') &&
          Math.abs(dy) < 22 &&
          (!straight || dy < def.hh + 2) &&
          Math.abs(f.x - this.x) >= 4
        )
      })
      .sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0]
    const cover =
      near &&
      this.act.blocks.some(
        (b) =>
          b.x + b.w > Math.min(near.x, this.x) &&
          b.x < Math.max(near.x, this.x) &&
          blockTop(b, GROUND_Y) < this.y - 6 &&
          // The grave a ghoul squats on is its perch, not cover; a tunnel roof overhead is no
          // cover either: only stone down at throwing height.
          !(near.x >= b.x - 2 && near.x <= b.x + b.w + 2) &&
          (b.y === undefined || b.y + b.h > this.y - 12),
      )
    // Only what the weapon can reach is fought where it stands; the iai cut only reaches a step.
    const reach =
      this.weapon === 'katana'
        ? 44
        : this.weapon === 'lantern'
          ? 80
          : this.weapon === 'kasa'
            ? 84
            : 110
    const gap = near ? Math.abs(near.x - this.x) : 999
    // An ambush holds him in the room until the squad is down: hunt it anywhere on screen.
    const ambush = !!this.activeLock()
    // A foe behind him that keeps its distance is left behind, and one at his heels (too close for
    // a throw to land) is stepped away from before he turns on it.
    // (Pinned against an ambush's far wall there is no stepping away: turn and fight, or vault
    // back over one standing on top of him.)
    const room = !ambush || this.x < this.camX + W - 18
    if (
      !room &&
      this.onGround &&
      this.foes.some((f) => f.hp > 0 && Math.abs(f.x - this.x) < 18)
    ) {
      const back = this.planJump(-1)
      if (back && back.x < this.x - 30) {
        held.left = true
        frame.pressed.up = true
        return frame
      }
    }
    const behind =
      !!near &&
      near.x < this.x &&
      ((gap >= reach && !ambush) ||
        (gap <= 30 && this.weapon !== 'katana' && room))
    if (!near || near.x < this.x || gap > 30) this.pilotCloseHold = 0
    // Held under the flood, he stops fighting and makes for high ground.
    const drowning = this.underwater > 20
    // An ambush is not left by pressing on to its far wall (in the Furnace that wall stands in
    // the bone spurs): go round the stone to whatever is left of the squad.
    if (near && cover && ambush && !drowning && this.onGround) {
      const dir = near.x > this.x ? 1 : -1
      if (dir > 0) held.right = true
      else held.left = true
      const stone = this.act.blocks.some((b) => {
        const gap = dir > 0 ? b.x - this.x : this.x - (b.x + b.w)
        return (
          gap > 0 &&
          gap < 20 &&
          blockTop(b, GROUND_Y) < this.y - 1 &&
          (b.y === undefined || b.y + b.h > this.y - BODY_H)
        )
      })
      const land = stone ? this.planJump(dir) : null
      if (land && land.y <= this.y + 10) frame.pressed.up = true
      return frame
    }
    if (near && !cover && !drowning && gap < (ambush ? W : 110) && !behind) {
      const dir = near.x > this.x ? 1 : -1
      // A sister winding up her censer (her tell) sweeps a step in front: back out of it.
      if (near.kind === 'sister' && near.phase === 'aim' && gap < 44) {
        if (dir > 0) held.left = true
        else held.right = true
        return frame
      }
      if (dir !== this.facing && this.onGround) {
        if (dir > 0) held.right = true
        else held.left = true
        return frame
      }
      if (this.throwCooldown === 0 && gap < reach) {
        frame.pressed.a = true
        // A foe up on a grave or a step sits above a straight throw: hop as he throws.
        const def = FOES[near.kind]
        const above = this.y - 12 - (near.y - def.cy) > def.hh - 2
        if (above && this.onGround && this.weapon !== 'katana')
          frame.pressed.up = true
      }
      // Out of reach of a foe that holds its ground (a ghoul, an acolyte): close in.
      if (gap < reach) {
        if (gap > 30 || this.weapon === 'katana') return frame
        // Close in front and the throw not ready: vault it if that is the way, else hold here
        // facing it (walking on only walks into it).
        if (
          dir > 0 &&
          this.throwCooldown > 0 &&
          !ambush &&
          near.kind !== 'hyena' &&
          this.pilotCloseHold < 45
        ) {
          this.pilotCloseHold++
          this.pilotTerrain(frame)
          return frame
        }
      } else if (dir < 0) {
        held.left = true
        return frame
      }
    }
    // Break crates on the way.
    const crate = this.crates.find(
      (c) => !c.open && c.x > this.x && c.x - this.x < 90,
    )
    if (
      crate &&
      this.throwCooldown === 0 &&
      this.facing === 1 &&
      (this.weapon !== 'katana' || crate.x - this.x < 40)
    )
      frame.pressed.a = true
    return this.pilotAdvance(frame)
  }

  /** On along the trail: terrain first, then walk right, hopping walls, pits and hazards. */
  private pilotAdvance(frame: InputFrame): InputFrame {
    const held = frame.held
    if (this.pilotTerrain(frame)) return frame
    held.right = true
    if (this.onGround) {
      // Take off close to the edge so the jump clears the whole pit.
      const pit = this.groundAt(this.x) && !this.groundAt(this.x + 12)
      const wall = this.act.blocks.some(
        (b) =>
          b.x - this.x > 0 &&
          b.x - this.x < 20 &&
          blockTop(b, GROUND_Y) < this.y - 1 &&
          (b.y === undefined || b.y + b.h > this.y - BODY_H),
      )
      // Fire on a beat that cannot be hopped (under a low roof, or too wide) is walked through
      // in its cool spell: wait at its edge until it has just died down.
      const timed = (this.act.hazards ?? []).find(
        (h) => h.x - this.x > 0 && h.x - this.x < 20 && this.walkThrough(h),
      )
      if (timed) {
        const phase = this.actTick % timed.period!
        const cool = phase < timed.on! ? 0 : timed.period! - phase
        if (cool < (timed.x + timed.w - this.x + 4) / WALK) {
          held.right = false
          return frame
        }
      }
      const hazard = (this.act.hazards ?? []).some(
        (h) => h.x - this.x > 0 && h.x - this.x < 14 && !this.walkThrough(h),
      )
      const crateAhead = this.crates.some(
        (c) => !c.open && c.x - this.x > 0 && c.x - this.x < 16,
      )
      // Hold at a pit's edge (throwing) while something is charging across it (not a foe that
      // only stands its ground over there, which would hold him forever); the iai cut cannot
      // reach across, so with it he jumps and meets them.
      const charging = this.foes.some(
        (f) => f.x > this.x && f.x - this.x < 110 && f.vx < 0,
      )
      if (pit && charging && this.weapon !== 'katana') {
        held.right = false
        if (this.throwCooldown === 0) frame.pressed.a = true
        return frame
      }
      if ((pit && this.y >= GROUND_Y - 1) || wall || hazard || crateAhead)
        held.up = true
    }
    return frame
  }

  /** The optional last-rites squad is a route to pass, not a locked arena. */
  private pilotCryptCharge(frame: InputFrame): boolean {
    if (!this.onGround) return false
    const lock = this.activeLock()
    const charge = this.foes.find((foe) => {
      const gap = (foe.x - this.x) * (lock ? Math.sign(foe.x - this.x) : 1)
      return (
        foe.kind === 'hyena' &&
        // (one throw will not put it down before it arrives)
        foe.hp > WEAPONS[this.weapon].damage &&
        Math.sign(foe.vx) === -Math.sign(foe.x - this.x) &&
        gap >= 24 &&
        gap <= 58 &&
        Math.abs(foe.y - this.y) <= 10
      )
    })
    if (!charge) return false
    const dir = (Math.sign(charge.x - this.x) || 1) as 1 | -1
    const land = this.planJump(dir)
    const lo = this.camX + 10
    const hi = lock ? this.camX + W - 10 : Infinity
    if (
      !land ||
      (land.x - this.x) * dir < 30 ||
      land.y > this.y + 8 ||
      land.x < lo ||
      land.x > hi ||
      (this.act.hazards ?? []).some(
        (h) => land.x >= h.x - 5 && land.x <= h.x + h.w + 5,
      )
    )
      return false
    if (dir > 0) frame.held.right = true
    else frame.held.left = true
    frame.pressed.up = true
    if (this.throwCooldown === 0 && this.facing === dir) frame.pressed.a = true
    return true
  }

  /**
   * The hotel key is on a staircase of one-way balconies, not the street.
   * The pilot must actually climb them and recover from a missed approach.
   * This only produces ordinary input; the player physics collect the key.
   */
  private pilotHotelKey(frame: InputFrame): boolean {
    if (this.act.id !== 's1a3' || !this.onGround) return false
    const key = this.act.secrets.find((s) => s.id === this.act.exitRelic)
    if (!key || this.foundSecrets.has(key.id)) return false
    const start = 780
    const held = frame.held
    if (this.x < start - 40 && !this.pilotHotelRetreat) return false

    // Missed the first balcony, or respawned under the key: approach again
    // from the street, rather than pushing forever against the sealed gate.
    if (
      (this.x > 940 && this.y > 180) ||
      (this.x > key.x + 12 && this.y > key.y + 26)
    )
      this.pilotHotelRetreat = true
    if (this.pilotHotelRetreat) {
      if (this.x <= start) this.pilotHotelRetreat = false
      else {
        const left = this.planJump(-1)
        const edge = this.floorAt(this.x - 12, this.y - 1) === null
        const wall = this.act.blocks.some(
          (b) =>
            b.x + b.w <= this.x &&
            this.x - (b.x + b.w) < 20 &&
            blockTop(b, GROUND_Y) < this.y - 1 &&
            (b.y === undefined || b.y + b.h > this.y - BODY_H),
        )
        held.left = true
        held.right = false
        if ((edge || wall) && left) frame.pressed.up = true
        else if (edge) held.left = false
        return true
      }
    }

    // At key height, cross the last small gap with a real jump.
    if (Math.abs(this.y - 14 - key.y) < 13) {
      held.right = this.x < key.x
      held.left = this.x > key.x
      const next = this.floorAt(this.x + 10, this.y - 1)
      const landing = held.right ? this.planJump() : null
      if (
        held.right &&
        (next === null || next > this.y + 6) &&
        landing &&
        landing.y <= this.y + 6
      )
        frame.pressed.up = true
      return true
    }
    const landing = this.planJump()
    if (landing && landing.y < this.y - 8 && landing.x <= key.x + 10) {
      held.right = true
      held.left = false
      frame.pressed.up = true
      return true
    }
    // Walk into the next valid takeoff position instead of returning to
    // the optional combat policy while the required key is still missing.
    held.right = true
    held.left = false
    return true
  }

  /**
   * A sealed exit's relic (the forge seal, the vespers seal) sits up a route of lifts, wind and
   * ledges. The pilot climbs to it with ordinary input: it walks to the takeoff whose real jump
   * (planJump: the same physics, movers in time, updrafts) gets closest to the relic, and rides a
   * mover until a hop from it does better. (The hotel key has its own staircase route.)
   */
  private pilotRelic(frame: InputFrame): boolean {
    const id = this.act.exitRelic
    if (!id || this.act.id === 's1a3' || !this.onGround) return false
    const relic = this.act.secrets.find((entry) => entry.id === id)
    if (!relic || this.foundSecrets.has(id) || this.x < relic.x - 300)
      return false
    const held = frame.held
    const score = (x: number, y: number) =>
      Math.abs(x - relic.x) +
      3 * Math.max(0, y - 14 - relic.y) +
      Math.max(0, relic.y - (y - 14))
    const hazardAt = (x: number, y: number) =>
      y >= GROUND_Y - 1 &&
      (this.act.hazards ?? []).some(
        (h) => h.kind !== 'lightning' && x > h.x - 8 && x < h.x + h.w + 8,
      )
    const valued = (land: ReturnType<typeof this.planJump>) =>
      !land || hazardAt(land.x, land.y)
        ? Infinity
        : land.touched
          ? 0
          : score(land.x, land.y)
    const here = score(this.x, this.y)
    const go = (dir: number) => {
      held.left = dir < 0
      held.right = dir > 0
    }
    const jump = (dir: 1 | 0 | -1) => {
      go(dir)
      frame.pressed.up = true
    }
    if (this.riding !== null) {
      // Ride while the mover still carries him closer; hop when a jump from it does better.
      const m = this.act.movers![this.riding]!
      let ride = here
      for (let k = 0; k < m.period; k += 4) {
        const p = this.moverPos(this.riding, this.actTick + k)
        if (p) ride = Math.min(ride, score(p.x + m.w / 2, p.y))
      }
      let best: { dir: 1 | 0 | -1; s: number } | null = null
      for (const dir of [1, -1, 0] as const) {
        const land = this.planJump(dir, undefined, relic)
        if (!land || land.mover === this.riding) continue
        const v = valued(land)
        if (v < Math.min(here, ride) - 6 && (!best || v < best.s))
          best = { dir, s: v }
      }
      if (best) jump(best.dir)
      return true
    }
    // Far past it (a checkpoint beyond the relic): walk back with real jumps.
    if (this.x > relic.x + 260) {
      const left = this.planJump(-1)
      const edge = this.floorAt(this.x - 12, this.y - 1) === null
      const wall = this.act.blocks.some(
        (b) =>
          b.x + b.w <= this.x &&
          this.x - (b.x + b.w) < 20 &&
          blockTop(b, GROUND_Y) < this.y - 1 &&
          (b.y === undefined || b.y + b.h > this.y - BODY_H),
      )
      go(-1)
      if ((edge || wall) && left && valued(left) < Infinity)
        frame.pressed.up = true
      else if (edge) held.left = false
      return true
    }
    // From right here (a mover may be passing now).
    let now: { dir: 1 | 0 | -1; s: number } | null = null
    for (const dir of [1, -1, 0] as const) {
      const v = valued(this.planJump(dir, undefined, relic))
      if (v < here - 6 && (!now || v < now.s)) now = { dir, s: v }
    }
    // Every so often, survey the takeoffs along the floor he stands on.
    let plan = this.pilotRelicPlan
    if (!plan || this.actTick - plan.at >= 15) {
      plan = null
      for (const side of [1, -1]) {
        for (let d = 0; d <= 160; d += 8) {
          const x = this.x + side * d
          if (this.floorAt(x, this.y - 1) !== this.y) break
          if (hazardAt(x, this.y) || x < this.camX + 8) break
          const tick = this.actTick + Math.ceil(d / WALK)
          const stand = score(x, this.y)
          if (!plan || stand < plan.score)
            plan = { x, dir: 0, score: stand, at: this.actTick }
          for (const dir of [1, -1, 0] as const) {
            const v = valued(this.planJump(dir, { x, y: this.y, tick }, relic))
            if (v < plan.score - 2)
              plan = { x, dir, score: v, at: this.actTick }
          }
        }
      }
      this.pilotRelicPlan = plan
      if (plan) plan.at = this.actTick
    }
    if (now && (!plan || now.s <= plan.score + 4)) {
      jump(now.dir)
      return true
    }
    if (!plan || plan.score >= here - 2) {
      // Nothing better from this floor yet (a lift may come round): keep under the relic.
      if (Math.abs(relic.x - this.x) > 6) go(Math.sign(relic.x - this.x))
      return true
    }
    if (Math.abs(plan.x - this.x) > WALK) go(Math.sign(plan.x - this.x))
    else if (plan.dir !== 0 || plan.score < here) {
      // At the takeoff; the jump is retimed from here each tick (the `now` check above).
      this.pilotRelicPlan = null
    }
    return true
  }

  /** Timed fire the pilot walks through on its cool beat: roofed over or too wide to hop. */
  private walkThrough(h: Hazard): boolean {
    if (!h.period || !h.on) return false
    // Lightning finds him at any height: never hopped, always crossed between strikes.
    if (h.kind === 'lightning') return true
    if ((h.period - h.on) * WALK < h.w + 30) return false
    const roofed = this.act.blocks.some(
      (b) =>
        b.y !== undefined &&
        b.x < h.x + h.w &&
        b.x + b.w > h.x &&
        b.y + b.h > GROUND_Y - 80,
    )
    return roofed || h.w > 44
  }

  /**
   * The pilot's read of the trail's moving parts: ride rafts and lifts and step off where they
   * land, wait at a pit's edge until a jump would land (a mover in reach, an updraft, the water
   * low enough to jump from), and wait out a flood on a dry perch.
   */
  private pilotTerrain(frame: InputFrame): boolean {
    if (!this.onGround) return false
    const held = frame.held
    const movers = this.act.movers ?? []
    const tide = this.act.tide
    // Feet at or above `perch` keep his head out of the highest water.
    const perch = tide ? tide.high + BODY_H - 4 : GROUND_Y
    const onPerch = !!tide && this.y <= perch
    const docked = movers.findIndex((m, i) => {
      const p = this.moverPos(i, this.actTick + 1)
      return (
        !!p &&
        p.x <= this.x + 8 &&
        p.x + m.w > this.x + 14 &&
        Math.abs(p.y - this.y) <= 3
      )
    })
    if (this.riding !== null) {
      // On a ferry under way, sit tight until it docks.
      if (
        movers[this.riding]?.ferry &&
        this.ferries[this.riding]?.left !== null
      )
        return true
      const at = this.moverPos(this.riding, this.actTick)
      const m = movers[this.riding]
      const ahead = this.floorAt(this.x + 8, this.y - 2)
      // (a lift tops out a little above its ledge)
      if (ahead !== null && ahead >= this.y - 2 && ahead <= this.y + 10)
        held.right = true
      else {
        // Hop off only onto footing ahead that is no lower than the mover.
        const land = this.planJump()
        // Lower footing only once it is past the end of the mover's run (a lift is ridden up).
        const past = !!m && land !== null && land.x > m.x + m.dx + m.w + 4
        if (
          land &&
          land.mover !== this.riding &&
          land.x > this.x + 8 &&
          (land.y <= this.y + 10 || (past && land.y <= this.y + 120)) &&
          // Not on the lip: a step short of it is the drop.
          (land.mover !== null ||
            this.floorAt(land.x - 4, land.y - 1) === land.y)
        ) {
          held.right = true
          frame.pressed.up = true
        } else if (m && at && this.x + 8 < at.x + m.w) held.right = true
      }
      return true
    }
    if (this.floorAt(this.x + 12, this.y - 1) === null) {
      // At an edge: board a docked mover, or jump only when the jump lands.
      const land = this.planJump()
      const safe = !onPerch || (land && land.y <= perch) || this.tideAllows()
      const waiting = this.foes.some((f) => f.x > this.x && f.x - this.x < 110)
      this.pilotEdgeHold = waiting ? this.pilotEdgeHold + 1 : 0
      // Past the wait, jump only when the forecast has the jump clear of them (for a good while).
      const clear =
        this.pilotEdgeHold >= 240 &&
        (this.pilotEdgeHold >= 900 ||
          this.forecast({ dir: 1, ticks: 0, jump: true }, 50) === Infinity)
      if (waiting && !clear) {
        // Hold at the edge (throwing) while something is charging across it (for a while: one
        // hanging out of reach over the drop is jumped past instead).
        if (this.throwCooldown === 0) {
          frame.pressed.a = true
          // One hanging above the drop is out of a standing throw's line: throw from a hop.
          const high = this.foes.some((f) => {
            const def = FOES[f.kind]
            return (
              f.x > this.x &&
              f.x - this.x < 110 &&
              f.y - def.cy + def.hh < this.y - 12
            )
          })
          const hop = high ? this.planJump(0) : null
          if (
            this.facing === 1 &&
            hop &&
            Math.abs(hop.y - this.y) < 2 &&
            this.forecast({ dir: 0, ticks: 0, jump: true }, 40) === Infinity
          ) {
            frame.pressed.a = false
            frame.pressed.up = true
            this.pilotHopThrow = true
          }
        }
      } else if (docked >= 0 && safe) held.right = true
      else if (land && safe) {
        held.right = true
        frame.pressed.up = true
      } else if (this.floorAt(this.x + 4, this.y - 1) !== null)
        held.right = true
      return true
    }
    // On a dry perch with the flood coming: wait it out (or take a raft that is waiting).
    const next = this.floorAt(this.x + 10, this.y - 2)
    if (onPerch && next !== null && next > perch && !this.tideAllows()) {
      if (docked >= 0) held.right = true
      return true
    }
    // Vault, rather than walk into, anything waiting below a drop or too low to throw at.
    const blocking = this.foes.some((f) => {
      const def = FOES[f.kind]
      if (def.flies || f.x < this.x || (def.rises && f.phase === 'rise'))
        return false
      const below = f.y > this.y + 8 && f.x - this.x < 48
      const low =
        (this.weapon === 'kunai' || this.weapon === 'kasa') &&
        Math.abs(f.y - this.y) < 4 &&
        Math.abs(f.y - def.cy - (this.y - 12)) >= def.hh &&
        f.x - this.x < 30
      return below || low
    })
    const vault = blocking ? this.planJump() : null
    if (vault && (!onPerch || vault.y <= perch || this.tideAllows())) {
      held.right = true
      frame.pressed.up = true
      return true
    }
    return false
  }

  /** Can the pilot wade from here to the next dry perch before the water closes over his head? */
  private tideAllows(): boolean {
    const tide = this.act.tide
    if (!tide) return true
    const perch = tide.high + BODY_H - 4
    // Dry stone ahead, or a jetty over a channel (the croc pool's high road).
    const refuge = [
      ...this.act.blocks.map((b) => ({ x: b.x, top: blockTop(b, GROUND_Y) })),
      ...this.act.ledges
        .filter((l) => !this.groundAt(l.x + l.w / 2))
        .map((l) => ({ x: l.x, top: l.y })),
    ]
      .filter((b) => b.x > this.x + 10 && b.top <= perch)
      .reduce((a, b) => Math.min(a, b.x), this.length)
    let dry = 0
    while (
      dry < tide.period &&
      tideAt(tide, this.actTick + dry).y >= GROUND_Y - BODY_H + 4
    )
      dry++
    return dry >= (refuge - this.x) / 0.9
  }

  /** Where a running jump right from here would land (static ground, movers in time, updrafts). */
  private planJump(
    direction: 1 | 0 | -1 = 1,
    from?: { x: number; y: number; tick: number },
    relic?: Secret,
  ): { x: number; y: number; mover: number | null; touched: boolean } | null {
    const water = this.waterY()
    const wading = !from && water !== null && this.y > water + 6
    let x = from?.x ?? this.x
    let y = from?.y ?? this.y
    const tick0 = from?.tick ?? this.actTick
    // On the way, does the jump pass through the relic (where collectSecret takes it)?
    let touched = false
    const touch = () => {
      if (
        relic &&
        Math.abs(x - relic.x) < 12 &&
        Math.abs(y - 14 - relic.y) < 13
      )
        touched = true
    }
    // A mover carries him one more step before the jump leaves it.
    if (!from && this.riding !== null && this.onGround) {
      const now = this.moverPos(this.riding, this.actTick + 1)
      const was = this.moverPos(this.riding, this.actTick)
      if (now && was) {
        x += now.x - was.x
        y += now.y - was.y
      }
    }
    let vy = wading ? JUMP_VY * 0.85 : JUMP_VY
    for (let t = 1; t < 160; t++) {
      const prevY = y
      vy += GRAVITY
      for (const u of this.act.updrafts ?? [])
        if (x > u.x && x < u.x + u.w && y > u.top)
          vy = Math.max(-3.4, vy - u.lift)
      let nx = x + direction * JUMP_VX
      for (const b of this.act.blocks) {
        const top = blockTop(b, GROUND_Y)
        const bottom = b.y !== undefined ? top + b.h : GROUND_Y + 40
        if (
          y > top + 1 &&
          y - BODY_H < bottom &&
          nx + BODY_HW > b.x &&
          nx - BODY_HW < b.x + b.w
        )
          nx =
            x < b.x + b.w / 2
              ? b.x - BODY_HW - 0.01
              : b.x + b.w + BODY_HW + 0.01
      }
      x = nx
      y += vy
      touch()
      if (vy >= 0) {
        let land: number | null = null
        let mover: number | null = null
        const take = (s: number, m: number | null = null) => {
          if (land === null || s < land) {
            land = s
            mover = m
          }
        }
        for (const l of this.act.ledges)
          if (x > l.x && x < l.x + l.w && prevY <= l.y && y >= l.y) take(l.y)
        ;(this.act.movers ?? []).forEach((m, i) => {
          const p = this.moverPos(i, tick0 + t)
          if (p && x > p.x && x < p.x + m.w && prevY <= p.y + 3 && y >= p.y)
            take(p.y, i)
        })
        for (const b of this.act.blocks) {
          const top = blockTop(b, GROUND_Y)
          if (x > b.x - 3 && x < b.x + b.w + 3 && prevY <= top && y >= top)
            take(top)
        }
        if (y >= GROUND_Y && prevY <= GROUND_Y && this.groundAt(x))
          take(GROUND_Y)
        if (land !== null) return { x, y: land, mover, touched }
      } else
        for (const b of this.act.blocks) {
          if (b.y === undefined) continue
          const bottom = b.y + b.h
          if (
            x > b.x - 3 &&
            x < b.x + b.w + 3 &&
            prevY - BODY_H >= bottom &&
            y - BODY_H < bottom
          ) {
            y = bottom + BODY_H
            vy = 0
          }
        }
      if (y > H + 20) return null
    }
    return null
  }

  /** Hop bullets and waves coming in low. */
  private hopIncoming(frame: InputFrame): boolean {
    if (!this.onGround) return false
    const incoming = this.bolts.find(
      (k) =>
        k.grav === 0 &&
        k.vx !== 0 &&
        Math.sign(k.vx) === Math.sign(this.x - k.x) &&
        Math.abs(k.x - this.x) < 26 + Math.abs(k.vx) * 6 &&
        k.y + k.hh > this.y - BODY_H &&
        k.y - k.hh < this.y,
    )
    if (!incoming) return false
    // A slow orb is still there when a hop straight up comes down: hop away from it, if there
    // is ground to land on.
    const back = incoming.x > this.x ? -1 : 1
    let dir: 1 | 0 | -1 =
      Math.abs(incoming.vx) < 2 &&
      this.groundAt(this.x + back * 60) &&
      this.groundAt(this.x + back * 76)
        ? back
        : 0
    // On a mover or at a gulf, a hop must still come down on something: a ferry keeps moving
    // under a hop straight up. Take the hit rather than jump into the drop.
    if (this.riding !== null || !this.groundAt(this.x)) {
      const options: Array<1 | 0 | -1> = [dir, 0, 1, -1]
      const safe = options.find((d) => {
        const land = this.planJump(d)
        return !!land && land.y <= this.y + 40
      })
      if (safe === undefined) return false
      dir = safe
    }
    frame.pressed.up = true
    if (dir < 0) frame.held.left = true
    else if (dir > 0) frame.held.right = true
    return true
  }

  /** Step out from under a harpy's dive (it strikes where he stood when it screeched). */
  private dodgeDives(frame: InputFrame): boolean {
    if (!this.onGround) return false
    const spots = this.foes
      .filter(
        (f) => f.kind === 'harpy' && (f.phase === 'dive' || f.phase === 'aim'),
      )
      .map((f) => {
        if (f.phase === 'aim' || f.vy <= 0) return f.x
        return f.x + f.vx * Math.max(0, (this.y - 10 - f.y) / f.vy)
      })
      .filter((x) => Math.abs(x - this.x) < 18)
    if (!spots.length) return false
    const away = spots.reduce((a, x) => a + x, 0) / spots.length
    // Away from the strike, unless that is off an edge or against an ambush's wall.
    const right = this.activeLock() ? this.camX + W - 6 : this.length
    const footing = (d: number) =>
      this.floorAt(this.x + d * 14, this.y - 1) !== null
    let dir = away > this.x ? -1 : 1
    if (!footing(dir) || (dir > 0 && this.x > right - 20)) dir = -dir
    if (!footing(dir)) return false
    if (dir > 0) frame.held.right = true
    else frame.held.left = true
    return true
  }

  /** Step out of a lightning column once its sky darkens (by the nearer side with footing). */
  private dodgeLightning(frame: InputFrame): boolean {
    if (!this.onGround) return false
    const h = (this.act.hazards ?? []).find(
      (h) =>
        h.kind === 'lightning' &&
        this.x > h.x - 2 &&
        this.x < h.x + h.w + 2 &&
        (hazardLive(h, this.actTick) ||
          lightningTell(h, this.actTick) !== null),
    )
    if (!h) return false
    const footing = (d: number) =>
      this.floorAt(this.x + d * 8, this.y - 1) !== null
    let dir = h.x + h.w - this.x <= this.x - h.x ? 1 : -1
    if (!footing(dir)) dir = -dir
    if (!footing(dir)) return false
    if (dir > 0) frame.held.right = true
    else frame.held.left = true
    return true
  }

  /** Step out from under anything falling on him. */
  private dodgeBolts(frame: InputFrame): boolean {
    if (!this.onGround) return false
    const landing = this.bolts
      .filter((b) => b.vy > 0 || b.grav > 0 || b.kind === 'pillar')
      .map((b) => {
        if (b.kind === 'pillar' || b.grav <= 0) return b.x
        const drop = b.y - (this.y - 10)
        const t =
          (-b.vy + Math.sqrt(Math.max(0, b.vy * b.vy - 2 * b.grav * drop))) /
          b.grav
        return b.x + b.vx * t
      })
      .filter((x) => Math.abs(x - this.x) < 12)
    if (!landing.length) return false
    const away = landing.reduce((a, x) => a + x, 0) / landing.length
    let dir = away > this.x ? -1 : 1
    // Not into a wall he cannot pass (an ambush's edge, the barred gate): the other way.
    const gate = this.exitOpen ? this.length + 40 : this.length - 12
    const right = this.activeLock() ? Math.min(gate, this.camX + W - 6) : gate
    if ((dir > 0 && this.x > right - 6) || (dir < 0 && this.x < this.camX + 12))
      dir = -dir
    if (dir < 0) frame.held.left = true
    else frame.held.right = true
    return true
  }

  /** Read the Marshal's tells; retain the acquired weapon and normal damage. */
  private pilotMarshal(frame: InputFrame, boss: Boss): InputFrame {
    const held = frame.held
    const distance = Math.abs(boss.x - this.x)
    const direction = Math.sign(boss.x - this.x) || this.facing
    const reach = {
      kunai: 135,
      shuriken: 105,
      kasa: 85,
      lantern: 48,
      katana: 26,
    }[this.weapon]
    const move = (dir: number) => {
      held.left = dir < 0
      held.right = dir > 0
    }
    const canShoot = this.throwCooldown === 0
    if (this.weapon === 'katana') return this.pilotMarshalIai(frame, boss)
    if (!this.onGround) {
      // Throw while jumping only when the attack can still meet his body.
      if (
        canShoot &&
        this.facing === direction &&
        distance < reach &&
        this.y > boss.y - 32 &&
        boss.mode !== 'cover'
      )
        frame.pressed.a = true
      return frame
    }

    // Clear the summoned deputies instead of letting them repeatedly shoot
    // into Zuzu's back during the reload window.
    const deputy = this.foes
      .filter(
        (foe) => foe.kind === 'gunslinger' && Math.abs(foe.x - this.x) < 115,
      )
      .sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0]
    if (this.dodgeBolts(frame) || this.hopIncoming(frame)) return frame
    if (deputy) {
      const dx = deputy.x - this.x
      const dir = Math.sign(dx) || this.facing
      if (dir !== this.facing || Math.abs(dx) > reach) move(dir)
      if (canShoot && Math.abs(dx) <= reach) frame.pressed.a = true
      return frame
    }

    // The low volley is best jumped near its first arrival. Do not jump the
    // high tell. The actual bolt policy above handles late shots.
    if (boss.mode === 'volley' && boss.n[1] === 0 && distance < 75) {
      frame.pressed.up = true
      if (distance < 38) move(-direction)
      return frame
    }
    if (boss.mode === 'cover') {
      // No damage is possible here. Establish a safe firing position.
      if (distance > reach) move(direction)
      else if (distance < 38) move(-direction)
      return frame
    }
    if (this.facing !== direction || distance > reach) move(direction)
    else if (distance < 32) move(-direction)
    if (
      canShoot &&
      distance <= reach &&
      ((!held.left && !held.right) || this.facing === direction)
    )
      frame.pressed.a = true
    return frame
  }

  private pilotMarshalIai(frame: InputFrame, boss: Boss): InputFrame {
    if (!this.onGround || this.lunge > 0) return frame
    const move = (dir: number) => {
      frame.held.left = dir < 0
      frame.held.right = dir > 0
    }
    if (this.dodgeBolts(frame)) return frame

    const deputy = this.foes
      .filter(
        (foe) => foe.kind === 'gunslinger' && Math.abs(foe.x - this.x) < 115,
      )
      .sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0]
    const target = deputy ?? boss
    const distance = Math.abs(target.x - this.x)
    const direction = Math.sign(target.x - this.x) || this.facing
    // The crescent reaches well beyond the body; starting a stroke at the
    // old 26px approach distance wastes the lunge and ends inside contact.
    const reach = IAI.ahead + IAI.hw + 10
    const retreat = 36
    const lowLane = boss.n[1] === 0
    if (
      lowLane &&
      Math.abs(boss.x - this.x) < 90 &&
      ((boss.mode === 'aim' && boss.timer <= 6) || boss.mode === 'volley')
    ) {
      if (this.hopIncoming(frame) || boss.mode === 'aim') {
        frame.pressed.up = true
        move(-Math.sign(boss.x - this.x) || -this.facing)
        return frame
      }
    }
    const exposed =
      !!deputy ||
      (boss.mode !== 'cover' &&
        (!lowLane ||
          (boss.mode !== 'volley' && (boss.mode !== 'aim' || boss.timer > 20))))
    if (
      exposed &&
      this.throwCooldown === 0 &&
      distance >= retreat &&
      distance <= reach
    ) {
      move(direction)
      frame.pressed.a = true
      return frame
    }
    if (this.hopIncoming(frame)) return frame
    if (distance < retreat) move(-direction)
    else if (distance > reach) move(direction)
    return frame
  }

  /**
   * The pilot's look ahead: play `plan` (walk `dir` for `ticks`, or jump that way, or cut) and
   * then stand, against every bolt now on the field (their own flight, arming and landing), the
   * boss's touch at its present pace and the foes' bodies, and say how many ticks until the first
   * hit lands (Infinity if none within `horizon`). Only reads the game; it never changes it.
   */
  private forecast(
    plan: {
      dir: 1 | 0 | -1
      ticks: number
      jump?: boolean
      cut?: boolean
      wait?: number
    },
    horizon = 60,
  ): number {
    let x = this.x
    let y = this.y
    let vx = 0
    let vy = this.vy
    let onGround = this.onGround
    let facing: number = this.facing
    let invuln = this.invuln
    let guard = this.guard
    let lunge = this.lunge
    const lo = this.camX + 6
    const hi = this.exitOpen ? this.length + 40 : this.length - 12
    const bolts = this.bolts.map((b) => {
      if (b.kind !== 'chain') return { ...b }
      // A reach laid down for one tick (a dragged bell, a homing orb) goes on the way it came.
      const x = b.x + b.vx
      const y = b.y + b.vy
      const was = this.pilotChains
        .filter((c) => c.hw === b.hw && c.hh === b.hh)
        .sort(
          (p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y),
        )[0]
      const close = was && Math.hypot(was.x - x, was.y - y) < 12
      const vx = close ? x - was.x : 0
      const vy = close ? y - was.y : 0
      return { ...b, x: x - vx, y: y - vy, vx, vy, life: close ? 24 : 9 }
    })
    const boss = this.boss
    const touch = boss ? bossDef(boss).contact?.(boss) : null
    const pace =
      boss && this.pilotBossX !== null
        ? Math.max(-4, Math.min(4, boss.x - this.pilotBossX))
        : 0
    // A dive's mark on the floor (her shadow, the crimson mark) is where the body comes down.
    const strike = boss ? this.bossStrikeX(boss) : []
    for (let t = 1; t <= horizon; t++) {
      if (invuln > 0) invuln--
      if (guard > 0) guard--
      if (onGround) {
        if (lunge > 0) {
          lunge--
          const floor = this.floorAt(x + facing * 10, y - 1)
          vx =
            floor !== null && Math.abs(floor - y) < 2
              ? facing * IAI.lungeSpeed
              : 0
        } else {
          const wait = plan.wait ?? 0
          const dir = t > wait && t <= wait + plan.ticks ? plan.dir : 0
          vx = dir * WALK
          if (dir !== 0) facing = dir
          if (plan.jump && t === wait + 1) {
            vy = JUMP_VY
            vx = plan.dir * JUMP_VX
          }
        }
      }
      const prevY = y
      vy += GRAVITY
      x = Math.max(lo, Math.min(hi, x + vx))
      y += vy
      onGround = false
      if (vy >= 0) {
        const floor = this.floorAt(x, prevY)
        if (floor !== null && prevY <= floor && y >= floor) {
          y = floor
          vy = 0
          onGround = true
        }
      }
      if (y > H + 20) return t
      if (plan.cut && t === 1) {
        lunge = IAI.lungeTicks
        guard = IAI.guard
      }
      const safe = invuln > 0 || guard > 0
      for (const b of bolts) {
        if (b.life <= 0) continue
        const prev = b.y
        stepBolt(b)
        if (
          !safe &&
          b.arm === 0 &&
          Math.abs(b.x - x) < b.hw + BODY_HW &&
          b.y + b.hh > y - BODY_H &&
          b.y - b.hh < y
        )
          return t
        if (b.grav > 0 && b.vy > 0) {
          const floor = this.floorAt(b.x, prev)
          if (floor !== null && b.y >= floor) b.life = 0
        }
        if (b.kind !== 'pillar' && this.blockedAt(b.x, b.y)) b.life = 0
      }
      if (safe) continue
      for (const z of strike)
        if (t >= z.from && Math.abs(z.x - x) < z.r) return t
      if (boss && touch) {
        const bx = Math.max(
          this.arenaL,
          Math.min(this.length, boss.x + pace * t),
        )
        if (
          Math.abs(bx - x) < touch.hw &&
          y > boss.y - touch.height + 4 &&
          y - BODY_H < boss.y
        )
          return t
      }
      for (const f of this.foes) {
        const def = FOES[f.kind]
        if (f.hp <= 0 || (def.rises && f.phase === 'rise')) continue
        const fx = f.x + f.vx * Math.min(t, 30)
        if (
          Math.abs(fx - x) < def.hw &&
          Math.abs(f.y - def.cy - (y - 11)) < def.hh + 6
        )
          return t
      }
    }
    return Infinity
  }

  /**
   * Where a diving boss's body will come down once its tell has marked the spot, and from about
   * which tick on it is low enough to strike there.
   */
  private bossStrikeX(b: Boss): Array<{ x: number; r: number; from: number }> {
    // The Matriarch's shadow: a 42-tick screech, then a 36-tick dive whose plunge is its end.
    if (b.id === 'matriarch' && (b.mode === 'screech' || b.mode === 'dive'))
      return [
        {
          x: b.n[1] ?? b.x,
          r: 16,
          from: Math.max(
            1,
            (b.mode === 'screech' ? b.timer + 36 : b.timer) - 22,
          ),
        },
      ]
    // The Abbess's crimson mark, once it has locked.
    if (
      b.id === 'abbess' &&
      ((b.mode === 'diveTell' && b.timer <= 14) || b.mode === 'dive')
    )
      return [
        {
          x: b.n[10] ?? b.x,
          r: 16,
          from: b.mode === 'diveTell' ? b.timer + 4 : 1,
        },
      ]
    // Her tolls: the bell slams where she hangs and its waves rise there, too close to hop.
    if (b.id === 'abbess' && (b.mode === 'tollTell' || b.mode === 'toll'))
      return [{ x: b.x, r: 34, from: 1 }]
    return []
  }

  /**
   * The later bosses (the Matriarch, the Heretic, the Abbess) are fought by reading the field:
   * each tick the pilot wants a spot at its weapon's reach (or a cut, or a jumping throw at a high
   * boss) and takes it only if the forecast says nothing lands; otherwise it takes whatever move
   * keeps him clear longest. Attacks only land while the boss is open (BossDef.immune).
   */
  private pilotBossRead(frame: InputFrame, b: Boss): InputFrame {
    const def = bossDef(b)
    const held = frame.held
    const open = !def.immune?.(b) && b.dying === 0
    const ranged = this.weapon !== 'katana'
    // A summoned guard close by is dealt with first.
    const guard = this.foes
      .filter((f) => {
        const fd = FOES[f.kind]
        return (
          f.hp > 0 &&
          !(fd.rises && f.phase === 'rise') &&
          Math.abs(f.x - this.x) < 90 &&
          Math.abs(f.y - fd.cy - (this.y - 12)) < fd.hh + 10
        )
      })
      .sort((p, q) => Math.abs(p.x - this.x) - Math.abs(q.x - this.x))[0]
    const tx = guard ? guard.x : b.x
    const distance = Math.abs(tx - this.x)
    const toward = (Math.sign(tx - this.x) || this.facing) as 1 | -1
    // A throw meets the boss's body at his chest height, or only from a jump when it is high.
    const shotY = this.y - 12
    const level = shotY > b.y - def.height && shotY < b.y + 2
    const high = !guard && b.y - 4 < shotY && !level
    const reach = {
      kunai: 150,
      shuriken: 100,
      kasa: 84,
      lantern: 70,
      katana: IAI.ahead + IAI.hw + 10,
    }[this.weapon]
    const want = {
      kunai: 84,
      shuriken: 70,
      kasa: 66,
      lantern: 50,
      katana: 48,
    }[this.weapon]
    if (!this.onGround) {
      // A jumping throw: let go as the shot lines up with the body.
      if (
        ranged &&
        (open || guard) &&
        this.throwCooldown === 0 &&
        this.facing === toward &&
        distance < reach &&
        shotY > b.y - def.height &&
        shotY < b.y
      )
        frame.pressed.a = true
      this.pilotRemember(b)
      return frame
    }
    type Plan = {
      dir: 1 | 0 | -1
      ticks: number
      jump?: boolean
      cut?: boolean
      wait?: number
    }
    const plans: Plan[] = []
    const strike = open || !!guard
    if (!ranged && strike && this.throwCooldown === 0 && this.lunge === 0) {
      // The cut: face it from crescent reach, outside its touch after the lunge.
      const touch = guard ? FOES[guard.kind].hw : (def.contact?.(b)?.hw ?? 0)
      const near = touch + BODY_HW + IAI.lungeTicks * IAI.lungeSpeed - 6
      if (distance <= reach && distance >= near) {
        if (this.facing === toward) plans.push({ dir: 0, ticks: 0, cut: true })
        // Turned away (backing off): one step round to face it, then the cut.
        else plans.push({ dir: toward, ticks: 1 })
      }
    }
    if (ranged && strike && high && distance < reach)
      plans.push(
        { dir: 0, ticks: 0, jump: true },
        { dir: toward, ticks: 0, jump: true },
      )
    let dir: 1 | 0 | -1 = 0
    // Open to the cut: close to crescent reach, not just to the waiting distance.
    const approach = strike && !ranged ? reach - 4 : want + 10
    if (distance > approach) dir = toward
    else if (distance < want - (ranged ? 18 : 12)) dir = -toward as 1 | -1
    else if (this.facing !== toward) dir = toward
    plans.push({ dir, ticks: dir === toward && distance <= approach ? 1 : 12 })
    plans.push(
      { dir: 0, ticks: 0 },
      { dir: -1, ticks: 14 },
      { dir: 1, ticks: 14 },
      { dir: -1, ticks: 40 },
      { dir: 1, ticks: 40 },
      { dir: 0, ticks: 0, jump: true },
      { dir: -1, ticks: 0, jump: true },
      { dir: 1, ticks: 0, jump: true },
    )
    // A wave is hopped as it arrives, not early: stand now and jump later.
    for (const wait of [4, 8, 12, 16, 20, 26])
      for (const dir of [0, -1, 1] as const)
        plans.push({ dir, ticks: 0, jump: true, wait })
    let pick = plans[0]!
    let best = -1
    for (const plan of plans) {
      const hit = this.forecast(plan)
      if (hit === Infinity) {
        pick = plan
        break
      }
      if (hit > best) {
        best = hit
        pick = plan
      }
    }
    if (pick.wait) pick = { dir: 0, ticks: 0 }
    held.left = pick.dir < 0
    held.right = pick.dir > 0
    if (pick.jump) frame.pressed.up = true
    const facing = pick.dir === 0 ? this.facing : pick.dir
    if (pick.cut) frame.pressed.a = true
    else if (
      ranged &&
      strike &&
      !pick.jump &&
      this.throwCooldown === 0 &&
      facing === toward &&
      distance < reach &&
      (level || !!guard || this.weapon === 'lantern')
    )
      frame.pressed.a = true
    this.pilotRemember(b)
    return frame
  }

  private pilotRemember(b: Boss) {
    this.pilotBossX = b.x
    this.pilotChains = this.bolts
      .filter((k) => k.kind === 'chain')
      .map((k) => ({ x: k.x + k.vx, y: k.y + k.vy, hw: k.hw, hh: k.hh }))
  }

  private pilotBoss(frame: InputFrame): InputFrame {
    const b = this.boss!
    if (b.id === 'marshal') return this.pilotMarshal(frame, b)
    if (b.id !== 'bull') return this.pilotBossRead(frame, b)
    const dx = b.x - this.x
    const dir = dx > 0 ? 1 : -1
    // Jump the Bull's charge (a committed jump, so take off early).
    const closing = Math.sign(b.vx) === -dir
    const charging = b.mode === 'charge' && closing && Math.abs(dx) < 80
    if (this.onGround && charging) {
      frame.pressed.up = true
      return frame
    }
    if (!this.onGround) return frame
    if (this.dodgeBolts(frame) || this.hopIncoming(frame)) return frame
    if (dir !== this.facing) {
      if (dir > 0) frame.held.right = true
      else frame.held.left = true
      return frame
    }
    // Fight from each weapon's reach: a lantern lob carries only so far.
    const want = {
      kunai: 80,
      shuriken: 90,
      kasa: 70,
      lantern: 48,
      katana: 26,
    }[this.weapon]
    if (
      this.throwCooldown === 0 &&
      (this.weapon !== 'katana' || Math.abs(dx) < 48)
    )
      frame.pressed.a = true
    if (Math.abs(dx) > want + 12) {
      if (dir > 0) frame.held.right = true
      else frame.held.left = true
    }
    return frame
  }

  // --- render -------------------------------------------------------------------

  private renderRoad(g: CanvasRenderingContext2D) {
    const map = BELL_ROAD.find((entry) =>
      entry.nodes.some((node) => node.id === this.roadNode),
    )
    if (!map) return
    const selected = map.nodes.find((node) => node.id === this.roadNode)!
    const completion = bellRoadCompletion(this.road, [...this.foundSecrets])
    g.fillStyle = '#111827'
    g.fillRect(0, 0, W, H)
    g.fillStyle = '#252f42'
    g.fillRect(8, 46, W - 16, 146)
    g.fillStyle = '#3f4658'
    for (let x = 12; x < W - 12; x += 18) {
      const y = 61 + ((x * 17 + map.world * 23) % 27)
      g.fillRect(x, y, 3, 3)
    }
    drawText(g, 'BELL ROAD', W / 2, 9, {
      align: 'center',
      scale: 2,
      color: '#f5c56b',
    })
    drawText(g, map.name, W / 2, 28, { align: 'center', color: '#dbeafe' })
    drawText(
      g,
      `ACTS ${completion.acts}/${ACTS.length}   ${completion.percent}% COMPLETE`,
      W / 2,
      38,
      { align: 'center', color: '#6fc9a1' },
    )
    const open = new Set(bellRoadGraph.openPaths(this.mapProgress))
    for (const path of map.paths) {
      const from = map.nodes.find((node) => node.id === path.from)
      const to = map.nodes.find((node) => node.id === path.to)
      if (
        !from ||
        ((path.unlock?.exit === 'secret' || path.requires) && !open.has(path))
      )
        continue
      g.strokeStyle = open.has(path) ? '#e6bd79' : '#566071'
      g.lineWidth = open.has(path) ? 3 : 1
      g.beginPath()
      g.moveTo(from.x, from.y)
      const tx = to?.x ?? (path.warp === 'up' ? from.x : W - 12)
      const ty = to?.y ?? (path.warp === 'up' ? 48 : from.y)
      const reveal = this.roadReveal.has(path)
        ? Math.min(1, (this.tick - this.roadRevealTick) / 36)
        : 1
      g.lineTo(from.x + (tx - from.x) * reveal, from.y + (ty - from.y) * reveal)
      g.stroke()
      if (path.warp === 'up')
        drawText(g, '↑', from.x, 48, { align: 'center', color: '#f5c56b' })
    }
    if (map.special) {
      drawText(g, 'DOWN TO ABBESS SHRINE', W / 2, 172, {
        align: 'center',
        color: '#f5c56b',
      })
    } else if (map.world > 1) {
      g.fillStyle = '#e6bd79'
      g.fillRect(12, map.nodes[0]!.y - 1, 16, 3)
      drawText(g, '<', 10, map.nodes[0]!.y - 13, { color: '#f5c56b' })
    }
    for (const node of map.nodes) {
      const reachable = bellRoadGraph.nodeReachable(node.id, this.mapProgress)
      const done = this.road.done.includes(node.id)
      if (optionalBellRoomForNode(node.id) && !reachable) continue
      g.fillStyle = !reachable ? '#485264' : done ? '#6fc9a1' : '#f5c56b'
      const size =
        node.kind === 'castle' || node.kind === 'special'
          ? 14
          : node.kind === 'bonus'
            ? 12
            : 10
      g.fillRect(node.x - size / 2, node.y - size / 2, size, size)
      g.fillStyle = '#111827'
      g.fillRect(
        node.x - size / 2 + 2,
        node.y - size / 2 + 2,
        size - 4,
        size - 4,
      )
      drawText(
        g,
        node.kind === 'start'
          ? 'ROAD'
          : node.kind === 'bonus'
            ? 'SHRINE'
            : node.kind === 'special'
              ? 'LANTERN'
              : node.stage!.toUpperCase(),
        node.x,
        node.y + 12,
        { align: 'center', color: reachable ? '#f5e3c2' : '#64748b' },
      )
      if (done) drawText(g, '+', node.x - 14, node.y - 8, { color: '#6fc9a1' })
      if (this.road.secretExits.includes(node.id))
        drawText(g, '*', node.x + 9, node.y - 8, { color: '#f5c56b' })
      if (node.id === selected.id) {
        g.strokeStyle = '#ffffff'
        g.lineWidth = 2
        g.strokeRect(node.x - 12, node.y - 12, 24, 24)
        drawZuzuPortrait(g, node.x - 9, node.y - 36, 18, 21, true)
      }
    }
    const act = ACTS.find((entry) => entry.id === selected.id)
    drawText(g, act?.actName ?? selected.name, W / 2, 194, {
      align: 'center',
      color: '#f5c56b',
    })
    const detail =
      selected.kind === 'start'
        ? 'FOLLOW THE ROAD'
        : this.road.done.includes(selected.id)
          ? 'CLEARED - A REVISIT'
          : selected.kind === 'bonus'
            ? 'A ENTER SECRET SHRINE'
            : selected.kind === 'special'
              ? 'A ENTER SECRET ROAD'
              : 'A ENTER ACT'
    const relicDetail = act?.secrets.length
      ? `  ${act.secrets.filter((s) => this.foundSecrets.has(s.id)).length}/${act.secrets.length} RELICS`
      : ''
    drawText(g, detail + relicDetail, W / 2, 206, {
      align: 'center',
      color: '#dbeafe',
    })
    drawText(g, 'ARROWS WALK  B RESUME  START WORLD', W / 2, 218, {
      align: 'center',
      color: '#6fc9a1',
    })
    drawText(
      g,
      `RELICS ${completion.relics}/${RELIC_COUNT}  EXITS ${completion.secrets}/${BELL_ROOMS.length}  SHRINES ${completion.shrines}/${BELL_ROOMS.length}`,
      W / 2,
      230,
      { align: 'center', color: '#dbeafe' },
    )
  }

  render(g: CanvasRenderingContext2D) {
    if (this.roadNode !== null) {
      this.renderRoad(g)
      return
    }
    const camX = Math.round(this.camX)
    const theme = this.act.theme
    const key = ART_KEY[theme]
    drawBackdrop(g, key, camX, this.tick, this.length)
    g.save()
    const camY = Math.round(this.camY)
    // Up a tower, the town fades behind the tower's own walls; up the pass, behind the canyon's.
    const climb = Math.min(1, -camY / 120)
    if (theme === 'stormpass') drawCliffFace(g, camX, camY, climb, this.tick)
    else drawTowerInterior(g, camX, camY, climb, this.tick)
    g.translate(-camX, -camY)
    for (const u of this.act.updrafts ?? []) {
      // Up a climb, wind that rises off a floor is drawn from that floor, not the ground line.
      const under = this.act.vertical
        ? this.floorsUnder(u.x, u.x + u.w, u.top, GROUND_Y)
        : []
      drawUpdraft(g, u, under.length ? Math.min(...under) : GROUND_Y, this.tick)
    }
    drawTerrain(g, this.terrain, camX, this.tick)
    for (const b of this.act.blocks)
      if (!isGrave(b) && b.x + b.w > camX - 8 && b.x < camX + W + 8)
        drawBlock(g, b, blockTop(b, GROUND_Y), theme)
    for (const h of this.act.hazards ?? []) {
      if (h.x + h.w < camX - 8 || h.x > camX + W + 8) continue
      if (h.kind === 'lightning') {
        drawLightning(
          g,
          h,
          camY,
          Math.min(GROUND_Y, camY + H),
          this.floorsUnder(h.x, h.x + h.w, camY, camY + H),
          {
            tell: lightningTell(h, this.actTick),
            since: this.actTick % h.period!,
            on: h.on!,
          },
          this.tick,
        )
        continue
      }
      const live = hazardLive(h, this.actTick)
      const warm =
        !live && !!h.period && h.period - (this.actTick % h.period) < 40
      drawHazard(g, h, GROUND_Y, live, warm, this.tick)
    }
    ;(this.act.movers ?? []).forEach((m, i) => {
      const p = this.moverPos(i, this.actTick) ?? { x: m.x, y: m.y }
      if (p.x + m.w < camX - 40 || p.x > camX + W + 40) return
      const rose = this.risen.get(i)
      const f = this.ferries[i]
      drawMover(g, m, p.x, p.y, theme, this.tick, {
        rise: rose === undefined ? 0 : Math.min(1, (this.actTick - rose) / 40),
        face: f?.side === 1 ? -1 : 1,
        swimming: !!f && f.left !== null && this.actTick - f.left > FERRY_WAIT,
      })
    })
    const cage = this.act.captive
    if (cage && cage.x > camX - 30 && cage.x < camX + W + 30)
      drawCage(
        g,
        cage.x,
        cage.y,
        this.rescued.has(cage.id)
          ? 'empty'
          : this.unlocked.has(cage.id)
            ? 'open'
            : 'locked',
        this.tick,
        camY,
      )
    this.atFloor(g, this.length + 30, () =>
      drawGate(g, key, this.length, this.tick, !this.exitOpen),
    )
    if (this.act.exitRelic && !this.exitOpen && this.x > this.length - 240)
      drawText(g, 'FIND THE ROOM KEY', this.length - 68, 152, {
        align: 'center',
        color: '#f5c56b',
      })
    for (const c of this.act.checkpoints)
      if (c > 40)
        this.atFloor(g, c, () =>
          drawCheckpoint(g, key, c, this.checkpoint >= c, this.tick),
        )
    for (const c of this.crates) if (!c.open) drawCrate(g, c.x, GROUND_Y)
    for (const s of this.act.secrets) {
      if (!this.foundSecrets.has(s.id)) drawSecret(g, s.x, s.y, this.tick)
      else if (
        this.mapEnabled &&
        shrineForSource(this.act.id)?.relic === s.id
      ) {
        g.fillStyle = '#162235'
        g.fillRect(s.x - 9, s.y - 12, 18, 26)
        g.strokeStyle = '#f5c56b'
        g.strokeRect(s.x - 9, s.y - 12, 18, 26)
        drawText(g, 'UP', s.x, s.y - 22, { align: 'center', color: '#f5c56b' })
      }
    }
    for (const p of this.pickups) drawPickup(g, p, this.tick)
    for (const f of this.foes) this.renderFoe(g, f)
    if (this.boss) this.renderBoss(g, this.boss)
    for (const b of this.bolts) drawBolt(g, b, this.tick)
    for (const fire of this.fires)
      drawFire(g, { x: fire.x, life: fire.life }, fire.y, this.tick)
    for (const k of this.shots)
      drawShot(g, { ...k, face: Math.sign(k.vx) || this.facing }, this.tick)
    for (const f of this.flying) {
      drawFlyingPoncho(g, f.x, f.y + 6, f.spin)
      drawFlyingKasa(g, f.x, f.y, f.spin)
    }
    if (this.dead === 0 && !this.over) this.renderZuzu(g)
    else if (this.dead > 0) this.renderFallen(g)
    if (this.act.tide) {
      const t = tideAt(this.act.tide, this.actTick)
      drawWater(g, camX, t.y, t.warning, this.tick)
    }
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, p.life / 30)
      g.fillStyle = p.color
      g.fillRect(p.x - 1, p.y - 1, 2, 2)
    }
    g.globalAlpha = 1
    for (const f of this.floaters)
      drawText(g, f.text, f.x, f.y, { align: 'center', color: '#fde68a' })
    g.restore()
    // A strike in view flashes the whole sky for a moment.
    const flash = (this.act.hazards ?? []).reduce((a, h) => {
      if (h.kind !== 'lightning' || h.x + h.w < camX || h.x > camX + W) return a
      const since = this.actTick % h.period!
      return since < 4 ? Math.max(a, 0.16 * (1 - since / 4)) : a
    }, 0)
    if (flash > 0 && this.dead === 0) {
      g.fillStyle = `rgba(220, 228, 255, ${flash})`
      g.fillRect(0, 0, W, H)
    }
    // The low foreground strip belongs to the ground line: it fades away as the view climbs.
    if (camY > -40) {
      g.globalAlpha = 1 + camY / 40
      drawForeground(g, key, camX, this.tick, this.act.ground)
      g.globalAlpha = 1
    }
    this.renderHud(g)
    if (this.card) drawCard(g, this.card)
  }

  /** The tops of the floors (ground, ledges, blocks) under any of x0..x1 that lie between y0 and y1. */
  private floorsUnder(x0: number, x1: number, y0: number, y1: number) {
    const cx = (x0 + x1) / 2
    const tops = [
      ...this.act.ledges
        .filter((l) => l.x < x1 && l.x + l.w > x0)
        .map((l) => l.y),
      ...this.act.blocks
        .filter((b) => b.x < x1 && b.x + b.w > x0)
        .map((b) => blockTop(b, GROUND_Y)),
      ...(this.groundAt(cx) ? [GROUND_Y] : []),
    ]
    return tops.filter((y) => y >= y0 && y <= y1)
  }

  /** Draw ground-line art (a gate, a checkpoint lantern) standing on whatever floor is at x. */
  private atFloor(g: CanvasRenderingContext2D, x: number, draw: () => void) {
    const floor = this.standAt(x)
    g.save()
    g.translate(0, floor - GROUND_Y)
    draw()
    g.restore()
  }

  private renderFoe(g: CanvasRenderingContext2D, f: Foe) {
    // The slice's three always turn to Zuzu; the campaign roster faces the way its behaviour set.
    const slice = f.kind === 'spirit' || f.kind === 'crow' || f.kind === 'hyena'
    drawFoe(
      g,
      {
        ...f,
        carrying: !!f.carrying,
        face: slice ? Math.sign(this.x - f.x) || -1 : f.face,
      },
      this.tick,
    )
  }

  private renderBoss(g: CanvasRenderingContext2D, b: Boss) {
    const face = Math.sign(this.x - b.x) || -1
    const draw = BOSSES[b.id]?.draw
    if (draw) {
      draw(g, b, this.tick, face)
      return
    }
    if (b.id === 'devil' || b.id === 'bull') {
      const mode =
        b.id === 'devil'
          ? 'drift'
          : b.mode === 'charge' || b.mode === 'stunned'
            ? b.mode
            : 'paw'
      drawBoss(g, { ...b, kind: b.id, mode, face }, this.tick)
      return
    }
    const def = bossDef(b)
    drawStandInBoss(
      g,
      { ...b, hw: def.hw, height: def.height, face },
      BOSS_COLOR[b.id] ?? '#e7e5e4',
      this.tick,
    )
  }

  private renderZuzu(g: CanvasRenderingContext2D) {
    if (this.invuln > 0 && Math.floor(this.tick / 4) % 2) return
    const cut = this.weapon === 'katana'
    const action =
      this.throwPose > 0
        ? cut
          ? 'cut'
          : 'throw'
        : !this.onGround
          ? this.vy < 0
            ? 'jump'
            : 'fall'
          : this.vx !== 0
            ? 'walk'
            : 'idle'
    drawZuzu(g, {
      x: this.x,
      y: this.y,
      facing: this.facing,
      poncho: this.poncho,
      action,
      walkPhase: this.walkPhase,
      tick: this.tick,
      progress:
        this.throwPose > 0 ? 1 - this.throwPose / (cut ? 12 : 8) : undefined,
      airborne: !this.onGround,
    })
  }

  private renderFallen(g: CanvasRenderingContext2D) {
    if (this.y > GROUND_Y + 4) return
    drawZuzuFallen(
      g,
      this.x,
      Math.min(this.y, GROUND_Y),
      DEATH_TICKS - this.dead,
      this.poncho,
    )
  }

  private renderHud(g: CanvasRenderingContext2D) {
    const spec = WEAPONS[this.weapon]
    const b = this.boss && this.boss.dying === 0 ? this.boss : null
    drawHud(
      g,
      {
        score: this.score,
        hiScore: Math.max(this.hiScore, this.score),
        lives: this.lives,
        hits: hitsFor(this.poncho, this.dead > 0 || this.over),
        invuln: this.invuln,
        weapon: this.weapon,
        weaponLabel: spec.label,
        shotsMax: spec.max,
        shotsOut: this.shots.filter((k) => k.weapon === this.weapon).length,
        cadence: Math.max(
          0,
          Math.min(1, 1 - this.throwCooldown / spec.cooldown),
        ),
        trail: this.act.stage,
        stageName: this.act.stageName,
        seconds: Math.ceil(this.timer / 60),
        progress: Math.max(0, Math.min(1, this.x / this.length)),
        relics: this.foundSecrets.size,
        relicsMax: RELIC_COUNT,
        boss: b && {
          name: bossDef(b).name,
          hp: Math.max(0, b.hp),
          maxHp: b.maxHp,
          flash: b.flash,
        },
        tick: this.tick,
      },
      (h, x, y, w, ht) => drawZuzuPortrait(h, x, y, w, ht, this.poncho),
      (h, weapon, x, y) => drawWeaponIcon(h, weapon as Weapon, x, y, 12),
    )
    if (this.banner !== this.bannerSeen) {
      this.bannerSeen = this.banner
      this.bannerFrom = this.tick
    }
    if (this.banner)
      drawBanner(
        g,
        this.banner.text,
        this.banner.sub,
        this.tick - this.bannerFrom,
      )
  }
}

/** Every captive's id (a rescue is saved with the relics but is not one). */
const CAPTIVE_IDS = new Set(
  ACTS.flatMap((a) => (a.captive ? [a.captive.id] : [])),
)

/** The relics among a save's ids. */
function relicsIn(ids: string[]): string[] {
  return ids.filter((id) => !CAPTIVE_IDS.has(id))
}

function bossDef(b: Boss): BossDef {
  return BOSSES[b.id] ?? BOSSES.devil!
}

/** The slice's terrain draws 12x16 graves itself; every other block is drawn by worldArt. */
function isGrave(b: Act['blocks'][number]) {
  return b.look === 'grave' && b.w === 12 && b.h === 16 && b.y === undefined
}

function terrainOf(act: Act): TerrainStage {
  return {
    key: ART_KEY[act.theme],
    ground: act.ground,
    boardwalks: act.ledges,
    tombstones: act.blocks.filter(isGrave).map((b) => b.x + 6),
  }
}

const zuzuGhostTrail: ArcadeGameModule = {
  create: (options) => new ZuzuGhostTrail(options),
}

export const create = zuzuGhostTrail.create
export default zuzuGhostTrail
