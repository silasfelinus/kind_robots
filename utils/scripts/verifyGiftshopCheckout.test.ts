import assert from 'node:assert/strict'
import {
  PHYSICAL_BOOK_UNAVAILABLE_MESSAGE,
  POD_UNAVAILABLE_MESSAGE,
  assertGiftshopCartItemsFulfillable,
  assertPodCatalogItemFulfillable,
  isPodCatalogItemFulfillable,
  resolveCheckoutStatusKind,
  resolveStripeProductImages,
  resolveStripeReturnBaseUrl,
} from '../../server/utils/giftshopCheckout'
import {
  DEFAULT_CART_ITEM_IMAGE,
  POD_FULFILLMENT_PIPELINE_READY,
  cartItems,
  isPhysicalCartItemUnavailable,
} from '../../stores/seeds/cartItems'

const previousKey = process.env.PRINTFUL_API_KEY
try {
  delete process.env.PRINTFUL_API_KEY
  for (const id of ['print', 'shirt', 'sticker', 'mug']) {
    assert.equal(isPodCatalogItemFulfillable(id), false)
    assert.throws(
      () => assertPodCatalogItemFulfillable(id),
      (error: unknown) =>
        (error as { statusCode?: number; message?: string })?.statusCode ===
          503 &&
        (error as { message?: string })?.message === POD_UNAVAILABLE_MESSAGE,
    )
  }

  process.env.PRINTFUL_API_KEY = 'pf_test_key'
  for (const id of ['print', 'shirt', 'sticker', 'mug']) {
    assert.equal(
      isPodCatalogItemFulfillable(id),
      false,
      'placeholder Printful variant IDs must stay unfulfillable even when an API key is configured',
    )
  }
} finally {
  if (previousKey === undefined) delete process.env.PRINTFUL_API_KEY
  else process.env.PRINTFUL_API_KEY = previousKey
}

assert.doesNotThrow(() =>
  assertGiftshopCartItemsFulfillable([{ id: 'tokens' }, { id: 'donation' }]),
)

assert.throws(
  () =>
    assertGiftshopCartItemsFulfillable([{ id: 'tokens' }, { id: 'print' }]),
  (error: unknown) =>
    (error as { statusCode?: number; message?: string })?.statusCode === 503 &&
    (error as { message?: string })?.message === POD_UNAVAILABLE_MESSAGE,
)

assert.throws(
  () => assertGiftshopCartItemsFulfillable([{ id: 'book' }]),
  (error: unknown) =>
    (error as { statusCode?: number; message?: string })?.statusCode === 503 &&
    (error as { message?: string })?.message ===
      PHYSICAL_BOOK_UNAVAILABLE_MESSAGE,
)

const prodBase = resolveStripeReturnBaseUrl('https://kindrobots.org')
assert.equal(prodBase.origin, 'https://kindrobots.org')

const localBase = resolveStripeReturnBaseUrl('http://localhost:3000')
assert.equal(localBase.origin, 'http://localhost:3000')

assert.equal(
  resolveStripeReturnBaseUrl('http://127.0.0.1:3000').origin,
  'http://127.0.0.1:3000',
)

const prevAppBaseUrl = process.env.APP_BASE_URL
const prevBaseUrl = process.env.BASE_URL
try {
  delete process.env.APP_BASE_URL
  delete process.env.BASE_URL
  for (const bad of [
    undefined,
    null,
    '',
    '   ',
    'not-a-url',
    'http://kindrobots.org',
    'ftp://kindrobots.org',
  ]) {
    assert.throws(
      () => resolveStripeReturnBaseUrl(bad),
      (error: unknown) =>
        (error as { statusCode?: number })?.statusCode === 500,
    )
  }
} finally {
  if (prevAppBaseUrl === undefined) delete process.env.APP_BASE_URL
  else process.env.APP_BASE_URL = prevAppBaseUrl
  if (prevBaseUrl === undefined) delete process.env.BASE_URL
  else process.env.BASE_URL = prevBaseUrl
}

assert.deepEqual(
  resolveStripeProductImages(DEFAULT_CART_ITEM_IMAGE, prodBase),
  ['https://kindrobots.org/icon-512x512.png'],
)
assert.equal(
  resolveStripeProductImages(DEFAULT_CART_ITEM_IMAGE, localBase),
  undefined,
)
assert.equal(
  resolveStripeProductImages('/img/products/tokens.png', prodBase),
  undefined,
)
assert.equal(resolveStripeProductImages('', prodBase), undefined)

for (const item of cartItems) {
  assert.equal(
    item.image.startsWith('/img/products/'),
    false,
    `cart item ${item.id} must not point at nonexistent /img/products/ path`,
  )
}

assert.equal(POD_FULFILLMENT_PIPELINE_READY, false)
assert.equal(isPhysicalCartItemUnavailable('tokens'), false)
assert.equal(isPhysicalCartItemUnavailable('donation'), false)
for (const physical of ['print', 'shirt', 'sticker', 'mug', 'book']) {
  assert.equal(isPhysicalCartItemUnavailable(physical), true)
}

assert.equal(
  resolveCheckoutStatusKind({ kind: 'giftshop_checkout', userId: '7' }),
  'giftshop_checkout',
)
assert.equal(
  resolveCheckoutStatusKind({ productSlug: 'pod-print-art42', userId: '7' }),
  'pod_checkout',
)
assert.equal(
  resolveCheckoutStatusKind({
    productSlug: 'mermaids-of-venice-pdf',
    userId: '7',
  }),
  null,
)
assert.equal(resolveCheckoutStatusKind({}), null)
assert.equal(resolveCheckoutStatusKind(null), null)

console.log('✅ verifyGiftshopCheckout: all assertions passed')
