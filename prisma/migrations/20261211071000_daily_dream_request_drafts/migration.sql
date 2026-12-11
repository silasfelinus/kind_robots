CREATE TABLE `DailyDreamRequest` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `userId` INTEGER NOT NULL,
  `requestKey` VARCHAR(80) NOT NULL,
  `revision` INTEGER NOT NULL DEFAULT 1,
  `status` VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
  `isPublic` BOOLEAN NOT NULL DEFAULT false,
  `isMature` BOOLEAN NOT NULL DEFAULT false,
  `input` JSON NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `DailyDreamRequest_userId_requestKey_key` (`userId`, `requestKey`),
  INDEX `DailyDreamRequest_userId_status_id_idx` (`userId`, `status`, `id`),
  INDEX `DailyDreamRequest_status_createdAt_idx` (`status`, `createdAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `DailyDreamRequest` ADD CONSTRAINT `DailyDreamRequest_userId_fkey`
FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
