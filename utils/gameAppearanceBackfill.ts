// /utils/gameAppearanceBackfill.ts
//
// Declarative backfill waves for GameAppearance: which existing resource rows
// appear in which Play games, read from each game's own cast code.
//
// A wave is data, not a script that writes. buildGameAppearanceBackfillSql()
// turns it into the INSERT ... SELECT statements a Prisma migration carries,
// so the links land on the same unattended path every schema change takes
// (scripts/deploy-unraid.sh runs `prisma migrate deploy`). Each statement:
// - matches a resource only by its verified id AND its slug or a known name,
//   so a database whose ids mean something else inserts nothing;
// - resolves the game's Project row through Project.conductorSlug, leaving
//   projectId null when that row is missing;
// - never updates or deletes, and is a no-op on a link that already exists.
//
// verifyGameAppearanceBackfill.test.ts pins the migration file to this
// builder's output, every gameKey and role to utils/gameRegistry.ts, and the
// Zuzu ids to Conductor's worlds/zuzu/catalog.json record.
//
// Wave 1 (Zuzu): the ten canon Characters the Zuzu reconcile created or
// patched on 2026-10-14 (plan 7b957871c11621e5; ids in Conductor
// worlds/zuzu/catalog.json runtime_model_discovery), linked to every Play game
// whose cast code includes them. Evidence paths are the game files.
import {
  findGame,
  isGameRole,
  type GameAppearanceEntityType,
  type GameAppearanceStatusValue,
} from './gameRegistry'

export type BackfillLink = {
  gameKey: string
  role: string
  gameEntityKey: string
  evidence: string
  note?: string
}

export type BackfillTarget = {
  entityType: GameAppearanceEntityType
  id: number
  slug: string
  names: string[]
  label: string
  links: BackfillLink[]
}

export type BackfillWave = {
  key: string
  title: string
  status: GameAppearanceStatusValue
  targets: BackfillTarget[]
}

export const ZUZU_BACKFILL_WAVE: BackfillWave = {
  key: 'zuzu',
  title: 'Zuzu canon cast across the Play games',
  status: 'WIRED',
  targets: [
    {
      entityType: 'character',
      id: 110,
      slug: 'zuzu-koala-assassin',
      names: ['Zuzu'],
      label: 'Zuzu',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'zuzu',
          evidence: 'utils/zuzuShowdown/fighters/zuzu.ts',
        },
        {
          gameKey: 'zuzu-ghost-trail',
          role: 'hero',
          gameEntityKey: 'zuzu',
          evidence: 'utils/arcade/ghostTrail/heroArt.ts',
        },
        {
          gameKey: 'zuzu-gamebook',
          role: 'hero',
          gameEntityKey: 'zuzu',
          evidence: 'utils/zuzuGamebook/types.ts',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'zuzu',
          evidence: 'utils/shiftingLands/characters.ts',
        },
        {
          gameKey: 'zuzu-pinball',
          role: 'table-hero',
          gameEntityKey: 'zuzu-last-bell',
          evidence: 'utils/arcade/pinball/tables/zuzuLastBell/rules.ts',
        },
        {
          gameKey: 'emperor-of-dust',
          role: 'cameo',
          gameEntityKey: 'kiyo-zuzu',
          evidence: 'utils/emperorOfDust/fortress/onboarding.ts',
          note: 'Appears as a small child, the son of the follower Kiyo.',
        },
        {
          gameKey: 'comet-city-academy',
          role: 'student',
          gameEntityKey: 'alien-discipline',
          evidence: 'utils/cometAcademy/identityArcs.json',
          note: 'One of the 48 student identities.',
        },
        {
          gameKey: 'superfamous',
          role: 'hero',
          gameEntityKey: 'alien-discipline',
          evidence: 'utils/superfamous/biographies.json',
        },
        {
          gameKey: 'slime-city',
          role: 'mercenary',
          gameEntityKey: 'm1-merc-zuzu-koala-assassin',
          evidence: 'utils/slimeCity/mythicCards.ts',
          note: 'Mythic mercenary card.',
        },
      ],
    },
    {
      entityType: 'character',
      id: 209,
      slug: 'coyote-vagrant',
      names: ['Coyote Vagrant', 'The Crossroads Coyote'],
      label: 'Coyote Vagrant',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'coyote-vagrant',
          evidence: 'utils/zuzuShowdown/fighters/coyote.ts',
        },
        {
          gameKey: 'zuzu-gamebook',
          role: 'npc',
          gameEntityKey: 'coyote',
          evidence: 'utils/zuzuGamebook/cast.ts',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'coyote',
          evidence: 'utils/shiftingLands/characters.ts',
        },
        {
          gameKey: 'zuzu-pinball',
          role: 'mode',
          gameEntityKey: 'watering-hole',
          evidence: 'utils/arcade/pinball/tables/zuzuLastBell/wateringHole.ts',
        },
      ],
    },
    {
      entityType: 'character',
      id: 3374,
      slug: 'fennec-sister',
      names: ['The Fennec Sister'],
      label: 'The Fennec Sister',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'the-siblings',
          evidence: 'utils/zuzuShowdown/fighters/siblings.ts',
          note: 'Fights as one fighter with her little brother.',
        },
        {
          gameKey: 'zuzu-gamebook',
          role: 'companion',
          gameEntityKey: 'ling',
          evidence: 'utils/zuzuGamebook/cast.ts',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'fennec-siblings',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      entityType: 'character',
      id: 3375,
      slug: 'fennec-toddler',
      names: ['The Fennec Toddler'],
      label: 'The Fennec Toddler',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'the-siblings',
          evidence: 'utils/zuzuShowdown/fighters/siblings.ts',
          note: 'Fights as one fighter with his big sister.',
        },
        {
          gameKey: 'zuzu-gamebook',
          role: 'companion',
          gameEntityKey: 'bao',
          evidence: 'utils/zuzuGamebook/cast.ts',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'fennec-siblings',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      entityType: 'character',
      id: 3376,
      slug: 'mission-abbess',
      names: ['The Abbess'],
      label: 'The Abbess',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'the-abbess',
          evidence: 'utils/zuzuShowdown/fighters/abbess.ts',
        },
        {
          gameKey: 'zuzu-ghost-trail',
          role: 'boss',
          gameEntityKey: 'abbess',
          evidence: 'utils/arcade/ghostTrail/bosses/abbess.ts',
          note: 'Final boss.',
        },
        {
          gameKey: 'zuzu-gamebook',
          role: 'boss',
          gameEntityKey: 'abbess',
          evidence: 'utils/zuzuGamebook/cast.ts',
          note: 'Final boss.',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'boss',
          gameEntityKey: 'abbess',
          evidence: 'utils/shiftingLands/homestead.ts',
        },
        {
          gameKey: 'emperor-of-dust',
          role: 'npc',
          gameEntityKey: 'the-abbess',
          evidence: 'utils/emperorOfDust/fortress/npcs.ts',
          note: 'Prequel years, leading the abbey faction.',
        },
      ],
    },
    {
      entityType: 'character',
      id: 3377,
      slug: 'river-croc',
      names: ['River Croc'],
      label: 'River Croc',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'river-croc',
          evidence: 'utils/zuzuShowdown/fighters/river-croc.ts',
        },
        {
          gameKey: 'zuzu-ghost-trail',
          role: 'npc',
          gameEntityKey: 'river-croc',
          evidence: 'utils/arcade/ghostTrail/world.ts',
          note: 'Ferries Zuzu across the river.',
        },
        {
          gameKey: 'zuzu-gamebook',
          role: 'boss',
          gameEntityKey: 'crocodile',
          evidence: 'utils/zuzuGamebook/book.ts',
        },
        {
          gameKey: 'zuzu-pinball',
          role: 'toy',
          gameEntityKey: 'river-croc',
          evidence: 'utils/arcade/pinball/tables/zuzuLastBell/croc.ts',
        },
      ],
    },
    {
      entityType: 'character',
      id: 3378,
      slug: 'storm-crow',
      names: ['Storm Crow'],
      label: 'Storm Crow',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'storm-crow',
          evidence: 'utils/zuzuShowdown/fighters/storm-crow.ts',
        },
      ],
    },
    {
      entityType: 'character',
      id: 3379,
      slug: 'hyena-matriarch',
      names: ['Hyena Matriarch'],
      label: 'Hyena Matriarch',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'hyena-matriarch',
          evidence: 'utils/zuzuShowdown/fighters/hyena-matriarch.ts',
        },
      ],
    },
    {
      entityType: 'character',
      id: 3380,
      slug: 'old-komodo',
      names: ['Old Komodo'],
      label: 'Old Komodo',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'old-komodo',
          evidence: 'utils/zuzuShowdown/fighters/old-komodo.ts',
        },
      ],
    },
    {
      entityType: 'character',
      id: 3381,
      slug: 'jeffery-mittens',
      names: ['Jeffery Mittens'],
      label: 'Jeffery Mittens',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'jeffery-mittens',
          evidence: 'utils/zuzuShowdown/fighters/jeffery-mittens.ts',
        },
        {
          gameKey: 'zuzu-gamebook',
          role: 'mini-boss',
          gameEntityKey: 'looter',
          evidence: 'utils/zuzuGamebook/acts/act2.ts',
          note: 'The barefoot boy of Act II.',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'jeffery-mittens',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
  ],
}

// Wave 2 (Zuzu follow-up): Silas, 2026-12-12: "I know old/young Komodo has
// an entry." Old Komodo (#3380) is one Character for both ages, so Emperor of
// Dust's Young Komodo, the prequel-era court figure, links to the same row.
// A wave that has shipped as a migration is never edited; new links for the
// same resources go in a new wave and a new migration.
export const ZUZU_KOMODO_BACKFILL_WAVE: BackfillWave = {
  key: 'zuzu-komodo',
  title: 'Old Komodo as Young Komodo in Emperor of Dust',
  status: 'WIRED',
  targets: [
    {
      entityType: 'character',
      id: 3380,
      slug: 'old-komodo',
      names: ['Old Komodo'],
      label: 'Old Komodo',
      links: [
        {
          gameKey: 'emperor-of-dust',
          role: 'npc',
          gameEntityKey: 'young-komodo',
          evidence: 'utils/emperorOfDust/fortress/npcs.ts',
          note: 'Appears as Young Komodo, the court figure of the prequel years.',
        },
      ],
    },
  ],
}

export const GAME_APPEARANCE_BACKFILL_WAVES: readonly BackfillWave[] = [
  ZUZU_BACKFILL_WAVE,
  ZUZU_KOMODO_BACKFILL_WAVE,
]

export function backfillMigrationSuffix(wave: BackfillWave): string {
  return `_game_appearances_${wave.key.replace(/-/g, '_')}_backfill`
}

export function findDuplicateBackfillLinks(
  waves: readonly BackfillWave[],
): string[] {
  const seen = new Map<string, string>()
  const duplicates: string[] = []
  for (const wave of waves) {
    for (const target of wave.targets) {
      for (const link of target.links) {
        const identity = `${target.entityType}:${target.id}:${link.gameKey}:${link.role}`
        const earlier = seen.get(identity)
        if (earlier)
          duplicates.push(`${identity} in ${earlier} and ${wave.key}`)
        else seen.set(identity, wave.key)
      }
    }
  }
  return duplicates
}

const ENTITY_TABLES: Record<GameAppearanceEntityType, string> = {
  character: 'Character',
  reward: 'Reward',
  dream: 'Dream',
  facet: 'Facet',
  scenario: 'Scenario',
  monster: 'Monster',
}

const ENTITY_NAME_COLUMNS: Record<GameAppearanceEntityType, string> = {
  character: 'name',
  reward: 'name',
  dream: 'title',
  facet: 'title',
  scenario: 'title',
  monster: 'name',
}

export function validateBackfillWave(wave: BackfillWave): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  for (const target of wave.targets) {
    if (!Number.isSafeInteger(target.id) || target.id <= 0) {
      problems.push(`${target.label}: id must be a positive integer`)
    }
    if (!target.slug && !target.names.length) {
      problems.push(`${target.label}: needs a slug or a name to match`)
    }
    for (const link of target.links) {
      const identity = `${target.entityType}:${target.id}:${link.gameKey}:${link.role}`
      if (seen.has(identity)) problems.push(`duplicate link ${identity}`)
      seen.add(identity)
      if (!findGame(link.gameKey)) {
        problems.push(`${target.label}: unknown game ${link.gameKey}`)
        continue
      }
      if (!isGameRole(link.gameKey, link.role)) {
        problems.push(
          `${target.label}: ${link.gameKey} has no role ${link.role}`,
        )
      }
    }
  }
  return problems
}

export function sqlString(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`
}

function linkRow(link: BackfillLink): string {
  const game = findGame(link.gameKey)
  if (!game) throw new Error(`unknown game ${link.gameKey}`)
  const note = link.note ? sqlString(link.note) : 'CAST(NULL AS CHAR(512))'
  return [
    `${sqlString(link.gameKey)} AS gameKey`,
    `${sqlString(link.role)} AS role`,
    `${sqlString(link.gameEntityKey)} AS gameEntityKey`,
    `${note} AS note`,
    `${sqlString(game.conductorSlug)} AS conductorSlug`,
  ].join(', ')
}

export function buildTargetSql(
  wave: BackfillWave,
  target: BackfillTarget,
): string {
  const table = ENTITY_TABLES[target.entityType]
  const nameColumn = ENTITY_NAME_COLUMNS[target.entityType]
  const matchers = [
    ...(target.slug ? [`r.\`slug\` = ${sqlString(target.slug)}`] : []),
    ...(target.names.length
      ? [`r.\`${nameColumn}\` IN (${target.names.map(sqlString).join(', ')})`]
      : []),
  ]
  const rows = target.links
    .map((link) => `  SELECT ${linkRow(link)}`)
    .join('\n  UNION ALL\n')
  return [
    `-- ${target.label}: ${target.links.length} game${target.links.length === 1 ? '' : 's'}`,
    'INSERT INTO `GameAppearance`',
    '  (`entityType`, `entityId`, `gameKey`, `role`, `gameEntityKey`, `status`, `source`, `note`, `projectId`, `updatedAt`)',
    `SELECT ${sqlString(target.entityType)}, r.\`id\`, l.gameKey, l.role, l.gameEntityKey, ${sqlString(wave.status)}, 'BACKFILL', l.note, p.\`id\`, CURRENT_TIMESTAMP(3)`,
    `FROM \`${table}\` r`,
    'JOIN (',
    rows,
    ') l',
    'LEFT JOIN `Project` p ON p.`conductorSlug` = l.conductorSlug',
    `WHERE r.\`id\` = ${target.id} AND (${matchers.join(' OR ')})`,
    'ON DUPLICATE KEY UPDATE `GameAppearance`.`id` = `GameAppearance`.`id`;',
  ].join('\n')
}

export function buildGameAppearanceBackfillSql(wave: BackfillWave): string {
  const problems = validateBackfillWave(wave)
  if (problems.length) {
    throw new Error(
      `Backfill wave ${wave.key} is invalid:\n${problems.join('\n')}`,
    )
  }
  const header = [
    `-- GameAppearance backfill wave: ${wave.key} (${wave.title}).`,
    '-- Generated by utils/gameAppearanceBackfill.ts; regenerate with',
    `-- npx tsx utils/scripts/planGameAppearanceBackfill.ts --wave ${wave.key} --sql`,
    '-- Each statement matches a resource by verified id AND slug or name,',
    '-- inserts only, and leaves an existing link untouched.',
  ].join('\n')
  return `${header}\n\n${wave.targets.map((target) => buildTargetSql(wave, target)).join('\n\n')}\n`
}

export type BackfillPlanRow = {
  label: string
  entityType: GameAppearanceEntityType
  id: number
  gameKey: string
  gameTitle: string
  role: string
  gameEntityKey: string
}

export function planBackfillWave(wave: BackfillWave): BackfillPlanRow[] {
  return wave.targets.flatMap((target) =>
    target.links.map((link) => ({
      label: target.label,
      entityType: target.entityType,
      id: target.id,
      gameKey: link.gameKey,
      gameTitle: findGame(link.gameKey)?.shortTitle ?? link.gameKey,
      role: link.role,
      gameEntityKey: link.gameEntityKey,
    })),
  )
}
