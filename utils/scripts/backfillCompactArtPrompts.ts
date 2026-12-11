import 'dotenv/config'
import { PrismaClient } from '../../prisma/generated/prisma/client'
import { createDatabaseAdapter } from '../../server/utils/databaseAdapterConfig'
import { compactArtIdentityCandidate } from '../compactArtPrompt'

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const limit = Number(
  args.find((arg) => arg.startsWith('--limit='))?.slice(8) ?? 100,
)
const afterId = Number(
  args.find((arg) => arg.startsWith('--after-id='))?.slice(11) ?? 0,
)
if (
  args.some(
    (arg) =>
      arg !== '--apply' &&
      !arg.startsWith('--limit=') &&
      !arg.startsWith('--after-id='),
  ) ||
  !Number.isSafeInteger(limit) ||
  limit < 1 ||
  limit > 200 ||
  !Number.isSafeInteger(afterId) ||
  afterId < 0
) {
  throw new Error('Use --limit=1..200, --after-id=N, and optional --apply.')
}

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('DATABASE_URL is missing.')
const prisma = new PrismaClient({ adapter: createDatabaseAdapter(databaseUrl) })

async function main() {
  const rows = await prisma.character.findMany({
    where: {
      id: { gt: afterId },
      isActive: true,
      isPublic: true,
      isMature: false,
      compactArtPrompt: null,
    },
    select: {
      id: true,
      name: true,
      species: true,
      class: true,
      presentation: true,
    },
    orderBy: { id: 'asc' },
    take: limit,
  })
  let candidates = 0
  let updated = 0
  for (const row of rows) {
    const compactArtPrompt = compactArtIdentityCandidate(row.name, [
      row.species,
      row.class,
      row.presentation,
    ])
    if (!compactArtPrompt) continue
    candidates++
    if (!apply) continue
    const result = await prisma.character.updateMany({
      where: {
        id: row.id,
        isActive: true,
        isPublic: true,
        isMature: false,
        compactArtPrompt: null,
        name: row.name,
        species: row.species,
        class: row.class,
        presentation: row.presentation,
      },
      data: { compactArtPrompt },
    })
    updated += result.count
  }
  console.log({
    mode: apply ? 'apply' : 'dry-run',
    model: 'Character',
    scanned: rows.length,
    candidates,
    updated,
    nextAfterId: rows.at(-1)?.id ?? null,
  })
}

main()
  .catch(() => {
    console.error('Compact art prompt backfill failed.')
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
