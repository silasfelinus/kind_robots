import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  FUNDRAISER_LIMITS,
  FUNDRAISER_PLATFORMS,
  FundraiserInputError,
  cleanDonationUrl,
  cleanFundraiserInput,
  cleanReportInput,
  cleanReviewInput,
  editableStatus,
  findFundraiserPlatform,
  reviewableStatus,
  shouldHideAfterReports,
  statusAfterReview,
} from '../fundraiserContract'

const source = (path: string) => readFileSync(path, 'utf8')

function rejects(run: () => unknown, field: string, label: string) {
  assert.throws(
    run,
    (error: unknown) =>
      error instanceof FundraiserInputError && error.field === field,
    label,
  )
}

const valid = {
  title: 'Nets for Lakeside Village',
  summary:
    'Our school is raising money for bed nets for every family in the village.',
  story:
    'Lakeside Village has had three malaria outbreaks in two years. Our parent group is raising money so every household gets a long-lasting net before the rainy season.',
  cause: 'health',
  beneficiary: 'Lakeside Primary School parent group',
  relation: 'organizer',
  donationUrl: 'https://www.gofundme.com/f/nets-for-lakeside?utm_source=x#top',
  confirmed: true,
}

const cleaned = cleanFundraiserInput(valid)
assert.equal(cleaned.platform, 'gofundme')
assert.equal(
  cleaned.donationUrl,
  'https://www.gofundme.com/f/nets-for-lakeside',
  'tracking query and fragment are dropped',
)
assert.equal(cleaned.title, valid.title)

for (const [url, label] of [
  ['http://www.gofundme.com/f/x', 'plain http'],
  ['https://gofundme.com.evil.example/f/x', 'lookalike suffix'],
  ['https://evilgofundme.com/f/x', 'lookalike prefix'],
  ['https://user:pw@www.gofundme.com/f/x', 'userinfo'],
  ['https://www.gofundme.com:8443/f/x', 'odd port'],
  ['https://paypal.me/someone', 'direct payment link'],
  ['https://venmo.com/someone', 'direct payment link'],
  ['https://bit.ly/abc', 'link shortener'],
  ['https://www.gofundme.com/', 'platform home page'],
  ['javascript:alert(1)', 'script url'],
  ['not a url', 'garbage'],
  ['', 'empty'],
] as const) {
  rejects(
    () => cleanDonationUrl(url),
    'donationUrl',
    `rejects ${label}: ${url}`,
  )
}

assert.equal(
  cleanDonationUrl('https://www.againstmalaria.com/amibot').platform,
  'againstmalaria',
)
assert.equal(
  cleanDonationUrl('https://www.every.org/givedirectly').platform,
  'every_org',
)
assert.equal(
  cleanDonationUrl('https://WWW.JustGiving.com/page/abc').donationUrl,
  'https://www.justgiving.com/page/abc',
)
assert.equal(findFundraiserPlatform('donorbox.org.')?.key, 'donorbox')
assert.equal(findFundraiserPlatform('notdonorbox.org'), null)

for (const platform of FUNDRAISER_PLATFORMS) {
  for (const host of platform.hosts) {
    assert.equal(
      host,
      host.toLowerCase(),
      `${platform.key} hosts are lowercase`,
    )
    assert.ok(
      !host.startsWith('www.'),
      `${platform.key} hosts are registrable domains`,
    )
  }
}

rejects(
  () => cleanFundraiserInput({ ...valid, confirmed: false }),
  'confirmed',
  'needs confirmation',
)
rejects(
  () => cleanFundraiserInput({ ...valid, cause: 'crypto' }),
  'cause',
  'unknown cause',
)
rejects(
  () => cleanFundraiserInput({ ...valid, relation: 'boss' }),
  'relation',
  'unknown relation',
)
rejects(
  () => cleanFundraiserInput({ ...valid, title: 'Hi' }),
  'title',
  'short title',
)
rejects(
  () =>
    cleanFundraiserInput({
      ...valid,
      story: `${valid.story} Pay me at https://paypal.me/x`,
    }),
  'story',
  'links stay out of the story',
)
rejects(
  () =>
    cleanFundraiserInput({
      ...valid,
      summary: 'x'.repeat(FUNDRAISER_LIMITS.summary.max + 1),
    }),
  'summary',
  'long summary',
)
assert.equal(
  cleanFundraiserInput({ ...valid, title: '  Nets\u0000 for   Lakeside  ' })
    .title,
  'Nets for Lakeside',
  'control characters and extra spaces are removed',
)

assert.deepEqual(cleanReportInput({ reason: 'scam', details: '  odd  ' }), {
  reason: 'scam',
  details: 'odd',
})
assert.deepEqual(cleanReportInput({ reason: 'link' }), {
  reason: 'link',
  details: null,
})
rejects(
  () => cleanReportInput({ reason: 'meh' }),
  'reason',
  'unknown report reason',
)

assert.deepEqual(cleanReviewInput({ decision: 'approve' }), {
  decision: 'approve',
  note: null,
})
rejects(
  () => cleanReviewInput({ decision: 'reject' }),
  'note',
  'reject needs a note',
)
rejects(
  () => cleanReviewInput({ decision: 'request_changes', note: '  ' }),
  'note',
  'changes need a note',
)
rejects(
  () => cleanReviewInput({ decision: 'publish' }),
  'decision',
  'unknown decision',
)

assert.equal(statusAfterReview('approve'), 'approved')
assert.equal(statusAfterReview('request_changes'), 'changes_requested')
assert.equal(statusAfterReview('reject'), 'rejected')
assert.equal(reviewableStatus('withdrawn'), false)
assert.equal(reviewableStatus('hidden'), true)
assert.equal(
  editableStatus('hidden'),
  false,
  'a paused fundraiser waits for review before edits',
)
assert.equal(editableStatus('approved'), true)
assert.equal(shouldHideAfterReports('approved', 1), false)
assert.equal(
  shouldHideAfterReports('approved', FUNDRAISER_LIMITS.reportsToHide),
  true,
)
assert.equal(shouldHideAfterReports('pending', 9), false)

const create = source('server/api/fundraisers/index.post.ts')
assert.match(
  create,
  /requireHumanOrDelegatedApiUser/,
  'posting needs a human account',
)
assert.match(create, /status: 'pending'/, 'new fundraisers start pending')
assert.match(create, /cleanFundraiserInput/, 'posting validates input')

const edit = source('server/api/fundraisers/[id].patch.ts')
assert.match(edit, /status: 'pending'/, 'edits go back to review')
assert.match(edit, /existing\.userId !== user\.id/, 'only the poster edits')

const list = source('server/api/fundraisers/index.get.ts')
assert.match(list, /status: 'approved'/, 'only approved fundraisers are listed')
assert.match(list, /toPublicFundraiserView/)

const detail = source('server/api/fundraisers/[id].get.ts')
assert.match(
  detail,
  /row\.status !== 'approved' && !isOwner/,
  'unapproved fundraisers are owner-only',
)

const report = source('server/api/fundraisers/[id]/report.post.ts')
assert.match(report, /shouldHideAfterReports/)
assert.match(
  report,
  /fundraiser\.userId === user\.id/,
  'no reporting your own fundraiser',
)

for (const path of [
  'server/api/admin/fundraisers/index.get.ts',
  'server/api/admin/fundraisers/[id]/review.post.ts',
]) {
  assert.match(source(path), /requireAdminApiUser/, `${path} is admin-only`)
}
assert.match(
  source('server/api/admin/fundraisers/[id]/review.post.ts'),
  /logAdminAction/,
)

const views = source('server/utils/fundraisers.ts')
const publicView = views.slice(
  views.indexOf('export function toPublicFundraiserView'),
  views.indexOf('export function toOwnerFundraiserView'),
)
for (const field of ['userId', 'reviewNote', 'Reports', 'reviewedById']) {
  assert.ok(!publicView.includes(field), `public view leaves out ${field}`)
}

assert.match(
  source('components/user/user-admin-center.vue'),
  /<fundraiser-review-panel \/>/,
)
assert.match(
  source('pages/admin/forum-moderation.vue'),
  /<fundraiser-review-panel \/>/,
)
assert.match(
  source('components/user/fundraiser-review-panel.vue'),
  /rel="noopener noreferrer nofollow"/,
)

const migration = source(
  'prisma/migrations/20261212050000_community_fundraisers/migration.sql',
)
assert.doesNotMatch(
  migration,
  /\b(DROP|RENAME|MODIFY)\b/i,
  'migration is additive',
)

console.log('fundraiser contract ok')
