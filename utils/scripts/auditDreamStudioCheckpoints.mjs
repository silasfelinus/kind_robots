import assert from 'node:assert/strict'
import { resolveAuditSession } from './lib/auditSession.mjs'

const base = 'https://kindrobots.org'
const states = [
  'NAME_ADVERTISED',
  'NOT_LISTED',
  'INVENTORY_UNVERIFIED',
  'NO_COMPATIBLE_RELAY',
]
const validId = (value) => Number.isSafeInteger(value) && value > 0

async function scan(request) {
  let cursor = 0
  const choices = []
  const seen = new Set()
  for (let page = 0; page < 20; page++) {
    const data = await request(
      'image-models?public=false&mature=false&after=' + cursor,
    )
    assert(Array.isArray(data.items), 'invalid catalog')
    assert(data.items.length <= 50, 'oversized catalog page')
    for (const item of data.items) {
      const id = item?.choice?.checkpointId
      assert(
        item?.choice?.engine === 'comfy' &&
          validId(id) &&
          id > cursor &&
          !seen.has(id),
        'invalid catalog identity',
      )
      seen.add(id)
      choices.push(id)
    }
    if (data.nextAfter === null) return choices
    assert(
      validId(data.nextAfter) && data.nextAfter > cursor,
      'stalled catalog cursor',
    )
    cursor = data.nextAfter
  }
  throw new Error('catalog page budget exceeded')
}

function recipe(ids) {
  return {
    version: 1,
    sources: [
      { key: 'character', mode: 'random', kind: 'character', count: 1 },
    ],
    steps: ids.map((checkpointId, index) => ({
      key: 'sheet-' + index,
      operation: 'character-sheet',
      subject: { from: 'source', key: 'character' },
      assets: [],
      profile: { lane: 'image', engine: 'comfy', checkpointId },
      ingredients: [],
      pitchesPerSource: 0,
      variants: 1,
    })),
  }
}

async function preflight(request, ids) {
  const rows = await request('recipe-profiles', {
    recipe: recipe(ids),
    isPublic: false,
    isMature: false,
  })
  assert(Array.isArray(rows) && rows.length === ids.length, 'missing receipts')
  return ids.map((id, index) => {
    const matches = rows.filter((row) => row?.stepKey === 'sheet-' + index)
    assert(matches.length === 1, 'duplicate or missing receipt')
    const row = matches[0]
    assert(
      row.capability === 'character-reference-image' &&
        row.state === 'CONFIGURED_UNVERIFIED',
      'unexpected receipt state',
    )
    assert(
      /^[a-f0-9]{64}$/.test(row.digest) &&
        states.includes(row.rendererEvidence),
      'invalid evidence',
    )
    return { id, digest: row.digest, evidence: row.rendererEvidence }
  })
}

async function audit(request) {
  const ids = await scan(request)
  const counts = Object.fromEntries(states.map((state) => [state, 0]))
  const advertised = []
  const sampled = ids.slice(0, 48)
  for (let i = 0; i < sampled.length; i += 8) {
    for (const row of await preflight(request, sampled.slice(i, i + 8))) {
      counts[row.evidence]++
      if (row.evidence === 'NAME_ADVERTISED') advertised.push(row.id)
    }
  }
  const result = {
    catalog: ids.length,
    sampled: sampled.length,
    counts,
    replay: false,
  }
  if (advertised.length < 2) return result
  const pair = advertised.slice(0, 2)
  const first = await preflight(request, pair)
  const second = await preflight(request, pair)
  result.replay =
    first.every(
      (row, i) =>
        row.digest === second[i].digest &&
        row.evidence === 'NAME_ADVERTISED' &&
        second[i].evidence === 'NAME_ADVERTISED',
    ) && first[0].digest !== first[1].digest
  return result
}

async function selfTest() {
  const fixture = async (path, body) => {
    if (path.includes('image-models')) {
      const after = Number(
        new URL('https://example.invalid/' + path).searchParams.get('after'),
      )
      return after === 0
        ? {
            items: [{ choice: { engine: 'comfy', checkpointId: 1 } }],
            nextAfter: 1,
          }
        : {
            items: [{ choice: { engine: 'comfy', checkpointId: 2 } }],
            nextAfter: null,
          }
    }
    assert.equal(path, 'recipe-profiles')
    return body.recipe.steps
      .map((step) => ({
        stepKey: step.key,
        capability: 'character-reference-image',
        state: 'CONFIGURED_UNVERIFIED',
        digest: String(step.profile.checkpointId).repeat(64),
        rendererEvidence: 'NAME_ADVERTISED',
      }))
      .reverse()
  }
  const result = await audit(fixture)
  assert.equal(result.catalog, 2)
  assert.equal(result.replay, true)
  await assert.rejects(() => scan(async () => ({ items: [], nextAfter: 0 })))
  await assert.rejects(() => preflight(async () => [], [1]))
  const unavailable = await audit(async (path, body) => {
    const data = await fixture(path, body)
    return Array.isArray(data)
      ? data.map((row) => ({ ...row, rendererEvidence: 'NOT_LISTED' }))
      : data
  })
  assert.equal(unavailable.replay, false)
  assert.equal(unavailable.counts.NOT_LISTED, 2)
  console.log('Checkpoint audit self-test: PASS')
}

async function main() {
  if (process.argv.includes('--self-test')) return selfTest()
  if (!process.env.KR_AUDIT_USERNAME || !process.env.KR_AUDIT_PASSWORD) {
    console.error('BLOCKED: existing Family audit credentials unavailable.')
    process.exitCode = 2
    return
  }
  try {
    const boundedFetch = (url, init) =>
      fetch(url, {
        ...init,
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      })
    const session = await resolveAuditSession({ base, fetchImpl: boundedFetch })
    const token = session?.storageState?.origins
      ?.find((item) => item.origin === base)
      ?.localStorage?.find((item) => item.name === 'token')?.value
    assert(typeof token === 'string' && token.length > 0)
    const request = async (path, body) => {
      assert(
        (/^image-models\?public=false&mature=false&after=\d+$/.test(path) &&
          body === undefined) ||
          (path === 'recipe-profiles' && body !== undefined),
      )
      const response = await boundedFetch(
        base + '/api/daily-dream-studio/' + path,
        {
          method: body === undefined ? 'GET' : 'POST',
          headers: {
            authorization: 'Bearer ' + token,
            'content-type': 'application/json',
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        },
      )
      const result = await response.json()
      assert(response.ok && result.success === true)
      return result.data
    }
    const result = await audit(request)
    console.log(
      'Catalog choices: ' + result.catalog + '; sampled: ' + result.sampled,
    )
    for (const state of states) console.log(state + ': ' + result.counts[state])
    console.log(
      'Two distinct advertised profiles, stable replay: ' +
        (result.replay ? 'PASS' : 'NOT VERIFIED'),
    )
    console.log('Actual generation and delivery: NOT TESTED')
    if (!result.replay) process.exitCode = 1
  } catch {
    // Never print live catalog labels, IDs, token, request bodies or raw errors.
    console.error(
      'BLOCKED: authenticated checkpoint inventory or preflight could not be verified.',
    )
    process.exitCode = 2
  }
}

await main()
