# Slime City sandbox Meat purchase foundation

One pack costs 100 Meat (three cards); ordinary CPU win/draw/loss rewards are 45/15/10, with ten paid battles per day. Full Tower victory normally pays 150. Existing pack access still requires five wins. The version-one draft catalog proposes 100, 600, 1300, 2800 and 6000 Meat (1, 6, 13, 28 and 60 packs), respectively; prices are illustrative only, not registered store products. Providers must supply actual localized prices; SKU mappings need confirmation before registration.

The isolated sandbox reducer tests a trusted-receipt settlement contract, not a production payment endpoint. A provider verifier must independently validate environment, signed purchase, account association and product before invoking a future durable adapter. A unique provider/environment/transaction constraint and atomic ledger plus wallet write are mandatory; a read-before-write check alone is not sufficient. No production schema, API or wallet is changed here. The reducer is a fixture for idempotency, account and SKU mismatches, pending receipts, out-of-order revocations and sandbox-only refund debt.

Legacy restoreEarned takes the maximum of lifetime earned Meat and wallet balance. The explicit earned-separate accounting marker now preserves authoritative earned Meat independently of balance; unmarked historic saves retain the old restoration behavior. No current account is stamped by this change. Before real fulfillment, atomically stamp the marker using the restored pre-purchase earned value, verify every wallet writer preserves it, and define paid-vs-earned spend attribution. Refund policy must never silently remove earned Meat or collected cards; sandbox debt is a proposed reconciliation mechanism, not approved live policy. Do not connect this reducer to the live wallet or expose it to a client.

The test-only SQLite adapter in `utils/scripts/slimeCitySandboxDatabase.ts` persists hashed provider transaction identities and account balances in one `BEGIN IMMEDIATE` transaction, with a unique receipt key and separate sandbox debt. It is disabled unless explicitly enabled, rejects production mode, and has no HTTP route or production database integration. Contract tests cover two independent connections, restart, a failed wallet write rolling back the receipt, retries and revocations. This is executable sandbox evidence, not the future MariaDB adapter. The latter needs a separately reviewed additive schema proposal and provider verification, with environment namespace in the unique key, consistent locking/CAS with existing `SlimeCityAccount` writers, paid-vs-earned spend/refund attribution, and a production activation gate.

## Proposed additive schema (not applied)

This is the reviewed proposal for the future MariaDB adapter. It is deliberately absent from `prisma/schema.prisma` and `prisma/migrations/`, because adding it there would ship a production migration on the next deploy. Applying it is an owner gate.

```prisma
/// One row per verified store transaction. The composite unique key is the
/// idempotency guarantee; the wallet credit happens in the same transaction.
model SlimeCityMeatReceipt {
  id             Int       @id @default(autoincrement())
  provider       String    @db.VarChar(16)  // apple | google | microsoft | stripe
  environment    String    @db.VarChar(12)  // sandbox | production
  transactionKey String    @db.Char(64)     // sha256 of the provider transaction id
  userId         Int
  sku            String    @db.VarChar(64)
  catalogVersion Int
  meat           Int
  status         String    @db.VarChar(12)  // credited | revoked
  paidRemaining  Int                         // paid Meat from this receipt not yet spent
  createdAt      DateTime  @default(now())
  revokedAt      DateTime?
  User           User      @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@unique([provider, environment, transactionKey])
  @@index([userId, createdAt])
}
```

Settlement order, inside one interactive transaction: insert the receipt row (a duplicate-key error means already settled, so return the stored result); read `SlimeCityAccount` with its `version`; add `meat` to `data.meat` and to a new `data.paidMeat` counter, stamp `meatAccounting: 'earned-separate'` with the restored pre-purchase earned value if it is not yet stamped; write back with the existing version compare-and-set; retry the whole transaction on a version conflict. Never credit on a pending receipt or on a client callback.

Spend attribution: every Meat spend (packs, Tower entry, story) draws paid Meat last, so earned Meat is spent first and `earned`/levels never move because of a purchase. `paidMeat` is decremented only when the remaining balance falls below it, and the oldest receipts' `paidRemaining` is reduced first.

Revocation and refund: a revoked receipt removes at most its own `paidRemaining` from the balance. Paid Meat already spent becomes sandbox refund debt that future paid credits settle first; earned Meat and collected cards are never removed. Whether live refunds use debt, a write-off, or account review is an owner policy decision before production.

Activation gates (owner): applying this migration, merchant and store accounts, live product registration, credentials, and turning the production flag on. Sandbox credits are keyed by `environment` and must never appear on a production account.
