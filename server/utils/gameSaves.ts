// Shared compare-and-swap for account saves kept in ArcadeCabinetSave.
//
// The shared /api/game-saves/[game] routes and the older per-game account-save
// routes (Ruler Is Hooked, Deepheart, Crystal Street, Tarot, MONSTRIQUE,
// Bespoke Abode) all write through these helpers. Zuzu Gamebook keeps its own
// table and is the one route that does not.
//
// The delegate is passed in so the rules can be tested without a database.

export type AccountSaveRow = {
  payload: string
  revision: number
  updatedAt: Date
}

/** The slice of `prisma.arcadeCabinetSave` these helpers use. */
export type AccountSaveTable = {
  findUnique(args: {
    where: { userId_gameSlug: { userId: number; gameSlug: string } }
    select: { payload: true; revision: true; updatedAt: true }
  }): Promise<AccountSaveRow | null>
  create(args: {
    data: { userId: number; gameSlug: string; payload: string }
  }): Promise<unknown>
  updateMany(args: {
    where: { userId: number; gameSlug: string; revision: number }
    data: { payload: string; revision: { increment: number } }
  }): Promise<{ count: number }>
}

export type AccountSaveWrite =
  { ok: true; revision: number } | { ok: false; reason: 'conflict' }

/** `null` creates the row; a number must match the stored revision. */
export const isExpectedRevision = (value: unknown): value is number | null =>
  value === null || (Number.isSafeInteger(value) && (value as number) >= 0)

export function readAccountSave(
  table: AccountSaveTable,
  userId: number,
  gameSlug: string,
): Promise<AccountSaveRow | null> {
  return table.findUnique({
    where: { userId_gameSlug: { userId, gameSlug } },
    select: { payload: true, revision: true, updatedAt: true },
  })
}

/**
 * Writes only when the caller has seen the stored revision. A second device
 * that saved first makes this a conflict, never an overwrite.
 */
export async function writeAccountSave(
  table: AccountSaveTable,
  userId: number,
  gameSlug: string,
  payload: string,
  expectedRevision: number | null,
): Promise<AccountSaveWrite> {
  if (expectedRevision === null) {
    try {
      await table.create({ data: { userId, gameSlug, payload } })
    } catch (error) {
      // P2002: the row already exists, so another device created it first.
      if ((error as { code?: string })?.code === 'P2002')
        return { ok: false, reason: 'conflict' }
      throw error
    }
    return { ok: true, revision: 0 }
  }
  const result = await table.updateMany({
    where: { userId, gameSlug, revision: expectedRevision },
    data: { payload, revision: { increment: 1 } },
  })
  return result.count === 1
    ? { ok: true, revision: expectedRevision + 1 }
    : { ok: false, reason: 'conflict' }
}
