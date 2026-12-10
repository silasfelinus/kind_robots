// /utils/scripts/verifyPocketPetEngine.test.ts
//
// DB-free tests for utils/pocketPet/engine.ts (pocket-pet-robot/t-004), covering
// spec §9: decay maths, floors, cooldown halving, mood precedence, growth
// thresholds and the daily care cap, clock skew, long-absence sleep, storage
// shape validation, manifest validation and a deterministic two-week casual
// visitor simulation proving buddy/champion timing.
import assert from 'node:assert/strict'
import {
  ACTION_COOLDOWN_MS,
  DAILY_CARE_CAP,
  DEFAULT_PET_NAME,
  HOUR_MS,
  MINUTE_MS,
  PET_FORMS,
  PET_MOODS,
  PET_ROOMS,
  act,
  adopt,
  form,
  localDay,
  mood,
  parsePetState,
  serializePetState,
  tick,
  validatePetManifest,
  type PetState,
} from '../pocketPet/engine'
import { POCKET_PET_GREETINGS } from '../pocketPetLines'

let passed = 0
const test = (name: string, fn: () => void) => {
  fn()
  passed++
  console.log(`ok - ${name}`)
}

// 2026-03-02T09:00:00Z, a Monday morning.
const T0 = Date.UTC(2026, 2, 2, 9, 0, 0)
const DAY_MS = 24 * HOUR_MS
const pet = (over: Partial<PetState> = {}): PetState => ({
  ...adopt('Pip', T0),
  ...over,
})

test('adopt starts a fresh sprout with sane defaults', () => {
  const p = adopt('  Pip  ', T0)
  assert.equal(p.name, 'Pip')
  assert.equal(p.form, 'sprout')
  assert.equal(p.careScore, 0)
  assert.equal(p.visitDays, 0)
  assert.equal(p.lastTick, T0)
  assert.equal(adopt('', T0).name, DEFAULT_PET_NAME)
  assert.equal(adopt('x'.repeat(80), T0).name.length, 24)
})

test('awake decay per hour matches the spec table', () => {
  const { state, greeting } = tick(pet(), T0 + 2 * HOUR_MS)
  assert.equal(state.hunger, 80 - 12)
  assert.equal(state.fun, 80 - 10)
  assert.equal(state.energy, 80 - 8)
  assert.equal(state.lastTick, T0 + 2 * HOUR_MS)
  assert.equal(greeting, null)
})

test('asleep change per hour matches the spec table and clamps at 100', () => {
  const { state } = tick(pet({ asleep: true, energy: 40 }), T0 + 4 * HOUR_MS)
  assert.equal(state.hunger, 80 - 8)
  assert.equal(state.fun, 80 - 4)
  assert.equal(state.energy, 100)
  assert.equal(state.asleep, true)
})

test('time away never drops needs below the floors', () => {
  const { state } = tick(pet(), T0 + 7.9 * HOUR_MS)
  // 80 - 6*7.9 = 32.6 (above floor); push further with low start values.
  assert.ok(state.hunger > 15)
  const low = tick(pet({ hunger: 30, fun: 20, energy: 25 }), T0 + 7 * HOUR_MS)
  assert.equal(low.state.hunger, 15)
  assert.equal(low.state.fun, 15)
  assert.equal(low.state.energy, 20)
})

test('floors never raise a need an action already lowered', () => {
  const { state } = tick(pet({ energy: 5, fun: 10 }), T0 + HOUR_MS)
  assert.equal(state.energy, 5)
  assert.equal(state.fun, 10)
})

test('clock moving backwards counts as zero elapsed time', () => {
  const p = pet({ lastTick: T0 })
  const { state, greeting } = tick(p, T0 - 5 * HOUR_MS)
  assert.equal(state.hunger, p.hunger)
  assert.equal(state.fun, p.fun)
  assert.equal(state.energy, p.energy)
  assert.equal(state.lastTick, T0)
  assert.equal(greeting, null)
  // A later normal tick measures from the original lastTick, not the skewed one.
  assert.equal(tick(state, T0 + HOUR_MS).state.hunger, p.hunger - 6)
})

test('long absence naps the pet and wakes it with a greeting', () => {
  const away = tick(pet(), T0 + 20 * HOUR_MS)
  assert.equal(away.state.asleep, false)
  assert.ok(away.greeting && POCKET_PET_GREETINGS.includes(away.greeting))
  // 8 awake hours: energy 80 - 32 = 48, then 12 asleep hours: +180 -> 100.
  assert.equal(away.state.energy, 100)
  // hunger: 80 - 48 = 32, then -24 asleep -> floored at 15.
  assert.equal(away.state.hunger, 15)
  // Exactly 8 hours is not a long absence.
  assert.equal(tick(pet(), T0 + 8 * HOUR_MS).greeting, null)
  // A pet already put to bed also wakes up on return.
  const bed = tick(pet({ asleep: true }), T0 + 30 * HOUR_MS)
  assert.equal(bed.state.asleep, false)
  assert.ok(bed.greeting)
  // Greeting choice is deterministic for the same moment.
  assert.equal(
    tick(pet(), T0 + 20 * HOUR_MS).greeting,
    tick(pet(), T0 + 20 * HOUR_MS).greeting,
  )
})

test('a week away loses no progress', () => {
  const p = pet({ careScore: 42, visitDays: 6, form: 'buddy' })
  const { state } = tick(p, T0 + 7 * DAY_MS)
  assert.equal(state.careScore, 42)
  assert.equal(state.form, 'buddy')
  assert.ok(state.hunger >= 15 && state.fun >= 15 && state.energy >= 20)
})

test('feed, play, tidy and sleep apply their effects and care', () => {
  const fed = act(pet({ hunger: 40 }), 'feed', T0)
  assert.equal(fed.state.hunger, 70)
  assert.equal(fed.careGained, 1)
  assert.equal(fed.effect, 'full')

  const played = act(pet(), 'play', T0)
  assert.equal(played.state.fun, 100)
  assert.equal(played.state.energy, 72)
  assert.equal(played.state.hunger, 76)
  assert.equal(played.careGained, 1)

  const tidied = act(pet({ fun: 50 }), 'tidy', T0)
  assert.equal(tidied.state.fun, 55)
  assert.equal(tidied.careGained, 0)

  const slept = act(pet(), 'sleep', T0)
  assert.equal(slept.state.asleep, true)
  const woke = act(slept.state, 'sleep', T0 + 10 * MINUTE_MS)
  assert.equal(woke.state.asleep, false)
  // Waking early carries no penalty: energy only reflects the nap so far.
  assert.ok(woke.state.energy >= slept.state.energy)
  assert.equal(woke.careGained, 0)
})

test('feed/play/tidy while asleep do nothing but still count the visit', () => {
  const r = act(pet({ asleep: true }), 'feed', T0)
  assert.equal(r.applied, false)
  assert.equal(r.effect, 'none')
  assert.equal(r.state.hunger, 80)
  assert.equal(r.state.visitDays, 1)
})

test('repeat taps inside the 2-minute cooldown give half effect and no care', () => {
  const a = act(pet({ hunger: 10 }), 'feed', T0)
  const b = act(a.state, 'feed', T0 + 30_000)
  assert.equal(b.effect, 'half')
  assert.equal(b.state.hunger, tick(a.state, T0 + 30_000).state.hunger + 15)
  assert.equal(b.careGained, 0)
  // The cooldown restarts from the latest tap, so spam stays half strength.
  const c = act(b.state, 'feed', T0 + 30_000 + ACTION_COOLDOWN_MS - 1)
  assert.equal(c.effect, 'half')
  const d = act(
    c.state,
    'feed',
    c.state.lastActionAt.feed! + ACTION_COOLDOWN_MS,
  )
  assert.equal(d.effect, 'full')
  assert.equal(d.careGained, 1)
  // Cooldowns are per action.
  assert.equal(act(a.state, 'play', T0 + 1000).effect, 'full')
})

test('mood precedence table, first match wins', () => {
  const cases: Array<[Partial<PetState>, string]> = [
    [{ asleep: true, energy: 0, hunger: 0 }, 'sleeping'],
    [{ energy: 24, hunger: 10, fun: 10 }, 'sleepy'],
    [{ energy: 50, hunger: 24, fun: 10 }, 'hungry'],
    [{ energy: 50, hunger: 50, fun: 24 }, 'bored'],
    [{ energy: 85, hunger: 85, fun: 85 }, 'ecstatic'],
    [{ energy: 100, hunger: 100, fun: 84 }, 'happy'],
    [{ energy: 60, hunger: 60, fun: 60 }, 'happy'],
    [{ energy: 40, hunger: 40, fun: 40 }, 'content'],
    [{ energy: 39, hunger: 40, fun: 40 }, 'wistful'],
    [{ energy: 25, hunger: 25, fun: 25 }, 'wistful'],
  ]
  for (const [over, want] of cases)
    assert.equal(mood(pet(over)), want, JSON.stringify(over))
  assert.equal(PET_MOODS.length, 8)
})

test('growth thresholds need both care and visit days', () => {
  assert.equal(form(pet({ careScore: 20, visitDays: 2 })), 'sprout')
  assert.equal(form(pet({ careScore: 19, visitDays: 3 })), 'sprout')
  assert.equal(form(pet({ careScore: 20, visitDays: 3 })), 'buddy')
  assert.equal(form(pet({ careScore: 69, visitDays: 20 })), 'buddy')
  assert.equal(form(pet({ careScore: 70, visitDays: 9 })), 'buddy')
  assert.equal(form(pet({ careScore: 70, visitDays: 10 })), 'champion')
  // Form never goes backwards even if totals look low.
  assert.equal(
    form(pet({ form: 'champion', careScore: 0, visitDays: 0 })),
    'champion',
  )
})

test('care is capped per local day and resets on a new day', () => {
  let s = pet()
  let t = T0
  for (let i = 0; i < 20; i++) {
    s = act(s, i % 2 ? 'feed' : 'play', t).state
    t += ACTION_COOLDOWN_MS
  }
  assert.equal(s.careScore, DAILY_CARE_CAP)
  assert.equal(s.careToday, DAILY_CARE_CAP)
  assert.equal(s.visitDays, 1)
  const next = act(s, 'feed', T0 + DAY_MS)
  assert.equal(next.careGained, 1)
  assert.equal(next.state.visitDays, 2)
  assert.equal(next.state.careToday, 1)
})

test('local day honours the caller-supplied timezone offset', () => {
  const lateUtc = Date.UTC(2026, 2, 2, 23, 30)
  assert.equal(localDay(lateUtc, 0), '2026-03-02')
  assert.equal(localDay(lateUtc, 60), '2026-03-03')
  assert.equal(localDay(Date.UTC(2026, 2, 3, 5), -8 * 60), '2026-03-02')
  // Two actions on the same Pacific evening are one visit day.
  const pst = -8 * 60
  const a = act(pet(), 'feed', Date.UTC(2026, 2, 3, 3), pst)
  const b = act(a.state, 'play', Date.UTC(2026, 2, 3, 7), pst)
  assert.equal(b.state.visitDays, 1)
})

test('evolution is reported once and form never decreases', () => {
  const r = act(
    pet({ careScore: 19, visitDays: 3, lastVisitDay: localDay(T0) }),
    'feed',
    T0,
  )
  assert.equal(r.evolvedTo, 'buddy')
  assert.equal(r.state.form, 'buddy')
  const again = act(r.state, 'play', T0 + 5 * MINUTE_MS)
  assert.equal(again.evolvedTo, null)
})

test('storage round-trip and shape validation', () => {
  const s = act(pet(), 'feed', T0).state
  const round = parsePetState(serializePetState(s), T0)
  assert.deepEqual(round, s)

  assert.equal(parsePetState('not json', T0), null)
  assert.equal(parsePetState(null, T0), null)
  assert.equal(parsePetState([], T0), null)
  assert.equal(parsePetState({ ...s, version: 2 }, T0), null)
  assert.equal(parsePetState({ ...s, form: 'dragon' }, T0), null)
  assert.equal(parsePetState({ ...s, hunger: 'lots' }, T0), null)

  const clamped = parsePetState(
    {
      ...s,
      hunger: 500,
      fun: -20,
      careScore: -3,
      careToday: 99,
      name: '   ',
      lastVisitDay: 'yesterday',
      lastActionAt: { feed: 'x', play: T0 },
      asleep: 'yes',
    },
    T0,
  )
  assert.ok(clamped)
  assert.equal(clamped.hunger, 100)
  assert.equal(clamped.fun, 0)
  assert.equal(clamped.careScore, 0)
  assert.equal(clamped.careToday, DAILY_CARE_CAP)
  assert.equal(clamped.name, DEFAULT_PET_NAME)
  assert.equal(clamped.lastVisitDay, '')
  assert.deepEqual(clamped.lastActionAt, { play: T0 })
  assert.equal(clamped.asleep, false)

  // A minimal hand-written spec §1 save (no cooldown/care fields) still loads.
  const { lastActionAt: _a, careToday: _c, ...bare } = s
  const loaded = parsePetState(bare, T0)
  assert.ok(loaded)
  assert.deepEqual(loaded.lastActionAt, {})
  assert.equal(loaded.careToday, 0)

  // Stored totals that already earned a higher form are honoured on load.
  assert.equal(
    parsePetState({ ...s, careScore: 25, visitDays: 4 }, T0)?.form,
    'buddy',
  )
})

test('manifest validator flags missing moods, rooms and files', () => {
  const full = {
    version: 1,
    forms: Object.fromEntries(
      PET_FORMS.map((f) => [
        f,
        {
          moods: Object.fromEntries(
            PET_MOODS.map((m) => [m, `sprites/${f}-${m}.webp`]),
          ),
        },
      ]),
    ),
    rooms: Object.fromEntries(PET_ROOMS.map((r) => [r, `rooms/${r}.webp`])),
  }
  const all = () => true
  assert.deepEqual(validatePetManifest(full, all), [])
  assert.equal(PET_FORMS.length * PET_MOODS.length, 24)

  const missingMood = structuredClone(full)
  delete (missingMood.forms.buddy as { moods: Record<string, string> }).moods
    .bored
  assert.deepEqual(validatePetManifest(missingMood, all), [
    'forms.buddy.moods.bored: missing path',
  ])

  const missingRoom = structuredClone(full)
  delete (missingRoom.rooms as Record<string, string>).rooftop
  assert.deepEqual(validatePetManifest(missingRoom, all), [
    'rooms.rooftop: missing path',
  ])

  const errs = validatePetManifest(
    full,
    (p) => p !== 'sprites/champion-happy.webp',
  )
  assert.deepEqual(errs, [
    'forms.champion.moods.happy: file not found (sprites/champion-happy.webp)',
  ])

  const escape = structuredClone(full)
  ;(escape.rooms as Record<string, string>).garden = '../secrets.webp'
  assert.equal(validatePetManifest(escape, all).length, 1)
  assert.deepEqual(validatePetManifest('nope', all), [
    'manifest is not an object',
  ])
})

test('two-week casual visitor reaches buddy near day 4-5 and champion near day 12-14', () => {
  // Casual pattern: two short visits on six days of each week (skips day 7),
  // three taps each (feed, play, feed), spaced past the cooldown. Away overnight every night.
  const tz = -8 * 60 // Pacific
  const morning = 16 * HOUR_MS // 08:00 PST = 16:00 UTC
  const evening = 27 * HOUR_MS // 19:00 PST = 03:00 UTC next day
  let s = adopt('Sim', T0)
  let buddyDay = 0
  let championDay = 0
  let minNeed = 100
  for (let day = 1; day <= 16; day++) {
    if (day % 7 === 0) continue
    const base = T0 - 9 * HOUR_MS + (day - 1) * DAY_MS
    for (const visit of [morning, evening]) {
      const seq: Array<'feed' | 'play'> = ['feed', 'play', 'feed']
      seq.forEach((a, i) => {
        const r = act(s, a, base + visit + i * 3 * MINUTE_MS, tz)
        s = r.state
        if (r.evolvedTo === 'buddy') buddyDay = day
        if (r.evolvedTo === 'champion') championDay = day
      })
      minNeed = Math.min(minNeed, s.hunger, s.fun)
    }
  }
  assert.ok(buddyDay >= 3 && buddyDay <= 5, `buddy on day ${buddyDay}`)
  assert.ok(
    championDay >= 12 && championDay <= 14,
    `champion on day ${championDay}`,
  )
  assert.equal(s.form, 'champion')
  assert.ok(minNeed >= 15, 'casual play never sees needs collapse')

  // A binge player (40 taps on day 1 only) cannot skip ahead.
  let binge = adopt('Binge', T0)
  for (let i = 0; i < 40; i++)
    binge = act(
      binge,
      i % 2 ? 'feed' : 'play',
      T0 + i * ACTION_COOLDOWN_MS,
    ).state
  assert.equal(binge.form, 'sprout')
  assert.equal(binge.careScore, DAILY_CARE_CAP)
})

console.log(`\n${passed} pocket pet engine tests passed`)
