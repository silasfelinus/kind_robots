import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { achievementData } from '../../training/achievementData'

const source = (path: string) => readFileSync(path, 'utf8')

assert.equal(
  achievementData.length,
  25,
  'The canonical achievement tour must contain exactly 25 achievements.',
)

const triggerCodes = achievementData.map((achievement) =>
  String(achievement.triggerCode || ''),
)
assert.equal(
  new Set(triggerCodes.map((code) => code.toLowerCase())).size,
  achievementData.length,
  'Achievement trigger codes must be unique.',
)

const validPageHints = new Set([
  '/register',
  '/login',
  '/dashboard',
  '/dreams',
  '/storybook',
  '/bots',
  '/art',
  '/characters',
  '/giving',
  '/themes',
  '/achievements',
  '/play/memory',
  '/play/mandarin',
  '/rewards',
  '/stories',
  '/friends',
  '/button',
])

for (const achievement of achievementData) {
  assert.ok(
    achievement.label.trim(),
    `Achievement ${achievement.id} needs a label.`,
  )
  assert.ok(
    String(achievement.tooltip || '').trim(),
    `Achievement ${achievement.id} needs an achievable goal.`,
  )
  assert.ok(
    String(achievement.artPrompt || '').trim(),
    `Achievement ${achievement.id} needs an artPrompt.`,
  )
  assert.equal(
    achievement.isActive,
    true,
    `Achievement ${achievement.id} must be active in the public catalog.`,
  )
  assert.ok(
    validPageHints.has(String(achievement.pageHint || '')),
    `Achievement ${achievement.id} points at a retired route: ${achievement.pageHint}`,
  )
  assert.ok(
    achievement.karma > 0,
    `Achievement ${achievement.id} must grant positive ledger-tracked karma.`,
  )
}

for (const retiredCode of [
  'fate',
  'test',
  'weirdlandia',
  'butterfly-swarm',
  'first-prompt',
]) {
  assert.ok(
    !triggerCodes.some((code) => code.toLowerCase() === retiredCode),
    `Retired trigger code ${retiredCode} must not return.`,
  )
}

const triggerSources: Record<string, string[]> = {
  Dashboard: ['stores/userStore.ts'],
  Brainstorm: ['components/dreams/dream-brainstorm.vue'],
  'storybook-open': ['stores/storybookRunStore.ts'],
  botcafe: ['stores/chatStore.ts'],
  artmaker: ['stores/artStore.ts'],
  'first-character': ['stores/characterStore.ts'],
  artcritic: ['stores/reactionStore.ts'],
  amibot: ['stores/achievementStore.ts'],
  theme: ['components/themes/theme-gallery.vue'],
  'achievement-tour': ['stores/achievementStore.ts'],
  'first-bot': ['stores/botStore.ts'],
  'art-ten': ['stores/artStore.ts'],
  'chat-fifty': ['stores/chatStore.ts'],
  'reaction-twentyfive': ['stores/reactionStore.ts'],
  'butterfly-first': ['components/icons/swarm-icon.vue'],
  'mandarin-lesson': ['stores/mandarinTutorStore.ts'],
  'memory-master': ['stores/memoryStore.ts'],
  'welcome-back': ['stores/userStore.ts'],
  'jellybean-hunter': ['stores/achievementStore.ts'],
  'first-reward': ['stores/rewardStore.ts'],
  'first-scenario': ['stores/scenarioStore.ts'],
  'first-friend': ['stores/friendStore.ts'],
  'profile-avatar': ['stores/userStore.ts'],
  'story-weaver': ['stores/storybookRunStore.ts'],
  'rebel-button': ['components/pages/rebel-button.vue'],
}

assert.deepEqual(
  new Set(Object.keys(triggerSources)),
  new Set(triggerCodes),
  'Every catalog entry must have a real application trigger contract.',
)

for (const [triggerCode, paths] of Object.entries(triggerSources)) {
  assert.ok(
    paths.some((path) => source(path).includes(triggerCode)),
    `Achievement trigger ${triggerCode} is not wired in ${paths.join(' or ')}.`,
  )
}

const achievementStore = source('stores/achievementStore.ts')
assert.ok(
  achievementStore.includes("'/achievements': 'achievement-tour'") &&
    achievementStore.includes("'/giving': 'amibot'") &&
    !achievementStore.includes("'/amibot'"),
  'Route achievements must map to the live achievements and Giving pages.',
)
assert.ok(
  achievementStore.includes('fetchAchievements(true)') &&
    achievementStore.includes('fetchAchievementRecords(true)'),
  'Initialization must force a server refresh after local hydration.',
)
assert.ok(
  !achievementStore.includes('updateKarmaAndMana') &&
    achievementStore.includes('validateAndFetchUserData()'),
  'Achievement confirmation must use server rewards and then refresh authoritative balances.',
)

const roadAhead = achievementData.find(
  (achievement) => achievement.triggerCode === 'achievement-tour',
)
assert.equal(roadAhead?.karma, 1000)
assert.equal(roadAhead?.isRepeatable, false)

const themeGallery = source('components/themes/theme-gallery.vue')
const themeCreator = source('components/themes/theme-creator.vue')
assert.ok(
  themeGallery.includes(':aria-pressed="themeStore.showCustom"') &&
    themeGallery.includes('@click="toggleThemeCreator"') &&
    themeGallery.includes('<theme-creator v-if="themeStore.showCustom"') &&
    themeGallery.includes('themeStore.setShowCustom(next)'),
  'The Themes page must expose its custom-theme creator as a persistent toggle instead of stranding the editor state.',
)
assert.ok(
  themeCreator.includes('themeStore.addTheme(nextTheme)') &&
    themeCreator.includes(
      'themeStore.updateTheme(themeForm.value.id, nextTheme)',
    ) &&
    themeCreator.includes('themeStore.setActiveTheme(nextTheme)') &&
    themeCreator.includes('themeStore.fillWithRandomTheme()'),
  'The live Theme Creator must keep create, update, preview/apply, and randomize actions wired to themeStore.',
)

assert.ok(
  source('components/admin/kind-loader.vue').includes(
    'rewardAchievementForPath(route.path)',
  ),
  'The initial route must be evaluated after identity hydration.',
)
assert.ok(
  source('app.vue').includes('<achievement-popup') &&
    source('app.vue').includes('rewardAchievementForPath(path)'),
  'The global popup and subsequent route awards must stay mounted.',
)

const earnedCard = source('components/achievements/earned-achievement-card.vue')
const unearnedCard = source(
  'components/achievements/unearned-achievement-card.vue',
)
assert.ok(
  earnedCard.includes('v-if="achievement.imagePath"') &&
    earnedCard.includes(':src="achievement.imagePath"'),
  'Earned achievement cards must reveal their generated artwork.',
)
assert.ok(
  !unearnedCard.includes('achievement.imagePath'),
  'Unearned achievement cards must keep artwork hidden.',
)

const achievementGallery = source(
  'components/achievements/achievement-gallery.vue',
)
const achievementLeaderboard = source(
  'components/achievements/achievement-leaderboard.vue',
)
const earnedHeading = achievementGallery.indexOf('>Earned</h2>')
const leaderboardMount = achievementGallery.indexOf('<achievement-leaderboard')
const undiscoveredHeading = achievementGallery.indexOf('>Undiscovered</h2>')

assert.ok(
  earnedHeading >= 0 &&
    leaderboardMount > earnedHeading &&
    undiscoveredHeading > leaderboardMount,
  'Achievements must flow earned cards first, leaderboard as a peer card, then undiscovered achievements below.',
)
assert.ok(
  achievementGallery.includes('container: achievement-grid / inline-size;') &&
    achievementGallery.includes(
      '@container achievement-grid (min-width: 42rem)',
    ) &&
    achievementGallery.includes(
      '@container achievement-grid (min-width: 66rem)',
    ) &&
    !achievementGallery.includes('lg:grid-cols-3'),
  'Achievement rows must size to their container at one, two, or three cards instead of restoring the fixed three-column page.',
)
assert.ok(
  achievementGallery.includes(
    ".achievement-leaderboard-cell[data-has-earned='true']",
  ) &&
    achievementGallery.includes('grid-column: 2;') &&
    achievementGallery.includes(
      ".achievement-leaderboard-cell[data-has-earned='true'][data-earned-before='2']",
    ) &&
    achievementGallery.includes('grid-column: 3;'),
  'The leaderboard must occupy the last available slot on the first earned row at multi-card widths.',
)
assert.ok(
  achievementLeaderboard.includes('class="card h-full min-h-48') &&
    !achievementLeaderboard.includes(' m-2'),
  'The leaderboard must render as an achievement-sized card, not a dedicated column panel.',
)

const generator = source('scripts/generate_achievement_art.ts')
assert.ok(
  generator.includes("entityType: 'achievement'") &&
    generator.includes("field: 'imagePath'") &&
    generator.includes('projectSlug: PROJECT_SLUG') &&
    !generator.includes('openai.images'),
  'Achievement art must use durable entity-backed ArtJobs.',
)

const entityArt = source('server/utils/entityArt.ts')
assert.ok(
  entityArt.includes("'achievement'") &&
    entityArt.includes('db.achievement') &&
    entityArt.includes('artImageId'),
  'ArtJob completion must attach the generated ArtImage to Achievement.',
)

const seed = source('scripts/seed_achievements.ts')
assert.ok(
  seed.includes("'first-character': ['fate']") &&
    seed.includes("'achievement-tour': ['test']") &&
    seed.includes("'storybook-open': ['weirdlandia']"),
  'Legacy DB rows must be reconciled without losing earned records.',
)
assert.ok(
  /DEACTIVATED_TRIGGER_CODES = \[\s*'butterfly-swarm',\s*'first-prompt',/.test(
    seed,
  ) &&
    seed.includes("'monstress-convention-ending-reckless',") &&
    seed.includes('data: { isActive: false }') &&
    !/RETIRED_TRIGGER_CODES = \[[^\]]*(butterfly-swarm|first-prompt)/.test(
      seed,
    ),
  'Achievements for retired features are hidden, never deleted with their earned records.',
)
assert.ok(
  source('stores/userStore.ts').includes(
    "('artImageId' in fields && fields.artImageId)",
  ),
  'Face of Kindness must fire on the artImageId avatar path every picker uses.',
)
assert.ok(
  /async function acceptRequest[\s\S]{0,600}rewardAchievementByCode\('first-friend'\)/.test(
    source('stores/friendStore.ts'),
  ),
  'Accepting a friend request from the Friends panel must award Kindred Spirit.',
)
assert.ok(
  !seed.includes('imagePath: achievement.imagePath') &&
    !seed.includes('artImageId: achievement.artImageId'),
  'Catalog reconciliation must preserve generated achievement art.',
)
assert.ok(
  ['pitchmaster', 'Artist', 'matchmaker', 'button', 'milestone'].every((code) =>
    seed.includes(`'${code}'`),
  ) &&
    seed.includes('deleteRetiredAchievements(prisma)') &&
    seed.includes('achievementRecord.deleteMany') &&
    seed.includes('achievement.deleteMany'),
  'Retired alpha definitions and award records must be removed.',
)

const confirmationApi = source('server/api/achievements/records/[id].patch.ts')
assert.ok(
  confirmationApi.includes('prisma.$transaction') &&
    confirmationApi.includes('awardKarma') &&
    confirmationApi.includes('applyMana') &&
    confirmationApi.includes("reason: 'ACHIEVEMENT_CONFIRMED'") &&
    confirmationApi.includes('FOR UPDATE') &&
    confirmationApi.includes('existingKarmaAward') &&
    confirmationApi.includes('existingManaAward'),
  'Confirmation must atomically grant each missing ledger reward exactly once.',
)
assert.ok(
  source('server/utils/karma.ts').includes('tx?: TransactionClient') &&
    source('server/utils/mana.ts').includes('tx?: TransactionClient'),
  'Both ledger helpers must be able to join the confirmation transaction.',
)
assert.ok(
  source('prisma/schema.prisma').match(/ACHIEVEMENT_CONFIRMED/g)?.length === 2,
  'KarmaReason and ManaReason must both identify achievement rewards.',
)

const rewardMigration = source(
  'prisma/migrations/20260802122000_add_achievement_reward_reasons/migration.sql',
)
assert.ok(
  rewardMigration.includes('record.userId = 1') &&
    rewardMigration.includes("'theme', 'achievement-tour'") &&
    rewardMigration.includes('SET record.isConfirmed = false') &&
    !rewardMigration.includes('DELETE'),
  'The two failed alpha confirmations must be re-opened without deleting achievement history.',
)

const achievementsApi = source('server/api/achievements/index.get.ts')
assert.ok(
  achievementsApi.includes('where: { isActive: true }'),
  'The public achievement API must hide retired definitions.',
)

const databaseRetry = source('scripts/lib/databaseRetry.ts')
assert.ok(
  databaseRetry.includes('createDatabaseAdapter') &&
    databaseRetry.includes('isTransientDatabaseError') &&
    seed.includes('withDatabaseRetry') &&
    generator.includes('withDatabaseRetry'),
  'Production achievement maintenance must use the shared adapter and bounded retries.',
)

const publishWorkflow = source('.github/workflows/publish-container.yml')
assert.ok(
  !publishWorkflow.includes('seed_achievements.ts') &&
    !publishWorkflow.includes('generate_achievement_art.ts'),
  'Production image publication must not mutate the achievement catalog or queue artwork.',
)

console.log(
  'Achievement catalog contract passed: 25 realistic goals are wired.',
)
