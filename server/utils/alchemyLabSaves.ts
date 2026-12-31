// One laboratory per account, read and written by the browser and the Holodeck.
// A device sends what it has and gets everything back. Saves are merged, never
// replaced, so no device has to be told that another one was first.
import {
  type AccountSaveTable,
  readAccountSave,
  writeAccountSave,
} from './gameSaves'
import {
  covers,
  freshProgress,
  type LabProgress,
  mergeProgress,
  readProgress,
} from '../../utils/alchemyLab'

export const ALCHEMY_LAB_SLUG = 'alchemy-lab'
const ATTEMPTS = 5

export type AccountLab = { progress: LabProgress; revision: number | null }

function parsed(payload: string, now: number): LabProgress {
  try {
    return readProgress(JSON.parse(payload), now)
  } catch {
    return freshProgress()
  }
}

export async function readLab(
  table: AccountSaveTable,
  userId: number,
  now = Date.now(),
): Promise<AccountLab> {
  const row = await readAccountSave(table, userId, ALCHEMY_LAB_SLUG)
  return row
    ? { progress: parsed(row.payload, now), revision: row.revision }
    : { progress: freshProgress(), revision: null }
}

/** Null when other devices kept writing in between, five times in a row. */
export async function joinLab(
  table: AccountSaveTable,
  userId: number,
  incoming: unknown,
  now = Date.now(),
): Promise<AccountLab | null> {
  const mine = readProgress(incoming, now)
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const account = await readLab(table, userId, now)
    if (account.revision !== null && covers(account.progress, mine))
      return account
    const progress = mergeProgress(account.progress, mine)
    const written = await writeAccountSave(
      table,
      userId,
      ALCHEMY_LAB_SLUG,
      JSON.stringify(progress),
      account.revision,
    )
    if (written.ok) return { progress, revision: written.revision }
  }
  return null
}
