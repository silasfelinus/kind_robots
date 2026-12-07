// New-player tutorial (Silas, 2026-12-03 PT: "we should have a full tutorial
// for new users"). The script covers every lesson in order, the rigged match
// is deterministic on the real Clash engine and won in four rounds, each step
// accepts only its own move, and the tutorial never pays or saves a match.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CLASH_PLAYS,
  clashBalance,
  clashLevel,
  clashPlayLimit,
  clashUnitAt,
  canClashPlay,
  endClashTurn,
  nextClashStrike,
  playClash,
} from '../slimeCity/clash'
import { cardById } from '../slimeCity/prototypes'
import {
  TUTORIAL_BATTLE,
  TUTORIAL_FIGHTER,
  TUTORIAL_PLAYER_DECK,
  TUTORIAL_NARRATOR,
  TUTORIAL_RIVAL_LIFE,
  TUTORIAL_SPELL,
  TUTORIAL_TOUR,
  createTutorialClash,
  tutorialAllowsFight,
  tutorialAllowsPlay,
  tutorialFollowAlong,
  tutorialNarration,
  tutorialRivalCommand,
  tutorialStepDone,
} from '../slimeCity/tutorial'
import { newSlimeCityStory, validSlimeCityStory } from '../slimeCity/storySave'
import { slimeArtId } from '../slimeCity/artManifest'

const ids = TUTORIAL_BATTLE.map((step) => step.id)
assert.equal(new Set(ids).size, ids.length, 'battle step ids are unique')
// Every lesson the owner asked for, in teaching order.
const lessons = [
  'play-card',
  'stats',
  'lanes',
  'trade',
  'boss-hit',
  'level',
  'end-turn',
  'win',
]
for (const lesson of lessons) assert.ok(ids.includes(lesson), lesson)
assert.ok(ids.indexOf('play-card') < ids.indexOf('stats'))
assert.ok(ids.indexOf('stats') < ids.indexOf('lanes'))
assert.ok(ids.indexOf('lanes') < ids.indexOf('boss-hit'))
assert.ok(ids.indexOf('level') < ids.indexOf('boss-hit'))
assert.equal(ids.at(-1), 'win')
for (const step of TUTORIAL_BATTLE) {
  assert.ok(step.title && step.body, step.id + ' has copy')
  assert.ok(step.body.length <= 240, step.id + ' copy stays short')
  if (step.mode !== 'read') assert.ok(step.done, step.id + ' can finish')
  if (step.mode === 'read') assert.equal(step.done, undefined, step.id)
}
const tourIds = TUTORIAL_TOUR.map((step) => step.id)
assert.equal(TUTORIAL_NARRATOR, 'Auditor Prime Gilt')
const narration = ['offer', ...ids, ...tourIds].map(tutorialNarration)
assert.equal(new Set(narration.map((line) => line.mood)).size, 4)
for (const line of narration) {
  assert.notEqual(line.line, 'Back to the ledger.', 'every step is voiced')
  assert.ok(slimeArtId('bosses', 'exchange/' + line.mood))
}
for (const stop of [
  'crew',
  'collection',
  'deck',
  'packs',
  'bounties',
  'tower',
  'versus',
])
  assert.ok(tourIds.includes(stop), 'tour covers ' + stop)
assert.match(
  TUTORIAL_TOUR.find((s) => s.id === 'deck')!.body,
  /exactly 20 cards/,
)
assert.match(TUTORIAL_TOUR.find((s) => s.id === 'packs')!.body, /Meat/)

// The rigged deal: the same board every time, a two-card hand, a 6-life rival.
const dealt = createTutorialClash()
assert.deepEqual(createTutorialClash(), dealt, 'deterministic deal')
assert.deepEqual(
  [...dealt.hands.player].sort(),
  [...TUTORIAL_PLAYER_DECK].sort(),
)
assert.equal(dealt.boss.enemy, TUTORIAL_RIVAL_LIFE)
assert.equal(dealt.bossMax?.enemy, TUTORIAL_RIVAL_LIFE)
assert.equal(clashPlayLimit(dealt, 'player'), 1, 'opening turn: one card')
assert.equal(CLASH_PLAYS, 2)
// The spell has no target until a rival fighter lands.
for (let lane = 0; lane < 5; lane++)
  assert.equal(canClashPlay(dealt, 'player', TUTORIAL_SPELL, lane), false)

// Each step accepts only its move; reading steps accept nothing.
const step = (id: string) => TUTORIAL_BATTLE.find((s) => s.id === id)!
assert.equal(
  tutorialAllowsPlay(step('welcome'), dealt, TUTORIAL_FIGHTER, 'player', 2),
  false,
)
assert.equal(tutorialAllowsFight(step('stats')), false)
assert.equal(
  tutorialAllowsPlay(step('play-card'), dealt, TUTORIAL_FIGHTER, 'player', 2),
  true,
)
assert.equal(
  tutorialAllowsPlay(step('play-card'), dealt, TUTORIAL_SPELL, 'enemy', 2),
  false,
)
assert.equal(tutorialAllowsFight(step('end-turn')), true)
assert.equal(tutorialStepDone(step('play-card'), dealt), false)
const landed = playClash(dealt, 'player', TUTORIAL_FIGHTER, 3)
assert.equal(tutorialStepDone(step('play-card'), landed), true)
assert.equal(tutorialStepDone(step('stats'), landed), false, 'read waits')
// A new fighter waits a turn: nothing strikes on the opening sweep.
assert.equal(nextClashStrike({ ...landed, phase: 'attack' }, 'player'), -1)

// Play it through the way a player who follows the coach does.
const run = tutorialFollowAlong()
assert.deepEqual(run.steps, ids, 'every step is reached in order')
const end = run.state
assert.equal(end.victor, 'player', 'the follow-along wins')
assert.equal(end.round, 4, 'won in four rounds')
assert.equal(end.boss.enemy, 0)
assert.equal(end.boss.player, 20, 'the soft rival never lands a boss hit')
assert.deepEqual(tutorialFollowAlong().state, end, 'deterministic match')
const goblin = end.units.find((u) => u.cardId === TUTORIAL_FIGHTER)!
const goblinStats = clashBalance(cardById(TUTORIAL_FIGHTER), 1, 2)
const brat = clashBalance(cardById('pogo'), 1, 2)
assert.equal(goblin.hp, goblinStats.hp - brat.attack, 'wounds stick')
assert.equal(
  clashLevel(end, 'player', TUTORIAL_SPELL),
  3,
  'the spell reached ★★★',
)
assert.ok(
  end.log.some((l) =>
    /Ossuary Goblin deals 3 to Pogo Brat and takes 2 back/.test(l.text),
  ),
  'the lane trade happens',
)
assert.equal(
  end.log.filter((l) => /Ossuary Goblin hits the rival boss for 3/.test(l.text))
    .length,
  2,
  'two clean boss hits',
)
// The scripted rival blocks the Goblin once, then always plays wide of it.
const rivalPlays = end.commands.filter(
  (c) => c.t === 'play' && c.side === 'enemy',
)
assert.equal(rivalPlays.length, 3)
assert.equal(rivalPlays[0]!.t === 'play' && rivalPlays[0]!.lane, goblin.lane)
for (const c of rivalPlays.slice(1))
  assert.notEqual(c.t === 'play' && c.lane, goblin.lane)
assert.equal(tutorialRivalCommand(end), null, 'no rival move after the win')
// Wherever the Goblin lands, the lesson still plays out the same way.
for (let lane = 0; lane < 5; lane++) {
  const s = endClashTurn(
    playClash(createTutorialClash(), 'player', TUTORIAL_FIGHTER, lane),
    'player',
  )
  assert.ok(clashUnitAt(s, 'player', lane))
  const across = tutorialRivalCommand(s)
  assert.deepEqual(across, { t: 'play', side: 'enemy', card: 'pogo', lane })
}

// No rewards: the tutorial never touches Meat, the reward store or saves.
const tutorialSource = readFileSync('utils/slimeCity/tutorial.ts', 'utf8')
assert.doesNotMatch(
  tutorialSource,
  /from '[^']*stores|\$fetch|performFetch|localStorage|from '\.\/progression/,
)
const coachStore = readFileSync('stores/slimeCityTutorial.ts', 'utf8')
assert.doesNotMatch(
  coachStore,
  /\$fetch|performFetch|launchBout|settleClash|progress\./,
)
assert.match(coachStore, /writeTutorialDone\(\)/)
assert.match(coachStore, /lab\.markTutorialSeen\(\)/)
const clash = readFileSync('components/slime-city-clash.vue', 'utf8')
assert.match(clash, /if \(props\.tutorial\) return createTutorialClash\(\)/)
assert.match(clash, /if \(victor && !props\.tutorial\) lab\.settleClash/)
assert.match(clash, /if \(!props\.tutorial\)\s+lab\.recordClashCommands/)
assert.match(clash, /if \(!victor \|\| props\.tutorial\) \{/)
assert.match(
  clash,
  /props\.tutorial \? tutorialRivalCommand\(s\) : chooseClashCpu\(s\)/,
)
assert.match(
  clash,
  /if \(props\.tutorial && !coach\.allowsPlay\(card\.id, side, lane\)\)/,
)
assert.match(clash, /if \(props\.tutorial && !coach\.allowsFight\) return/)
// A reading step releases the board, but never past the FIGHT the player owes.
assert.match(clash, /if \(!held && !readyToFight\.value\) kick\(\)/)

// First run: offered once on the title screen, skippable, replayable.
const page = readFileSync('pages/admin/slime-city.vue', 'utf8')
assert.match(page, /<SlimeCityTutorial \/>/)
assert.match(page, /:tutorial="coach\.phase === 'battle'"/)
assert.match(
  readFileSync('components/slime-city-quick-settings.vue', 'utf8'),
  /data-testid="slime-settings-tutorial-start"/,
)
assert.match(page, /coach\.offerIfNew\(\)/)
assert.match(
  page,
  /binderPick\.value \?\? lab\.binderTeam \?\? lab\.activeTeam/,
)
const coachView = readFileSync('components/slime-city-tutorial.vue', 'utf8')
assert.match(coachView, /data-testid="slime-tutorial-skip"/)
assert.match(coachView, /data-testid="slime-tutorial-decline"/)
assert.match(coachView, /data-testid="slime-tutorial-portrait"/)
assert.match(coachView, /tutorialNarration\(step\.value\?\.id \?\? 'offer'\)/)
assert.match(
  coachView,
  /slimeArtId\('bosses', 'exchange\/' \+ narration\.value\.mood\)/,
)
assert.match(coachView, /prefers-reduced-motion: reduce/)
const preference = readFileSync(
  'stores/helpers/slimeCityTutorialPreference.ts',
  'utf8',
)
assert.equal((preference.match(/try \{/g) ?? []).length, 2)

// The account story carries the flag with no schema change.
const story = newSlimeCityStory()
assert.equal(validSlimeCityStory({ ...story, tutorialDone: true }), true)
assert.equal(validSlimeCityStory({ ...story, tutorialDone: false }), false)
assert.equal(validSlimeCityStory(story), true)
const server = readFileSync('server/utils/slimeCityProgress.ts', 'utf8')
assert.match(server, /proposed\.tutorialDone \|\| current\.tutorialDone/)

console.log(
  'Slime City tutorial: ' +
    ids.length +
    ' fight steps and ' +
    TUTORIAL_TOUR.length +
    ' tour stops, deterministic four-round win, one move per step, no rewards',
)
