// /utils/scripts/verifyZuzuShowdownRoundRobin.test.ts
//
// Zuzu Showdown balance round robin (conductor zuzu-showdown t-031): the committed runner covers every
// fighter on both sides over a seed range, its tallies add up, it replays to the same digest, and the
// CLI parses its documented options. It never tunes fighters, so it asserts no balance targets.
//
//   npx tsx utils/scripts/verifyZuzuShowdownRoundRobin.test.ts

import assert from 'node:assert/strict'
import { FIGHTERS } from '../zuzuShowdown/fighters'
import {
  formatReport,
  playMatch,
  runRoundRobin,
  schedule,
} from '../zuzuShowdown/roundRobin'
import { parseArgs } from './zuzuShowdownRoundRobin'

let passed = 0
function check(name: string, fn: () => void): void {
  try {
    fn()
    passed += 1
  } catch (error) {
    console.error(`FAIL ${name}`)
    throw error
  }
}

const TRIO = ['zuzu', 'coyote-vagrant', 'hyena-matriarch']

check(
  'the schedule plays every pair from both sides, mirrors only on request',
  () => {
    const plain = schedule(TRIO, false)
    assert.equal(plain.length, 6)
    for (const a of TRIO)
      for (const b of TRIO)
        if (a !== b)
          assert.ok(
            plain.some(([x, y]) => x === a && y === b),
            `${a} vs ${b}`,
          )
    assert.equal(schedule(TRIO, true).length, 9)
    const roster = FIGHTERS.map((f) => f.slug)
    assert.equal(
      schedule(roster, false).length,
      roster.length * (roster.length - 1),
    )
  },
)

const report = runRoundRobin({
  fighters: TRIO,
  seedStart: 1,
  seedEnd: 2,
  level: 'hard',
})

check('tallies add up across fighters, matchups and sides', () => {
  assert.equal(report.matchCount, 6 * 2)
  assert.equal(report.matches.length, report.matchCount)
  assert.equal(report.cappedCount, 0, 'every match finishes')
  for (const slug of TRIO) {
    const t = report.fighters[slug]!
    assert.equal(
      t.matches,
      2 * 2 * (TRIO.length - 1),
      `${slug} plays both sides`,
    )
    assert.equal(t.wins + t.losses + t.draws, t.matches)
  }
  const wins = TRIO.reduce((n, slug) => n + report.fighters[slug]!.wins, 0)
  const losses = TRIO.reduce((n, slug) => n + report.fighters[slug]!.losses, 0)
  assert.equal(wins, losses)
  assert.equal(report.matchups.length, 3)
  for (const m of report.matchups) {
    assert.equal(m.matches, 4)
    assert.equal(m.aWins + m.bWins + m.draws, m.matches)
  }
  const { p1Wins, p2Wins, draws } = report.sides
  assert.equal(p1Wins + p2Wins + draws, report.matchCount)
  assert.deepEqual(report.inputs, {
    fighters: TRIO,
    level: 'hard',
    seedStart: 1,
    seedEnd: 2,
    mirrors: false,
    showtime: true,
  })
})

check('the same inputs replay to the same digest; other seeds differ', () => {
  const again = runRoundRobin({
    fighters: TRIO,
    seedStart: 1,
    seedEnd: 2,
    level: 'hard',
  })
  assert.equal(again.digest, report.digest)
  assert.deepEqual(again.matches, report.matches)
  const single = playMatch('zuzu', 'coyote-vagrant', 1)
  assert.deepEqual(playMatch('zuzu', 'coyote-vagrant', 1), single)
  const other = runRoundRobin({
    fighters: TRIO,
    seedStart: 3,
    seedEnd: 4,
    level: 'hard',
  })
  assert.notEqual(other.digest, report.digest)
})

check('bad inputs are refused rather than silently skipped', () => {
  assert.throws(
    () => runRoundRobin({ fighters: ['zuzu', 'nobody'] }),
    /unknown fighter/,
  )
  assert.throws(
    () => runRoundRobin({ fighters: ['zuzu', 'zuzu'] }),
    /duplicate/,
  )
  assert.throws(() => runRoundRobin({ seedStart: 4, seedEnd: 2 }), /seed range/)
  assert.throws(() => runRoundRobin({ level: 'expert' as never }), /CPU level/)
})

check('the CLI parses its documented options', () => {
  const defaults = parseArgs([])
  assert.equal(defaults.seedStart, 1)
  assert.equal(defaults.seedEnd, 4)
  assert.equal(defaults.level, 'hard')
  assert.equal(defaults.showtime, true)
  const opts = parseArgs([
    '--seeds',
    '3-9',
    '--level',
    'showdown',
    '--fighters',
    'zuzu,storm-crow',
    '--mirrors',
    '--raw',
    '--json',
    '--out',
    'rr.json',
  ])
  assert.equal(opts.seedStart, 3)
  assert.equal(opts.seedEnd, 9)
  assert.equal(opts.level, 'showdown')
  assert.deepEqual(opts.fighters, ['zuzu', 'storm-crow'])
  assert.equal(opts.mirrors, true)
  assert.equal(opts.showtime, false)
  assert.equal(opts.json, true)
  assert.equal(opts.out, 'rr.json')
  assert.equal(parseArgs(['--seeds', '7']).seedEnd, 7)
  assert.throws(() => parseArgs(['--seeds', 'x']), /--seeds/)
  assert.throws(() => parseArgs(['--bogus']), /unknown option/)
})

check('the table names the source SHA, inputs, count and digest', () => {
  const text = formatReport(report, 'abc123')
  assert.match(text, /@ abc123/)
  assert.match(text, /level=hard seeds=1\.\.2/)
  assert.match(text, new RegExp(`matches=12 capped=0 digest=${report.digest}`))
  for (const slug of TRIO) assert.match(text, new RegExp(slug))
})

console.log(`verifyZuzuShowdownRoundRobin: ${passed} checks passed`)
