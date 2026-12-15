// Space Couch opening-credits selection screens: every captain and officer
// has a fictional actor billing, redshirt cameos are stable, the Brady Bunch
// choreography only ever glances at a real grid neighbour, shipped clips
// exist on disk, and the selection screens mount the intro and glance pieces.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { CAPTAINS, CREW } from '../gameOfCaptains/rules'
import { REDSHIRTS } from '../gameOfCaptains/redshirts'
import {
  CAPTAIN_CREDITS,
  CREW_CREDITS,
  bradyGlances,
  castCredit,
  redshirtCredit,
  type CastSubject,
  type GlanceDirection,
} from '../gameOfCaptains/castCredits'
import {
  COUCH_CAST_CLIPS,
  COUCH_CAST_INTRO_STILLS,
  castGlanceClipKey,
  castIntroClipKey,
} from '../gameOfCaptains/castClips'

const fromRoot = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

const subjects: CastSubject[] = [
  ...CAPTAINS.map((captain) => `captain-${captain.id}` as const),
  ...CREW.map((member) => `crew-${member.id}` as const),
]

for (const captain of CAPTAINS)
  assert.ok(CAPTAIN_CREDITS[captain.id]?.actor, `${captain.id} billing`)
for (const member of CREW)
  assert.ok(CREW_CREDITS[member.id]?.actor, `${member.id} billing`)
const actors = subjects.map((subject) => castCredit(subject).actor)
assert.equal(new Set(actors).size, actors.length, 'every actor is unique')

for (const person of REDSHIRTS.slice(0, 40)) {
  const credit = redshirtCredit(person.id)
  assert.deepEqual(credit, redshirtCredit(person.id), 'cameo is stable')
  assert.equal(credit.billing, 'AND INTRODUCING')
  assert.match(credit.actor, /^\S+ \S+$/)
}

const step: Record<GlanceDirection, [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
}
for (const [count, columns] of [
  [12, 4],
  [12, 3],
  [6, 6],
] as const) {
  let mutual = 0
  for (let beat = 0; beat < 200; beat++) {
    const glances = bradyGlances(count, columns, beat)
    assert.equal(glances.length, count)
    if (beat % 4 === 3) {
      assert.ok(
        glances.every((glance) => glance === null),
        'rest beat',
      )
      continue
    }
    glances.forEach((glance, index) => {
      if (!glance) return
      const [dx, dy] = step[glance]
      const col = (index % columns) + dx
      const target = index + dx + dy * columns
      assert.ok(col >= 0 && col < columns, `${count}/${columns} column edge`)
      assert.ok(target >= 0 && target < count, `${count}/${columns} row edge`)
      const back = glances[target]
      if (back && step[back][0] === -dx && step[back][1] === -dy) mutual++
    })
    assert.ok(glances.some(Boolean), 'someone glances on a live beat')
  }
  assert.ok(mutual > 100, `${count}/${columns} neighbours look at each other`)
}

const validKeys = new Set(
  subjects.flatMap((subject) => [
    castIntroClipKey(subject),
    ...(['left', 'right', 'up', 'down'] as const).map((direction) =>
      castGlanceClipKey(subject, direction),
    ),
  ]),
)
for (const key of COUCH_CAST_CLIPS) {
  assert.ok(validKeys.has(key), `${key} names a cast clip`)
  for (const extension of ['mp4', 'webm'])
    assert.ok(
      existsSync(
        new URL(
          `../../public/game-of-captains/clips/${key}.${extension}`,
          import.meta.url,
        ),
      ),
      `${key}.${extension} shipped`,
    )
}

for (const subject of COUCH_CAST_INTRO_STILLS) {
  assert.ok(subjects.includes(subject), `${subject} names a cast member`)
  assert.ok(
    existsSync(
      new URL(
        `../../public/game-of-captains/clips/still/${subject}.webp`,
        import.meta.url,
      ),
    ),
    `${subject} close-up still shipped`,
  )
}

const gallery = fromRoot('components/gameOfCaptains/captain-gallery.vue')
assert.ok(gallery.includes('<SpaceCouchCastIntro'), 'captain intro')
assert.ok(gallery.includes('<SpaceCouchCastGlance'), 'captain glances')
assert.ok(gallery.includes('store.castIntroSeen'), 'intro once per session')
const crewBoard = fromRoot('components/gameOfCaptains/crew-board.vue')
assert.ok(crewBoard.includes('<SpaceCouchCastGlance'), 'crew glances')
assert.ok(crewBoard.includes('gridTemplateColumns'), 'glances follow reflow')
const page = fromRoot('pages/play/game-of-captains.vue')
assert.ok(page.includes('v-if="crewIntroFor === focusedCrew"'), 'crew intro')
assert.ok(page.includes('@click="replayCrewIntro"'), 'crew intro replays')
const consoleFile = fromRoot('components/gameOfCaptains/daily-console.vue')
assert.ok(consoleFile.includes('redshirtCredit(cameoFor)'), 'redshirt cameo')
const intro = fromRoot('components/gameOfCaptains/couch-cast-intro.vue')
assert.ok(intro.includes('@ended="freeze"'), 'the clip freezes on its end')
assert.ok(intro.includes('played by'), 'credits name the actor')

console.log(
  `Space Couch cast intros: ${subjects.length} billed, ${COUCH_CAST_INTRO_STILLS.length} close-up stills and ${COUCH_CAST_CLIPS.length} clips shipped, Brady glances verified`,
)
