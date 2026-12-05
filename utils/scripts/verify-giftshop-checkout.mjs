// /utils/scripts/verify-giftshop-checkout.mjs
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

async function source(path) {
  return readFile(resolve(root, path), 'utf8')
}

const [
  cartPage,
  cartTab,
  cartButton,
  accountHub,
  givingPage,
  giftshop,
  giftshopManager,
  shoppingCart,
  checkoutRoute,
  statusRoute,
  successPage,
  cancelPage,
] = await Promise.all([
  source('content/cart.md'),
  source('content/channels/home/cart.md'),
  source('components/navigation/cart-button.vue'),
  source('components/navigation/account-hub.vue'),
  source('components/pages/giving-page.vue'),
  source('components/giftshop/giftshop-interact.vue'),
  source('components/giftshop/giftshop-manager.vue'),
  source('components/giftshop/shopping-cart.vue'),
  source('server/api/stripe/checkout.post.ts'),
  source('server/api/stripe/checkout-status.get.ts'),
  source('components/giftshop/checkout-success.vue'),
  source('components/giftshop/checkout-cancel.vue'),
])

assert.match(
  cartPage,
  /^tabKey: cart$/m,
  'cart page must resolve to the cart tab',
)
assert.match(
  cartPage,
  /^:shopping-cart$/m,
  'cart page must mount the real cart',
)
assert.match(
  cartTab,
  /^route: \/cart$/m,
  'Home must retain /cart as a structurally registered tab',
)

assert.match(
  cartButton,
  /v-if="cartStore\.hasItems"/,
  'cart control must appear when items exist',
)
assert.match(
  cartButton,
  /router\.push\('\/cart'\)/,
  'cart control must open /cart',
)
assert.match(
  accountHub,
  /<cart-button v-if="!slimeCityStandalone"\s*\/>/,
  'dashboard header must mount the cart control outside the focused game shell',
)

assert.match(
  givingPage,
  /Add \$1 donation to cart/,
  'giving page must offer the $1 add-on',
)
assert.match(
  givingPage,
  /View cart/,
  'giving page must reveal a cart action after adding',
)
assert.match(
  givingPage,
  /records[\s\S]*AMF remittance/,
  'giving copy must describe separate remittance honestly',
)
assert.doesNotMatch(
  givingPage,
  /routes 100% to AMF/,
  'giving page must not claim an automatic transfer',
)

assert.match(
  giftshop,
  /router\.push\('\/cart'\)/,
  'giftshop cart actions must use /cart',
)
assert.doesNotMatch(
  giftshop,
  /setDashboardTab\?\.\('giftshop', 'cart'\)/,
  'giftshop must not target an unregistered dashboard tab',
)
assert.doesNotMatch(
  giftshop,
  /Storefront staging area|commercially whimsical/,
  'giftshop must not render internal staging/demo copy to customers',
)
assert.match(
  giftshop,
  /Available now[\s\S]*tokensCatalogEntry[\s\S]*donationCatalogEntry[\s\S]*Support Kind Robots[\s\S]*Mermaids of Venice/,
  'giftshop must present its real live offers as aligned product/action cards',
)
assert.match(
  giftshop,
  /AMF add-on[\s\S]*to="\/giving"[\s\S]*Give directly[\s\S]*Add \$1/,
  'AMF direct-giving and cart add-on actions must live with the AMF card rather than in a detached staging banner',
)
assert.match(
  giftshop,
  /Posters, shirts, stickers, and mugs[\s\S]*POD preview[\s\S]*physicalCatalog/,
  'giftshop must surface the physical POD catalog even before vendor fulfillment is enabled',
)
assert.match(
  giftshop,
  /Printful vendor submission is still[\s\S]*remaining fulfillment gate/,
  'giftshop must describe the physical-product fulfillment gate honestly',
)
assert.match(
  giftshop,
  /previewImageSrc[\s\S]*Featured art previews/,
  'giftshop POD cards must show a real art-backed mockup preview rather than text-only categories',
)
assert.match(
  giftshop,
  /<aside class="giftshop-cart kr-panel self-start/,
  'cart summary must size to its contents instead of stretching into a blank full-height column',
)
assert.match(
  giftshop,
  /container: giftshop \/ inline-size;[\s\S]*@container giftshop \(min-width: 56rem\)[\s\S]*grid-template-columns: minmax\(0, 1fr\) 20rem/,
  'giftshop desktop columns must respond to the component container rather than a viewport breakpoint',
)
assert.doesNotMatch(
  giftshop,
  /lg:grid-cols/,
  'giftshop shared component must not restore viewport-keyed column layout',
)
assert.match(
  giftshopManager,
  /v-else-if="activeTab === 'giftshop'"[\s\S]*?<div class="kr-scroll">[\s\S]*?<giftshop-interact\s*\/>/,
  'giftshop tab must put its long storefront inside a reachable scroll owner',
)
assert.doesNotMatch(
  giftshopManager,
  /<giftshop-interact[^>]*overflow-hidden/,
  'giftshop storefront must not be clipped by an overflow-hidden component mount',
)

assert.match(
  shoppingCart,
  /await cartStore\.checkout\(\)/,
  'cart review must invoke real Stripe checkout',
)
assert.match(
  shoppingCart,
  /cartStore\.loading/,
  'checkout UI must expose loading state',
)
assert.doesNotMatch(
  shoppingCart,
  /alert\(/,
  'cart review must not use browser-alert checkout flow',
)

assert.match(
  checkoutRoute,
  /session_id=\{CHECKOUT_SESSION_ID\}/,
  'Stripe success URL must carry its session ID',
)
assert.match(
  statusRoute,
  /requireApiUser\(event\)/,
  'checkout verification must require authentication',
)
assert.match(
  statusRoute,
  /sessionUserId !== user\.id/,
  'checkout verification must enforce session ownership',
)
assert.match(
  statusRoute,
  /session\.payment_status === 'paid'/,
  'checkout verification must read Stripe payment status',
)

const paidGuard = successPage.indexOf('if (!result.data.paid)')
const clearCart = successPage.indexOf('cartStore.clearCart()')
assert.ok(
  paidGuard >= 0 && clearCart > paidGuard,
  'the local cart may clear only after the paid guard',
)
assert.match(
  cancelPage,
  /Your cart is still here/,
  'cancellation must explicitly preserve the cart',
)

console.log(
  '✅ Giftshop checkout contract passed: visible cart, reachable storefront scroll, real Stripe redirect, verified return, preserved cancellation.',
)
