import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import type { ArtJob } from '~/prisma/generated/prisma/client'
import {
  privateVideoInput,
  videoDraftIntent,
  validPrivateVideoReference,
} from '../serendipityVideo'
import {
  clearPendingVideoReceipt,
  readPendingVideoReceipt,
  savePendingVideoReceipt,
} from '../videoReceiptStorage'
import {
  summarizeVideoGeneratorJob,
  privateVideoRetryDraft,
  videoGeneratorMetadata,
} from '../../server/utils/videoGeneratorJobs'

const job = {
  id: 42,
  status: 'RUNNING',
  engine: 'COMFY',
  projectSlug: null,
  payload: JSON.stringify({
    media: 'video',
    promptString: 'slow orbit of a green robot',
    images: [{ name: 'private.png', imageData: 'secret-source-bytes' }],
    save: { isMature: true, isPublic: false },
    video: {
      model: 'wan',
      width: 768,
      height: 512,
      fps: 16,
      frames: 65,
      durationSeconds: 4,
      outputFormat: 'mp4',
    },
  }),
  createdAt: new Date('2026-10-20T07:00:00Z'),
  updatedAt: new Date('2026-10-20T07:05:00Z'),
  claimedAt: new Date('2026-10-20T07:01:00Z'),
  artImageId: null,
  attempts: 1,
  error: 'Relay retrying',
} as ArtJob

const summary = summarizeVideoGeneratorJob(job)
assert.equal(summary?.id, 42)
assert.equal(summary?.model, 'wan')
assert.equal(summary?.status, 'RUNNING')
assert.equal(summary?.isMature, true)
assert.equal(summary?.attempts, 1)
assert.equal(summary?.frames, 65)
assert.equal(summary?.prompt, 'slow orbit of a green robot')
assert.ok(!JSON.stringify(summary).includes('secret-source-bytes'))
assert.equal(
  summarizeVideoGeneratorJob({
    ...job,
    payload: JSON.stringify({ media: 'video', video: { model: 'wan' } }),
  })?.isMature,
  false,
)

assert.equal(
  videoGeneratorMetadata({ ...job, projectSlug: 'scene-animator' }),
  null,
)
assert.equal(
  videoGeneratorMetadata({ ...job, projectSlug: 'music-video' }),
  null,
)
assert.equal(
  videoGeneratorMetadata({
    ...job,
    payload: JSON.stringify({ media: 'audio', video: { model: 'wan' } }),
  }),
  null,
)
assert.equal(
  videoGeneratorMetadata({
    ...job,
    payload: JSON.stringify({ media: 'video', video: { model: 'unknown' } }),
  }),
  null,
)
assert.equal(
  summarizeVideoGeneratorJob({ ...job, projectSlug: 'video-generator' })?.id,
  42,
)

const getRoute = readFileSync('server/api/video/jobs.get.ts', 'utf8')
const deleteRoute = readFileSync('server/api/video/jobs/[id].delete.ts', 'utf8')
const resubmitRoute = readFileSync(
  'server/api/video/jobs/[id]/resubmit.post.ts',
  'utf8',
)

assert.match(getRoute, /userId: auth\.user\.id/)
assert.match(getRoute, /pageCount/)
assert.match(getRoute, /isMatureByImageId/)
assert.match(getRoute, /userId: auth\.user\.id/)
assert.match(deleteRoute, /userId: auth\.user\.id/)
assert.match(deleteRoute, /status: \{ in: \['DONE', 'FAILED', 'CANCELLED'\] \}/)
assert.match(resubmitRoute, /userId: auth\.user\.id/)
assert.match(resubmitRoute, /authAndGate\(event/)
assert.match(resubmitRoute, /prepareArtJobRetryPayload/)
assert.match(resubmitRoute, /await gate\.commit/)
const source = readFileSync('pages/play/video-generator.vue', 'utf8')
const musicStudio = readFileSync(
  'components/music-video/music-video-studio.vue',
  'utf8',
)
const legacyMusicRoute = readFileSync('pages/play/music-video.vue', 'utf8')
const placements = readFileSync('utils/projectPlacements.ts', 'utf8')
const videoNavigation = readFileSync(
  'content/channels/projects/video-generator.md',
  'utf8',
)
assert.match(source, /<MusicVideoStudio v-if="activePanel === 'music'" \/>/)
assert.match(source, /route\.query\.studio === 'music'/)
assert.match(source, /selectPanel\('music'\)/)
assert.match(source, /delete query\.video/)
assert.match(source, /activePanel === 'music'/)
assert.match(musicStudio, /<MusicVideoGallery v-if="!store\.current" \/>/)
assert.match(musicStudio, /<MusicVideoViewer v-else \/>/)
assert.match(musicStudio, /store\.startWatching\(\)/)
assert.match(musicStudio, /store\.stopWatching\(\)/)
assert.match(musicStudio, /else if \(!id && store\.current\) store\.close\(\)/)
assert.match(legacyMusicRoute, /redirectCode: 301/)
assert.match(legacyMusicRoute, /\.\.\.route\.query, studio: 'music'/)
assert.match(placements, /route: '\/play\/video-generator\?studio=music'/)
assert.match(videoNavigation, /Music Videos tab/)
assert.equal(existsSync('pages/admin/music-video.vue'), false)
assert.equal(existsSync('content/channels/admin/music-video.md'), false)
assert.match(
  readFileSync('nuxt.config.ts', 'utf8'),
  /'\/admin\/music-video': \{[\s\S]*?\/play\/video-generator\?studio=music/,
)
assert.equal(
  readFileSync('content/channels/projects/index.md', 'utf8').includes(
    'Video Studio',
  ),
  true,
)

const store = readFileSync('stores/videoStore.ts', 'utf8')
const queue = readFileSync('server/api/art/enqueue.post.ts', 'utf8')
const recent = readFileSync('server/api/art/queue/recent-images.get.ts', 'utf8')
assert.ok(source.includes('@container kr-scroll kr-container-canvas'))
assert.ok(source.includes('@4xl:grid-cols-2'))
assert.ok(source.includes('max-h-[min(45vh,30rem)]'))
assert.ok(source.includes('overflow-y-auto overscroll-contain'))
assert.ok(source.includes('max-h-[min(65vh,44rem)]'))
assert.match(source, /recentArtFilters/)
assert.match(source, /canShowSelectedClip/)
assert.match(source, /rememberStudioSettings/)
assert.match(
  source,
  /engine.value === 'wan' && selectedWanMode.value === 'ti2v'/,
)
assert.doesNotMatch(source, /!videoStore.isBusy &&/)
assert.match(store, /SETTINGS_STORAGE_KEY/)
assert.match(store, /recentArt.requestId/)
assert.match(store, /pendingReceipts = reactive\(new Map<number, string>\(\)\)/)
assert.match(store, /video-generator:\$\{crypto\.randomUUID\(\)\}/)
assert.match(
  store,
  /'\/api\/video\/generate',\s*\{ method: 'POST', body: JSON\.stringify\(body\) \},\s*1,/,
)
assert.match(store, /'\/api\/art\/queue\/lookup'/)
assert.match(store, /job\.requestKey === requestKey/)
assert.match(store, /if \(revision !== accountRevision\) return/)
assert.match(source, /!videoStore\.pendingSubmissionKey/)
assert.match(source, /videoStore\.recoverSubmission\(\)/)
const privateVideo = {
  requestKey: 'serendipity-video:12345678-1234-1234-1234-123456789abc',
  promptString: 'A robot waves',
  presetId: 'wan-startup-webm',
  firstImageBase64: '',
  isMature: false,
}
const privatePayload = privateVideoInput(privateVideo)
assert.equal(privatePayload.isPublic, false)
assert.equal(privatePayload.engine, 'wan')
assert.equal(privatePayload.videoWanMode, 'ti2v')
assert.equal(privatePayload.outputFormat, 'webm')
assert.equal(privatePayload.projectSlug, 'video-generator')
assert.equal(
  privateVideoInput({
    ...privateVideo,
    firstImageBase64: 'data:image/png;base64,aGVsbG8=',
  }).firstImageBase64,
  'data:image/png;base64,aGVsbG8=',
)
for (const patch of [
  { isPublic: true },
  { presetId: 'ltx-full-quality' },
  { requestKey: 'other-key' },
  { firstImageBase64: 'https://example.test/reference.png' },
  { isMature: 'true' },
  { promptString: '' },
]) {
  assert.throws(() => privateVideoInput({ ...privateVideo, ...patch }))
}
assert.equal(
  videoDraftIntent('Serendipity: generate a video: Robot waves'),
  'Robot waves',
)
assert.equal(videoDraftIntent('find video Robot waves'), null)
assert.equal(videoDraftIntent('Can you generate a video?'), null)
const privateRoute = readFileSync(
  'server/api/serendipity/video.post.ts',
  'utf8',
)
assert.match(privateRoute, /await requireVoiceSettingUser\(event\)/)
assert.match(privateRoute, /!viewerShowsMature\(auth.user\)/)
assert.match(
  privateRoute,
  /event\.\$fetch<VideoGenerateResponse, string>\(\s*'\/api\/video\/generate'/,
)
const companion = readFileSync('components/pages/serendipity-page.vue', 'utf8')
assert.match(companion, /SerendipityVideoWorkbench/)
assert.match(companion, /openVideoDraft\(chatQuestion.value\)/)
const workbench = readFileSync(
  'components/serendipity/serendipity-video-workbench.vue',
  'utf8',
)
assert.match(workbench, /@submit.prevent="submit"/)
assert.match(workbench, /video.generatePrivate\(/)
assert.doesNotMatch(workbench, /localStorage|sessionStorage/)
const receiptEntries = new Map<string, string>()
const receiptStorage = {
  getItem: (key: string) => receiptEntries.get(key) ?? null,
  setItem: (key: string, value: string) => {
    receiptEntries.set(key, value)
  },
  removeItem: (key: string) => {
    receiptEntries.delete(key)
  },
}
const receiptKey = privateVideo.requestKey
const otherKey = 'video-generator:aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
assert.equal(savePendingVideoReceipt(receiptStorage, 1, receiptKey), true)
assert.equal(readPendingVideoReceipt(receiptStorage, 1), receiptKey)
assert.equal(readPendingVideoReceipt(receiptStorage, 2), '')
assert.equal(savePendingVideoReceipt(receiptStorage, 1, otherKey), false)
assert.equal(clearPendingVideoReceipt(receiptStorage, 1, otherKey), false)
assert.equal(savePendingVideoReceipt(receiptStorage, 2, otherKey), true)
assert.equal(
  savePendingVideoReceipt(receiptStorage, 3, 'a private prompt'),
  false,
)
assert.deepEqual([...receiptEntries.values()], [receiptKey, otherKey])
assert.equal(clearPendingVideoReceipt(receiptStorage, 1, receiptKey), true)
assert.equal(readPendingVideoReceipt(receiptStorage, 1), '')
assert.equal(readPendingVideoReceipt(receiptStorage, 2), otherKey)
assert.throws(() => readPendingVideoReceipt(receiptStorage, -1))
assert.match(store, /window\.sessionStorage/)
assert.match(store, /if \(!persistPendingReceipt\(account, requestKey\)\)/)
assert.match(store, /forgetPendingReceipt\(account, requestKey\)/)
assert.match(queue, /WAN TI2V for prompt-only video/)
assert.match(recent, /viewerShowsMature\(preference\)/)
assert.match(recent, /filter === 'mature'/)
console.log(
  'Video generator history, prompt-only, preferences and mature filter contracts passed.',
)

assert.equal(validPrivateVideoReference('data:image/png;base64,aGVsbG8='), true)
assert.equal(
  validPrivateVideoReference('data:image/svg+xml;base64,aGVsbG8='),
  false,
)
assert.equal(
  validPrivateVideoReference('https://example.test/image.png'),
  false,
)
assert.equal(
  validPrivateVideoReference('data:image/png;base64,' + 'A'.repeat(5592412)),
  false,
)
assert.match(
  workbench,
  /video.fetchRecentArt\(canUseMature.value \? 'all' : 'sfw'\)/,
)
assert.match(workbench, /video.loadArtImageFrame\(id\)/)
assert.match(workbench, /item.isMature \|\| frame.isMature/)
assert.match(workbench, /:disabled="referenceMature \|\| retryMature"/)

const cancelRoute = readFileSync(
  'server/api/video/jobs/[id]/cancel.post.ts',
  'utf8',
)
assert.match(cancelRoute, /await requireVoiceSettingUser\(event\)/)
assert.match(cancelRoute, /summary.isMature && !viewerShowsMature\(auth.user\)/)
assert.match(cancelRoute, /job.status !== 'PENDING'/)
assert.match(cancelRoute, /prisma.artJob.updateMany\(/)
assert.match(
  cancelRoute,
  /userId: auth.user.id,\s*status: 'PENDING',\s*claimedAt: null,\s*claimedBy: null,\s*artImageId: null,\s*attempts: job.attempts,\s*payload: job.payload/,
)
assert.match(cancelRoute, /cancelled.count !== 1/)
assert.match(cancelRoute, /job.status === 'CANCELLED'/)
assert.doesNotMatch(
  cancelRoute,
  /deleteMany|releaseLease|prisma.artJob.update\(/,
)
assert.match(store, /async function cancelPendingVideo/)
assert.match(store, /selected.status !== 'PENDING'/)
assert.match(workbench, /selected\?\.status === 'PENDING'/)
assert.match(workbench, /video.cancelPendingVideo\(selected.id\)/)

const retryJob = {
  ...job,
  status: 'FAILED',
  projectSlug: 'video-generator',
  payload: JSON.stringify({
    media: 'video',
    promptString: 'A full original prompt',
    requestKey: privateVideo.requestKey,
    images: [{ name: 'source.png', imageData: 'secret-source-bytes' }],
    save: { isPublic: false, isMature: true },
    video: {
      model: 'wan',
      videoWanMode: 'ti2v',
      presetId: 'wan-startup-webm',
      hasFirstImage: true,
      hasLastImage: false,
      hasLora: false,
      width: 768,
      height: 768,
      fps: 16,
      durationSeconds: 2.5,
      outputFormat: 'webm',
      loop: true,
    },
  }),
} as ArtJob
assert.deepEqual(privateVideoRetryDraft(retryJob), {
  jobId: 42,
  promptString: 'A full original prompt',
  presetId: 'wan-startup-webm',
  isMature: true,
  requiresReference: true,
})
assert.doesNotMatch(
  JSON.stringify(privateVideoRetryDraft(retryJob)),
  /secret-source-bytes/,
)
assert.equal(privateVideoRetryDraft({ ...retryJob, status: 'RUNNING' }), null)
assert.equal(privateVideoRetryDraft({ ...retryJob, artImageId: 1 }), null)
assert.equal(
  privateVideoRetryDraft({ ...retryJob, projectSlug: 'other' }),
  null,
)
const retryPayload = JSON.parse(retryJob.payload)
assert.equal(
  privateVideoRetryDraft({
    ...retryJob,
    payload: JSON.stringify({
      ...retryPayload,
      save: { isPublic: true, isMature: true },
    }),
  }),
  null,
)
assert.equal(
  privateVideoRetryDraft({
    ...retryJob,
    payload: JSON.stringify({
      ...retryPayload,
      video: { ...retryPayload.video, width: 512 },
    }),
  }),
  null,
)
assert.equal(
  privateVideoRetryDraft({
    ...retryJob,
    payload: JSON.stringify({ ...retryPayload, requestKey: 'other' }),
  }),
  null,
)
const retryRoute = readFileSync(
  'server/api/serendipity/video-retry/[id].get.ts',
  'utf8',
)
assert.match(retryRoute, /await requireVoiceSettingUser\(event\)/)
assert.match(retryRoute, /userId: auth.user.id/)
assert.match(retryRoute, /draft.isMature && !viewerShowsMature\(auth.user\)/)
assert.doesNotMatch(retryRoute, /\.create\(|\.update\(|enqueue/)
assert.match(workbench, /retryRequiresReference.value \|\| !!reference.value/)
assert.match(workbench, /video.loadPrivateRetryDraft\(id\)/)
assert.match(store, /revision !== accountRevision/)
