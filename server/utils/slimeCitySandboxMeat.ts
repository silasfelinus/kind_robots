import {
  meatBundleForSku,
  type MeatPurchaseProvider,
} from '../../utils/slimeCity/meatPurchaseCatalog'

export interface VerifiedSandboxReceipt {
  environment: 'sandbox'
  provider: MeatPurchaseProvider
  transactionId: string
  accountId: number
  sku: string
  status: 'paid' | 'pending' | 'revoked'
}

export interface SandboxMeatEntry {
  provider: MeatPurchaseProvider
  transactionId: string
  accountId: number
  sku: string
  meat: number
  status: 'credited' | 'revoked'
}

export interface SandboxMeatLedger {
  entries: readonly SandboxMeatEntry[]
  balances: Readonly<Record<number, number>>
  refundDebt: Readonly<Record<number, number>>
}

export function emptySandboxMeatLedger(): SandboxMeatLedger {
  return { entries: [], balances: {}, refundDebt: {} }
}

// This reference reducer is intentionally disconnected from HTTP, Prisma and
// production wallets. Only a future server-side verifier may create receipts.
export function settleSandboxMeat(
  ledger: SandboxMeatLedger,
  receipt: VerifiedSandboxReceipt,
  accountId: number,
  enabled = false,
): SandboxMeatLedger {
  if (
    !enabled ||
    receipt.environment !== 'sandbox' ||
    !['apple', 'google', 'microsoft', 'stripe'].includes(receipt.provider) ||
    !Number.isSafeInteger(accountId) ||
    accountId <= 0 ||
    accountId === 10 ||
    accountId !== receipt.accountId ||
    !receipt.transactionId ||
    receipt.transactionId.length > 512
  ) {
    throw new Error('Sandbox receipt refused')
  }

  const bundle = meatBundleForSku(receipt.sku)
  if (!bundle) throw new Error('Unknown Meat product')

  const existing = ledger.entries.find(
    (entry) =>
      entry.provider === receipt.provider &&
      entry.transactionId === receipt.transactionId,
  )
  if (
    existing &&
    (existing.accountId !== accountId || existing.sku !== receipt.sku)
  ) {
    throw new Error('Receipt identity mismatch')
  }

  if (receipt.status === 'pending') return ledger
  if (receipt.status !== 'paid' && receipt.status !== 'revoked') {
    throw new Error('Unknown receipt status')
  }
  if (existing?.status === 'revoked') return ledger
  if (existing && receipt.status === 'paid') return ledger

  const balance = ledger.balances[accountId] ?? 0
  const debt = ledger.refundDebt[accountId] ?? 0
  const delta =
    receipt.status === 'paid' ? bundle.meat : existing ? -existing.meat : 0
  const available = balance + delta - debt
  if (!Number.isSafeInteger(available)) {
    throw new Error('Sandbox balance overflow')
  }

  const entry: SandboxMeatEntry = {
    provider: receipt.provider,
    transactionId: receipt.transactionId,
    accountId,
    sku: receipt.sku,
    meat: bundle.meat,
    status: receipt.status === 'paid' ? 'credited' : 'revoked',
  }
  return {
    entries: [
      ...ledger.entries.filter((candidate) => candidate !== existing),
      entry,
    ],
    balances: { ...ledger.balances, [accountId]: Math.max(available, 0) },
    refundDebt: { ...ledger.refundDebt, [accountId]: Math.max(-available, 0) },
  }
}
