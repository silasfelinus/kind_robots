CREATE TABLE `DailyDreamRecipeRun` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `userId` INTEGER NOT NULL,
  `requestKey` VARCHAR(80) NOT NULL,
  `requestDigest` CHAR(64) NOT NULL,
  `snapshot` JSON NOT NULL,
  `snapshotDigest` CHAR(64) NOT NULL,
  `revision` INTEGER NOT NULL DEFAULT 1,
  `status` VARCHAR(32) NOT NULL DEFAULT 'PREPARED',
  `isPublic` BOOLEAN NOT NULL DEFAULT false,
  `isMature` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `DailyDreamRecipeRun_userId_requestKey_key` (`userId`, `requestKey`),
  INDEX `DailyDreamRecipeRun_userId_id_idx` (`userId`, `id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `DailyDreamRecipeRun` ADD CONSTRAINT `DailyDreamRecipeRun_userId_fkey`
FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
