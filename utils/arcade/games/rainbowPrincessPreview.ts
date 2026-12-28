import type {
  ArcadeComms,
  ArcadeDifficulty,
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  ArcadeReadoutRow,
  InputFrame,
} from '../types'
import type { MusicLoop } from '../sound'
import { ARCADE_DIFFICULTIES } from '../types'
import {
  PINKWAKE,
  SPIRE,
  pinkwakeDialogue,
  PINKWAKE_GUARDIAN,
  PINKWAKE_SECTIONS,
  PINKWAKE_WAVES,
  PINKWAKE_WAVE_SIZES,
  pinkwakeScene,
  pinkwakeSpawns,
  pinkwakeSpires,
  pinkwakeStage,
  type PinkwakeEnemy,
  type PinkwakeSceneId,
} from './rainbowPinkwake'
import {
  BOSS_MAX_HP,
  BOSS_TELEGRAPH_FRAMES,
  bossTelegraph,
  createPinkwakeBoss,
  rainbowBossHp,
  stepPinkwakeBoss,
  type PinkwakeBoss,
} from './rainbowPinkwakeBoss'
import {
  addCoopSeats,
  availableCoopTargets,
  coopEnemyHealth,
  haloRevive,
} from './rainbowLocalCoop'
import { enemyBulletContact } from './rainbowHitGeometry'
import {
  drawRainbowBossSprite,
  drawRainbowCommsPortrait,
  drawRainbowEndingPlate,
  drawRainbowEnemySprite,
  drawRainbowFlagshipSprite,
  drawRainbowGuardianSprite,
  drawRainbowRouteObjectSprite,
  drawRainbowPickupSprite,
  drawRainbowShipSprite,
  drawRainbowStageCard,
  drawRainbowStageStrip,
  drawRainbowHazardSprite,
  drawRainbowSuperCutin,
  loadRainbowLook,
  rainbowActStage,
  rainbowLook,
  setRainbowAnimationClock,
} from './rainbowGameArt'
import { drawFeverSky, drawFeverTrail } from './rainbowFeverDream'
import {
  applyRainbowSwimMotion,
  rainbowHitFlinch,
  rainbowBossRecoil,
  rainbowBossWindup,
  rainbowShipJolt,
  rainbowBarrelRoll,
  rainbowPickupBob,
  rainbowShipHover,
  rainbowShipPose,
  rainbowCraftWindup,
  rainbowCurrentCrackle,
  rainbowSignalPulse,
  stackRainbowBossPose,
} from './rainbowSwimMotion'
import { drawRainbowBossBloom } from './rainbowBossBloom'
import {
  drawRainbowDistantParallax,
  drawRainbowPaintedSky,
} from './rainbowPaintedParallax'
import { RAINBOW_PILOTS, RAINBOW_KITTY_POWER } from './rainbowPilots'
import { rainbowPartyMask } from './rainbowPartyComms'
import {
  RAINBOW_CONTRAST_PELLET,
  RAINBOW_DEFAULT_PELLET,
  rainbowCommsLine,
} from './rainbowComms'
import { rainbowShipFilter } from './rainbowLivery'
import {
  rainbowRouteStinger,
  type RainbowRouteFlags,
} from './rainbowRouteBeats'
import {
  RAINBOW_HIT_CARD_FRAMES,
  drawRainbowEnemyFrame,
  drawRainbowEndingMotion,
  rainbowEndingPlateName,
  drawRainbowInterlude,
  drawRainbowPose,
} from './rainbowAnimation'
import {
  drawRainbowDetourPlanes,
  type RainbowDetour,
} from './rainbowDetourPlanes'
import { rainbowEndingMemoryIds } from './rainbowEndingArchive'
import { rainbowArcSeat, rainbowPilotArcBeat } from './rainbowPilotArcs'
import { ACT_TERRAIN_PALETTE, actCallout, actTerrain } from './rainbowActBeats'
import type { ActBeatAct } from './rainbowActBeats'
import {
  MOONJELLY,
  moonjellyDialogue,
  MOONJELLY_GUARDIAN,
  MOONJELLY_SECTIONS,
  MOONJELLY_WAVES,
  MOONJELLY_WAVE_SIZES,
  moonjellyScene,
  moonjellySpawns,
  moonjellyStage,
  type MoonjellyEnemy,
} from './rainbowMoonjelly'
import { RAINBOW_LANES, laneY } from './rainbowFormations'
import { rainbowVariationSeed, rainbowVariedY } from './rainbowWaveVariation'
import {
  KELP_CHOIR,
  NURSERY,
  NURSERY_GUARDIAN,
  NURSERY_FLIGHT,
  NURSERY_FLIGHT_SECTIONS,
  NURSERY_TALKS,
  NURSERY_WAVES,
  NURSERY_WAVE_SIZES,
  choirFreed,
  choirPodAvailable,
  choirPodX,
  nurseryDetourFor,
  nurseryFlightCheckpointValid,
  nurseryFlightPhase,
  nurseryGuardianWindow,
  nurserySpawns,
  rescueChoirPod,
} from './rainbowLanternNursery'
import {
  TRENCH,
  TRENCH_ALL_WAVES,
  TRENCH_FORK,
  TRENCH_GUARDIAN,
  TRENCH_SECTIONS,
  TRENCH_WAVE_SIZES,
  trenchDialogue,
  trenchRouteFor,
  trenchScene,
  trenchSections,
  trenchSpawns,
  trenchStage,
  type TrenchEnemy,
  type TrenchRoute,
  type TrenchSceneId,
} from './rainbowTrench'
import {
  ROSEFIN,
  ROSEFIN_ESCORT,
  ROSEFIN_GUARDIAN,
  ROSEFIN_SECTIONS,
  ROSEFIN_WAVES,
  ROSEFIN_WAVE_SIZES,
  rosefinDialogue,
  rosefinScene,
  rosefinSpawns,
  rosefinSpeed,
  rosefinStage,
  type RosefinEnemy,
  type RosefinSceneId,
} from './rainbowRosefin'
import {
  COMET,
  COMET_GUARDIAN,
  COMET_SECTIONS,
  COMET_TALKS,
  COMET_WAVES,
  COMET_WAVE_SIZES,
  cometCadetAvailable,
  cometCadetX,
  cometCheckpointValid,
  cometDetourFor,
  cometFullWing,
  cometPhase,
  cometSpawns,
  cometSpeed,
  rescueCometCadet,
} from './rainbowCoralComet'
import {
  DELPHION,
  DELPHION_MAX_HP,
  createDelphionBoss,
  delphionCore,
  delphionExposed,
  delphionLeapLanes,
  delphionTwins,
  delphionWarning,
  delphionWarningFrames,
  stepDelphionBoss,
  type DelphionBoss,
} from './rainbowDelphion'
import {
  WRECK,
  WRECK_ALL_WAVES,
  WRECK_FORK,
  WRECK_GUARDIAN,
  WRECK_SECTIONS,
  WRECK_WAVE_SIZES,
  wreckDialogue,
  wreckPodFrames,
  wreckRouteFor,
  wreckScene,
  wreckSpawns,
  wreckStage,
  type WreckEnemy,
  type WreckRoute,
  type WreckSceneId,
} from './rainbowWreckyard'
import { armorySirenAllowsWave, armorySirenWindow } from './rainbowArmorySiren'
import { pearlWardenAllowsWave, pearlWardenWindow } from './rainbowPearlWarden'
import {
  SAWTOOTH,
  SAWTOOTH_MAX_HP,
  createSawtoothBoss,
  sawtoothChargeWarning,
  sawtoothExposed,
  sawtoothJaw,
  sawtoothWarning,
  sawtoothWarningFrames,
  stepSawtoothBoss,
  type SawtoothBoss,
} from './rainbowSawtooth'
import {
  CROWN_REEF,
  CROWN_REEF_ALL_WAVES,
  CROWN_REEF_FORK,
  CROWN_REEF_GUARDIAN,
  CROWN_REEF_PYLONS,
  CROWN_REEF_SECTIONS,
  CROWN_REEF_WAVE_SIZES,
  reefDialogue,
  reefRouteFor,
  reefScene,
  reefSpawns,
  reefStage,
  type ReefEnemy,
  type ReefRoute,
  type ReefSceneId,
} from './rainbowCrownReef'
import {
  LANTERN_RAY,
  LANTERN_RAY_MAX_HP,
  createLanternRayBoss,
  lanternRayBeacon,
  lanternRayExposed,
  lanternRayNurseries,
  lanternRayWarning,
  lanternRayWarningFrames,
  stepLanternRayBoss,
  type LanternRayBoss,
} from './rainbowLanternRay'
import {
  GLASS,
  GLASS_GUARDIAN,
  GLASS_NAVIGATOR,
  GLASS_SECTIONS,
  GLASS_WAVES,
  GLASS_WAVE_SIZES,
  glassDialogue,
  glassNavigatorY,
  glassScene,
  glassSpawns,
  glassStage,
  type GlassEnemy,
  type GlassSceneId,
} from './rainbowGlassCurrent'
import {
  LIGHTHOUSE,
  LIGHTHOUSE_GUARDIAN,
  LIGHTHOUSE_LAMPS,
  LIGHTHOUSE_SECTIONS,
  LIGHTHOUSE_TALKS,
  LIGHTHOUSE_WAVES,
  lighthouseCheckpointValid,
  lighthouseCollectibleLamp,
  LIGHTHOUSE_WAVE_SIZES,
  lighthouseDetourFor,
  lighthouseMedalEarned,
  lighthouseRouteUnlocked,
  lighthouseSpawns,
  lighthouseStage,
  lightLighthouseLamp,
} from './rainbowSunkenLighthouse'
import {
  MIRROR_SHOAL,
  SHOAL_GUARDIAN,
  SHOAL_SECTIONS,
  SHOAL_TALKS,
  SHOAL_WAVES,
  SHOAL_WAVE_SIZES,
  mirrorShoalCheckpointValid,
  mirrorShoalDetourFor,
  mirrorShoalMedalEarned,
  mirrorShoalRouteUnlocked,
  mirrorShoalSpawns,
  mirrorShoalStage,
} from './rainbowMirrorShoal'
import {
  GLASS_EEL,
  GLASS_EEL_MAX_HP,
  createGlassEelBoss,
  glassEelExposed,
  glassEelWarning,
  glassEelWarningFrames,
  stepGlassEelBoss,
  type GlassEelBoss,
} from './rainbowGlassEel'
import {
  PALACE,
  PALACE_CAPTIVE,
  PALACE_CAPTIVES,
  PALACE_GUARDIAN,
  PALACE_SECTIONS,
  PALACE_WAVES,
  PALACE_WAVE_SIZES,
  palaceAllies,
  palaceDialogue,
  palaceScene,
  palaceSpawns,
  palaceStage,
  type PalaceEnemy,
  type PalaceFlags,
  type PalaceSceneId,
} from './rainbowEclipsePalace'
import {
  PRISM_LEVIATHAN,
  PRISM_LEVIATHAN_MAX_HP,
  createPrismLeviathanBoss,
  prismLeviathanExposed,
  prismLeviathanGem,
  prismLeviathanLocks,
  prismLeviathanTidal,
  prismLeviathanWarning,
  prismLeviathanWarningFrames,
  stepPrismLeviathanBoss,
  type PrismLeviathanBoss,
} from './rainbowPrismLeviathan'
import {
  ECLIPSE_CROWN,
  ECLIPSE_CROWN_MAX_HP,
  ECLIPSE_ESCAPE,
  CROWN_PLEA,
  createEclipseCrownBoss,
  eclipseCrownSpokes,
  eclipseCrownWarning,
  eclipseEscapeGapY,
  eclipseEscapeWall,
  stepEclipseCrownBoss,
  type EclipseCrownBoss,
} from './rainbowEclipseCrown'
import {
  FINALE,
  FINALE_LANES,
  FINALE_SECTIONS,
  finaleChoiceFor,
  finaleCredits,
  finaleDialogue,
  finaleEndingCaption,
  finaleEndingFrames,
  finaleEndingSkip,
  finaleEndingTitle,
  finaleRescues,
  finaleScene,
  finaleStage,
  finaleTurnLines,
  type FinaleChoice,
  type FinaleFlags,
  type FinaleSceneId,
} from './rainbowEclipseFinale'
import {
  CLAWBURST_MAX_HP,
  clawburstExposed,
  clawburstWarning,
  clawburstWarningFrames,
  createClawburstBoss,
  stepClawburstBoss,
  type ClawburstBoss,
} from './rainbowClawburst'
import {
  createRainbowGuardian,
  RAINBOW_GUARDIAN,
  rainbowGuardianGone,
  rainbowGuardianMarksLanes,
  rainbowGuardianWarning,
  stepRainbowGuardian,
  type RainbowGuardian,
  type RainbowGuardianSection,
} from './rainbowGuardian'
import {
  actCheckpoints,
  checkpointLabel,
  continueSeconds,
  RAINBOW_CONTINUE,
  resumeTick,
  type RainbowCheckpoint,
} from './rainbowCheckpoints'
import {
  RAINBOW_DIFFICULTY_NAMES,
  RAINBOW_FOCUS,
  RAINBOW_EVADE,
  RAINBOW_LOADOUTS,
  RAINBOW_SPECIAL,
  RAINBOW_MASTERY,
  rainbowMedal,
  readRainbowSave,
} from './rainbowLoadouts'
import {
  rainbowContinueLine,
  RAINBOW_FAILURE,
  failureLines,
} from './rainbowFailure'
import { rainbowMusicFor } from './rainbowScore'
import type { RainbowMedal, RainbowSave } from './rainbowLoadouts'
import { isRainbowFeat, rainbowMedalFeats } from './rainbowAchievements'
import { partsComplete } from '../mastery'
import {
  RAINBOW_ALLEGIANCE_LABEL,
  RAINBOW_TURN,
  RAINBOW_TURN_REVEAL_FRAMES,
  allegianceFor,
  rainbowTurnLines,
  type RainbowAllegiance,
} from './rainbowAllegiance'
import {
  REBEL_ROAD,
  REBEL_TRUCE_ALPHA,
  drawMotherlandDrone,
  drawTruceHeart,
  drawMotherlandFlagship,
  rebelEscortSpawns,
  rebelTruce,
  type MotherlandEnemy,
} from './rainbowRebelRoad'
import {
  RAINBOW_BOSS_LOOKS,
  RAINBOW_CRAFT_LOOKS,
  RAINBOW_GUARDIAN_LOOK,
  RAINBOW_SHOT_HALO_RADIUS,
  drawRainbowHeart,
  drawRainbowShot,
  drawRainbowStarShot,
  rainbowBurstLook,
  type RainbowShotLook,
} from './rainbowShotLooks'
import {
  AURELIA_MAX_HP,
  createMoonjellyBoss,
  moonjellyBossWarning,
  MOONJELLY_WARNING_FRAMES,
  stepMoonjellyBoss,
  type MoonjellyBoss,
} from './rainbowMoonjellyBoss'
import {
  RAINBOW_SEAT_TAG_RADIUS,
  RAINBOW_SUPER_CAPTION,
  rainbowHudBarLayout,
  rainbowShipLabels,
  rainbowShownPopups,
  stepRainbowPopups,
  type RainbowPopup,
} from './rainbowHudLayout'

const W = 480
const H = 270
const ARMORY_SIREN_WINDOW = armorySirenWindow(
  WRECK_FORK.decideAt,
  WRECK_FORK.rejoinAt,
)
const PEARL_WARDEN_WINDOW = pearlWardenWindow(
  CROWN_REEF_FORK.decideAt,
  CROWN_REEF_FORK.rejoinAt,
)
/** Silas's second playtest (2026-10-19): "ship should move faster" (2.6 before it). */
export const RAINBOW_SHIP_SPEED = 3.4
const SPEED = RAINBOW_SHIP_SPEED
const FOCUS_SPEED = SPEED * 0.55
const CORE_RADIUS = 4
export { rainbowHudStatusSlot } from './rainbowHudLayout'
/** B released within this many frames is a tap: the super. Held longer, B is focus (gameplay critic D1). */
export const SUPER_TAP_FRAMES = 12
/** Charge each kill refunds (an urchin twice this); grazing is the main source (gameplay critic D2). */
export const SUPER_REFUND = 4
const GRAZE_RADIUS = 15
const PILOT_COLORS = ['#ffd2ef', '#b8f8ff', '#ffe99f', '#b9a9ff'] as const
const SHIP_NAMES = ['PETAL', 'PRISM', 'HALO', 'COMET'] as const
const BURST_FRAMES = 42
const CUTIN_FADE_FRAMES = 10
const POPUP_FRAMES = 50
/** Frames before the continue/new menu takes an A press. */
const RESUME_MENU_GRACE = 20
/**
 * Frames between unfocused volleys, by pilot. Petal Wing (the default ship) and Halo Fin once shared Prism's 11
 * with half its damage, so a new solo pilot flew the weakest gun (gameplay critic r2 G3).
 */
const HALO_FIRE_FRAMES = 7
export const UNFOCUSED_FIRE_FRAMES: readonly number[] = [
  6,
  11,
  HALO_FIRE_FRAMES,
  7,
]
/**
 * Act I after Silas's first playtest: tougher craft (urchins take a real beating), and craft that keep
 * firing while they cross the screen, every this many frames at Pilot (slower for a Cadet, faster for an Ace).
 */
const ACT_ONE_HEALTH: Record<string, number> = {
  picket: 3,
  spiral: 4,
  anchor: 5,
  urchin: 9,
  diver: 3,
  mortar: 8,
}
const ACT_ONE_RELOAD: Record<string, number> = {
  picket: 150,
  spiral: 170,
  urchin: 140,
}
/**
 * The later Acts' recut (t-023): their plain craft keep firing too. Craft with their own rhythm (a clawstrike's
 * marked bolt, the turrets, eels and the rest) keep it.
 */
const LATER_RELOAD: Record<string, number> = {
  lantern: 260,
  relay: 300,
  skimmer: 280,
  pistol: 360,
  angler: 340,
  skate: 260,
  spiral: 260,
}
/** A diver cruises in, locks the nearest pilot's lane this far from the right edge, then swoops along it. */
const DIVER = { lockFrom: 130, cruise: 1.5, swoop: 3.2, steer: 1.6 } as const
/** Frames a hurt craft flashes white. */
const HIT_FLASH_FRAMES = 6
/** A guardian beaten early hands the Act on this many frames before its section would have ended. */
const GUARDIAN_SKIP_LEAD = 240
/** Frames of credits before A skips the rest to THE END (t-012). */
const CREDITS_SKIP_GRACE = 60
/** U12 Recovery Cache: how long a dropped power level waits (4 s), and how far ahead of the pilot it falls. */
export const RECOVERY_CACHE = { frames: 240, ahead: 36, reach: 18 } as const
const INTRO_FRAMES = 160
const STRIP_HEIGHT = 50
const STRIP_SPEED = 0.55
const ACT_ONE_CHECKPOINTS = actCheckpoints(
  PINKWAKE_SECTIONS,
  PINKWAKE.bossStarts,
)
const ACT_TWO_CHECKPOINTS = actCheckpoints(
  MOONJELLY_SECTIONS,
  MOONJELLY.bossStarts,
)
const ACT_THREE_CHECKPOINTS = actCheckpoints(TRENCH_SECTIONS, TRENCH.bossStarts)
const ACT_NUMERALS = [
  'ACT I',
  'ACT II',
  'ACT III',
  'ACT IV',
  'ACT V',
  'ACT VI',
  'ACT VII',
  'ACT VIII',
  'FINALE',
] as const
const ACT_SEVEN_CHECKPOINTS = actCheckpoints(GLASS_SECTIONS, GLASS.bossStarts)
const ACT_EIGHT_CHECKPOINTS = actCheckpoints(PALACE_SECTIONS, PALACE.bossStarts)
const FINALE_CHECKPOINTS = actCheckpoints(FINALE_SECTIONS, FINALE.bossStarts)
/** The co-pilot's face on a Princess Kitty Power banner (t-039): ears, glossy eyes, a pink nose and whiskers. */
function drawKittyFace(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
) {
  g.save()
  g.translate(x, y)
  g.fillStyle = color
  g.strokeStyle = '#2a1450'
  g.lineWidth = 1.5
  g.beginPath()
  g.moveTo(-13, -4)
  g.lineTo(-10, -18)
  g.lineTo(-3, -11)
  g.lineTo(3, -11)
  g.lineTo(10, -18)
  g.lineTo(13, -4)
  g.quadraticCurveTo(14, 12, 0, 13)
  g.quadraticCurveTo(-14, 12, -13, -4)
  g.fill()
  g.stroke()
  g.fillStyle = '#2a1450'
  for (const side of [-1, 1]) {
    g.beginPath()
    g.ellipse(side * 5, -1, 2.6, 3.4, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = '#ffffff'
  for (const side of [-1, 1]) g.fillRect(side * 5 - 1.5, -3.5, 1.5, 1.5)
  g.fillStyle = '#ff9fd8'
  g.beginPath()
  g.moveTo(-2, 4)
  g.lineTo(2, 4)
  g.lineTo(0, 6.5)
  g.fill()
  g.strokeStyle = '#2a1450'
  g.lineWidth = 0.8
  g.beginPath()
  for (const side of [-1, 1])
    for (const dy of [-1.5, 1.5]) {
      g.moveTo(side * 4, 6 + dy / 2)
      g.lineTo(side * 15, 5 + dy)
    }
  g.stroke()
  g.restore()
}

/** An Act's checkpoint frames: its start, each authored section and the boss. */
function actCheckpointFrames(act: RainbowCheckpoint['act']): readonly number[] {
  return act === 1
    ? ACT_ONE_CHECKPOINTS
    : act === 2
      ? ACT_TWO_CHECKPOINTS
      : act === 3
        ? ACT_THREE_CHECKPOINTS
        : act === 4
          ? ACT_FOUR_CHECKPOINTS
          : act === 5
            ? ACT_FIVE_CHECKPOINTS
            : act === 6
              ? ACT_SIX_CHECKPOINTS
              : act === 7
                ? ACT_SEVEN_CHECKPOINTS
                : act === 8
                  ? ACT_EIGHT_CHECKPOINTS
                  : FINALE_CHECKPOINTS
}
/** What the CONTINUE? screen and the flight log call a checkpoint: its section, the boss or the Act start. */
function checkpointName(c: Readonly<RainbowCheckpoint>): string {
  if (c.cometFrame !== undefined)
    return checkpointLabel(COMET_SECTIONS, COMET_GUARDIAN.from, c.cometFrame)
  if (c.nurseryFrame !== undefined)
    return checkpointLabel(
      NURSERY_FLIGHT_SECTIONS,
      NURSERY_GUARDIAN.from,
      c.nurseryFrame,
    )
  if (c.lighthouseFrame !== undefined)
    return checkpointLabel(
      LIGHTHOUSE_SECTIONS,
      LIGHTHOUSE.guardianFrom,
      c.lighthouseFrame,
    )
  if (c.shoalFrame !== undefined)
    return checkpointLabel(
      SHOAL_SECTIONS,
      MIRROR_SHOAL.guardianFrom,
      c.shoalFrame,
    )
  return c.act === 1
    ? checkpointLabel(PINKWAKE_SECTIONS, PINKWAKE.bossStarts, c.frame)
    : c.act === 2
      ? checkpointLabel(MOONJELLY_SECTIONS, MOONJELLY.bossStarts, c.frame)
      : c.act === 3
        ? checkpointLabel(
            trenchSections(c.trenchRoute, c.rescuedNemi),
            TRENCH.bossStarts,
            c.frame,
          )
        : c.act === 4
          ? checkpointLabel(ROSEFIN_SECTIONS, ROSEFIN.bossStarts, c.frame)
          : c.act === 5
            ? checkpointLabel(WRECK_SECTIONS, WRECK.bossStarts, c.frame)
            : c.act === 6
              ? checkpointLabel(
                  CROWN_REEF_SECTIONS,
                  CROWN_REEF.bossStarts,
                  c.frame,
                )
              : c.act === 7
                ? checkpointLabel(GLASS_SECTIONS, GLASS.bossStarts, c.frame)
                : c.act === 8
                  ? checkpointLabel(PALACE_SECTIONS, PALACE.bossStarts, c.frame)
                  : checkpointLabel(FINALE_SECTIONS, FINALE.bossStarts, c.frame)
}
/** A checkpoint a saved flight may continue from: any of an Act's checkpoints but the very start of Act I. */
export function isRainbowCheckpoint(
  act: number,
  frame: number,
  c?: RainbowCheckpoint,
): boolean {
  return (
    Number.isInteger(act) &&
    act >= 1 &&
    act <= 9 &&
    (act > 1 || frame > 0) &&
    (actCheckpointFrames(act as RainbowCheckpoint['act']).includes(frame) ||
      (c !== undefined &&
        (cometCheckpointValid(act, frame, c) ||
          nurseryFlightCheckpointValid(act, frame, c) ||
          lighthouseCheckpointValid(act, frame, c) ||
          mirrorShoalCheckpointValid(act, frame, c))))
  )
}
/** E23 crystal squids glint for this long, then fire a pellet that splits in three after its fuse. */
const SQUID = { glintFrames: 36, splitFuse: 60 } as const
/** E24 harbingers warm their prism, then alternate a lane bolt and a ring bubble. */
const HARBINGER = { warmFrames: 40, reloadFrames: 120 } as const
/** Prism pylons glow for the warning, then refract a fan; one cycle per this many frames. */
const PRISM = { cycle: 140, glowFrom: 100 } as const
const ACT_SIX_CHECKPOINTS = actCheckpoints(
  CROWN_REEF_SECTIONS,
  CROWN_REEF.bossStarts,
)
/** E19 broodships darken their wings this long, then launch two drones. */
const BROOD_SHADOW_FRAMES = 40
/** E20 turrets unfold for the warning, fire, then fold to reload. */
const TURRET = { unfoldFrames: 40, reloadFrames: 110 } as const
/** E21 bulwarks: a 150-frame shell cycle, glowing for 30 frames before the window opens for 60. */
const BULWARK = { cycle: 150, glowFrom: 60, openFrom: 90 } as const
const ACT_FIVE_CHECKPOINTS = actCheckpoints(WRECK_SECTIONS, WRECK.bossStarts)
/** E16 cutters open their jaws twice while sliding onto the locked lane, then charge down it. */
const CUTTER = { jawFrames: 36, chargeSpeed: 5 } as const
/** E17 hammerheads lock both fin pods before each fires; a pod sits this far above or below the body. */
const HAMMERHEAD = { lockFrames: 36, podReach: 14 } as const
/**
 * Conductor rainbow t-011: craft whose `charge` counts down to a shot (or a brood's drones), and the warning
 * each starts from. Their bodies tense across it with rainbowCraftWindup.
 */
export const CRAFT_WINDUP_FRAMES: Readonly<Partial<Record<string, number>>> = {
  squid: SQUID.glintFrames,
  harbinger: HARBINGER.warmFrames,
  turret: TURRET.unfoldFrames,
  hammerhead: HAMMERHEAD.lockFrames,
  brood: BROOD_SHADOW_FRAMES,
}
/** E18 salvagers point four arms before they fire along them and grab the nearest loose pickup. */
const SALVAGER = { armFrames: 36, grabReach: 110, grabArmour: 3 } as const
const ACT_FOUR_CHECKPOINTS = actCheckpoints(
  ROSEFIN_SECTIONS,
  ROSEFIN.bossStarts,
)
/** E13 dolphins: beacon, dive toward the middle, stagger there (double damage), dive out across. */
const DOLPHIN = {
  beaconFrames: 30,
  diveIn: 30,
  stagger: 42,
  diveOut: 34,
} as const
/** E14 couriers flicker their cargo light this long before they dash. */
const COURIER_FLICKER_FRAMES = 40
/** E15 eels: a barrier this tall, lit as a warning first; only its bright ends take damage. */
const EEL = { warningFrames: 40, half: 30, endReach: 10 } as const
/** A clawstrike shows its lane for this long before the bolt. */
const CLAWSTRIKE_CHARGE_FRAMES = 36
/** The trench walls a glassfin skate pellet glances off. */
const WALL_TOP = 34
const WALL_BOTTOM = 252
const BASE_HEALTH: Record<string, number> = {
  picket: 2,
  spiral: 3,
  anchor: 4,
  lantern: 3,
  relay: 4,
  skimmer: 3,
  coral: 6,
  urchin: 5,
  clawstrike: 4,
  pistol: 5,
  angler: 4,
  skate: 3,
  dolphin: 4,
  courier: 3,
  eel: 6,
  cutter: 4,
  hammerhead: 5,
  salvager: 6,
  scrap: 1,
  diver: 3,
  spire: 1,
  brood: 9,
  drone: 1,
  motherdrone: REBEL_ROAD.drone.health,
  turret: 5,
  bulwark: 8,
  gate: 1,
  pylon: 12,
  mirror: 4,
  squid: 5,
  harbinger: 7,
  prism: 10,
  captive: 6,
  mortar: 10,
}
/**
 * Silas's second playtest (2026-10-19): "more variety in bullets: perhaps something that launches something else
 * that explodes". A mortar glides in, anchors in the right third and lobs a cluster shell at the nearest pilot
 * (its landing point is ringed while it flies); the shell bursts into three bomblets flying outward, and each
 * bomblet bursts again into a three-pellet fan, so the blast blossoms away from where it landed. It lobs `shells` times, then drifts away.
 */
export const MORTAR = {
  holdX: 372,
  glide: 1.7,
  drift: 0.3,
  first: 50,
  every: 180,
  shells: 2,
  flight: 72,
  gravity: 0.05,
  bombletFuse: 34,
} as const
/**
 * Each Act's own mortar shell (independent gameplay critic D7: one launcher reused across seven Acts read as the
 * same enemy everywhere). The launcher, its telegraph ring and its rhythm stay the same so the lesson carries; what
 * the shell bursts into is the Act's own: Act I keeps the teaching cluster, the moon jellies scatter slow spores,
 * the trench splits into vent crosses, the Express throws its bomblets back along the rails, the wreckyard sheds
 * scrap fans, the reef blooms rings, the glass shatters into crosses and the palace salutes in a five-point crown.
 * `count` bomblets leave on a fan of `arc` radians centred on `heading`, then burst as `then` (or fly on, if none).
 */
export type MortarShell = {
  name: string
  count: number
  heading: number
  arc: number
  speed: number
  then: 'split' | 'cross' | 'ring' | null
  /** The shell's two flashing colours while it flies. */
  colors: readonly [string, string]
}
const FULL = Math.PI * 2
export const MORTAR_SHELLS: Readonly<
  Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, MortarShell>
> = {
  1: {
    name: 'cluster',
    count: 3,
    heading: Math.PI / 2,
    arc: FULL,
    speed: 1.15,
    then: 'split',
    colors: ['#fff2a8', '#ff9f6a'],
  },
  2: {
    name: 'spore',
    count: 6,
    heading: Math.PI / 2,
    arc: FULL,
    speed: 0.85,
    then: null,
    colors: ['#d8fbff', '#9fd8ff'],
  },
  3: {
    name: 'vent',
    count: 2,
    heading: Math.PI / 2,
    arc: FULL,
    speed: 1.15,
    then: 'cross',
    colors: ['#ffd27a', '#ff6a3a'],
  },
  4: {
    name: 'rail',
    count: 3,
    heading: Math.PI,
    arc: 1.1,
    speed: 1.3,
    then: 'split',
    colors: ['#fff6d8', '#ffb347'],
  },
  5: {
    name: 'scrap',
    count: 4,
    heading: Math.PI / 4,
    arc: FULL,
    speed: 1.15,
    then: 'split',
    colors: ['#e8e2d0', '#b08a5a'],
  },
  6: {
    name: 'bloom',
    count: 2,
    heading: 0,
    arc: FULL,
    speed: 1,
    then: 'ring',
    colors: ['#ffd8f0', '#ff7ac8'],
  },
  7: {
    name: 'shard',
    count: 3,
    heading: Math.PI / 2,
    arc: FULL,
    speed: 1.2,
    then: 'cross',
    colors: ['#f2fbff', '#8fe9ff'],
  },
  8: {
    name: 'crown',
    count: 5,
    heading: -Math.PI / 2,
    arc: FULL,
    speed: 1.1,
    then: 'split',
    colors: ['#fff2a8', '#c38cff'],
  },
}
/** The shell a mortar lobs in this Act (the finale, which has none, would borrow the palace's). */
export function mortarShell(act: number): MortarShell {
  return MORTAR_SHELLS[Math.max(1, Math.min(8, act)) as 1]
}
/**
 * The same playtest: "everything just sits and floats". Plain craft rush in from the edge and brake to their
 * own pace, and the lighter ones slide toward a pilot's lane every few seconds instead of drifting on a line.
 * Craft whose lane is a telegraph (a clawstrike's mark, a harbinger's bolt) or that steer themselves keep theirs.
 */
const LIVEN = {
  rush: 2.4,
  rushSpan: 110,
  every: 170,
  reach: 30,
  ease: 0.09,
  range: 130,
}
const RUSHING = new Set([
  'picket',
  'spiral',
  'urchin',
  'diver',
  'lantern',
  'relay',
  'skimmer',
  'pistol',
  'angler',
  'skate',
  'cutter',
  'mirror',
  'squid',
])
const DARTING = new Set([
  'picket',
  'spiral',
  'lantern',
  'relay',
  'pistol',
  'angler',
  'squid',
])
/**
 * Silas, 2026-10-23 PT: "enemies should move and attack in different ways." Each plain craft swims its own way
 * (WORLD-BIBLE fleet): pickets weave a wide lane, spiral scouts loop the loop, anchors wallow, urchins roll from
 * wall to wall, lanterns pulse-swim, relays hold their lane, skimmers ride the ceiling or the floor, coral
 * drifters settle to the floor, and skates swoop like mantas.
 */
const SWIM = {
  weave: { period: 24, amp: 0.95 },
  loop: { period: 14, amp: 1.5, reach: 1.6 },
  wallow: { period: 40, amp: 0.4 },
  roll: { speed: 0.75, top: 52, bottom: 218 },
  pulse: { period: 18, surge: 1.7, lift: 0.5, sink: 0.15 },
  skim: { top: 58, bottom: 214, ease: 0.03 },
  settle: { floor: 222, ease: 0.025 },
  swoop: { period: 30, amp: 1.5 },
  /** Every plain craft stays inside these lanes. */
  top: 44,
  bottom: 226,
} as const
/**
 * And each attacks its own way: a picket leads where a sidestep would go, a spiral scout turns three spokes,
 * an anchor lays slow mines, an urchin fans eight spines with two gaps, a lantern rings out a pulse with one
 * wide gap, a relay throws a stretching link, a skimmer drops a column of beads and a coral drifter lobs shells.
 */
const VOLLEY = {
  picketLead: 22,
  spokes: { count: 3, turn: 0.5, speed: 1.7 },
  mine: -0.45,
  urchin: { slots: 10, speed: 1.5 },
  lantern: { slots: 10, gap: 3, speed: 1.2, swing: 0.63 },
  link: [2.5, 2.05, 1.6],
  beads: { vx: -0.6, vy: [1.0, 1.35, 1.7] },
  lob: { vx: [-1.0, -1.5], vy: -2.1, gravity: 0.03 },
} as const

/**
 * A pistol bubble bursts into an eight-pellet ring; an angler lure into a four-way cross; a split pellet
 * into three along its heading.
 */
function burstShots(bullet: EnemyShot): EnemyShot[] {
  if (bullet.burst === 'cluster') {
    // A mortar shell: bomblets on the Act's own fan, each bursting again as the Act's shell says.
    const shell = mortarShell(bullet.shell ?? 1)
    const full = shell.arc >= FULL - 1e-9
    return Array.from({ length: shell.count }, (_, i) => {
      const theta = full
        ? (i / shell.count) * FULL + shell.heading
        : shell.heading +
          (shell.count > 1 ? (i / (shell.count - 1) - 0.5) * shell.arc : 0)
      const pellet: EnemyShot = {
        x: bullet.x,
        y: bullet.y,
        vx: Math.cos(theta) * shell.speed,
        vy: Math.sin(theta) * shell.speed,
        grazed: 0,
      }
      if (shell.then) {
        pellet.fuse = MORTAR.bombletFuse
        pellet.burst = shell.then
      }
      return pellet
    })
  }
  if (bullet.burst === 'split') {
    const heading = Math.atan2(bullet.vy, bullet.vx)
    return [-0.5, 0, 0.5].map((spread) => ({
      x: bullet.x,
      y: bullet.y,
      vx: Math.cos(heading + spread) * 1.6,
      vy: Math.sin(heading + spread) * 1.6,
      grazed: 0,
    }))
  }
  const ring = bullet.burst === 'ring'
  const count = ring ? 8 : 4
  const speed = ring ? 1.35 : 1.6
  return Array.from({ length: count }, (_, i) => {
    const theta = (i / count) * Math.PI * 2 + (ring ? Math.PI / 8 : 0)
    return {
      x: bullet.x,
      y: bullet.y,
      vx: Math.cos(theta) * speed,
      vy: Math.sin(theta) * speed,
      grazed: 0,
    }
  })
}
/** Every Act's aftermath reads its lines at this pace; the arc beat is the fourth. */
const ARC_LINE_FRAMES = 96
/**
 * A right-aligned footer line at the bottom-right corner on a dark plate, so a detour or route status reads over
 * bright painted art (presentation critic P-14: the X3 footer had no plate). Uses the current font and fill.
 */
function footerText(g: CanvasRenderingContext2D, text: string) {
  const width = g.measureText(text).width
  const fill = g.fillStyle
  g.fillStyle = '#160b34cc'
  g.fillRect(W - 12 - width, H - 18, width + 8, 13)
  g.fillStyle = fill
  g.fillText(text, W - 8, H - 8)
}
/** Presses this soon after the crew falls are fire-button carry-over, not a choice to continue. */
const CONTINUE_GRACE_FRAMES = 30
/**
 * Effects (conductor rainbow t-011): explosions as sparks within a budget, and calm motion (the arcade's
 * still-camera choice, which follows the device's reduced-motion setting) that drops full-screen flashes and
 * shockwaves, thins the sparks and slows the scenery's drift. Sparks never draw on the game's rng, so the
 * attract demo and every replay fly the same with or without them.
 */
export const RAINBOW_EFFECTS = {
  maxSparks: 160,
  craftSparks: 10,
  bossSparks: 56,
  craftLife: 30,
  bossLife: 80,
  /** Calm motion keeps this share of each explosion's sparks. */
  calmShare: 0.4,
  /** Calm motion scrolls the scenery at this share of its speed. */
  calmDrift: 0.3,
} as const
/**
 * Difficulty (conductor rainbow t-010): Cadet, Pilot and Ace. Cadet flies with five lives, slower enemy
 * pellets and softer craft and bosses; Ace with faster pellets and tougher craft and bosses. Every attack keeps
 * its full warning at every level. The score scales with the level, so one leaderboard stays fair.
 */
export const RAINBOW_DIFFICULTY: Record<
  ArcadeDifficulty,
  {
    lives: number
    bulletSpeed: number
    craftHp: number
    bossHp: number
    score: number
  }
> = {
  easy: { lives: 5, bulletSpeed: 0.8, craftHp: 0.8, bossHp: 0.7, score: 0.5 },
  normal: { lives: 3, bulletSpeed: 1, craftHp: 1, bossHp: 1, score: 1 },
  hard: { lives: 3, bulletSpeed: 1.15, craftHp: 1.25, bossHp: 1.3, score: 1.5 },
}
/** HUD text clears the cabinet's corner chips (close/fullscreen left, pause right). */
const HUD_LEFT = 44
const HUD_RIGHT = W - 26
/**
 * A boss's name on or under its health bar, centred, with a dark outline so it reads over any fill colour once a
 * phase suffix makes it long enough to cross the fill (presentation critic R2-06).
 */
function bossBarLabel(g: CanvasRenderingContext2D, text: string, y: number) {
  g.save()
  g.strokeStyle = '#160b34'
  g.lineWidth = 3
  g.lineJoin = 'round'
  g.strokeText(text, 240, y)
  g.restore()
  g.fillText(text, 240, y)
}
/** A comms line replaces the HUD bar: this tall, from the top edge, for as long as it plays. */
const COMMS_HEIGHT = 51
/** The ending plate fills the playfield under the comms box: 340 wide is 194 tall for a 640x366 plate. */
const ENDING_PLATE_TOP = COMMS_HEIGHT + 8
const ENDING_PLATE_WIDTH = 340

type Ship = {
  x: number
  y: number
  shield: number
  cooldown: number
  invulnerable: number
  power: number
  charge: number
  graze: number
  lives: number
  focus: boolean
  /** Smoothed vertical speed, so the ship banks into a climb or a dive. */
  bank: number
  /** Smoothed horizontal speed, so the ship stretches as it surges forward and squats as it backs off. */
  thrust: number
  /** Four-button cabinet: frames left of the pilot's special and of her evade, their cooldowns, and a dash. */
  special: number
  specialCooldown: number
  evade: number
  evadeCooldown: number
  dashX: number
  dashY: number
}
type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  color: string
  size: number
  /** A boss's expanding shockwave instead of a spark (full motion only). */
  ring?: boolean
}
type Shot = {
  x: number
  y: number
  vx: number
  vy: number
  seat: number
  damage: number
  /** A focused weapon's shot (t-010), drawn in its family's shape; unfocused fire leaves it out. */
  kind?: 'needle' | 'thread' | 'link' | 'arc' | 'beam'
  /** A Prism Thread passes through this many more craft, never the same one twice. */
  pierce?: number
  struck?: Reef[]
  /** A Comet Arc spark glances off the corridor walls this many more times. */
  bounces?: number
}
type Reef = {
  x: number
  y: number
  phase: number
  health: number
  kind:
    | PinkwakeEnemy
    | MoonjellyEnemy
    | TrenchEnemy
    | RosefinEnemy
    | WreckEnemy
    | ReefEnemy
    | GlassEnemy
    | PalaceEnemy
    | MotherlandEnemy
  fired: boolean
  /** Rebel road (t-060): an Ocean craft holding a truce. It never fires or rams, and nothing of C.A.T.S. touches it. */
  truce?: boolean
  /**
   * A clawstrike's lane mark, a dolphin's beacon, a courier's cargo flicker or an eel's barrier warning:
   * frames left before it acts.
   */
  charge?: number
  /** A dolphin's lane before it dives, and frames since its dive began. */
  homeY?: number
  dive?: number
  /** A hammerhead's fin pods still attached: bit 1 the upper pod, bit 2 the lower. */
  pods?: number
  /** A salvager hit while its arms were out: its grab is jammed. */
  jammed?: boolean
  /** A harbinger's volleys so far: even ones are lane bolts, odd ones ring bubbles. */
  volleys?: number
  /** A captive whose collar has been broken: it flies free and nothing touches it. */
  freed?: boolean
  /** Frames left of the white flash a craft shows when a shot hurts it. */
  flash?: number
  /** An Act I craft's frames until it fires again. */
  reload?: number
  /** A coral spire hangs from the ceiling (else it rises from the floor); `y` is its tip. */
  fromTop?: boolean
  /** The Act whose terrain a spire is (Act I's coral when absent), for its colours. */
  terrain?: ActBeatAct
  /** The lane a darting craft is sliding to. */
  dartY?: number
  /** An urchin's roll between the walls (t-033). */
  vy?: number
  wave: number | null
}
type EnemyShot = {
  x: number
  y: number
  vx: number
  vy: number
  grazed: number
  /** Frames until a pistol bubble or angler lure bursts. */
  fuse?: number
  burst?: 'ring' | 'cross' | 'split' | 'cluster'
  /** A lobbed mortar shell falls under this gravity (and ignores the bullet-speed scale, so it lands on its mark). */
  ay?: number
  /** Which Act's shell a mortar lobbed (`MORTAR_SHELLS`); missing means Act I's cluster. */
  shell?: number
  /** Where a mortar shell will burst, ringed while it flies. */
  tx?: number
  ty?: number
  /** Wall glances left for a glassfin skate pellet. */
  bounces?: number
  /** A phantom pellet (mirror eel, Mirror guardian, Glass Eel afterimage): only light, it never hits. */
  ghost?: boolean
  /** How the pellet is drawn, from whatever fired it (t-032), and the tick it was fired on. */
  look?: RainbowShotLook
  born?: number
}
type Pickup = { x: number; y: number; kind: 'power' | 'shield' | 'charge' }
/** U12 Recovery Cache: the power level a pilot lost with a life, waiting where it fell for its pilot alone. */
type RecoveryCache = { x: number; y: number; seat: number; age: number }
type GuardianOutcome = 'waiting' | 'defeated' | 'escaped'

export type RainbowCombatSnapshot = {
  tick: number
  /**
   * The comms line the last render drew: its scene or callout id (never shown to players), speaker and text.
   * For tests and tools; null when the comms box was empty.
   */
  comms: { id: string; speaker: string; text: string } | null
  /** Rebel road (t-060): volleys truce craft held back this flight. */
  truceHeld: number
  score: number
  ships: ReadonlyArray<Readonly<Ship>>
  shots: ReadonlyArray<Readonly<Shot>>
  /** Explosion sparks in flight (t-011), within RAINBOW_EFFECTS.maxSparks. */
  sparks: number
  /** The failure ending's frame, or null (t-012). */
  failFrame: number | null
  /** Recovery Caches waiting for their pilots (U12). */
  caches: ReadonlyArray<Readonly<RecoveryCache>>
  /** Calm motion is on (t-011). */
  calm: boolean
  /** Medals won so far, by Act (t-010). */
  medals: Readonly<
    Partial<Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9, RainbowMedal>>
  >
  /** Mastery goals this run has met (the attract demo's too, which it never reports). */
  earned: readonly string[]
  difficulty: ArcadeDifficulty
  /** The continue/new menu's highlighted line (0 continue, 1 new flight), or null when it is not shown. */
  resumeMenu: 0 | 1 | null
  /** The pilot and difficulty select, or null when it is not shown. */
  selectMenu: {
    row: number
    pilot: number
    difficulty: ArcadeDifficulty
  } | null
  /** The pilot each seat flies (RAINBOW_PILOTS index). */
  pilots: readonly number[]
  enemies: ReadonlyArray<Readonly<Reef>>
  enemyShots: ReadonlyArray<Readonly<EnemyShot>>
  pickups: ReadonlyArray<Readonly<Pickup>>
  act:
    | 'S01'
    | 'S02'
    | 'S03'
    | 'S04'
    | 'S05'
    | 'S06'
    | 'S07'
    | 'S08'
    | 'S09'
    | 'X1'
    | 'X2'
    | 'X3'
    | 'X4'
  stage:
    | ReturnType<typeof pinkwakeStage>
    | ReturnType<typeof moonjellyStage>
    | ReturnType<typeof trenchStage>
    | ReturnType<typeof rosefinStage>
    | ReturnType<typeof wreckStage>
    | ReturnType<typeof reefStage>
    | ReturnType<typeof glassStage>
    | ReturnType<typeof lighthouseStage>
    | ReturnType<typeof mirrorShoalStage>
    | ReturnType<typeof nurseryFlightPhase>
    | ReturnType<typeof cometPhase>
    | ReturnType<typeof palaceStage>
    | ReturnType<typeof finaleStage>
  sceneId:
    | PinkwakeSceneId
    | 'A02.OPEN'
    | 'A02.TURN'
    | 'A02.AFTER'
    | 'A03.OPEN'
    | 'A03.FORK'
    | 'A03.TURN'
    | 'A03.AFTER'
    | RosefinSceneId
    | WreckSceneId
    | ReefSceneId
    | GlassSceneId
    | 'X1.OPEN'
    | 'X1.TURN'
    | 'X1.AFTER'
    | 'X2.OPEN'
    | 'X2.TURN'
    | 'X2.AFTER'
    | 'X3.OPEN'
    | 'X3.TURN'
    | 'X3.AFTER'
    | 'X4.OPEN'
    | 'X4.TURN'
    | 'X4.AFTER'
    | PalaceSceneId
    | FinaleSceneId
    | null
  boss: Readonly<PinkwakeBoss> | null
  moonBoss: Readonly<MoonjellyBoss> | null
  clawBoss: Readonly<ClawburstBoss> | null
  delphion: Readonly<DelphionBoss> | null
  sawtooth: Readonly<SawtoothBoss> | null
  lanternRay: Readonly<LanternRayBoss> | null
  glassEel: Readonly<GlassEelBoss> | null
  leviathan: Readonly<PrismLeviathanBoss> | null
  crown: Readonly<EclipseCrownBoss> | null
  /** Loyal road (t-061): the crew stood down when the Crown pleaded, and finished on the rebel road. */
  stoodDown: boolean
  guardian: Readonly<RainbowGuardian> | null
  /** Each Act's guardian: still to come (or in play), destroyed, or escaped. */
  guardians: Readonly<Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, GuardianOutcome>>
  nurseryGuardianOutcome: GuardianOutcome
  nurseryFrame: number | null
  nurseryHits: number
  nurseryChoirMask: number
  freedChoir: boolean
  cometFrame: number | null
  cometCadetsMask: number
  cometGuardianOutcome: GuardianOutcome
  cometHits: number
  cadetsHome: boolean
  armoryGuardianOutcome: GuardianOutcome
  pearlWardenOutcome: GuardianOutcome
  shoalGuardianOutcome: GuardianOutcome
  lighthouseGuardianOutcome: GuardianOutcome
  lighthouseFrame: number | null
  lighthouseLamps: number
  shoalFrame: number | null
  shoalHits: number
  rescuedNemi: boolean
  /** Act III's route: null until the fork, then the vault gauntlet or the safe passage. */
  trenchRoute: TrenchRoute | null
  /** The story flag the vault route earns once the crew rejoins with its salvage. */
  securedSalvage: boolean
  /** Act IV's escort pod while it runs the rails, and whether it got through. */
  escort: Readonly<{ x: number; y: number; hull: number }> | null
  rescuedCourier: boolean
  actTwoFrame: number
  actThreeFrame: number
  actFourFrame: number
  actFiveFrame: number
  /** Act V's route: null until the fork, then the survivor depot or the armory. */
  wreckRoute: WreckRoute | null
  /** Survivor pods reached on the depot route, the pods still drifting, and the story flag it earns. */
  podsSaved: number
  survivors: ReadonlyArray<Readonly<{ x: number; y: number }>>
  freedDepot: boolean
  actSixFrame: number
  /** Frames the crew has rested at Act V's memorial, or null when not resting. */
  resting: number | null
  /** The crew's choice at the memorial (t-040): turn on the empire, stay the course, or null before it. */
  allegiance: RainbowAllegiance | null
  /** Act VI's route, the relay pylons broken, and the story flag the relay earns. */
  reefRoute: ReefRoute | null
  pylonsDown: number
  stoppedRelay: boolean
  actSevenFrame: number
  /** Act VII's Lost Navigator pod while it drifts, and whether the crew reached it. */
  navigator: Readonly<{ x: number; y: number }> | null
  rescuedNavigator: boolean
  actEightFrame: number
  /** Act VIII's captives freed so far, and the allies earlier rescues bring to the council. */
  captivesFreed: number
  allies: readonly string[]
  /** The finale: its clock, the choice window and the escape (frames in, or null), and the choice made. */
  finaleFrame: number
  choiceFrame: number | null
  escapeFrame: number | null
  endingFrame: number | null
  finalChoice: FinaleChoice | null
  /** Frames the crew has rested at Act III's salvage dock, or null when not docked. */
  docked: number | null
  rescuedStation: boolean
  defeatedAt: number | null
  activePlayers: number
  schoolBonuses: number
  checkpoint: Readonly<RainbowCheckpoint>
  continueLeft: number
  continues: number
}

/** The preview's deterministic 60 Hz combat layer; stages and bosses are separate work. */
export function createRainbowPrincessPreview(
  options: ArcadeGameOptions,
): ArcadeGameInstance & {
  readonly snapshot: RainbowCombatSnapshot
  readonly replayClear: { act: number; medal: RainbowMedal } | null
  drainQuestMetrics(): string[]
} {
  // The look this browser last chose (Classic or Fever Dream), wherever the cabinet is hosted.
  loadRainbowLook()
  const count = Math.max(1, Math.min(4, options.players ?? 1))
  /** D9 (t-065): the attract demo's autopilot and scripted scenarios fly the authored lanes. */
  const authoredWaves = options.demo || options.rainbowAuthoredWaves === true
  /** This run's wave-mirror seed: one draw from the game's rng, and none at all when the lanes are authored. */
  const variationSeed = authoredWaves ? 0 : rainbowVariationSeed(options.rng)
  let activePlayers = count
  let difficulty: ArcadeDifficulty =
    options.difficulty && options.difficulty in RAINBOW_DIFFICULTY
      ? options.difficulty
      : 'normal'
  let level = RAINBOW_DIFFICULTY[difficulty]
  /** A boss's hull for this crew at this difficulty. */
  const bossHp = (base: number) =>
    Math.max(1, Math.round(rainbowBossHp(base, activePlayers) * level.bossHp))
  const shieldCap = 3 + (options.rainbowHangar?.shield ? 1 : 0)
  const extraLife = options.rainbowHangar?.life ? 1 : 0
  const startingCharge = options.rainbowHangar?.charge ? 20 : 0
  /** The slot's call sign and ship paint (t-044): drawing only. */
  const livery = options.rainbowLivery
  const createShip = (seat: number): Ship => ({
    x: 65,
    y: 80 + seat * 32,
    shield: shieldCap,
    cooldown: 0,
    invulnerable: 120,
    power: 1,
    charge: startingCharge,
    graze: 0,
    lives: level.lives + extraLife,
    focus: false,
    bank: 0,
    thrust: 0,
    special: 0,
    specialCooldown: 0,
    evade: 0,
    evadeCooldown: 0,
    dashX: 0,
    dashY: 0,
  })
  const ships: Ship[] = Array.from({ length: count }, (_, seat) =>
    createShip(seat),
  )
  const shots: Shot[] = []
  const reefs: Reef[] = []
  const enemyShots: EnemyShot[] = []
  /** Frames each seat's hit-pose card has left to show (drawing only, t-030). */
  const hitCards: number[] = Array.from({ length: 4 }, () => 0)
  /** Frames each seat has held B, to tell a super tap from a focus hold. */
  const superHold: number[] = Array.from({ length: 4 }, () => 0)
  const pickups: Pickup[] = []
  let tick = 0
  // Conductor rainbow t-011: the tick each boss body last took a shot, so its draw can rock back (draw-only).
  const bossHitAt = new WeakMap<object, number>()
  const hurtBoss = (body: object) => bossHitAt.set(body, tick)
  const bossRecoil = (body: object, calm: boolean) =>
    rainbowBossRecoil(tick - (bossHitAt.get(body) ?? Number.NaN), calm)
  // Conductor rainbow t-011: the tick each pilot's craft last took a hit, so its draw can jolt (draw-only).
  const shipHitAt = new WeakMap<object, number>()
  const shipJolt = (ship: object, calm: boolean) =>
    rainbowShipJolt(tick - (shipHitAt.get(ship) ?? Number.NaN), calm)
  let score = 0
  let over = false
  let clearCount = 0
  let supers = 0
  const bursts: Array<{
    seat: number
    pilot: number
    x: number
    y: number
    age: number
  }> = []
  let boss: PinkwakeBoss | null = null
  let defeatedAt: number | null = null
  let rescuedStation = false
  let station: { x: number; y: number } | null = null
  let moonStart: number | null = null
  let moonBoss: MoonjellyBoss | null = null
  // A continue mid-fight brings the boss back as damaged as the crew left it, so every attempt counts.
  let bossCarryHp: number | null = null
  let guardian: RainbowGuardian | null = null
  let nurseryGuardianOutcome: GuardianOutcome = 'waiting'
  let armoryGuardianOutcome: GuardianOutcome = 'waiting'
  let pearlWardenOutcome: GuardianOutcome = 'waiting'
  const guardians: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, GuardianOutcome> = {
    1: 'waiting',
    2: 'waiting',
    3: 'waiting',
    4: 'waiting',
    5: 'waiting',
    6: 'waiting',
    7: 'waiting',
    8: 'waiting',
  }
  const guardianSections = {
    1: PINKWAKE_GUARDIAN,
    2: MOONJELLY_GUARDIAN,
    3: TRENCH_GUARDIAN,
    4: ROSEFIN_GUARDIAN,
    5: WRECK_GUARDIAN,
    6: CROWN_REEF_GUARDIAN,
    7: GLASS_GUARDIAN,
    8: PALACE_GUARDIAN,
  } as const
  let moonBossCarryHp: number | null = null
  let moonDefeatedFrame: number | null = null
  let trenchStart: number | null = null
  let clawBoss: ClawburstBoss | null = null
  let clawBossCarryHp: number | null = null
  let trenchDefeatedFrame: number | null = null
  let nurseryStart: number | null = null
  let nurseryHits = 0
  let nurseryChoirMask = 0
  let freedChoir = false
  let rosefinStart: number | null = null
  let delphion: DelphionBoss | null = null
  let delphionCarryHp: number | null = null
  let rosefinDefeatedFrame: number | null = null
  let rescuedCourier = false
  let escort: { x: number; y: number; hull: number } | null = null
  let escortDone = false
  let cometStart: number | null = null
  let cometCadetsMask = 0
  let cometGuardianOutcome: GuardianOutcome = 'waiting'
  let cometHits = 0
  let cadetsHome = false
  let wreckStart: number | null = null
  let sawtooth: SawtoothBoss | null = null
  let sawtoothCarryHp: number | null = null
  let wreckDefeatedFrame: number | null = null
  let wreckRoute: WreckRoute | null = null
  let wreckSettled = false
  let podsSaved = 0
  const survivors: Array<{ x: number; y: number }> = []
  let reefStart: number | null = null
  let lanternRay: LanternRayBoss | null = null
  let lanternRayCarryHp: number | null = null
  let reefDefeatedFrame: number | null = null
  let reefRoute: ReefRoute | null = null
  let reefSettled = false
  let pylonsDown = 0
  let glassStart: number | null = null
  let glassEel: GlassEelBoss | null = null
  let glassEelCarryHp: number | null = null
  let glassDefeatedFrame: number | null = null
  let lighthouseStart: number | null = null
  let lighthouseLamps = 0
  let lighthouseGuardianOutcome: GuardianOutcome = 'waiting'
  let lighthouseHits = 0
  let shoalStart: number | null = null
  let shoalGuardianOutcome: GuardianOutcome = 'waiting'
  let shoalHits = 0
  let rescuedNavigator = false
  let navigator: { x: number; y: number } | null = null
  let navigatorDone = false
  let palaceStart: number | null = null
  let leviathan: PrismLeviathanBoss | null = null
  let leviathanCarryHp: number | null = null
  let palaceDefeatedFrame: number | null = null
  let captivesFreed = 0
  let finaleStart: number | null = null
  let crown: EclipseCrownBoss | null = null
  /** Loyal road (t-061): the crew flew high through the Crown's plea and stood down. */
  let stoodDown = false
  let crownCarryHp: number | null = null
  let choiceFrame: number | null = null
  let escapeFrame: number | null = null
  let endingFrame: number | null = null
  let finalChoice: FinaleChoice | null = null
  let rescuedNemi = false
  let alternateRoutesSeen = 0
  let alternateRoutesCleared = 0
  let trenchRoute: TrenchRoute | null = null
  let routeSettled = false
  let nemi: { x: number; y: number } | null = null
  const waveSpawned = new Map<number, number>()
  const waveLeft = new Map<number, number>()
  const brokenWaves = new Set<number>()
  let schoolBonuses = 0
  let checkpoint: RainbowCheckpoint = {
    act: 1,
    frame: 0,
    score: 0,
    rescuedStation: false,
    rescuedNemi: false,
    alternateRoutesSeen: 0,
    alternateRoutesCleared: 0,
    trenchRoute: null,
    routeSettled: false,
    freedChoir: false,
    nurseryGuardianOutcome: 'waiting',
    armoryGuardianOutcome: 'waiting',
    pearlWardenOutcome: 'waiting',
    rescuedCourier: false,
    cadetsHome: false,
    wreckRoute: null,
    wreckSettled: false,
    podsSaved: 0,
    reefRoute: null,
    reefSettled: false,
    pylonsDown: 0,
    rescuedNavigator: false,
    captivesFreed: 0,
    schoolBonuses: 0,
  }
  let continueLeft = 0
  let continues = 0
  const popups: RainbowPopup[] = []
  const sparks: Spark[] = []
  const caches: RecoveryCache[] = []
  /** The failure ending's frame once the CONTINUE? countdown has run out, else null (t-012). */
  let failFrame: number | null = null
  /** The Act the cabinet's save would continue from, for the failure ending's last line. */
  let savedAct: number | null = null
  /** Calm motion: no flashes or shockwaves, fewer sparks, slower scenery (t-011). */
  let calm = options.stillCamera === true
  /** High-contrast hostile shots and the comms level (t-044 settings): drawing only, never the run. */
  let contrast = options.highContrast === true
  let comms: ArcadeComms = options.comms ?? 'full'
  /** The comms line the last render showed, with its scene id (story critic S17: players see only the speaker). */
  let shownComms: RainbowCombatSnapshot['comms'] = null
  /** The crew's choice at Act V's memorial (t-040, PLOT-MOTHERLAND.md), or null before it. */
  let allegiance: RainbowAllegiance | null = null
  /** Rebel road (t-060): volleys truce craft held back this flight. */
  let truceHeld = 0
  /** Medals won by Act, and the hits taken and continues spent in the Act under way (t-010). */
  const medals: Partial<
    Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9, RainbowMedal>
  > = {}
  let actHits = 0
  let actContinues = 0
  /** Mastery goals earned this game. */
  const earned: string[] = []
  /** Achievement keys earned this game, queued until the cabinet drains them. */
  const questMetrics: string[] = []
  const feats: string[] = []
  const featsSeen = new Set<string>()
  /** The progress the cabinet keeps: written at each Act start, cleared at THE END. */
  let saveRecord: RainbowSave | null | undefined = undefined
  let replayClear: { act: number; medal: RainbowMedal } | null = null
  /** A saved flight to offer before the game begins: continue from its Act, or start a new one. */
  const replaySave = options.demo
    ? null
    : readRainbowSave(
        options.rainbowReplay,
        (act, frame, c) =>
          (act === 1 && frame === 0) || isRainbowCheckpoint(act, frame, c),
      )
  // The attract demo ignores a save, unless a test opts in to fly a saved road from its checkpoint.
  const offered =
    (options.demo && !options.rainbowDemoResume) || replaySave
      ? null
      : readRainbowSave(options.resume, isRainbowCheckpoint)
  let resumeMenu: { save: RainbowSave; pick: 0 | 1; frame: number } | null =
    offered ? { save: offered, pick: 0, frame: 0 } : null
  /** Older saves rotate a starting pilot; new flights preserve the complete chosen crew. */
  let pick = 0
  let roster: number[] | null = null
  const pilotOf = (seat: number) =>
    roster?.[seat] ?? (seat + pick) % RAINBOW_PILOTS.length
  const partyMask = () =>
    rainbowPartyMask(
      Array.from({ length: activePlayers }, (_, seat) => pilotOf(seat)),
    )
  /** The pilot and difficulty select a seated game opens with when the cabinet asks for it. */
  const newSelect = () => ({
    row: 0,
    pilot: pick,
    pilots: Array.from(
      { length: activePlayers },
      (_, seat) => (seat + pick) % RAINBOW_PILOTS.length,
    ),
    customized: false,
    difficulty: ARCADE_DIFFICULTIES.indexOf(difficulty),
    frame: 0,
  })
  let selectMenu: ReturnType<typeof newSelect> | null =
    options.selectScreen && !options.demo && !offered && !replaySave
      ? newSelect()
      : null
  function moonFrame() {
    return moonStart === null ? 0 : tick - moonStart
  }
  function trenchFrame() {
    return trenchStart === null ? 0 : tick - trenchStart
  }
  function nurseryFrame() {
    return nurseryStart === null ? 0 : tick - nurseryStart
  }
  function nurseryActive() {
    return nurseryStart !== null && rosefinStart === null
  }
  function rosefinFrame() {
    return rosefinStart === null ? 0 : tick - rosefinStart
  }
  function cometFrame() {
    return cometStart === null ? 0 : tick - cometStart
  }
  function cometActive() {
    return cometStart !== null && wreckStart === null
  }
  function wreckFrame() {
    return wreckStart === null ? 0 : tick - wreckStart
  }
  function reefFrame() {
    return reefStart === null ? 0 : tick - reefStart
  }
  function glassFrame() {
    return glassStart === null ? 0 : tick - glassStart
  }
  function lighthouseFrame() {
    return lighthouseStart === null ? 0 : tick - lighthouseStart
  }
  function lighthouseActive() {
    return lighthouseStart !== null && glassStart === null
  }
  function shoalFrame() {
    return shoalStart === null ? 0 : tick - shoalStart
  }
  function shoalActive() {
    return shoalStart !== null && palaceStart === null
  }
  /** The highest phase any boss on screen has reached (0 with none), for the phase-change cue. */
  let lastBossPhase = 0
  function bossPhase(): number {
    let phase = 0
    for (const fight of [
      boss,
      moonBoss,
      clawBoss,
      delphion,
      sawtooth,
      lanternRay,
      glassEel,
      leviathan,
      crown,
    ] as ({ phase?: number } | null)[])
      phase = Math.max(phase, fight?.phase ?? 0)
    return phase
  }
  /** How long this crew's ending and final choice talk (story critic round 2, R2-2 and R2-9). */
  function finaleLengths() {
    return {
      endingFrames: finaleEndingFrames(allegiance, partyMask()),
      turnLines: finaleTurnLines(routeFlags()),
    }
  }
  /** The detours this run flew and the flags they earned, for route beats and stingers (ROUTE-MAP 5-6). */
  function routeFlags(): RainbowRouteFlags {
    return {
      viaX1: nurseryStart !== null || nurseryGuardianOutcome !== 'waiting',
      viaX2: cometStart !== null || cometGuardianOutcome !== 'waiting',
      viaX3:
        lighthouseStart !== null || lighthouseGuardianOutcome !== 'waiting',
      viaX4: shoalStart !== null || shoalGuardianOutcome !== 'waiting',
      freedChoir,
      cadetsHome,
      liltMemoryRecovered: lighthouseMedalEarned(lighthouseLamps),
      crownEcho: shoalGuardianOutcome === 'defeated',
    }
  }
  /** The detour being flown, if any, and its own clock (t-028 painted planes). */
  function activeDetour(): { key: RainbowDetour; frame: number } | null {
    if (nurseryActive()) return { key: 'x1', frame: nurseryFrame() }
    if (cometActive()) return { key: 'x2', frame: cometFrame() }
    if (lighthouseActive()) return { key: 'x3', frame: lighthouseFrame() }
    if (shoalActive()) return { key: 'x4', frame: shoalFrame() }
    return null
  }
  function palaceFrame() {
    return palaceStart === null ? 0 : tick - palaceStart
  }
  function finaleFrame() {
    return finaleStart === null ? 0 : tick - finaleStart
  }
  /** The HUD bar's heading: the detour or the Act and its name. */
  function hudTitle(): string {
    if (lighthouseActive()) return 'X3 / SUNKEN LIGHTHOUSE'
    if (shoalActive()) return 'X4 / MIRROR SHOAL'
    return [
      'ACT I / PINKWAKE',
      'ACT II / MOONJELLY',
      'ACT III / TRENCH',
      'ACT IV / EXPRESS',
      'ACT V / WRECKYARD',
      'ACT VI / CROWN REEF',
      'ACT VII / GLASS CURRENT',
      'ACT VIII / ECLIPSE PALACE',
      'FINALE / ECLIPSE CROWN',
    ][currentAct() - 1]!
  }

  /** One pilot's status, as the HUD bar and the upright readout both show it. */
  function pilotStatus(seat: number): string {
    const ship = ships[seat]!
    // A charged super reads SUPER here, in every seat's own HUD panel, not as a caption over the play (R2-04).
    const charge = ship.charge >= 100 ? 'SUPER' : `${ship.charge}%`
    return `${ship.lives}♥ ${ship.shield}◇ P${ship.power} ${charge}${ship.specialCooldown ? '' : ' X'}${ship.evadeCooldown ? '' : ' Y'}`
  }

  function currentAct(): 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 {
    return finaleStart !== null
      ? 9
      : palaceStart !== null
        ? 8
        : glassStart !== null
          ? 7
          : reefStart !== null
            ? 6
            : wreckStart !== null
              ? 5
              : rosefinStart !== null
                ? 4
                : trenchStart !== null
                  ? 3
                  : moonStart !== null
                    ? 2
                    : 1
  }
  /** Acts II-VIII while they fly their waves: the Act, its clock and its sections as flown (t-023). */
  function flyingAct(): {
    act: ActBeatAct
    frame: number
    sections: ReadonlyArray<{ name: string; from: number; to: number }>
  } | null {
    const act = currentAct()
    if (act === 1 || act === 9) return null
    const frame = actFrame(act)
    const stage =
      act === 2
        ? moonjellyStage(frame, moonDefeatedFrame)
        : act === 3
          ? trenchStage(frame, trenchDefeatedFrame)
          : act === 4
            ? rosefinStage(frame, rosefinDefeatedFrame)
            : act === 5
              ? wreckStage(frame, wreckDefeatedFrame)
              : act === 6
                ? reefStage(frame, reefDefeatedFrame)
                : act === 7
                  ? glassStage(frame, glassDefeatedFrame)
                  : palaceStage(frame, palaceDefeatedFrame)
    if (stage !== 'waves' && stage !== 'remix') return null
    const sections =
      act === 2
        ? MOONJELLY_SECTIONS
        : act === 3
          ? trenchSections(trenchRoute, rescuedNemi)
          : act === 4
            ? ROSEFIN_SECTIONS
            : act === 5
              ? WRECK_SECTIONS
              : act === 6
                ? CROWN_REEF_SECTIONS
                : act === 7
                  ? GLASS_SECTIONS
                  : PALACE_SECTIONS
    return { act, frame, sections }
  }
  /** The Act's own clock: Act I runs on the global tick, later Acts count from their first frame. */
  function actFrame(act: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9) {
    return act === 1
      ? tick
      : act === 2
        ? moonFrame()
        : act === 3
          ? trenchFrame()
          : act === 4
            ? rosefinFrame()
            : act === 5
              ? wreckFrame()
              : act === 6
                ? reefFrame()
                : act === 7
                  ? glassFrame()
                  : act === 8
                    ? palaceFrame()
                    : finaleFrame()
  }
  /** The six rescue flags and the armada count, for the ending and the credits. */
  function finaleFlags(): FinaleFlags {
    return {
      ...palaceFlags(),
      securedSalvage: trenchRoute === 'vault' && routeSettled,
    }
  }
  /** What the crew carries into the palace from earlier Acts. */
  function palaceFlags(): PalaceFlags {
    return {
      rescuedNemi,
      rescuedCourier,
      freedDepot:
        wreckRoute === 'depot' &&
        wreckSettled &&
        podsSaved >= WRECK_FORK.podsToFree,
      stoppedRelay:
        reefRoute === 'relay' && reefSettled && pylonsDown >= CROWN_REEF_PYLONS,
      rescuedNavigator,
      captivesFreed,
    }
  }
  function livingShips() {
    return ships.slice(0, activePlayers).filter((ship) => ship.lives > 0)
  }
  /** Frames rested at Act V's memorial, or null before it (or once Act VI has launched). */
  function restingFrames() {
    if (wreckDefeatedFrame === null || reefStart !== null) return null
    const rested = wreckFrame() - wreckDefeatedFrame - WRECK.aftermathFrames
    return rested >= 0 ? rested : null
  }

  /** Leave the memorial for Act VI: the crew's allegiance, one bounded repair (a shield each), then the Crown Reef. */
  function launchCrownReef() {
    // The turn: where the living crew flies as it launches is its choice (t-040).
    allegiance = allegianceFor(livingShips().map((ship) => ship.y))
    options.sound.play('rainbowFork')
    feat(allegiance === 'rebel' ? 'rebel-road' : 'loyal-road')
    announce(RAINBOW_ALLEGIANCE_LABEL[allegiance])
    reefStart = tick
    shots.length = 0
    pickups.length = 0
    enemyShots.length = 0
    survivors.length = 0
    for (const ship of livingShips())
      ship.shield = Math.min(shieldCap, ship.shield + 1)
  }

  /** Act VI's fork: where the living crew flies at the decision frame picks the route. */
  function chooseReefRoute() {
    reefRoute = reefRouteFor(livingShips().map((ship) => ship.y))
    options.sound.play('rainbowFork')
    announce(reefRoute === 'relay' ? 'DAMAGE RELAY' : 'SHIELD CACHE')
  }

  /** The rejoin: a broken relay pays out and powers the crew up; the cache refills every shield. */
  function settleReefRoute() {
    reefSettled = true
    const stopped = reefRoute === 'relay' && pylonsDown >= CROWN_REEF_PYLONS
    if (reefRoute === 'relay') {
      if (stopped) score += CROWN_REEF_FORK.relayScore
      for (const ship of livingShips()) ship.power = Math.min(3, ship.power + 1)
    } else {
      for (const ship of livingShips()) {
        ship.shield = shieldCap
        ship.charge = Math.min(100, ship.charge + 50)
      }
    }
    announce(
      reefRoute === 'relay'
        ? stopped
          ? `RELAY STOPPED +${CROWN_REEF_FORK.relayScore} · POWER UP`
          : `RELAY STILL LIVE · POWER UP`
        : 'SHIELD CACHE · SHIELDS FULL',
    )
    options.sound.play('pickup')
  }

  /** The Crown's heart is spent: its weapons fall silent and the final choice opens. */
  function subdueCrown() {
    if (!crown) return
    explode(crown.x, crown.y, true, '#fff2a8')
    crown = null
    choiceFrame = 0
    enemyShots.length = 0
    score += 9000
    for (const ship of ships.slice(0, activePlayers))
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    options.sound.play('level')
  }

  /**
   * The loyal crew flew high through the Crown's plea: it stands down, spares the Crown and turns on the empire
   * at the last (PLOT-MOTHERLAND: "a late chance to stand down"). The final choice opens on the rebel road.
   */
  function standDown() {
    if (!crown) return
    crown = null
    stoodDown = true
    allegiance = 'rebel'
    choiceFrame = 0
    enemyShots.length = 0
    for (const ship of ships.slice(0, activePlayers))
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    announce('STOOD DOWN')
    options.sound.play('extra')
  }

  /** Frames into the Crown's plea while it pleads (the A09.PLEA scene), else null. */
  function pleaElapsed(): number | null {
    return crown && crown.plea > 0 ? CROWN_PLEA.frames - crown.plea : null
  }

  /** The whole crew fell in the prism corridors: the escape starts again, the choice kept. */
  function restartEscape() {
    escapeFrame = 0
    shots.length = 0
    enemyShots.length = 0
    pickups.length = 0
    for (let seat = 0; seat < activePlayers; seat++) {
      Object.assign(ships[seat]!, createShip(seat), {
        invulnerable: RAINBOW_CONTINUE.invulnerableFrames,
      })
    }
    options.sound.play('level')
  }

  function defeatLeviathan() {
    if (!leviathan || palaceDefeatedFrame !== null) return
    explode(leviathan.x, leviathan.y, true, '#ffd27a')
    leviathan = null
    palaceDefeatedFrame = palaceFrame()
    // The freed whale fleet takes every captive still in the palace with it.
    for (const reef of reefs)
      if (reef.kind === 'captive' && !reef.freed) captivesFreed++
    reefs.length = 0
    enemyShots.length = 0
    score += 7000
    for (const ship of ships.slice(0, activePlayers)) {
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    }
    options.sound.play('level')
  }

  /** A broken collar frees its captive: it lifts away and nothing touches it again. */
  function freeCaptive(reef: Reef) {
    if (reef.freed) return
    reef.freed = true
    captivesFreed++
    score += PALACE_CAPTIVE.freeScore
    popups.push({
      x: reef.x,
      y: reef.y - PALACE_CAPTIVE.collarOffset,
      text: `CAPTIVE FREED ${captivesFreed}`,
      age: 0,
    })
    options.sound.play('pickup')
  }

  /** The council (Act VIII's mid-Act TURN): every ally earlier rescues earned adds a shield and charge. */
  function convene() {
    const allies = palaceAllies(palaceFlags()).length
    if (!allies) return
    for (const ship of livingShips()) {
      ship.shield = Math.min(shieldCap, ship.shield + 1)
      ship.charge = Math.min(100, ship.charge + 15 * allies)
    }
    announce(`ALLIES ANSWER ×${allies}`)
    options.sound.play('pickup')
  }

  function defeatGlassEel() {
    if (!glassEel || glassDefeatedFrame !== null) return
    explode(glassEel.x, glassEel.y, true, '#c9f2ff')
    glassEel = null
    glassDefeatedFrame = glassFrame()
    reefs.length = 0
    enemyShots.length = 0
    score += 6500
    for (const ship of ships.slice(0, activePlayers)) {
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    }
    options.sound.play('level')
  }

  /** Act VII's craft move by their own rules. */
  function stepGlassCraft(reef: Reef) {
    if (reef.kind === 'mirror') {
      // Mirror eels weave fast through the canyon and fire once, a solid fan beside its reflection.
      reef.x -= 1.3
      reef.y += Math.sin(tick / 22 + reef.phase) * 0.6
      if (!reef.fired && reef.x < W - 90) {
        reef.fired = true
        fireEnemy(reef)
      }
      return
    }
    if (reef.kind === 'squid') {
      reef.x -= 0.75
      reef.y += Math.sin(tick / 30 + reef.phase) * 0.4
      if (reef.charge === undefined) {
        if (reef.x < W - 80) reef.charge = SQUID.glintFrames
      } else if (reef.charge > 0 && --reef.charge === 0) fireEnemy(reef)
      return
    }
    if (reef.kind === 'harbinger') {
      // The prism warms for the whole warning, then fires; it reloads, then warms again.
      reef.x -= 0.5
      if (reef.charge === undefined) {
        if (reef.x < W - 60) reef.charge = HARBINGER.warmFrames
      } else if (reef.charge > 0) {
        if (--reef.charge === 0) {
          fireEnemy(reef)
          reef.volleys = (reef.volleys ?? 0) + 1
          reef.dive = HARBINGER.reloadFrames
        }
      } else if (reef.dive !== undefined && --reef.dive === 0) {
        reef.charge = HARBINGER.warmFrames
      }
      return
    }
    // Prism pylon: drifts slowly, glows, then refracts a fan.
    reef.x -= 0.4
    reef.dive = (reef.dive ?? 0) + 1
    if (reef.dive % PRISM.cycle === 0) fireEnemy(reef)
  }

  function defeatLanternRay() {
    if (!lanternRay || reefDefeatedFrame !== null) return
    explode(lanternRay.x, lanternRay.y, true, '#ffe08a')
    lanternRay = null
    reefDefeatedFrame = reefFrame()
    reefs.length = 0
    enemyShots.length = 0
    score += 6000
    for (const ship of ships.slice(0, activePlayers)) {
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    }
    options.sound.play('level')
  }

  /** True while a bulwark's shell window is open: only then does its spiral eye take damage. */
  function bulwarkOpen(reef: Reef) {
    return (
      reef.kind === 'bulwark' &&
      reef.dive !== undefined &&
      reef.dive % BULWARK.cycle >= BULWARK.openFrom
    )
  }

  /** Act VI's craft move by their own rules. */
  function stepReefCraft(reef: Reef) {
    if (reef.kind === 'gate') {
      reef.x -= 0.8
      return
    }
    if (reef.kind === 'pylon') {
      reef.x -= 0.45
      return
    }
    if (reef.kind === 'motherdrone') {
      // The Motherland's interceptor glides in, steers onto the nearest pilot's lane and fires two volleys.
      const { glide, steer, firstShotX, secondShotX } = REBEL_ROAD.drone
      reef.x -= glide
      const living = livingShips()
      const target = living.reduce(
        (best, ship) =>
          Math.abs(ship.y - reef.y) < Math.abs(best.y - reef.y) ? ship : best,
        living[0] ?? { y: reef.y },
      )
      reef.y += Math.sign(target.y - reef.y) * steer
      const volleys = reef.volleys ?? 0
      if (
        (volleys === 0 && reef.x < W - firstShotX) ||
        (volleys === 1 && reef.x < W - secondShotX)
      ) {
        reef.volleys = volleys + 1
        reef.fired = true
        fireEnemy(reef)
      }
      return
    }
    if (reef.kind === 'drone') {
      // Interceptors weave toward the nearest pilot and fire once.
      reef.x -= 1.8
      const living = livingShips()
      const target = living.reduce(
        (best, ship) =>
          Math.abs(ship.y - reef.y) < Math.abs(best.y - reef.y) ? ship : best,
        living[0] ?? { y: reef.y },
      )
      reef.y += Math.sign(target.y - reef.y) * 0.45
      if (!reef.fired && reef.x < W - 120) {
        reef.fired = true
        fireEnemy(reef)
      }
      return
    }
    if (reef.kind === 'brood') {
      reef.x -= 0.6
      reef.y += Math.sin(tick / 40 + reef.phase) * 0.25
      if (reef.charge === undefined && reef.x < W - 70)
        reef.charge = BROOD_SHADOW_FRAMES
      else if (
        reef.charge !== undefined &&
        reef.charge > 0 &&
        --reef.charge === 0
      )
        for (const side of [-1, 1]) spawn('drone', reef.y + side * 18, null)
      return
    }
    if (reef.kind === 'turret') {
      reef.x -= 0.55
      if (reef.charge === undefined) {
        if (reef.x < W - 60) reef.charge = TURRET.unfoldFrames
      } else if (reef.charge > 0) {
        if (--reef.charge === 0) {
          fireEnemy(reef)
          reef.dive = TURRET.reloadFrames
        }
      } else if (reef.dive !== undefined && --reef.dive === 0) {
        reef.charge = TURRET.unfoldFrames
      }
      return
    }
    // Bulwark: a steady shell cycle; the window opens on a sweeping barrier.
    reef.x -= 0.5
    reef.dive = (reef.dive ?? 0) + 1
    if (reef.dive % BULWARK.cycle === BULWARK.openFrom) fireEnemy(reef)
  }

  /** Act V's fork: where the living crew flies at the decision frame picks the route. */
  function chooseWreckRoute() {
    wreckRoute = wreckRouteFor(livingShips().map((ship) => ship.y))
    options.sound.play('rainbowFork')
    announce(
      wreckRoute === 'depot' ? 'SURVIVOR DEPOT · 40 SECONDS' : 'ARMORY RAID',
    )
  }

  /** The rejoin: the depot frees its survivors (and repairs shields), the armory arms the crew. */
  function settleWreckRoute() {
    wreckSettled = true
    survivors.length = 0
    if (wreckRoute === 'depot') {
      score += podsSaved * WRECK_FORK.podScore
      for (const ship of livingShips())
        ship.shield = Math.min(shieldCap, ship.shield + 1)
    } else {
      score += WRECK_FORK.armoryScore
      for (const ship of livingShips()) {
        ship.power = Math.min(3, ship.power + 1)
        ship.charge = 100
      }
    }
    announce(
      wreckRoute === 'depot'
        ? `${podsSaved} SURVIVORS · ${podsSaved >= WRECK_FORK.podsToFree ? 'DEPOT FREED' : 'DEPOT LOST'}`
        : `ARMORY RAIDED +${WRECK_FORK.armoryScore} · POWER UP`,
    )
    options.sound.play('pickup')
  }

  function defeatSawtooth() {
    if (!sawtooth || wreckDefeatedFrame !== null) return
    explode(sawtooth.x, sawtooth.y, true, '#ffb38a')
    sawtooth = null
    wreckDefeatedFrame = wreckFrame()
    reefs.length = 0
    enemyShots.length = 0
    score += 5500
    for (const ship of ships.slice(0, activePlayers)) {
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    }
    options.sound.play('level')
  }

  /** Act V's craft move by their own rules. */
  function stepWreckCraft(reef: Reef) {
    if (reef.kind === 'scrap') {
      reef.x -= 0.6
      reef.y += Math.sin(tick / 50 + reef.phase) * 0.3
      return
    }
    if (reef.kind === 'cutter') {
      if (reef.dive !== undefined) {
        reef.x -= CUTTER.chargeSpeed
        return
      }
      if (reef.charge === undefined) {
        reef.x -= 1.2
        if (reef.x < W - 60) {
          // Lock the nearest pilot's lane: the jaws open twice while the cutter slides onto it.
          const living = livingShips()
          const target = living.reduce(
            (best, ship) =>
              Math.abs(ship.y - reef.y) < Math.abs(best.y - reef.y)
                ? ship
                : best,
            living[0] ?? { y: reef.y },
          )
          reef.homeY = Math.max(50, Math.min(220, target.y))
          reef.charge = CUTTER.jawFrames
        }
        return
      }
      reef.x -= 0.2
      reef.y += (reef.homeY! - reef.y) * 0.15
      if (--reef.charge === 0) {
        reef.y = reef.homeY!
        reef.dive = 0
      }
      return
    }
    if (reef.kind === 'hammerhead') {
      reef.pods ??= 3
      if (reef.charge === undefined) {
        reef.x -= 0.9
        if (reef.x < W - 70) reef.charge = HAMMERHEAD.lockFrames
      } else if (reef.charge > 0) {
        reef.x -= 0.3
        if (--reef.charge === 0) fireEnemy(reef)
      } else reef.x -= 0.9
      reef.y += Math.sin(tick / 30 + reef.phase) * 0.3
      return
    }
    // Salvager: drifts in, points its arms, then fires along them and grabs unless a hit jammed it.
    if (reef.charge === undefined) {
      reef.x -= 0.75
      if (reef.x < W - 80) reef.charge = SALVAGER.armFrames
    } else if (reef.charge > 0) {
      reef.x -= 0.25
      if (--reef.charge === 0) {
        fireEnemy(reef)
        if (!reef.jammed) {
          let best = -1
          for (const [i, pickup] of pickups.entries())
            if (
              Math.hypot(pickup.x - reef.x, pickup.y - reef.y) <
                SALVAGER.grabReach &&
              (best < 0 ||
                Math.hypot(pickup.x - reef.x, pickup.y - reef.y) <
                  Math.hypot(
                    pickups[best]!.x - reef.x,
                    pickups[best]!.y - reef.y,
                  ))
            )
              best = i
          if (best >= 0) {
            pickups.splice(best, 1)
            reef.health += SALVAGER.grabArmour
            popups.push({ x: reef.x, y: reef.y - 16, text: 'GRABBED', age: 0 })
          }
        }
      }
    } else reef.x -= 0.75
  }
  /** Frames rested at Act III's salvage dock, or null before it (or once Act IV has launched). */
  function dockedFrames() {
    if (
      trenchDefeatedFrame === null ||
      rosefinStart !== null ||
      nurseryStart !== null
    )
      return null
    const docked = trenchFrame() - trenchDefeatedFrame - TRENCH.aftermathFrames
    return docked >= 0 ? docked : null
  }

  /** Leave the salvage dock for Act IV: one bounded repair (a shield each), then the express. */
  function launchNursery() {
    alternateRoutesSeen |= 1
    nurseryStart = tick
    nurseryHits = 0
    nurseryChoirMask = 0
    nurseryGuardianOutcome = 'waiting'
    guardian = null
    reefs.length = 0
    shots.length = 0
    pickups.length = 0
    enemyShots.length = 0
    announce('X1 · KELP NEBULA')
  }

  function launchRosefin() {
    rosefinStart = tick
    shots.length = 0
    pickups.length = 0
    enemyShots.length = 0
    for (const ship of ships.slice(0, activePlayers))
      if (ship.lives > 0) ship.shield = Math.min(shieldCap, ship.shield + 1)
  }

  function defeatDelphion() {
    if (!delphion || rosefinDefeatedFrame !== null) return
    explode(delphion.x, delphion.y, true, '#9ee7ff')
    delphion = null
    rosefinDefeatedFrame = rosefinFrame()
    reefs.length = 0
    enemyShots.length = 0
    score += 5000
    for (const ship of ships.slice(0, activePlayers)) {
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    }
    options.sound.play('level')
  }

  /** True while a dolphin hangs in the middle after its dive: it takes double damage. */
  function dolphinStaggered(reef: Reef) {
    return (
      reef.kind === 'dolphin' &&
      reef.dive !== undefined &&
      reef.dive > DOLPHIN.diveIn &&
      reef.dive <= DOLPHIN.diveIn + DOLPHIN.stagger
    )
  }

  /** Act IV's craft move by their own rules, and the express current's surges speed them up. */
  function stepRosefinCraft(reef: Reef) {
    const surge =
      1 +
      ((cometActive()
        ? cometSpeed(cometFrame())
        : rosefinSpeed(rosefinFrame())) -
        1) *
        0.6
    if (reef.kind === 'dolphin') {
      reef.homeY ??= reef.y
      if (reef.dive === undefined) {
        reef.x -= 1.05 * surge
        reef.y = reef.homeY + Math.sin(tick / 24 + reef.phase) * 3
        if (!reef.fired && reef.x < W - 70) {
          reef.fired = true
          reef.charge = DOLPHIN.beaconFrames
        } else if (
          reef.charge !== undefined &&
          reef.charge > 0 &&
          --reef.charge === 0
        ) {
          // The beacons have shown for the full warning: fan out and dive.
          reef.dive = 0
          fireEnemy(reef)
        }
        return
      }
      reef.dive++
      const side = reef.homeY < H / 2 ? -1 : 1
      const middle = H / 2 + side * 9
      const across = H - reef.homeY
      const ease = (t: number) => (1 - Math.cos(Math.PI * Math.min(1, t))) / 2
      const out = reef.dive - DOLPHIN.diveIn - DOLPHIN.stagger
      if (reef.dive <= DOLPHIN.diveIn) {
        reef.y =
          reef.homeY + (middle - reef.homeY) * ease(reef.dive / DOLPHIN.diveIn)
        reef.x -= 1.3 * surge
      } else if (out <= 0) {
        reef.y = middle + Math.sin(reef.dive / 3) * 1.5
        reef.x -= 0.35 * surge
      } else {
        reef.y = middle + (across - middle) * ease(out / DOLPHIN.diveOut)
        reef.x -= 1.5 * surge
      }
      return
    }
    if (reef.kind === 'courier') {
      if (reef.charge === undefined) {
        reef.x -= 0.6 * surge
        if (reef.x < W - 24) reef.charge = COURIER_FLICKER_FRAMES
      } else if (reef.charge > 0) {
        // The cargo light flickers while the courier all but holds still.
        reef.charge--
        reef.x -= 0.25
      } else {
        reef.x -= 3.2 * surge
        if (!reef.fired && reef.x < W / 2 + 20) {
          reef.fired = true
          fireEnemy(reef)
        }
      }
      return
    }
    // Eel: drifts in with its barrier lit as a warning, then the barrier goes live.
    reef.x -= (reef.charge === 0 ? 0.75 : 0.9) * surge
    if (reef.charge === undefined && reef.x < W - 20)
      reef.charge = EEL.warningFrames
    else if (reef.charge !== undefined && reef.charge > 0) reef.charge--
  }

  /** The fork: where the living crew flies at the decision frame picks the route. */
  function chooseTrenchRoute() {
    trenchRoute = trenchRouteFor(
      ships
        .slice(0, activePlayers)
        .filter((ship) => ship.lives > 0)
        .map((ship) => ship.y),
    )
    options.sound.play('rainbowFork')
    if (trenchRoute === 'vault') feat('vault-run')
    announce(
      trenchRoute === 'vault'
        ? 'SALVAGE VAULT'
        : rescuedNemi
          ? 'NEMI SIGNAL · LANTERN NURSERY'
          : 'SAFE PASSAGE',
    )
  }

  /** The rejoin: the vault pays out its salvage, the safe passage a shield repair. */
  function settleTrenchRoute() {
    routeSettled = true
    const living = ships
      .slice(0, activePlayers)
      .filter((ship) => ship.lives > 0)
    if (trenchRoute === 'vault') {
      score += TRENCH_FORK.salvageScore
      for (const ship of living) ship.power = Math.min(3, ship.power + 1)
    } else {
      for (const ship of living)
        ship.shield = Math.min(shieldCap, ship.shield + 1)
    }
    announce(
      trenchRoute === 'vault'
        ? `SALVAGE SECURED +${TRENCH_FORK.salvageScore} · POWER UP`
        : 'SAFE PASSAGE · SHIELDS REPAIRED',
    )
    options.sound.play('pickup')
  }

  function defeatClawBoss() {
    if (!clawBoss || trenchDefeatedFrame !== null) return
    explode(clawBoss.x - 17, clawBoss.y, true, '#ffb38a')
    clawBoss = null
    trenchDefeatedFrame = trenchFrame()
    reefs.length = 0
    enemyShots.length = 0
    score += 4500
    for (const ship of ships.slice(0, activePlayers)) {
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    }
    options.sound.play('level')
  }

  function defeatMoonBoss() {
    if (!moonBoss || moonDefeatedFrame !== null) return
    explode(moonBoss.x - 17, moonBoss.y, true, '#d8c4ff')
    moonBoss = null
    moonDefeatedFrame = moonFrame()
    reefs.length = 0
    enemyShots.length = 0
    score += 3500
    for (const ship of ships.slice(0, activePlayers)) {
      ship.invulnerable = Math.max(ship.invulnerable, 240)
    }
    options.sound.play('level')
  }

  function setPlayers(requested: number) {
    activePlayers = addCoopSeats(ships, requested, createShip)
    if (roster) {
      while (roster.length < activePlayers) {
        const free = RAINBOW_PILOTS.findIndex(
          (_, pilot) => !roster!.includes(pilot),
        )
        if (free >= 0) roster.push(free)
      }
    }
    if (selectMenu) {
      selectMenu.pilots = selectMenu.pilots.slice(0, activePlayers)
      while (selectMenu.pilots.length < activePlayers) {
        const free = RAINBOW_PILOTS.findIndex(
          (_, pilot) => !selectMenu!.pilots.includes(pilot),
        )
        if (free >= 0) selectMenu.pilots.push(free)
      }
      selectMenu.row = Math.min(selectMenu.row, activePlayers)
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      if (shots[i]!.seat >= activePlayers) shots.splice(i, 1)
    }
  }

  /** An authored wave member's lane after this run's seeded mirror for its wave (D9). */
  function variedY(y: number, wave: number) {
    return authoredWaves
      ? y
      : rainbowVariedY(y, variationSeed, currentAct(), wave)
  }

  function spawn(
    kind:
      | PinkwakeEnemy
      | MoonjellyEnemy
      | TrenchEnemy
      | RosefinEnemy
      | WreckEnemy
      | ReefEnemy
      | GlassEnemy
      | PalaceEnemy
      | MotherlandEnemy,
    y?: number,
    wave: number | null = null,
    truce = false,
  ) {
    if (wave !== null) {
      waveSpawned.set(wave, (waveSpawned.get(wave) ?? 0) + 1)
      waveLeft.set(wave, (waveLeft.get(wave) ?? 0) + 1)
    }
    reefs.push({
      x: W + 18,
      y: y ?? 40 + options.rng() * (H - 80),
      phase: wave === null ? options.rng() * Math.PI * 2 : wave * 0.9,
      health: Math.max(
        1,
        Math.round(
          coopEnemyHealth(
            (moonStart === null ? ACT_ONE_HEALTH[kind] : undefined) ??
              BASE_HEALTH[kind] ??
              5,
            activePlayers,
          ) * level.craftHp,
        ),
      ),
      kind,
      fired: false,
      wave,
      ...(truce ? { truce: true } : {}),
      ...(craftReload(kind) ? { reload: craftReload(kind) } : {}),
    })
  }

  /** A craft's frames between shots at this difficulty (0: it fires on its own rhythm). */
  function craftReload(kind: string) {
    const table = moonStart === null ? ACT_ONE_RELOAD : LATER_RELOAD
    return Math.round((table[kind] ?? 0) / level.bulletSpeed)
  }

  /** A coral spire (Act I terrain, or a later Act's in its own look) rising on its tick. */
  function spawnSpire(
    spire: { top: boolean; y: number },
    terrain?: ActBeatAct,
  ) {
    reefs.push({
      x: W + 20,
      y: spire.y,
      phase: 0,
      health: 1,
      kind: 'spire',
      fired: true,
      wave: null,
      fromTop: spire.top,
      terrain,
    })
  }

  /** Whether a point lies in a coral spire's column, grown by `pad`. */
  function inSpire(reef: Reef, x: number, y: number, pad: number) {
    if (Math.abs(x - reef.x) > SPIRE.halfWidth + pad) return false
    return reef.fromTop ? y < reef.y + pad : y > reef.y - pad
  }

  /** A mortar glides to its post, lobs its cluster shells at the nearest pilot, then drifts away. */
  function stepMortar(reef: Reef) {
    reef.x -= reef.x > MORTAR.holdX ? MORTAR.glide : MORTAR.drift
    reef.y += Math.sin(tick / 30 + reef.phase) * 0.3
    if ((reef.volleys ?? 0) >= MORTAR.shells) {
      reef.x -= MORTAR.glide - MORTAR.drift
      return
    }
    if (reef.x > W - 30) return
    reef.reload ??= MORTAR.first
    if (--reef.reload > 0) return
    reef.reload = Math.round(MORTAR.every / level.bulletSpeed)
    const living = availableCoopTargets(ships, activePlayers)
    if (!living.length) return
    const target = living.reduce(
      (best, ship) =>
        Math.hypot(ship.x - reef.x, ship.y - reef.y) <
        Math.hypot(best.x - reef.x, best.y - reef.y)
          ? ship
          : best,
      living[0]!,
    )
    const t = MORTAR.flight
    const tx = Math.max(20, Math.min(W - 20, target.x))
    const ty = Math.max(WALL_TOP + 10, Math.min(WALL_BOTTOM - 10, target.y))
    reef.volleys = (reef.volleys ?? 0) + 1
    enemyShots.push({
      x: reef.x - 10,
      y: reef.y - 6,
      vx: (tx - (reef.x - 10)) / t,
      vy: (ty - (reef.y - 6)) / t - (MORTAR.gravity * t) / 2,
      ay: MORTAR.gravity,
      grazed: 0,
      fuse: t,
      burst: 'cluster',
      shell: currentAct(),
      tx,
      ty,
    })
    options.sound.play('shoot')
  }

  /** Plain craft rush in and brake, and the lighter ones slide toward a pilot's lane now and then. */
  function liven(reef: Reef) {
    if (!RUSHING.has(reef.kind)) return
    const rush = (reef.x - (W - LIVEN.rushSpan)) / LIVEN.rushSpan
    if (rush > 0) reef.x -= LIVEN.rush * Math.min(1, rush)
    if (!DARTING.has(reef.kind) || reef.x > W - 40) return
    if ((tick + Math.round(reef.phase * 47)) % LIVEN.every === 0) {
      const living = livingShips()
      if (living.length) {
        const nearest = living.reduce((best, ship) =>
          Math.abs(ship.y - reef.y) < Math.abs(best.y - reef.y) ? ship : best,
        )
        // Close in on a lane from range, never by swerving into a pilot's face.
        if (reef.x - nearest.x < LIVEN.range) return
        const step = Math.max(
          -LIVEN.reach,
          Math.min(LIVEN.reach, nearest.y - reef.y),
        )
        reef.dartY = Math.max(52, Math.min(218, reef.y + step))
      }
    }
    if (reef.dartY !== undefined) {
      reef.y += (reef.dartY - reef.y) * LIVEN.ease
      if (Math.abs(reef.dartY - reef.y) < 0.5) reef.dartY = undefined
    }
  }

  /** A plain craft's own way of swimming (t-033); a clawstrike holds its lane so its mark is its bolt's lane. */
  function swim(reef: Reef) {
    const k = reef.kind
    if (k === 'clawstrike' || k === 'relay') return
    if (k === 'spiral') {
      const a = tick / SWIM.loop.period + reef.phase
      reef.y += Math.sin(a) * SWIM.loop.amp
      reef.x += Math.cos(a) * SWIM.loop.reach
    } else if (k === 'picket')
      reef.y += Math.sin(tick / SWIM.weave.period + reef.phase) * SWIM.weave.amp
    else if (k === 'anchor')
      reef.y +=
        Math.sin(tick / SWIM.wallow.period + reef.phase) * SWIM.wallow.amp
    else if (k === 'urchin') {
      reef.vy ??= Math.sin(reef.phase) >= 0 ? SWIM.roll.speed : -SWIM.roll.speed
      reef.y += reef.vy
      if (reef.y < SWIM.roll.top || reef.y > SWIM.roll.bottom) {
        reef.vy = -reef.vy
        reef.y = Math.max(SWIM.roll.top, Math.min(SWIM.roll.bottom, reef.y))
      }
    } else if (k === 'lantern') {
      const surge =
        Math.max(0, Math.sin(tick / SWIM.pulse.period + reef.phase)) ** 3
      reef.x -= surge * SWIM.pulse.surge
      reef.y += SWIM.pulse.sink - surge * SWIM.pulse.lift
    } else if (k === 'skimmer') {
      const rail = Math.sin(reef.phase) >= 0 ? SWIM.skim.top : SWIM.skim.bottom
      reef.y += (rail - reef.y) * SWIM.skim.ease
    } else if (k === 'coral')
      reef.y += (SWIM.settle.floor - reef.y) * SWIM.settle.ease
    else if (k === 'skate')
      reef.y += Math.sin(tick / SWIM.swoop.period + reef.phase) * SWIM.swoop.amp
    else reef.y += Math.sin(tick / 24 + reef.phase) * 0.55
    reef.y = Math.max(SWIM.top, Math.min(SWIM.bottom, reef.y))
  }

  /** A diver cruises in, locks the nearest pilot's lane with an aimed pellet, then swoops along it. */
  function stepDiver(reef: Reef) {
    if (reef.dive === undefined) {
      reef.x -= DIVER.cruise
      reef.y += Math.sin(tick / 20 + reef.phase) * 0.6
      if (reef.x < W - DIVER.lockFrom) {
        const living = livingShips()
        const target = living.length
          ? living.reduce((best, ship) =>
              Math.abs(ship.y - reef.y) < Math.abs(best.y - reef.y)
                ? ship
                : best,
            )
          : null
        reef.homeY = target ? target.y : reef.y
        reef.dive = 0
        reef.fired = true
        fireEnemy(reef)
      }
      return
    }
    reef.dive++
    reef.x -= Math.min(DIVER.swoop, DIVER.cruise + reef.dive * 0.06)
    reef.y += Math.max(
      -DIVER.steer,
      Math.min(DIVER.steer, (reef.homeY! - reef.y) * 0.06),
    )
  }

  /** A formation that loses no craft to escape or ramming pays a school bonus on its last kill. */
  function creditWave(reef: Reef) {
    if (reef.wave === null) return
    const left = (waveLeft.get(reef.wave) ?? 1) - 1
    waveLeft.set(reef.wave, left)
    const size =
      (reef.wave >= MIRROR_SHOAL.waveBase
        ? SHOAL_WAVE_SIZES[reef.wave - MIRROR_SHOAL.waveBase]
        : reef.wave >= LIGHTHOUSE.waveBase
          ? LIGHTHOUSE_WAVE_SIZES[reef.wave - LIGHTHOUSE.waveBase]
          : reef.wave >= COMET.waveBase
            ? COMET_WAVE_SIZES[reef.wave - COMET.waveBase]
            : reef.wave >= NURSERY.waveBase
              ? NURSERY_WAVE_SIZES[reef.wave - NURSERY.waveBase]
              : reef.wave >= WRECK.waveBase
                ? reef.wave >= PALACE.waveBase
                  ? PALACE_WAVE_SIZES[reef.wave - PALACE.waveBase]
                  : reef.wave >= GLASS.waveBase
                    ? GLASS_WAVE_SIZES[reef.wave - GLASS.waveBase]
                    : reef.wave >= CROWN_REEF.waveBase
                      ? CROWN_REEF_WAVE_SIZES[reef.wave - CROWN_REEF.waveBase]
                      : WRECK_WAVE_SIZES[reef.wave - WRECK.waveBase]
                : reef.wave >= ROSEFIN.waveBase
                  ? ROSEFIN_WAVE_SIZES[reef.wave - ROSEFIN.waveBase]
                  : reef.wave >= TRENCH.waveBase
                    ? TRENCH_WAVE_SIZES[reef.wave - TRENCH.waveBase]
                    : reef.wave >= MOONJELLY.waveBase
                      ? MOONJELLY_WAVE_SIZES[reef.wave - MOONJELLY.waveBase]
                      : PINKWAKE_WAVE_SIZES[reef.wave]) ?? 0
    if (
      left > 0 ||
      size < RAINBOW_LANES.schoolSize ||
      waveSpawned.get(reef.wave) !== size ||
      brokenWaves.has(reef.wave)
    )
      return
    const bonus = size * RAINBOW_LANES.schoolBonusPerCraft
    score += bonus
    schoolBonuses++
    quest('shoal-clear')
    popups.push({ x: reef.x, y: reef.y, text: `SCHOOL +${bonus}`, age: 0 })
  }

  /** Remember the run as it stands when the Act clock reaches one of its checkpoints. */
  function passCheckpoint(
    act: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9,
    frame: number,
  ) {
    const nurseryCheckpoint =
      act === 3 &&
      nurseryActive() &&
      (nurseryFrame() === 0 ||
        NURSERY_FLIGHT_SECTIONS.some(
          (section) => section.from === nurseryFrame(),
        ))
    const cometCheckpoint =
      act === 4 &&
      cometActive() &&
      (cometFrame() === 0 ||
        COMET_SECTIONS.some((section) => section.from === cometFrame()))
    const lighthouseCheckpoint =
      act === 6 &&
      lighthouseActive() &&
      (lighthouseFrame() === 0 ||
        LIGHTHOUSE_SECTIONS.some(
          (section) => section.from === lighthouseFrame(),
        ))
    const shoalCheckpoint =
      act === 7 &&
      shoalActive() &&
      SHOAL_SECTIONS.some((section) => section.from === shoalFrame())
    if (
      !actCheckpointFrames(act).includes(frame) &&
      !nurseryCheckpoint &&
      !cometCheckpoint &&
      !lighthouseCheckpoint &&
      !shoalCheckpoint
    )
      return
    if (checkpoint.act === act && frame <= checkpoint.frame) return
    checkpoint = {
      act,
      frame,
      score,
      rescuedStation,
      rescuedNemi,
      alternateRoutesSeen,
      alternateRoutesCleared,
      trenchRoute,
      routeSettled,
      freedChoir,
      nurseryGuardianOutcome,
      ...(nurseryCheckpoint
        ? {
            nurseryStartedAt: nurseryStart! - trenchStart!,
            nurseryFrame: nurseryFrame(),
            nurseryHits,
            nurseryChoirMask,
          }
        : {}),
      armoryGuardianOutcome,
      pearlWardenOutcome,
      rescuedCourier,
      cadetsHome,
      ...(cometCheckpoint
        ? {
            cometStartedAt: cometStart! - rosefinStart!,
            cometFrame: cometFrame(),
            cometCadetsMask,
            cometGuardianOutcome,
            cometHits,
          }
        : {}),
      wreckRoute,
      wreckSettled,
      podsSaved,
      reefRoute,
      reefSettled,
      pylonsDown,
      rescuedNavigator,
      actContinues,
      ...(lighthouseCheckpoint
        ? {
            lighthouseStartedAt: lighthouseStart! - reefStart!,
            lighthouseFrame: lighthouseFrame(),
            lighthouseLamps,
            lighthouseGuardianOutcome,
            lighthouseHits,
          }
        : {}),
      ...(shoalCheckpoint
        ? {
            shoalStartedAt: shoalStart! - glassStart!,
            shoalFrame: shoalFrame(),
            shoalGuardianOutcome,
            shoalHits,
          }
        : {}),
      captivesFreed,
      schoolBonuses,
      allegiance,
    }
    if (frame > 0) {
      announce('CHECKPOINT', 74)
      // Every checkpoint is kept, so a flight left mid-Act comes back where it was.
      writeSave()
    }
    if (frame === 0 && act >= 2) {
      const cleared = (act - 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
      if (replaySave?.checkpoint.act !== act && !medals[cleared])
        awardMedal(cleared)
      if (replaySave?.checkpoint.act === cleared) {
        replayClear = { act: cleared, medal: medals[cleared]! }
        over = true
        return
      }
      if (act === 9) {
        const flags = palaceFlags()
        if (
          rescuedStation &&
          flags.rescuedNemi &&
          flags.rescuedCourier &&
          flags.freedDepot &&
          flags.stoppedRelay &&
          flags.rescuedNavigator &&
          flags.captivesFreed >= PALACE_CAPTIVES
        )
          earn('no-one-left')
      }
      // The demo keeps one too (the cabinet never stores a demo's), so the flythrough proves it.
      writeSave()
    }
  }

  /** Move an Act's clock on by `frames` (Act I runs on the tick; later Acts count from their start). */
  function advanceAct(act: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, frames: number) {
    if (frames <= 0) return
    if (act === 1) tick += frames
    else if (act === 2) moonStart! -= frames
    else if (act === 3) trenchStart! -= frames
    else if (act === 4) rosefinStart! -= frames
    else if (act === 5) wreckStart! -= frames
    else if (act === 6) reefStart! -= frames
    else if (act === 7) glassStart! -= frames
    else palaceStart! -= frames
  }

  /** A centred segment banner; banners queue, so two never draw over each other (presentation critic R2-02). */
  function announce(text: string, y = 92) {
    popups.push({ x: W / 2, y, text, age: 0, headline: true })
  }

  /** Earn a mastery goal (once a game); the game announces it only the first time ever. */
  function earn(id: string) {
    if (earned.includes(id)) return
    earned.push(id)
    feat(id)
    if (!options.demo && !options.mastery?.includes(id)) {
      const goal = RAINBOW_MASTERY.find((rung) => rung.id === id)
      if (goal) announce(`MASTERY · ${goal.title}`, 112)
    }
    // A goal made of parts (EVERY ENDING) is earned with its last part.
    const held = new Set([...(options.mastery ?? []), ...earned])
    for (const done of partsComplete(RAINBOW_MASTERY, held)) earn(done)
  }

  /** Queue an achievement the moment it happens (never in the demo); the cabinet drains it. */
  function feat(id: string) {
    if (options.demo || !isRainbowFeat(id) || featsSeen.has(id)) return
    featsSeen.add(id)
    feats.push(id)
  }

  function quest(metric: string) {
    if (!options.demo && !replaySave) questMetrics.push(metric)
  }

  /** An Act's medal: gold for no hits, silver for no continues, bronze for the clear. */
  function awardMedal(act: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9) {
    const medal = rainbowMedal(actHits, actContinues)
    medals[act] = medal
    quest('act-clear')
    if (medal === 'gold') quest('gold-act')
    if (act === 9) quest('finale-clear')
    actHits = 0
    actContinues = 0
    announce(`${ACT_NUMERALS[act - 1]} · ${medal.toUpperCase()} MEDAL`, 96)
    if (act === 1) earn('first-light')
    if (medal === 'gold') earn('gold-wing')
    if (activePlayers === 4) feat('full-squadron')
    if (act === 9) for (const id of rainbowMedalFeats(medals)) feat(id)
  }

  /** Keep this Act start for the cabinet: the checkpoint, the difficulty, the guardians met and the medals. */
  function writeSave() {
    const met: RainbowSave['guardians'] = {}
    for (const act of [1, 2, 3, 4, 5, 6, 7, 8] as const)
      if (guardians[act] !== 'waiting')
        met[act] = guardians[act] as 'defeated' | 'escaped'
    savedAct = checkpoint.act
    saveRecord = {
      v: 1,
      difficulty,
      checkpoint: { ...checkpoint },
      guardians: met,
      medals: { ...medals },
      pilot: pick,
      pilots: Array.from({ length: activePlayers }, (_, seat) => pilotOf(seat)),
    }
  }

  /** Fly at `chosen` from the start: its lives, pellets, hulls and score. */
  function setDifficulty(chosen: ArcadeDifficulty) {
    difficulty = chosen
    level = RAINBOW_DIFFICULTY[difficulty]
    for (const ship of ships) ship.lives = level.lives + extraLife
  }

  /**
   * A line of dialogue with the crew's names swapped for the pilots actually flying each seat. Scripts are
   * written for seats in pilot order; a line written for a seat nobody flies (a four-pilot detour script in a
   * smaller crew) goes to the pilot in seat `authored % crew`, so only the crew ever speaks (blind story
   * critic S1, 2026-11-23 PT).
   */
  function crewLine<Line extends { speaker: string; text: string }>(
    line: Line,
  ): Line {
    if ('partyAuthored' in line && line.partyAuthored) return line
    if (
      activePlayers === RAINBOW_PILOTS.length &&
      !pick &&
      (!roster || roster.every((pilot, seat) => pilot === seat))
    )
      return line
    const names = RAINBOW_PILOTS.map((pilot) => pilot.name.split(' ')[0]!)
    const pattern = new RegExp(`\\b(${names.join('|')})\\b`, 'g')
    const swap = (text: string) =>
      text.replace(
        pattern,
        (name) => names[pilotOf(names.indexOf(name) % activePlayers)]!,
      )
    return { ...line, speaker: swap(line.speaker), text: swap(line.text) }
  }

  /** On comms, the lead pilot (seat 1) answers to the crew's call sign (t-044). */
  function callSignFor(speaker: string): string {
    if (!livery?.callSign) return ''
    const lead = RAINBOW_PILOTS[pilotOf(0)]?.name.split(' ')[0]
    return speaker.split(' ')[0] === lead ? ` · ${livery.callSign}` : ''
  }

  /**
   * Continue a saved flight: its difficulty, score, rescues, routes, guardians and medals, with every Act
   * before it flown and its own Act resuming at the saved checkpoint (its first update is that frame).
   */
  function continueFrom(save: RainbowSave) {
    setDifficulty(save.difficulty)
    pick = save.pilot ?? save.pilots?.[0] ?? 0
    roster = save.pilots ? [...save.pilots] : null
    if (roster) {
      while (roster.length < activePlayers) {
        const free = RAINBOW_PILOTS.findIndex(
          (_, pilot) => !roster!.includes(pilot),
        )
        if (free >= 0) roster.push(free)
      }
    }
    const c = save.checkpoint
    score = c.score
    rescuedStation = c.rescuedStation
    rescuedNemi = c.rescuedNemi
    alternateRoutesSeen =
      c.alternateRoutesSeen ??
      Number(c.nurseryFrame !== undefined) |
        (Number(c.cometFrame !== undefined) << 1) |
        (Number(c.lighthouseFrame !== undefined) << 2) |
        (Number(c.shoalFrame !== undefined) << 3)
    alternateRoutesCleared = c.alternateRoutesCleared ?? 0
    trenchRoute = c.trenchRoute
    routeSettled = c.routeSettled
    freedChoir = c.freedChoir ?? false
    nurseryChoirMask = c.nurseryChoirMask ?? 0
    nurseryGuardianOutcome =
      c.nurseryGuardianOutcome ?? (c.act > 3 ? 'escaped' : 'waiting')
    armoryGuardianOutcome =
      c.armoryGuardianOutcome ?? (c.act > 5 ? 'escaped' : 'waiting')
    pearlWardenOutcome =
      c.pearlWardenOutcome ?? (c.act > 6 ? 'escaped' : 'waiting')
    rescuedCourier = c.rescuedCourier
    cadetsHome = c.cadetsHome ?? false
    escortDone = c.act > 4
    wreckRoute = c.wreckRoute
    wreckSettled = c.wreckSettled
    podsSaved = c.podsSaved
    reefRoute = c.reefRoute
    reefSettled = c.reefSettled
    pylonsDown = c.pylonsDown
    rescuedNavigator = c.rescuedNavigator
    actContinues =
      c.actContinues ?? (c.act === 7 && !c.rescuedNavigator ? 1 : 0)
    navigatorDone = c.act > 7
    captivesFreed = c.captivesFreed
    allegiance = c.allegiance ?? null
    schoolBonuses = c.schoolBonuses
    for (const act of [1, 2, 3, 4, 5, 6, 7, 8] as const)
      guardians[act] =
        save.guardians[act] ?? (act < c.act ? 'escaped' : 'waiting')
    Object.assign(medals, save.medals)
    const n = c.act
    const start = (act: number) => (act < n ? 0 : act === n ? 1 : null)
    const beaten = (act: number) => (act < n ? 0 : null)
    defeatedAt = beaten(1)
    moonDefeatedFrame = beaten(2)
    trenchDefeatedFrame =
      c.nurseryFrame !== undefined
        ? c.nurseryStartedAt! - TRENCH.aftermathFrames
        : beaten(3)
    rosefinDefeatedFrame =
      c.cometFrame !== undefined
        ? c.cometStartedAt! - ROSEFIN.aftermathFrames
        : beaten(4)
    wreckDefeatedFrame = beaten(5)
    reefDefeatedFrame =
      c.lighthouseFrame !== undefined
        ? c.lighthouseStartedAt! - CROWN_REEF.aftermathFrames
        : beaten(6)
    glassDefeatedFrame =
      c.shoalFrame !== undefined
        ? c.shoalStartedAt! - GLASS.aftermathFrames
        : beaten(7)
    palaceDefeatedFrame = beaten(8)
    moonStart = start(2)
    trenchStart = start(3)
    nurseryStart =
      c.nurseryFrame !== undefined ? trenchStart! + c.nurseryStartedAt! : null
    nurseryHits = c.nurseryHits ?? 0
    rosefinStart = start(4)
    cometStart =
      c.cometFrame !== undefined ? rosefinStart! + c.cometStartedAt! : null
    cometCadetsMask = c.cometCadetsMask ?? 0
    cometGuardianOutcome = c.cometGuardianOutcome ?? 'waiting'
    cometHits = c.cometHits ?? 0
    wreckStart = start(5)
    reefStart = start(6)
    lighthouseStart =
      c.lighthouseFrame !== undefined
        ? reefStart! + c.lighthouseStartedAt!
        : null
    lighthouseLamps = c.lighthouseLamps ?? 0
    lighthouseGuardianOutcome = c.lighthouseGuardianOutcome ?? 'waiting'
    lighthouseHits = c.lighthouseHits ?? 0
    glassStart = start(7)
    shoalStart =
      c.shoalFrame !== undefined ? glassStart! + c.shoalStartedAt! : null
    shoalGuardianOutcome = c.shoalGuardianOutcome ?? 'waiting'
    shoalHits = c.shoalHits ?? 0
    palaceStart = start(8)
    finaleStart = start(9)
    checkpoint = { ...c }
    savedAct = n
    if (c.frame > 0) {
      // A save from mid-Act: its Act clock picks up at the checkpoint itself, past the escort or the
      // navigator if their pods had already set off, and past a guardian whose section had begun.
      tick = resumeTick(
        c,
        moonStart,
        trenchStart,
        rosefinStart,
        wreckStart,
        reefStart,
        glassStart,
        palaceStart,
        finaleStart,
      )
      if (n === 4 && c.frame > ROSEFIN_ESCORT.podAppears) escortDone = true
      if (n === 7 && c.frame > GLASS_NAVIGATOR.podAppears) navigatorDone = true
      if (
        n !== 9 &&
        guardians[n] === 'waiting' &&
        c.frame > guardianSections[n].from
      )
        guardians[n] = 'escaped'
    }
  }

  /**
   * Continue: rewind the Act clock to the last checkpoint so its authored waves replay, restore every
   * seated pilot, and put the score back where the checkpoint found it. A crew that falls after the boss
   * is already beaten keeps its clear and simply relaunches.
   */
  function resumeFromCheckpoint() {
    continueLeft = 0
    // The lead pilot's "back in" beat as the crew comes back (story critic S16), drawing only.
    announce(
      `${RAINBOW_PILOTS[pilotOf(0)]!.name.split(' ')[0]!.toUpperCase()} · BACK IN THE FIGHT`,
    )
    caches.length = 0
    continues++
    actContinues++
    if (escapeFrame !== null) {
      restartEscape()
      return
    }
    const cleared =
      checkpoint.nurseryFrame !== undefined ||
      checkpoint.cometFrame !== undefined ||
      checkpoint.lighthouseFrame !== undefined ||
      checkpoint.shoalFrame !== undefined
        ? false
        : checkpoint.act === 1
          ? defeatedAt !== null
          : checkpoint.act === 2
            ? moonDefeatedFrame !== null
            : checkpoint.act === 3
              ? trenchDefeatedFrame !== null
              : checkpoint.act === 4
                ? rosefinDefeatedFrame !== null
                : checkpoint.act === 5
                  ? wreckDefeatedFrame !== null
                  : checkpoint.act === 6
                    ? reefDefeatedFrame !== null
                    : checkpoint.act === 7
                      ? glassDefeatedFrame !== null
                      : checkpoint.act === 8
                        ? palaceDefeatedFrame !== null
                        : choiceFrame !== null || finalChoice !== null
    if (!cleared) {
      const waves: ReadonlyArray<{ at: number }> =
        checkpoint.cometFrame !== undefined
          ? COMET_WAVES
          : checkpoint.nurseryFrame !== undefined
            ? NURSERY_WAVES
            : checkpoint.lighthouseFrame !== undefined
              ? LIGHTHOUSE_WAVES
              : checkpoint.shoalFrame !== undefined
                ? SHOAL_WAVES
                : checkpoint.act === 1
                  ? PINKWAKE_WAVES
                  : checkpoint.act === 2
                    ? MOONJELLY_WAVES
                    : checkpoint.act === 3
                      ? TRENCH_ALL_WAVES
                      : checkpoint.act === 4
                        ? ROSEFIN_WAVES
                        : checkpoint.act === 5
                          ? WRECK_ALL_WAVES
                          : checkpoint.act === 6
                            ? CROWN_REEF_ALL_WAVES
                            : checkpoint.act === 7
                              ? GLASS_WAVES
                              : checkpoint.act === 8
                                ? PALACE_WAVES
                                : []
      const base =
        checkpoint.cometFrame !== undefined
          ? COMET.waveBase
          : checkpoint.nurseryFrame !== undefined
            ? NURSERY.waveBase
            : checkpoint.lighthouseFrame !== undefined
              ? LIGHTHOUSE.waveBase
              : checkpoint.shoalFrame !== undefined
                ? MIRROR_SHOAL.waveBase
                : checkpoint.act === 1
                  ? 0
                  : checkpoint.act === 2
                    ? MOONJELLY.waveBase
                    : checkpoint.act === 3
                      ? TRENCH.waveBase
                      : checkpoint.act === 4
                        ? ROSEFIN.waveBase
                        : checkpoint.act === 5
                          ? WRECK.waveBase
                          : checkpoint.act === 6
                            ? CROWN_REEF.waveBase
                            : checkpoint.act === 7
                              ? GLASS.waveBase
                              : PALACE.waveBase
      waves.forEach((entry, index) => {
        const id = base + index
        if (
          entry.at >=
          (checkpoint.cometFrame ??
            checkpoint.nurseryFrame ??
            checkpoint.lighthouseFrame ??
            checkpoint.shoalFrame ??
            checkpoint.frame)
        ) {
          waveSpawned.delete(id)
          waveLeft.delete(id)
          brokenWaves.delete(id)
        } else if ((waveLeft.get(id) ?? 0) > 0) brokenWaves.add(id)
      })
      tick = resumeTick(
        checkpoint,
        moonStart,
        trenchStart,
        rosefinStart,
        wreckStart,
        reefStart,
        glassStart,
        palaceStart,
        finaleStart,
      )
      // Retry restores only branch discoveries earned at the last checkpoint.
      alternateRoutesSeen =
        checkpoint.alternateRoutesSeen ??
        Number(checkpoint.nurseryFrame !== undefined) |
          (Number(checkpoint.cometFrame !== undefined) << 1) |
          (Number(checkpoint.lighthouseFrame !== undefined) << 2) |
          (Number(checkpoint.shoalFrame !== undefined) << 3)
      alternateRoutesCleared = checkpoint.alternateRoutesCleared ?? 0
      // A guardian whose section lies after the checkpoint flies again.
      guardian = null
      if (checkpoint.cometFrame !== undefined) {
        cometStart = rosefinStart! + checkpoint.cometStartedAt!
        cometCadetsMask = checkpoint.cometCadetsMask ?? 0
        cometGuardianOutcome = checkpoint.cometGuardianOutcome ?? 'waiting'
        cometHits = checkpoint.cometHits ?? 0
      }
      if (checkpoint.nurseryFrame !== undefined) {
        nurseryStart = trenchStart! + checkpoint.nurseryStartedAt!
        nurseryHits = checkpoint.nurseryHits ?? 0
        nurseryChoirMask = checkpoint.nurseryChoirMask ?? 0
      }
      if (checkpoint.lighthouseFrame !== undefined) {
        lighthouseStart = reefStart! + checkpoint.lighthouseStartedAt!
        lighthouseLamps = checkpoint.lighthouseLamps ?? 0
        lighthouseGuardianOutcome =
          checkpoint.lighthouseGuardianOutcome ?? 'waiting'
        lighthouseHits = checkpoint.lighthouseHits ?? 0
      }
      if (checkpoint.shoalFrame !== undefined) {
        shoalStart = glassStart! + checkpoint.shoalStartedAt!
        shoalGuardianOutcome = checkpoint.shoalGuardianOutcome ?? 'waiting'
        shoalHits = checkpoint.shoalHits ?? 0
      }
      nurseryGuardianOutcome = checkpoint.nurseryGuardianOutcome ?? 'waiting'
      armoryGuardianOutcome = checkpoint.armoryGuardianOutcome ?? 'waiting'
      pearlWardenOutcome = checkpoint.pearlWardenOutcome ?? 'waiting'
      // The finale has no guardian.
      if (
        checkpoint.act !== 9 &&
        checkpoint.frame <= guardianSections[checkpoint.act].from
      )
        guardians[checkpoint.act] = 'waiting'
      if (boss) bossCarryHp = boss.hp
      if (moonBoss) moonBossCarryHp = moonBoss.hp
      if (clawBoss) clawBossCarryHp = clawBoss.hp
      if (delphion) delphionCarryHp = delphion.hp
      if (sawtooth) sawtoothCarryHp = sawtooth.hp
      if (lanternRay) lanternRayCarryHp = lanternRay.hp
      if (glassEel) glassEelCarryHp = glassEel.hp
      if (leviathan) leviathanCarryHp = leviathan.hp
      if (crown) crownCarryHp = crown.hp
      boss = null
      moonBoss = null
      clawBoss = null
      delphion = null
      sawtooth = null
      lanternRay = null
      glassEel = null
      leviathan = null
      crown = null
      navigator = null
      escort = null
      survivors.length = 0
      station = null
      nemi = null
      score = checkpoint.score
      rescuedStation = checkpoint.rescuedStation
      rescuedNemi = checkpoint.rescuedNemi
      trenchRoute = checkpoint.trenchRoute
      routeSettled = checkpoint.routeSettled
      nurseryGuardianOutcome = checkpoint.nurseryGuardianOutcome ?? 'waiting'
      armoryGuardianOutcome = checkpoint.armoryGuardianOutcome ?? 'waiting'
      pearlWardenOutcome = checkpoint.pearlWardenOutcome ?? 'waiting'
      rescuedCourier = checkpoint.rescuedCourier
      cadetsHome = checkpoint.cadetsHome ?? false
      // The escort replays when the checkpoint is before the pod set off.
      if (checkpoint.act === 4 && checkpoint.frame <= ROSEFIN_ESCORT.podAppears)
        escortDone = rescuedCourier
      wreckRoute = checkpoint.wreckRoute
      wreckSettled = checkpoint.wreckSettled
      podsSaved = checkpoint.podsSaved
      reefRoute = checkpoint.reefRoute
      reefSettled = checkpoint.reefSettled
      pylonsDown = checkpoint.pylonsDown
      lighthouseLamps = checkpoint.lighthouseLamps ?? lighthouseLamps
      lighthouseGuardianOutcome =
        checkpoint.lighthouseGuardianOutcome ?? lighthouseGuardianOutcome
      lighthouseHits = checkpoint.lighthouseHits ?? lighthouseHits
      rescuedNavigator = checkpoint.rescuedNavigator
      actContinues = (checkpoint.actContinues ?? 0) + 1
      // The navigator drifts out again when the checkpoint is before the pod appeared.
      if (
        checkpoint.act === 7 &&
        checkpoint.frame <= GLASS_NAVIGATOR.podAppears
      )
        navigatorDone = rescuedNavigator
      captivesFreed = checkpoint.captivesFreed
      allegiance = checkpoint.allegiance ?? null
      schoolBonuses = checkpoint.schoolBonuses
    }
    reefs.length = 0
    shots.length = 0
    enemyShots.length = 0
    pickups.length = 0
    bursts.length = 0
    popups.length = 0
    for (let seat = 0; seat < activePlayers; seat++) {
      Object.assign(ships[seat]!, createShip(seat), {
        invulnerable: RAINBOW_CONTINUE.invulnerableFrames,
      })
    }
    options.sound.play('level')
  }

  function defeatBoss() {
    if (!boss || defeatedAt !== null) return
    explode(boss.x - 17, boss.y, true, '#ff9fd8')
    boss = null
    defeatedAt = tick
    enemyShots.length = 0
    reefs.length = 0
    score += 2500
    for (const ship of ships.slice(0, activePlayers))
      ship.invulnerable = Math.max(ship.invulnerable, 210)
    options.sound.play('level')
  }

  /** Each ship's focused weapon family (t-010): precise fire that trades away the spread. */
  function fireFocused(ship: Ship, seat: number) {
    const kind = pilotOf(seat)
    const power = ship.power
    if (kind === 0) {
      // Petal Wing's Rose Needle: one fast needle, a twin from power 2.
      const { speed, damage, cooldown } = RAINBOW_FOCUS.needle
      for (const dy of power >= 2 ? [-2, 2] : [0])
        shots.push({
          x: ship.x + 15,
          y: ship.y + dy,
          vx: speed,
          vy: 0,
          seat,
          damage,
          kind: 'needle',
        })
      ship.cooldown = cooldown
    } else if (kind === 1) {
      // Prism Lance's Prism Thread: pierces craft, one more per power level.
      const { speed, damage, pierce, cooldown } = RAINBOW_FOCUS.thread
      shots.push({
        x: ship.x + 15,
        y: ship.y,
        vx: speed,
        vy: 0,
        seat,
        damage,
        kind: 'thread',
        pierce: pierce + power - 1,
      })
      ship.cooldown = cooldown
    } else if (kind === 2) {
      // Halo Fin's Halo Link: the orbit drones' shots cross on the line ahead; power 3 hits harder.
      const { speed, offset, crossAt, cooldown } = RAINBOW_FOCUS.link
      shots.push({
        x: ship.x + 15,
        y: ship.y,
        vx: speed,
        vy: 0,
        seat,
        damage: 1,
        kind: 'link',
      })
      for (const side of [-1, 1])
        shots.push({
          x: ship.x + 10,
          y: ship.y + side * offset,
          vx: speed,
          vy: (-side * offset * speed) / crossAt,
          seat,
          damage: power >= 3 ? 2 : 1,
          kind: 'link',
        })
      ship.cooldown = cooldown
    } else {
      // Comet Crown's Comet Arc: sparks thrown up and down that glance off the walls; power 3 hits harder.
      const { speed, rise, bounces, cooldown } = RAINBOW_FOCUS.arc
      shots.push({
        x: ship.x + 15,
        y: ship.y,
        vx: speed + 1,
        vy: 0,
        seat,
        damage: 1,
        kind: 'arc',
      })
      for (const side of power >= 2 ? [-1, 1] : [-1])
        shots.push({
          x: ship.x + 12,
          y: ship.y,
          vx: speed,
          vy: side * rise,
          seat,
          damage: power >= 3 ? 2 : 1,
          kind: 'arc',
          bounces,
        })
      ship.cooldown = cooldown
    }
  }

  function fire(ship: Ship, seat: number) {
    const kind = pilotOf(seat)
    if (ship.focus) {
      fireFocused(ship, seat)
      return
    }
    const power = ship.power
    const speed = kind === 1 ? 10 : kind === 3 ? 9 : 8
    const damage = kind === 1 ? 2 : 1
    shots.push({ x: ship.x + 15, y: ship.y, vx: speed, vy: 0, seat, damage })
    if (!ship.focus && power >= 2) {
      const spread = kind === 0 ? 1.4 : 1.1
      shots.push({
        x: ship.x + 12,
        y: ship.y - 3,
        vx: 7.4,
        vy: -spread,
        seat,
        damage: 1,
      })
      shots.push({
        x: ship.x + 12,
        y: ship.y + 3,
        vx: 7.4,
        vy: spread,
        seat,
        damage: 1,
      })
    }
    // Halo Fin's side guns join every other volley (gameplay critic r2 G3: with her faster main gun, all
    // five streams every volley made her the strongest ship at full power as well as the support).
    const sideGuns =
      kind === 3 ||
      (kind === 2 && tick % (2 * HALO_FIRE_FRAMES) < HALO_FIRE_FRAMES)
    if (power >= 3 && (kind === 2 || kind === 3) && sideGuns) {
      shots.push({
        x: ship.x + 10,
        y: ship.y - 10,
        vx: 8,
        vy: 0,
        seat,
        damage: 1,
      })
      shots.push({
        x: ship.x + 10,
        y: ship.y + 10,
        vx: 8,
        vy: 0,
        seat,
        damage: 1,
      })
    }
    ship.cooldown = UNFOCUSED_FIRE_FRAMES[kind] ?? 11
  }

  /** X: the pilot's special, on its cooldown. */
  function useSpecial(ship: Ship, seat: number) {
    if (ship.specialCooldown > 0) return
    const kind = pilotOf(seat)
    ship.specialCooldown = RAINBOW_SPECIAL.cooldown
    popups.push({
      x: ship.x,
      y: ship.y - 18,
      text: RAINBOW_LOADOUTS[kind]!.special.toUpperCase(),
      age: 0,
    })
    options.sound.play('extra')
    if (kind === 0) ship.special = RAINBOW_SPECIAL.shield.frames
    else if (kind === 1) ship.special = RAINBOW_SPECIAL.beam.frames
    else if (kind === 2) {
      // Halo Pulse: clear the pellets in reach and hurt every craft it touches (terrain and captives aside).
      const { radius, damage } = RAINBOW_SPECIAL.pulse
      for (let i = enemyShots.length - 1; i >= 0; i--)
        if (
          Math.hypot(enemyShots[i]!.x - ship.x, enemyShots[i]!.y - ship.y) <
          radius
        )
          enemyShots.splice(i, 1)
      for (let i = reefs.length - 1; i >= 0; i--) {
        const reef = reefs[i]!
        if (reef.kind === 'spire' || reef.kind === 'captive' || reef.truce)
          continue
        if (Math.hypot(reef.x - ship.x, reef.y - ship.y) > radius) continue
        reef.health -= damage
        reef.flash = HIT_FLASH_FRAMES
        if (reef.health <= 0) defeat(i, seat)
      }
      sparks.push({
        x: ship.x,
        y: ship.y,
        vx: 0,
        vy: 0,
        age: 0,
        life: 24,
        color: PILOT_COLORS[kind]!,
        size: radius / 24,
        ring: true,
      })
    } else {
      // Comet Volley: a fan of sparks that glance off the walls once.
      const { count, spread, speed, damage } = RAINBOW_SPECIAL.volley
      for (let i = 0; i < count; i++) {
        const angle = (i / (count - 1) - 0.5) * 2 * spread
        shots.push({
          x: ship.x + 12,
          y: ship.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          seat,
          damage,
          kind: 'arc',
          bounces: 1,
        })
      }
    }
  }

  /** A special that lasts: the petal shield eats pellets, the prism beam fires down the lane. */
  function stepSpecial(ship: Ship, seat: number) {
    const kind = pilotOf(seat)
    if (kind === 0) {
      for (let i = enemyShots.length - 1; i >= 0; i--) {
        const bullet = enemyShots[i]!
        if (bullet.ghost) continue
        if (
          Math.hypot(bullet.x - ship.x, bullet.y - ship.y) <
          RAINBOW_SPECIAL.shield.radius
        ) {
          enemyShots.splice(i, 1)
          score += 2
        }
      }
    } else if (kind === 1 && ship.special % RAINBOW_SPECIAL.beam.every === 0) {
      shots.push({
        x: ship.x + 15,
        y: ship.y,
        vx: RAINBOW_SPECIAL.beam.speed,
        vy: 0,
        seat,
        damage: RAINBOW_SPECIAL.beam.damage,
        kind: 'beam',
        pierce: 99,
      })
    }
  }

  /** Y: the pilot's evade, untouchable while it lasts. */
  function useEvade(ship: Ship, seat: number, keys: InputFrame) {
    if (ship.evadeCooldown > 0) return
    const kind = pilotOf(seat)
    ship.evadeCooldown = RAINBOW_EVADE.cooldown
    const dx = Number(keys.held.right) - Number(keys.held.left)
    const dy = Number(keys.held.down) - Number(keys.held.up)
    const length = Math.hypot(dx, dy)
    options.sound.play('blip')
    if (kind === 0) ship.evade = RAINBOW_EVADE.roll
    else if (kind === 1) {
      // Prism Dash: forward unless a direction is held.
      const { frames, step } = RAINBOW_EVADE.dash
      ship.dashX = length ? (dx / length) * step : step
      ship.dashY = length ? (dy / length) * step : 0
      ship.evade = frames + 4
    } else if (kind === 2) {
      // Halo Blink: up unless a direction is held.
      const { reach, safe } = RAINBOW_EVADE.blink
      sparks.push({
        x: ship.x,
        y: ship.y,
        vx: 0,
        vy: 0,
        age: 0,
        life: 14,
        color: PILOT_COLORS[kind]!,
        size: 1,
        ring: true,
      })
      ship.x = Math.max(
        20,
        Math.min(W - 40, ship.x + (length ? (dx / length) * reach : 0)),
      )
      ship.y = Math.max(
        34,
        Math.min(H - 25, ship.y + (length ? (dy / length) * reach : -reach)),
      )
      ship.evade = safe
    } else ship.evade = RAINBOW_EVADE.boost.frames
  }

  function superAttack(seat: number) {
    const kind = pilotOf(seat)
    const ship = ships[seat]!
    if (ship.charge < 100) return
    ship.charge = 0
    supers++
    quest('kitty-nova')
    options.sound.play('rainbowNova')
    feat('kitty-power')
    // The wipe stays whole-screen (the cut-in may cover the comms band only because no pellet is left under
    // it); supers are kept rare by their charge instead: kills refund SUPER_REFUND, grazing does the rest.
    bursts.push({ seat, pilot: kind, x: ship.x, y: ship.y, age: 0 })
    enemyShots.length = 0
    // Bosses lose a share of their hull, so a super matters as much in a four-pilot fight as solo.
    const share = (maxHp: number) =>
      Math.max(1, Math.round(maxHp * (kind === 1 ? 0.05 : 0.035)))
    if (boss && boss.frame > 85) {
      boss.hp -= share(boss.maxHp)
      if (boss.hp <= 0) defeatBoss()
    }
    if (moonBoss && moonBoss.frame > 85) {
      moonBoss.hp -= share(moonBoss.maxHp)
      if (moonBoss.hp <= 0) defeatMoonBoss()
    }
    if (clawBoss && clawBoss.frame > 85) {
      clawBoss.hp -= share(clawBoss.maxHp)
      if (clawBoss.hp <= 0) defeatClawBoss()
    }
    if (delphion && delphion.frame > 85) {
      delphion.hp -= share(delphion.maxHp)
      if (delphion.hp <= 0) defeatDelphion()
    }
    if (sawtooth && sawtooth.frame > 85) {
      sawtooth.hp -= share(sawtooth.maxHp)
      if (sawtooth.hp <= 0) defeatSawtooth()
    }
    if (lanternRay && lanternRay.frame > 85) {
      lanternRay.hp -= share(lanternRay.maxHp)
      if (lanternRay.hp <= 0) defeatLanternRay()
    }
    if (glassEel && glassEel.frame > 85) {
      glassEel.hp -= share(glassEel.maxHp)
      if (glassEel.hp <= 0) defeatGlassEel()
    }
    if (leviathan && leviathan.frame > 85) {
      leviathan.hp -= share(leviathan.maxHp)
      if (leviathan.hp <= 0) defeatLeviathan()
    }
    if (crown && crown.frame > 85 && crown.plea === 0) {
      crown.hp -= share(crown.maxHp)
      if (crown.hp <= 0) subdueCrown()
    }
    if (guardian && guardian.frame > 60) {
      guardian.hp -= share(guardian.maxHp)
      if (guardian.hp <= 0) defeatGuardian(seat)
    }
    for (let i = reefs.length - 1; i >= 0; i--) {
      const reef = reefs[i]!
      if (kind === 1 && reef.x < ship.x) continue
      if (reef.kind === 'spire' || reef.truce) continue
      if (reef.kind === 'captive') {
        freeCaptive(reef)
        continue
      }
      reef.health -= kind === 1 ? 8 : 5
      if (reef.health <= 0) defeat(i, seat, false)
    }
    if (kind === 2) {
      haloRevive(ships, activePlayers, seat, kind)
      for (const ally of ships.slice(0, activePlayers)) {
        ally.shield = Math.min(shieldCap, ally.shield + 1)
        ally.invulnerable = Math.max(ally.invulnerable, 60)
      }
    }
    options.sound.play('extra')
  }

  /**
   * An explosion: a burst of sparks (a boss's is larger and longer, with a shockwave in full motion). Angles and
   * speeds come from the spark's index and the tick, never the game's rng.
   */
  function explode(x: number, y: number, big = false, color = '#ffb3e0') {
    const count = Math.round(
      (big ? RAINBOW_EFFECTS.bossSparks : RAINBOW_EFFECTS.craftSparks) *
        (calm ? RAINBOW_EFFECTS.calmShare : 1),
    )
    const life = big ? RAINBOW_EFFECTS.bossLife : RAINBOW_EFFECTS.craftLife
    if (!calm)
      sparks.push({
        x,
        y,
        vx: 0,
        vy: 0,
        age: 0,
        life: big ? life : 16,
        color: big ? '#fff2a8' : '#ffffff',
        size: big ? 1.6 : 1.3,
        ring: true,
      })
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + tick * 0.37
      const speed = (big ? 1.4 : 0.9) + ((i * 37) % 11) / (big ? 4 : 7)
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: life - ((i * 13) % 10),
        color: i % 3 === 0 ? '#ffffff' : color,
        size: big ? 2.5 : 1.8,
      })
    }
    // The budget: the oldest sparks give way.
    if (sparks.length > RAINBOW_EFFECTS.maxSparks)
      sparks.splice(0, sparks.length - RAINBOW_EFFECTS.maxSparks)
  }

  /** A pickup taken: a ring and sparks in its colour, and its name. */
  function collected(pickup: Pickup) {
    const color =
      pickup.kind === 'power'
        ? '#a5f3fc'
        : pickup.kind === 'shield'
          ? '#f9a8d4'
          : '#fde68a'
    if (!calm)
      sparks.push({
        x: pickup.x,
        y: pickup.y,
        vx: 0,
        vy: 0,
        age: 0,
        life: 18,
        color,
        size: 1.4,
        ring: true,
      })
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2
      sparks.push({
        x: pickup.x,
        y: pickup.y,
        vx: Math.cos(angle) * 1.6,
        vy: Math.sin(angle) * 1.6,
        age: 0,
        life: 20,
        color,
        size: 2,
      })
    }
    if (sparks.length > RAINBOW_EFFECTS.maxSparks)
      sparks.splice(0, sparks.length - RAINBOW_EFFECTS.maxSparks)
    popups.push({
      x: pickup.x,
      y: pickup.y - 12,
      text:
        pickup.kind === 'power'
          ? 'POWER UP'
          : pickup.kind === 'shield'
            ? 'SHIELD +1'
            : 'CHARGE +35',
      age: 0,
    })
  }

  /** A craft destroyed by `seat`; a super's own kills (`refund` false) never recharge it. */
  function defeat(index: number, seat: number, refund = true) {
    const reef = reefs[index]!
    reefs.splice(index, 1)
    explode(reef.x, reef.y)
    score += reef.kind === 'urchin' ? 250 : 125
    if (reef.kind === 'pylon' && reefRoute === 'relay') {
      pylonsDown++
      popups.push({
        x: reef.x,
        y: reef.y,
        text: `PYLON ${pylonsDown}/${CROWN_REEF_PYLONS}`,
        age: 0,
      })
    }
    creditWave(reef)
    clearCount++
    const ship = ships[seat]!
    if (refund)
      ship.charge = Math.min(
        100,
        ship.charge +
          (reef.kind === 'urchin' ? SUPER_REFUND * 2 : SUPER_REFUND),
      )
    if (clearCount % 3 === 0) {
      const kinds: Pickup['kind'][] = ['power', 'shield', 'charge']
      pickups.push({
        x: reef.x,
        y: reef.y,
        kind: kinds[(clearCount / 3 - 1) % 3]!,
      })
    }
    options.sound.play('pop')
  }

  /** A craft fires its pattern, every pellet in the craft's own look (t-032). */
  function fireEnemy(reef: Reef) {
    if (reef.truce) {
      truceHeld++
      return
    }
    const from = enemyShots.length
    fireEnemyPattern(reef)
    dressShots(from, RAINBOW_CRAFT_LOOKS[reef.kind] ?? 'pearl')
  }

  /** Give the pellets fired since `from` a look, unless they already carry one. */
  function dressShots(from: number, look: RainbowShotLook) {
    for (let i = from; i < enemyShots.length; i++) {
      const bullet = enemyShots[i]!
      bullet.look ??= look
      bullet.born ??= tick
    }
  }

  /** A boss or guardian's volley, in its look. */
  function shootAs(look: RainbowShotLook, volley: EnemyShot[]) {
    const from = enemyShots.length
    enemyShots.push(...volley)
    dressShots(from, look)
  }

  function fireEnemyPattern(reef: Reef) {
    const active = availableCoopTargets(ships, activePlayers)
    if (!active.length) return
    const nearestShip = active.reduce(
      (best, ship) =>
        Math.abs(ship.y - reef.y) < Math.abs(best.y - reef.y) ? ship : best,
      active[0]!,
    )
    // During the escort the craft go for the courier pod whenever it is the nearer target.
    const target =
      escort && Math.abs(escort.y - reef.y) < Math.abs(nearestShip.y - reef.y)
        ? escort
        : nearestShip
    const dx = target.x - reef.x
    const dy = target.y - reef.y
    const length = Math.hypot(dx, dy) || 1
    if (reef.kind === 'dolphin') {
      // A three-pellet fan as the dive begins.
      const theta = Math.atan2(dy, dx)
      for (const spread of [-0.24, 0, 0.24])
        enemyShots.push({
          x: reef.x - 8,
          y: reef.y,
          vx: Math.cos(theta + spread) * 1.8,
          vy: Math.sin(theta + spread) * 1.8,
          grazed: 0,
        })
      return
    }
    if (reef.kind === 'courier') {
      // The dash drops a cargo mine that drifts with the current and bursts into a ring.
      enemyShots.push({
        x: reef.x,
        y: reef.y,
        vx: -0.6,
        vy: 0,
        grazed: 0,
        fuse: 70,
        burst: 'ring',
      })
      return
    }
    if (
      reef.kind === 'eel' ||
      reef.kind === 'cutter' ||
      reef.kind === 'scrap' ||
      reef.kind === 'gate' ||
      reef.kind === 'pylon' ||
      reef.kind === 'brood' ||
      reef.kind === 'captive' ||
      reef.kind === 'spire' ||
      reef.kind === 'mortar'
    )
      return
    if (reef.kind === 'mirror') {
      // A solid three-pellet fan, and its reflection across the eel's line: the reflection is only light.
      const theta = Math.atan2(dy, dx)
      for (const ghost of [false, true])
        for (const spread of [-0.2, 0, 0.2]) {
          const angle = ghost ? -(theta + spread) : theta + spread
          enemyShots.push({
            x: reef.x - 8,
            y: reef.y,
            vx: Math.cos(angle) * 1.9,
            vy: Math.sin(angle) * 1.9,
            grazed: 0,
            ...(ghost ? { ghost: true } : {}),
          })
        }
      return
    }
    if (reef.kind === 'squid') {
      // A slow lens pellet that splits in three after a fixed delay.
      enemyShots.push({
        x: reef.x - 8,
        y: reef.y,
        vx: (dx / length) * 1.3,
        vy: (dy / length) * 1.3,
        grazed: 0,
        fuse: SQUID.splitFuse,
        burst: 'split',
      })
      return
    }
    if (reef.kind === 'harbinger') {
      // An old pattern each volley: a lane bolt down the marked line, then a ring bubble at the target.
      if ((reef.volleys ?? 0) % 2 === 0)
        enemyShots.push({
          x: reef.x - 12,
          y: reef.y,
          vx: -4.4,
          vy: 0,
          grazed: 0,
        })
      else
        enemyShots.push({
          x: reef.x - 10,
          y: reef.y,
          vx: (dx / length) * 1.15,
          vy: (dy / length) * 1.15,
          grazed: 0,
          fuse: 75,
          burst: 'ring',
        })
      return
    }
    if (reef.kind === 'prism') {
      // A refracted fan: three pellets toward the target, spread wide.
      const theta = Math.atan2(dy, dx)
      for (const spread of [-0.38, 0, 0.38])
        enemyShots.push({
          x: reef.x - 8,
          y: reef.y,
          vx: Math.cos(theta + spread) * 1.6,
          vy: Math.sin(theta + spread) * 1.6,
          grazed: 0,
        })
      return
    }
    if (reef.kind === 'motherdrone') {
      // A tight three-bolt volley at the target.
      const { volleySpeed, volleySpread } = REBEL_ROAD.drone
      const theta = Math.atan2(dy, dx)
      for (const spread of [-volleySpread, 0, volleySpread])
        enemyShots.push({
          x: reef.x - 8,
          y: reef.y,
          vx: Math.cos(theta + spread) * volleySpeed,
          vy: Math.sin(theta + spread) * volleySpeed,
          grazed: 0,
        })
      return
    }
    if (reef.kind === 'drone') {
      enemyShots.push({
        x: reef.x - 6,
        y: reef.y,
        vx: (dx / length) * 2.3,
        vy: (dy / length) * 2.3,
        grazed: 0,
      })
      return
    }
    if (reef.kind === 'turret') {
      // A five-petal barrage at the target.
      const theta = Math.atan2(dy, dx)
      for (let i = -2; i <= 2; i++)
        enemyShots.push({
          x: reef.x - 6,
          y: reef.y - 8,
          vx: Math.cos(theta + i * 0.16) * 1.7,
          vy: Math.sin(theta + i * 0.16) * 1.7,
          grazed: 0,
        })
      return
    }
    if (reef.kind === 'bulwark') {
      // A slow upright barrier sweeping out of the open window.
      for (let row = -3; row <= 3; row++)
        enemyShots.push({
          x: reef.x - 10,
          y: reef.y + row * 12,
          vx: -1.15,
          vy: row * 0.06,
          grazed: 0,
        })
      return
    }
    if (reef.kind === 'hammerhead') {
      // A missile from each fin pod still attached, curling in from above and below.
      for (const [bit, side] of [
        [1, -1],
        [2, 1],
      ] as const) {
        if (!((reef.pods ?? 0) & bit)) continue
        const y = reef.y + side * HAMMERHEAD.podReach
        const theta = Math.atan2(target.y - y, target.x - reef.x)
        enemyShots.push({
          x: reef.x - 6,
          y,
          vx: Math.cos(theta - side * 0.18) * 1.75,
          vy: Math.sin(theta - side * 0.18) * 1.75,
          grazed: 0,
        })
      }
      return
    }
    if (reef.kind === 'salvager') {
      // Pellets along its four arms, on the diagonals.
      for (let arm = 0; arm < 4; arm++) {
        const theta = Math.PI / 4 + (arm * Math.PI) / 2
        enemyShots.push({
          x: reef.x,
          y: reef.y,
          vx: Math.cos(theta) * 1.6,
          vy: Math.sin(theta) * 1.6,
          grazed: 0,
        })
      }
      return
    }
    if (reef.kind === 'pistol') {
      enemyShots.push({
        x: reef.x - 8,
        y: reef.y,
        vx: (dx / length) * 1.15,
        vy: (dy / length) * 1.15,
        grazed: 0,
        fuse: 75,
        burst: 'ring',
      })
      return
    }
    if (reef.kind === 'angler') {
      // The lure drifts like a pickup and flashes its cross for its last 36 frames.
      enemyShots.push({
        x: reef.x - 8,
        y: reef.y,
        vx: -0.9,
        vy: 0,
        grazed: 0,
        fuse: 100,
        burst: 'cross',
      })
      return
    }
    if (reef.kind === 'skate') {
      // Aim at the pilot's reflection in the nearer wall, so the pellet glances off it once.
      const wall = target.y < H / 2 ? WALL_TOP : WALL_BOTTOM
      const mx = target.x - reef.x
      const my = 2 * wall - target.y - reef.y
      const reach = Math.hypot(mx, my) || 1
      enemyShots.push({
        x: reef.x - 8,
        y: reef.y,
        vx: (mx / reach) * 2.1,
        vy: (my / reach) * 2.1,
        grazed: 0,
        bounces: 1,
      })
      return
    }
    const aim = Math.atan2(dy, dx)
    const volley = (reef.volleys = (reef.volleys ?? 0) + 1)
    const shoot = (
      angle: number,
      speed: number,
      extra: Partial<EnemyShot> = {},
    ) =>
      enemyShots.push({
        x: reef.x - 8,
        y: reef.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        grazed: 0,
        ...extra,
      })
    if (reef.kind === 'picket') {
      // Pre-aim and sidestep: one pellet at the pilot, one where a sidestep (alternating sides) would take her.
      const side = volley % 2 ? 1 : -1
      for (const lead of [0, side * VOLLEY.picketLead])
        shoot(Math.atan2(target.y + lead - reef.y, dx), 2.15)
      return
    }
    if (reef.kind === 'spiral') {
      // Three spokes that turn a little further each volley, so its fire winds into a spiral.
      const { count, turn, speed } = VOLLEY.spokes
      for (let k = 0; k < count; k++)
        shoot(aim + volley * turn + (k / count) * Math.PI * 2, speed)
      return
    }
    if (reef.kind === 'anchor') {
      // An aimed pellet, and a mine bead laid almost still in its lane.
      shoot(aim, 2.15)
      enemyShots.push({
        x: reef.x - 8,
        y: reef.y,
        vx: VOLLEY.mine,
        vy: 0,
        grazed: 0,
      })
      return
    }
    if (reef.kind === 'urchin') {
      // Eight spines from ten slots: the two gaps sit one slot off the pilot's line and opposite it, alternating
      // sides, so slow focus finds the opening.
      const { slots, speed } = VOLLEY.urchin
      const step = (Math.PI * 2) / slots
      const near = Math.round(aim / step) + (volley % 2 ? 1 : -1)
      for (let k = 0; k < slots; k++) {
        const slot = (((k - near) % slots) + slots) % slots
        if (slot === 0 || slot === slots / 2) continue
        shoot(k * step, speed)
      }
      return
    }
    if (reef.kind === 'lantern') {
      // An expanding pulsed ring with one wide gap, swung across the pilot's line volley by volley.
      const { slots, gap, speed, swing } = VOLLEY.lantern
      const step = (Math.PI * 2) / slots
      const centre = aim + ((volley % 3) - 1) * swing
      for (let k = 0; k < slots; k++) {
        const angle = centre + Math.PI + (k - (slots - gap - 1) / 2) * step
        if (k >= slots - gap) continue
        shoot(angle, speed)
      }
      return
    }
    if (reef.kind === 'relay') {
      // A link that stretches as it flies: three pellets down one line at falling speeds.
      for (const speed of VOLLEY.link) shoot(aim, speed)
      return
    }
    if (reef.kind === 'skimmer') {
      // A column of electric beads falling away from its rail.
      const fall = reef.y < H / 2 ? 1 : -1
      for (const vy of VOLLEY.beads.vy)
        enemyShots.push({
          x: reef.x - 4,
          y: reef.y + fall * 8,
          vx: VOLLEY.beads.vx,
          vy: fall * vy,
          grazed: 0,
        })
      return
    }
    if (reef.kind === 'coral') {
      // Two shells lobbed up off the floor that arc back down.
      for (const vx of VOLLEY.lob.vx)
        enemyShots.push({
          x: reef.x - 8,
          y: reef.y - 8,
          vx,
          vy: VOLLEY.lob.vy,
          ay: VOLLEY.lob.gravity,
          grazed: 0,
        })
      return
    }
    shoot(aim, 2.15)
  }

  /** Bring on the Act's guardian once its section opens, unless it was already destroyed or escaped. */
  function summonGuardian(
    act: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
    frame: number,
    section: RainbowGuardianSection,
  ) {
    if (guardian || guardians[act] !== 'waiting') return
    if (
      frame >= section.from &&
      frame < section.to - RAINBOW_GUARDIAN.escapeLead
    ) {
      guardian = createRainbowGuardian(section.kind, activePlayers)
      guardian.maxHp = guardian.hp = Math.max(
        1,
        Math.round(guardian.maxHp * level.bossHp),
      )
    }
  }

  function summonArmorySiren(frame: number) {
    if (guardian || armoryGuardianOutcome !== 'waiting') return
    if (
      frame >= ARMORY_SIREN_WINDOW.from &&
      frame < ARMORY_SIREN_WINDOW.to - RAINBOW_GUARDIAN.escapeLead
    ) {
      guardian = createRainbowGuardian('siren', activePlayers)
      guardian.maxHp = guardian.hp = Math.max(
        1,
        Math.round(guardian.maxHp * level.bossHp),
      )
      announce('ARMORY SIREN')
    }
  }

  function summonPearlWarden(frame: number) {
    if (guardian || pearlWardenOutcome !== 'waiting') return
    if (
      frame >= PEARL_WARDEN_WINDOW.from &&
      frame < PEARL_WARDEN_WINDOW.to - RAINBOW_GUARDIAN.escapeLead
    ) {
      guardian = createRainbowGuardian('warden', activePlayers)
      guardian.maxHp = guardian.hp = Math.max(
        1,
        Math.round(guardian.maxHp * level.bossHp),
      )
      announce('PEARL WARDEN')
    }
  }

  function defeatGuardian(seat: number) {
    if (!guardian) return
    const { x, y, kind } = guardian
    quest('guardian-down')
    explode(x, y, true)
    guardian = null
    const act = currentAct()
    // The Nursery guardian is a second earned encounter, not Act III's first guardian.
    if (act === 4 && kind === 'herder' && cometActive()) {
      cometGuardianOutcome = 'defeated'
      cometStart! -= Math.max(
        0,
        COMET_GUARDIAN.to - GUARDIAN_SKIP_LEAD - cometFrame(),
      )
    } else if (act === 6 && kind === 'lampkeeper') {
      lighthouseGuardianOutcome = 'defeated'
      lighthouseStart! -= Math.max(
        0,
        LIGHTHOUSE_GUARDIAN.to - GUARDIAN_SKIP_LEAD - lighthouseFrame(),
      )
    } else if (act === 7 && kind === 'shoalkoi') {
      shoalGuardianOutcome = 'defeated'
      if (shoalStart !== null)
        shoalStart -= Math.max(
          0,
          SHOAL_GUARDIAN.to - GUARDIAN_SKIP_LEAD - shoalFrame(),
        )
    } else if (act === 3 && (kind === 'matriarch' || kind === 'kelpwarden')) {
      nurseryGuardianOutcome = 'defeated'
      if (nurseryActive())
        nurseryStart! -= Math.max(
          0,
          NURSERY_GUARDIAN.to - GUARDIAN_SKIP_LEAD - nurseryFrame(),
        )
      else {
        const window = nurseryGuardianWindow(
          TRENCH_FORK.decideAt,
          TRENCH_FORK.rejoinAt,
        )
        advanceAct(3, window.to - GUARDIAN_SKIP_LEAD - trenchFrame())
      }
    } else if (act === 5 && kind === 'siren') {
      armoryGuardianOutcome = 'defeated'
      advanceAct(5, ARMORY_SIREN_WINDOW.to - GUARDIAN_SKIP_LEAD - wreckFrame())
    } else if (act === 6 && kind === 'warden') {
      pearlWardenOutcome = 'defeated'
      advanceAct(6, PEARL_WARDEN_WINDOW.to - GUARDIAN_SKIP_LEAD - reefFrame())
    } else if (act !== 9) {
      guardians[act] = 'defeated'
      // Nothing flies in a guardian's section, so once it falls the Act moves on after a short breath.
      advanceAct(
        act,
        guardianSections[act].to - GUARDIAN_SKIP_LEAD - actFrame(act),
      )
    }
    if (Object.values(guardians).every((outcome) => outcome === 'defeated'))
      earn('guardian-breaker')
    // Like a boss, a destroyed guardian takes its pellets with it.
    enemyShots.length = 0
    score += RAINBOW_GUARDIAN.bonus
    const ship = ships[seat]
    if (ship) ship.charge = Math.min(100, ship.charge + 30)
    const kinds: Pickup['kind'][] = ['power', 'shield', 'charge']
    kinds.forEach((kind, i) =>
      pickups.push({ x: x - 12 + i * 12, y: y - 12 + i * 12, kind }),
    )
    options.sound.play('extra')
  }

  function hitShip(ship: Ship) {
    // The attract-mode flythrough must be able to reach its authored boss and
    // second Act rather than silently losing every autonomous pilot.
    if (options.demo || ship.invulnerable > 0 || ship.evade > 0) return
    if (cometActive()) cometHits++
    else if (nurseryActive()) nurseryHits++
    else if (lighthouseActive()) lighthouseHits++
    else if (shoalActive()) shoalHits++
    else actHits++
    ship.invulnerable = 90
    shipHitAt.set(ship, tick)
    ship.shield--
    if (ship.shield > 0) options.sound.play('rainbowShield')
    if (ship.shield <= 0) {
      ship.lives--
      if (ship.lives > 0) options.sound.play('rainbowHurt')
      // Her painted hit pose flashes over the ship for a moment (t-030), drawing only.
      if (ship.lives > 0)
        hitCards[ships.indexOf(ship)] = RAINBOW_HIT_CARD_FRAMES
      ship.shield = shieldCap
      // The power level lost with the life falls just ahead as a Recovery Cache (U12) for four seconds.
      if (ship.power > 1 && ship.lives > 0)
        caches.push({
          x: Math.min(W - 30, ship.x + RECOVERY_CACHE.ahead),
          y: ship.y,
          seat: ships.indexOf(ship),
          age: 0,
        })
      ship.power = Math.max(1, ship.power - 1)
      if (
        !options.demo &&
        ships.slice(0, activePlayers).every((candidate) => candidate.lives <= 0)
      )
        continueLeft = RAINBOW_CONTINUE.countdownFrames
    }
    options.sound.play('pop')
  }

  function update(input: InputFrame, seated = [input]) {
    if (over) return
    if (resumeMenu) {
      // Up or down picks; A (after a beat, so the press that started the game doesn't choose) confirms.
      const keys = [input, ...seated]
      if (keys.some((frame) => frame?.pressed.up || frame?.pressed.down))
        resumeMenu.pick = resumeMenu.pick ? 0 : 1
      if (
        ++resumeMenu.frame > RESUME_MENU_GRACE &&
        keys.some((frame) => frame?.pressed.a)
      ) {
        const chosen = resumeMenu
        resumeMenu = null
        if (chosen.pick === 0) continueFrom(chosen.save)
        else if (options.selectScreen) selectMenu = newSelect()
        options.sound.play('blip')
      }
      return
    }
    if (selectMenu) {
      // Each pilot seat is independently selectable; the last row chooses difficulty.
      const keys = [input, ...seated]
      const pressed = (button: 'up' | 'down' | 'left' | 'right' | 'a') =>
        keys.some((frame) => frame?.pressed[button])
      const direction = Number(pressed('down')) - Number(pressed('up'))
      if (direction) {
        selectMenu.row =
          (selectMenu.row + direction + activePlayers + 1) % (activePlayers + 1)
        options.sound.play('blip')
      }
      const step = Number(pressed('right')) - Number(pressed('left'))
      if (step) {
        if (selectMenu.row === activePlayers) {
          selectMenu.difficulty = Math.max(
            0,
            Math.min(
              ARCADE_DIFFICULTIES.length - 1,
              selectMenu.difficulty + step,
            ),
          )
        } else if (selectMenu.row === 0 && !selectMenu.customized) {
          // Preserve the old single-pilot rotation until another seat is edited.
          selectMenu.pilot =
            (selectMenu.pilot + step + RAINBOW_PILOTS.length) %
            RAINBOW_PILOTS.length
          selectMenu.pilots = Array.from(
            { length: activePlayers },
            (_, seat) => (seat + selectMenu!.pilot) % RAINBOW_PILOTS.length,
          )
        } else {
          const seat = selectMenu.row
          const previous = selectMenu.pilots[seat]!
          let candidate =
            (previous + step + RAINBOW_PILOTS.length) % RAINBOW_PILOTS.length
          for (let tried = 0; tried < RAINBOW_PILOTS.length; tried++) {
            if (
              !selectMenu.pilots.some(
                (pilot, index) => index !== seat && pilot === candidate,
              )
            )
              break
            candidate =
              (candidate + step + RAINBOW_PILOTS.length) % RAINBOW_PILOTS.length
          }
          if (candidate === previous) {
            // Four pilots fill every seat: swap roles without duplicating ships.
            candidate =
              (previous + step + RAINBOW_PILOTS.length) % RAINBOW_PILOTS.length
            const other = selectMenu.pilots.indexOf(candidate)
            if (other >= 0) selectMenu.pilots[other] = previous
          }
          selectMenu.pilots[seat] = candidate
          selectMenu.pilot = selectMenu.pilots[0]!
          selectMenu.customized = true
        }
        options.sound.play('blip')
      }
      if (++selectMenu.frame > RESUME_MENU_GRACE && pressed('a')) {
        roster = [...selectMenu.pilots]
        pick = roster[0]!
        setDifficulty(ARCADE_DIFFICULTIES[selectMenu.difficulty]!)
        selectMenu = null
        options.sound.play('start')
      }
      return
    }
    // The failure ending: Lilt closes the run; A ends it after a beat, or it ends by itself.
    if (failFrame !== null) {
      failFrame++
      if (
        failFrame >= RAINBOW_FAILURE.holdFrames ||
        (failFrame >= RAINBOW_FAILURE.minFrames &&
          [input, ...seated].some((keys) => keys?.pressed.a))
      )
        over = true
      return
    }
    // The whole crew is down: the world holds still while the CONTINUE? countdown runs.
    if (continueLeft > 0) {
      const waited =
        RAINBOW_CONTINUE.countdownFrames - continueLeft >= CONTINUE_GRACE_FRAMES
      if (waited && [input, ...seated].some((keys) => keys?.pressed.a))
        resumeFromCheckpoint()
      else if (--continueLeft === 0) {
        failFrame = 0
        options.sound.play('die')
      }
      return
    }
    tick++
    // A boss changing phase gets its own cue (t-012), whichever boss is on screen.
    const phase = bossPhase()
    if (phase > lastBossPhase) options.sound.play('rainbowPhase')
    lastBossPhase = phase
    for (let i = bursts.length - 1; i >= 0; i--)
      if (++bursts[i]!.age > BURST_FRAMES) bursts.splice(i, 1)
    stepRainbowPopups(popups, POPUP_FRAMES)
    for (const reef of reefs) if (reef.flash) reef.flash--
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i]!
      spark.x += spark.vx
      spark.y += spark.vy
      spark.vx *= 0.94
      spark.vy *= 0.94
      if (++spark.age >= spark.life) sparks.splice(i, 1)
    }
    if (
      moonStart === null &&
      defeatedAt !== null &&
      tick - defeatedAt >= PINKWAKE.aftermathFrames
    ) {
      moonStart = tick
      shots.length = 0
      pickups.length = 0
      station = null
    }
    if (
      trenchStart === null &&
      moonDefeatedFrame !== null &&
      moonFrame() - moonDefeatedFrame >= MOONJELLY.aftermathFrames
    ) {
      trenchStart = tick
      shots.length = 0
      pickups.length = 0
      nemi = null
    }
    if (
      wreckStart === null &&
      cometStart === null &&
      rosefinDefeatedFrame !== null &&
      rosefinFrame() - rosefinDefeatedFrame >= ROSEFIN.aftermathFrames
    ) {
      if (
        cometDetourFor(
          livingShips().map((ship) => ship.y),
          rescuedCourier,
          rosefinDefeatedFrame !== null,
        )
      ) {
        cometStart = tick
        alternateRoutesSeen |= 2
        cometCadetsMask = 0
        cometGuardianOutcome = 'waiting'
        cometHits = 0
        reefs.length = 0
        enemyShots.length = 0
        announce('X2 · CORAL COMET')
      } else wreckStart = tick
      shots.length = 0
      pickups.length = 0
      escort = null
    }
    if (cometActive() && cometFrame() >= COMET.end) {
      alternateRoutesCleared |= 2
      cadetsHome = cometFullWing(cometCadetsMask)
      if (cadetsHome) {
        score += 3000
        announce('FULL WING · +3000')
      }
      wreckStart = tick
      actHits = 0
      actContinues = 0
      reefs.length = 0
      enemyShots.length = 0
      shots.length = 0
      pickups.length = 0
    }
    if (
      finaleStart === null &&
      palaceDefeatedFrame !== null &&
      palaceFrame() - palaceDefeatedFrame >= PALACE.aftermathFrames
    ) {
      // ACT-STRUCTURE: one authored safe transition from the palace straight into the finale.
      finaleStart = tick
      shots.length = 0
      pickups.length = 0
    }
    if (
      palaceStart === null &&
      shoalStart === null &&
      glassDefeatedFrame !== null &&
      glassFrame() - glassDefeatedFrame >= GLASS.aftermathFrames
    ) {
      const unlocked = mirrorShoalRouteUnlocked(rescuedNavigator, actContinues)
      if (
        mirrorShoalDetourFor(
          livingShips().map((ship) => ship.y),
          unlocked,
        )
      ) {
        awardMedal(7)
        shoalStart = tick
        alternateRoutesSeen |= 8
        reefs.length = 0
        enemyShots.length = 0
        announce('X4 · MIRROR SHOAL')
        passCheckpoint(7, glassFrame())
      } else {
        palaceStart = tick
      }
      shots.length = 0
      pickups.length = 0
    }
    if (shoalActive() && shoalFrame() >= MIRROR_SHOAL.end) {
      alternateRoutesCleared |= 8
      if (mirrorShoalMedalEarned(shoalHits)) {
        score += 3000
        announce('STILL WATER · +3000')
      }
      palaceStart = tick
      actHits = 0
      actContinues = 0
      reefs.length = 0
      enemyShots.length = 0
      shots.length = 0
      pickups.length = 0
    }
    if (
      glassStart === null &&
      lighthouseStart === null &&
      reefDefeatedFrame !== null &&
      reefFrame() - reefDefeatedFrame >= CROWN_REEF.aftermathFrames
    ) {
      if (
        lighthouseDetourFor(
          livingShips().map((ship) => ship.y),
          lighthouseRouteUnlocked(reefRoute, reefSettled, pylonsDown),
        )
      ) {
        lighthouseStart = tick
        alternateRoutesSeen |= 4
        reefs.length = 0
        enemyShots.length = 0
        announce('X3 · SUNKEN LIGHTHOUSE')
      } else {
        glassStart = tick
      }
      shots.length = 0
      pickups.length = 0
    }
    if (lighthouseActive() && lighthouseFrame() >= LIGHTHOUSE.end) {
      alternateRoutesCleared |= 4
      if (lighthouseMedalEarned(lighthouseLamps)) {
        score += 3000
        announce('SIX LIGHTS · +3000')
      }
      glassStart = tick
      actHits = 0
      actContinues = 0
      reefs.length = 0
      enemyShots.length = 0
      shots.length = 0
      pickups.length = 0
    }
    const rested = restingFrames()
    if (
      rested !== null &&
      (rested >= CROWN_REEF.restMaxFrames ||
        (rested >= CROWN_REEF.restMinFrames &&
          [input, ...seated].some((keys) => keys?.pressed.a)))
    )
      launchCrownReef()
    if (nurseryActive() && nurseryFrame() >= NURSERY_FLIGHT.end) {
      alternateRoutesCleared |= 1
      freedChoir = choirFreed(nurseryChoirMask)
      if (freedChoir) {
        score += KELP_CHOIR.fullRescueBonus
        announce('CHOIR FREED · +3000')
      }
      if (nurseryGuardianOutcome === 'defeated') {
        score += 1500
        announce('KELP WARDEN CLEAR · +1500', 76)
      }
      launchRosefin()
      actHits = 0
      actContinues = 0
      reefs.length = 0
      enemyShots.length = 0
    }
    const docked = dockedFrames()
    if (
      docked !== null &&
      (docked >= ROSEFIN.dockMaxFrames ||
        (docked >= ROSEFIN.dockMinFrames &&
          [input, ...seated].some((keys) => keys?.pressed.a)))
    ) {
      if (
        nurseryDetourFor(
          livingShips().map((ship) => ship.y),
          rescuedNemi,
          routeSettled && trenchDefeatedFrame !== null,
        )
      )
        launchNursery()
      else launchRosefin()
    }
    const flying = flyingAct()
    if (flying)
      for (const spire of actTerrain(flying.act, flying.sections, flying.frame))
        spawnSpire({ top: spire.top, y: laneY(spire.tip) }, flying.act)
    if (moonStart === null) {
      const stage = pinkwakeStage(tick, defeatedAt)
      if (defeatedAt === null) {
        passCheckpoint(1, tick)
        summonGuardian(1, tick, PINKWAKE_GUARDIAN)
      }
      if (stage === 'waves') {
        for (const entry of pinkwakeSpawns(tick)) {
          spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
        }
        for (const spire of pinkwakeSpires(tick)) spawnSpire(spire)
        if (tick === PINKWAKE.stationAppears) station = { x: W + 18, y: 190 }
      } else if (stage === 'turn' && tick === PINKWAKE.turnStarts) {
        reefs.length = 0
        enemyShots.length = 0
      } else if (stage === 'boss' && !boss) {
        boss = createPinkwakeBoss(bossHp(BOSS_MAX_HP))
        if (bossCarryHp !== null) boss.hp = Math.min(boss.hp, bossCarryHp)
      }
    } else if (trenchStart === null) {
      const frame = moonFrame()
      const stage = moonjellyStage(frame, moonDefeatedFrame)
      if (moonDefeatedFrame === null) {
        passCheckpoint(2, frame)
        summonGuardian(2, frame, MOONJELLY_GUARDIAN)
      }
      if (stage === 'waves' || stage === 'remix') {
        for (const entry of moonjellySpawns(frame)) {
          spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
        }
        if (frame === MOONJELLY.nemiAppears) {
          nemi = { x: W + 16, y: 158 }
        }
      } else if (
        (stage === 'turn' && frame === MOONJELLY.turnStarts) ||
        (stage === 'approach' && frame === MOONJELLY.approachStarts)
      ) {
        reefs.length = 0
        enemyShots.length = 0
      } else if (stage === 'boss' && !moonBoss && moonDefeatedFrame === null) {
        moonBoss = createMoonjellyBoss(bossHp(AURELIA_MAX_HP))
        if (moonBossCarryHp !== null)
          moonBoss.hp = Math.min(moonBoss.hp, moonBossCarryHp)
      }
    } else if (nurseryActive()) {
      const frame = nurseryFrame()
      passCheckpoint(3, trenchFrame())
      const stage = nurseryFlightPhase(frame)
      if (stage === 'waves') {
        for (const entry of nurserySpawns(frame))
          spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
        const pod = choirPodAvailable(frame, nurseryChoirMask)
        if (pod) {
          const x = choirPodX(frame, pod.at)
          const y = laneY(pod.lane)
          if (
            livingShips().some(
              (ship) => Math.hypot(ship.x - x, ship.y - y) < KELP_CHOIR.reach,
            )
          ) {
            nurseryChoirMask = rescueChoirPod(nurseryChoirMask, pod.id)
            score += KELP_CHOIR.rescueScore
            popups.push({ x, y, text: 'CHOIR SAVED +500', age: 0 })
            options.sound.play('pickup')
          }
        }
      }
      if (
        stage === 'guardian' &&
        guardian === null &&
        nurseryGuardianOutcome === 'waiting' &&
        frame < NURSERY_GUARDIAN.to - RAINBOW_GUARDIAN.escapeLead
      ) {
        guardian = createRainbowGuardian('kelpwarden', activePlayers)
        guardian.maxHp = guardian.hp = Math.max(
          1,
          Math.round(guardian.maxHp * level.bossHp),
        )
      }
      if (stage === 'exit' && frame === NURSERY_GUARDIAN.to) {
        reefs.length = 0
        enemyShots.length = 0
      }
    } else if (rosefinStart === null) {
      const frame = trenchFrame()
      const stage = trenchStage(frame, trenchDefeatedFrame)
      if (trenchDefeatedFrame === null) {
        // Route before checkpoint, so a checkpoint on the fork or rejoin frame keeps what it decided.
        if (frame === TRENCH_FORK.decideAt && trenchRoute === null)
          chooseTrenchRoute()
        if (
          frame === TRENCH_FORK.rejoinAt &&
          trenchRoute !== null &&
          !routeSettled
        )
          settleTrenchRoute()
        passCheckpoint(3, frame)
        summonGuardian(3, frame, TRENCH_GUARDIAN)
      }
      if (stage === 'waves') {
        for (const entry of trenchSpawns(frame, trenchRoute, rescuedNemi)) {
          spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
        }
      } else if (stage === 'turn' && frame === TRENCH.turnStarts) {
        reefs.length = 0
        enemyShots.length = 0
      } else if (
        stage === 'boss' &&
        !clawBoss &&
        trenchDefeatedFrame === null
      ) {
        clawBoss = createClawburstBoss(bossHp(CLAWBURST_MAX_HP))
        if (clawBossCarryHp !== null)
          clawBoss.hp = Math.min(clawBoss.hp, clawBossCarryHp)
      }
    } else if (cometActive()) {
      const frame = cometFrame()
      passCheckpoint(4, rosefinFrame())
      const stage = cometPhase(frame)
      if (stage === 'waves')
        for (const entry of cometSpawns(frame))
          spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
      const cadet = cometCadetAvailable(frame, cometCadetsMask)
      if (cadet) {
        const x = cometCadetX(frame, cadet.at)
        if (
          livingShips().some(
            (ship) =>
              Math.hypot(ship.x - x, ship.y - laneY(cadet.lane)) <
              COMET.trainerReach,
          )
        ) {
          cometCadetsMask = rescueCometCadet(
            cometCadetsMask,
            Number(cadet.id.slice(-1)),
          )
          score += 400
          popups.push({ x, y: laneY(cadet.lane), text: 'CADET HOME', age: 0 })
          options.sound.play('extra')
        }
      }
      if (
        stage === 'guardian' &&
        guardian === null &&
        cometGuardianOutcome === 'waiting' &&
        frame < COMET_GUARDIAN.to - RAINBOW_GUARDIAN.escapeLead
      ) {
        guardian = createRainbowGuardian('herder', activePlayers)
        guardian.maxHp = guardian.hp = Math.max(
          1,
          Math.round(guardian.maxHp * level.bossHp),
        )
      }
      if (stage === 'exit' && frame === COMET_GUARDIAN.to) {
        reefs.length = 0
        enemyShots.length = 0
      }
    } else if (wreckStart === null) {
      const frame = rosefinFrame()
      const stage = rosefinStage(frame, rosefinDefeatedFrame)
      if (rosefinDefeatedFrame === null) {
        passCheckpoint(4, frame)
        summonGuardian(4, frame, ROSEFIN_GUARDIAN)
      }
      if (stage === 'waves') {
        for (const entry of rosefinSpawns(frame)) {
          spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
        }
        if (frame === ROSEFIN_ESCORT.podAppears && !escortDone && !escort)
          escort = {
            x: W + 16,
            y: ROSEFIN_ESCORT.podY,
            hull: ROSEFIN_ESCORT.podHull,
          }
      } else if (stage === 'turn' && frame === ROSEFIN.turnStarts) {
        reefs.length = 0
        enemyShots.length = 0
      } else if (
        stage === 'boss' &&
        !delphion &&
        rosefinDefeatedFrame === null
      ) {
        delphion = createDelphionBoss(bossHp(DELPHION_MAX_HP))
        if (delphionCarryHp !== null)
          delphion.hp = Math.min(delphion.hp, delphionCarryHp)
      }
    } else if (reefStart === null) {
      const frame = wreckFrame()
      const stage = wreckStage(frame, wreckDefeatedFrame)
      if (wreckDefeatedFrame === null) {
        // Route before checkpoint, so a checkpoint on the fork or rejoin frame keeps what it decided.
        if (frame === WRECK_FORK.decideAt && wreckRoute === null)
          chooseWreckRoute()
        if (
          frame === WRECK_FORK.rejoinAt &&
          wreckRoute !== null &&
          !wreckSettled
        )
          settleWreckRoute()
        passCheckpoint(5, frame)
        summonGuardian(5, frame, WRECK_GUARDIAN)
        if (wreckRoute === 'armory') summonArmorySiren(frame)
      }
      if (stage === 'waves') {
        if (armorySirenAllowsWave(frame, wreckRoute, ARMORY_SIREN_WINDOW))
          for (const entry of wreckSpawns(frame, wreckRoute)) {
            spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
          }
        const pod = wreckPodFrames().indexOf(frame)
        if (wreckRoute === 'depot' && !wreckSettled && pod >= 0)
          survivors.push({ x: W + 14, y: 62 + ((pod * 37) % 90) })
      } else if (stage === 'turn' && frame === WRECK.turnStarts) {
        reefs.length = 0
        enemyShots.length = 0
      } else if (stage === 'boss' && !sawtooth && wreckDefeatedFrame === null) {
        sawtooth = createSawtoothBoss(bossHp(SAWTOOTH_MAX_HP))
        if (sawtoothCarryHp !== null)
          sawtooth.hp = Math.min(sawtooth.hp, sawtoothCarryHp)
      }
    } else if (lighthouseActive()) {
      const frame = lighthouseFrame()
      passCheckpoint(6, reefFrame())
      const stage = lighthouseStage(frame)
      if (
        frame >= LIGHTHOUSE_GUARDIAN.from &&
        frame < LIGHTHOUSE_GUARDIAN.to - RAINBOW_GUARDIAN.escapeLead &&
        guardian === null &&
        lighthouseGuardianOutcome === 'waiting'
      ) {
        guardian = createRainbowGuardian('lampkeeper', activePlayers)
        guardian.maxHp = guardian.hp = Math.max(
          1,
          Math.round(guardian.maxHp * level.bossHp),
        )
      }
      if (stage === 'waves') {
        for (const entry of lighthouseSpawns(frame))
          spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
        const lamp = lighthouseCollectibleLamp(frame, lighthouseLamps)
        if (lamp) {
          const lit = livingShips().some(
            (ship) => Math.abs(ship.y - laneY(lamp.lane)) <= 28,
          )
          if (lit) {
            lighthouseLamps = lightLighthouseLamp(
              lighthouseLamps,
              Number(lamp.id.slice(-1)),
            )
            score += 150
            popups.push({
              x: W / 2,
              y: laneY(lamp.lane),
              text: 'LIGHT RESTORED · +150',
              age: 0,
            })
          }
        }
      }
      if (stage === 'turn' && frame === LIGHTHOUSE.turnStarts) {
        reefs.length = 0
        enemyShots.length = 0
      }
    } else if (glassStart === null) {
      const frame = reefFrame()
      const stage = reefStage(frame, reefDefeatedFrame)
      if (reefDefeatedFrame === null) {
        // Route before checkpoint, so a checkpoint on the fork or rejoin frame keeps what it decided.
        if (frame === CROWN_REEF_FORK.decideAt && reefRoute === null)
          chooseReefRoute()
        if (
          frame === CROWN_REEF_FORK.rejoinAt &&
          reefRoute !== null &&
          !reefSettled
        )
          settleReefRoute()
        passCheckpoint(6, frame)
        summonGuardian(6, frame, CROWN_REEF_GUARDIAN)
        if (reefRoute === 'cache') summonPearlWarden(frame)
      }
      if (stage === 'waves') {
        if (pearlWardenAllowsWave(frame, reefRoute, PEARL_WARDEN_WINDOW))
          for (const entry of reefSpawns(frame, reefRoute)) {
            const truce = rebelTruce(allegiance, 6, entry.kind, entry.wave)
            spawn(
              entry.kind,
              variedY(entry.y, entry.wave),
              truce ? null : entry.wave,
              truce,
            )
          }
        for (const escort of rebelEscortSpawns(allegiance, 6, frame, reefRoute))
          spawn(escort.kind, escort.y)
      } else if (stage === 'turn' && frame === CROWN_REEF.turnStarts) {
        reefs.length = 0
        enemyShots.length = 0
      } else if (
        stage === 'boss' &&
        !lanternRay &&
        reefDefeatedFrame === null
      ) {
        lanternRay = createLanternRayBoss(bossHp(LANTERN_RAY_MAX_HP))
        if (lanternRayCarryHp !== null)
          lanternRay.hp = Math.min(lanternRay.hp, lanternRayCarryHp)
      }
    } else if (shoalActive()) {
      const frame = shoalFrame()
      const stage = mirrorShoalStage(frame)
      passCheckpoint(7, glassFrame())
      if (
        stage === 'guardian' &&
        guardian === null &&
        shoalGuardianOutcome === 'waiting' &&
        frame < SHOAL_GUARDIAN.to - RAINBOW_GUARDIAN.escapeLead
      ) {
        guardian = createRainbowGuardian('shoalkoi', activePlayers)
        guardian.maxHp = guardian.hp = Math.max(
          1,
          Math.round(guardian.maxHp * level.bossHp),
        )
      }
      if (stage === 'waves')
        for (const entry of mirrorShoalSpawns(frame))
          spawn(entry.kind, variedY(entry.y, entry.wave), entry.wave)
      if (stage === 'turn' && frame === MIRROR_SHOAL.turnStarts) {
        reefs.length = 0
        enemyShots.length = 0
      }
    } else if (palaceStart === null) {
      const frame = glassFrame()
      const stage = glassStage(frame, glassDefeatedFrame)
      if (glassDefeatedFrame === null) {
        passCheckpoint(7, frame)
        summonGuardian(7, frame, GLASS_GUARDIAN)
        if (
          frame === GLASS_NAVIGATOR.podAppears &&
          !navigatorDone &&
          !navigator
        )
          navigator = { x: W + 16, y: glassNavigatorY(frame) }
      }
      if (stage === 'waves') {
        for (const entry of glassSpawns(frame)) {
          const truce = rebelTruce(allegiance, 7, entry.kind, entry.wave)
          spawn(
            entry.kind,
            variedY(entry.y, entry.wave),
            truce ? null : entry.wave,
            truce,
          )
        }
        for (const escort of rebelEscortSpawns(allegiance, 7, frame))
          spawn(escort.kind, escort.y)
      } else if (stage === 'turn' && frame === GLASS.turnStarts) {
        reefs.length = 0
        enemyShots.length = 0
        navigator = null
      } else if (stage === 'boss' && !glassEel && glassDefeatedFrame === null) {
        glassEel = createGlassEelBoss(bossHp(GLASS_EEL_MAX_HP))
        if (glassEelCarryHp !== null)
          glassEel.hp = Math.min(glassEel.hp, glassEelCarryHp)
      }
    } else if (finaleStart === null) {
      const frame = palaceFrame()
      const stage = palaceStage(frame, palaceDefeatedFrame)
      if (palaceDefeatedFrame === null) {
        if (frame === PALACE.councilAt) convene()
        passCheckpoint(8, frame)
        summonGuardian(8, frame, PALACE_GUARDIAN)
      }
      if (stage === 'waves') {
        // Captives are not a school: they never count toward (or break) a formation bonus.
        for (const entry of palaceSpawns(frame)) {
          const truce = rebelTruce(allegiance, 8, entry.kind, entry.wave)
          spawn(
            entry.kind,
            variedY(entry.y, entry.wave),
            entry.kind === 'captive' || truce ? null : entry.wave,
            truce,
          )
        }
        for (const escort of rebelEscortSpawns(allegiance, 8, frame))
          spawn(escort.kind, escort.y)
      } else if (stage === 'turn' && frame === PALACE.turnStarts) {
        // Hostile craft clear for the approach; captives still drifting keep drifting.
        for (let i = reefs.length - 1; i >= 0; i--)
          if (reefs[i]!.kind !== 'captive') reefs.splice(i, 1)
        enemyShots.length = 0
      } else if (
        stage === 'boss' &&
        !leviathan &&
        palaceDefeatedFrame === null
      ) {
        leviathan = createPrismLeviathanBoss(bossHp(PRISM_LEVIATHAN_MAX_HP))
        if (leviathanCarryHp !== null)
          leviathan.hp = Math.min(leviathan.hp, leviathanCarryHp)
      }
    } else {
      const frame = finaleFrame()
      if (
        choiceFrame === null &&
        escapeFrame === null &&
        finalChoice === null
      ) {
        passCheckpoint(9, frame)
        if (frame >= FINALE.bossStarts && !crown) {
          // The road changes the fight (t-061): rebels take on the Motherland flagship holding the Crown; a loyal
          // crew fights the Crown itself, which pleads once its heart breaks loose.
          crown = createEclipseCrownBoss(
            bossHp(ECLIPSE_CROWN_MAX_HP),
            allegiance === 'rebel' ? 'flagship' : 'crown',
            allegiance === 'loyal',
          )
          if (crownCarryHp !== null) crown.hp = Math.min(crown.hp, crownCarryHp)
        }
      } else if (choiceFrame !== null) {
        // The final choice: nothing fires while the crew flies to its lane.
        for (const ship of livingShips())
          ship.invulnerable = Math.max(ship.invulnerable, 2)
        if (++choiceFrame >= FINALE.choiceFrames) {
          finalChoice = finaleChoiceFor(livingShips().map((ship) => ship.y))
          choiceFrame = null
          escapeFrame = 0
          announce(finalChoice.toUpperCase())
          options.sound.play('extra')
        }
      } else if (escapeFrame !== null) {
        shootAs('eclipse', eclipseEscapeWall(escapeFrame, W + 10))
        if (++escapeFrame >= ECLIPSE_ESCAPE.frames) {
          escapeFrame = null
          endingFrame = 0
          enemyShots.length = 0
          score += FINALE.completeScore
          awardMedal(9)
          earn('the-end')
          // Record the choice and, for new runs, the exact Motherland road.
          // Historical choice-only mastery cannot be attributed to a road.
          for (const memory of rainbowEndingMemoryIds(
            finalChoice ?? 'evacuate',
            allegiance,
            stoodDown,
          ))
            earn(memory)
          if (difficulty === 'hard') earn('ace-of-eclipse')
          // The campaign is over: there is no Act left to continue from.
          saveRecord = null
          savedAct = null
          for (const ship of ships.slice(0, activePlayers))
            ship.invulnerable = Math.max(ship.invulnerable, 99999)
          options.sound.play('level')
        }
      } else if (endingFrame !== null) {
        // The ending, then the credits, then THE END: A closes the run, or it closes by itself.
        endingFrame++
        const endingFrames = finaleLengths().endingFrames
        // The credits open with the route stinger's fanfare when the run earned one (ROUTE-MAP section 6).
        if (
          endingFrame === endingFrames &&
          rainbowRouteStinger(finalChoice ?? 'evacuate', routeFlags(), {
            all: finaleRescues(finaleFlags()) === 6,
            stoppedRelay: finaleFlags().stoppedRelay,
          })
        )
          options.sound.play('rainbowStinger')
        // A moves the ending on a line at a time, once each line has had a moment (t-012).
        const skipTo = [input, ...seated].some((keys) => keys?.pressed.a)
          ? finaleEndingSkip(endingFrame, endingFrames)
          : null
        if (skipTo !== null) endingFrame = skipTo
        // A skips the rest of the credits to THE END.
        const credits = endingFrame - endingFrames
        if (
          credits >= CREDITS_SKIP_GRACE &&
          credits < FINALE.creditFrames &&
          [input, ...seated].some((keys) => keys?.pressed.a)
        )
          endingFrame = endingFrames + FINALE.creditFrames
        const shown = endingFrame - endingFrames - FINALE.creditFrames
        if (
          shown >= FINALE.endHoldFrames ||
          (shown >= FINALE.endMinFrames &&
            [input, ...seated].some((keys) => keys?.pressed.a))
        )
          over = true
      }
    }

    for (let seat = 0; seat < activePlayers; seat++) {
      const ship = ships[seat]!
      const keys = seated[seat] ?? (options.demo || seat === 0 ? input : null)
      if (!keys) continue
      if (ship.lives <= 0) continue
      ship.focus = !options.demo && keys.held.b
      // B: hold to focus, tap to fire the super (gameplay critic D1). A press that becomes a hold never spends it.
      const tapped =
        !options.demo &&
        ((!keys.held.b &&
          superHold[seat]! > 0 &&
          superHold[seat]! <= SUPER_TAP_FRAMES) ||
          (keys.pressed.b && !keys.held.b && superHold[seat] === 0))
      superHold[seat] = keys.held.b ? superHold[seat]! + 1 : 0
      const lastY = ship.y
      const lastX = ship.x
      if (options.demo) {
        ship.y = 135 + Math.sin(tick / 33 + seat) * 56
        // A guardian on screen: the attract demo lines up on it, so it shows the guardian beaten.
        if (guardian && guardian.frame > 60)
          ship.y += (guardian.y + (seat - 1.5) * 8 - ship.y) * 0.7
        // The attract demo flies around the nearest coral spire ahead.
        const spire = reefs
          .filter((reef) => reef.kind === 'spire' && reef.x > ship.x - 30)
          .sort((a, b) => a.x - b.x)[0]
        if (spire && spire.x < ship.x + 150)
          ship.y = spire.fromTop
            ? Math.max(ship.y, spire.y + 26 + seat * 6)
            : Math.min(ship.y, spire.y - 26 - seat * 6)
        // At the Act III fork the attract demo shows both routes: odd crews fly up into the vault,
        // even crews down the safe passage, easing into the channel and back out after the choice.
        const fork = trenchStart === null ? -1 : trenchFrame()
        const lead = Math.min(
          fork - TRENCH_FORK.markFrom,
          TRENCH_FORK.decideAt + 60 - fork,
        )
        if (lead >= 0) {
          const lane =
            (activePlayers % 2 === 1 ? 88 : 182) +
            Math.sin(tick / 33 + seat) * 14
          ship.y += (lane - ship.y) * Math.min(1, lead / 60)
        }
        const wreck = wreckStart === null ? -1 : wreckFrame()
        const wreckLead = Math.min(
          wreck - WRECK_FORK.markFrom,
          (wreckRoute === 'depot' ? WRECK_FORK.rejoinAt : WRECK_FORK.decideAt) +
            60 -
            wreck,
        )
        if (wreckLead >= 0) {
          const lane =
            (activePlayers % 2 === 1 ? 92 : 182) +
            Math.sin(tick / 33 + seat) * (wreckRoute === 'depot' ? 34 : 14)
          ship.y += (lane - ship.y) * Math.min(1, wreckLead / 60)
        }
        // Odd crews on the depot route steer for the nearest survivor pod ahead, so the demo frees the depot
        // however the Act's clock has run (a guardian beaten early moves it on).
        const pod =
          wreckRoute === 'depot' && activePlayers % 2 === 1
            ? survivors.find((p) => p.x > ship.x - 8 && p.x < ship.x + 140)
            : undefined
        // (The demo sets its lane afresh each frame, so ease all the way in as the pod nears.)
        if (pod)
          ship.y += (pod.y - ship.y) * Math.min(1, (ship.x + 140 - pod.x) / 70)
        const reef = reefStart === null ? -1 : reefFrame()
        const reefLead = Math.min(
          reef - CROWN_REEF_FORK.markFrom,
          CROWN_REEF_FORK.decideAt + 60 - reef,
        )
        if (reefLead >= 0) {
          const lane =
            (activePlayers % 2 === 1 ? 88 : 182) +
            Math.sin(tick / 33 + seat) * 14
          ship.y += (lane - ship.y) * Math.min(1, reefLead / 60)
        }
        if (restingFrames() !== null) {
          // At the memorial the attract demo shows both roads: odd crews turn on the empire, even crews stay
          // the course (t-040).
          const lane =
            (activePlayers % 2 === 1 ? 88 : 182) +
            Math.sin(tick / 33 + seat) * 14
          ship.y += (lane - ship.y) * Math.min(1, restingFrames()! / 60)
        }
        if (navigator) {
          // The rescue is optional, so the demo shows both: odd crews meet the pod, even crews hug the
          // floor below the lowest point of its weave and let it drift past.
          const ease = Math.min(1, (W - navigator.x) / 120)
          const lane =
            activePlayers % 2 === 1 ? navigator.y + seat * 6 : 243 - seat * 4
          ship.y += (lane - ship.y) * ease
        }
        if (crown && crown.plea > 0) {
          // The attract demo answers the Crown's plea both ways: a four-pilot crew flies high and stands down,
          // every other crew holds low and fights on.
          const lane = activePlayers === 4 ? 64 + seat * 8 : 182 + seat * 6
          ship.y +=
            (lane - ship.y) * Math.min(1, (CROWN_PLEA.frames - crown.plea) / 60)
        }
        if (choiceFrame !== null) {
          // The attract demo shows every ending: one pilot restores, two evacuate, three sever.
          const lane =
            FINALE_LANES[
              (['restore', 'evacuate', 'sever'] as const)[
                (activePlayers - 1) % 3
              ]!
            ]
          ship.y +=
            (lane + (seat - 1.5) * 6 - ship.y) * Math.min(1, choiceFrame / 90)
        } else if (escapeFrame !== null) {
          // Fly the gap of the wall about to reach the ship, easing from the wall before it.
          const lead = (W + 10 - ship.x) / ECLIPSE_ESCAPE.wallSpeed
          const k = Math.max(
            0,
            Math.ceil((escapeFrame - lead) / ECLIPSE_ESCAPE.wallEvery),
          )
          const next = eclipseEscapeGapY(k * ECLIPSE_ESCAPE.wallEvery)
          const prev = eclipseEscapeGapY(
            Math.max(0, k - 1) * ECLIPSE_ESCAPE.wallEvery,
          )
          const t = Math.min(
            1,
            Math.max(
              0,
              1 -
                (k * ECLIPSE_ESCAPE.wallEvery + lead - escapeFrame) /
                  ECLIPSE_ESCAPE.wallEvery,
            ),
          )
          ship.y = prev + (next - prev) * t + (seat - 1.5) * 4
        }
        // Freeing captives is a choice too: odd crews line up on each collar, even crews fly past.
        const collar = reefs.find(
          (reef) => reef.kind === 'captive' && !reef.freed && reef.x < W - 40,
        )
        if (collar && activePlayers % 2 === 1) {
          const lane = collar.y - PALACE_CAPTIVE.collarOffset + seat * 4
          ship.y += (lane - ship.y) * Math.min(1, (W - 40 - collar.x) / 40)
        }
      } else {
        const dx = Number(keys.held.right) - Number(keys.held.left)
        const dy = Number(keys.held.down) - Number(keys.held.up)
        const length = Math.hypot(dx, dy) || 1
        const speed =
          (ship.focus ? FOCUS_SPEED : SPEED) *
          (ship.evade > 0 && pilotOf(seat) === 3
            ? RAINBOW_EVADE.boost.speed
            : 1)
        ship.x = Math.max(20, Math.min(W - 40, ship.x + (dx / length) * speed))
        ship.y = Math.max(34, Math.min(H - 25, ship.y + (dy / length) * speed))
        if (ship.dashX || ship.dashY) {
          ship.x = Math.max(20, Math.min(W - 40, ship.x + ship.dashX))
          ship.y = Math.max(34, Math.min(H - 25, ship.y + ship.dashY))
          if (ship.evade <= 4) ship.dashX = ship.dashY = 0
        }
      }
      ship.bank += (ship.y - lastY - ship.bank) * 0.25
      ship.thrust += (ship.x - lastX - ship.thrust) * 0.25
      if (ship.cooldown > 0) ship.cooldown--
      if (ship.invulnerable > 0) ship.invulnerable--
      if (hitCards[seat]! > 0) hitCards[seat]!--
      if ((options.demo || keys.held.a) && ship.cooldown === 0) fire(ship, seat)
      if (tapped) superAttack(seat)
      if (!options.demo && keys.pressed.x) useSpecial(ship, seat)
      if (!options.demo && keys.pressed.y) useEvade(ship, seat, keys)
      if (ship.specialCooldown > 0) ship.specialCooldown--
      if (ship.evadeCooldown > 0) ship.evadeCooldown--
      if (ship.evade > 0) ship.evade--
      if (ship.special > 0) {
        ship.special--
        stepSpecial(ship, seat)
      }
    }

    for (const shot of shots) {
      shot.x += shot.vx
      shot.y += shot.vy
      if (shot.bounces && (shot.y < WALL_TOP || shot.y > WALL_BOTTOM)) {
        shot.vy = -shot.vy
        shot.y = Math.max(WALL_TOP, Math.min(WALL_BOTTOM, shot.y))
        shot.bounces--
      }
    }
    for (const reef of reefs) {
      liven(reef)
      if (reef.kind === 'mortar') {
        stepMortar(reef)
        continue
      }
      if (
        reef.kind === 'dolphin' ||
        reef.kind === 'courier' ||
        reef.kind === 'eel'
      ) {
        stepRosefinCraft(reef)
        continue
      }
      if (
        reef.kind === 'cutter' ||
        reef.kind === 'hammerhead' ||
        reef.kind === 'salvager' ||
        reef.kind === 'scrap'
      ) {
        stepWreckCraft(reef)
        if (cometActive()) reef.x -= (cometSpeed(cometFrame()) - 1) * 0.8
        continue
      }
      if (
        reef.kind === 'brood' ||
        reef.kind === 'drone' ||
        reef.kind === 'motherdrone' ||
        reef.kind === 'turret' ||
        reef.kind === 'bulwark' ||
        reef.kind === 'gate' ||
        reef.kind === 'pylon'
      ) {
        stepReefCraft(reef)
        continue
      }
      if (
        reef.kind === 'mirror' ||
        reef.kind === 'squid' ||
        reef.kind === 'harbinger' ||
        reef.kind === 'prism'
      ) {
        stepGlassCraft(reef)
        continue
      }
      if (reef.kind === 'spire') {
        reef.x -= SPIRE.speed
        continue
      }
      if (reef.kind === 'diver') {
        stepDiver(reef)
        continue
      }
      if (reef.kind === 'captive') {
        // A captive drifts with the palace current; once freed it lifts away out of the fight.
        if (reef.freed) {
          reef.x -= 1.2
          reef.y -= 0.9
          if (reef.y < -30) reef.x = -40
        } else {
          reef.x -= PALACE_CAPTIVE.speed
          reef.y += Math.sin(tick / 50 + reef.phase) * 0.2
        }
        continue
      }
      reef.x -=
        reef.kind === 'clawstrike'
          ? 0.7
          : reef.kind === 'pistol'
            ? 0.95
            : reef.kind === 'angler'
              ? 0.8
              : reef.kind === 'skate'
                ? 1.35
                : reef.kind === 'anchor'
                  ? 0.65
                  : reef.kind === 'coral'
                    ? 0.8
                    : reef.kind === 'urchin'
                      ? 0.9
                      : reef.kind === 'lantern'
                        ? 0.75
                        : 1.25
      swim(reef)
      if (!reef.fired && reef.x < W - 50) {
        reef.fired = true
        if (reef.kind === 'clawstrike') reef.charge = CLAWSTRIKE_CHARGE_FRAMES
        else fireEnemy(reef)
      } else if (
        reef.charge !== undefined &&
        reef.charge > 0 &&
        --reef.charge === 0
      )
        // The mark is drawn for the full 36 frames, then the bolt flies down it.
        enemyShots.push({
          x: reef.x - 10,
          y: reef.y,
          vx: -4.4,
          vy: 0,
          grazed: 0,
          look: 'bolt',
          born: tick,
        })
      // Plain craft keep firing while they cross the screen.
      if (reef.reload !== undefined && reef.fired && --reef.reload <= 0) {
        reef.reload = craftReload(reef.kind)
        if (reef.x > 70) fireEnemy(reef)
      }
    }
    if (boss) {
      shootAs(
        RAINBOW_BOSS_LOOKS[1],
        stepPinkwakeBoss(boss, ships.slice(0, activePlayers)),
      )
    }
    const guardianAct = currentAct()
    if (guardian && guardianAct !== 9) {
      const act = guardianAct
      const section =
        guardian.kind === 'herder'
          ? COMET_GUARDIAN
          : guardian.kind === 'lampkeeper'
            ? LIGHTHOUSE_GUARDIAN
            : guardian.kind === 'kelpwarden'
              ? NURSERY_GUARDIAN
              : guardian.kind === 'matriarch'
                ? nurseryGuardianWindow(
                    TRENCH_FORK.decideAt,
                    TRENCH_FORK.rejoinAt,
                  )
                : guardian.kind === 'shoalkoi'
                  ? SHOAL_GUARDIAN
                  : guardian.kind === 'siren'
                    ? ARMORY_SIREN_WINDOW
                    : guardian.kind === 'warden'
                      ? PEARL_WARDEN_WINDOW
                      : guardianSections[act]
      const frame =
        guardian.kind === 'herder'
          ? cometFrame()
          : guardian.kind === 'lampkeeper'
            ? lighthouseFrame()
            : (guardian.kind === 'matriarch' ||
                  guardian.kind === 'kelpwarden') &&
                nurseryActive()
              ? nurseryFrame()
              : guardian.kind === 'shoalkoi'
                ? shoalFrame()
                : actFrame(act)
      shootAs(
        RAINBOW_GUARDIAN_LOOK,
        stepRainbowGuardian(
          guardian,
          ships.slice(0, activePlayers),
          frame >= section.to - RAINBOW_GUARDIAN.escapeLead,
        ),
      )
      if (rainbowGuardianGone(guardian)) {
        const wasNursery =
          guardian.kind === 'matriarch' || guardian.kind === 'kelpwarden'
        const guardianKind = guardian.kind
        guardian = null
        if (wasNursery) nurseryGuardianOutcome = 'escaped'
        else if (guardianKind === 'herder') cometGuardianOutcome = 'escaped'
        else if (guardianKind === 'lampkeeper')
          lighthouseGuardianOutcome = 'escaped'
        else if (guardianKind === 'shoalkoi') shoalGuardianOutcome = 'escaped'
        else if (guardianKind === 'siren') armoryGuardianOutcome = 'escaped'
        else if (guardianKind === 'warden') pearlWardenOutcome = 'escaped'
        else guardians[act] = 'escaped'
      }
    }
    if (moonBoss) {
      shootAs(
        RAINBOW_BOSS_LOOKS[2],
        stepMoonjellyBoss(moonBoss, ships.slice(0, activePlayers)),
      )
    }
    if (clawBoss) {
      shootAs(
        RAINBOW_BOSS_LOOKS[3],
        stepClawburstBoss(clawBoss, ships.slice(0, activePlayers)),
      )
    }
    if (delphion) {
      shootAs(
        RAINBOW_BOSS_LOOKS[4],
        stepDelphionBoss(delphion, ships.slice(0, activePlayers)),
      )
    }
    if (sawtooth) {
      shootAs(
        RAINBOW_BOSS_LOOKS[5],
        stepSawtoothBoss(sawtooth, ships.slice(0, activePlayers)),
      )
      // Phase 2 calls a hammerhead escort above and below the Regent, never more than two at once.
      const escorts = reefs.filter(
        (reef) => reef.kind === 'hammerhead' && reef.wave === null,
      ).length
      for (const y of [70, 200].slice(
        0,
        Math.max(0, sawtooth.summon - escorts),
      ))
        spawn('hammerhead', y, null)
    }
    if (lanternRay) {
      shootAs(
        RAINBOW_BOSS_LOOKS[6],
        stepLanternRayBoss(lanternRay, ships.slice(0, activePlayers)),
      )
      // Each surviving nursery launches an interceptor, never more than four at once.
      const drones = reefs.filter(
        (reef) => reef.kind === 'drone' && reef.wave === null,
      ).length
      for (const y of lanternRay.launches.slice(0, Math.max(0, 4 - drones)))
        spawn('drone', y, null)
    }
    if (glassEel) {
      shootAs(
        RAINBOW_BOSS_LOOKS[7],
        stepGlassEelBoss(glassEel, ships.slice(0, activePlayers)),
      )
    }
    if (leviathan) {
      shootAs(
        RAINBOW_BOSS_LOOKS[8],
        stepPrismLeviathanBoss(leviathan, ships.slice(0, activePlayers)),
      )
    }
    if (crown) {
      shootAs(
        crown.target === 'flagship' ? 'bolt' : RAINBOW_BOSS_LOOKS[9],
        stepEclipseCrownBoss(crown, ships.slice(0, activePlayers)),
      )
      // The flagship launches Motherland drones, never more than four at once.
      const drones = reefs.filter((reef) => reef.kind === 'motherdrone').length
      for (const y of crown.launches.slice(0, Math.max(0, 4 - drones)))
        spawn('motherdrone', y)
      // The plea is over: most living pilots high stands the crew down; otherwise the fight goes on.
      if (crown.pleaEnded) {
        const ys = livingShips().map((ship) => ship.y)
        const high = ys.filter((y) => y < FINALE.restoreBelow).length
        if (high * 2 > ys.length) standDown()
      }
    }
    if (navigator) {
      // The Lost Navigator's pod drifts out of the glass; touching it brings the navigator aboard.
      navigator.x -= GLASS_NAVIGATOR.podSpeed
      navigator.y = glassNavigatorY(glassFrame())
      if (navigator.x < -20) {
        navigator = null
        navigatorDone = true
      } else if (
        livingShips().some(
          (ship) =>
            Math.hypot(ship.x - navigator!.x, ship.y - navigator!.y) <
            GLASS_NAVIGATOR.podReach,
        )
      ) {
        popups.push({
          x: navigator.x,
          y: navigator.y,
          text: `NAVIGATOR ABOARD +${GLASS_NAVIGATOR.rescueScore}`,
          age: 0,
        })
        navigator = null
        navigatorDone = true
        rescuedNavigator = true
        score += GLASS_NAVIGATOR.rescueScore
        for (const ship of livingShips())
          ship.shield = Math.min(shieldCap, ship.shield + 1)
        options.sound.play('pickup')
      }
    }
    for (let i = survivors.length - 1; i >= 0; i--) {
      const pod = survivors[i]!
      pod.x -= 0.8
      if (pod.x < -16) survivors.splice(i, 1)
      else if (
        livingShips().some(
          (ship) => Math.hypot(ship.x - pod.x, ship.y - pod.y) < 24,
        )
      ) {
        survivors.splice(i, 1)
        podsSaved++
        popups.push({
          x: pod.x,
          y: pod.y,
          text: `SURVIVOR ${podsSaved}`,
          age: 0,
        })
        options.sound.play('pickup')
      }
    }
    if (escort) {
      // The courier pod rides the rails; shots that reach it wear its hull down until it crosses the left
      // edge, where it is through and out of the fight.
      escort.x -= ROSEFIN_ESCORT.podSpeed
      escort.y = ROSEFIN_ESCORT.podY + Math.sin(rosefinFrame() / 40) * 14
      for (let bi = enemyShots.length - 1; escort.x >= 0 && bi >= 0; bi--) {
        const bullet = enemyShots[bi]!
        if (
          Math.hypot(bullet.x - escort.x, bullet.y - escort.y) <
          ROSEFIN_ESCORT.podRadius
        ) {
          enemyShots.splice(bi, 1)
          escort.hull--
        }
      }
      if (escort.hull <= 0) {
        popups.push({
          x: escort.x,
          y: escort.y,
          text: 'COURIER POD LOST',
          age: 0,
        })
        escort = null
        escortDone = true
        options.sound.play('pop')
      } else if (escort.x < -20) {
        escort = null
        escortDone = true
        rescuedCourier = true
        score += ROSEFIN_ESCORT.rescueScore
        for (const ship of ships.slice(0, activePlayers))
          ship.charge = Math.min(100, ship.charge + 20)
        popups.push({
          x: 60,
          y: ROSEFIN_ESCORT.podY,
          text: `COURIER SAFE +${ROSEFIN_ESCORT.rescueScore}`,
          age: 0,
        })
        options.sound.play('pickup')
      }
    }
    if (nemi) {
      nemi.x -= 0.95
      if (nemi.x < -16) nemi = null
      else if (
        ships
          .slice(0, activePlayers)
          .some(
            (ship) =>
              ship.lives > 0 &&
              Math.hypot(ship.x - nemi!.x, ship.y - nemi!.y) < 24,
          )
      ) {
        nemi = null
        rescuedNemi = true
        score += 750
        for (const ship of ships.slice(0, activePlayers)) {
          ship.charge = Math.min(100, ship.charge + 20)
        }
        options.sound.play('pickup')
      }
    }
    if (station) {
      station.x -= 0.75
      if (station.x < -18) station = null
      else if (
        ships
          .slice(0, activePlayers)
          .some(
            (ship) =>
              ship.lives > 0 &&
              Math.hypot(ship.x - station!.x, ship.y - station!.y) < 24,
          )
      ) {
        station = null
        rescuedStation = true
        score += 500
        for (const ship of ships.slice(0, activePlayers))
          ship.shield = Math.min(shieldCap, ship.shield + 1)
        options.sound.play('pickup')
      }
    }
    for (let bi = enemyShots.length - 1; bi >= 0; bi--) {
      const bullet = enemyShots[bi]!
      if (bullet.ay !== undefined) {
        bullet.x += bullet.vx
        bullet.y += bullet.vy
        bullet.vy += bullet.ay
      } else {
        bullet.x += bullet.vx * level.bulletSpeed
        bullet.y += bullet.vy * level.bulletSpeed
      }
      if (bullet.bounces && (bullet.y < WALL_TOP || bullet.y > WALL_BOTTOM)) {
        bullet.vy = -bullet.vy
        bullet.y = Math.max(WALL_TOP, Math.min(WALL_BOTTOM, bullet.y))
        bullet.bounces--
      }
      if (bullet.fuse !== undefined && --bullet.fuse <= 0) {
        enemyShots.splice(bi, 1)
        const look = rainbowBurstLook(bullet.burst, bullet.look)
        for (const pellet of burstShots(bullet))
          enemyShots.push({ ...pellet, look, born: tick })
      }
    }
    for (const pickup of pickups) pickup.x -= 0.8

    for (let si = shots.length - 1; si >= 0; si--) {
      const shot = shots[si]!
      if (shot.x > W + 15 || shot.y < 25 || shot.y > H + 10) {
        shots.splice(si, 1)
        continue
      }
      const captive = reefs.find(
        (reef) =>
          reef.kind === 'captive' &&
          !reef.freed &&
          Math.abs(reef.x - shot.x) < PALACE_CAPTIVE.hullHalfWidth &&
          shot.y >
            reef.y -
              PALACE_CAPTIVE.collarOffset -
              PALACE_CAPTIVE.collarRadius &&
          shot.y < reef.y + PALACE_CAPTIVE.hullHalfHeight,
      )
      if (captive) {
        shots.splice(si, 1)
        // Only the collar takes damage; the hull soaks every shot, so a captive is never harmed.
        if (
          Math.hypot(
            shot.x - captive.x,
            shot.y - (captive.y - PALACE_CAPTIVE.collarOffset),
          ) < PALACE_CAPTIVE.collarRadius
        ) {
          captive.health -= shot.damage
          if (captive.health <= 0) freeCaptive(captive)
        }
        continue
      }
      const hitIndex = reefs.findIndex((reef) =>
        shot.struck?.includes(reef) || reef.kind === 'captive' || reef.truce
          ? false
          : reef.kind === 'spire'
            ? inSpire(reef, shot.x, shot.y, 3)
            : reef.kind === 'eel'
              ? Math.abs(reef.x - shot.x) < 8 &&
                Math.abs(reef.y - shot.y) < EEL.half + 6
              : Math.abs(reef.x - shot.x) < 14 &&
                Math.abs(reef.y - shot.y) <
                  (reef.kind === 'hammerhead' ||
                  reef.kind === 'scrap' ||
                  reef.kind === 'bulwark' ||
                  reef.kind === 'pylon'
                    ? 20
                    : 13),
      )
      if (hitIndex >= 0) {
        const reef = reefs[hitIndex]!
        // A Prism Thread passes through craft, but whatever soaks shots stops it like any other.
        const soaks =
          (reef.kind === 'eel' &&
            Math.abs(shot.y - reef.y) < EEL.half - EEL.endReach) ||
          reef.kind === 'scrap' ||
          reef.kind === 'gate' ||
          reef.kind === 'spire' ||
          (reef.kind === 'bulwark' && !bulwarkOpen(reef))
        if (shot.pierce && !soaks) {
          shot.pierce--
          ;(shot.struck ??= []).push(reef)
        } else shots.splice(si, 1)
        // An eel's body soaks shots; only its bright ends take damage.
        if (
          reef.kind === 'eel' &&
          Math.abs(shot.y - reef.y) < EEL.half - EEL.endReach
        )
          continue
        // Wreck slabs soak every shot.
        // Wreck slabs and coral spires soak every shot.
        if (
          reef.kind === 'scrap' ||
          reef.kind === 'gate' ||
          reef.kind === 'spire'
        )
          continue
        // A closed bulwark shell soaks every shot.
        if (reef.kind === 'bulwark' && !bulwarkOpen(reef)) continue
        // A reef turret's stem breaks at double damage.
        if (reef.kind === 'turret' && shot.y > reef.y + 4) {
          reef.health -= shot.damage
          if (reef.health <= 0) {
            defeat(hitIndex, shot.seat)
            continue
          }
        }
        // A shot at a hammerhead's fin pod knocks that pod off instead of hurting the body.
        if (reef.kind === 'hammerhead') {
          const bit = shot.y < reef.y - 7 ? 1 : shot.y > reef.y + 7 ? 2 : 0
          if (bit && (reef.pods ?? 0) & bit) {
            reef.pods = (reef.pods ?? 0) & ~bit
            continue
          }
        }
        // A hit while a salvager's arms are out jams its grab.
        if (reef.kind === 'salvager' && reef.charge && reef.charge > 0)
          reef.jammed = true
        reef.flash = HIT_FLASH_FRAMES
        reef.health -= shot.damage * (dolphinStaggered(reef) ? 2 : 1)
        if (reef.health <= 0) defeat(hitIndex, shot.seat)
        continue
      }
      if (
        guardian &&
        Math.hypot(shot.x - guardian.x, shot.y - guardian.y) <
          RAINBOW_GUARDIAN.hitRadius
      ) {
        shots.splice(si, 1)
        guardian.hp -= shot.damage
        hurtBoss(guardian)
        if (guardian.hp <= 0) defeatGuardian(shot.seat)
        continue
      }
      if (
        boss &&
        boss.frame > 85 &&
        Math.hypot(shot.x - (boss.x - 17), shot.y - boss.y) < 37
      ) {
        shots.splice(si, 1)
        boss.hp -= shot.damage
        hurtBoss(boss)
        if (boss.hp <= 0) defeatBoss()
      }
      if (
        moonBoss &&
        moonBoss.frame > 85 &&
        Math.hypot(shot.x - (moonBoss.x - 17), shot.y - moonBoss.y) < 43
      ) {
        shots.splice(si, 1)
        moonBoss.hp -= shot.damage
        hurtBoss(moonBoss)
        if (moonBoss.hp <= 0) defeatMoonBoss()
      }
      if (
        clawBoss &&
        clawBoss.frame > 85 &&
        Math.hypot(shot.x - (clawBoss.x - 17), shot.y - clawBoss.y) < 40
      ) {
        shots.splice(si, 1)
        // The cracked cannon after a punch takes double damage.
        clawBoss.hp -= shot.damage * (clawburstExposed(clawBoss) ? 2 : 1)
        hurtBoss(clawBoss)
        if (clawBoss.hp <= 0) defeatClawBoss()
        continue
      }
      if (delphion && delphion.frame > 85) {
        const core = delphionCore(delphion)
        const onCore =
          delphionExposed(delphion) &&
          Math.hypot(shot.x - core.x, shot.y - core.y) < DELPHION.coreRadius
        if (
          onCore ||
          delphionTwins(delphion).some(
            (twin) =>
              Math.hypot(shot.x - twin.x, shot.y - twin.y) <
              DELPHION.twinRadius,
          )
        ) {
          shots.splice(si, 1)
          // The exposed link core takes double damage.
          delphion.hp -= shot.damage * (onCore ? 2 : 1)
          hurtBoss(delphion)
          if (delphion.hp <= 0) defeatDelphion()
          continue
        }
      }
      if (sawtooth && sawtooth.frame > 85) {
        const jaw = sawtoothJaw(sawtooth)
        const onJaw =
          sawtoothExposed(sawtooth) &&
          Math.hypot(shot.x - jaw.x, shot.y - jaw.y) < SAWTOOTH.jawRadius
        if (
          onJaw ||
          Math.hypot(shot.x - sawtooth.x, shot.y - sawtooth.y) <
            SAWTOOTH.bodyRadius
        ) {
          shots.splice(si, 1)
          // The open jaw hinge takes double damage.
          sawtooth.hp -= shot.damage * (onJaw ? 2 : 1)
          hurtBoss(sawtooth)
          if (sawtooth.hp <= 0) defeatSawtooth()
          continue
        }
      }
      if (lanternRay && lanternRay.frame > 85) {
        const beacon = lanternRayBeacon(lanternRay)
        const onBeacon =
          lanternRayExposed(lanternRay) &&
          Math.hypot(shot.x - beacon.x, shot.y - beacon.y) <
            LANTERN_RAY.beaconRadius
        const nursery = lanternRayNurseries(lanternRay).findIndex(
          (wing, i) =>
            lanternRay!.nurseries[i]! > 0 &&
            Math.hypot(shot.x - wing.x, shot.y - wing.y) <
              LANTERN_RAY.nurseryRadius,
        )
        if (
          onBeacon ||
          nursery >= 0 ||
          Math.hypot(shot.x - lanternRay.x, shot.y - lanternRay.y) <
            LANTERN_RAY.bodyRadius
        ) {
          shots.splice(si, 1)
          // A nursery takes the hit (and the hull with it); the exposed beacon takes double.
          if (nursery >= 0) {
            lanternRay.nurseries[nursery] = Math.max(
              0,
              lanternRay.nurseries[nursery]! - shot.damage,
            )
            if (lanternRay.nurseries[nursery] === 0)
              popups.push({
                x: lanternRay.x,
                y: lanternRayNurseries(lanternRay)[nursery]!.y,
                text: 'NURSERY OPEN',
                age: 0,
              })
          }
          lanternRay.hp -= shot.damage * (onBeacon ? 2 : 1)
          hurtBoss(lanternRay)
          if (lanternRay.hp <= 0) defeatLanternRay()
          continue
        }
      }
      // Only the outlined Glass Eel is solid: shots pass through its afterimages.
      if (
        glassEel &&
        glassEel.frame > 85 &&
        Math.hypot(shot.x - glassEel.x, shot.y - glassEel.y) <
          GLASS_EEL.bodyRadius
      ) {
        shots.splice(si, 1)
        glassEel.hp -= shot.damage * (glassEelExposed(glassEel) ? 2 : 1)
        hurtBoss(glassEel)
        if (glassEel.hp <= 0) defeatGlassEel()
        continue
      }
      if (crown && crown.frame > 85 && crown.plea === 0) {
        const onHeart =
          Math.hypot(shot.x - crown.heartX, shot.y - crown.heartY) <
          ECLIPSE_CROWN.heartRadius
        const onRing =
          Math.hypot(shot.x - crown.x, shot.y - crown.y) <
          ECLIPSE_CROWN.ringRadius
        if (onHeart || onRing) {
          shots.splice(si, 1)
          // While the heart is free, the crown's ring soaks every shot; only the heart takes damage.
          if (crown.phase === 1 || onHeart) {
            crown.hp -= shot.damage
            if (crown.hp <= 0) subdueCrown()
          }
          continue
        }
      }
      if (leviathan && leviathan.frame > 85) {
        const gem = prismLeviathanGem(leviathan)
        const onGem =
          prismLeviathanExposed(leviathan) &&
          Math.hypot(shot.x - gem.x, shot.y - gem.y) < PRISM_LEVIATHAN.gemRadius
        const lock = prismLeviathanLocks(leviathan).findIndex(
          (spire, i) =>
            leviathan!.locks[i]! > 0 &&
            Math.hypot(shot.x - spire.x, shot.y - spire.y) <
              PRISM_LEVIATHAN.lockRadius,
        )
        if (
          onGem ||
          lock >= 0 ||
          Math.hypot(shot.x - leviathan.x, shot.y - leviathan.y) <
            PRISM_LEVIATHAN.bodyRadius
        ) {
          shots.splice(si, 1)
          // A spire lock takes the hit (and the hull with it); the exposed gem takes double.
          if (lock >= 0) {
            leviathan.locks[lock] = Math.max(
              0,
              leviathan.locks[lock]! - shot.damage,
            )
            if (leviathan.locks[lock] === 0)
              popups.push({
                x: prismLeviathanLocks(leviathan)[lock]!.x,
                y: prismLeviathanLocks(leviathan)[lock]!.y - 8,
                text: `LOCK ${leviathan.locks.filter((l) => l === 0).length}/4 OPEN`,
                age: 0,
              })
          }
          leviathan.hp -= shot.damage * (onGem ? 2 : 1)
          hurtBoss(leviathan)
          if (leviathan.hp <= 0) defeatLeviathan()
          continue
        }
      }
    }

    for (let ei = reefs.length - 1; ei >= 0; ei--) {
      const reef = reefs[ei]!
      if (reef.x < -25) {
        if (reef.wave !== null) brokenWaves.add(reef.wave)
        reefs.splice(ei, 1)
        continue
      }
      if (reef.kind === 'spire') {
        // Terrain: it stays, and a pilot who touches it takes a hit.
        for (const ship of livingShips())
          if (
            ship.invulnerable === 0 &&
            inSpire(reef, ship.x, ship.y, CORE_RADIUS + 2)
          )
            hitShip(ship)
        continue
      }
      if (reef.kind === 'captive' || reef.truce) continue
      const ship = ships
        .slice(0, activePlayers)
        .find(
          (candidate) =>
            candidate.lives > 0 &&
            candidate.invulnerable === 0 &&
            candidate.evade === 0 &&
            (reef.kind === 'eel' && reef.charge === 0
              ? Math.abs(candidate.x - reef.x) < CORE_RADIUS + 5 &&
                Math.abs(candidate.y - reef.y) < EEL.half + CORE_RADIUS
              : Math.hypot(candidate.x - reef.x, candidate.y - reef.y) <
                CORE_RADIUS + 10),
        )
      if (ship) {
        if (reef.wave !== null) brokenWaves.add(reef.wave)
        reefs.splice(ei, 1)
        hitShip(ship)
      }
    }

    if (crown && crown.plea === 0) {
      for (const ship of livingShips()) {
        if (
          ship.invulnerable === 0 &&
          (Math.hypot(ship.x - crown.x, ship.y - crown.y) <
            ECLIPSE_CROWN.ringRadius ||
            Math.hypot(ship.x - crown.heartX, ship.y - crown.heartY) <
              ECLIPSE_CROWN.heartRadius)
        )
          hitShip(ship)
      }
    }
    if (leviathan) {
      for (const ship of livingShips()) {
        if (
          ship.invulnerable === 0 &&
          Math.hypot(ship.x - leviathan.x, ship.y - leviathan.y) <
            PRISM_LEVIATHAN.bodyRadius
        )
          hitShip(ship)
      }
    }
    if (glassEel) {
      for (const ship of livingShips()) {
        if (
          ship.invulnerable === 0 &&
          Math.hypot(ship.x - glassEel.x, ship.y - glassEel.y) <
            GLASS_EEL.bodyRadius
        )
          hitShip(ship)
      }
    }
    if (lanternRay) {
      for (const ship of livingShips()) {
        if (
          ship.invulnerable === 0 &&
          Math.hypot(ship.x - lanternRay.x, ship.y - lanternRay.y) <
            LANTERN_RAY.bodyRadius
        )
          hitShip(ship)
      }
    }
    if (sawtooth) {
      for (const ship of livingShips()) {
        if (
          ship.invulnerable === 0 &&
          Math.hypot(ship.x - sawtooth.x, ship.y - sawtooth.y) <
            SAWTOOTH.bodyRadius
        )
          hitShip(ship)
      }
    }
    if (delphion) {
      for (const ship of ships.slice(0, activePlayers)) {
        if (
          ship.lives > 0 &&
          ship.invulnerable === 0 &&
          delphionTwins(delphion).some(
            (twin) =>
              Math.hypot(ship.x - twin.x, ship.y - twin.y) <
              DELPHION.twinRadius,
          )
        )
          hitShip(ship)
      }
    }
    if (guardian) {
      for (const ship of ships.slice(0, activePlayers)) {
        if (
          ship.lives > 0 &&
          ship.invulnerable === 0 &&
          Math.hypot(ship.x - guardian.x, ship.y - guardian.y) <
            RAINBOW_GUARDIAN.hitRadius
        )
          hitShip(ship)
      }
    }

    for (let bi = enemyShots.length - 1; bi >= 0; bi--) {
      const bullet = enemyShots[bi]!
      if (
        bullet.x < -12 ||
        bullet.x > W + 12 ||
        bullet.y < 22 ||
        bullet.y > H + 12
      ) {
        enemyShots.splice(bi, 1)
        continue
      }
      // A phantom pellet is only light: it neither hits nor grazes.
      if (bullet.ghost) continue
      let consumed = false
      for (let seat = 0; seat < activePlayers; seat++) {
        const ship = ships[seat]!
        if (ship.lives <= 0) continue
        const distance = Math.hypot(ship.x - bullet.x, ship.y - bullet.y)
        const contact = enemyBulletContact(
          distance,
          ship.invulnerable > 0 || ship.evade > 0,
          CORE_RADIUS + 3,
          GRAZE_RADIUS,
        )
        if (contact === 'hit') {
          hitShip(ship)
          enemyShots.splice(bi, 1)
          consumed = true
          break
        }
        if (contact === 'protected') {
          bullet.grazed |= 1 << seat
          continue
        }
        if (contact === 'graze' && (bullet.grazed & (1 << seat)) === 0) {
          bullet.grazed |= 1 << seat
          ship.graze++
          ship.charge = Math.min(100, ship.charge + 2)
          score += 5
        }
      }
      if (consumed) continue
    }

    for (let ci = caches.length - 1; ci >= 0; ci--) {
      const cache = caches[ci]!
      const ship = ships[cache.seat]
      if (
        ship &&
        ship.lives > 0 &&
        Math.hypot(ship.x - cache.x, ship.y - cache.y) < RECOVERY_CACHE.reach
      ) {
        caches.splice(ci, 1)
        ship.power = Math.min(3, ship.power + 1)
        popups.push({ x: cache.x, y: cache.y - 14, text: 'RECOVERED', age: 0 })
        options.sound.play('pickup')
      } else if (++cache.age >= RECOVERY_CACHE.frames) caches.splice(ci, 1)
    }
    for (let pi = pickups.length - 1; pi >= 0; pi--) {
      const pickup = pickups[pi]!
      if (pickup.x < -15) {
        pickups.splice(pi, 1)
        continue
      }
      const ship = ships
        .slice(0, activePlayers)
        .find(
          (candidate) =>
            candidate.lives > 0 &&
            Math.hypot(candidate.x - pickup.x, candidate.y - pickup.y) < 18,
        )
      if (!ship) continue
      pickups.splice(pi, 1)
      collected(pickup)
      if (pickup.kind === 'power') ship.power = Math.min(3, ship.power + 1)
      else if (pickup.kind === 'shield')
        ship.shield = Math.min(shieldCap, ship.shield + 1)
      else ship.charge = Math.min(100, ship.charge + 35)
      score += 25
      options.sound.play('pickup')
    }
  }

  if (replaySave) continueFrom(replaySave)

  return {
    get replayClear() {
      return replayClear
    },
    /** The score the cabinet records: scaled by difficulty, so every level shares one board. */
    get score() {
      return Math.round(score * level.score)
    },
    get level() {
      return currentAct()
    },
    get lives() {
      return ships
        .slice(0, activePlayers)
        .reduce((total, ship) => total + Math.max(0, ship.lives), 0)
    },
    get over() {
      return over
    },
    /**
     * The HUD bar in words, for an upright phone's large-type readout under the stage (presentation
     * critic P-09): the Act, the comms line playing (R2-03), the score, shoals and novas, then each pilot's
     * lives, shields, power, charge and ready moves. Nothing in the demo, the menus or after the run.
     */
    get readout(): ArcadeReadoutRow[] | null {
      if (options.demo || over || resumeMenu || selectMenu) return null
      const [where, name] = hudTitle().split(' / ')
      return [
        { label: where!, value: name ?? '' },
        // The comms line the stage shows, in type a phone held upright can read (presentation critic R2-03).
        ...(shownComms
          ? [
              {
                label: `${shownComms.speaker.toUpperCase()}${callSignFor(shownComms.speaker)}`,
                value: shownComms.text,
                spoken: true,
              },
            ]
          : []),
        { label: 'SCORE', value: String(Math.round(score * level.score)) },
        { label: 'SHOALS · NOVAS', value: `${clearCount} · ${supers}` },
        ...ships.slice(0, activePlayers).map((_, seat) => ({
          label: SHIP_NAMES[pilotOf(seat)]!,
          value: pilotStatus(seat),
          color: PILOT_COLORS[pilotOf(seat)]!,
        })),
      ]
    },
    /** Mastery goals earned this game (t-010). */
    get mastered() {
      return options.demo || replaySave ? [] : earned
    },
    /** Achievement keys earned since the cabinet last asked (main-game standard). */
    drainQuestMetrics() {
      return questMetrics.splice(0)
    },
    drainFeats() {
      return feats.splice(0)
    },
    /**
     * The score for this moment (t-012): the Act's layer for the danger on screen (flying, a guardian, a boss),
     * the ending, or the failure ending; silence in the demo, the menus and the CONTINUE? countdown.
     */
    get music(): MusicLoop | null {
      if (options.demo || over || resumeMenu || selectMenu || continueLeft > 0)
        return null
      return rainbowMusicFor({
        act: currentAct(),
        detour: activeDetour()?.key ?? null,
        boss: Boolean(
          boss ||
          moonBoss ||
          clawBoss ||
          delphion ||
          sawtooth ||
          lanternRay ||
          glassEel ||
          leviathan ||
          crown,
        ),
        guardian: guardian !== null,
        ending: endingFrame !== null,
        failure: failFrame !== null,
      })
    },
    /** The last Act start, for the cabinet to keep; null once the campaign is over. */
    get save() {
      return replaySave ? undefined : saveRecord
    },
    setPlayers,
    /** The cabinet's motion switch, mid-game (t-011). */
    setStillCamera(still: boolean) {
      calm = still
    },
    /** The cabinet's high-contrast shot switch, mid-game (t-044). */
    setHighContrast(on: boolean) {
      contrast = on
    },
    /** The cabinet's comms switch, mid-game (t-044). */
    setComms(level: ArcadeComms) {
      comms = level
    },
    get snapshot(): RainbowCombatSnapshot {
      return {
        comms: shownComms,
        tick,
        truceHeld,
        score,
        ships: ships.slice(0, activePlayers).map((ship) => ({ ...ship })),
        activePlayers,
        shots: shots.map((shot) => ({ ...shot })),
        medals: { ...medals },
        sparks: sparks.length,
        failFrame,
        caches: caches.map((cache) => ({ ...cache })),
        calm,
        earned: [...earned],
        difficulty,
        resumeMenu: resumeMenu ? resumeMenu.pick : null,
        selectMenu: selectMenu
          ? {
              row: selectMenu.row,
              pilot: selectMenu.pilot,
              difficulty: ARCADE_DIFFICULTIES[selectMenu.difficulty]!,
            }
          : null,
        pilots: ships.slice(0, activePlayers).map((_, seat) => pilotOf(seat)),
        enemies: reefs.map((reef) => ({ ...reef })),
        enemyShots: enemyShots.map((bullet) => ({ ...bullet })),
        pickups: pickups.map((pickup) => ({ ...pickup })),
        act: cometActive()
          ? 'X2'
          : nurseryActive()
            ? 'X1'
            : lighthouseActive()
              ? 'X3'
              : shoalActive()
                ? 'X4'
                : (
                    [
                      'S01',
                      'S02',
                      'S03',
                      'S04',
                      'S05',
                      'S06',
                      'S07',
                      'S08',
                      'S09',
                    ] as const
                  )[currentAct() - 1]!,
        stage: cometActive()
          ? cometPhase(cometFrame())
          : nurseryActive()
            ? nurseryFlightPhase(nurseryFrame())
            : lighthouseActive()
              ? lighthouseStage(lighthouseFrame())
              : shoalActive()
                ? mirrorShoalStage(shoalFrame())
                : currentAct() === 1
                  ? pinkwakeStage(tick, defeatedAt)
                  : currentAct() === 2
                    ? moonjellyStage(moonFrame(), moonDefeatedFrame)
                    : currentAct() === 3
                      ? trenchStage(trenchFrame(), trenchDefeatedFrame)
                      : currentAct() === 4
                        ? rosefinStage(rosefinFrame(), rosefinDefeatedFrame)
                        : currentAct() === 5
                          ? wreckStage(wreckFrame(), wreckDefeatedFrame)
                          : currentAct() === 6
                            ? reefStage(reefFrame(), reefDefeatedFrame)
                            : currentAct() === 7
                              ? glassStage(glassFrame(), glassDefeatedFrame)
                              : currentAct() === 8
                                ? palaceStage(
                                    palaceFrame(),
                                    palaceDefeatedFrame,
                                  )
                                : finaleStage(
                                    finaleFrame(),
                                    choiceFrame,
                                    escapeFrame,
                                    endingFrame,
                                    finaleLengths().endingFrames,
                                  ),
        sceneId: cometActive()
          ? cometFrame() < COMET.openingEnds
            ? 'X2.OPEN'
            : cometFrame() >= COMET_GUARDIAN.to
              ? 'X2.AFTER'
              : cometFrame() >= COMET_GUARDIAN.from - 288 &&
                  cometFrame() < COMET_GUARDIAN.from
                ? 'X2.TURN'
                : null
          : nurseryActive()
            ? nurseryFrame() < NURSERY.openingEnds
              ? 'X1.OPEN'
              : nurseryFrame() >= NURSERY_GUARDIAN.to
                ? 'X1.AFTER'
                : nurseryFrame() >= NURSERY_GUARDIAN.from
                  ? 'X1.TURN'
                  : null
            : lighthouseActive()
              ? lighthouseFrame() < LIGHTHOUSE.openingEnds
                ? 'X3.OPEN'
                : lighthouseFrame() >= LIGHTHOUSE.bossStarts
                  ? 'X3.AFTER'
                  : lighthouseFrame() >= LIGHTHOUSE.turnStarts
                    ? 'X3.TURN'
                    : null
              : shoalActive()
                ? shoalFrame() < MIRROR_SHOAL.openingEnds
                  ? 'X4.OPEN'
                  : shoalFrame() >= MIRROR_SHOAL.aftermathStarts
                    ? 'X4.AFTER'
                    : shoalFrame() >= MIRROR_SHOAL.turnStarts
                      ? 'X4.TURN'
                      : null
                : currentAct() === 1
                  ? (pinkwakeScene(tick, defeatedAt)?.id ?? null)
                  : currentAct() === 2
                    ? (moonjellyScene(moonFrame(), moonDefeatedFrame)?.id ??
                      null)
                    : currentAct() === 3
                      ? (trenchScene(trenchFrame(), trenchDefeatedFrame)?.id ??
                        null)
                      : currentAct() === 4
                        ? (rosefinScene(rosefinFrame(), rosefinDefeatedFrame)
                            ?.id ?? null)
                        : currentAct() === 5
                          ? (wreckScene(wreckFrame(), wreckDefeatedFrame)?.id ??
                            null)
                          : currentAct() === 6
                            ? (reefScene(reefFrame(), reefDefeatedFrame)?.id ??
                              null)
                            : currentAct() === 7
                              ? (glassScene(glassFrame(), glassDefeatedFrame)
                                  ?.id ?? null)
                              : currentAct() === 8
                                ? (palaceScene(
                                    palaceFrame(),
                                    palaceDefeatedFrame,
                                  )?.id ?? null)
                                : (finaleScene(
                                    finaleFrame(),
                                    choiceFrame,
                                    escapeFrame,
                                    endingFrame,
                                    pleaElapsed(),
                                    finaleLengths(),
                                  )?.id ?? null),
        boss: boss ? { ...boss } : null,
        moonBoss: moonBoss ? { ...moonBoss } : null,
        clawBoss: clawBoss ? { ...clawBoss } : null,
        delphion: delphion ? { ...delphion } : null,
        sawtooth: sawtooth ? { ...sawtooth } : null,
        lanternRay: lanternRay
          ? { ...lanternRay, nurseries: [...lanternRay.nurseries] }
          : null,
        glassEel: glassEel
          ? { ...glassEel, ghosts: [...glassEel.ghosts] }
          : null,
        leviathan: leviathan
          ? { ...leviathan, locks: [...leviathan.locks] }
          : null,
        crown: crown ? { ...crown } : null,
        stoodDown,
        guardian: guardian ? { ...guardian } : null,
        guardians: { ...guardians },
        nurseryGuardianOutcome,
        nurseryFrame: nurseryActive() ? nurseryFrame() : null,
        nurseryHits,
        nurseryChoirMask,
        freedChoir,
        cometFrame: cometActive() ? cometFrame() : null,
        cometCadetsMask,
        cometGuardianOutcome,
        cometHits,
        cadetsHome,
        armoryGuardianOutcome,
        pearlWardenOutcome,
        shoalGuardianOutcome,
        lighthouseGuardianOutcome,
        lighthouseFrame: lighthouseActive() ? lighthouseFrame() : null,
        lighthouseLamps,
        shoalFrame: shoalActive() ? shoalFrame() : null,
        shoalHits,
        rescuedNemi,
        trenchRoute,
        securedSalvage: trenchRoute === 'vault' && routeSettled,
        actTwoFrame: moonFrame(),
        actThreeFrame: trenchFrame(),
        actFourFrame: rosefinFrame(),
        actFiveFrame: wreckFrame(),
        actSixFrame: reefFrame(),
        resting: restingFrames(),
        allegiance,
        reefRoute,
        pylonsDown,
        stoppedRelay:
          reefRoute === 'relay' &&
          reefSettled &&
          pylonsDown >= CROWN_REEF_PYLONS,
        actSevenFrame: glassFrame(),
        navigator: navigator ? { ...navigator } : null,
        rescuedNavigator,
        actEightFrame: palaceFrame(),
        captivesFreed,
        allies: palaceAllies(palaceFlags()),
        finaleFrame: finaleFrame(),
        choiceFrame,
        escapeFrame,
        endingFrame,
        finalChoice,
        wreckRoute,
        podsSaved,
        survivors: survivors.map((pod) => ({ ...pod })),
        freedDepot:
          wreckRoute === 'depot' &&
          wreckSettled &&
          podsSaved >= WRECK_FORK.podsToFree,
        docked: dockedFrames(),
        escort: escort ? { ...escort } : null,
        rescuedCourier,
        rescuedStation,
        defeatedAt,
        schoolBonuses,
        checkpoint: { ...checkpoint },
        continueLeft,
        continues,
      }
    },
    update,
    render(g: CanvasRenderingContext2D) {
      // One animation clock for every sprite's idle atlas (P-01); calm motion holds the first cell.
      setRainbowAnimationClock(tick, calm)
      /** Calm motion slows every scenery plane alike, so their parallax still reads. */
      const drift = calm ? RAINBOW_EFFECTS.calmDrift : 1
      const sky = g.createLinearGradient(0, 0, 0, H)
      const palette = [
        ['#100d40', '#6d427e', '#ed9dbb'],
        ['#072f50', '#357a91', '#ae9fe3'],
        ['#0b0626', '#2a1a55', '#7a2f52'],
        ['#160a3a', '#4f2470', '#c9649e'],
        ['#140a24', '#4a2440', '#b86a78'],
        ['#160f08', '#5a4016', '#b8863e'],
        ['#06101e', '#1f3a5e', '#8fb8d9'],
        ['#0a0418', '#3a1450', '#c9708e'],
        ['#05030f', '#24083a', '#6a2a6a'],
      ][currentAct() - 1]!
      sky.addColorStop(0, palette[0]!)
      sky.addColorStop(0.55, palette[1]!)
      sky.addColorStop(1, palette[2]!)
      g.fillStyle = sky
      g.fillRect(0, 0, W, H)
      // Fever Dream: the neon school-folder sky replaces the classic bubbles (decoration only).
      const fever = rainbowLook() === 'fever'
      if (fever) drawFeverSky(g, currentAct(), tick, drift)
      // The Act's painted scenery: S01-S08, and the finale's own Crown heart once it ships (P-04/P-07).
      const stage = rainbowActStage(currentAct())
      // A painted sky drifts slowest of all over the whole field (P-04); a detour paints its own below.
      if (!activeDetour())
        drawRainbowPaintedSky(g, stage, actFrame(currentAct()), drift, H, W)
      // Classic drifting motes: only the two far planes, small and faint, so nothing ambient is the size or
      // brightness of a hostile pellet (presentation critic P-10).
      for (let plane = 0; plane < (fever ? 0 : 2); plane++) {
        g.fillStyle = ['#f2d6ff33', '#9ffffa2e'][plane]!
        const speed = [0.15, 0.34, 0.72, 1.3][plane]!
        for (let i = 0; i < 16; i++) {
          const x =
            (((i * (47 + plane * 8) - tick * drift * speed) % (W + 65)) +
              W +
              65) %
            (W + 65)
          const y = 36 + ((i * 73 + plane * 29) % (H - 65))
          g.beginPath()
          g.ellipse(x, y, 2 + plane * 1.5, 1.3 + plane, 0, 0, Math.PI * 2)
          g.fill()
        }
      }
      g.fillStyle = fever ? '#ff7ad855' : '#f6c4e655'
      for (let i = 0; i < 6; i++) {
        const x = ((((i * 108 - tick * drift * 0.28) % 640) + 640) % 640) - 60
        g.beginPath()
        g.ellipse(x, 244 + Math.sin(i) * 12, 56, 25, 0, 0, Math.PI * 2)
        g.fill()
      }
      if (finaleStart !== null) {
        // The machine nerve halo: slow stained-glass rings turning behind the Crown, and crown fragments.
        const frame = finaleFrame()
        g.save()
        g.translate(352, 135)
        for (let ring = 0; ring < 3; ring++) {
          const radius = 70 + ring * 38
          const turn = (frame / (400 + ring * 200)) * (ring % 2 ? -1 : 1)
          for (let pane = 0; pane < 12; pane++) {
            const from = turn + (pane / 12) * Math.PI * 2
            g.strokeStyle = ['#ff9fd855', '#9fd8ff44', '#ffd27a44'][
              (pane + ring) % 3
            ]!
            g.lineWidth = 10 - ring * 2
            g.beginPath()
            g.arc(0, 0, radius, from + 0.04, from + Math.PI / 6 - 0.04)
            g.stroke()
          }
        }
        g.restore()
        g.fillStyle = '#ffd27a55'
        for (let i = 0; i < 10; i++) {
          const x = ((((i * 97 - frame * drift * 0.9) % 560) + 560) % 560) - 40
          const y = 40 + ((i * 59) % 200)
          g.beginPath()
          g.moveTo(x, y - 5)
          g.lineTo(x + 4, y + 4)
          g.lineTo(x - 4, y + 4)
          g.closePath()
          g.fill()
        }
      } else if (palaceStart !== null) {
        // Eclipse Palace: an eclipsed sun with a corona, and heart spires climbing past.
        const frame = palaceFrame()
        g.save()
        const corona = g.createRadialGradient(360, 78, 36, 360, 78, 70)
        corona.addColorStop(0, '#fff2b8')
        corona.addColorStop(0.25, '#ffb35acc')
        corona.addColorStop(1, '#ff5ac800')
        g.fillStyle = corona
        g.globalAlpha = 0.8 + 0.2 * Math.sin(frame / 40)
        g.beginPath()
        g.arc(360, 78, 70, 0, Math.PI * 2)
        g.fill()
        g.globalAlpha = 1
        g.fillStyle = '#0a0418'
        g.beginPath()
        g.arc(360, 78, 38, 0, Math.PI * 2)
        g.fill()
        g.restore()
        for (let plane = 0; plane < 2; plane++) {
          const speed = 0.25 + plane * 0.35
          g.fillStyle = ['#5a2a6a66', '#8a3a7a88'][plane]!
          for (let i = 0; i < 4; i++) {
            const x =
              ((((i * 190 + plane * 70 - frame * drift * speed) % 760) + 760) %
                760) -
              100
            const tall = 90 + ((i * 37 + plane * 23) % 60) + plane * 20
            g.beginPath()
            g.moveTo(x - 12, H)
            g.lineTo(x, H - tall)
            g.lineTo(x + 12, H)
            g.closePath()
            g.fill()
            // A heart glow at the spire's tip.
            g.fillStyle = '#ff9fd8'
            g.globalAlpha = 0.5 + 0.3 * Math.sin(frame / 20 + i)
            g.beginPath()
            g.arc(x, H - tall + 8, 3, 0, Math.PI * 2)
            g.fill()
            g.globalAlpha = 1
            g.fillStyle = ['#5a2a6a66', '#8a3a7a88'][plane]!
          }
        }
      } else if (glassStart !== null) {
        // Glass Current: crystalline strata as slanted shards, and beams fracturing across the canyon.
        const frame = glassFrame()
        for (let plane = 0; plane < 3; plane++) {
          const speed = 0.18 + plane * 0.3
          g.fillStyle = ['#bfe6ff22', '#d8c4ff33', '#f0faff44'][plane]!
          for (let i = 0; i < 5; i++) {
            const x =
              ((((i * 150 + plane * 55 - frame * drift * speed) % 750) + 750) %
                750) -
              100
            const top = i % 2 === 0
            const y = top ? 30 : H
            const reach = 60 + plane * 18 + ((i * 23) % 30)
            g.beginPath()
            g.moveTo(x, y)
            g.lineTo(x + 26 + plane * 8, y)
            g.lineTo(x + 10, top ? y + reach : y - reach)
            g.closePath()
            g.fill()
          }
        }
        g.save()
        g.strokeStyle = '#e8f6ff'
        g.lineWidth = 1
        for (let i = 0; i < 4; i++) {
          const x =
            ((((i * 170 - frame * drift * 0.6) % 680) + 680) % 680) - 100
          g.globalAlpha = 0.18 + 0.12 * Math.sin(frame / 30 + i * 2)
          g.beginPath()
          g.moveTo(x, 40)
          g.lineTo(x + 70, 135)
          g.lineTo(x + 30, 230)
          g.stroke()
        }
        g.restore()
      } else if (reefStart !== null) {
        // Crown Reef: gold nebula, coral megastructure arches and bioluminescent motes.
        const frame = reefFrame()
        for (let plane = 0; plane < 3; plane++) {
          const speed = 0.14 + plane * 0.24
          g.strokeStyle = ['#ffd27a40', '#ffb35a66', '#ff9fd888'][plane]!
          g.lineWidth = 6 + plane * 3
          for (let i = 0; i < 3; i++) {
            const x =
              ((((i * 260 + plane * 90 - frame * drift * speed) % 780) + 780) %
                780) -
              120
            const r = 70 + plane * 22 + ((i * 31) % 30)
            g.beginPath()
            g.arc(x, H + 10, r, Math.PI, 2 * Math.PI)
            g.stroke()
          }
        }
        g.fillStyle = '#c7ffe6'
        for (let i = 0; i < 18; i++) {
          const x = ((((i * 61 - frame * drift * 0.4) % 520) + 520) % 520) - 20
          const y = 50 + ((i * 47) % 170) + Math.sin(frame / 50 + i) * 6
          g.globalAlpha = 0.35 + 0.3 * Math.sin(frame / 25 + i * 1.3)
          g.fillRect(x, y, 2, 2)
        }
        g.globalAlpha = 1
      } else if (wreckStart !== null) {
        // Blossom Wreckyard: petal-hull wreck slabs at three depths and dock cranes against a rust sky.
        const frame = wreckFrame()
        for (let plane = 0; plane < 3; plane++) {
          const speed = 0.15 + plane * 0.25
          g.fillStyle = ['#3a1c3a88', '#5a2a48aa', '#2a1028cc'][plane]!
          for (let i = 0; i < 4; i++) {
            const x =
              ((((i * 173 + plane * 57 - frame * drift * speed) % 720) + 720) %
                720) -
              100
            const top = H - 60 - ((i * 41 + plane * 23) % 70) - plane * 14
            g.beginPath()
            g.moveTo(x, H)
            g.lineTo(x + 8, top + 12)
            g.quadraticCurveTo(x + 40, top - 18, x + 74, top + 6)
            g.lineTo(x + 92, H)
            g.closePath()
            g.fill()
          }
        }
        // Dock cranes as solid silhouettes (presentation critic P-13: the old one-pixel outlines read as debug
        // bounds): a lattice tower, a jib with its counterweight, the cab and a hook on its cable.
        for (let i = 0; i < 3; i++) {
          const x = ((((i * 230 - frame * drift * 0.3) % 690) + 690) % 690) - 60
          g.fillStyle = '#2a1028d9'
          g.fillRect(x - 4, 70, 9, H - 110)
          g.fillRect(x - 24, 64, 98, 7)
          g.fillRect(x - 24, 71, 14, 9)
          g.fillRect(x - 6, 54, 14, 11)
          g.strokeStyle = '#5a2a48'
          g.lineWidth = 1
          g.beginPath()
          for (let y = 76; y < H - 46; y += 14) {
            g.moveTo(x - 4, y)
            g.lineTo(x + 5, y + 14)
          }
          g.moveTo(x + 66, 71)
          g.lineTo(x + 66, 96)
          g.stroke()
          g.fillStyle = '#ffb3c844'
          g.fillRect(x - 24, 64, 98, 1)
          g.fillRect(x + 62, 96, 8, 4)
        }
      } else if (cometActive()) {
        // The comet tail streaks past in speed-surges without tinting hostile bullets.
        const frame = cometFrame()
        const speed = cometSpeed(frame)
        g.save()
        for (let band = 0; band < 4; band++) {
          g.strokeStyle = ['#ff91d544', '#c7aeff44', '#9ef9f244', '#ffd36e44'][
            band
          ]!
          g.lineWidth = 1.5 + band
          for (let i = 0; i < 8; i++) {
            const x =
              ((((i * 91 - frame * drift * speed * (1 + band * 0.3)) % 620) +
                620) %
                620) -
              60
            const y = 48 + band * 51 + ((i * 23) % 36)
            g.beginPath()
            g.moveTo(x, y)
            g.lineTo(x + 28 + band * 9, y)
            g.stroke()
          }
        }
        g.restore()
      } else if (rosefinStart !== null) {
        // Rosefin Express: aurora ribbons overhead and light rails whose markers race past faster in a surge.
        const frame = rosefinFrame()
        const speed = rosefinSpeed(frame)
        for (let band = 0; band < 3; band++) {
          g.strokeStyle = ['#ff9fd855', '#9ff3ff44', '#ffd36e3a'][band]!
          g.lineWidth = 12 - band * 3
          g.beginPath()
          for (let x = 0; x <= W; x += 20) {
            const y = 58 + band * 30 + Math.sin(x / 70 + frame / 90 + band) * 12
            if (x === 0) g.moveTo(x, y)
            else g.lineTo(x, y)
          }
          g.stroke()
        }
        for (let rail = 0; rail < 3; rail++) {
          const y = [118, 170, 214][rail]!
          g.strokeStyle = '#ffb3e660'
          g.lineWidth = 1.5
          g.beginPath()
          g.moveTo(0, y)
          g.lineTo(W, y)
          g.stroke()
          g.fillStyle = '#fff0fbcc'
          for (let i = 0; i < 8; i++) {
            const x =
              ((((i * 70 - frame * drift * (1.2 + rail * 0.4) * speed) % 560) +
                560) %
                560) -
              40
            g.fillRect(x, y - 1, 10 + (speed - 1) * 30, 2)
          }
        }
      } else if (trenchStart !== null) {
        // Chromatic Trench: indigo void, rock ribs and volcanic vents breathing heat.
        const frame = trenchFrame()
        for (let plane = 0; plane < 3; plane++) {
          const speed = 0.18 + plane * 0.3
          g.fillStyle = ['#3a225c88', '#4b2a6aaa', '#2a1440cc'][plane]!
          for (let i = 0; i < 5; i++) {
            const x =
              ((((i * 137 + plane * 41 - frame * drift * speed) % 700) + 700) %
                700) -
              90
            const height = 70 + ((i * 53 + plane * 31) % 60) + plane * 18
            g.beginPath()
            g.moveTo(x, H)
            g.lineTo(x + 22, H - height)
            g.lineTo(x + 48, H - height + 18)
            g.lineTo(x + 70, H)
            g.closePath()
            g.fill()
          }
        }
        for (let i = 0; i < 4; i++) {
          const x =
            ((((i * 160 - frame * drift * 0.55) % 640) + 640) % 640) - 40
          const glow = 0.35 + 0.25 * Math.sin(frame / 20 + i * 1.7)
          g.fillStyle = `rgba(255, 140, 90, ${glow.toFixed(3)})`
          g.beginPath()
          g.ellipse(x, H - 30, 10, 60, 0, 0, Math.PI * 2)
          g.fill()
        }
      }
      if (moonStart !== null && trenchStart === null) {
        for (let plane = 0; plane < 4; plane++) {
          const speed = 0.12 + plane * 0.21
          g.lineWidth = 1 + plane * 0.8
          g.strokeStyle = ['#f1b9fc55', '#a6ffe766', '#ecdbff88', '#bdf9ff99'][
            plane
          ]!
          g.fillStyle = ['#ebbeff25', '#b8ffef30', '#d1d0ff38', '#bbf6ff48'][
            plane
          ]!
          for (let i = 0; i < 6; i++) {
            const x =
              ((((i * 111 - moonFrame() * drift * speed) % 650) + 650) % 650) -
              42
            const y = 45 + ((i * 73 + plane * 39) % 170)
            g.beginPath()
            g.ellipse(
              x,
              y,
              18 + plane * 5,
              9 + plane * 2,
              0,
              Math.PI,
              2 * Math.PI,
            )
            g.fill()
            g.stroke()
            for (let arm = -2; arm <= 2; arm++) {
              g.beginPath()
              g.moveTo(x + arm * 6, y)
              g.quadraticCurveTo(
                x + arm * 7 + Math.sin(moonFrame() / 45 + i + arm) * 6,
                y + 21,
                x + arm * 8,
                y + 29 + plane * 4,
              )
              g.stroke()
            }
          }
        }
      }
      // Distant painted silhouettes drift behind the brighter coral foreground.
      // A detour flies its own painted sky and bands (t-028) instead of its origin Act's strips.
      const detour = activeDetour()
      if (
        !detour ||
        !drawRainbowDetourPlanes(g, detour.key, detour.frame, drift, W, H)
      ) {
        drawRainbowDistantParallax(
          g,
          stage,
          actFrame(currentAct()),
          drift,
          H,
          W,
        )
        // The bright near coral strip remains behind enemies, shots and ships.
        g.save()
        g.globalAlpha = 0.92
        drawRainbowStageStrip(
          g,
          stage,
          actFrame(currentAct()) * STRIP_SPEED * drift,
          H - STRIP_HEIGHT,
          STRIP_HEIGHT,
          W,
        )
        g.restore()
      }
      for (const reef of reefs) {
        if (reef.kind !== 'clawstrike' || !reef.charge) continue
        g.save()
        g.strokeStyle = '#ffb38a'
        g.globalAlpha =
          0.45 + 0.4 * (1 - reef.charge / CLAWSTRIKE_CHARGE_FRAMES)
        g.lineWidth = 2
        g.setLineDash([6, 5])
        g.beginPath()
        g.moveTo(reef.x - 12, reef.y)
        g.lineTo(0, reef.y)
        g.stroke()
        g.restore()
      }
      for (const reef of reefs) {
        if (reef.kind !== 'eel') continue
        // The eel's barrier: dashed while it lights, then live current between two bright ends.
        const live = reef.charge === 0
        const crackle = rainbowCurrentCrackle(tick, calm)
        g.save()
        g.strokeStyle = live ? '#9ff3ff' : '#d8fbff'
        g.globalAlpha = live ? crackle.alpha : 0.55
        g.lineWidth = live ? 3 : 2
        if (!live) g.setLineDash([5, 4])
        g.beginPath()
        g.moveTo(reef.x, reef.y - EEL.half)
        for (let k = 1; k <= 6; k++)
          g.lineTo(
            reef.x + (live ? crackle.jitter(k) : 0),
            reef.y - EEL.half + (k * EEL.half) / 3,
          )
        g.stroke()
        g.setLineDash([])
        g.globalAlpha = 1
        g.fillStyle = '#fffbd6'
        g.shadowColor = '#9ff3ff'
        g.shadowBlur = 12
        for (const end of [-1, 1]) {
          g.beginPath()
          g.arc(reef.x, reef.y + end * EEL.half, 5, 0, Math.PI * 2)
          g.fill()
        }
        g.restore()
      }
      for (const reef of reefs) {
        if (reef.kind === 'cutter' && reef.charge && reef.dive === undefined) {
          // The locked lane, marked for the whole jaw warning.
          g.save()
          g.strokeStyle = '#ff9e9e'
          g.globalAlpha = 0.6
          g.lineWidth = 2
          g.setLineDash([7, 5])
          g.beginPath()
          g.moveTo(reef.x - 16, reef.homeY!)
          g.lineTo(0, reef.homeY!)
          g.stroke()
          g.restore()
        }
        if (reef.kind === 'salvager' && reef.charge) {
          // Four arms point along the diagonals they will fire down.
          g.save()
          g.strokeStyle = reef.jammed ? '#8a7a9a' : '#ffd36e'
          g.globalAlpha = 0.7
          g.lineWidth = 2
          for (let arm = 0; arm < 4; arm++) {
            const theta = Math.PI / 4 + (arm * Math.PI) / 2
            g.beginPath()
            g.moveTo(reef.x, reef.y)
            g.lineTo(
              reef.x + Math.cos(theta) * 34,
              reef.y + Math.sin(theta) * 34,
            )
            g.stroke()
          }
          g.restore()
        }
        if (reef.kind === 'captive') {
          g.save()
          g.translate(reef.x, reef.y)
          if (reef.freed) {
            // A freed captive glows as it lifts away.
            g.globalAlpha = 0.85
            g.shadowColor = '#ff9fd8'
            g.shadowBlur = 14
          }
          // The painted hull when it has loaded; until then a simple whale shape.
          if (!drawRainbowEnemySprite(g, 'captive', 1400)) {
            g.fillStyle = reef.freed ? '#fff0fa' : '#b9b3cf'
            g.strokeStyle = reef.freed ? '#ff9fd8' : '#5a4a7a'
            g.lineWidth = 2
            g.beginPath()
            g.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2)
            g.fill()
            g.stroke()
            g.beginPath()
            g.moveTo(17, 0)
            g.lineTo(28, -8)
            g.lineTo(28, 8)
            g.closePath()
            g.fill()
            g.stroke()
            g.fillStyle = '#1b163e'
            g.beginPath()
            g.arc(-11, -2, 2, 0, Math.PI * 2)
            g.fill()
          }
          g.shadowBlur = 0
          if (!reef.freed) {
            // The chain up to the collar, and the collar itself: the only part to shoot.
            g.strokeStyle = '#8a7aa8'
            g.lineWidth = 1.5
            g.setLineDash([3, 2])
            g.beginPath()
            g.moveTo(0, -11)
            g.lineTo(
              0,
              -PALACE_CAPTIVE.collarOffset + PALACE_CAPTIVE.collarRadius,
            )
            g.stroke()
            g.setLineDash([])
            g.strokeStyle = '#ff5ac8'
            g.lineWidth = 3
            g.globalAlpha = 0.75 + 0.25 * rainbowSignalPulse(tick, 6, calm)
            g.beginPath()
            g.arc(
              0,
              -PALACE_CAPTIVE.collarOffset,
              PALACE_CAPTIVE.collarRadius - 2,
              0,
              Math.PI * 2,
            )
            g.stroke()
          }
          g.restore()
          continue
        }
        if (reef.kind === 'prism') {
          // A prism pylon: a tall crystal that glows before it refracts its fan.
          const glow = (reef.dive ?? 0) % PRISM.cycle >= PRISM.glowFrom
          g.save()
          g.translate(reef.x, reef.y)
          g.fillStyle = '#bfe6ffcc'
          g.strokeStyle = glow ? '#fffbb6' : '#e8f6ff'
          g.lineWidth = glow ? 3 : 1.5
          g.beginPath()
          g.moveTo(0, -22)
          g.lineTo(10, 0)
          g.lineTo(0, 22)
          g.lineTo(-10, 0)
          g.closePath()
          g.fill()
          g.stroke()
          g.fillStyle = '#ffffff'
          g.globalAlpha =
            0.5 + (glow ? 0.4 * rainbowSignalPulse(tick, 3, calm) : 0)
          g.beginPath()
          g.moveTo(0, -14)
          g.lineTo(4, 0)
          g.lineTo(0, 14)
          g.closePath()
          g.fill()
          g.restore()
          continue
        }
        if (reef.kind === 'gate' || reef.kind === 'pylon') {
          g.save()
          g.translate(reef.x, reef.y)
          if (reef.kind === 'gate') {
            // A coral gate pillar.
            g.fillStyle = '#c4566e'
            g.strokeStyle = '#ffd27a'
            g.lineWidth = 1.5
            g.beginPath()
            g.roundRect(-9, -16, 18, 32, 7)
            g.fill()
            g.stroke()
            g.fillStyle = '#ff9fd8'
            g.beginPath()
            g.arc(0, -8, 3, 0, Math.PI * 2)
            g.arc(2, 6, 2.5, 0, Math.PI * 2)
            g.fill()
          } else {
            // A relay pylon, its signal light pulsing.
            g.fillStyle = '#4a3a6a'
            g.strokeStyle = '#ffd27a'
            g.lineWidth = 2
            g.beginPath()
            g.moveTo(-8, 18)
            g.lineTo(-3, -16)
            g.lineTo(3, -16)
            g.lineTo(8, 18)
            g.closePath()
            g.fill()
            g.stroke()
            g.fillStyle = '#ffd27a'
            g.globalAlpha = 0.6 + 0.4 * rainbowSignalPulse(tick, 6, calm)
            g.beginPath()
            g.arc(0, -19, 5, 0, Math.PI * 2)
            g.fill()
          }
          g.restore()
          continue
        }
        if (reef.kind !== 'scrap') continue
        g.save()
        g.translate(reef.x, reef.y)
        g.rotate(Math.sin(reef.phase) + tick / 200)
        // On the comet run the drifting scrap is coral asteroid (GEN2-CORAL-COMET-X2 278622).
        if (cometActive() && drawRainbowHazardSprite(g, 'coral-asteroid', 40)) {
          g.restore()
          continue
        }
        g.fillStyle = '#5e4a66'
        g.strokeStyle = '#ffc6d9'
        g.lineWidth = 1.5
        g.beginPath()
        g.moveTo(-15, -8)
        g.lineTo(-4, -14)
        g.lineTo(13, -9)
        g.lineTo(16, 6)
        g.lineTo(2, 14)
        g.lineTo(-13, 9)
        g.closePath()
        g.fill()
        g.stroke()
        g.fillStyle = '#ff9fc4'
        g.beginPath()
        g.ellipse(-3, -2, 5, 3, 0.6, 0, Math.PI * 2)
        g.fill()
        g.restore()
      }
      // Coral spires: terrain columns from the floor or the ceiling, knobbed, with a glowing tip.
      for (const reef of reefs) {
        if (reef.kind !== 'spire') continue
        const base = reef.fromTop ? WALL_TOP - 14 : H + 4
        const half = SPIRE.halfWidth
        const paint = ACT_TERRAIN_PALETTE[reef.terrain ?? 1]
        const body = g.createLinearGradient(reef.x - half, 0, reef.x + half, 0)
        body.addColorStop(0, paint.edge)
        body.addColorStop(0.5, paint.middle)
        body.addColorStop(1, paint.edge)
        g.save()
        g.fillStyle = body
        g.strokeStyle = paint.rim
        g.lineWidth = 1.5
        g.beginPath()
        g.moveTo(reef.x - half, base)
        const dir = reef.fromTop ? 1 : -1
        const length = Math.abs(reef.y - base)
        for (let k = 1; k < 6; k++) {
          const y = base + (dir * (length * k)) / 6
          g.lineTo(reef.x - half + (k % 2 ? 3 : 0), y)
        }
        g.arc(
          reef.x,
          reef.y,
          half,
          reef.fromTop ? Math.PI : 0,
          reef.fromTop ? 0 : Math.PI,
          reef.fromTop,
        )
        for (let k = 5; k > 0; k--) {
          const y = base + (dir * (length * k)) / 6
          g.lineTo(reef.x + half - (k % 2 ? 3 : 0), y)
        }
        g.lineTo(reef.x + half, base)
        g.closePath()
        g.fill()
        g.stroke()
        g.fillStyle = paint.knob
        for (let k = 1; k < 5; k++) {
          g.beginPath()
          g.arc(
            reef.x + (k % 2 ? -4 : 4),
            base + (dir * (length * k)) / 5,
            2.5,
            0,
            Math.PI * 2,
          )
          g.fill()
        }
        g.globalAlpha = 0.6 + 0.3 * Math.sin(tick / 15 + reef.x / 50)
        g.fillStyle = paint.tip
        g.beginPath()
        g.arc(reef.x, reef.y, 4, 0, Math.PI * 2)
        g.fill()
        g.restore()
      }
      // A diver about to swoop marks the lane it locked.
      for (const reef of reefs) {
        if (reef.kind !== 'diver' || reef.dive === undefined || reef.dive > 40)
          continue
        g.save()
        g.strokeStyle = '#ff4d6d'
        g.globalAlpha = 0.55 * (1 - reef.dive / 40)
        g.lineWidth = 1.5
        g.setLineDash([4, 5])
        g.beginPath()
        g.moveTo(reef.x - 14, reef.y)
        g.lineTo(reef.x - 120, reef.homeY!)
        g.stroke()
        g.restore()
      }
      // Mortars: a squat coral turret, its barrel raised, the muzzle glowing as the next shell readies.
      for (const reef of reefs) {
        if (reef.kind !== 'mortar') continue
        const ready = reef.reload !== undefined && reef.reload < 24
        g.save()
        g.translate(reef.x, reef.y)
        if (reef.flash) g.filter = 'brightness(2.2)'
        g.shadowColor = '#ff7a59'
        g.shadowBlur = ready ? 16 : 8
        g.fillStyle = '#5a2346'
        g.strokeStyle = '#ffb38a'
        g.lineWidth = 2
        g.beginPath()
        g.ellipse(0, 4, 17, 10, 0, 0, Math.PI * 2)
        g.fill()
        g.stroke()
        g.save()
        g.rotate(-0.7)
        g.fillStyle = '#c94f7c'
        g.fillRect(-20, -4, 18, 8)
        g.strokeRect(-20, -4, 18, 8)
        g.fillStyle = ready ? '#fff2a8' : '#ff9f6a'
        g.beginPath()
        g.arc(-20, 0, ready ? 4 : 2.5, 0, Math.PI * 2)
        g.fill()
        g.restore()
        g.fillStyle = '#ffd38a'
        g.beginPath()
        g.arc(4, 2, 4, 0, Math.PI * 2)
        g.fill()
        g.restore()
      }
      for (const reef of reefs) {
        if (
          reef.kind === 'scrap' ||
          reef.kind === 'gate' ||
          reef.kind === 'pylon' ||
          reef.kind === 'prism' ||
          reef.kind === 'captive' ||
          reef.kind === 'spire' ||
          reef.kind === 'mortar'
        )
          continue
        if (
          reef.kind === 'harbinger' &&
          reef.charge &&
          (reef.volleys ?? 0) % 2 === 0
        ) {
          // The lane its bolt will fly down is marked for the whole warm-up.
          g.save()
          g.strokeStyle = '#ffb38a'
          g.globalAlpha = 0.6
          g.lineWidth = 2
          g.setLineDash([6, 5])
          g.beginPath()
          g.moveTo(reef.x - 18, reef.y)
          g.lineTo(0, reef.y)
          g.stroke()
          g.restore()
        }
        g.save()
        g.translate(reef.x, reef.y)
        if (reef.kind === 'eel') g.rotate(-Math.PI / 2)
        if (reef.kind === 'brood') g.scale(1.6, 1.6)
        if (reef.kind === 'drone') g.scale(0.65, 0.65)
        // A truce craft swims through dimmed under a heart: it will not fire, and nothing of C.A.T.S. touches it.
        if (reef.truce) g.globalAlpha *= REBEL_TRUCE_ALPHA
        g.shadowColor =
          reef.kind === 'urchin'
            ? '#ffe38a'
            : reef.kind === 'diver'
              ? '#ff4d6d'
              : '#ffa3e6'
        g.shadowBlur = 12
        g.fillStyle =
          reef.kind === 'urchin'
            ? '#ffd38a'
            : reef.kind === 'anchor'
              ? '#ffb3d1'
              : reef.kind === 'spiral'
                ? '#94e7ff'
                : reef.kind === 'lantern'
                  ? '#afffea'
                  : reef.kind === 'relay'
                    ? '#f9a8e9'
                    : reef.kind === 'skimmer'
                      ? '#f9e7af'
                      : reef.kind === 'coral'
                        ? '#e4c0ff'
                        : '#d09ffd'
        g.save()
        applyRainbowSwimMotion(g, reef.kind, tick, calm)
        const craftWarn = CRAFT_WINDUP_FRAMES[reef.kind]
        if (craftWarn && !reef.truce && reef.charge) {
          const tense = rainbowCraftWindup(reef.charge, craftWarn, calm)
          g.translate(tense.pull, 0)
          g.scale(tense.scaleX, tense.scaleY)
        }
        if (reef.flash) {
          const flinch = rainbowHitFlinch(reef.flash, HIT_FLASH_FRAMES, calm)
          g.scale(flinch.x, flinch.y)
        }
        if (reef.kind === 'motherdrone') {
          if (!drawRainbowEnemySprite(g, 'motherdrone')) drawMotherlandDrone(g)
        } else if (
          // Idle frames (t-030) where a family's atlas has shipped, offset per wave so a school never flaps
          // in unison; otherwise the still.
          !drawRainbowEnemyFrame(
            g,
            reef.kind === 'diver' ? 'picket' : reef.kind,
            tick + (reef.wave ?? 0) * 7,
            calm,
          ) &&
          !drawRainbowEnemySprite(
            g,
            reef.kind === 'diver' ? 'picket' : reef.kind,
          ) &&
          !(reef.kind === 'drone' && drawRainbowEnemySprite(g, 'skimmer'))
        ) {
          g.beginPath()
          g.ellipse(
            0,
            0,
            reef.kind === 'urchin' ? 14 : 16,
            10,
            0,
            0,
            Math.PI * 2,
          )
          g.fill()
          g.fillStyle = '#fce7ff'
          g.beginPath()
          g.ellipse(-6, -2, 6, 4, 0, 0, Math.PI * 2)
          g.fill()
          g.strokeStyle = '#b5fbff'
          g.lineWidth = 3
          g.beginPath()
          g.moveTo(9, -5)
          g.quadraticCurveTo(23, -15, 17, -22)
          g.stroke()
        }
        g.restore()
        if (reef.truce) drawTruceHeart(g, tick)
        if (reef.kind === 'mirror') {
          // The solid eel is outlined; its reflection never is.
          g.strokeStyle = '#ffffff'
          g.lineWidth = 1.5
          g.beginPath()
          g.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2)
          g.stroke()
        }
        if (reef.kind === 'squid' && reef.charge) {
          // The lens glint before it fires.
          g.fillStyle = '#ffffff'
          g.globalAlpha = 0.6 + 0.4 * Math.sin(reef.charge / 2)
          g.beginPath()
          g.arc(
            -8,
            -4,
            3 + (1 - reef.charge / SQUID.glintFrames) * 4,
            0,
            Math.PI * 2,
          )
          g.fill()
          g.globalAlpha = 1
        }
        if (reef.kind === 'harbinger' && reef.charge) {
          // The crown prism warms.
          g.strokeStyle = '#fffbb6'
          g.lineWidth = 2.5
          g.globalAlpha = 0.6 + 0.4 * Math.sin(reef.charge / 3)
          g.beginPath()
          g.arc(
            0,
            -10,
            6 + (1 - reef.charge / HARBINGER.warmFrames) * 6,
            0,
            Math.PI * 2,
          )
          g.stroke()
          g.globalAlpha = 1
        }
        if (reef.kind === 'brood' && reef.charge) {
          // The wing shadow before the drones launch.
          g.fillStyle = '#100820'
          g.globalAlpha = 0.5
          g.beginPath()
          g.ellipse(0, 4, 26, 12, 0, 0, Math.PI * 2)
          g.fill()
          g.globalAlpha = 1
        }
        if (reef.kind === 'turret' && reef.charge) {
          // The flower unfolds over the warning.
          const open = 1 - reef.charge / TURRET.unfoldFrames
          g.fillStyle = '#ffb3e6'
          for (let petal = 0; petal < 5; petal++) {
            const theta = (petal / 5) * Math.PI * 2
            g.beginPath()
            g.ellipse(
              Math.cos(theta) * 6 * open,
              -10 + Math.sin(theta) * 6 * open,
              4,
              2 + 3 * open,
              theta,
              0,
              Math.PI * 2,
            )
            g.fill()
          }
        }
        if (reef.kind === 'bulwark' && reef.dive !== undefined) {
          const cycle = reef.dive % BULWARK.cycle
          if (cycle >= BULWARK.glowFrom) {
            // The shell glows before the window opens, and the spiral eye shows while it is open.
            g.strokeStyle = cycle >= BULWARK.openFrom ? '#ff7ad9' : '#fff49c'
            g.lineWidth = 2.5
            g.beginPath()
            g.arc(-4, 0, cycle >= BULWARK.openFrom ? 9 : 14, 0, Math.PI * 2)
            g.stroke()
          }
        }
        if (reef.kind === 'hammerhead') {
          // The fin pods still attached; they glow while they lock.
          for (const [bit, side] of [
            [1, -1],
            [2, 1],
          ] as const) {
            if (!((reef.pods ?? 3) & bit)) continue
            g.fillStyle = reef.charge ? '#fff49c' : '#9fd8ff'
            g.beginPath()
            g.arc(-2, side * HAMMERHEAD.podReach, 4, 0, Math.PI * 2)
            g.fill()
          }
        }
        if (reef.kind === 'cutter' && reef.charge && reef.dive === undefined) {
          // The jaws open twice during the warning.
          if (Math.floor(reef.charge / 9) % 2 === 1) {
            g.fillStyle = '#ff5f7e'
            g.beginPath()
            g.moveTo(-16, 0)
            g.lineTo(-4, -6)
            g.lineTo(-4, 6)
            g.closePath()
            g.fill()
          }
        }
        if (reef.kind === 'dolphin' && reef.charge) {
          // Twin beacons pulse for the whole warning before the dive.
          g.fillStyle = '#fff49c'
          g.globalAlpha = 0.6 + 0.4 * Math.sin(reef.charge / 2)
          for (const side of [-1, 1]) {
            g.beginPath()
            g.arc(2, side * 9 - 6, 3.5, 0, Math.PI * 2)
            g.fill()
          }
          g.globalAlpha = 1
        } else if (dolphinStaggered(reef)) {
          g.strokeStyle = '#fff49c'
          g.lineWidth = 2
          g.beginPath()
          g.arc(
            0,
            0,
            17 + rainbowSignalPulse(tick, 3, calm) * 2,
            0,
            Math.PI * 2,
          )
          g.stroke()
        } else if (reef.kind === 'courier' && reef.charge) {
          // The cargo light flickers before the dash.
          if (Math.floor(reef.charge / 5) % 2 === 0) {
            g.fillStyle = '#ffd36e'
            g.shadowColor = '#ffd36e'
            g.shadowBlur = 14
            g.beginPath()
            g.arc(-2, -4, 5, 0, Math.PI * 2)
            g.fill()
          }
        }
        g.restore()
      }
      for (const pod of survivors) {
        g.save()
        g.translate(pod.x, pod.y)
        g.shadowColor = '#c7ffe6'
        g.shadowBlur = 14
        g.fillStyle = '#1f4a4a'
        g.strokeStyle = '#c7ffe6'
        g.lineWidth = 2
        g.beginPath()
        g.arc(0, 0, 11, 0, Math.PI * 2)
        g.fill()
        g.stroke()
        g.shadowBlur = 0
        g.fillStyle = '#eafff6'
        g.font = 'bold 7px monospace'
        g.textAlign = 'center'
        g.fillText('SOS', 0, 3)
        g.restore()
      }
      if (escort) {
        g.save()
        g.translate(escort.x, escort.y)
        g.shadowColor = '#ffd9f2'
        g.shadowBlur = 16
        g.fillStyle = '#ffd1ec'
        g.strokeStyle = '#7a2f6b'
        g.lineWidth = 2
        g.beginPath()
        g.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2)
        g.fill()
        g.stroke()
        g.shadowBlur = 0
        g.fillStyle = '#7a2f6b'
        for (const x of [-8, 0, 8]) {
          g.beginPath()
          g.arc(x, -1, 2.4, 0, Math.PI * 2)
          g.fill()
        }
        g.fillStyle = '#240c42'
        g.fillRect(-15, -18, 30, 4)
        g.fillStyle = '#9fffcf'
        g.fillRect(-14, -17, (28 * escort.hull) / ROSEFIN_ESCORT.podHull, 2)
        g.font = 'bold 7px monospace'
        g.textAlign = 'center'
        g.fillStyle = '#fff0fb'
        g.fillText('COURIER', 0, 20)
        g.restore()
      }
      if (nemi) {
        g.save()
        g.translate(nemi.x, nemi.y)
        g.shadowColor = '#a7ffdf'
        g.shadowBlur = 18
        g.fillStyle = '#173f53'
        g.strokeStyle = '#e0ffbc'
        g.lineWidth = 3
        g.beginPath()
        g.arc(0, 0, 15, 0, 2 * Math.PI)
        g.fill()
        g.stroke()
        g.shadowBlur = 0
        g.fillStyle = '#f1ffda'
        g.font = 'bold 9px monospace'
        g.textAlign = 'center'
        g.fillText('NEMI', 0, 3)
        g.restore()
      }
      if (nurseryActive()) {
        const pod = choirPodAvailable(nurseryFrame(), nurseryChoirMask)
        if (pod) {
          const x = choirPodX(nurseryFrame(), pod.at)
          const y = laneY(pod.lane)
          g.save()
          g.translate(x, y)
          if (drawRainbowRouteObjectSprite(g, 'coral-choir-pod', 30)) {
            g.restore()
          } else {
            g.shadowColor = '#8effef'
            g.shadowBlur = 12
            g.fillStyle = '#462767'
            g.strokeStyle = '#f8bbef'
            g.lineWidth = 2.5
            g.beginPath()
            g.ellipse(0, 0, 12, 10, 0, 0, Math.PI * 2)
            g.fill()
            g.stroke()
            g.fillStyle = '#a9fff5'
            g.beginPath()
            g.arc(0, 0, 5, 0, Math.PI * 2)
            g.fill()
            g.restore()
          }
        }
      }
      if (guardian) {
        g.save()
        g.translate(guardian.x, guardian.y)
        if (
          rainbowGuardianMarksLanes(guardian) &&
          rainbowGuardianWarning(guardian)
        ) {
          // Every lane it will fire down is marked for the whole charge.
          g.save()
          g.strokeStyle = '#ffb38a'
          g.globalAlpha = 0.6
          g.lineWidth = 2
          g.setLineDash([6, 5])
          for (const lane of guardian.lanes) {
            g.beginPath()
            g.moveTo(-18, lane - guardian.y)
            g.lineTo(-guardian.x, lane - guardian.y)
            g.stroke()
          }
          g.restore()
          // The Kelp Warden's comb is kelp: a frond waves at the head of each marked lane (278928).
          if (guardian.kind === 'kelpwarden')
            for (const lane of guardian.lanes) {
              g.save()
              g.translate(-30, lane - guardian.y)
              g.rotate(
                -Math.PI / 2 +
                  (calm ? 0 : Math.sin(guardian.frame / 9 + lane) * 0.25),
              )
              drawRainbowHazardSprite(g, 'kelp-frond', 34)
              g.restore()
            }
        }
        g.save()
        applyRainbowSwimMotion(g, guardian.kind, guardian.frame, calm)
        // Conductor rainbow t-011: guardians wind up like the bosses (body only; ring and hitbox stay put).
        const guardianWindup = stackRainbowBossPose(
          rainbowBossWindup(
            guardian.leaving ? 0 : guardian.nextVolley - guardian.frame,
            RAINBOW_GUARDIAN.warningFrames,
            calm,
          ),
          bossRecoil(guardian, calm),
        )
        g.translate(guardianWindup.pull, 0)
        g.scale(guardianWindup.scaleX, guardianWindup.scaleY)
        if (!drawRainbowGuardianSprite(g, guardian.kind)) {
          g.save()
          g.scale(2.3, 2.3)
          // The Herald is a harbinger grown huge until its own picture lands.
          if (
            !drawRainbowEnemySprite(
              g,
              guardian.kind === 'herald'
                ? 'harbinger'
                : guardian.kind === 'matriarch' ||
                    guardian.kind === 'kelpwarden' ||
                    guardian.kind === 'siren'
                  ? 'lantern'
                  : guardian.kind === 'herder'
                    ? 'cutter'
                    : guardian.kind === 'warden'
                      ? 'bulwark'
                      : guardian.kind === 'lampkeeper'
                        ? 'mirror'
                        : guardian.kind,
            )
          ) {
            g.fillStyle =
              guardian.kind === 'urchin'
                ? '#d09ffd'
                : guardian.kind === 'lantern'
                  ? '#afffea'
                  : guardian.kind === 'courier'
                    ? '#ffd1ec'
                    : guardian.kind === 'mirror'
                      ? '#c9f2ff'
                      : '#ff9e7a'
            g.beginPath()
            g.arc(0, 0, 11, 0, Math.PI * 2)
            g.fill()
          }
          g.restore()
        }
        g.restore()
        // Same charge cue as the bosses: a pulsing ring that never fades below three quarters.
        if (rainbowGuardianWarning(guardian)) {
          g.strokeStyle = '#fffbb6'
          g.lineWidth = 4
          g.globalAlpha = 0.75 + 0.25 * Math.sin(guardian.frame / 3)
          g.beginPath()
          g.arc(0, 0, RAINBOW_GUARDIAN.hitRadius + 6, 0, Math.PI * 2)
          g.stroke()
          g.globalAlpha = 1
        }
        g.fillStyle = '#240c42'
        g.fillRect(-26, -42, 52, 6)
        g.fillStyle = '#ffe58a'
        g.fillRect(-25, -41, 50 * Math.max(0, guardian.hp / guardian.maxHp), 4)
        g.restore()
      }
      if (station) {
        g.save()
        g.translate(station.x, station.y)
        g.strokeStyle = '#b3ffdf'
        g.fillStyle = '#163b46'
        g.lineWidth = 3
        g.beginPath()
        g.arc(0, 0, 16, 0, Math.PI * 2)
        g.fill()
        g.stroke()
        g.font = 'bold 9px monospace'
        g.fillStyle = '#b3ffdf'
        g.textAlign = 'center'
        g.fillText('SOS', 0, 3)
        g.restore()
      }
      if (boss) {
        g.save()
        g.translate(boss.x, boss.y)
        const glow = bossTelegraph(boss)
        const windup = stackRainbowBossPose(
          rainbowBossWindup(
            boss.nextVolleyAt - boss.frame,
            BOSS_TELEGRAPH_FRAMES,
            calm,
          ),
          bossRecoil(boss, calm),
        )
        g.translate(windup.pull, 0)
        g.scale(windup.scaleX, windup.scaleY)
        g.shadowColor = glow ? '#fff7a7' : '#ffaff1'
        g.shadowBlur = glow ? 25 : 9
        // The painted seahorse carries the escape pod in its coil; the vector body carries it at its belly.
        const painted = drawRainbowBossSprite(g, 'b01', boss.phase, -10, 0, 116)
        const pod = painted ? { x: 23, y: 2, rx: 11, ry: 13 } : null
        if (painted) {
          g.shadowBlur = 0
          // The ring pulses but never fades below half strength, so a phone-sized canvas still shows it.
          if (glow) {
            g.strokeStyle = '#fffbb6'
            g.lineWidth = 4
            g.globalAlpha = 0.75 + 0.25 * Math.sin(boss.frame / 3)
            g.beginPath()
            g.arc(-17, 0, 41, 0, Math.PI * 2)
            g.stroke()
            g.globalAlpha = 1
          }
        } else {
          g.fillStyle = boss.phase === 3 ? '#c791ff' : '#ffd0ef'
          g.beginPath()
          g.ellipse(0, 0, 38, 49, -0.2, 0, Math.PI * 2)
          g.fill()
          g.strokeStyle = glow ? '#fffbb6' : '#724aab'
          g.lineWidth = glow ? 5 : 3
          g.beginPath()
          g.moveTo(12, -32)
          g.quadraticCurveTo(-54, -72, -41, -22)
          g.quadraticCurveTo(-12, 1, -30, 42)
          g.quadraticCurveTo(-10, 70, 15, 40)
          g.stroke()
          g.shadowBlur = 0
          g.fillStyle = '#3d205a'
          g.beginPath()
          g.arc(-16, -19, 6, 0, Math.PI * 2)
          g.fill()
        }
        const {
          x: podX,
          y: podY,
          rx,
          ry,
        } = pod ?? {
          x: -9,
          y: 16,
          rx: 13,
          ry: 19,
        }
        g.fillStyle = '#e2fff6'
        g.beginPath()
        g.ellipse(podX, podY, rx, ry, -0.1, 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = '#5bdac8'
        g.lineWidth = 2
        g.stroke()
        g.fillStyle = '#3d8b94'
        g.font = `bold ${painted ? 7 : 9}px monospace`
        g.textAlign = 'center'
        g.fillText('POD', podX, podY + (painted ? 2 : 3))
        g.restore()
        g.fillStyle = '#240c42'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#ffb9e6'
        g.fillRect(150, 32, 180 * Math.max(0, boss.hp / boss.maxHp), 10)
        g.strokeStyle = '#fff7cf'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.fillStyle = '#fff7cf'
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        bossBarLabel(g, 'B01 PEARL SEAHORSE', 53)
        g.textAlign = 'left'
      }
      if (moonBoss) {
        const warn = moonjellyBossWarning(moonBoss)
        g.save()
        g.translate(moonBoss.x, moonBoss.y)
        // Conductor rainbow t-011: the bell colony draws back and swells before each volley; draw-only.
        const moonWindup = stackRainbowBossPose(
          rainbowBossWindup(
            moonBoss.nextVolley - moonBoss.frame,
            MOONJELLY_WARNING_FRAMES,
            calm,
          ),
          bossRecoil(moonBoss, calm),
        )
        g.translate(moonWindup.pull, 0)
        g.scale(moonWindup.scaleX, moonWindup.scaleY)
        g.shadowColor = warn ? '#fff49c' : '#affff7'
        g.shadowBlur = warn ? 25 : 12
        if (
          drawRainbowBossSprite(
            g,
            'b02',
            moonBoss.phase,
            -10,
            4 + Math.sin(moonBoss.frame / 24) * 2,
            102,
          )
        ) {
          g.shadowBlur = 0
          // The ring pulses but never fades below half strength, so a phone-sized canvas still shows it.
          if (warn) {
            g.strokeStyle = '#fff3a2'
            g.lineWidth = 4
            g.globalAlpha = 0.75 + 0.25 * Math.sin(moonBoss.frame / 3)
            g.beginPath()
            g.arc(-17, 0, 47, 0, Math.PI * 2)
            g.stroke()
            g.globalAlpha = 1
          }
        } else {
          g.fillStyle = '#b4f4f1b8'
          g.strokeStyle = warn ? '#fff3a2' : '#c5f7ff'
          g.lineWidth = warn ? 5 : 3
          g.beginPath()
          g.ellipse(0, -9, 42, 38, 0, Math.PI, 2 * Math.PI)
          g.fill()
          g.stroke()
          g.shadowBlur = 0
          for (let arm = -3; arm <= 3; arm++) {
            g.beginPath()
            g.moveTo(arm * 10, -8)
            g.quadraticCurveTo(
              arm * 14 + Math.sin(moonBoss.frame / 24 + arm) * 8,
              41,
              arm * 9,
              55,
            )
            g.stroke()
          }
          g.fillStyle = '#edffff'
          g.beginPath()
          g.arc(-11, -23, 7, 0, 2 * Math.PI)
          g.fill()
        }
        g.restore()
        g.fillStyle = '#1d2750'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#c2fff4'
        g.fillRect(150, 32, 180 * Math.max(0, moonBoss.hp / moonBoss.maxHp), 10)
        g.strokeStyle = '#fff4c4'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#fff4c4'
        bossBarLabel(g, 'B02 AURELIA ARRAY', 53)
        g.textAlign = 'left'
      }
      if (crown && crown.target === 'flagship' && eclipseCrownWarning(crown)) {
        // Every lane the flagship's lances will fire down is marked for the whole warning.
        g.save()
        g.strokeStyle = '#ffd76a'
        g.globalAlpha = 0.55 + 0.2 * Math.sin(crown.frame / 3)
        g.lineWidth = 4
        g.setLineDash([10, 6])
        for (const y of crown.lanes) {
          g.beginPath()
          g.moveTo(crown.x - 30, y)
          g.lineTo(0, y)
          g.stroke()
        }
        g.restore()
      }
      if (crown && crown.plea > 0) {
        // The Crown pleads: the high band is where a crew stands down.
        g.save()
        g.fillStyle = '#ffe9a8'
        g.globalAlpha = 0.16 + 0.06 * Math.sin(crown.frame / 6)
        g.fillRect(0, 30, W, FINALE.restoreBelow - 30)
        g.globalAlpha = 1
        g.textAlign = 'center'
        g.font = 'bold 10px monospace'
        g.fillStyle = '#fff4c4'
        g.fillText(
          `THE CROWN PLEADS · FLY HIGH TO STAND DOWN · ${Math.ceil(crown.plea / 60)}`,
          W / 2,
          60,
        )
        g.textAlign = 'left'
        g.restore()
      }
      if (crown) {
        const warn = eclipseCrownWarning(crown)
        if (warn && crown.phase === 1 && crown.target === 'crown') {
          // Every spoke the volley will fire down is drawn for the whole warning; the wedges are safe.
          g.save()
          g.strokeStyle = '#ff9fd8'
          g.globalAlpha = 0.5 + 0.2 * Math.sin(crown.frame / 3)
          g.lineWidth = 3
          g.setLineDash([8, 6])
          for (const angle of eclipseCrownSpokes(crown)) {
            g.beginPath()
            g.moveTo(crown.x, crown.y)
            g.lineTo(
              crown.x + Math.cos(angle) * 520,
              crown.y + Math.sin(angle) * 520,
            )
            g.stroke()
          }
          g.restore()
        }
        g.save()
        g.translate(crown.x, crown.y)
        g.shadowColor = warn ? '#fff49c' : '#ff9fd8'
        g.shadowBlur = warn ? 24 : 12
        if (crown.plea > 0) g.globalAlpha = 0.7
        if (crown.target === 'flagship') {
          if (!drawRainbowFlagshipSprite(g, crown.phase))
            drawMotherlandFlagship(g, crown.phase, crown.frame)
        } else if (
          !drawRainbowBossSprite(g, 'b09', crown.phase === 1 ? 1 : 2, 0, 0, 160)
        ) {
          g.fillStyle = '#2a1a4a'
          g.beginPath()
          g.arc(0, 0, ECLIPSE_CROWN.ringRadius, 0, Math.PI * 2)
          g.fill()
        }
        g.shadowBlur = 0
        // The crown ring itself (the flagship carries it in its clamps).
        g.strokeStyle = crown.phase === 1 ? '#ffd27a' : '#8a7aa8'
        g.lineWidth = 3
        g.beginPath()
        g.arc(0, 0, ECLIPSE_CROWN.ringRadius, 0, Math.PI * 2)
        g.stroke()
        if (warn) {
          g.strokeStyle = '#fffbb6'
          g.lineWidth = 4
          g.globalAlpha = 0.75 + 0.25 * Math.sin(crown.frame / 3)
          g.beginPath()
          g.arc(0, 0, ECLIPSE_CROWN.ringRadius + 8, 0, Math.PI * 2)
          g.stroke()
          g.globalAlpha = 1
        }
        g.restore()
        // The heart node: home in the crown, then drifting free and open to every shot.
        g.save()
        g.translate(crown.heartX, crown.heartY)
        g.fillStyle =
          crown.target === 'flagship'
            ? '#ffd76a'
            : crown.phase === 2
              ? '#ff5ac8'
              : '#c9708e'
        g.shadowColor = '#ff9fd8'
        g.shadowBlur = crown.phase === 2 ? 18 : 6
        g.beginPath()
        g.moveTo(0, 8)
        g.bezierCurveTo(-14, -2, -8, -14, 0, -6)
        g.bezierCurveTo(8, -14, 14, -2, 0, 8)
        g.fill()
        if (crown.phase === 2) {
          g.strokeStyle = '#ffffff'
          g.lineWidth = 2
          g.beginPath()
          g.arc(0, 0, ECLIPSE_CROWN.heartRadius, 0, Math.PI * 2)
          g.stroke()
        }
        g.restore()
        g.fillStyle = '#1a0a30'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#ff5ac8'
        g.fillRect(150, 32, 180 * Math.max(0, crown.hp / crown.maxHp), 10)
        g.strokeStyle = '#ffe2fa'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#ffffff'
        bossBarLabel(
          g,
          crown.target === 'flagship'
            ? crown.phase === 2
              ? 'B09 MOTHERLAND FLAGSHIP · CLAMPS OPEN'
              : 'B09 MOTHERLAND FLAGSHIP'
            : crown.plea > 0
              ? 'B09 ECLIPSE CROWN · PLEADING'
              : crown.phase === 2
                ? 'B09 ECLIPSE CROWN · HEART FREE'
                : 'B09 ECLIPSE CROWN',
          41,
        )
        g.textAlign = 'left'
      }
      if (choiceFrame !== null) {
        // The final choice: three lanes, each named; the crew flies to one.
        const lanes = [
          ['restore', 'RESTORE ITS FIRST RULE', '#ffd27a'],
          ['evacuate', 'EVACUATE EVERYONE', '#9ff3ff'],
          ['sever', 'SEVER ITS CONTROL', '#ff9fd8'],
        ] as const
        g.save()
        for (const [choice, label, color] of lanes) {
          const y = FINALE_LANES[choice]
          g.globalAlpha = 0.18
          g.fillStyle = color
          g.fillRect(0, y - 24, W, 48)
          g.globalAlpha = 1
          g.fillStyle = color
          g.font = 'bold 10px monospace'
          g.textAlign = 'right'
          g.fillText(label, W - 10, y + 4)
        }
        g.fillStyle = '#180d38d9'
        g.fillRect(W / 2 - 70, H - 21, 140, 15)
        g.textAlign = 'center'
        g.fillStyle = '#ffffff'
        g.font = 'bold 9px monospace'
        g.fillText(
          `CHOOSE TOGETHER · ${Math.ceil((FINALE.choiceFrames - choiceFrame) / 60)}`,
          W / 2,
          H - 10,
        )
        g.restore()
      }
      if (escapeFrame !== null) {
        // How far the crew has flown through the closing corridors.
        g.fillStyle = '#1a0a30'
        g.fillRect(148, 30, 184, 10)
        g.fillStyle = '#9ff3ff'
        g.fillRect(
          150,
          32,
          180 * Math.min(1, escapeFrame / ECLIPSE_ESCAPE.frames),
          6,
        )
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#ffffff'
        g.fillText('ESCAPE · FOLLOW THE LIGHT', 240, 50)
        g.textAlign = 'left'
      }
      if (leviathan) {
        const warn = prismLeviathanWarning(leviathan)
        const exposed = prismLeviathanExposed(leviathan)
        if (warn && prismLeviathanTidal(leviathan)) {
          // The tidal wall's gap is lit for the whole warning; everywhere else the wall will roll.
          g.save()
          g.fillStyle = '#ff5ac8'
          g.globalAlpha = 0.16
          g.fillRect(0, 30, W, leviathan.gapY - PRISM_LEVIATHAN.gapHalf - 30)
          g.fillRect(
            0,
            leviathan.gapY + PRISM_LEVIATHAN.gapHalf,
            W,
            H - leviathan.gapY - PRISM_LEVIATHAN.gapHalf,
          )
          g.globalAlpha = 0.8
          g.strokeStyle = '#c7ffe6'
          g.lineWidth = 2
          g.setLineDash([8, 6])
          for (const edge of [-1, 1]) {
            g.beginPath()
            g.moveTo(0, leviathan.gapY + edge * PRISM_LEVIATHAN.gapHalf)
            g.lineTo(W, leviathan.gapY + edge * PRISM_LEVIATHAN.gapHalf)
            g.stroke()
          }
          g.restore()
        }
        const leviathanWindup = stackRainbowBossPose(
          rainbowBossWindup(
            leviathan.nextVolley - leviathan.frame,
            prismLeviathanWarningFrames(leviathan),
            calm,
          ),
          bossRecoil(leviathan, calm),
        )
        g.save()
        g.translate(leviathan.x, leviathan.y)
        g.shadowColor = exposed ? '#ff7ad9' : warn ? '#fff49c' : '#9fd8ff'
        g.shadowBlur = warn || exposed ? 24 : 10
        // Only the painted body winds up; spire locks, gem and rings stay true to the hitbox.
        g.save()
        g.translate(leviathanWindup.pull, 0)
        g.scale(leviathanWindup.scaleX, leviathanWindup.scaleY)
        if (!drawRainbowBossSprite(g, 'b08', leviathan.phase, 0, 0, 170)) {
          g.fillStyle = '#2a4a8a'
          g.beginPath()
          g.ellipse(0, 0, 70, 28, 0, 0, Math.PI * 2)
          g.fill()
        }
        g.restore()
        g.shadowBlur = 0
        for (const [i, offset] of PRISM_LEVIATHAN.lockOffsets.entries()) {
          if (leviathan.locks[i]! <= 0) continue
          // A spire lock on its back: shoot it off.
          g.fillStyle = '#ffd27a'
          g.strokeStyle = '#7a3a1a'
          g.lineWidth = 2
          g.beginPath()
          g.moveTo(offset - 7, -PRISM_LEVIATHAN.lockRise + 9)
          g.lineTo(offset, -PRISM_LEVIATHAN.lockRise - 10)
          g.lineTo(offset + 7, -PRISM_LEVIATHAN.lockRise + 9)
          g.closePath()
          g.fill()
          g.stroke()
        }
        if (warn) {
          g.strokeStyle = '#fffbb6'
          g.lineWidth = 4
          g.globalAlpha = 0.75 + 0.25 * Math.sin(leviathan.frame / 3)
          g.beginPath()
          g.arc(0, 0, PRISM_LEVIATHAN.bodyRadius + 8, 0, Math.PI * 2)
          g.stroke()
          g.globalAlpha = 1
        }
        if (exposed) {
          g.strokeStyle = '#ff7ad9'
          g.lineWidth = 3
          g.beginPath()
          g.arc(
            -PRISM_LEVIATHAN.gemOffset,
            -4,
            PRISM_LEVIATHAN.gemRadius + 2 * Math.sin(leviathan.frame / 2),
            0,
            Math.PI * 2,
          )
          g.stroke()
        }
        g.restore()
        g.fillStyle = '#1a0a30'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#c9708e'
        g.fillRect(
          150,
          32,
          180 * Math.max(0, leviathan.hp / leviathan.maxHp),
          10,
        )
        g.strokeStyle = '#ffe2fa'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#ffffff'
        bossBarLabel(
          g,
          exposed ? 'B08 PRISM LEVIATHAN · GEM OPEN' : 'B08 PRISM LEVIATHAN',
          41,
        )
        g.textAlign = 'left'
      }
      if (navigator) {
        // The Lost Navigator's pod: a silver capsule with a blinking beacon.
        g.save()
        g.translate(navigator.x, navigator.y)
        g.fillStyle = '#dfe8f5'
        g.strokeStyle = '#7ad3ff'
        g.lineWidth = 2
        g.beginPath()
        g.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2)
        g.fill()
        g.stroke()
        g.fillStyle = tick % 30 < 15 ? '#7ad3ff' : '#ffffff'
        g.beginPath()
        g.arc(-4, -1, 3, 0, Math.PI * 2)
        g.fill()
        g.restore()
        g.font = 'bold 8px monospace'
        g.textAlign = 'center'
        g.fillStyle = '#c9f2ff'
        g.fillText('NAVIGATOR', navigator.x, navigator.y - 16)
        g.textAlign = 'left'
      }
      if (glassEel) {
        const warn = glassEelWarning(glassEel)
        const exposed = glassEelExposed(glassEel)
        const eelWindup = stackRainbowBossPose(
          rainbowBossWindup(
            glassEel.nextVolley - glassEel.frame,
            glassEelWarningFrames(glassEel),
            calm,
          ),
          bossRecoil(glassEel, calm),
        )
        const body = (y: number, solid: boolean) => {
          g.save()
          g.translate(glassEel!.x, y)
          if (!solid) g.globalAlpha = 0.35
          g.shadowColor =
            exposed && solid ? '#ff7ad9' : warn ? '#fff49c' : '#c9f2ff'
          g.shadowBlur = solid && (warn || exposed) ? 24 : 10
          // Only the true eel's body winds up before a volley; the outline and ring stay true to the hitbox.
          g.save()
          if (solid) {
            g.translate(eelWindup.pull, 0)
            g.scale(eelWindup.scaleX, eelWindup.scaleY)
          }
          if (!drawRainbowBossSprite(g, 'b07', glassEel!.phase, 0, 0, 140)) {
            g.fillStyle = '#9fb8d9'
            g.beginPath()
            g.ellipse(0, 0, 56, 20, 0, 0, Math.PI * 2)
            g.fill()
          }
          g.restore()
          g.shadowBlur = 0
          if (solid) {
            // Only the true eel carries the outline.
            g.strokeStyle = exposed ? '#ff7ad9' : '#ffffff'
            g.lineWidth = exposed ? 3 : 2
            g.beginPath()
            g.arc(0, 0, GLASS_EEL.bodyRadius, 0, Math.PI * 2)
            g.stroke()
          }
          if (warn && solid) {
            g.strokeStyle = '#fffbb6'
            g.lineWidth = 4
            g.globalAlpha = 0.75 + 0.25 * Math.sin(glassEel!.frame / 3)
            g.beginPath()
            g.arc(0, 0, GLASS_EEL.bodyRadius + 8, 0, Math.PI * 2)
            g.stroke()
          }
          g.restore()
        }
        for (const ghost of glassEel.ghosts) body(ghost, false)
        body(glassEel.y, true)
        g.fillStyle = '#0c1a30'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#4f8fc0'
        g.fillRect(150, 32, 180 * Math.max(0, glassEel.hp / glassEel.maxHp), 10)
        g.strokeStyle = '#e8f6ff'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#ffffff'
        bossBarLabel(
          g,
          exposed ? 'B07 GLASS EEL · CORE OPEN' : 'B07 GLASS EEL',
          41,
        )
        g.textAlign = 'left'
      }
      if (lanternRay) {
        const warn = lanternRayWarning(lanternRay)
        const exposed = lanternRayExposed(lanternRay)
        if (warn && lanternRay.phase === 1) {
          // Two broad shadow lanes, dark for the whole warning; the pellet walls race down them.
          g.save()
          g.fillStyle = '#0a0414'
          g.globalAlpha = 0.45 + 0.1 * Math.sin(lanternRay.frame / 3)
          for (const lane of lanternRay.lanes)
            g.fillRect(
              0,
              lane - LANTERN_RAY.laneHalf,
              W,
              LANTERN_RAY.laneHalf * 2,
            )
          g.restore()
        }
        g.save()
        g.translate(lanternRay.x, lanternRay.y)
        g.shadowColor = exposed ? '#ff7ad9' : warn ? '#fff49c' : '#ffd27a'
        g.shadowBlur = warn || exposed ? 24 : 10
        // The ray's body winds up before a volley; nurseries, beacon and ring stay where they can be hit.
        const rayWindup = stackRainbowBossPose(
          rainbowBossWindup(
            lanternRay.nextVolley - lanternRay.frame,
            lanternRayWarningFrames(lanternRay),
            calm,
          ),
          bossRecoil(lanternRay, calm),
        )
        g.save()
        g.translate(rayWindup.pull, 0)
        g.scale(rayWindup.scaleX, rayWindup.scaleY)
        if (!drawRainbowBossSprite(g, 'b06', lanternRay.phase, 0, 0, 150)) {
          g.fillStyle = '#2a3a6a'
          g.beginPath()
          g.ellipse(0, 0, 60, 24, 0, 0, Math.PI * 2)
          g.fill()
        }
        g.restore()
        g.shadowBlur = 0
        for (const [i, side] of [-1, 1].entries()) {
          if (lanternRay.nurseries[i]! <= 0) continue
          // A wing nursery: shoot it off and it stops launching drones.
          g.fillStyle = '#ffd27a'
          g.strokeStyle = '#7a3a1a'
          g.lineWidth = 2
          g.beginPath()
          g.arc(
            10,
            side * LANTERN_RAY.nurseryOffset,
            LANTERN_RAY.nurseryRadius - 3,
            0,
            Math.PI * 2,
          )
          g.fill()
          g.stroke()
        }
        if (warn) {
          g.strokeStyle = '#fffbb6'
          g.lineWidth = 4
          g.globalAlpha = 0.75 + 0.25 * Math.sin(lanternRay.frame / 3)
          g.beginPath()
          g.arc(0, 0, LANTERN_RAY.bodyRadius + 8, 0, Math.PI * 2)
          g.stroke()
          g.globalAlpha = 1
        }
        if (exposed) {
          g.strokeStyle = '#ff7ad9'
          g.lineWidth = 3
          g.beginPath()
          g.arc(
            0,
            LANTERN_RAY.beaconOffset,
            LANTERN_RAY.beaconRadius + 2 * Math.sin(lanternRay.frame / 2),
            0,
            Math.PI * 2,
          )
          g.stroke()
        }
        g.restore()
        g.fillStyle = '#2a0f30'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#b8672a'
        g.fillRect(
          150,
          32,
          180 * Math.max(0, lanternRay.hp / lanternRay.maxHp),
          10,
        )
        g.strokeStyle = '#fff4c4'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#fff4c4'
        bossBarLabel(
          g,
          exposed ? 'B06 LANTERN RAY · BEACON OPEN' : 'B06 LANTERN RAY',
          41,
        )
        g.textAlign = 'left'
      }
      if (sawtooth) {
        const warn = sawtoothWarning(sawtooth)
        const exposed = sawtoothExposed(sawtooth)
        if (sawtoothChargeWarning(sawtooth)) {
          // The charge lane: the band the Regent's body will sweep, marked for the whole jaw warning.
          g.save()
          g.fillStyle = '#ff6b8a'
          g.globalAlpha = 0.14 + 0.08 * Math.sin(sawtooth.frame / 3)
          g.fillRect(
            0,
            sawtooth.aimY - SAWTOOTH.bodyRadius,
            W,
            SAWTOOTH.bodyRadius * 2,
          )
          g.globalAlpha = 0.7
          g.strokeStyle = '#ff9e9e'
          g.lineWidth = 2
          g.setLineDash([8, 6])
          for (const edge of [-1, 1]) {
            g.beginPath()
            g.moveTo(0, sawtooth.aimY + edge * SAWTOOTH.bodyRadius)
            g.lineTo(W, sawtooth.aimY + edge * SAWTOOTH.bodyRadius)
            g.stroke()
          }
          g.restore()
        }
        g.save()
        g.translate(sawtooth.x, sawtooth.y)
        g.shadowColor = exposed ? '#ff7a6b' : warn ? '#fff49c' : '#9fd8ff'
        g.shadowBlur = warn || exposed ? 24 : 10
        // The Regent's body winds up before a charge or fin volley (never mid-charge); ring and jaw stay on the hitbox.
        const sawtoothWindup = stackRainbowBossPose(
          rainbowBossWindup(
            sawtooth.charge === null ? sawtooth.nextVolley - sawtooth.frame : 0,
            sawtoothWarningFrames(sawtooth),
            calm,
          ),
          bossRecoil(sawtooth, calm),
        )
        g.save()
        g.translate(sawtoothWindup.pull, 0)
        g.scale(sawtoothWindup.scaleX, sawtoothWindup.scaleY)
        if (!drawRainbowBossSprite(g, 'b05', sawtooth.phase, 0, 0, 120)) {
          g.fillStyle = '#4a6a9a'
          g.beginPath()
          g.moveTo(-50, 0)
          g.lineTo(30, -26)
          g.lineTo(46, 0)
          g.lineTo(30, 26)
          g.closePath()
          g.fill()
        }
        g.restore()
        g.shadowBlur = 0
        if (warn) {
          g.strokeStyle = '#fffbb6'
          g.lineWidth = 4
          g.globalAlpha = 0.75 + 0.25 * Math.sin(sawtooth.frame / 3)
          g.beginPath()
          g.arc(0, 0, SAWTOOTH.bodyRadius + 8, 0, Math.PI * 2)
          g.stroke()
          g.globalAlpha = 1
        }
        if (exposed) {
          g.strokeStyle = '#ff7a6b'
          g.lineWidth = 3
          g.beginPath()
          g.arc(
            SAWTOOTH.jawOffset,
            0,
            SAWTOOTH.jawRadius + 2 * Math.sin(sawtooth.frame / 2),
            0,
            Math.PI * 2,
          )
          g.stroke()
        }
        g.restore()
        g.fillStyle = '#2a0f30'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#9fd8ff'
        g.fillRect(150, 32, 180 * Math.max(0, sawtooth.hp / sawtooth.maxHp), 10)
        g.strokeStyle = '#fff4c4'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#fff4c4'
        bossBarLabel(
          g,
          exposed ? 'B05 SAWTOOTH REGENT · JAW OPEN' : 'B05 SAWTOOTH REGENT',
          41,
        )
        g.textAlign = 'left'
      }
      if (delphion) {
        const warn = delphionWarning(delphion)
        const exposed = delphionExposed(delphion)
        if (warn && delphion.phase === 2) {
          // The leap fires down the lanes its warning marks.
          g.save()
          g.strokeStyle = '#ffd1f0'
          g.globalAlpha = 0.6
          g.lineWidth = 3
          g.setLineDash([8, 6])
          for (const lane of delphionLeapLanes(delphion)) {
            g.beginPath()
            g.moveTo(delphion.x - 30, lane)
            g.lineTo(0, lane)
            g.stroke()
          }
          g.restore()
        }
        const twins = delphionTwins(delphion)
        const core = delphionCore(delphion)
        const delphionWindup = stackRainbowBossPose(
          rainbowBossWindup(
            delphion.nextVolley - delphion.frame,
            delphionWarningFrames(delphion),
            calm,
          ),
          bossRecoil(delphion, calm),
        )
        g.save()
        // The rear coupling between the twins, with its link core.
        g.strokeStyle = exposed ? '#ff7ad9' : '#c8a8ff'
        g.lineWidth = 4
        g.beginPath()
        g.moveTo(twins[0]!.x + 26, twins[0]!.y)
        g.lineTo(core.x, core.y)
        g.lineTo(twins[1]!.x + 26, twins[1]!.y)
        g.stroke()
        g.fillStyle = exposed ? '#ff7ad9' : '#6b4a9a'
        g.shadowColor = '#ff7ad9'
        g.shadowBlur = exposed ? 22 : 0
        g.beginPath()
        g.arc(
          core.x,
          core.y,
          exposed ? 9 + 2 * Math.sin(delphion.frame / 2) : 7,
          0,
          Math.PI * 2,
        )
        g.fill()
        if (warn && delphion.phase === 3) {
          g.strokeStyle = '#fffbb6'
          g.lineWidth = 3
          g.globalAlpha = 0.75 + 0.25 * Math.sin(delphion.frame / 3)
          g.beginPath()
          g.arc(core.x, core.y, DELPHION.coreRadius + 6, 0, Math.PI * 2)
          g.stroke()
          g.globalAlpha = 1
        }
        g.shadowBlur = 0
        for (const twin of twins) {
          g.save()
          g.translate(twin.x, twin.y)
          g.shadowColor = warn ? '#fff49c' : '#9ff3ff'
          g.shadowBlur = warn ? 22 : 10
          // Both twins wind up together; the coupling, core and beacons stay on the hitboxes.
          g.save()
          g.translate(delphionWindup.pull, 0)
          g.scale(delphionWindup.scaleX, delphionWindup.scaleY)
          if (!drawRainbowBossSprite(g, 'b04', delphion.phase, 0, 0, 96)) {
            g.fillStyle = delphion.phase === 3 ? '#ff9fd8' : '#7fd8ff'
            g.beginPath()
            g.ellipse(0, 0, 34, 16, 0, 0, Math.PI * 2)
            g.fill()
          }
          g.restore()
          g.shadowBlur = 0
          if (warn && delphion.phase === 1) {
            // Beacons: the same never-below-three-quarters pulse as every boss cue.
            g.strokeStyle = '#fffbb6'
            g.lineWidth = 3
            g.globalAlpha = 0.75 + 0.25 * Math.sin(delphion.frame / 3)
            g.beginPath()
            g.arc(0, 0, DELPHION.twinRadius + 4, 0, Math.PI * 2)
            g.stroke()
            g.globalAlpha = 1
          }
          g.restore()
        }
        g.restore()
        g.fillStyle = '#2a0f30'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#ff9fd8'
        g.fillRect(150, 32, 180 * Math.max(0, delphion.hp / delphion.maxHp), 10)
        g.strokeStyle = '#fff4c4'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#fff4c4'
        bossBarLabel(
          g,
          exposed ? 'B04 DELPHION · LINK CORE OPEN' : 'B04 DELPHION',
          41,
        )
        g.textAlign = 'left'
      }
      if (clawBoss) {
        const warn = clawburstWarning(clawBoss)
        const exposed = clawburstExposed(clawBoss)
        if (warn && clawBoss.phase !== 2) {
          // The rail and the punch fire down the lane their warning marks.
          g.save()
          g.strokeStyle = '#ffd1a8'
          g.globalAlpha = 0.55
          g.lineWidth = 3
          g.setLineDash([8, 6])
          g.beginPath()
          g.moveTo(clawBoss.x - 34, clawBoss.y)
          g.lineTo(clawBoss.aimX, clawBoss.aimY)
          g.stroke()
          g.restore()
        }
        g.save()
        g.translate(clawBoss.x, clawBoss.y)
        g.shadowColor = exposed ? '#ff7a6b' : warn ? '#fff49c' : '#ffb38a'
        g.shadowBlur = warn || exposed ? 25 : 12
        // Clawburst's body winds up before a volley or punch; the cue ring and cannon stay on the hitbox.
        const clawWindup = stackRainbowBossPose(
          rainbowBossWindup(
            clawBoss.nextVolley - clawBoss.frame,
            clawburstWarningFrames(clawBoss),
            calm,
          ),
          bossRecoil(clawBoss, calm),
        )
        g.save()
        g.translate(clawWindup.pull, 0)
        g.scale(clawWindup.scaleX, clawWindup.scaleY)
        const clawSprite = drawRainbowBossSprite(
          g,
          'b03',
          clawBoss.phase,
          -10,
          0,
          110,
        )
        g.restore()
        if (clawSprite) {
          g.shadowBlur = 0
          // The ring pulses but never fades below three quarters, so a phone-sized canvas still shows it.
          if (warn) {
            g.strokeStyle = '#fffbb6'
            g.lineWidth = 4
            g.globalAlpha = 0.75 + 0.25 * Math.sin(clawBoss.frame / 3)
            g.beginPath()
            g.arc(-17, 0, 47, 0, Math.PI * 2)
            g.stroke()
            g.globalAlpha = 1
          }
        } else {
          g.fillStyle = clawBoss.phase === 3 ? '#ff8f7a' : '#ffb38a'
          g.strokeStyle = warn ? '#fffbb6' : '#6b2f4a'
          g.lineWidth = warn ? 5 : 3
          g.beginPath()
          g.ellipse(0, 0, 44, 30, 0, 0, Math.PI * 2)
          g.fill()
          g.stroke()
          g.fillRect(-58, -6, 22, 12)
        }
        if (exposed) {
          g.strokeStyle = '#ff7a6b'
          g.lineWidth = 3
          g.beginPath()
          g.arc(-34, 0, 14 + 3 * Math.sin(clawBoss.frame / 2), 0, Math.PI * 2)
          g.stroke()
        }
        g.restore()
        g.fillStyle = '#2a0f30'
        g.fillRect(148, 30, 184, 14)
        g.fillStyle = '#ffb38a'
        g.fillRect(150, 32, 180 * Math.max(0, clawBoss.hp / clawBoss.maxHp), 10)
        g.strokeStyle = '#fff4c4'
        g.lineWidth = 1
        g.strokeRect(148, 30, 184, 14)
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillStyle = '#fff4c4'
        bossBarLabel(
          g,
          exposed ? 'B03 CLAWBURST · CANNON OPEN' : 'B03 CLAWBURST',
          53,
        )
        g.textAlign = 'left'
      }
      // A tightly capped boss flare and lens streak sit behind shots and their dark halos;
      // high-contrast shots skip it.
      drawRainbowBossBloom(g, sparks, calm, contrast)
      // Every solid hostile pellet sits on a dark halo inside its light rim, so it reads against any scenery.
      // Since t-032 each pellet carries its own dark outline too, so the halo is a softer shadow that lets
      // the family's shape read first.
      // High-contrast shots (t-044) make that halo an opaque black disc with a white ring at its edge.
      // Default shots get a firmer halo and a faint ring too (presentation critic P-11).
      const pelletBacking = contrast
        ? RAINBOW_CONTRAST_PELLET
        : RAINBOW_DEFAULT_PELLET
      g.fillStyle = pelletBacking.halo
      g.strokeStyle = pelletBacking.ring
      g.lineWidth = pelletBacking.ringWidth
      for (const bullet of enemyShots) {
        if (bullet.ghost) continue
        g.beginPath()
        g.arc(bullet.x, bullet.y, RAINBOW_SHOT_HALO_RADIUS, 0, Math.PI * 2)
        g.fill()
        g.stroke()
      }
      for (const bullet of enemyShots) {
        if (bullet.ghost) {
          g.save()
          g.globalAlpha = 0.35
          g.strokeStyle = '#c9f2ff'
          g.lineWidth = 1
          g.setLineDash([2, 2])
          g.beginPath()
          g.arc(bullet.x, bullet.y, 4.5, 0, Math.PI * 2)
          g.stroke()
          g.restore()
          continue
        }
        if (bullet.burst === 'split' && bullet.fuse !== undefined) {
          // A lens pellet: three facets that brighten as it nears its split.
          g.fillStyle = bullet.fuse < 20 ? '#ffffff' : '#bfe6ff'
          g.beginPath()
          g.moveTo(bullet.x - 6, bullet.y)
          g.lineTo(bullet.x + 3, bullet.y - 5)
          g.lineTo(bullet.x + 3, bullet.y + 5)
          g.closePath()
          g.fill()
          g.strokeStyle = '#1b163e'
          g.lineWidth = 1.5
          g.stroke()
          continue
        }
        if (bullet.burst === 'cross' && bullet.fuse !== undefined) {
          // Angler lure: a false pickup halo that flashes the cross it is about to fire.
          if (bullet.fuse <= 36) {
            g.save()
            g.strokeStyle = '#ff8a8a'
            g.globalAlpha = 0.5 + 0.3 * Math.sin(bullet.fuse / 2)
            g.lineWidth = 2
            g.beginPath()
            g.moveTo(bullet.x - 70, bullet.y)
            g.lineTo(bullet.x + 70, bullet.y)
            g.moveTo(bullet.x, bullet.y - 70)
            g.lineTo(bullet.x, bullet.y + 70)
            g.stroke()
            g.restore()
          }
          g.fillStyle = '#ffe08a'
          g.beginPath()
          g.arc(bullet.x, bullet.y, 6, 0, Math.PI * 2)
          g.fill()
          g.strokeStyle = '#ffffff'
          g.lineWidth = 2
          g.beginPath()
          g.arc(
            bullet.x,
            bullet.y,
            9 + (bullet.fuse % 12 < 6 ? 2 : 0),
            0,
            Math.PI * 2,
          )
          g.stroke()
          continue
        }
        if (bullet.burst === 'cluster' && bullet.fuse !== undefined) {
          // A mortar shell, and the ring where it will burst, closing as it falls.
          if (bullet.tx !== undefined && bullet.ty !== undefined) {
            g.save()
            g.strokeStyle = '#ff9f6a'
            g.globalAlpha = 0.65
            g.lineWidth = 1.5
            g.setLineDash([4, 4])
            g.beginPath()
            g.arc(
              bullet.tx,
              bullet.ty,
              8 + (bullet.fuse / MORTAR.flight) * 22,
              0,
              Math.PI * 2,
            )
            g.stroke()
            g.restore()
          }
          const shellColors = mortarShell(bullet.shell ?? 1).colors
          g.fillStyle = shellColors[bullet.fuse % 10 < 5 ? 0 : 1]
          g.beginPath()
          g.arc(bullet.x, bullet.y, 7, 0, Math.PI * 2)
          g.fill()
          g.strokeStyle = '#5a2346'
          g.lineWidth = 2
          g.stroke()
          continue
        }
        if (bullet.burst === 'ring' && bullet.fuse !== undefined) {
          // Pistol bubble: swells as it ripens into its ring.
          const r = 6 + (1 - bullet.fuse / 75) * 6
          g.fillStyle = '#9ee7ff55'
          g.beginPath()
          g.arc(bullet.x, bullet.y, r, 0, Math.PI * 2)
          g.fill()
          g.strokeStyle = bullet.fuse < 20 ? '#ffffff' : '#9ee7ff'
          g.lineWidth = 2
          g.stroke()
          continue
        }
        if (bullet.bounces) {
          // Skate glass: a diamond that has not yet glanced off the wall.
          g.fillStyle = '#a6fff0'
          g.beginPath()
          g.moveTo(bullet.x, bullet.y - 6)
          g.lineTo(bullet.x + 5, bullet.y)
          g.lineTo(bullet.x, bullet.y + 6)
          g.lineTo(bullet.x - 5, bullet.y)
          g.closePath()
          g.fill()
          g.strokeStyle = '#1b163e'
          g.lineWidth = 1.5
          g.stroke()
          continue
        }
        // Each family's own animated shape (t-032); calm motion slows the spin and pulse.
        drawRainbowShot(
          g,
          bullet.look ?? 'pearl',
          bullet.x,
          bullet.y,
          bullet.vx,
          bullet.vy,
          (tick - (bullet.born ?? 0)) * (calm ? 0.35 : 1),
          (bullet.born ?? 0) % 5,
        )
      }
      for (const cache of caches) {
        // A white chevron in its pilot's colour ring, the ring running down; it blinks in its last second.
        const left = 1 - cache.age / RECOVERY_CACHE.frames
        if (left < 0.25 && Math.floor(cache.age / 5) % 2 === 0) continue
        g.save()
        g.translate(cache.x, cache.y)
        g.strokeStyle = PILOT_COLORS[pilotOf(cache.seat)]!
        g.lineWidth = 2
        g.beginPath()
        g.arc(0, 0, 10, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2)
        g.stroke()
        g.fillStyle = '#ffffff'
        g.strokeStyle = '#1b163e'
        g.lineWidth = 1.5
        g.beginPath()
        g.moveTo(-5, -5)
        g.lineTo(2, 0)
        g.lineTo(-5, 5)
        g.lineTo(-2, 0)
        g.closePath()
        g.moveTo(1, -5)
        g.lineTo(8, 0)
        g.lineTo(1, 5)
        g.lineTo(4, 0)
        g.closePath()
        g.fill()
        g.stroke()
        g.restore()
      }
      for (const pickup of pickups) {
        // Pickups bob and pulse so they read as something to grab (a fifth of it in calm motion).
        const { bob, pulse, glow } = rainbowPickupBob(tick, pickup.x, calm)
        g.save()
        g.globalAlpha = glow
        g.strokeStyle = '#ffffff'
        g.lineWidth = 1.5
        g.beginPath()
        g.arc(pickup.x, pickup.y + bob, 13 * pulse, 0, Math.PI * 2)
        g.stroke()
        g.restore()
        if (
          drawRainbowPickupSprite(
            g,
            pickup.kind,
            pickup.x,
            pickup.y + bob,
            22 * pulse,
          )
        )
          continue
        g.fillStyle =
          pickup.kind === 'power'
            ? '#a5f3fc'
            : pickup.kind === 'shield'
              ? '#f9a8d4'
              : '#fde68a'
        g.beginPath()
        g.arc(pickup.x, pickup.y + bob, 9, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#21133b'
        g.font = 'bold 10px sans-serif'
        g.textAlign = 'center'
        g.fillText(
          pickup.kind === 'power' ? 'P' : pickup.kind === 'shield' ? 'S' : '★',
          pickup.x,
          pickup.y + bob + 4,
        )
        g.textAlign = 'left'
      }
      if (cometActive()) {
        const cadet = cometCadetAvailable(cometFrame(), cometCadetsMask)
        if (cadet) {
          const x = cometCadetX(cometFrame(), cadet.at)
          const y = laneY(cadet.lane)
          g.save()
          g.translate(x, y)
          if (drawRainbowRouteObjectSprite(g, 'comet-cadet-pod', 34)) {
            g.restore()
          } else {
            g.fillStyle = '#ffe8f8'
            g.strokeStyle = '#35104c'
            g.lineWidth = 2
            g.beginPath()
            g.ellipse(0, 0, 14, 10, 0, 0, Math.PI * 2)
            g.fill()
            g.stroke()
            g.fillStyle = '#8fefff'
            g.beginPath()
            g.ellipse(0, -1, 9, 6, 0, 0, Math.PI * 2)
            g.fill()
            g.fillStyle = '#5a1c76'
            for (const dx of [-6, -2, 2, 6]) {
              g.beginPath()
              g.arc(dx, -1, 1.5, 0, Math.PI * 2)
              g.fill()
            }
            g.strokeStyle = '#ffd16e'
            g.beginPath()
            g.arc(0, 0, 17, -0.8, 0.8)
            g.stroke()
            g.restore()
          }
        }
      }
      // A craft a shot just hurt flashes white.
      g.save()
      g.globalCompositeOperation = 'lighter'
      g.fillStyle = '#ffffff'
      for (const reef of reefs) {
        if (!reef.flash) continue
        g.globalAlpha = (reef.flash / HIT_FLASH_FRAMES) * 0.75
        g.beginPath()
        g.arc(reef.x, reef.y, 15, 0, Math.PI * 2)
        g.fill()
      }
      g.restore()
      // Explosions: sparks that slow and fade, and a shockwave ring.
      for (const spark of sparks) {
        const fade = 1 - spark.age / spark.life
        g.globalAlpha = fade
        if (spark.ring) {
          g.strokeStyle = spark.color
          g.lineWidth = 1 + 3 * fade
          g.beginPath()
          g.arc(spark.x, spark.y, 8 + spark.age * spark.size, 0, Math.PI * 2)
          g.stroke()
        } else {
          g.fillStyle = spark.color
          g.fillRect(
            spark.x - spark.size / 2,
            spark.y - spark.size / 2,
            spark.size,
            spark.size,
          )
        }
      }
      g.globalAlpha = 1
      for (const shot of shots) {
        if (shot.kind === 'beam') continue
        // Every pilot shot leaves a fading wake and its white point twinkles (t-032).
        const speed = Math.hypot(shot.vx, shot.vy) || 1
        g.save()
        g.strokeStyle = PILOT_COLORS[pilotOf(shot.seat)]!
        g.lineCap = 'round'
        g.globalAlpha = calm ? 0.25 : 0.4
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(shot.x, shot.y)
        g.lineTo(
          shot.x - (shot.vx / speed) * 14,
          shot.y - (shot.vy / speed) * 14,
        )
        g.stroke()
        g.restore()
        g.fillStyle = PILOT_COLORS[pilotOf(shot.seat)]!
        if (shot.kind === 'needle') {
          // Rose Needle: a long thin needle with a white point.
          g.fillRect(shot.x - 4, shot.y - 1, 16, 2)
          g.fillStyle = '#fff'
          g.fillRect(shot.x + 9, shot.y - 1, 4, 2)
        } else if (shot.kind === 'thread') {
          // Prism Thread: a bright beam segment with a white core.
          g.fillRect(shot.x - 10, shot.y - 2, 24, 4)
          g.fillStyle = '#fff'
          g.fillRect(shot.x - 8, shot.y - 0.5, 22, 1)
        } else if (shot.kind === 'link' || shot.kind === 'arc') {
          // Halo Link orbs and Comet Arc sparks: C.A.T.S. stars (t-037).
          drawRainbowStarShot(
            g,
            shot.x,
            shot.y,
            PILOT_COLORS[pilotOf(shot.seat)]!,
            tick + shot.x / 9,
          )
        } else {
          // Spread fire: C.A.T.S. hearts in the pilot's colour (t-037).
          drawRainbowHeart(
            g,
            shot.x,
            shot.y,
            PILOT_COLORS[pilotOf(shot.seat)]!,
            tick + shot.y,
          )
        }
      }
      for (let seat = 0; seat < activePlayers; seat++) {
        const ship = ships[seat]!
        // Ships blink while invulnerable, except at the final choice, where nothing fires and every
        // pilot needs to see where they are flying.
        if (
          ship.lives <= 0 ||
          (ship.invulnerable &&
            choiceFrame === null &&
            Math.floor(tick / 6) % 2 === 0)
        )
          continue
        g.save()
        if (fever) drawFeverTrail(g, ship.x, ship.y, tick + seat * 11)
        if (ship.special > 0 && pilotOf(seat) === 1) {
          // Prism Beam: a bright lane from the ship to the edge.
          g.save()
          g.globalCompositeOperation = 'lighter'
          g.strokeStyle = PILOT_COLORS[pilotOf(seat)]!
          g.lineWidth = rainbowCurrentCrackle(tick, calm).beamWidth
          g.beginPath()
          g.moveTo(ship.x + 14, ship.y)
          g.lineTo(W, ship.y)
          g.stroke()
          g.strokeStyle = '#ffffff'
          g.lineWidth = 2
          g.stroke()
          g.restore()
        }
        if (ship.evade > 0 && (pilotOf(seat) === 1 || pilotOf(seat) === 3)) {
          // A dash or a boost leaves a streak.
          g.save()
          g.strokeStyle = PILOT_COLORS[pilotOf(seat)]!
          g.globalAlpha = 0.5
          g.lineWidth = 3
          for (const offset of [-5, 0, 5]) {
            g.beginPath()
            g.moveTo(ship.x - 14, ship.y + offset)
            g.lineTo(ship.x - 44, ship.y + offset)
            g.stroke()
          }
          g.restore()
        }
        g.translate(ship.x, ship.y)
        if (ship.special > 0 && pilotOf(seat) === 0) {
          // Petal Shield: six petals orbit the ship.
          g.save()
          g.fillStyle = PILOT_COLORS[0]!
          g.globalAlpha = 0.85
          for (let k = 0; k < 6; k++) {
            const angle = tick / 8 + (k / 6) * Math.PI * 2
            g.beginPath()
            g.ellipse(
              Math.cos(angle) * RAINBOW_SPECIAL.shield.radius,
              Math.sin(angle) * RAINBOW_SPECIAL.shield.radius,
              5,
              2.5,
              angle,
              0,
              Math.PI * 2,
            )
            g.fill()
          }
          g.restore()
        }
        if (ship.evade > 0 && pilotOf(seat) === 0)
          // Barrel Roll: the ship turns over once (calm keeps a shallow squash, t-011).
          g.scale(1, rainbowBarrelRoll(ship.evade, RAINBOW_EVADE.roll, calm))
        if (ship.evade > 0 && pilotOf(seat) === 2) g.globalAlpha = 0.55
        // Bank into a climb or a dive and lean into a surge (t-011): a draw-only pose, so the hitbox never moves.
        const pose = rainbowShipPose(ship.bank, ship.thrust, calm)
        g.rotate(pose.rotate)
        g.scale(pose.scaleX, pose.scaleY)
        // A hit knocks the craft back, twists and squashes it, then it settles (t-011, draw-only).
        const jolt = shipJolt(ship, calm)
        g.translate(-jolt.pull, 0)
        g.rotate(jolt.rotate)
        g.scale(jolt.scaleX, jolt.scaleY)
        g.shadowColor = PILOT_COLORS[pilotOf(seat)]!
        g.shadowBlur = 10
        // A craft holding still hovers (t-011): the hull alone bobs, so the core marker stays on the hitbox.
        const hover = rainbowShipHover(tick, seat, ship.bank, ship.thrust, calm)
        g.save()
        g.translate(0, hover.bob)
        g.rotate(hover.tilt)
        // Paint recolours the painting only (t-044); the seat glow above keeps the pilot's own colour.
        g.filter = rainbowShipFilter(livery, pilotOf(seat))
        const painted = drawRainbowShipSprite(g, pilotOf(seat))
        g.filter = 'none'
        if (!painted) {
          g.fillStyle = PILOT_COLORS[pilotOf(seat)]!
          g.shadowBlur = 15
          g.beginPath()
          g.moveTo(16, 0)
          g.lineTo(-13, -11)
          g.lineTo(-6, 0)
          g.lineTo(-13, 11)
          g.closePath()
          g.fill()
          g.strokeStyle = '#fff7fc'
          g.lineWidth = 2
          g.stroke()
        }
        g.restore()
        g.shadowBlur = 0
        g.fillStyle = '#44235c'
        g.fillRect(-3, -3, 6, 6)
        g.strokeStyle = PILOT_COLORS[pilotOf(seat)]!
        g.lineWidth = 1
        g.strokeRect(-3, -3, 6, 6)
        if (ship.focus) {
          g.strokeStyle = '#fff'
          g.beginPath()
          g.arc(0, 0, CORE_RADIUS, 0, Math.PI * 2)
          g.stroke()
        }
        if (hitCards[seat]! > 0) {
          // The hit-pose card (t-030): the pilot's painted reaction, framed above her ship as it flickers.
          const pilotName = RAINBOW_PILOTS[pilotOf(seat)]!.name
          g.save()
          g.globalAlpha = Math.min(1, hitCards[seat]! / 12)
          if (drawRainbowPose(g, pilotName, 'hit', -14, -52, 28)) {
            g.strokeStyle = PILOT_COLORS[pilotOf(seat)]!
            g.lineWidth = 1.5
            g.strokeRect(-14, -52, 28, 28)
          }
          g.restore()
        }
        g.restore()
      }
      // Seat tags and super captions, upright and after every hull, each where no other ship or tag is (presentation
      // critics P-22 and R2-04): a tag fills with its pilot's colour once the super is charged, and only a crew of
      // one or two also spells it out.
      const labels = rainbowShipLabels(
        ships.slice(0, activePlayers).map((ship) => ({
          x: ship.x,
          y: ship.y,
          alive: ship.lives > 0,
          ready: ship.charge >= 100,
        })),
        activePlayers,
      )
      for (const label of labels) {
        const ship = ships[label.seat]!
        if (
          ship.invulnerable &&
          choiceFrame === null &&
          Math.floor(tick / 6) % 2 === 0
        )
          continue
        const color = PILOT_COLORS[pilotOf(label.seat)]!
        const ready = ship.charge >= 100
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        if (label.tag) {
          g.beginPath()
          g.arc(
            label.tag.x,
            label.tag.y,
            RAINBOW_SEAT_TAG_RADIUS,
            0,
            Math.PI * 2,
          )
          g.fillStyle = ready ? color : '#160b34cc'
          g.fill()
          g.strokeStyle = ready ? '#ffffff' : color
          g.lineWidth = 1
          g.stroke()
          g.fillStyle = ready ? '#160b34' : '#ffffff'
          g.font = 'bold 7px monospace'
          g.fillText(String(label.seat + 1), label.tag.x, label.tag.y + 0.5)
        }
        if (label.caption && Math.floor(tick / 10) % 2 === 0) {
          g.fillStyle = color
          g.font = 'bold 7px monospace'
          g.fillText(RAINBOW_SUPER_CAPTION, label.caption.x, label.caption.y)
        }
        g.textAlign = 'left'
        g.textBaseline = 'alphabetic'
      }
      for (const burst of bursts) {
        const t = burst.age / BURST_FRAMES
        const fade = 1 - t
        const color = PILOT_COLORS[burst.pilot]!
        g.save()
        if (burst.age < 8 && !calm) {
          g.globalAlpha = (8 - burst.age) / 16
          g.fillStyle = color
          g.fillRect(0, 0, W, H)
        }
        g.globalAlpha = fade
        g.strokeStyle = color
        g.fillStyle = color
        g.shadowColor = color
        g.shadowBlur = 18
        if (burst.pilot === 0) {
          const r = 20 + t * 170
          for (let petal = 0; petal < 8; petal++) {
            const a = (petal / 8) * Math.PI * 2 + t * 1.5
            g.beginPath()
            g.ellipse(
              burst.x + Math.cos(a) * r,
              burst.y + Math.sin(a) * r,
              14 * fade + 4,
              6 * fade + 2,
              a,
              0,
              Math.PI * 2,
            )
            g.fill()
          }
        } else if (burst.pilot === 1) {
          const half = 22 * fade + 2
          g.fillRect(burst.x, burst.y - half, W - burst.x, half * 2)
          g.fillStyle = '#ffffff'
          g.fillRect(burst.x, burst.y - half / 3, W - burst.x, (half * 2) / 3)
        } else if (burst.pilot === 2) {
          g.lineWidth = 4 * fade + 1
          for (const scale of [1, 0.6]) {
            g.beginPath()
            g.arc(burst.x, burst.y, (24 + t * 140) * scale, 0, Math.PI * 2)
            g.stroke()
          }
        } else {
          for (let comet = 0; comet < 7; comet++) {
            const y = burst.y + (comet - 3) * 18
            const x = burst.x + t * (W - burst.x + 60) - comet * 6
            g.beginPath()
            g.moveTo(x, y)
            g.lineTo(x - 46, y - 3)
            g.lineTo(x - 46, y + 3)
            g.closePath()
            g.fill()
          }
        }
        g.restore()
      }
      if (shoalActive()) {
        const frame = shoalFrame()
        const shimmer = calm ? 0.2 : 0.35 + Math.sin(frame / 36) * 0.1
        g.save()
        g.strokeStyle = '#bdeaff'
        g.globalAlpha = shimmer
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(0, H / 2)
        g.lineTo(W, H / 2)
        g.stroke()
        g.restore()
      }
      if (lighthouseActive()) {
        const frame = lighthouseFrame()
        const nextLamp = LIGHTHOUSE_LAMPS.find(
          (lamp, index) =>
            frame > lamp.at - 150 &&
            frame < lamp.at + LIGHTHOUSE.lampWindowFrames &&
            (lighthouseLamps & (1 << index)) === 0,
        )
        if (nextLamp) {
          const y = laneY(nextLamp.lane)
          const fade = Math.min(
            1,
            (150 - Math.max(0, nextLamp.at - frame)) / 45,
          )
          g.save()
          g.globalAlpha =
            fade * (0.65 + rainbowSignalPulse(frame, 8, calm) * 0.12)
          g.strokeStyle = '#fff0b0'
          g.lineWidth = 2
          g.setLineDash([6, 5])
          g.beginPath()
          g.moveTo(0, y)
          g.lineTo(W, y)
          g.stroke()
          g.setLineDash([])
          // The painted lamp hangs at the lane's far end; the dashed lane alone marks it while it loads.
          g.save()
          g.translate(W - 18, y)
          drawRainbowRouteObjectSprite(g, 'lighthouse-lamp', 26)
          g.restore()
          g.fillStyle = '#ffe8a8'
          g.font = 'bold 9px monospace'
          g.textAlign = 'right'
          g.fillText(
            `LIGHT ${nextLamp.id.slice(-1)} · FLY THIS LANE`,
            W - 36,
            y - 8,
          )
          g.restore()
        }
      }
      // Act intro splash: the painted title card fades in under the opening comms while no craft spawn.
      const act = currentAct()
      const introFrame = actFrame(act)
      if (introFrame < INTRO_FRAMES && (moonStart !== null || !defeatedAt)) {
        // The same stage the backdrop flies, so the finale's card is its own once S09 ships (P-07).
        const top = 33 + 60
        g.save()
        g.globalAlpha =
          Math.min(1, introFrame / 15) *
          Math.min(1, (INTRO_FRAMES - introFrame) / 30)
        // The living interlude (t-030) where one shipped, else the still title card.
        const height =
          drawRainbowInterlude(
            g,
            stage,
            W / 2 - 100,
            top,
            200,
            calm,
            introFrame,
          ) || drawRainbowStageCard(g, stage, W / 2 - 100, top, 200)
        const bandY = top + Math.max(height, 40) - 22
        g.fillStyle = '#180d38d9'
        g.fillRect(W / 2 - 100, bandY, 200, 22)
        g.fillStyle = '#ffe7f5'
        g.textAlign = 'center'
        g.font = 'bold 8px monospace'
        g.fillText(ACT_NUMERALS[act - 1]!, W / 2, bandY + 9)
        g.font = 'bold 10px monospace'
        g.fillText(
          [
            'PINKWAKE ESTUARY',
            'MOONJELLY FIELDS',
            'CHROMATIC TRENCH',
            'ROSEFIN EXPRESS',
            'BLOSSOM WRECKYARD',
            'CROWN REEF',
            'GLASS CURRENT',
            'ECLIPSE PALACE',
            'ECLIPSE CROWN',
          ][act - 1]!,
          W / 2,
          bandY + 19,
        )
        g.restore()
      }
      const scene = cometActive()
        ? cometFrame() < COMET.openingEnds
          ? { id: 'X2.OPEN' as const, elapsed: cometFrame() }
          : cometFrame() >= COMET_GUARDIAN.to
            ? {
                id: 'X2.AFTER' as const,
                elapsed: cometFrame() - COMET_GUARDIAN.to,
              }
            : cometFrame() >= COMET_GUARDIAN.from - 288 &&
                cometFrame() < COMET_GUARDIAN.from
              ? {
                  id: 'X2.TURN' as const,
                  elapsed: cometFrame() - (COMET_GUARDIAN.from - 288),
                }
              : null
        : nurseryActive()
          ? nurseryFrame() < NURSERY.openingEnds
            ? { id: 'X1.OPEN' as const, elapsed: nurseryFrame() }
            : nurseryFrame() >= NURSERY_GUARDIAN.to
              ? {
                  id: 'X1.AFTER' as const,
                  elapsed: nurseryFrame() - NURSERY_GUARDIAN.to,
                }
              : nurseryFrame() >= NURSERY_GUARDIAN.from
                ? {
                    id: 'X1.TURN' as const,
                    elapsed: nurseryFrame() - NURSERY_GUARDIAN.from,
                  }
                : null
          : lighthouseActive()
            ? lighthouseFrame() < LIGHTHOUSE.openingEnds
              ? { id: 'X3.OPEN' as const, elapsed: lighthouseFrame() }
              : lighthouseFrame() >= LIGHTHOUSE.bossStarts
                ? {
                    id: 'X3.AFTER' as const,
                    elapsed: lighthouseFrame() - LIGHTHOUSE.bossStarts,
                  }
                : lighthouseFrame() >= LIGHTHOUSE.turnStarts
                  ? {
                      id: 'X3.TURN' as const,
                      elapsed: lighthouseFrame() - LIGHTHOUSE.turnStarts,
                    }
                  : null
            : shoalActive()
              ? shoalFrame() < MIRROR_SHOAL.openingEnds
                ? { id: 'X4.OPEN' as const, elapsed: shoalFrame() }
                : shoalFrame() >= MIRROR_SHOAL.aftermathStarts
                  ? {
                      id: 'X4.AFTER' as const,
                      elapsed: shoalFrame() - MIRROR_SHOAL.aftermathStarts,
                    }
                  : shoalFrame() >= MIRROR_SHOAL.turnStarts
                    ? {
                        id: 'X4.TURN' as const,
                        elapsed: shoalFrame() - MIRROR_SHOAL.turnStarts,
                      }
                    : null
              : act === 1
                ? pinkwakeScene(tick, defeatedAt)
                : act === 2
                  ? moonjellyScene(moonFrame(), moonDefeatedFrame)
                  : act === 3
                    ? trenchScene(trenchFrame(), trenchDefeatedFrame)
                    : act === 4
                      ? rosefinScene(rosefinFrame(), rosefinDefeatedFrame)
                      : act === 5
                        ? wreckScene(wreckFrame(), wreckDefeatedFrame)
                        : act === 6
                          ? reefScene(reefFrame(), reefDefeatedFrame)
                          : act === 7
                            ? glassScene(glassFrame(), glassDefeatedFrame)
                            : act === 8
                              ? palaceScene(palaceFrame(), palaceDefeatedFrame)
                              : finaleScene(
                                  finaleFrame(),
                                  choiceFrame,
                                  escapeFrame,
                                  endingFrame,
                                  pleaElapsed(),
                                  finaleLengths(),
                                )
      const said = scene
        ? cometActive()
          ? ((scene.id === 'X2.OPEN'
              ? COMET_TALKS.opening
              : scene.id === 'X2.TURN'
                ? COMET_TALKS.turn
                : COMET_TALKS.aftermath)[
              Math.floor(scene.elapsed / (scene.id === 'X2.OPEN' ? 80 : 96))
            ] ?? null)
          : nurseryActive()
            ? ((scene.id === 'X1.OPEN'
                ? NURSERY_TALKS.opening
                : scene.id === 'X1.TURN'
                  ? NURSERY_TALKS.turn
                  : NURSERY_TALKS.aftermath)[
                Math.floor(scene.elapsed / (scene.id === 'X1.OPEN' ? 80 : 96))
              ] ?? null)
            : lighthouseActive()
              ? ((scene.id === 'X3.OPEN'
                  ? LIGHTHOUSE_TALKS.opening
                  : scene.id === 'X3.TURN'
                    ? LIGHTHOUSE_TALKS.turn
                    : LIGHTHOUSE_TALKS.aftermath)[
                  Math.floor(scene.elapsed / 96)
                ] ?? null)
              : shoalActive()
                ? ((scene.id === 'X4.OPEN'
                    ? SHOAL_TALKS.opening
                    : scene.id === 'X4.TURN'
                      ? SHOAL_TALKS.turn
                      : SHOAL_TALKS.aftermath)[
                    Math.floor(scene.elapsed / 96)
                  ] ?? null)
                : act === 9
                  ? finaleDialogue(
                      scene.id as FinaleSceneId,
                      scene.elapsed,
                      activePlayers,
                      finaleFlags(),
                      finalChoice,
                      allegiance,
                      partyMask(),
                      routeFlags(),
                      stoodDown,
                    )
                  : act === 8
                    ? palaceDialogue(
                        scene.id as PalaceSceneId,
                        scene.elapsed,
                        activePlayers,
                        palaceFlags(),
                        allegiance,
                        routeFlags(),
                      )
                    : act === 7
                      ? glassDialogue(
                          scene.id as GlassSceneId,
                          scene.elapsed,
                          activePlayers,
                          rescuedNavigator,
                          allegiance,
                          routeFlags(),
                        )
                      : act === 6
                        ? reefDialogue(
                            scene.id as ReefSceneId,
                            scene.elapsed,
                            activePlayers,
                            reefRoute,
                            reefRoute === 'relay' &&
                              pylonsDown >= CROWN_REEF_PYLONS,
                            allegiance,
                            partyMask(),
                          )
                        : act === 5
                          ? wreckDialogue(
                              scene.id as WreckSceneId,
                              scene.elapsed,
                              activePlayers,
                              wreckRoute,
                              wreckRoute === 'depot' &&
                                podsSaved >= WRECK_FORK.podsToFree,
                              routeFlags(),
                            )
                          : act === 4
                            ? rosefinDialogue(
                                scene.id as RosefinSceneId,
                                scene.elapsed,
                                activePlayers,
                                rescuedCourier,
                                routeFlags(),
                              )
                            : act === 3
                              ? trenchDialogue(
                                  scene.id as TrenchSceneId,
                                  scene.elapsed,
                                  activePlayers,
                                  trenchRoute,
                                )
                              : act === 1
                                ? pinkwakeDialogue(
                                    scene.id as PinkwakeSceneId,
                                    scene.elapsed,
                                    activePlayers,
                                    rescuedStation,
                                  )
                                : moonjellyDialogue(
                                    scene.id as
                                      'A02.OPEN' | 'A02.TURN' | 'A02.AFTER',
                                    scene.elapsed,
                                    activePlayers,
                                    rescuedNemi,
                                  )
        : null
      // Acts II-VIII: between scripted scenes, Lilt calls each section as it begins (t-023).
      const flying = scene ? null : flyingAct()
      const callout =
        flying &&
        actCallout(flying.act, flying.sections, flying.frame, activePlayers)
      // The comms switch (t-044): full, story scenes only, or off but for the ending.
      // After each Act's three aftermath lines, one pilot's own arc beat (story critic S8, S9).
      const arcAct = /^A0([1-8])\.AFTER$/.exec(scene?.id ?? '')?.[1]
      const arcBeat =
        !said &&
        arcAct &&
        scene &&
        scene.elapsed >= 3 * ARC_LINE_FRAMES &&
        scene.elapsed < 4 * ARC_LINE_FRAMES
          ? (() => {
              const pilot =
                RAINBOW_PILOTS[
                  pilotOf(rainbowArcSeat(Number(arcAct), activePlayers))
                ]!
              const text = rainbowPilotArcBeat(Number(arcAct), pilot.key)
              return text
                ? {
                    speaker: pilot.name.split(' ')[0]!,
                    text,
                    partyAuthored: true as const,
                  }
                : null
            })()
          : null
      const line = rainbowCommsLine(
        comms,
        said ?? arcBeat,
        callout,
        scene?.id ?? null,
      )
      const dialogue = line && crewLine(line)
      shownComms = dialogue
        ? {
            id: String(scene?.id ?? callout?.id),
            speaker: dialogue.speaker,
            text: dialogue.text,
          }
        : null
      // Pilot status lives inside the 29 px bar now, so prompts sit just under it for any crew size.
      const commsTop = 33
      // Silas, 2026-10-20: a comms line takes the HUD bar's place instead of stacking under it, so the
      // conversation covers no more of the playfield than the header already did. The HUD returns after.
      if (!dialogue) {
        g.fillStyle = '#180d38e8'
        g.fillRect(0, 0, W, 29)
        // Every pilot's status lives inside the 29 px bar, never over the playfield or the boss bar (gameplay
        // critic D4, presentation critic P-08). The title, counters and Act I legend (P-21) take the longest form
        // that clears them on their row, measured in this canvas's own font (presentation critic R2-01).
        for (const item of rainbowHudBarLayout({
          players: activePlayers,
          title: hudTitle(),
          shoals: clearCount,
          novas: supers,
          statuses: ships
            .slice(0, activePlayers)
            .map(
              (_, seat) => `${SHIP_NAMES[pilotOf(seat)]} ${pilotStatus(seat)}`,
            ),
          legend: act === 1,
          measure: (text, font) => {
            g.font = font
            return g.measureText(text).width
          },
        })) {
          g.fillStyle =
            item.seat === undefined
              ? '#ffe7f5'
              : PILOT_COLORS[pilotOf(item.seat)]!
          g.font = item.font
          g.textAlign = item.align
          g.fillText(item.text, item.x, item.y)
        }
        g.textAlign = 'left'
      }
      if (dialogue) {
        g.fillStyle = '#160b34f0'
        g.fillRect(0, 0, W, COMMS_HEIGHT)
        g.fillStyle = '#ffe2fa'
        g.fillRect(0, COMMS_HEIGHT - 1, W, 1)
        // After a fight the pilots speak in their victory pose (t-030) where it shipped.
        const portrait =
          (Boolean(scene?.id.endsWith('.AFTER')) &&
            drawRainbowPose(g, dialogue.speaker, 'victory', HUD_LEFT, 4, 43)) ||
          drawRainbowCommsPortrait(g, dialogue.speaker, HUD_LEFT, 4, 43)
        if (portrait) {
          g.strokeStyle = '#aef6f0'
          g.strokeRect(HUD_LEFT, 4, 43, 43)
        }
        const textX = portrait ? HUD_LEFT + 51 : HUD_LEFT
        const wrap = portrait ? 57 : 65
        g.fillStyle = '#aef6f0'
        g.font = 'bold 10px monospace'
        g.fillText(
          // The speaker and call sign only; scene ids stay internal (story critic S17).
          `${dialogue.speaker.toUpperCase()}${callSignFor(dialogue.speaker)}`,
          textX,
          16,
        )
        const words = dialogue.text.split(' ')
        const lines = ['']
        for (const word of words) {
          const i = lines.length - 1
          if (lines[i]!.length + word.length + 1 > wrap) lines.push(word)
          else lines[i] = (lines[i] ? lines[i] + ' ' : '') + word
        }
        g.fillStyle = '#fff4fa'
        g.font = '9px monospace'
        for (let line = 0; line < Math.min(lines.length, 2); line++) {
          g.fillText(lines[line]!, textX, 30 + line * 12)
        }
        if (scene?.id === 'A09.AFTER') {
          g.textAlign = 'right'
          g.fillStyle = '#aef6f0'
          g.font = 'bold 8px monospace'
          g.fillText('A ▸', HUD_RIGHT, 16)
          g.textAlign = 'left'
          // The painted plate for the choice the crew flew sits under the ending's lines, captioned by road.
          const plateX = (W - ENDING_PLATE_WIDTH) / 2
          // A reviewed one-shot clip of the plate plays where one shipped (P-03); otherwise the still.
          const plateHeight =
            drawRainbowEndingMotion(
              g,
              rainbowEndingPlateName(finalChoice ?? 'evacuate', allegiance),
              plateX,
              ENDING_PLATE_TOP,
              ENDING_PLATE_WIDTH,
              calm,
              endingFrame ?? 0,
            ) ||
            drawRainbowEndingPlate(
              g,
              finalChoice ?? 'evacuate',
              plateX,
              ENDING_PLATE_TOP,
              ENDING_PLATE_WIDTH,
              allegiance,
            )
          if (plateHeight) {
            const captionY = ENDING_PLATE_TOP + plateHeight - 15
            g.fillStyle = '#160b34d9'
            g.fillRect(plateX, captionY, ENDING_PLATE_WIDTH, 15)
            g.fillStyle = '#ffe2fa'
            g.font = 'bold 9px monospace'
            g.textAlign = 'center'
            g.fillText(
              finaleEndingCaption(finalChoice ?? 'evacuate', allegiance),
              W / 2,
              captionY + 11,
            )
            g.textAlign = 'left'
          }
        }
      } else if (restingFrames() !== null) {
        // ACT-STRUCTURE: Act V ends on a recovery and memorial tableau, the second quiet intermission.
        g.fillStyle = '#180d38d9'
        g.fillRect(40, commsTop, W - 80, 33)
        g.fillStyle = '#ffd1ec'
        g.textAlign = 'center'
        const rested = restingFrames()!
        if (rested < RAINBOW_TURN_REVEAL_FRAMES) {
          // The Motherland turn (t-040): the reveal, a line at a time.
          const line = crewLine(
            rainbowTurnLines(activePlayers)[
              Math.floor(rested / RAINBOW_TURN.lineFrames)
            ]!,
          )
          g.font = 'bold 8px monospace'
          g.fillText(line.speaker.toUpperCase(), W / 2, commsTop + 11)
          g.font = '8px monospace'
          const words = line.text.split(' ')
          const half = Math.ceil(words.length / 2)
          g.fillText(words.slice(0, half).join(' '), W / 2, commsTop + 21)
          g.fillText(words.slice(half).join(' '), W / 2, commsTop + 30)
        } else {
          g.font = 'bold 9px monospace'
          g.fillText(
            'FLY HIGH: TURN ON THE EMPIRE · FLY LOW: STAY THE COURSE',
            W / 2,
            commsTop + 17,
          )
          g.font = '8px monospace'
          g.fillText(
            rested >= CROWN_REEF.restMinFrames
              ? `Shields +1 at launch · PRESS A to choose and launch (${Math.ceil((CROWN_REEF.restMaxFrames - rested) / 60)})`
              : `A memorial for the lost ships · ${wreckRoute === 'depot' ? `${podsSaved} survivors home` : 'armory raided'}`,
            W / 2,
            commsTop + 29,
          )
          // The two lanes of the choice, the half the crew flies in lit brighter.
          const ys = livingShips().map((ship) => ship.y)
          const leaning = ys.length ? allegianceFor(ys) : null
          for (const [side, top, bottom] of [
            ['rebel', WALL_TOP, RAINBOW_TURN.split],
            ['loyal', RAINBOW_TURN.split, WALL_BOTTOM],
          ] as const) {
            g.fillStyle =
              side === 'rebel'
                ? leaning === side
                  ? '#ff9fd84d'
                  : '#ff9fd822'
                : leaning === side
                  ? '#9ee7ff4d'
                  : '#9ee7ff22'
            g.fillRect(0, top, W, bottom - top)
            g.fillStyle = side === 'rebel' ? '#ffb8f0' : '#bff3ff'
            g.font = 'bold 10px monospace'
            g.fillText(
              `${side === 'rebel' ? '▲ ' : '▼ '}${RAINBOW_ALLEGIANCE_LABEL[side]}`,
              W / 2,
              side === 'rebel' ? commsTop + 52 : bottom - 12,
            )
          }
        }
        g.textAlign = 'left'
      } else if (dockedFrames() !== null) {
        // ACT-STRUCTURE: Act III ends on a quiet salvage-dock tableau: a bounded repair, then the crew launches.
        const docked = dockedFrames()!
        g.fillStyle = '#180d38d9'
        g.fillRect(40, commsTop, W - 80, 33)
        g.fillStyle = '#ffd9b8'
        g.textAlign = 'center'
        g.font = 'bold 11px monospace'
        g.fillText(
          'CLAWBURST PILOT RESCUED · SALVAGE DOCK',
          W / 2,
          commsTop + 19,
        )
        g.font = '8px monospace'
        g.fillText(
          docked >= ROSEFIN.dockMinFrames
            ? rescuedNemi && routeSettled
              ? `A TO LAUNCH · HIGH: ACT IV · LOW: X1 NURSERY (${Math.ceil((ROSEFIN.dockMaxFrames - docked) / 60)})`
              : `Shields +1 · PRESS A for Rosefin Express (${Math.ceil((ROSEFIN.dockMaxFrames - docked) / 60)})`
            : 'A quiet moment: breathe, repair, then follow the orders upstream',
          W / 2,
          commsTop + 30,
        )
        g.textAlign = 'left'
        if (rescuedNemi && routeSettled) {
          g.save()
          g.setLineDash([8, 5])
          g.lineWidth = 1.5
          g.strokeStyle = '#ffe9a0'
          g.beginPath()
          g.moveTo(W - 175, 135)
          g.lineTo(W, 135)
          g.stroke()
          g.setLineDash([])
          g.font = 'bold 9px monospace'
          g.textAlign = 'right'
          g.fillStyle = '#ffd0ee'
          g.fillText('▲ ACT IV ROSEFIN', W - 8, 123)
          g.fillStyle = '#ffe9a0'
          g.fillText('▼ X1 KELP NEBULA', W - 8, 153)
          g.restore()
        }
      } else if (moonStart === null && defeatedAt !== null) {
        g.fillStyle = '#180d38d9'
        g.fillRect(65, commsTop, W - 130, 33)
        g.fillStyle = '#c7ffe6'
        g.textAlign = 'center'
        g.font = 'bold 11px monospace'
        g.fillText('POD RESCUED · ACT I PREVIEW CLEAR', W / 2, commsTop + 19)
        g.font = '8px monospace'
        g.fillText(
          'Moonjelly Fields incoming: shields and power persist',
          W / 2,
          commsTop + 30,
        )
        g.textAlign = 'left'
      }
      const endingFrames =
        endingFrame === null ? null : finaleLengths().endingFrames
      if (
        endingFrame !== null &&
        endingFrames !== null &&
        endingFrame >= endingFrames
      ) {
        // The credits roll over the halo, naming the crew and the rescued; then THE END.
        const rolled = endingFrame - endingFrames
        g.save()
        g.fillStyle = '#05030fe6'
        g.fillRect(0, 0, W, H)
        g.textAlign = 'center'
        if (rolled < FINALE.creditFrames) {
          const lines = finaleCredits(
            finaleFlags(),
            activePlayers,
            finalChoice ?? 'evacuate',
            allegiance,
            {
              pilots: Array.from({ length: activePlayers }, (_, seat) =>
                pilotOf(seat),
              ),
              callSign: livery?.callSign,
              route: routeFlags(),
              stoodDown,
            },
          )
          const top =
            H + 10 - (rolled / FINALE.creditFrames) * (lines.length * 16 + H)
          for (const [i, line] of lines.entries()) {
            const y = top + i * 16
            if (y < -10 || y > H + 10) continue
            const heading = line === line.toUpperCase() && line.length > 0
            g.fillStyle = heading ? '#ffd27a' : '#ffe7f5'
            g.font = heading ? 'bold 10px monospace' : '9px monospace'
            g.fillText(line, W / 2, y)
          }
        } else {
          g.fillStyle = '#ffd1ec'
          g.font = 'bold 26px monospace'
          g.fillText('THE END', W / 2, 112)
          g.fillStyle = '#ffe7f5'
          g.font = '10px monospace'
          g.fillText(
            `FINAL SCORE ${Math.round(score * level.score)} · ${finaleEndingTitle(finalChoice ?? 'evacuate', allegiance)}`,
            W / 2,
            140,
          )
          if (rolled - FINALE.creditFrames >= FINALE.endMinFrames) {
            g.font = 'bold 9px monospace'
            g.fillStyle = '#9ff3ff'
            g.fillText('THANK YOU FOR FLYING · PRESS A', W / 2, 166)
          }
        }
        g.restore()
      }
      if (act === 8 && palaceDefeatedFrame === null) {
        // The armada count sits on a dark chip so it reads over the bright palace floor.
        g.save()
        g.fillStyle = '#180d38d9'
        g.fillRect(W - 112, H - 19, 108, 14)
        g.font = '8px monospace'
        g.textAlign = 'right'
        g.fillStyle = '#ffd1ec'
        g.fillText(`CAPTIVES FREED ${captivesFreed}`, W - 8, H - 8)
        g.restore()
      }
      if (
        act === 6 &&
        lighthouseStart === null &&
        reefDefeatedFrame !== null &&
        lighthouseRouteUnlocked(reefRoute, reefSettled, pylonsDown) &&
        reefFrame() - reefDefeatedFrame >= CROWN_REEF.aftermathFrames - 180
      ) {
        g.save()
        g.globalAlpha = 0.85
        g.setLineDash([8, 5])
        g.strokeStyle = '#ffeaa0'
        g.beginPath()
        g.moveTo(W - 180, 135)
        g.lineTo(W, 135)
        g.stroke()
        g.setLineDash([])
        g.textAlign = 'right'
        g.font = 'bold 9px monospace'
        g.fillStyle = '#ffeab0'
        g.fillText('▲ X3 LIGHTHOUSE RING', W - 8, 123)
        g.fillStyle = '#bdeaff'
        g.fillText('▼ ACT VII GLASS', W - 8, 153)
        g.restore()
      }
      if (
        act === 7 &&
        shoalStart === null &&
        glassDefeatedFrame !== null &&
        mirrorShoalRouteUnlocked(rescuedNavigator, actContinues) &&
        glassFrame() - glassDefeatedFrame >= GLASS.aftermathFrames - 180
      ) {
        g.save()
        g.globalAlpha = 0.8
        g.setLineDash([8, 5])
        g.strokeStyle = '#f1deff'
        g.beginPath()
        g.moveTo(W - 180, 135)
        g.lineTo(W, 135)
        g.stroke()
        g.setLineDash([])
        g.textAlign = 'right'
        g.font = 'bold 9px monospace'
        g.fillStyle = '#ffc5f0'
        g.fillText('▲ X4 MIRROR SHOAL', W - 8, 123)
        g.fillStyle = '#bdeaff'
        g.fillText('▼ ACT VIII PALACE', W - 8, 153)
        g.restore()
      }
      if (cometActive()) {
        g.save()
        g.fillStyle = '#ffe9b3'
        g.font = 'bold 8px monospace'
        g.textAlign = 'right'
        footerText(
          g,
          'X2 · CADETS ' +
            cometCadetsMask.toString(2).replace(/0/g, '').length +
            '/4 · ' +
            (COMET_SECTIONS.find(
              (section) =>
                cometFrame() >= section.from && cometFrame() < section.to,
            )?.name.toUpperCase() ?? 'CORAL COMET'),
        )
        g.restore()
      }
      if (nurseryActive()) {
        g.save()
        g.fillStyle = '#ffe9b3'
        g.font = 'bold 8px monospace'
        g.textAlign = 'right'
        footerText(
          g,
          'X1 · CHOIR ' +
            nurseryChoirMask.toString(2).replace(/0/g, '').length +
            '/5 · ' +
            (NURSERY_FLIGHT_SECTIONS.find(
              (section) =>
                nurseryFrame() >= section.from && nurseryFrame() < section.to,
            )?.name.toUpperCase() ?? 'LANTERN NURSERY'),
        )
        g.restore()
      }
      if (lighthouseActive()) {
        g.save()
        g.fillStyle = '#ffe9b3'
        g.font = 'bold 8px monospace'
        g.textAlign = 'right'
        footerText(
          g,
          `X3 · LIGHTS ${lighthouseLamps.toString(2).replace(/0/g, '').length}/6 · ` +
            (LIGHTHOUSE_SECTIONS.find(
              (section) =>
                lighthouseFrame() >= section.from &&
                lighthouseFrame() < section.to,
            )?.name.toUpperCase() ?? 'SUNKEN LIGHTHOUSE'),
        )
        g.restore()
      }
      if (shoalActive()) {
        g.save()
        g.fillStyle = '#ffd5f5'
        g.font = 'bold 8px monospace'
        g.textAlign = 'right'
        footerText(
          g,
          'X4 · ' +
            (SHOAL_SECTIONS.find(
              (section) =>
                shoalFrame() >= section.from && shoalFrame() < section.to,
            )?.name.toUpperCase() ?? 'MIRROR SHOAL'),
        )
        g.restore()
      }
      if (
        act === 4 &&
        rescuedCourier &&
        rosefinDefeatedFrame !== null &&
        cometStart === null &&
        wreckStart === null &&
        rosefinFrame() - rosefinDefeatedFrame >= ROSEFIN.aftermathFrames - 180
      ) {
        g.save()
        g.globalAlpha = 0.9
        g.setLineDash([8, 5])
        g.strokeStyle = '#ffe9a0'
        g.beginPath()
        g.moveTo(W - 176, 135)
        g.lineTo(W, 135)
        g.stroke()
        g.setLineDash([])
        g.textAlign = 'right'
        g.font = 'bold 9px monospace'
        g.fillStyle = '#ffe9a0'
        g.fillText('▲ X2 CORAL COMET', W - 8, 123)
        g.fillStyle = '#bdeaff'
        g.fillText('▼ ACT V WRECKYARD', W - 8, 153)
        g.restore()
      }
      if (act === 6 && reefDefeatedFrame === null) {
        const frame = reefFrame()
        if (
          frame >= CROWN_REEF_FORK.markFrom &&
          frame < CROWN_REEF_FORK.decideAt
        ) {
          // The fork: the relay above the line, the shield cache below it.
          g.save()
          g.globalAlpha = 0.6 + 0.25 * rainbowSignalPulse(frame, 8, calm)
          g.strokeStyle = '#ffe2fa'
          g.lineWidth = 1
          g.setLineDash([8, 6])
          g.beginPath()
          g.moveTo(W - 170, CROWN_REEF_FORK.splitY)
          g.lineTo(W, CROWN_REEF_FORK.splitY)
          g.stroke()
          g.setLineDash([])
          g.font = 'bold 9px monospace'
          g.textAlign = 'right'
          g.fillStyle = '#ffd27a'
          g.fillText('▲ DAMAGE RELAY', W - 8, CROWN_REEF_FORK.splitY - 8)
          g.fillStyle = '#9ff3ff'
          g.fillText('▼ SHIELD CACHE', W - 8, CROWN_REEF_FORK.splitY + 16)
          g.restore()
        } else if (
          reefRoute !== null &&
          frame >= CROWN_REEF_FORK.decideAt &&
          frame < CROWN_REEF_FORK.rejoinAt
        ) {
          g.save()
          g.font = '8px monospace'
          g.textAlign = 'right'
          g.fillStyle = reefRoute === 'relay' ? '#ffd27a' : '#9ff3ff'
          footerText(
            g,
            reefRoute === 'relay'
              ? `ROUTE · DAMAGE RELAY · PYLONS ${pylonsDown}/${CROWN_REEF_PYLONS}`
              : 'ROUTE · SHIELD CACHE',
          )
          g.restore()
        }
      }
      if (act === 5 && wreckDefeatedFrame === null) {
        const frame = wreckFrame()
        if (frame >= WRECK_FORK.markFrom && frame < WRECK_FORK.decideAt) {
          // The fork: the depot above the line, the armory below it.
          g.save()
          g.globalAlpha = 0.6 + 0.25 * rainbowSignalPulse(frame, 8, calm)
          g.strokeStyle = '#ffe2fa'
          g.lineWidth = 1
          g.setLineDash([8, 6])
          g.beginPath()
          g.moveTo(W - 170, WRECK_FORK.splitY)
          g.lineTo(W, WRECK_FORK.splitY)
          g.stroke()
          g.setLineDash([])
          g.font = 'bold 9px monospace'
          g.textAlign = 'right'
          g.fillStyle = '#c7ffe6'
          g.fillText('▲ SURVIVOR DEPOT', W - 8, WRECK_FORK.splitY - 8)
          g.fillStyle = '#ffb38a'
          g.fillText('▼ ARMORY', W - 8, WRECK_FORK.splitY + 16)
          g.restore()
        } else if (
          wreckRoute !== null &&
          frame >= WRECK_FORK.decideAt &&
          frame < WRECK_FORK.rejoinAt
        ) {
          // Solenne's forty-second boundary, counted down.
          g.save()
          g.font = '8px monospace'
          g.textAlign = 'right'
          g.fillStyle = wreckRoute === 'depot' ? '#c7ffe6' : '#ffb38a'
          footerText(
            g,
            `${wreckRoute === 'depot' ? `DEPOT · SURVIVORS ${podsSaved}` : 'ARMORY RAID'} · ${Math.ceil((WRECK_FORK.rejoinAt - frame) / 60)}s`,
          )
          g.restore()
        }
      }
      if (act === 3 && trenchDefeatedFrame === null) {
        const frame = trenchFrame()
        if (frame >= TRENCH_FORK.markFrom && frame < TRENCH_FORK.decideAt) {
          // The fork: a channel line with the vault above it and the safe passage below.
          g.save()
          g.globalAlpha = 0.6 + 0.25 * rainbowSignalPulse(frame, 8, calm)
          g.strokeStyle = '#ffe2fa'
          g.lineWidth = 1
          g.setLineDash([8, 6])
          g.beginPath()
          g.moveTo(W - 170, TRENCH_FORK.splitY)
          g.lineTo(W, TRENCH_FORK.splitY)
          g.stroke()
          g.setLineDash([])
          g.font = 'bold 9px monospace'
          g.textAlign = 'right'
          g.fillStyle = '#ffd36e'
          g.fillText('▲ SALVAGE VAULT', W - 8, TRENCH_FORK.splitY - 8)
          g.fillStyle = '#9ff3ff'
          g.fillText('▼ SAFE PASSAGE', W - 8, TRENCH_FORK.splitY + 16)
          g.restore()
        } else if (
          trenchRoute !== null &&
          frame >= TRENCH_FORK.decideAt &&
          frame < TRENCH_FORK.rejoinAt
        ) {
          g.save()
          g.font = '8px monospace'
          g.textAlign = 'right'
          g.fillStyle = trenchRoute === 'vault' ? '#ffd36e' : '#9ff3ff'
          footerText(
            g,
            trenchRoute === 'vault'
              ? 'ROUTE · SALVAGE VAULT'
              : 'ROUTE · SAFE PASSAGE',
          )
          g.restore()
        }
      }
      for (const popup of rainbowShownPopups(popups)) {
        g.save()
        g.globalAlpha = Math.max(0, 1 - popup.age / POPUP_FRAMES)
        g.fillStyle = '#fff2a8'
        g.strokeStyle = '#2a1450'
        g.lineWidth = 3
        g.font = 'bold 9px monospace'
        g.textAlign = 'center'
        const y = Math.max(46, popup.y - popup.age * 0.4)
        g.strokeText(popup.text, Math.min(W - 40, popup.x), y)
        g.fillText(popup.text, Math.min(W - 40, popup.x), y)
        g.restore()
      }
      // Super cut-in: the newest burst's pilot slides in where comms sit, clear of the touch controls. A
      // super has just cleared every enemy shot, so the banner hides no threat while it plays.
      const cut = bursts[bursts.length - 1]
      if (cut) {
        const pilot = RAINBOW_PILOTS[cut.pilot % RAINBOW_PILOTS.length]!
        const slide = calm ? 1 : Math.min(1, cut.age / 6)
        const x = 15 - (1 - slide) * 200
        // A ship flying under the banner stays visible through it.
        const covers = ships
          .slice(0, activePlayers)
          .some(
            (ship) =>
              ship.lives > 0 &&
              ship.x > x - 18 &&
              ship.x < x + 288 &&
              ship.y > commsTop - 18 &&
              ship.y < commsTop + 70,
          )
        g.save()
        g.globalAlpha =
          Math.max(
            0,
            Math.min(1, (BURST_FRAMES - cut.age) / CUTIN_FADE_FRAMES),
          ) * (covers ? 0.55 : 1)
        g.fillStyle = '#160b34ee'
        g.fillRect(x, commsTop, 270, 52)
        const artWidth = drawRainbowSuperCutin(
          g,
          cut.seat,
          x + 2,
          commsTop + 2,
          48,
          cut.age,
          calm,
        )
        g.strokeStyle = PILOT_COLORS[cut.pilot]!
        g.lineWidth = 2
        g.strokeRect(x, commsTop, 270, 52)
        const textX = x + artWidth + 10
        // A Princess Kitty Power (t-039): the pilot and her cat co-pilot, the cry, and the super's own name.
        g.fillStyle = '#fff4fa'
        g.font = 'bold 8px monospace'
        g.fillText(
          `P${cut.seat + 1} ${pilot.name.split(' ')[0]!.toUpperCase()} + ${pilot.copilot.name.toUpperCase()}`,
          textX,
          commsTop + 14,
        )
        g.fillStyle = PILOT_COLORS[cut.pilot]!
        g.font = 'bold 12px monospace'
        g.fillText(`${RAINBOW_KITTY_POWER}!`, textX, commsTop + 30)
        g.fillStyle = '#e8ddff'
        g.font = 'bold 8px monospace'
        g.fillText(pilot.superName.toUpperCase(), textX, commsTop + 44)
        drawKittyFace(
          g,
          x + 246,
          commsTop + 26 + (calm ? 0 : Math.sin(cut.age / 3) * 2),
          PILOT_COLORS[cut.pilot]!,
        )
        g.restore()
      }
      if (continueLeft > 0) {
        const where =
          checkpoint.act === 9 && escapeFrame !== null
            ? 'Escape'
            : checkpointName(checkpoint)
        g.save()
        g.fillStyle = '#0c0620d0'
        g.fillRect(0, 0, W, H)
        g.textAlign = 'center'
        // Lilt speaks the continue beat (story critic S16).
        g.fillStyle = '#aef6f0'
        g.font = 'bold 9px monospace'
        g.fillText('LILT-7', W / 2, 62)
        g.fillStyle = '#fff4fa'
        g.font = '9px monospace'
        g.fillText(
          rainbowContinueLine(checkpoint.act, activePlayers),
          W / 2,
          76,
        )
        g.fillStyle = '#ffd2ef'
        g.font = 'bold 22px monospace'
        g.fillText('CONTINUE?', W / 2, 104)
        g.fillStyle = '#fff2a8'
        g.font = 'bold 40px monospace'
        g.fillText(String(continueSeconds(continueLeft)), W / 2, 148)
        g.fillStyle = '#e8ddff'
        g.font = 'bold 9px monospace'
        g.fillText(
          `PRESS A · ${ACT_NUMERALS[checkpoint.act - 1]} · ${where}`,
          W / 2,
          172,
        )
        g.font = '8px monospace'
        g.fillText(
          `SCORE RETURNS TO ${checkpoint.score}${continues ? ` · CONTINUES ${continues}` : ''}`,
          W / 2,
          186,
        )
        g.restore()
      }
      if (failFrame !== null) {
        // One rescue tally everywhere: the finale's six, palace captives named apart (story critic S15).
        const flags = finaleFlags()
        const lines = failureLines(
          currentAct(),
          finaleRescues(flags),
          savedAct,
          flags.captivesFreed,
        )
        g.save()
        g.fillStyle = '#05030fe6'
        g.fillRect(0, 0, W, H)
        g.textAlign = 'center'
        g.fillStyle = '#ffd2ef'
        g.font = 'bold 20px monospace'
        g.fillText('THE ECLIPSE HOLDS', W / 2, 70)
        g.font = '9px monospace'
        lines.forEach((line, i) => {
          const shown = failFrame! - i * RAINBOW_FAILURE.lineFrames
          if (shown < 0) return
          g.globalAlpha = Math.min(1, shown / 30)
          g.fillStyle = '#e8ddff'
          // Long lines wrap once at the sentence break.
          const [first, ...rest] = line.split('. ')
          g.fillText(rest.length ? `${first}.` : line, W / 2, 112 + i * 34)
          if (rest.length) g.fillText(rest.join('. '), W / 2, 124 + i * 34)
        })
        g.globalAlpha = 1
        g.fillStyle = '#fff2a8'
        g.font = 'bold 11px monospace'
        g.fillText(`FINAL SCORE ${Math.round(score * level.score)}`, W / 2, 224)
        if (failFrame >= RAINBOW_FAILURE.minFrames) {
          g.fillStyle = '#9b8fc4'
          g.font = '8px monospace'
          g.fillText('PRESS A', W / 2, 244)
        }
        g.restore()
      }
      if (selectMenu) {
        const menu = selectMenu
        g.save()
        g.fillStyle = '#0c0620ee'
        g.fillRect(0, 0, W, H)
        g.textAlign = 'center'
        g.fillStyle = '#ffd2ef'
        g.font = 'bold 16px monospace'
        g.fillText('CHOOSE YOUR PILOT', W / 2, 30)
        RAINBOW_PILOTS.forEach((pilot, i) => {
          const x = 18 + i * 113
          const chosen = menu.pilots.includes(i)
          const focused =
            menu.row < activePlayers && menu.pilots[menu.row] === i
          const seat = menu.pilots.indexOf(i)
          g.fillStyle = chosen ? '#2a1450' : '#160b34'
          g.fillRect(x, 42, 105, 162)
          g.strokeStyle = PILOT_COLORS[i]!
          g.lineWidth = focused ? 3 : chosen ? 2 : 1
          g.globalAlpha = chosen ? 1 : 0.55
          g.strokeRect(x, 42, 105, 162)
          if (
            !drawRainbowCommsPortrait(
              g,
              pilot.name.split(' ')[0]!,
              x + 30,
              48,
              44,
            )
          ) {
            g.fillStyle = PILOT_COLORS[i]!
            g.beginPath()
            g.arc(x + 52, 70, 18, 0, Math.PI * 2)
            g.fill()
          }
          g.save()
          g.translate(x + 52, 112)
          g.scale(1.3, 1.3)
          g.filter = rainbowShipFilter(livery, i)
          const painted = drawRainbowShipSprite(g, i)
          g.filter = 'none'
          if (!painted) {
            g.fillStyle = PILOT_COLORS[i]!
            g.beginPath()
            g.moveTo(16, 0)
            g.lineTo(-13, -11)
            g.lineTo(-6, 0)
            g.lineTo(-13, 11)
            g.closePath()
            g.fill()
          }
          g.restore()
          g.fillStyle = PILOT_COLORS[i]!
          g.font = 'bold 10px monospace'
          g.fillText(pilot.name.split(' ')[0]!.toUpperCase(), x + 52, 142)
          g.fillStyle = '#e8ddff'
          g.font = '7px monospace'
          g.fillText(pilot.ship.toUpperCase(), x + 52, 153)
          g.fillText(
            `FOCUS ${RAINBOW_LOADOUTS[i]!.focus.toUpperCase()}`,
            x + 52,
            164,
          )
          g.fillText(`SUPER ${pilot.superName.toUpperCase()}`, x + 52, 175)
          g.fillText(
            `X ${RAINBOW_LOADOUTS[i]!.special.toUpperCase()}`,
            x + 52,
            186,
          )
          g.fillText(
            `Y ${RAINBOW_LOADOUTS[i]!.evade.toUpperCase()}`,
            x + 52,
            197,
          )
          if (seat >= 0) {
            g.fillStyle = PILOT_COLORS[i]!
            g.font = 'bold 9px monospace'
            g.fillText(`P${seat + 1}`, x + 10, 54)
          }
          g.globalAlpha = 1
        })
        const levels = [
          ['CADET', 'Five lives, slower pellets, softer craft: half score'],
          ['PILOT', 'Three lives: the flight as designed'],
          ['ACE', 'Faster pellets, tougher craft and bosses: score x1.5'],
        ] as const
        levels.forEach(([name], i) => {
          const chosen = menu.difficulty === i
          g.fillStyle = chosen
            ? menu.row === 1
              ? '#fff2a8'
              : '#ffd2ef'
            : '#7a6fa4'
          g.font = `bold ${chosen ? 12 : 10}px monospace`
          g.fillText(chosen ? `[ ${name} ]` : name, W / 2 + (i - 1) * 110, 220)
        })
        g.fillStyle = '#e8ddff'
        g.font = '8px monospace'
        g.fillText(levels[menu.difficulty]![1], W / 2, 234)
        g.fillStyle = '#9b8fc4'
        g.fillText(
          menu.row < activePlayers
            ? `P${menu.row + 1} PILOT · LEFT/RIGHT: PICK · UP/DOWN: SEAT · A: LAUNCH`
            : 'DIFFICULTY · LEFT/RIGHT: PICK · UP/DOWN: SEAT · A: LAUNCH',
          W / 2,
          246,
        )
        g.restore()
      }
      if (resumeMenu) {
        const saved = resumeMenu.save
        const won = Object.values(saved.medals)
        g.save()
        g.fillStyle = '#0c0620e0'
        g.fillRect(0, 0, W, H)
        g.textAlign = 'center'
        g.fillStyle = '#ffd2ef'
        g.font = 'bold 18px monospace'
        g.fillText('FLIGHT LOG', W / 2, 88)
        const lines = [
          saved.checkpoint.frame > 0
            ? `CONTINUE · ${ACT_NUMERALS[saved.checkpoint.act - 1]} · ${checkpointName(saved.checkpoint).toUpperCase()}`
            : `CONTINUE · ${ACT_NUMERALS[saved.checkpoint.act - 1]}`,
          'NEW FLIGHT · ACT I',
        ]
        lines.forEach((line, i) => {
          const picked = resumeMenu!.pick === i
          g.fillStyle = picked ? '#fff2a8' : '#9b8fc4'
          g.font = `bold ${picked ? 13 : 11}px monospace`
          g.fillText(`${picked ? '▶ ' : ''}${line}`, W / 2, 124 + i * 22)
        })
        g.fillStyle = '#e8ddff'
        g.font = '8px monospace'
        g.fillText(
          `SCORE ${Math.round(saved.checkpoint.score * RAINBOW_DIFFICULTY[saved.difficulty].score)} · ${RAINBOW_DIFFICULTY_NAMES[ARCADE_DIFFICULTIES.indexOf(saved.difficulty)]!.toUpperCase()} · MEDALS ${won.filter((m) => m === 'gold').length} GOLD ${won.filter((m) => m === 'silver').length} SILVER ${won.filter((m) => m === 'bronze').length} BRONZE`,
          W / 2,
          178,
        )
        g.fillText('UP / DOWN TO CHOOSE · A TO FLY', W / 2, 192)
        g.restore()
      }
    },
  }
}

const module: ArcadeGameModule = { create: createRainbowPrincessPreview }
export default module
export const create = createRainbowPrincessPreview
