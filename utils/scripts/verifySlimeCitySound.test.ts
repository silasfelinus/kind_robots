// Silas, 2026-11-14 PT: "Slime city needs music effects, both during game
// music, opening menu, and sound effects during play, both regular and
// unique. Also obv we need support for audio on and off."
//
//   - every music loop parses through the arcade sequencer, is whole bars with
//     lined-up tracks, and each screen picks its loop (SHOWDOWN once a boss is low);
//   - every cue has notes, short, audible and never loud, and each crew, attack
//     style, faction power and evolution effect sounds different (the unique set);
//   - a whole CPU Clash heard move by move gives the regular cues (bell-free plays,
//     strikes, knockouts, your turn, a result) from the rules diff alone, and a
//     reload, undo or new deal is silent;
//   - a PvP seat hears its own result from a redacted board;
//   - the on/off choices default to on, and a saved "off" stays off.
//
// Silas, 2026-12-01 PT: "sound effects when character cards come out and take
// damage/hit opponent, with adjustments for level":
//   - every crew has its own hurt, and every fighter cue has level 2 and level 3
//     variants that stay in budget and grow heavier with each level;
//   - a fighter entering, striking and getting hurt is heard at its own level.
//
//   npx tsx utils/scripts/verifySlimeCitySound.test.ts

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseLoop } from '../arcade/sound'
import {
  applyClashCommand,
  chooseClashCpu,
  createClash,
  type ClashState,
} from '../slimeCity/clash'
import { pvpBoard } from '../slimeCity/pvp'
import { CARDS } from '../slimeCity/prototypes'
import {
  ATTACK_STYLES,
  EVOLUTION_EFFECTS,
  SHOWDOWN_BOSS_LIFE,
  SLIME_CREWS,
  SLIME_MUSIC,
  SLIME_TEAMS,
  clashIsTense,
  clashSoundCues,
  clashSoundView,
  parseSlimeAudioPrefs,
  pvpSoundView,
  slimeCueNotes,
  slimeCueSequence,
  slimeLevelNotes,
  slimeMusicFor,
  type ClashSoundView,
  type SlimeCue,
} from '../slimeCity/sound'

// ---- music
for (const [name, loop] of Object.entries(SLIME_MUSIC)) {
  const parsed = parseLoop(loop)
  const lengths = loop.tracks.map((t) => t.steps.trim().split(/\s+/).length)
  assert.ok(
    lengths.every((l) => l === lengths[0]),
    `${name}: every track is the same length (${lengths.join(', ')})`,
  )
  assert.equal(parsed.length % 8, 0, `${name}: whole 4/4 bars of eighths`)
  assert.ok(parsed.notes.length > 20, `${name}: has a real arrangement`)
  for (const note of parsed.notes) {
    assert.ok(note.vol <= 0.08, `${name}: no loud music voice`)
    if (!note.noise)
      assert.ok(note.freq > 40 && note.freq < 2000, `${name}: audible pitch`)
  }
}
assert.equal(slimeMusicFor('home'), 'title', 'the opening menu plays TITLE')
for (const view of ['vs', 'cards', 'rewards', 'tower'] as const)
  assert.equal(slimeMusicFor(view), 'title', `${view} is a menu`)
assert.equal(slimeMusicFor('campaign'), 'city')
assert.equal(slimeMusicFor('city'), 'city')
assert.equal(slimeMusicFor('clash'), 'battle', 'a fight plays BATTLE')
assert.equal(slimeMusicFor('clash', true), 'showdown')
assert.equal(slimeMusicFor('home', true), 'title', 'tension only in a fight')
assert.equal(clashIsTense({ player: 30, enemy: 30 }, null), false)
assert.equal(
  clashIsTense({ player: 30, enemy: SHOWDOWN_BOSS_LIFE }, null),
  true,
)
assert.equal(clashIsTense({ player: 0, enemy: 30 }, 'enemy'), false)

// ---- every cue sounds, and stays in range
const general: SlimeCue[] = [
  'nav',
  'select',
  'pack',
  'bell',
  'your-turn',
  'spell',
  'trap-set',
  'trap-spring',
  'gear',
  'evolve',
  'legend',
  'boss-hit',
  'ko',
  'victory',
  'defeat',
  'draw',
]
const unique: SlimeCue[] = [
  ...SLIME_CREWS.map((c) => `summon-${c}` as SlimeCue),
  ...SLIME_CREWS.map((c) => `strike-${c}` as SlimeCue),
  ...SLIME_CREWS.map((c) => `hurt-${c}` as SlimeCue),
  ...ATTACK_STYLES.map((s) => `style-${s}` as SlimeCue),
  ...SLIME_TEAMS.map((t) => `power-${t}` as SlimeCue),
  ...EVOLUTION_EFFECTS.map((e) => `evo-${e}` as SlimeCue),
]
const fighterCues = [
  ...SLIME_CREWS.flatMap((c) => [`summon-${c}`, `strike-${c}`, `hurt-${c}`]),
  ...ATTACK_STYLES.map((s) => `style-${s}`),
]
const levelled = fighterCues.flatMap(
  (cue) => [`${cue}@2`, `${cue}@3`] as SlimeCue[],
)
for (const cue of [...general, ...unique, ...levelled]) {
  const notes = slimeCueNotes(cue)
  assert.ok(notes.length > 0, `${cue} has notes`)
  for (const note of notes) {
    assert.ok((note.vol ?? 0) <= 0.2, `${cue}: never loud`)
    assert.ok((note.at ?? 0) + note.dur <= 2, `${cue}: short`)
    if (!note.noise)
      assert.ok(note.freq >= 30 && note.freq <= 4000, `${cue}: audible pitch`)
  }
}
const fingerprint = (cue: SlimeCue) => JSON.stringify(slimeCueNotes(cue))
for (const group of [
  SLIME_CREWS.map((c) => `summon-${c}` as SlimeCue),
  SLIME_CREWS.map((c) => `strike-${c}` as SlimeCue),
  SLIME_CREWS.map((c) => `hurt-${c}` as SlimeCue),
  ATTACK_STYLES.map((s) => `style-${s}` as SlimeCue),
  SLIME_TEAMS.map((t) => `power-${t}` as SlimeCue),
  EVOLUTION_EFFECTS.map((e) => `evo-${e}` as SlimeCue),
])
  assert.equal(
    new Set(group.map(fingerprint)).size,
    group.length,
    `each of ${group.join(', ')} sounds different`,
  )
assert.deepEqual(slimeCueNotes('summon-nobody' as SlimeCue), [])

// ---- level: the same fighter, heavier at each level
const peak = (cue: SlimeCue) =>
  Math.max(...slimeCueNotes(cue).map((note) => note.vol ?? 0))
for (const cue of fighterCues) {
  const one = slimeCueNotes(cue as SlimeCue)
  const two = slimeCueNotes(`${cue}@2` as SlimeCue)
  const three = slimeCueNotes(`${cue}@3` as SlimeCue)
  assert.ok(two.length > one.length, `${cue}: level 2 adds a layer`)
  assert.ok(three.length > two.length, `${cue}: level 3 adds more`)
  assert.ok(peak(`${cue}@2` as SlimeCue) >= peak(cue as SlimeCue))
  assert.ok(peak(`${cue}@3` as SlimeCue) >= peak(`${cue}@2` as SlimeCue))
  assert.ok(
    three.some((note) => note.freq === 55 && note.type === 'sine'),
    `${cue}: a legend lands with a sub thump`,
  )
  assert.ok(
    !one.some(
      (note) => note.freq === 55 && note.type === 'sine' && note.dur === 0.32,
    ),
    `${cue}: level 1 keeps the crew's own voice`,
  )
}
assert.deepEqual(
  slimeLevelNotes(slimeCueNotes('summon-riot'), 1),
  slimeCueNotes('summon-riot'),
  'level 1 is unchanged',
)
assert.deepEqual(
  slimeCueNotes('summon-riot@9' as SlimeCue),
  slimeCueNotes('summon-riot'),
  'an unknown level falls back to level 1',
)

// ---- the diff hears each fighter at its own level
const creatureOf = (team: string) => {
  const card = CARDS.find((c) => c.team === team && c.kind === 'creature')
  assert.ok(card, `${team} has a creature`)
  return card
}
const cat = creatureOf('catgirls')
const lizard = creatureOf('ironjaw')
const baseView = (
  over: Partial<ClashSoundView> & { commandCount: number },
): ClashSoundView => ({
  lastCommand: null,
  active: 'player',
  victor: null,
  boss: { player: 40, enemy: 40 },
  units: [],
  traps: [],
  strike: null,
  ...over,
})
const levels = {
  player: { [cat.id]: 3 },
  enemy: { [lizard.id]: 2 },
}
const played = clashSoundCues(
  baseView({ commandCount: 4, levels }),
  baseView({
    commandCount: 5,
    levels,
    lastCommand: { t: 'play', side: 'player', card: cat.id, lane: 0 },
    units: [{ uid: 9, cardId: cat.id, side: 'player' }],
  } as Partial<ClashSoundView> & { commandCount: number }),
)
assert.ok(
  played.includes('summon-catgirls@3'),
  'a level 3 fighter enters as a legend',
)
assert.ok(!played.includes('legend'), 'one entrance, not two')
const strikeCues = (strike: NonNullable<ClashSoundView['strike']>) =>
  clashSoundCues(
    baseView({ commandCount: 7, levels }),
    baseView({
      commandCount: 8,
      levels,
      lastCommand: { t: 'strike', side: strike.side },
      strike,
    } as Partial<ClashSoundView> & { commandCount: number }),
  )
const traded = strikeCues({
  side: 'player',
  lane: 0,
  attacker: cat.id,
  target: 'unit',
  defender: lizard.id,
  dealt: 2,
  returned: 1,
  attackerFell: false,
  defenderFell: false,
})
const catHit = cat.attackStyle
  ? `style-${cat.attackStyle}@3`
  : 'strike-catgirls@3'
assert.ok(
  traded.includes(catHit as SlimeCue),
  'the hit lands at the attacker level',
)
assert.ok(
  traded.includes('hurt-ironjaw@2'),
  'the defender is hurt at its level',
)
assert.ok(
  traded.includes('hurt-catgirls@3'),
  'a strike back hurts the attacker',
)
assert.ok(
  traded.indexOf(catHit as SlimeCue) < traded.indexOf('hurt-ironjaw@2'),
  'the hit sounds before the hurt',
)
const felled = strikeCues({
  side: 'player',
  lane: 0,
  attacker: cat.id,
  target: 'unit',
  defender: lizard.id,
  dealt: 9,
  returned: 0,
  attackerFell: false,
  defenderFell: true,
})
assert.ok(
  !felled.some((cue) => cue.startsWith('hurt-')),
  'a knockout is a KO, not a hurt',
)
assert.ok(felled.includes('ko'))
const sequence = slimeCueSequence(['bell', 'ko'])
assert.ok(
  sequence.some((n) => (n.at ?? 0) > 0.1 && n.freq === 400),
  'later cues in a sequence start after the earlier ones',
)

// ---- a whole CPU Clash, heard from the player's seat
const heard = new Map<string, number>()
let s: ClashState = createClash('catgirls', 'ironjaw', 42)
let pvpPrev = pvpBoard(s, 'enemy')
const pvpHeard: string[] = []
for (let step = 0; !s.victor && step < 800; step++) {
  const next = applyClashCommand(s, chooseClashCpu(s, s.active))
  for (const cue of clashSoundCues(clashSoundView(s), clashSoundView(next)))
    heard.set(cue, (heard.get(cue) ?? 0) + 1)
  const pvpNext = pvpBoard(next, 'enemy')
  pvpHeard.push(
    ...clashSoundCues(pvpSoundView(pvpPrev), pvpSoundView(pvpNext), 'enemy'),
  )
  pvpPrev = pvpNext
  s = next
}
assert.ok(s.victor, 'the CPU game finishes')
for (const cue of ['summon-catgirls', 'summon-ironjaw', 'your-turn', 'ko'])
  assert.ok(heard.has(cue), `a full match plays ${cue}`)
assert.ok(
  [...heard.keys()].some(
    (cue) => cue.startsWith('strike-') || cue.startsWith('style-'),
  ),
  'strikes sound',
)
assert.ok(heard.has('boss-hit'), 'boss damage sounds')
assert.ok(
  [...heard.keys()].some((cue) => cue.startsWith('hurt-')),
  'fighters that survive a hit sound hurt',
)
const result =
  s.victor === 'draw' ? 'draw' : s.victor === 'player' ? 'victory' : 'defeat'
assert.equal(heard.get(result), 1, 'the result plays exactly once')
const mirrored =
  s.victor === 'draw' ? 'draw' : s.victor === 'enemy' ? 'victory' : 'defeat'
assert.ok(pvpHeard.includes(mirrored), 'a PvP seat hears its own result')
assert.ok(
  pvpHeard.some((cue) => cue.startsWith('summon-')),
  'a PvP seat hears fighters land',
)

// ---- silence for anything that is not the next move
const fresh = createClash('riot', 'undertow', 7)
assert.deepEqual(
  clashSoundCues(clashSoundView(s), clashSoundView(fresh)),
  [],
  'a new deal is silent',
)
assert.deepEqual(
  clashSoundCues(clashSoundView(s), clashSoundView(s)),
  [],
  'a re-render is silent',
)
assert.deepEqual(clashSoundCues(null, clashSoundView(s)), [])

// ---- on/off
assert.deepEqual(parseSlimeAudioPrefs(null), {
  version: 1,
  sound: true,
  music: true,
  effects: true,
})
assert.deepEqual(
  parseSlimeAudioPrefs({
    version: 1,
    sound: false,
    music: true,
    effects: false,
  }),
  { version: 1, sound: false, music: true, effects: false },
)
assert.equal(parseSlimeAudioPrefs('junk').sound, true)

// The shared page and standalone duel reach the toggle; the fight uses the store.
const page = readFileSync('pages/admin/slime-city.vue', 'utf8')
const clash = readFileSync('components/slime-city-clash.vue', 'utf8')
const duel = readFileSync('components/slime-city-pvp-game.vue', 'utf8')
for (const [name, source] of [
  ['page', page],
  ['duel', duel],
] as const) {
  if (name === 'page') {
    assert.match(source, /<SlimeCityRadioToggle/)
    assert.doesNotMatch(source, /<SlimeCitySoundToggle/)
    const radio = readFileSync('components/slime-city-radio-toggle.vue', 'utf8')
    assert.match(radio, /<SlimeCitySoundToggle/)
    const mute = readFileSync('components/slime-city-sound-toggle.vue', 'utf8')
    assert.match(mute, /sound\.toggleSound\(\)/)
  } else {
    assert.doesNotMatch(source, /<SlimeCitySoundToggle|<SlimeCityQuickSettings/)
    const header = readFileSync(
      'components/navigation/workspace-header.vue',
      'utf8',
    )
    const settings = readFileSync(
      'components/slime-city-quick-settings.vue',
      'utf8',
    )
    assert.match(
      header,
      /<SlimeCityQuickSettings v-if="slimeCitySettingsPage" header/,
    )
    assert.match(header, /route\.path === '\/play\/slime-city-pvp'/)
    assert.match(settings, /useSlimeCitySoundStore/)
  }
  assert.match(source, /useSlimeCitySoundStore/, `${name} uses the store`)
}
assert.doesNotMatch(clash, /<SlimeCitySoundToggle/)
assert.match(clash, /useSlimeCitySoundStore/)
{
  const popup = readFileSync('components/slime-city-quick-settings.vue', 'utf8')
  assert.match(popup, /data-testid="slime-settings-music"/)
  assert.match(popup, /data-testid="slime-settings-effects"/)
}
assert.match(clash, /clashSoundCues\(/, 'the fight cues from the rules diff')
assert.match(duel, /clashSoundCues\(/, 'the duel cues from the board diff')

// iPhone Safari only starts audio on a finished tap and can suspend it again,
// so the store listens for touchend and click and keeps listening.
const store = readFileSync('stores/slimeCitySound.ts', 'utf8')
assert.match(store, /'touchend'/, 'a finished tap unlocks audio')
assert.match(store, /'click'/, 'a click unlocks audio')
const unlockBody =
  /function unlock\(\): void \{[\s\S]*?\n {2}\}/.exec(store)?.[0] ?? ''
assert.ok(unlockBody, 'the store has an unlock()')
assert.doesNotMatch(
  unlockBody,
  /removeEventListener/,
  'one gesture the browser refused does not end the retries',
)

console.log(
  `Slime City sound: ${Object.keys(SLIME_MUSIC).length} loops, ${general.length + unique.length} cues, ${heard.size} heard in a CPU match`,
)
