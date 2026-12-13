CREATE TABLE `DailyDreamFeedback` (
  `requestId` INTEGER NOT NULL,
  `userId` INTEGER NOT NULL,
  `vote` INTEGER NOT NULL DEFAULT 0,
  `reaction` VARCHAR(16) NULL,
  `updatedAt` DATETIME(3) NOT NULL,
  INDEX `DailyDreamFeedback_userId_idx` (`userId`),
  PRIMARY KEY (`requestId`, `userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `DailyDreamComment` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `requestId` INTEGER NOT NULL,
  `userId` INTEGER NOT NULL,
  `commentKey` VARCHAR(80) NOT NULL,
  `body` VARCHAR(1000) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `DailyDreamComment_requestId_userId_commentKey_key` (`requestId`, `userId`, `commentKey`),
  INDEX `DailyDreamComment_requestId_id_idx` (`requestId`, `id`),
  INDEX `DailyDreamComment_userId_idx` (`userId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `DailyDreamFeedback` ADD CONSTRAINT `DailyDreamFeedback_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `DailyDreamRequest`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `DailyDreamFeedback` ADD CONSTRAINT `DailyDreamFeedback_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `DailyDreamComment` ADD CONSTRAINT `DailyDreamComment_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `DailyDreamRequest`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `DailyDreamComment` ADD CONSTRAINT `DailyDreamComment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
