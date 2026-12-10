import assert from 'node:assert/strict'
import sharp from 'sharp'
import { EXPEDITION_CARD_FACES } from '../gameOfCaptains/multiplayer/expeditionCatalog'
import { COUCH_EXPEDITION_ART_IDS } from '../gameOfCaptains/multiplayer/expeditionPaintings'

const base = process.env.SPACE_COUCH_AUDIT_BASE || 'https://kindrobots.org'

async function manifest(name: string): Promise<Record<string, string>> {
  const response = await fetch(new URL('/api/game-of-captains/' + name, base), {
    signal: AbortSignal.timeout(30_000),
  })
  assert.ok(response.ok, name + ': HTTP ' + response.status)
  const result = await response.json()
  assert.ok(result.success && result.data, name + ': missing manifest')
  return result.data
}

const [paintings, aliens] = await Promise.all([
  manifest('onboarding-art'),
  manifest('alien-art'),
])

const failures: string[] = []
// Every curated expedition painting (captains, crew, modules and the Grand
// Tour planet cards) must be in the anonymous manifest and bound to a card.
for (const [key, id] of Object.entries(COUCH_EXPEDITION_ART_IDS)) {
  if (!paintings[key]) failures.push(key + ' (' + id + '): not in manifest')
  if (
    !EXPEDITION_CARD_FACES.some(
      (card) => card.art.kind === 'existing-slot' && card.art.key === key,
    )
  )
    failures.push(key + ' (' + id + '): no card uses it')
}
let next = 0
async function checkCards() {
  while (next < EXPEDITION_CARD_FACES.length) {
    const card = EXPEDITION_CARD_FACES[next++]!
    const art = card.art
    try {
      const source =
        art.kind === 'shipped'
          ? art.url
          : art.kind === 'existing-slot'
            ? paintings[art.key] || aliens[art.key]
            : undefined
      assert.ok(source, 'missing runtime image source')
      const response = await fetch(new URL(source, base), {
        signal: AbortSignal.timeout(30_000),
      })
      assert.ok(response.ok, 'HTTP ' + response.status)
      assert.match(response.headers.get('content-type') || '', /^image\//)
      const bytes = Buffer.from(await response.arrayBuffer())
      const image = sharp(bytes, { failOn: 'error' })
      const metadata = await image.metadata()
      assert.ok(
        (metadata.width || 0) > 1 && (metadata.height || 0) > 1,
        'empty or placeholder image',
      )
      await image.resize(64, 64, { fit: 'inside' }).raw().toBuffer()
    } catch (error) {
      // Do not print signed media URLs from fetch exceptions.
      const detail =
        error instanceof Error ? error.message.split('\n')[0] : 'unknown error'
      const id = art.kind === 'existing-slot' ? ' (' + art.artImageId + ')' : ''
      failures.push(card.id + id + ': ' + detail)
    }
  }
}

await Promise.all(Array.from({ length: 4 }, () => checkCards()))
const total = EXPEDITION_CARD_FACES.length
console.log(
  `Space Couch: ${total - failures.length}/${total} real card images decoded`,
)
for (const failure of failures.sort()) console.error(failure)
assert.equal(failures.length, 0, 'Undelivered Grand Tour artwork')
