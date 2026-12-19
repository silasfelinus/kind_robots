// /utils/scripts/lib/seedPrisma.ts
// One Prisma client factory for standalone seed scripts.
import { PrismaClient } from '../../../prisma/generated/prisma/client'
import { createDatabaseAdapter } from '../../../server/utils/databaseAdapterConfig'

export function createSeedPrismaClient(): PrismaClient {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) throw new Error('DATABASE_URL is missing')
  return new PrismaClient({ adapter: createDatabaseAdapter(databaseUrl) })
}
