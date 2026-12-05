// scripts/seed_achievements.ts
//
// Idempotent seed for the site achievement catalog ("jellybeans"). It upserts
// every entry in training/achievementData.ts, plus the three achievements of
// every game (utils/achievements/gameAchievements.ts), into the Achievement
// table keyed on `triggerCode` (which is @unique), so re-running never creates
// duplicates and always brings existing rows in sync with the catalog.
//
// Running without --write validates and previews the seed without touching the
// database. It NEVER creates ArtImage rows. It sets artImageId only from a
// curated keeper the catalog names (curatedArtFor) on a row with no art yet;
// all other raster art is backfilled by scripts/generate_achievement_art.ts.
//
// Usage:
//   npx tsx scripts/seed_achievements.ts            # dry run (default)
//   npx tsx scripts/seed_achievements.ts --write    # apply

import 'dotenv/config'
import { fileURLToPath } from 'node:url'
import type { PrismaClient } from '../prisma/generated/prisma/client'
import {
  createScriptPrismaClient,
  withDatabaseRetry,
} from './lib/databaseRetry'
import { achievementData } from '../training/achievementData'
import {
  gameAchievementCatalogRows,
  type AchievementCatalogEntry,
} from '../utils/achievements/gameAchievements'

const LEGACY_TRIGGER_ALIASES: Record<string, string[]> = {
  'first-character': ['fate'],
  'achievement-tour': ['test'],
  'storybook-open': ['weirdlandia'],
}

// Rows adopted through an alias above whose meaning changed: the old badge art
// no longer fits, so it is cleared and the art queue draws a new one.
const REPAINT_ON_ADOPTION = new Set(['storybook-open'])

// Achievements whose feature is gone. They are hidden from the catalog, but
// their rows and everyone's earned records are kept.
// monstress-convention-ending-reckless: MONSTRIQUE retired its only losing
// ending (no fail states, Silas 2026-11-28); earned records stay.
// slime-city-*: JOURNEY is closed for now (Silas 2026-11-29 PT); its
// achievements are shelved in catalog/main/slime-city.ts, not deleted.
const DEACTIVATED_TRIGGER_CODES = [
  'butterfly-swarm',
  'first-prompt',
  'monstress-convention-ending-reckless',
  'slime-city-chapter-won',
  'slime-city-district-champion',
  'slime-city-campaign-catgirls',
  'slime-city-campaign-bloodfairies',
  'slime-city-campaign-ironjaw',
  'slime-city-campaign-riot',
  'slime-city-campaign-undertow',
  'slime-city-campaign-exchange',
  'slime-city-conviction-triumph',
  'slime-city-cunning-compromise',
  'slime-city-all-crews',
  'slime-city-city-finale',
] as const

const RETIRED_TRIGGER_CODES = [
  'pitchmaster',
  'Artist',
  'matchmaker',
  'button',
  'milestone',
] as const

type CatalogAchievement =
  (typeof achievementData)[number] | AchievementCatalogEntry

export function fullCatalog(): CatalogAchievement[] {
  return [...achievementData, ...gameAchievementCatalogRows()]
}

// The descriptive fields owned by the catalog. Generated `imagePath` and
// `artImageId` are deliberately omitted so a reconciliation never erases art.
function toUpsertData(achievement: CatalogAchievement) {
  return {
    label: achievement.label,
    message: achievement.message,
    icon: achievement.icon,
    karma: achievement.karma ?? 0,
    pageHint: achievement.pageHint,
    subtleHint: achievement.subtleHint,
    tooltip: achievement.tooltip,
    isActive: achievement.isActive ?? false,
    isRepeatable: achievement.isRepeatable ?? false,
    artPrompt: achievement.artPrompt,
  }
}

// A curated keeper the catalog names (see GameAchievementDef.artImageId). It
// fills only a row with no art, so a reconciliation never replaces a badge.
export function curatedArtFor(
  achievement: CatalogAchievement,
  existing?: { imagePath: string | null; artImageId: number | null } | null,
): { imagePath: string; artImageId: number } | Record<string, never> {
  const keeper =
    'artImageId' in achievement ? achievement.artImageId : undefined
  if (!keeper || existing?.imagePath || existing?.artImageId) return {}
  return { imagePath: `/api/art/images/${keeper}/file`, artImageId: keeper }
}

export function validateCatalog(): void {
  const codes = fullCatalog().map((a) => a.triggerCode)
  if (codes.some((code) => !code)) {
    throw new Error('Every achievement must have a triggerCode')
  }
  if (new Set(codes).size !== codes.length) {
    throw new Error('Duplicate triggerCodes in achievementData')
  }
}

export async function upsertAchievement(
  prisma: PrismaClient,
  achievement: CatalogAchievement,
): Promise<void> {
  const triggerCode = achievement.triggerCode as string
  const data = toUpsertData(achievement)
  const existing = await prisma.achievement.findUnique({
    where: { triggerCode },
  })

  if (existing) {
    await prisma.achievement.update({
      where: { id: existing.id },
      data: { ...data, ...curatedArtFor(achievement, existing) },
    })
    return
  }

  const legacyCodes = LEGACY_TRIGGER_ALIASES[triggerCode] ?? []
  const legacy = legacyCodes.length
    ? await prisma.achievement.findFirst({
        where: { triggerCode: { in: legacyCodes } },
      })
    : null

  if (legacy) {
    const repaint = REPAINT_ON_ADOPTION.has(triggerCode)
      ? { imagePath: null, artImageId: null }
      : {}
    await prisma.achievement.update({
      where: { id: legacy.id },
      data: { ...data, ...repaint, triggerCode },
    })
    return
  }

  await prisma.achievement.create({
    data: { ...data, ...curatedArtFor(achievement), triggerCode },
  })
}

export async function deleteRetiredAchievements(
  prisma: PrismaClient,
): Promise<number> {
  const retired = await prisma.achievement.findMany({
    where: { triggerCode: { in: [...RETIRED_TRIGGER_CODES] } },
    select: { id: true, triggerCode: true },
  })
  const retiredIds = retired.map((achievement) => achievement.id)
  if (!retiredIds.length) return 0

  const records = await prisma.achievementRecord.findMany({
    where: { achievementId: { in: retiredIds } },
    select: { id: true },
  })
  const recordIds = records.map((record) => record.id)

  if (recordIds.length) {
    await prisma.lifeAchievementUnlock.updateMany({
      where: { achievementRecordId: { in: recordIds } },
      data: { achievementRecordId: null },
    })
    await prisma.achievementRecord.deleteMany({
      where: { id: { in: recordIds } },
    })
  }

  await prisma.lifeAchievement.updateMany({
    where: { achievementId: { in: retiredIds } },
    data: { achievementId: null },
  })
  await prisma.lifeEnding.updateMany({
    where: { achievementId: { in: retiredIds } },
    data: { achievementId: null },
  })

  const deleted = await prisma.achievement.deleteMany({
    where: { id: { in: retiredIds } },
  })
  console.log(
    `  deleted ${deleted.count} retired achievement(s) and ${records.length} alpha award record(s): ${retired
      .map((achievement) => achievement.triggerCode)
      .join(', ')}`,
  )
  return deleted.count
}

export async function deactivateRetiredFeatures(
  prisma: PrismaClient,
): Promise<number> {
  const result = await prisma.achievement.updateMany({
    where: {
      triggerCode: { in: [...DEACTIVATED_TRIGGER_CODES] },
      isActive: true,
    },
    data: { isActive: false },
  })
  if (result.count) {
    console.log(
      `  deactivated ${result.count} achievement(s) whose feature is gone; earned records kept`,
    )
  }
  return result.count
}

// Codes the catalog says are live but the database cannot serve as live rows:
// rewardAchievementByCode cannot award them, so the seed must not pass.
export async function missingCatalogCodes(
  prisma: PrismaClient,
  catalog: CatalogAchievement[],
): Promise<string[]> {
  const live = catalog
    .filter((achievement) => achievement.isActive ?? false)
    .map((achievement) => achievement.triggerCode as string)
  const rows = await prisma.achievement.findMany({
    where: { triggerCode: { in: live }, isActive: true },
    select: { triggerCode: true },
  })
  const stored = new Set(rows.map((row) => row.triggerCode))
  return live.filter((code) => !stored.has(code))
}

async function main() {
  const WRITE = process.argv.includes('--write')

  validateCatalog()
  const catalog = fullCatalog()
  console.log(`Parsed ${catalog.length} achievements from the catalog.`)

  // A dry run only validates the catalog, so it never needs a database.
  if (!WRITE) {
    console.log(
      `[dry run] Catalog is valid. Would upsert ${catalog.length} achievements by triggerCode. Re-run with --write to apply.`,
    )
    return
  }

  await withDatabaseRetry('achievement catalog reconciliation', async () => {
    const prisma = createScriptPrismaClient()
    try {
      const before = await prisma.achievement.count()
      const activeBefore = await prisma.achievement.count({
        where: { isActive: true },
      })
      console.log(
        `Existing achievements in DB: ${before} total, ${activeBefore} active`,
      )

      let done = 0
      for (const achievement of catalog) {
        await upsertAchievement(prisma, achievement)
        done += 1
        console.log(`  ...${done}/${catalog.length} ${achievement.triggerCode}`)
      }

      await deleteRetiredAchievements(prisma)
      await deactivateRetiredFeatures(prisma)

      const after = await prisma.achievement.count()
      const activeAfter = await prisma.achievement.count({
        where: { isActive: true },
      })
      console.log(
        `Done. Totals now: ${after} stored, ${activeAfter} active achievements.`,
      )

      const missing = await missingCatalogCodes(prisma, catalog)
      if (missing.length) {
        throw new Error(
          `Seed self-check failed: ${missing.length} catalog code(s) have no active row after --write: ${missing.join(', ')}`,
        )
      }
      console.log(
        `Self-check passed: every active catalog code has an active row.`,
      )
    } finally {
      await prisma.$disconnect()
    }
  })
}

// Run the CLI only when executed directly, not when imported.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
