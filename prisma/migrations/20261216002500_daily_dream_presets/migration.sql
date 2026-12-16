CREATE TABLE `DailyDreamPreset` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `userId` INTEGER NOT NULL,
  `presetKey` VARCHAR(80) NOT NULL,
  `revision` INTEGER NOT NULL DEFAULT 1,
  `name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(500) NOT NULL DEFAULT '',
  `coverKey` VARCHAR(80) NULL,
  `input` JSON NOT NULL,
  `isPublic` BOOLEAN NOT NULL DEFAULT false,
  `isMature` BOOLEAN NOT NULL DEFAULT false,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `DailyDreamPreset_userId_presetKey_key` (`userId`, `presetKey`),
  INDEX `DailyDreamPreset_userId_isActive_id_idx` (`userId`, `isActive`, `id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `DailyDreamPresetBatchLine` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `userId` INTEGER NOT NULL,
  `batchKey` VARCHAR(80) NOT NULL,
  `lineKey` VARCHAR(80) NOT NULL,
  `sourceKind` VARCHAR(16) NOT NULL,
  `sourceKey` VARCHAR(80) NOT NULL,
  `sourceRevision` INTEGER NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `quantity` INTEGER NOT NULL,
  `pitchCount` INTEGER NOT NULL,
  `snapshot` JSON NOT NULL,
  `isPublic` BOOLEAN NOT NULL DEFAULT false,
  `isMature` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `DailyDreamPresetBatchLine_userId_batchKey_lineKey_key` (`userId`, `batchKey`, `lineKey`),
  INDEX `DailyDreamPresetBatchLine_userId_id_idx` (`userId`, `id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `DailyDreamPreset` ADD CONSTRAINT `DailyDreamPreset_userId_fkey`
FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `DailyDreamPresetBatchLine` ADD CONSTRAINT `DailyDreamPresetBatchLine_userId_fkey`
FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `DailyDreamRequest`
  ADD COLUMN `presetBatchLineId` INTEGER NULL,
  ADD COLUMN `presetOrdinal` INTEGER NULL;

CREATE UNIQUE INDEX `DailyDreamRequest_presetBatchLineId_presetOrdinal_key`
ON `DailyDreamRequest`(`presetBatchLineId`, `presetOrdinal`);

ALTER TABLE `DailyDreamRequest` ADD CONSTRAINT `DailyDreamRequest_presetBatchLineId_fkey`
FOREIGN KEY (`presetBatchLineId`) REFERENCES `DailyDreamPresetBatchLine`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
