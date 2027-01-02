import { createError } from 'h3'
import { POD_CATALOG } from '../api/store/podCatalog'
import {
  isPlaceholderVariantId,
  isPodVendorConfigured,
} from './podVendorClient'
import {
  POD_FULFILLMENT_PIPELINE_READY,
  cartItems,
} from '../../stores/seeds/cartItems'

export const POD_UNAVAILABLE_MESSAGE =
  'Physical print orders are not open for checkout yet because the print fulfillment partner is not connected.'

export const PHYSICAL_BOOK_UNAVAILABLE_MESSAGE =
  'Signed physical book orders are not open for checkout yet. The digital PDF edition is available on the Mermaids of Venice page.'

export function isPodCatalogItemFulfillable(itemId: string): boolean {
  if (!POD_FULFILLMENT_PIPELINE_READY) return false
  const podEntry = POD_CATALOG[itemId]
  if (!podEntry) return false
  return (
    !isPlaceholderVariantId(podEntry.printfulVariantId) &&
    isPodVendorConfigured()
  )
}

export function assertPodCatalogItemFulfillable(printType: string): void {
  if (!isPodCatalogItemFulfillable(printType)) {
    throw createError({
      statusCode: 503,
      message: POD_UNAVAILABLE_MESSAGE,
    })
  }
}

export function assertGiftshopCartItemsFulfillable(
  entries: ReadonlyArray<{ id: string }>,
): void {
  for (const entry of entries) {
    const catalogItem = cartItems.find((item) => item.id === entry.id)
    if (!catalogItem) continue

    if (catalogItem.needsArt) {
      assertPodCatalogItemFulfillable(catalogItem.id)
    } else if (catalogItem.type === 'book') {
      throw createError({
        statusCode: 503,
        message: PHYSICAL_BOOK_UNAVAILABLE_MESSAGE,
      })
    }
  }
}

export function resolveStripeReturnBaseUrl(
  rawUrl: string | null | undefined = process.env.APP_BASE_URL ||
    process.env.BASE_URL,
): URL {
  if (!rawUrl || !rawUrl.trim()) {
    throw createError({
      statusCode: 500,
      message: 'Payment return URL is not configured.',
    })
  }

  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw createError({
      statusCode: 500,
      message: 'Payment return URL must be a valid HTTPS URL.',
    })
  }

  const isLocalDev =
    parsed.protocol === 'http:' &&
    ['localhost', '127.0.0.1'].includes(parsed.hostname)

  if (parsed.protocol !== 'https:' && !isLocalDev) {
    throw createError({
      statusCode: 500,
      message: 'Payment return URL must use HTTPS.',
    })
  }

  return parsed
}

export type VerifiedCheckoutKind = 'giftshop_checkout' | 'pod_checkout'

export function resolveCheckoutStatusKind(
  metadata: Record<string, string> | null | undefined,
): VerifiedCheckoutKind | null {
  if (!metadata) return null
  if (metadata.kind === 'giftshop_checkout') return 'giftshop_checkout'
  if (
    typeof metadata.productSlug === 'string' &&
    metadata.productSlug.startsWith('pod-')
  ) {
    return 'pod_checkout'
  }
  return null
}

export function resolveStripeProductImages(
  imagePath: string | undefined,
  baseUrl: URL,
): string[] | undefined {
  const trimmed = imagePath?.trim()
  if (!trimmed || trimmed.startsWith('/img/products/')) return undefined

  try {
    const resolved = new URL(trimmed, baseUrl)
    if (resolved.protocol !== 'https:') return undefined
    return [resolved.toString()]
  } catch {
    return undefined
  }
}
