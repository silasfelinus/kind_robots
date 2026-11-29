-- Data only, additive: adopt the five Zuzu cast LoRAs (trained by hand on the render box,
-- comic-creator t-016) into LoRA Studio as site LoRAs. Each row is inserted only when its
-- Resource exists and no LoRA Studio row already links that Resource or trigger, so it is
-- safe to replay and safe if any were adopted by hand first. Resources are not changed.

INSERT INTO `LoraTraining` (
    `status`, `source`, `name`, `trigger`, `version`, `classWord`, `kind`, `identityTags`,
    `architecture`, `baseModel`, `settings`, `images`, `samplePlan`, `notes`, `isMature`,
    `outputFile`, `resourceId`, `finishedAt`, `userId`, `updatedAt`
)
SELECT 'DONE', 'ADOPTED', 'Zuzu', 'zuzukoala', 1, 'koala', 'CHARACTER', 'anthro koala, male, grey fur, rust-brown poncho, orange zigzag trim, orange sash, dark brown trousers, wide straw hat, katana on back',
    'SDXL', 'Illustrious/arthemyWesternArt_v30.safetensors', '{"epochs":10,"repeats":10,"networkDim":16,"networkAlpha":8,"learningRate":0.0001,"textEncoderLearningRate":0,"resolution":1024,"batchSize":1,"optimizer":"AdamW8bit","lrScheduler":"cosine","saveEveryNEpochs":2,"flipAugment":false,"shuffleCaption":false,"keepTokens":1,"noiseOffset":0,"minSnrGamma":0,"seed":42}', '[]', '{"styles":["photo","watercolor","anime","oil","ink","render3d","sketch","pixel"],"strength":0.8,"imagesPerStyle":1,"checkpoints":[]}',
    'Trained 2026-10-11 on Ferngrotto with kohya sd-scripts (comic-creator t-016, train_all.ps1): 17 images, 10 epochs, final epoch picked. Default cast LoRA for the comic, gamebook, Shifting Lands, music videos and comic-film (Silas, 2026-10-11); not the pinball, fighting game or 2D game. On-model: hat, poncho, scarf, single katana across the back; the final epoch keeps the zigzag trim. Does not stack: beside any second LoRA it draws two koalas or swaps features, so give a two-character render an explicit LoRA list or keep Zuzu alone in frame. Epoch-6 checkpoint: Resource 4591.', r.`isMature`, r.`localPath`, r.`id`, CURRENT_TIMESTAMP(3), COALESCE(r.`userId`, 1),
    CURRENT_TIMESTAMP(3)
FROM `Resource` r
WHERE r.`id` = 4593
  AND NOT EXISTS (SELECT 1 FROM `LoraTraining` t WHERE t.`resourceId` = 4593 OR t.`trigger` = 'zuzukoala');

INSERT INTO `LoraTraining` (
    `status`, `source`, `name`, `trigger`, `version`, `classWord`, `kind`, `identityTags`,
    `architecture`, `baseModel`, `settings`, `images`, `samplePlan`, `notes`, `isMature`,
    `outputFile`, `resourceId`, `finishedAt`, `userId`, `updatedAt`
)
SELECT 'DONE', 'ADOPTED', 'Zuzu''s sister', 'zkasister', 1, 'fennec', 'CHARACTER', 'anthro fennec fox, female, young, enormous ears, sand-colored fur, ragged pale dress, bandaged wrists',
    'SDXL', 'Illustrious/arthemyWesternArt_v30.safetensors', '{"epochs":10,"repeats":10,"networkDim":16,"networkAlpha":8,"learningRate":0.0001,"textEncoderLearningRate":0,"resolution":1024,"batchSize":1,"optimizer":"AdamW8bit","lrScheduler":"cosine","saveEveryNEpochs":2,"flipAugment":false,"shuffleCaption":false,"keepTokens":1,"noiseOffset":0,"minSnrGamma":0,"seed":42}', '[]', '{"styles":["photo","watercolor","anime","oil","ink","render3d","sketch","pixel"],"strength":0.8,"imagesPerStyle":1,"checkpoints":[]}',
    'Trained 2026-10-11 on Ferngrotto with kohya sd-scripts (comic-creator t-016, train_all.ps1): 17 images, 10 epochs, final epoch picked. Default cast LoRA for the comic, gamebook, Shifting Lands, music videos and comic-film (Silas, 2026-10-11); not the pinball, fighting game or 2D game. On-model: ears, ragged dress, bandaged wrists, hard stare. Epoch-6 checkpoint: Resource 4581.', r.`isMature`, r.`localPath`, r.`id`, CURRENT_TIMESTAMP(3), COALESCE(r.`userId`, 1),
    CURRENT_TIMESTAMP(3)
FROM `Resource` r
WHERE r.`id` = 4583
  AND NOT EXISTS (SELECT 1 FROM `LoraTraining` t WHERE t.`resourceId` = 4583 OR t.`trigger` = 'zkasister');

INSERT INTO `LoraTraining` (
    `status`, `source`, `name`, `trigger`, `version`, `classWord`, `kind`, `identityTags`,
    `architecture`, `baseModel`, `settings`, `images`, `samplePlan`, `notes`, `isMature`,
    `outputFile`, `resourceId`, `finishedAt`, `userId`, `updatedAt`
)
SELECT 'DONE', 'ADOPTED', 'Zuzu''s little brother', 'zkatoddler', 1, 'fennec', 'CHARACTER', 'anthro fennec fox, toddler, enormous ears, sand-colored fur, ragged checked tunic, bandaged paw',
    'SDXL', 'Illustrious/arthemyWesternArt_v30.safetensors', '{"epochs":10,"repeats":10,"networkDim":16,"networkAlpha":8,"learningRate":0.0001,"textEncoderLearningRate":0,"resolution":1024,"batchSize":1,"optimizer":"AdamW8bit","lrScheduler":"cosine","saveEveryNEpochs":2,"flipAugment":false,"shuffleCaption":false,"keepTokens":1,"noiseOffset":0,"minSnrGamma":0,"seed":42}', '[]', '{"styles":["photo","watercolor","anime","oil","ink","render3d","sketch","pixel"],"strength":0.8,"imagesPerStyle":1,"checkpoints":[]}',
    'Trained 2026-10-11 on Ferngrotto with kohya sd-scripts (comic-creator t-016, train_all.ps1): 17 images, 10 epochs, final epoch picked. Default cast LoRA for the comic, gamebook, Shifting Lands, music videos and comic-film (Silas, 2026-10-11); not the pinball, fighting game or 2D game. On-model: checked tunic, sash, bandaged paws, frightened eyes. Epoch-6 checkpoint: Resource 4586.', r.`isMature`, r.`localPath`, r.`id`, CURRENT_TIMESTAMP(3), COALESCE(r.`userId`, 1),
    CURRENT_TIMESTAMP(3)
FROM `Resource` r
WHERE r.`id` = 4588
  AND NOT EXISTS (SELECT 1 FROM `LoraTraining` t WHERE t.`resourceId` = 4588 OR t.`trigger` = 'zkatoddler');

INSERT INTO `LoraTraining` (
    `status`, `source`, `name`, `trigger`, `version`, `classWord`, `kind`, `identityTags`,
    `architecture`, `baseModel`, `settings`, `images`, `samplePlan`, `notes`, `isMature`,
    `outputFile`, `resourceId`, `finishedAt`, `userId`, `updatedAt`
)
SELECT 'DONE', 'ADOPTED', 'The coyote', 'zkacoyote', 1, 'coyote', 'CHARACTER', 'anthro coyote, male, eyepatch over right eye, battered brown hat, tattered olive riding coat, revolver holstered on right hip, thin',
    'SDXL', 'Illustrious/arthemyWesternArt_v30.safetensors', '{"epochs":10,"repeats":10,"networkDim":16,"networkAlpha":8,"learningRate":0.0001,"textEncoderLearningRate":0,"resolution":1024,"batchSize":1,"optimizer":"AdamW8bit","lrScheduler":"cosine","saveEveryNEpochs":2,"flipAugment":false,"shuffleCaption":false,"keepTokens":1,"noiseOffset":0,"minSnrGamma":0,"seed":42}', '[]', '{"styles":["photo","watercolor","anime","oil","ink","render3d","sketch","pixel"],"strength":0.8,"imagesPerStyle":1,"checkpoints":[]}',
    'Trained 2026-10-11 on Ferngrotto with kohya sd-scripts (comic-creator t-016, train_all.ps1): 19 images, 10 epochs, final epoch picked. Default cast LoRA for the comic, gamebook, Shifting Lands, music videos and comic-film (Silas, 2026-10-11); not the pinball, fighting game or 2D game. Face, hat, coat, eyepatch and right-hip holster are on-model, but it always draws two hands: only 2 of 19 training images showed the stump. A v2 with stump renders was planned (comic-creator t-023) and cancelled with the retired project; retrain here to fix it. Epoch-6 checkpoint: Resource 4576.', r.`isMature`, r.`localPath`, r.`id`, CURRENT_TIMESTAMP(3), COALESCE(r.`userId`, 1),
    CURRENT_TIMESTAMP(3)
FROM `Resource` r
WHERE r.`id` = 4578
  AND NOT EXISTS (SELECT 1 FROM `LoraTraining` t WHERE t.`resourceId` = 4578 OR t.`trigger` = 'zkacoyote');

INSERT INTO `LoraTraining` (
    `status`, `source`, `name`, `trigger`, `version`, `classWord`, `kind`, `identityTags`,
    `architecture`, `baseModel`, `settings`, `images`, `samplePlan`, `notes`, `isMature`,
    `outputFile`, `resourceId`, `finishedAt`, `userId`, `updatedAt`
)
SELECT 'DONE', 'ADOPTED', 'The abbess', 'zkaabbess', 1, 'otter', 'CHARACTER', 'anthro otter, female, elderly, nun, black habit, white wimple, flat round face, brown fur',
    'SDXL', 'Illustrious/arthemyWesternArt_v30.safetensors', '{"epochs":10,"repeats":10,"networkDim":16,"networkAlpha":8,"learningRate":0.0001,"textEncoderLearningRate":0,"resolution":1024,"batchSize":1,"optimizer":"AdamW8bit","lrScheduler":"cosine","saveEveryNEpochs":2,"flipAugment":false,"shuffleCaption":false,"keepTokens":1,"noiseOffset":0,"minSnrGamma":0,"seed":42}', '[]', '{"styles":["photo","watercolor","anime","oil","ink","render3d","sketch","pixel"],"strength":0.8,"imagesPerStyle":1,"checkpoints":[]}',
    'Trained 2026-10-11 on Ferngrotto with kohya sd-scripts (comic-creator t-016, train_all.ps1): 17 images, 10 epochs, final epoch picked. Default cast LoRA for the comic, gamebook, Shifting Lands, music videos and comic-film (Silas, 2026-10-11); not the pinball, fighting game or 2D game. Does not stack: beside anyone else she gets a human face, so keep her alone in frame or give an explicit LoRA list. Epoch-6 checkpoint: Resource 4573.', r.`isMature`, r.`localPath`, r.`id`, CURRENT_TIMESTAMP(3), COALESCE(r.`userId`, 1),
    CURRENT_TIMESTAMP(3)
FROM `Resource` r
WHERE r.`id` = 4595
  AND NOT EXISTS (SELECT 1 FROM `LoraTraining` t WHERE t.`resourceId` = 4595 OR t.`trigger` = 'zkaabbess');
