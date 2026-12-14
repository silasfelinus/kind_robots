// /utils/scripts/verifyGameCastBackfill.test.ts
//
// Phase 2 of the resource-to-game plan: the "Add to a game" picker's
// defaults and Todo, and the cast backfill waves that turn Space Couch and
// Emperor of Dust cast code into Character rows.
//
// The migrations are generated once and never edited after they are applied
// (AGENTS.md), so this test does not pin them byte for byte to today's game
// data: a later edit to a redshirt's history must not fail CI. It checks that
// each migration is safe to run unattended, that the wave it came from is
// still valid, and it reports (without failing) any cast added since, which
// belongs in a new wave.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  GAME_APPEARANCE_ENTITY_TYPES,
  GAME_CAST_SOURCES,
  GAME_REGISTRY,
  defaultGameRole,
  gameCastSources,
  isGameRole,
} from '../gameRegistry'
import {
  GAME_APPEARANCE_TODO_TITLE_MAX,
  buildGameAppearanceTodo,
} from '../gameAppearanceTodo'
import {
  COMPACT_ART_PROMPT_MAX,
  buildCastCharacterSql,
  castFieldValues,
  clip,
  validateCastWave,
} from '../gameCastBackfill'
import { CAST_WAVES, CAST_WAVE_MIGRATIONS } from '../gameCastBackfill/waves'
import { ZUZU_BACKFILL_WAVE } from '../gameAppearanceBackfill'
import { DEEPHEART_ART_IDS } from '../deepheart/renderedArt'

const deepheartArtIds = new Set(Object.values(DEEPHEART_ART_IDS))
const root = fileURLToPath(new URL('../../', import.meta.url))
const read = (relative: string): string =>
  readFileSync(join(root, relative), 'utf8')

// Every game has cast sources, and every one of them exists.
for (const game of GAME_REGISTRY) {
  const sources = gameCastSources(game.key)
  assert.ok(sources.length, `${game.key} lists where its cast lives`)
  for (const source of sources) {
    assert.ok(
      existsSync(join(root, source)),
      `${game.key} cast source ${source} exists`,
    )
  }
}
assert.deepEqual(
  Object.keys(GAME_CAST_SOURCES).sort(),
  GAME_REGISTRY.map((game) => game.key).sort(),
  'cast sources cover exactly the registered games',
)

// Every suggested role is a real role of that game.
for (const game of GAME_REGISTRY) {
  for (const entityType of GAME_APPEARANCE_ENTITY_TYPES) {
    const role = defaultGameRole(game.key, entityType)
    assert.ok(
      isGameRole(game.key, role),
      `${game.key} suggests a real role for ${entityType}: ${role}`,
    )
  }
}
assert.equal(defaultGameRole('game-of-captains', 'character'), 'captain')
assert.equal(defaultGameRole('emperor-of-dust', 'character'), 'follower')
assert.equal(defaultGameRole('game-of-captains', 'monster'), 'alien')
assert.equal(defaultGameRole('not-a-game', 'character'), 'cameo')

// The Todo names the resource, the game and the role, and fits the column.
const todo = buildGameAppearanceTodo({
  subject: { entityType: 'character', id: 42, name: 'Zuzu', slug: 'zuzu' },
  gameKey: 'game-of-captains',
  role: 'captain',
  linkId: 7,
  note: 'Give her the couch with the cup holders.',
})
assert.equal(todo.title, 'Add Zuzu to Space Couch as Captain')
assert.equal(todo.category, 'AGENT')
assert.match(todo.description, /GET \/api\/characters\/42/)
assert.match(todo.description, /GameAppearance #7/)
assert.match(todo.description, /utils\/gameOfCaptains\/rules\.ts/)
assert.match(todo.description, /cup holders/)
const longTodo = buildGameAppearanceTodo({
  subject: { entityType: 'reward', id: 1, name: 'x'.repeat(900), slug: null },
  gameKey: 'emperor-of-dust',
  role: 'cameo',
  linkId: 1,
})
assert.ok(longTodo.title.length <= GAME_APPEARANCE_TODO_TITLE_MAX)

// Clipping keeps column limits.
assert.equal(clip('short', 10), 'short')
assert.ok(clip('word '.repeat(100), 40).length <= 40)

// Waves are valid and do not collide with each other or with wave 1.
const slugs = new Map<string, string>()
const names = new Map<string, string>()
for (const target of ZUZU_BACKFILL_WAVE.targets) {
  for (const name of target.names) names.set(name.toLowerCase(), 'zuzu')
}
for (const wave of CAST_WAVES) {
  assert.deepEqual(validateCastWave(wave), [], `${wave.key} is valid`)
  for (const character of wave.characters) {
    const previous = slugs.get(character.slug)
    assert.ok(!previous, `${character.slug} is used once (${previous})`)
    slugs.set(character.slug, wave.key)
    if (character.matchByName) {
      const owner = names.get(character.name.toLowerCase())
      assert.ok(
        !owner || owner === wave.key,
        `${character.name} matches by name in ${wave.key} and ${owner}`,
      )
      names.set(character.name.toLowerCase(), wave.key)
    }
    for (const [field, value] of castFieldValues(character)) {
      if (field === 'compactArtPrompt') {
        assert.ok(value.length <= COMPACT_ART_PROMPT_MAX)
      }
      if (field === 'imagePath') {
        // Deepheart's rendered art is served from the Art table by id.
        const servedId = /^\/api\/deepheart\/art\/(\d+)$/.exec(value)?.[1]
        assert.ok(
          servedId
            ? deepheartArtIds.has(Number(servedId))
            : existsSync(join(root, 'public', value)),
          `${character.name} art ${value} is shipped`,
        )
      }
    }
  }
}

const spaceCouch = CAST_WAVES.find((wave) => wave.key === 'space-couch')!
const roles = (key: string) =>
  spaceCouch.characters.filter((character) => character.role === key).length
assert.equal(roles('captain'), 6)
assert.equal(roles('crew'), 12)
assert.equal(roles('redshirt'), 100)
assert.equal(roles('nemesis'), 8)
assert.ok(roles('alien') >= 100)

const emperor = CAST_WAVES.find((wave) => wave.key === 'emperor-of-dust')!
const abbess = emperor.characters.find((c) => c.key === 'the-abbess')
assert.deepEqual(
  abbess?.pin,
  { id: 3376, slug: 'mission-abbess' },
  'the canon Abbess is reused, never duplicated',
)
assert.ok(abbess?.linkOnly && !abbess.matchByName)
const youngKomodo = emperor.characters.find((c) => c.key === 'young-komodo')
assert.deepEqual(
  youngKomodo?.pin,
  { id: 3380, slug: 'old-komodo' },
  "Young Komodo is Old Komodo's one Character for both ages",
)
assert.ok(youngKomodo?.linkOnly && !youngKomodo.matchByName)
const canonSql = buildCastCharacterSql(emperor, youngKomodo!)
assert.ok(!/INSERT INTO `Character`|UPDATE `Character`/.test(canonSql))
assert.ok(
  emperor.characters.every((c) => !/^an? /i.test(c.name)),
  'anonymous petitioners stay out',
)
assert.ok(
  !emperor.characters.some((c) => c.secret),
  'secret followers are public like the rest (Silas, Dec 14)',
)
const publicFollowers = read(
  'prisma/migrations/20261214220000_game_cast_public_followers/migration.sql',
)
for (const name of [
  'Nettle Purl',
  'Tiller Brassfin',
  'Sera Vell',
  'Tarn Daggerstep',
  'Odo Rainglass',
]) {
  const follower = emperor.characters.find((c) => c.name === name)
  assert.ok(follower, `${name} is an Emperor of Dust follower`)
  assert.ok(
    publicFollowers.includes(`'${follower.slug}'`),
    `${name} is made public`,
  )
}

const comet = CAST_WAVES.find((wave) => wave.key === 'comet-city')!
const cometRoles = (key: string) =>
  comet.characters.filter((character) => character.role === key).length
assert.equal(cometRoles('student'), 47, 'every identity but Zuzu')
assert.ok(
  !comet.characters.some((c) => c.key === 'alien-discipline'),
  'Zuzu stays with his canon row',
)
assert.ok(
  comet.characters
    .filter((c) => c.role === 'student')
    .every((c) =>
      c.alsoIn?.some((e) => e.gameKey === 'superfamous' && e.role === 'hero'),
    ),
  'each identity is also a Superfamous hero',
)
assert.equal(cometRoles('henchman'), 52, '48 henchman captains and 4 leaders')
const tess = comet.characters.find((c) => c.key === 'guest-tess-helio')
assert.deepEqual(tess?.linkVia, {
  gameKey: 'game-of-captains',
  gameEntityKey: 'tess',
})
const tessSql = buildCastCharacterSql(comet, tess!)
assert.ok(!/INSERT INTO `Character`|UPDATE `Character`/.test(tessSql))
assert.match(tessSql, /FROM `GameAppearance` WHERE `entityType` = 'character'/)
const dezSql = buildCastCharacterSql(comet, comet.characters[0]!)
assert.match(dezSql, /'superfamous', 'hero', 'accident-fire'/)

const ecotone = CAST_WAVES.find((wave) => wave.key === 'ecotone')!
assert.equal(ecotone.characters.filter((c) => c.role === 'companion').length, 4)

const slimeCity = CAST_WAVES.find((wave) => wave.key === 'slime-city')!
assert.equal(
  slimeCity.characters.filter((c) => c.role === 'crew-boss').length,
  6,
  'one boss per crew',
)
assert.ok(
  !slimeCity.characters.some((c) => c.key === 'm1-merc-zuzu-koala-assassin'),
  'Zuzu stays with his canon row',
)
assert.ok(
  slimeCity.characters.every((c) => !c.fields.imagePath && c.fields.artPrompt),
  'Slime City art waits for the repaint; the dossier look is the prompt',
)

// Phase 4: the rest of the Play casts.
const wave = (key: string) => CAST_WAVES.find((item) => item.key === key)!
const countRoles = (key: string) =>
  wave(key).characters.reduce<Record<string, number>>((counts, c) => {
    counts[c.role] = (counts[c.role] ?? 0) + 1
    return counts
  }, {})
assert.deepEqual(countRoles('space-princess'), { princess: 4, companion: 5 })
const plumber = wave('save-the-plumber')
assert.deepEqual(countRoles('save-the-plumber'), {
  heroine: 8,
  rescue: 1,
  boss: 8,
})
assert.equal(
  plumber.characters.filter((c) => c.name === 'Lady Spigot').length,
  1,
  'Lady Spigot is one row, boss and curator',
)
const crystal = wave('crystal-street')
assert.deepEqual(countRoles('crystal-street'), {
  avatar: 16,
  resident: 22,
  villain: 23,
})
assert.ok(
  crystal.characters
    .filter((c) => c.role === 'villain')
    .every((c) => !c.secret && !c.fields.backstory),
  'villains are public (Silas, Dec 14), with no backstory that gives them away',
)
const publicVillains = read(
  'prisma/migrations/20261214230000_game_cast_public_villains/migration.sql',
)
for (const villain of crystal.characters.filter((c) => c.role === 'villain')) {
  assert.ok(
    publicVillains.includes(`'${villain.slug}'`),
    `${villain.name} is made public`,
  )
}
assert.ok(
  !CAST_WAVES.some((w) => w.characters.some((c) => c.secret)),
  'no cast wave makes private rows any more',
)
const monstrique = wave('monstrique')
assert.equal(monstrique.characters.length, 24)
assert.ok(
  !monstrique.characters.some((c) => c.key === 'roxie'),
  'Roxie is not a playable cast member',
)
assert.deepEqual(
  monstrique.characters
    .filter((c) => c.role === 'victim')
    .map((c) => c.key)
    .sort(),
  ['odette', 'violet'],
)
assert.deepEqual(countRoles('deepheart'), {
  delver: 50,
  deity: 12,
  boss: 4,
  figure: 3,
})
assert.equal(wave('ruler-hooked').characters.length, 12)
assert.equal(wave('ecotone-locals').characters.length, 43)
assert.ok(
  wave('ecotone-locals').characters.every((c) => c.role === 'npc'),
  'mystery locals are NPCs',
)

// The generated SQL fills only empty fields and never adopts a private row.
const sample = buildCastCharacterSql(spaceCouch, spaceCouch.characters[0]!)
assert.match(sample, /COALESCE\(NULLIF\(TRIM\(`backstory`\), ''\)/)
assert.match(sample, /`isPublic` = TRUE HAVING COUNT\(\*\) = 1/)
assert.match(sample, /IF\(`status` = 'PLANNED', 'WIRED', `status`\)/)

// Each migration exists, is additive, and still names real cast.
const DESTRUCTIVE = /\b(DROP|ALTER|TRUNCATE|DELETE|RENAME|REPLACE INTO)\b/i
const TABLE_TOUCH = /\b(?:INSERT INTO|(?<!KEY )UPDATE)\s+`?(\w+)`?/gi
for (const wave of CAST_WAVES) {
  const folder = CAST_WAVE_MIGRATIONS[wave.key]
  assert.ok(folder, `${wave.key} has a migration`)
  const sql = read(`prisma/migrations/${folder}/migration.sql`)
  const code = sql
    .split('\n')
    .filter((line) => !line.startsWith('--'))
    .join('\n')
    .replace(/'(?:[^'\\]|''|\\.)*'/g, "''")
  assert.ok(!DESTRUCTIVE.test(code), `${folder} is additive`)
  const tables = new Set(
    [...code.matchAll(TABLE_TOUCH)].map((match) => match[1]),
  )
  assert.deepEqual(
    [...tables].sort(),
    ['Character', 'GameAppearance'],
    `${folder} writes only Character and GameAppearance`,
  )
  const keys = new Set(
    [...sql.matchAll(/^-- .+ \((\w[\w-]*), ([^)]+)\): /gm)].map(
      (match) => `${match[1]}:${match[2]}`,
    ),
  )
  assert.ok(keys.size > 0, `${folder} has character headers`)
  const current = new Set(
    wave.characters.map((character) => `${character.role}:${character.key}`),
  )
  const missing = [...current].filter((key) => !keys.has(key))
  const gone = [...keys].filter((key) => !current.has(key))
  if (missing.length) {
    console.log(
      `note: ${missing.length} ${wave.key} characters are newer than ${folder}; add them in a new wave`,
    )
  }
  if (gone.length) {
    console.log(
      `note: ${gone.length} characters in ${folder} are no longer in the game: ${gone.slice(0, 5).join(', ')}`,
    )
  }
}

console.log(
  `game cast backfill: ${CAST_WAVES.map((wave) => `${wave.key} ${wave.characters.length}`).join(', ')}; picker defaults and Todo ok`,
)
