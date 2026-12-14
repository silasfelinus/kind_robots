import assert from 'node:assert/strict'
import {
  ECHO_SLUICE_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
  plumberKeeperShareRelative,
} from '../arcade/games/savePlumberArtDelivery'
import {
  ECHO_AQUEDUCT_FADE,
  ECHO_CONTROL_HEIGHT,
  ECHO_GALLERY_FOCUS,
  ECHO_GALLERY_WATER_ALPHA,
  ECHO_GATE_BAND,
  ECHO_HUSH_BAND,
  ECHO_SLUICE_ART,
  ECHO_SLUICE_CODE,
  echoAqueductFade,
  echoControlSprite,
  echoGalleryBackdrop,
  echoGalleryCrop,
  echoGatePieces,
  echoSluiceArt,
  keyedSprite,
  plumberSpriteKeyTolerance,
  plumberSpritePocketArea,
  stagePlate,
} from '../arcade/games/savePlumberArt'
import {
  CAMPAIGN,
  ECHO_CONTROL,
  ECHO_FLOOR,
  ECHO_GALLERY,
  ECHO_GATES,
  ECHO_INSERT,
  ECHO_LOFT,
  ECHO_SPLICE,
  TILE,
} from '../arcade/games/savePlumberLevels'

// Echo Sluice (stage 6-3): five reviewed keepers, opt-in delivery.
assert.deepEqual(ECHO_SLUICE_DELIVERY_CANDIDATES, {
  echoSluiceBackdrop: {
    path: ECHO_SLUICE_ART.aqueduct,
    job: 83731,
    image: 289839,
  },
  echoSluiceFloodedGallery: {
    path: ECHO_SLUICE_ART.gallery,
    job: 83732,
    image: 289840,
  },
  echoSluiceNoiseGate: {
    path: ECHO_SLUICE_ART.gate,
    job: 83733,
    image: 289841,
  },
  echoSluiceHushGate: { path: ECHO_SLUICE_ART.hush, job: 83734, image: 289842 },
  echoSluiceControl: {
    path: ECHO_SLUICE_ART.control,
    job: 83735,
    image: 289843,
  },
})
assert.equal(new Set(Object.values(ECHO_SLUICE_ART)).size, 5)
for (const [key, candidate] of Object.entries(
  ECHO_SLUICE_DELIVERY_CANDIDATES,
)) {
  // Opt-in: never part of the default delivery set.
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.ok(candidate.path.startsWith('/images/arcade/save-the-plumber/props/'))
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  assert.equal(
    (PLUMBER_DELIVERY_ART as Record<string, unknown>)[key],
    candidate,
  )
  // Unloaded art always falls back to the code-drawn sluice.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
for (const prop of [
  ECHO_SLUICE_ART.gate,
  ECHO_SLUICE_ART.hush,
  ECHO_SLUICE_ART.control,
]) {
  assert.equal(plumberSpritePocketArea(prop), 0)
  assert.equal(plumberSpriteKeyTolerance(prop), 110)
}
assert.equal(plumberSpriteKeyTolerance(ECHO_SLUICE_ART.aqueduct), 46)
assert.equal(plumberSpriteKeyTolerance(ECHO_SLUICE_ART.gallery), 46)
assert.equal(echoSluiceArt(ECHO_SLUICE_CODE), ECHO_SLUICE_ART)
assert.equal(echoSluiceArt('6-2'), null)
assert.equal(echoSluiceArt('6-h'), null)

const stage = CAMPAIGN.find((s) => s.code === ECHO_SLUICE_CODE)!
assert.equal(stage.name, 'Echo Sluice')
const rows = stage.rows

// The aqueduct fades in before the splice, holds over the insert and fades
// out into the Gen-1 finish.
{
  const end = ECHO_SPLICE + ECHO_INSERT
  assert.equal(echoAqueductFade('6-2', ECHO_SPLICE + 40), null)
  assert.equal(
    echoAqueductFade(ECHO_SLUICE_CODE, ECHO_SPLICE - ECHO_AQUEDUCT_FADE),
    null,
  )
  assert.equal(echoAqueductFade(ECHO_SLUICE_CODE, ECHO_SPLICE)?.alpha, 1)
  assert.equal(
    echoAqueductFade(ECHO_SLUICE_CODE, ECHO_SPLICE)?.over,
    ECHO_SLUICE_ART.aqueduct,
  )
  assert.equal(echoAqueductFade(ECHO_SLUICE_CODE, end)?.alpha, 1)
  assert.equal(
    echoAqueductFade(ECHO_SLUICE_CODE, end + ECHO_AQUEDUCT_FADE),
    null,
  )
  const half = echoAqueductFade(
    ECHO_SLUICE_CODE,
    ECHO_SPLICE - ECHO_AQUEDUCT_FADE / 2,
  )
  assert.ok(half && half.alpha > 0.4 && half.alpha < 0.6)
}

// The flooded gallery plate fills inside its walls, under its roof, to its
// floor, cropped low from inside the 1344x768 render.
{
  const g = ECHO_GALLERY
  const slot = echoGalleryBackdrop()
  assert.equal(slot.x, (g.left + 1) * TILE)
  assert.equal(slot.x + slot.w, (g.left + g.width - 1) * TILE)
  assert.equal(slot.y, (g.top + 1) * TILE)
  assert.equal(slot.y + slot.h, g.floor * TILE)
  assert.equal(rows[g.top]![g.left + 1], 'B')
  assert.equal(rows[g.top + 1]![g.left], 'B')
  assert.equal(rows[g.top + 1]![g.left + g.width - 1], 'B')
  assert.equal(rows[g.floor]![g.left + 1], '#')
  assert.notEqual(rows[g.top + 1]![g.left + 1], 'B')
  const crop = echoGalleryCrop(1344, 768)
  assert.ok(crop.sx >= -1e-9 && crop.sx + crop.sw <= 1344 + 1e-9)
  assert.ok(crop.sy >= -1e-9 && crop.sy + crop.sh <= 768 + 1e-9)
  assert.ok(Math.abs(crop.sw / crop.sh - slot.w / slot.h) < 1e-9)
  assert.ok(ECHO_GALLERY_FOCUS > 0.5 && ECHO_GALLERY_FOCUS <= 1)
  assert.ok(ECHO_GALLERY_WATER_ALPHA > 0.3 && ECHO_GALLERY_WATER_ALPHA < 1)
}

// Every gate's painted column covers exactly its rows, one tile wide: the
// whole plate at the bottom, then the band repeated to the top.
{
  assert.ok(ECHO_GATES.length > 10)
  assert.equal(ECHO_GATES.filter((gate) => gate.hush).length, 1)
  const hush = ECHO_GATES.find((gate) => gate.hush)!
  assert.equal(hush.col, ECHO_LOFT.hush)
  for (const gate of ECHO_GATES) {
    for (let row = gate.top; row <= gate.bottom; row++)
      if (row < ECHO_FLOOR)
        assert.ok(
          'gZ'.includes(rows[row]![gate.col]!),
          `gate ${gate.col} row ${row}`,
        )
    const aspect = gate.hush ? 1.318 : 0.835
    const band = gate.hush ? ECHO_HUSH_BAND : ECHO_GATE_BAND
    const pieces = echoGatePieces(gate, aspect, band)
    assert.ok(pieces.length >= 1)
    const top = Math.min(...pieces.map((p) => p.y))
    const bottom = Math.max(...pieces.map((p) => p.y + p.h))
    assert.ok(Math.abs(top - gate.top * TILE) < 1e-6)
    assert.ok(Math.abs(bottom - (gate.bottom + 1) * TILE) < 1e-6)
    const covered = pieces.reduce((sum, p) => sum + p.h, 0)
    assert.ok(Math.abs(covered - (gate.bottom + 1 - gate.top) * TILE) < 1e-6)
    for (const p of pieces) {
      assert.equal(p.x, gate.col * TILE)
      assert.equal(p.w, TILE)
      assert.ok(p.h > 0)
      assert.ok(p.st >= -1e-9 && p.st < p.sb && p.sb <= 1)
    }
    // The plate (resonator and base) is the bottom piece, uncut unless the
    // gate is shorter than it.
    const plate = pieces[0]!
    assert.equal(plate.sb, 1)
    assert.ok(Math.abs(plate.y + plate.h - (gate.bottom + 1) * TILE) < 1e-6)
  }
  assert.deepEqual(
    echoGatePieces({ col: 3, top: 5, bottom: 4 }, 1, ECHO_GATE_BAND),
    [],
  )
}

// The painted lever pedestal stands on the floor over the control wheel.
{
  const box = echoControlSprite(1.652)
  assert.equal(box.h, ECHO_CONTROL_HEIGHT)
  assert.ok(
    Math.abs(box.x + box.w / 2 - (ECHO_CONTROL.wheel.col + 0.5) * TILE) < 1e-9,
  )
  assert.equal(box.y + box.h, ECHO_FLOOR * TILE)
  assert.ok(box.w < ECHO_CONTROL.sluice * TILE - ECHO_CONTROL.wheel.col * TILE)
  assert.ok(box.lamp.x > box.x && box.lamp.x < box.x + box.w)
  assert.ok(box.lamp.y > box.y && box.lamp.y < box.y + box.h)
  assert.equal(rows[ECHO_CONTROL.wheel.row]![ECHO_CONTROL.wheel.col], 'v')
  assert.ok(echoControlSprite(Number.NaN).w > 0)
}

console.log(
  'Save the Plumber Echo Sluice art: keepers, aqueduct fade, gallery, gates and control verified',
)
