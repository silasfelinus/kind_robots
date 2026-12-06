import { createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import {
  emptySandboxMeatLedger,
  settleSandboxMeat,
  type SandboxMeatEntry,
  type VerifiedSandboxReceipt,
} from '../../server/utils/slimeCitySandboxMeat'

interface SandboxWallet {
  balance: number
  refundDebt: number
}

export function openSandboxMeatDatabase(filename: string, enabled = false) {
  if (!enabled || process.env.NODE_ENV === 'production') {
    throw new Error('Sandbox database is disabled')
  }

  const db = new DatabaseSync(filename)
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS sandbox_receipt (
      provider TEXT NOT NULL,
      transactionId TEXT NOT NULL,
      accountId INTEGER NOT NULL,
      sku TEXT NOT NULL,
      meat INTEGER NOT NULL CHECK (meat > 0),
      status TEXT NOT NULL CHECK (status IN ('credited', 'revoked')),
      PRIMARY KEY (provider, transactionId)
    );
    CREATE TABLE IF NOT EXISTS sandbox_wallet (
      accountId INTEGER PRIMARY KEY,
      balance INTEGER NOT NULL CHECK (balance >= 0),
      refundDebt INTEGER NOT NULL CHECK (refundDebt >= 0)
    );
  `)

  function wallet(accountId: number): SandboxWallet {
    const row = db
      .prepare(
        'SELECT balance, refundDebt FROM sandbox_wallet WHERE accountId = ?',
      )
      .get(accountId)
    return row
      ? { balance: Number(row.balance), refundDebt: Number(row.refundDebt) }
      : { balance: 0, refundDebt: 0 }
  }

  function settle(receipt: VerifiedSandboxReceipt, accountId: number) {
    // Validate before hashing or opening a write transaction. The caller still
    // must obtain the receipt from a trusted provider verifier, not a client.
    settleSandboxMeat(emptySandboxMeatLedger(), receipt, accountId, true)
    const transactionId = createHash('sha256')
      .update(receipt.transactionId)
      .digest('hex')
    const normalized = { ...receipt, transactionId }

    db.exec('BEGIN IMMEDIATE')
    try {
      const existing = db
        .prepare(
          'SELECT * FROM sandbox_receipt WHERE provider = ? AND transactionId = ?',
        )
        .get(receipt.provider, transactionId) as unknown as
        SandboxMeatEntry | undefined
      const before = wallet(accountId)
      const ledger = {
        entries: existing ? [existing] : [],
        balances: { [accountId]: before.balance },
        refundDebt: { [accountId]: before.refundDebt },
      }
      const next = settleSandboxMeat(ledger, normalized, accountId, true)
      if (next !== ledger) {
        const entry = next.entries[0]!
        db.prepare(
          `
          INSERT INTO sandbox_receipt
            (provider, transactionId, accountId, sku, meat, status)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(provider, transactionId) DO UPDATE SET status = excluded.status
        `,
        ).run(
          entry.provider,
          entry.transactionId,
          entry.accountId,
          entry.sku,
          entry.meat,
          entry.status,
        )
        db.prepare(
          `
          INSERT INTO sandbox_wallet (accountId, balance, refundDebt)
          VALUES (?, ?, ?)
          ON CONFLICT(accountId) DO UPDATE SET
            balance = excluded.balance, refundDebt = excluded.refundDebt
        `,
        ).run(
          accountId,
          next.balances[accountId] ?? 0,
          next.refundDebt[accountId] ?? 0,
        )
      }
      const result = wallet(accountId)
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  return { wallet, settle, close: () => db.close() }
}
