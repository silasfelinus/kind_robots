import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import {
  BOOK,
  COLLECTIONS,
  covers,
  earnedAchievements,
  elementOf,
  ELEMENTS,
  foundSet,
  freshProgress,
  hintedRecipe,
  hintsFor,
  labArt,
  LAB_ACHIEVEMENTS,
  type LabProgress,
  mergeProgress,
  mix,
  openBook,
  PAINTED,
  paintingOf,
  pairKey,
  readProgress,
  recipeSet,
  recordMix,
  recordSmash,
  splitPair,
  STARTERS,
  totals,
} from '../utils/alchemyLab'
import { catalogHash } from '../utils/alchemyLab/hash'
import { SPECIAL_FAILURES } from '../utils/alchemyLab/failures'
import { catalogProblems, discoveryRounds } from '../utils/alchemyLab/graph'

const NOW = Date.UTC(2026, 11, 31)
/** Changes only if a globe changes places, which must never happen. */
const SHELF_ORDER = 1_461_456_681

function brew(
  progress: LabProgress,
  first: string,
  second: string,
  at = NOW,
  device = 'phone',
) {
  const result = mix(first, second, foundSet(progress), recipeSet(progress))
  return { result, progress: recordMix(progress, result, device, at) }
}

/** Plays from four globes until nothing new can be made. */
function playthrough(): LabProgress {
  let progress = freshProgress()
  for (let at = NOW, grew = true; grew;) {
    grew = false
    for (const { id, recipes } of ELEMENTS) {
      const found = foundSet(progress)
      const recipe = recipes.find((pair) => pair.every((x) => found.has(x)))
      if (found.has(id) || !recipe) continue
      progress = brew(progress, ...recipe, at++).progress
      grew = true
    }
  }
  return progress
}

test('the catalog is ten shelves of thirty, and has no problems', () => {
  assert.equal(ELEMENTS.length, 300)
  assert.deepEqual(
    COLLECTIONS.map(({ elementIds }) => elementIds.length),
    Array(10).fill(30),
  )
  assert.deepEqual(catalogProblems(ELEMENTS), [])
  assert.deepEqual(
    ELEMENTS.filter(({ starter }) => starter).map(({ id }) => id),
    [...STARTERS],
  )
  assert.equal(new Set(ELEMENTS.map(({ name }) => name)).size, 300)
  assert.equal(new Set(ELEMENTS.map(({ riddle }) => riddle)).size, 297)
})

test('shelf places and ids never move', () => {
  const order = ELEMENTS.map(({ id, slot }) => `${slot}:${id}`).join('|')
  assert.equal(catalogHash(order), SHELF_ORDER)
})

test('no riddle gives its own name away', () => {
  for (const { id, name, riddle } of ELEMENTS)
    for (const word of name.toLowerCase().split(/[^a-zà-ü0-9]+/))
      if (word.length > 3)
        assert.ok(
          !riddle
            .toLowerCase()
            .split(/[^a-zà-ü0-9]+/)
            .includes(word),
          `${id} says "${word}"`,
        )
})

test('the validator catches a broken catalog', () => {
  const change = (id: string, recipes: [string, string][]) =>
    ELEMENTS.map((entry) => (entry.id === id ? { ...entry, recipes } : entry))
  const said = (elements: typeof ELEMENTS, words: string) =>
    assert.ok(
      catalogProblems(elements).some((line) => line.includes(words)),
      words,
    )
  said(change('steam', [['earth', 'fire']]), 'makes both')
  said(change('steam', [['steam', 'fire']]), 'needs itself')
  said(change('steam', [['unobtainium', 'fire']]), 'not real')
  said(change('owner', []), 'nothing makes it')
  said(change('owner', [['owner', 'time']]), 'owner: cannot be reached')
  said([...ELEMENTS, ELEMENTS[5]!], 'used twice')
})

test('every one of the 45,150 pairs has one answer, in either order', () => {
  const all = new Set(ELEMENTS.map(({ id }) => id))
  let pairs = 0
  for (const [index, { id: first }] of ELEMENTS.entries())
    for (const { id: second } of ELEMENTS.slice(index)) {
      const result = mix(first, second, all)
      assert.deepEqual(mix(second, first, all), result)
      if (result.kind === 'nothing') assert.ok(result.line.length > 0)
      pairs++
    }
  assert.equal(pairs, 45_150)
})

test('the design’s own examples hold', () => {
  const all = new Set(ELEMENTS.map(({ id }) => id))
  const makes = (first: string, second: string) => {
    const result = mix(first, second, all)
    return 'element' in result ? result.element : null
  }
  assert.equal(makes('fire', 'water'), 'steam')
  assert.equal(makes('earth', 'water'), 'mud')
  assert.equal(makes('air', 'water'), 'cloud')
  assert.equal(makes('fire', 'earth'), 'lava')
  assert.equal(makes('lava', 'water'), 'stone')
  assert.equal(makes('stone', 'air'), 'sand')
  assert.equal(makes('sand', 'fire'), 'glass')
  assert.equal(makes('cloud', 'water'), 'rain')
  assert.equal(makes('lizard', 'fire'), 'dragon')
  assert.equal(makes('cat', 'internet'), 'internet-cat')
  assert.equal(makes('cat', 'buttered-toast'), 'buttered-cat')
})

test('locked and unknown globes are refused, and change nothing', () => {
  const start = freshProgress()
  const locked = brew(start, 'steam', 'water')
  assert.deepEqual(locked.result, {
    kind: 'refused',
    reason: 'locked',
    ingredient: 'steam',
  })
  assert.equal(locked.progress, start)
  assert.equal(brew(start, 'fire', 'constructor').result.kind, 'refused')
})

test('a discovery, then a repeat, then a second way to make it', () => {
  let { result, progress } = brew(freshProgress(), 'fire', 'water')
  assert.equal(result.kind, 'discovery')
  ;({ result, progress } = brew(progress, 'water', 'fire'))
  assert.equal(result.kind, 'repeat')
  assert.equal(Object.keys(progress.recipes).length, 1)
  ;({ progress } = brew(progress, 'air', 'water'))
  ;({ result, progress } = brew(progress, 'steam', 'air'))
  assert.equal(result.kind, 'recipe')
  assert.ok('steam' in progress.found && 'air' in progress.found)
  ;({ result, progress } = brew(progress, 'steam', 'mud'))
  assert.equal(result.kind, 'refused')
  assert.deepEqual(totals(progress), { mixes: 4, failures: 0, smashes: 0 })
})

test('all 300 can be found, with every achievement but the two for mischief', () => {
  const progress = playthrough()
  assert.equal(foundSet(progress).size, 300)
  assert.deepEqual(
    LAB_ACHIEVEMENTS.map(({ id }) => id).filter(
      (id) => !earnedAchievements(progress).includes(id),
    ),
    ['breaking-bad', 'mad-scientist'],
  )
  assert.equal(LAB_ACHIEVEMENTS.find(({ id }) => id === 'nine-lives')?.goal, 9)
  let mischief = progress
  for (let n = 0; n < 50; n++) mischief = recordSmash(mischief, 'headset')
  for (let n = 0; n < 100; n++)
    mischief = brew(mischief, 'taxes', 'moss').progress
  assert.equal(earnedAchievements(mischief).length, 12)
  assert.ok(discoveryRounds(BOOK).length > 6)
})

test('hints name the kind, then one ingredient, then both, of a recipe at hand', () => {
  const found = new Set<string>(STARTERS)
  assert.deepEqual(hintedRecipe('steam', found), ['fire', 'water'])
  assert.deepEqual(hintedRecipe('glass', new Set([...found, 'desert'])), [
    'desert',
    'fire',
  ])
  for (const { id, recipes } of ELEMENTS)
    for (const recipe of recipes) {
      const [kind, one, both] = hintsFor(recipe, 3)
      const names = recipe.map((part) => elementOf(part)!.name)
      assert.ok(!names.some((name) => kind!.text.includes(name + '.')), id)
      assert.ok(one!.text.includes(names[1]!), id)
      assert.ok(
        names.every((name) => both!.text.includes(name)),
        id,
      )
    }
  assert.equal(hintsFor(['fire', 'water'], 0).length, 0)
})

test('two devices that played apart come together without losing a globe', () => {
  const phone = brew(freshProgress(), 'fire', 'water', NOW + 5).progress
  let headset = brew(freshProgress(), 'earth', 'water', NOW, 'headset').progress
  headset = brew(headset, 'fire', 'water', NOW + 9, 'headset').progress
  headset = recordSmash(headset, 'headset')
  const both = mergeProgress(phone, headset)
  assert.ok(covers(both, phone) && covers(both, headset))
  assert.ok(covers(mergeProgress(headset, phone), both))
  assert.ok(covers(both, mergeProgress(both, both)))
  assert.ok(!covers(phone, headset))
  assert.deepEqual(both.found.steam, { at: NOW + 5, by: 'fire+water' })
  assert.deepEqual(totals(both), { mixes: 3, failures: 0, smashes: 1 })
})

test('merging does not care about order or grouping', () => {
  const full = playthrough()
  const pieces = [3, 5, 7].map((step, device) => {
    let progress = freshProgress()
    for (const [index, key] of Object.keys(full.recipes).entries())
      if (index % step !== 1)
        progress = brew(
          progress,
          ...splitPair(key)!,
          NOW + index * step,
          `device-${device}`,
        ).progress
    return progress
  }) as [LabProgress, LabProgress, LabProgress]
  const [a, b, c] = pieces
  const one = mergeProgress(mergeProgress(a, b), c)
  const two = mergeProgress(c, mergeProgress(b, a))
  assert.ok(covers(one, two) && covers(two, one))
  assert.ok(covers(readProgress(JSON.parse(JSON.stringify(one)), NOW * 2), one))
})

test('a fresh start wins over an old save, whichever arrives last', () => {
  const old = playthrough()
  const fresh = freshProgress(1)
  assert.equal(mergeProgress(old, fresh), fresh)
  assert.equal(mergeProgress(fresh, old), fresh)
})

test('a save cannot claim what could not have been made', () => {
  const read = readProgress(
    {
      version: 1,
      era: 2,
      found: {
        steam: { at: NOW, by: 'fire+water' },
        owner: { at: NOW, by: 'laboratory+time-loop' },
        dragon: { at: NOW, by: 'fire+water' },
        mud: { at: NOW * 9, by: 'earth+water' },
        __proto__: { at: NOW, by: 'fire+water' },
      },
      recipes: { 'fire+water': NOW, 'fire+lizard': NOW, nonsense: 1 },
      hints: { glass: { level: 9, pair: 'fire+sand' }, owner: { level: 1 } },
      counters: { phone: { mixes: 3, failures: 90, smashes: -4 }, 'A B': {} },
      settings: { at: 5, value: { music: 40, textSize: 'huge', contrast: 1 } },
    },
    NOW,
  )
  assert.deepEqual(Object.keys(read.found).sort(), [
    'air',
    'earth',
    'fire',
    'mud',
    'steam',
    'water',
  ])
  assert.ok(read.found.mud!.at < NOW * 2)
  assert.deepEqual(Object.keys(read.recipes).sort(), [
    'earth+water',
    'fire+water',
  ])
  assert.deepEqual(read.hints, { glass: { level: 3, pair: 'fire+sand' } })
  assert.deepEqual(read.counters, {
    phone: { mixes: 3, failures: 3, smashes: 0 },
  })
  assert.equal(read.settings.value.music, 0.5)
  assert.equal(read.settings.value.textSize, 'huge')
  assert.deepEqual(readProgress('rubbish'), freshProgress())
  assert.deepEqual(readProgress({ version: 7 }), freshProgress())
})

test('a globe survives its recipe being retired', () => {
  const progress = freshProgress()
  progress.found.steam = { at: NOW, by: 'air+earth' }
  progress.found.owner = { at: NOW, by: 'fire+water' }
  progress.found.salt = { at: NOW, by: 'air+fire' }
  const read = readProgress(progress, NOW)
  assert.equal(read.found.steam?.by, 'fire+water')
  assert.ok(!('owner' in read.found))
  const retired = freshProgress()
  retired.found.salt = { at: NOW, by: 'earth+salt' }
  assert.ok(!('salt' in readProgress(retired, NOW).found))
  retired.found.salt = { at: NOW, by: 'air+water' }
  assert.ok(!('salt' in readProgress(retired, NOW).found))
  assert.equal(openBook([]).results.size, 0)
})

test('the special failures are all for real pairs that make nothing', () => {
  for (const key of Object.keys(SPECIAL_FAILURES)) {
    const pair = splitPair(key)!
    assert.equal(pairKey(...pair), key)
    assert.ok(
      pair.every((part) => BOOK.byId.has(part)),
      key,
    )
    assert.ok(!BOOK.results.has(key), key)
  }
})

test('every painting the laboratory asks for is there', () => {
  const asked = [
    ...[...PAINTED].map((id) => paintingOf(id)),
    ...LAB_ACHIEVEMENTS.map(({ id }) => labArt(`badge-${id}`)),
    ...COLLECTIONS.map(({ id }) => labArt(`plate-${id}`)),
  ]
  assert.deepEqual(
    asked.filter((path) => !path || !existsSync(`public${path}`)),
    [],
  )
})
