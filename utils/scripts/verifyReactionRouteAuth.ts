import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import {
  CLASSIFIED_REACTION_TARGETS,
  OWNED_REACTION_TARGETS,
  PRIVATE_REACTION_TARGETS,
  SPECIAL_REACTION_TARGETS,
} from '../../server/utils/reactionPrivacy'
import { KARMA_REF_TYPES } from '@/utils/karmaRefTypes'
import { stripComments } from './lib/sourceText'

const reactionsDir = join(process.cwd(), 'server/api/reactions')

const read = (file: string) =>
  stripComments(readFileSync(join(reactionsDir, file), 'utf8'))

function listTsFiles(directory: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name)
    if (entry.isDirectory()) {
      results.push(...listTsFiles(fullPath))
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      results.push(fullPath)
    }
  }
  return results.sort()
}

const helperModule = read('index.ts')

assert.doesNotMatch(
  helperModule,
  /export default/,
  'server/api/reactions/index.ts must stay a helper module with no default export.',
)
assert.doesNotMatch(
  helperModule,
  /fetchAllReactions/,
  'fetchAllReactions() returned the whole Reaction table and must not come back.',
)

const routeFiles = listTsFiles(reactionsDir)
for (const fullPath of routeFiles) {
  const relPath = relative(reactionsDir, fullPath).replace(/\\/g, '/')
  const source = stripComments(readFileSync(fullPath, 'utf8'))
  assert.doesNotMatch(
    source,
    /body\.userId|requestData\.userId|\buserId\b\s*:\s*toPositiveId\(/,
    `${relPath} takes userId from the request body. Caller identity comes from auth, never from the payload.`,
  )
}

for (const nestedPatch of ['art/[id].patch.ts', 'dream/[id].patch.ts']) {
  const source = read(nestedPatch)
  assert.match(
    source,
    /requireApiUser/,
    `${nestedPatch} must authenticate via requireApiUser`,
  )
  assert.match(
    source,
    /assertReactionContentTargetAccessible/,
    `${nestedPatch} must enforce target visibility via assertReactionContentTargetAccessible`,
  )
}

const listRoute = read('index.get.ts')

assert.match(
  listRoute,
  /requireApiUser/,
  'GET /api/reactions must authenticate.',
)
assert.doesNotMatch(
  listRoute,
  /findMany\(\s*\{\s*\}\s*\)/,
  'GET /api/reactions must never issue an unscoped findMany.',
)
assert.match(
  listRoute,
  /isAdmin/,
  'Reading another user’s reactions, or everyone’s, must be gated on admin.',
)
assert.match(
  listRoute,
  /userId: /,
  'The default scope for GET /api/reactions is the caller’s own reactions.',
)

const byIdRoute = read('[id].get.ts')

assert.match(
  byIdRoute,
  /canViewReaction\(/,
  'GET /api/reactions/<id> must decide by the target’s visibility.',
)
assert.doesNotMatch(
  byIdRoute,
  /requireApiUser/,
  'GET /api/reactions/<id> must stay readable signed-out for public targets.',
)
assert.match(
  byIdRoute,
  /statusCode: 404/,
  'A reaction the caller may not read must 404 rather than 403.',
)

const targetRoute = read('[target]/[id].get.ts')

assert.match(
  targetRoute,
  /canViewReactionsOn\(/,
  'The per-target read must share the visibility rule rather than restating it.',
)

const visibility = stripComments(
  readFileSync(
    join(process.cwd(), 'server/utils/reactionVisibility.ts'),
    'utf8',
  ),
)

assert.match(
  visibility,
  /row\.isPublic === true/,
  'A reaction on a public object must be readable without an account.',
)
assert.match(
  visibility,
  /OWNED_REACTION_TARGETS/,
  'reactionVisibility.ts must consume the shared OWNED_REACTION_TARGETS list.',
)
assert.match(
  visibility,
  /PRIVATE_TARGETS/,
  'Chat-targeted reactions have participant rules and must not be readable by inheritance.',
)
for (const special of SPECIAL_REACTION_TARGETS) {
  assert.match(
    visibility,
    new RegExp(`target === '${special}'`),
    `reactionVisibility.ts must keep an explicit visibility branch for ${special}`,
  )
}

const createRoute = read('index.post.ts')

assert.match(
  createRoute,
  /validateApiKey|requireApiUser|getOptionalApiUser/,
  'POST /api/reactions must authenticate.',
)
assert.match(
  createRoute,
  /assertReactionTargetAccessible/,
  'POST /api/reactions must keep its per-target access check.',
)

const ownedSet = new Set<string>(OWNED_REACTION_TARGETS)
for (const target of PRIVATE_REACTION_TARGETS) {
  assert.equal(
    ownedSet.has(target),
    false,
    `${target} cannot be both owned and private`,
  )
  assert.equal(
    SPECIAL_REACTION_TARGETS.has(target),
    false,
    `${target} cannot be both private and special`,
  )
}
for (const target of SPECIAL_REACTION_TARGETS) {
  assert.equal(
    ownedSet.has(target),
    false,
    `${target} cannot be both owned and special`,
  )
}

const karmaRefSet = new Set<string>(KARMA_REF_TYPES)
const unclassified = KARMA_REF_TYPES.filter(
  (target) => !CLASSIFIED_REACTION_TARGETS.has(target),
)
assert.deepEqual(
  unclassified,
  [],
  `These reaction targets have no visibility rule: ${unclassified.join(', ')}`,
)

const staleClassified = [...CLASSIFIED_REACTION_TARGETS].filter(
  (target) => !karmaRefSet.has(target),
)
assert.deepEqual(
  staleClassified,
  [],
  `Stale reaction visibility targets not in KARMA_REF_TYPES: ${staleClassified.join(', ')}`,
)

console.log(
  `Reaction route auth verified: ${routeFiles.length} handler(s) scanned recursively, all ${KARMA_REF_TYPES.length} targets classified.`,
)
