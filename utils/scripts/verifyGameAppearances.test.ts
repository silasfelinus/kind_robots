// /utils/scripts/verifyGameAppearances.test.ts
//
// Phase 1 of the resource-to-game plan: the Play game registry, the additive
// GameAppearance table, the "Appears in" strip, and the Zuzu backfill wave.
// These checks keep the four from drifting apart.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  GAME_APPEARANCE_ENTITY_TYPES,
  GAME_APPEARANCE_SOURCES,
  GAME_APPEARANCE_STATUSES,
  GAME_REGISTRY,
  findGame,
  gameRoleLabel,
  isGameRole,
} from '../gameRegistry'
import {
  GAME_APPEARANCE_BACKFILL_WAVES,
  ZUZU_BACKFILL_WAVE,
  ZUZU_KOMODO_BACKFILL_WAVE,
  backfillMigrationSuffix,
  buildGameAppearanceBackfillSql,
  findDuplicateBackfillLinks,
  planBackfillWave,
  validateBackfillWave,
} from '../gameAppearanceBackfill'
import { groupGameAppearances } from '../gameAppearanceCards'
import {
  GAME_CHARACTER_ENTRY_WAVES,
  GAME_CHARACTER_PUBLISH_STEPS,
  ZUZU_CAST_ENTRIES_WAVE,
  buildGameCharacterEntriesSql,
  buildGameCharacterPublishSql,
  entryIsPublic,
  gameCharacterPublishMigrationSuffix,
  gameCharacterEntriesMigrationSuffix,
  validateGameCharacterEntryWave,
} from '../gameCharacterEntries'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = (relative: string): string =>
  readFileSync(join(root, relative), 'utf8')

const EXCLUDED_PLAY_TABS = new Set([
  'arcade',
  'chessweeper',
  'slime-city-duels',
  'slime-city-feedback',
])

const keys = GAME_REGISTRY.map((game) => game.key)
assert.equal(new Set(keys).size, keys.length, 'game keys are unique')

for (const game of GAME_REGISTRY) {
  assert.match(game.key, /^[a-z0-9-]+$/, `${game.key} key is a slug`)
  assert.ok(game.key.length <= 96, `${game.key} fits gameKey`)
  assert.match(game.route, /^\/play\//, `${game.key} routes into Play`)
  assert.ok(game.title && game.shortTitle && game.tagline, `${game.key} copy`)
  assert.match(game.icon, /^kind-icon:/, `${game.key} icon`)
  assert.ok(
    existsSync(join(root, 'assets/icons', `${game.icon.slice(10)}.svg`)),
    `${game.key} icon ${game.icon} exists`,
  )
  const roleKeys = game.roles.map((role) => role.key)
  assert.equal(new Set(roleKeys).size, roleKeys.length, `${game.key} roles`)
  assert.ok(roleKeys.includes('cameo'), `${game.key} keeps a cameo role`)
  assert.ok(roleKeys.length >= 2, `${game.key} names a real cast role`)
  for (const role of game.roles) {
    assert.match(role.key, /^[a-z0-9-]+$/, `${game.key}.${role.key} slug`)
    assert.ok(role.key.length <= 64, `${game.key}.${role.key} fits role`)
    assert.equal(gameRoleLabel(game.key, role.key), role.label)
    assert.equal(isGameRole(game.key, role.key), true)
  }
  if (game.image.startsWith('/api/') || game.image.startsWith('/images/')) {
    assert.ok(game.image.length > 8, `${game.key} image is served by a route`)
  } else {
    assert.ok(
      existsSync(join(root, 'public', game.image)),
      `${game.key} cover ${game.image} exists in public/`,
    )
  }
  if (game.titleArt) {
    assert.ok(
      existsSync(join(root, 'public', game.titleArt)),
      `${game.key} title art ${game.titleArt} exists in public/`,
    )
  }
}

assert.equal(findGame('chessweeper'), null, 'Chessweeper stays out')
assert.equal(isGameRole('zuzu-showdown', 'captain'), false)
assert.equal(isGameRole('nope', 'cameo'), false)

const registryRoutes = new Set(GAME_REGISTRY.map((game) => game.route))
const playDir = join(root, 'content/channels/arcade')
for (const file of readdirSync(playDir).filter((name) =>
  name.endsWith('.md'),
)) {
  const text = readFileSync(join(playDir, file), 'utf8')
  const tabKey = text.match(/^tabKey:\s*['"]?([^'"\n]+)/m)?.[1]?.trim()
  const route = text.match(/^route:\s*['"]?([^'"\n]+)/m)?.[1]?.trim()
  if (!tabKey || EXCLUDED_PLAY_TABS.has(tabKey)) continue
  assert.ok(
    route && registryRoutes.has(route),
    `Play tab ${tabKey} (${route}) needs a utils/gameRegistry.ts entry`,
  )
}

for (const wave of GAME_APPEARANCE_BACKFILL_WAVES) {
  assert.deepEqual(validateBackfillWave(wave), [], `${wave.key} wave valid`)
  for (const target of wave.targets) {
    assert.ok(
      (GAME_APPEARANCE_ENTITY_TYPES as readonly string[]).includes(
        target.entityType,
      ),
    )
  }
}

const zuzuPlan = planBackfillWave(ZUZU_BACKFILL_WAVE)
const zuzuGames = zuzuPlan.filter((row) => row.id === 110)
assert.equal(zuzuGames.length, 9, 'Zuzu appears in nine Play games')
assert.deepEqual([...new Set(zuzuGames.map((row) => row.gameKey))].sort(), [
  'comet-city-academy',
  'emperor-of-dust',
  'slime-city',
  'superfamous',
  'zuzu-gamebook',
  'zuzu-ghost-trail',
  'zuzu-pinball',
  'zuzu-shifting-lands',
  'zuzu-showdown',
])

const applied = JSON.parse(read('artifacts/zuzu-reconcile-applied.json')) as {
  plan: { actions: Array<{ kind: string; key: string; id?: number }> }
}
const canonCharacters = new Map(
  applied.plan.actions
    .filter((action) => action.kind === 'Character' && action.id)
    .map((action) => [action.id as number, action.key]),
)
const allTargets = GAME_APPEARANCE_BACKFILL_WAVES.flatMap(
  (wave) => wave.targets,
)
for (const target of allTargets) {
  assert.equal(
    canonCharacters.get(target.id),
    target.slug,
    `${target.label} id ${target.id} matches the applied Zuzu reconcile`,
  )
}
assert.ok(
  ZUZU_BACKFILL_WAVE.targets
    .find((target) => target.id === 209)
    ?.names.includes('The Crossroads Coyote'),
  'Coyote keeps its legacy name as a match',
)
for (const target of allTargets) {
  for (const link of target.links) {
    assert.ok(
      existsSync(join(root, link.evidence)),
      `${target.label} in ${link.gameKey}: evidence ${link.evidence} exists`,
    )
  }
}

const migrationsDir = join(root, 'prisma/migrations')
const migrations = readdirSync(migrationsDir).sort()
const tableMigration = migrations.find((name) =>
  name.endsWith('_game_appearances'),
)
const zuzuMigration = migrations.find((name) =>
  name.endsWith('_game_appearances_zuzu_backfill'),
)
assert.ok(tableMigration, 'GameAppearance table migration exists')
assert.ok(zuzuMigration, 'Zuzu backfill migration exists')
assert.ok(
  migrations.indexOf(tableMigration!) < migrations.indexOf(zuzuMigration!),
  'table migration runs before the backfill',
)

const tableSql = read(`prisma/migrations/${tableMigration}/migration.sql`)
assert.match(tableSql, /CREATE TABLE `GameAppearance`/)
assert.doesNotMatch(tableSql, /\b(DROP|ALTER|RENAME|TRUNCATE|DELETE)\b/i)
for (const status of GAME_APPEARANCE_STATUSES) {
  assert.ok(tableSql.includes(`'${status}'`), `status ${status} in table`)
}
for (const source of GAME_APPEARANCE_SOURCES) {
  assert.ok(tableSql.includes(`'${source}'`), `source ${source} in table`)
}

assert.deepEqual(
  findDuplicateBackfillLinks(GAME_APPEARANCE_BACKFILL_WAVES),
  [],
  'no link is backfilled by two waves',
)
assert.equal(
  backfillMigrationSuffix(ZUZU_BACKFILL_WAVE),
  '_game_appearances_zuzu_backfill',
)
for (const wave of GAME_APPEARANCE_BACKFILL_WAVES) {
  const migration = migrations.find((name) =>
    name.endsWith(backfillMigrationSuffix(wave)),
  )
  assert.ok(migration, `${wave.key} wave has its migration`)
  assert.ok(
    migrations.indexOf(tableMigration!) < migrations.indexOf(migration!),
    `${wave.key} runs after the table migration`,
  )
  const sql = read(`prisma/migrations/${migration}/migration.sql`)
  assert.equal(
    sql,
    buildGameAppearanceBackfillSql(wave),
    `${wave.key} migration matches the builder; regenerate with planGameAppearanceBackfill.ts --wave ${wave.key} --sql`,
  )
  assert.doesNotMatch(sql, /\b(DROP|ALTER|TRUNCATE|DELETE)\b|^\s*UPDATE\s/im)
  for (const target of wave.targets) {
    assert.ok(
      sql.includes(`WHERE r.\`id\` = ${target.id} AND (`),
      `${wave.key}: ${target.label} is matched by id and identity`,
    )
  }
}
const waveOrder = GAME_APPEARANCE_BACKFILL_WAVES.map((wave) =>
  migrations.findIndex((name) => name.endsWith(backfillMigrationSuffix(wave))),
)
assert.deepEqual(
  waveOrder,
  [...waveOrder].sort((a, b) => a - b),
  'waves are listed in migration order',
)
assert.deepEqual(
  planBackfillWave(ZUZU_KOMODO_BACKFILL_WAVE).map((row) => row.gameKey),
  ['emperor-of-dust'],
)

// New Character entries: rows written from each game, public unless mature,
// created only when their slug is free, then linked by slug, name and owner.
const backfilledGameEntities = new Set(
  allTargets.flatMap((target) =>
    target.links.map((link) => `${link.gameKey}:${link.gameEntityKey}`),
  ),
)
const entrySlugs = new Set<string>()
for (const wave of GAME_CHARACTER_ENTRY_WAVES) {
  assert.deepEqual(
    validateGameCharacterEntryWave(wave),
    [],
    `${wave.key} valid`,
  )
  const migration = migrations.find((name) =>
    name.endsWith(gameCharacterEntriesMigrationSuffix(wave)),
  )
  assert.ok(migration, `${wave.key} entry wave has its migration`)
  assert.ok(
    migrations.indexOf(tableMigration!) < migrations.indexOf(migration!),
    `${wave.key} runs after the table migration`,
  )
  const sql = read(`prisma/migrations/${migration}/migration.sql`)
  assert.equal(
    sql,
    buildGameCharacterEntriesSql(wave),
    `${wave.key} migration matches the builder; regenerate with planGameAppearanceBackfill.ts --entries ${wave.key} --sql`,
  )
  assert.doesNotMatch(sql, /\b(DROP|ALTER|TRUNCATE|DELETE)\b|^\s*UPDATE\s/im)
  if (wave.key !== 'zuzu-cast-entries') {
    assert.equal(
      wave.visibility,
      'public-unless-mature',
      `${wave.key}: game characters are public unless mature`,
    )
  }
  for (const entry of wave.entries) {
    assert.ok(!entrySlugs.has(entry.slug), `${entry.slug} is in one wave only`)
    entrySlugs.add(entry.slug)
    assert.equal(
      entryIsPublic(wave, entry),
      wave.visibility === 'public-unless-mature' && !entry.isMature,
    )
    assert.ok(
      sql.includes(
        `WHERE NOT EXISTS (SELECT 1 FROM \`Character\` c WHERE c.\`slug\` = '${entry.slug}');`,
      ),
      `${entry.name} is created only when its slug is free`,
    )
    assert.ok(
      sql.includes(`WHERE r.\`slug\` = '${entry.slug}' AND r.\`name\` = `),
      `${entry.name} is linked by slug and name`,
    )
    if (entry.imagePath) {
      assert.ok(
        existsSync(join(root, 'public', entry.imagePath)),
        `${entry.name}: image ${entry.imagePath} exists`,
      )
    }
    for (const link of entry.links) {
      assert.ok(
        existsSync(join(root, link.evidence)),
        `${entry.name} in ${link.gameKey}: evidence ${link.evidence} exists`,
      )
      assert.ok(
        !backfilledGameEntities.has(`${link.gameKey}:${link.gameEntityKey}`),
        `${entry.name}: ${link.gameKey} ${link.gameEntityKey} is not already an existing row's link`,
      )
    }
  }
}
const publishedWaves = new Set<string>()
for (const step of GAME_CHARACTER_PUBLISH_STEPS) {
  const migration = migrations.find((name) =>
    name.endsWith(gameCharacterPublishMigrationSuffix(step)),
  )
  assert.ok(migration, `${step.key} publishing step has its migration`)
  const waveMigration = migrations.find((name) =>
    name.endsWith(
      gameCharacterEntriesMigrationSuffix(
        GAME_CHARACTER_ENTRY_WAVES.find((wave) => wave.key === step.waveKey)!,
      ),
    ),
  )
  assert.ok(
    migrations.indexOf(waveMigration!) < migrations.indexOf(migration!),
    `${step.key} runs after its wave`,
  )
  const sql = read(`prisma/migrations/${migration}/migration.sql`)
  assert.equal(
    sql,
    buildGameCharacterPublishSql(step),
    `${step.key} migration matches the builder; regenerate with planGameAppearanceBackfill.ts --publish ${step.key} --sql`,
  )
  assert.doesNotMatch(sql, /\b(DROP|ALTER|TRUNCATE|DELETE|INSERT)\b/i)
  assert.match(
    sql,
    /AND `userId` = 1 AND `isMature` = FALSE AND `isPublic` = FALSE;/,
    `${step.key} changes only the wave's own private, non-mature rows`,
  )
  publishedWaves.add(step.waveKey)
}
for (const wave of GAME_CHARACTER_ENTRY_WAVES) {
  if (wave.visibility === 'private') {
    assert.ok(
      publishedWaves.has(wave.key),
      `${wave.key} shipped private, so a publishing step makes it public`,
    )
  }
}
assert.equal(ZUZU_CAST_ENTRIES_WAVE.entries.length, 15)
assert.equal(ZUZU_CAST_ENTRIES_WAVE.ownerUserId, 1)

const schema = read('prisma/game-appearance.prisma')
assert.match(schema, /model GameAppearance \{/)
assert.match(schema, /@@unique\(\[entityType, entityId, gameKey, role\]\)/)

const grouped = groupGameAppearances([
  {
    id: 1,
    entityType: 'character',
    entityId: 110,
    gameKey: 'zuzu-showdown',
    role: 'fighter',
    gameEntityKey: 'zuzu',
    status: 'WIRED',
    source: 'BACKFILL',
    note: null,
    projectId: null,
    todoId: null,
  },
  {
    id: 2,
    entityType: 'character',
    entityId: 110,
    gameKey: 'zuzu-showdown',
    role: 'boss',
    gameEntityKey: null,
    status: 'CANON',
    source: 'CARD',
    note: null,
    projectId: null,
    todoId: null,
  },
  {
    id: 3,
    entityType: 'character',
    entityId: 110,
    gameKey: 'retired-game',
    role: 'hero',
    gameEntityKey: null,
    status: 'WIRED',
    source: 'CARD',
    note: null,
    projectId: null,
    todoId: null,
  },
])
assert.equal(grouped.length, 1, 'one card per game; unknown games drop out')
assert.equal(grouped[0]?.roles.length, 2)
assert.equal(grouped[0]?.status, 'CANON', 'a card shows its strongest status')

const cardBack = read('components/gallery/kr-card-back.vue')
assert.match(cardBack, /<kr-appears-in\s+:entity-type="entityType"/)
assert.match(read('components/facets/facet-profile.vue'), /<kr-appears-in/)
const strip = read('components/gallery/kr-appears-in.vue')
assert.match(strip, /useGameAppearanceStore/)
assert.doesNotMatch(strip, /\$fetch|localStorage/)

const getRoute = read('server/api/game-appearances/index.get.ts')
assert.match(getRoute, /canViewGameAppearanceSubject\(subject, viewer\)/)
assert.match(
  read('server/api/game-appearances/index.post.ts'),
  /requireAdminApiUser\(event\)/,
)
assert.match(
  read('server/api/game-appearances/[id].delete.ts'),
  /requireAdminApiUser\(event\)/,
)

console.log(
  `Game appearance contract passed: ${GAME_REGISTRY.length} games, ${zuzuPlan.length} Zuzu links, ${entrySlugs.size} new character entries`,
)
