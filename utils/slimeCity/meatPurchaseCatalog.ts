export const MEAT_CATALOG_VERSION = 1

export const MEAT_BUNDLES = [
  { id: 'snack', meat: 100, draftUsdCents: 99 },
  { id: 'sack', meat: 600, draftUsdCents: 499 },
  { id: 'crate', meat: 1300, draftUsdCents: 999 },
  { id: 'barrel', meat: 2800, draftUsdCents: 1999 },
  { id: 'vat', meat: 6000, draftUsdCents: 3999 },
] as const

export type MeatBundleId = (typeof MEAT_BUNDLES)[number]['id']
export type MeatPurchaseProvider = 'apple' | 'google' | 'microsoft' | 'stripe'

export function meatBundleForSku(sku: string) {
  return MEAT_BUNDLES.find(
    (bundle) =>
      sku === `slimecity.meat.v${MEAT_CATALOG_VERSION}.${bundle.id}`,
  )
}

export function meatBundleSku(id: MeatBundleId): string {
  return `slimecity.meat.v${MEAT_CATALOG_VERSION}.${id}`
}
