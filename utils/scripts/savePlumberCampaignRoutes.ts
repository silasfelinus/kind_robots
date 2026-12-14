// The normal-route course drivers for Worlds 2-5, keyed by map node. Each
// driver supplies button frames to the live game; none injects a clear.
import assert from 'node:assert/strict'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import { FALSE_SWARM_CROSSING, TILE } from '../arcade/games/savePlumberLevels'
import { emptyInput, type InputFrame } from '../arcade/types'
import { driveKelpglassMainRoute } from './savePlumberVentSlalomRoute'
import { driveMoonpoolMainRoute } from './savePlumberMoonpoolRoute'
import { driveDrydockMainRoute } from './savePlumberDrydockRoute'
import { driveLighthouseMainRoute } from './savePlumberLighthouseRoute'
import { driveBulwarkMainRoute } from './savePlumberBulwarkRoute'
import { driveBoneyardMainRoute } from './savePlumberBoneyardRoute'
import { driveApricotSlope } from './savePlumberApricotRoute'
import { driveRootcellarMainRoute } from './savePlumberRootcellarRoute'
import { ciderPilot } from './savePlumberCiderHouseRoute'
import { followSwarms, pilotUntil } from './savePlumberCanopiesRoute'
import * as pressroom from './savePlumberPressroomRoute'
import { driveWindfallRoute } from './savePlumberWindfallRoute'
import { driveConservatoryMainRoute } from './savePlumberConservatoryRoute'
import {
  driveBigTopRigging,
  driveCalliopeKeep,
  driveClocktop,
  driveCottongear,
  driveMirrorHall,
  driveParadeStreet,
  driveStrongmanAlley,
} from './savePlumberClockworkFairRoute'
import { driveRopewayHome } from './savePlumberRopewayRoute'
import { driveWindmillPlatform } from './savePlumberWindmillRoute'
import { driveBecalmedInn } from './savePlumberInnRoute'
import { driveAirshipYard } from './savePlumberAirshipRoute'
import { driveGondolaKeep } from './savePlumberGondolaRoute'
import { driveLightningRodRun } from './savePlumberRodRunRoute'
import { driveThunderStation } from './savePlumberThunderRoute'

const modeOf = (run: PlumberRun): string => run.mode

// The predictive pilot supplies buttons only; the live player physics remain
// enabled, including moving piers, enemies, water, lives and checkpoints.
export function driveOpenCourse(run: PlumberRun) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < 36000; i++) {
    if (run.mode === 'clear' || run.mode === 'over') break
    run.update(run.mode === 'play' ? pilot.pilotInput() : emptyInput())
  }
}

export function driveCanopies(run: PlumberRun) {
  pilotUntil(
    run,
    () =>
      run.ground &&
      run.hero.x > (FALSE_SWARM_CROSSING.from - 1) * TILE &&
      run.hero.x < FALSE_SWARM_CROSSING.from * TILE,
    40000,
  )
  assert.equal(run.mode, 'play')
  const crossing = followSwarms(run, 3)
  assert.ok(!crossing.fell)
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < 40000; i++) {
    // Read through modeOf so the earlier 'play' assertion does not narrow it.
    const mode = modeOf(run)
    if (mode === 'clear' || mode === 'over') break
    run.update(mode === 'play' ? pilot.pilotInput() : emptyInput())
  }
}

export function drivePressroom(run: PlumberRun) {
  pressroom.pilotUntil(run, () => run.hero.x > 126 * TILE)
  assert.equal(run.boltsOpened, 2)
  assert.ok(pressroom.climbReboundWall(run).rebounded)
  pressroom.crossHighRoad(run)
  pressroom.toCheckpoint(run)
  assert.ok(pressroom.runBottlingLine(run).rebounded)
  assert.ok(pressroom.crossVatHall(run).onVat)
  const floor = pressroom.climbPressingFloor(run)
  assert.ok(floor.onShelf && floor.rebounded)
  const pit = pressroom.crossPulpPit(run)
  assert.ok(pit.onBed && pit.bounced)
  assert.ok(pressroom.runCrusherCorridor(run).carried)
  pressroom.enterArena(run)
  assert.equal(run.boss?.name, 'Old Pulpjaw')
  assert.equal(pressroom.fightPulpjaw(run).valveHits, 3)
  for (let i = 0; i < 400 && run.mode === 'play'; i++) pressroom.frame(run)
}

/** Each world's normal road, in map order, ending at its castle. */
export const NORMAL_ROAD: Record<2 | 3 | 4 | 5, readonly string[]> = {
  2: ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle'],
  3: ['3-1', '3-2', '3-h', '3-3', '3-f', '3-4', '3-castle'],
  4: ['4-1', '4-2', '4-3', '4-h', '4-f', '4-4', '4-castle'],
  5: ['5-1', '5-2', '5-h', '5-3', '5-f', '5-4', '5-castle'],
}

export const NORMAL_ROAD_DRIVERS: Record<string, (run: PlumberRun) => void> = {
  '2-1': driveOpenCourse,
  '2-2': driveKelpglassMainRoute,
  '2-3': (run) => driveBoneyardMainRoute(run),
  '2-h': (run) => driveLighthouseMainRoute(run),
  '2-4': driveMoonpoolMainRoute,
  '2-f': (run) => driveBulwarkMainRoute(run),
  '2-castle': (run) => {
    const result = driveDrydockMainRoute(run)
    assert.deepEqual([...result.phases], [1, 2, 3, 4])
    assert.ok(result.tidecoatInFlood)
  },
  '3-1': (run) => driveApricotSlope(run),
  '3-2': driveRootcellarMainRoute,
  '3-h': (run) => ciderPilot(run).toExit(),
  '3-3': driveCanopies,
  '3-f': drivePressroom,
  '3-4': (run) => driveWindfallRoute(run),
  '3-castle': (run) => {
    const result = driveConservatoryMainRoute(run)
    assert.deepEqual([...result.baron.phases], [1, 2, 3, 4])
    assert.ok(result.sluice.opened)
  },
  '4-1': driveParadeStreet,
  '4-2': driveStrongmanAlley,
  '4-3': driveCottongear,
  '4-h': driveMirrorHall,
  '4-f': driveCalliopeKeep,
  '4-4': driveBigTopRigging,
  '4-castle': driveClocktop,
  '5-1': driveRopewayHome,
  '5-2': driveWindmillPlatform,
  '5-h': driveBecalmedInn,
  '5-3': driveAirshipYard,
  '5-f': driveGondolaKeep,
  '5-4': driveLightningRodRun,
  '5-castle': driveThunderStation,
}
