// /utils/scripts/verifyLoraTraining.test.ts
//
// LoRA Studio contract. The render box (conductor ops/home-server/
// lora_train_agent.py) trusts these values to build a kohya command line, so
// out-of-range settings must clamp here rather than reach a 12 GB card; the
// sample prompts go through /api/art/enqueue, so every one must pass the art
// prompt contract or a finished LoRA would come back with no samples; and the
// training images are often photos of real people, so the /images route must
// keep images/lora/ admin-only.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkArtPromptContract } from '../../server/utils/artPromptContract'
import {
  buildLoraCaption,
  buildLoraSamplePrompt,
  DEFAULT_LORA_SAMPLE_STYLE_KEYS,
  defaultLoraTrainingSettings,
  estimateLoraTrainingSteps,
  isLoraTrainingImageFile,
  isValidLoraFolderName,
  isValidLoraTrigger,
  LORA_SAMPLE_STYLES,
  LORA_TRAINING_KINDS,
  loraOutputName,
  loraSampleLanes,
  normalizeLoraFolderName,
  normalizeLoraSamplePlan,
  normalizeLoraTrainingImages,
  normalizeLoraTrainingSettings,
  normalizeLoraTrigger,
} from '../loraTraining'

const clamped = normalizeLoraTrainingSettings(
  {
    epochs: 500,
    repeats: 0,
    networkDim: 4096,
    networkAlpha: 9999,
    learningRate: 5,
    textEncoderLearningRate: -1,
    resolution: 1000,
    batchSize: 64,
    optimizer: 'rm -rf',
    lrScheduler: 'cosine',
    noiseOffset: 3,
  },
  'SDXL',
  'CHARACTER',
)
assert.equal(clamped.epochs, 40, 'epochs clamp to 40')
assert.equal(clamped.repeats, 1, 'repeats clamp to 1')
assert.equal(clamped.networkDim, 128, 'dim clamps to 128')
assert.equal(clamped.networkAlpha, 128, 'alpha never exceeds dim')
assert.equal(clamped.learningRate, 0.01, 'learning rate clamps')
assert.equal(clamped.textEncoderLearningRate, 0, 'text encoder LR floors at 0')
assert.equal(clamped.resolution % 64, 0, 'resolution snaps to a multiple of 64')
assert.equal(clamped.batchSize, 4, 'batch clamps to 4 on a 12 GB card')
assert.equal(clamped.optimizer, 'AdamW8bit', 'unknown optimizer falls back')
assert.equal(clamped.lrScheduler, 'cosine', 'known scheduler is kept')
assert.equal(clamped.noiseOffset, 0.2, 'noise offset clamps')

const flux = normalizeLoraTrainingSettings(
  { textEncoderLearningRate: 0.0001 },
  'FLUX',
  'CHARACTER',
)
assert.equal(flux.textEncoderLearningRate, 0, 'FLUX never trains the T5/CLIP')
assert.equal(defaultLoraTrainingSettings('SD15').resolution, 512)
assert.equal(
  defaultLoraTrainingSettings('SDXL', 'CHARACTER').flipAugment,
  false,
)
assert.equal(defaultLoraTrainingSettings('SDXL', 'STYLE').flipAugment, true)

assert.equal(normalizeLoraTrigger(' Super Kate! '), 'super_kate')
assert.ok(isValidLoraTrigger('skkate'))
assert.ok(!isValidLoraTrigger('1kate'), 'a trigger starts with a letter')
assert.ok(!isValidLoraTrigger('ab'), 'a trigger has at least three characters')
assert.equal(loraOutputName('skkate', 2), 'skkate_v2')

assert.ok(isValidLoraFolderName('superkate'))
assert.ok(!isValidLoraFolderName('../etc'))
assert.ok(!isValidLoraFolderName('.hidden'))
assert.equal(normalizeLoraFolderName('Super Kate 2026'), 'Super-Kate-2026')

assert.ok(isLoraTrainingImageFile('kate-01.PNG'))
assert.ok(!isLoraTrainingImageFile('../kate.png'), 'no traversal')
assert.ok(!isLoraTrainingImageFile('kate.txt'))
assert.ok(!isLoraTrainingImageFile('.kate.png'))

const images = normalizeLoraTrainingImages([
  { file: 'a.png', caption: '  smiling,   outdoors ' },
  { file: 'a.png', caption: 'duplicate' },
  { file: '../b.png' },
  'c.webp',
])
assert.deepEqual(images, [
  { file: 'a.png', caption: 'smiling, outdoors' },
  { file: 'c.webp', caption: '' },
])

assert.equal(
  buildLoraCaption(
    'skkate',
    'woman',
    'rainbow hair, Freckles',
    'smiling, freckles',
  ),
  'skkate, woman, rainbow hair, Freckles, smiling',
  'trigger first, then class, identity, image tags; duplicates dropped',
)

assert.equal(
  estimateLoraTrainingSteps(17, { epochs: 10, repeats: 10, batchSize: 1 }),
  1700,
  'matches the 17-image Zuzu sets: 170 steps per epoch',
)

const plan = normalizeLoraSamplePlan({ styles: ['photo', 'nope'], strength: 9 })
assert.deepEqual(plan.styles, ['photo'])
assert.equal(plan.strength, 1.5)
assert.deepEqual(
  normalizeLoraSamplePlan({}).styles,
  DEFAULT_LORA_SAMPLE_STYLE_KEYS,
  'an empty plan samples the default spread of styles',
)
assert.ok(
  DEFAULT_LORA_SAMPLE_STYLE_KEYS.length >= 6,
  'samples show a real variety of styles',
)

assert.deepEqual(
  loraSampleLanes('SDXL', 'Illustrious/a.safetensors', [
    'Illustrious/a.safetensors',
    'SDXL/b.safetensors',
  ]).map((lane) => lane.checkpoint),
  ['Illustrious/a.safetensors', 'SDXL/b.safetensors'],
)
assert.equal(
  loraSampleLanes('FLUX', 'flux1-dev.safetensors', [])[0]?.engine,
  'krea2',
)
assert.equal(loraSampleLanes('SDXL', '', []).length, 0)

for (const kind of LORA_TRAINING_KINDS) {
  for (const style of LORA_SAMPLE_STYLES) {
    const prompt = buildLoraSamplePrompt(
      kind,
      'skkate',
      kind === 'STYLE' ? 'art style' : 'woman',
      'rainbow hair, freckles',
      style,
    )
    assert.ok(
      prompt.startsWith('skkate'),
      `${kind}/${style.key} leads with the trigger`,
    )
    const violations = checkArtPromptContract({ prompt })
    assert.deepEqual(
      violations,
      [],
      `${kind}/${style.key} sample prompt passes the art prompt contract: ${prompt}`,
    )
  }
}

const imagesRoute = readFileSync(
  'server/routes/images/[...path].get.ts',
  'utf8',
)
assert.match(
  imagesRoute,
  /LORA_TRAINING_PREFIX = '\/images\/lora\/'[\s\S]*servedPath\.startsWith\(LORA_TRAINING_PREFIX\)[\s\S]*decide\(event, null\)/,
  'images/lora/ training sets are admin-only on the /images route',
)

const claim = readFileSync('server/api/lora/training/claim.post.ts', 'utf8')
assert.match(claim, /requireLoraOperator/, 'claim needs machine credentials')
assert.match(
  claim,
  /orderBy: \[\{ priority: 'desc' \}, \{ id: 'asc' \}\]/,
  'trainings claim in the same order as ArtJobs',
)

const tab = readFileSync('content/channels/admin/lora-studio.md', 'utf8')
assert.match(tab, /route: \/admin\/lora-studio/)
assert.match(tab, /requiredRole: ADMIN/)
assert.doesNotMatch(
  tab,
  /navigation: false/,
  'LoRA Studio is a discoverable admin tab',
)

const adoptZuzu = readFileSync(
  'prisma/migrations/20261128130000_adopt_zuzu_cast_loras/migration.sql',
  'utf8',
)
const adoptedRows = adoptZuzu.split('INSERT INTO `LoraTraining`').slice(1)
assert.equal(adoptedRows.length, 5, 'adopts the five Zuzu cast LoRAs')
for (const row of adoptedRows) {
  const json = [...row.matchAll(/'(\{[^']*\})'/g)].map((match) =>
    JSON.parse(match[1] ?? '{}'),
  )
  const [settings, samplePlan] = json
  assert.deepEqual(
    normalizeLoraTrainingSettings(settings, 'SDXL', 'CHARACTER'),
    settings,
    'adopted settings survive the app normalizer unchanged',
  )
  assert.deepEqual(normalizeLoraSamplePlan(samplePlan), samplePlan)
  assert.match(
    row,
    /AND NOT EXISTS \(SELECT 1 FROM `LoraTraining` t WHERE t\.`resourceId` = \d+ OR t\.`trigger` = '[a-z]+'\)/,
    'each adoption is idempotent and skips a LoRA already adopted by hand',
  )
}

const datasetImport = readFileSync(
  'server/api/lora/training/datasets/[trigger].post.ts',
  'utf8',
)
assert.match(
  datasetImport,
  /requireLoraOperator/,
  'dataset import accepts admin or render-box credentials',
)
assert.match(
  datasetImport,
  /saveLoraUploads\(folder, uploads, true\)/,
  'a re-run overwrites the same files instead of piling up copies',
)
assert.match(
  datasetImport,
  /!editable && row\.source !== 'ADOPTED'/,
  'a LoRA trained here or on the render box keeps the dataset it was trained on',
)

console.log('verifyLoraTraining: ok')
