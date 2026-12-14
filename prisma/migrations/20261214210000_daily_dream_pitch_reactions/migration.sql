CREATE TABLE `DailyDreamPitchReaction` (
  `pitchId` INTEGER NOT NULL,
  `userId` INTEGER NOT NULL,
  `reaction` VARCHAR(16) NOT NULL,
  `updatedAt` DATETIME(3) NOT NULL,
  INDEX `DailyDreamPitchReaction_userId_idx` (`userId`),
  PRIMARY KEY (`pitchId`, `userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `DailyDreamPitchReaction` ADD CONSTRAINT `DailyDreamPitchReaction_pitchId_fkey` FOREIGN KEY (`pitchId`) REFERENCES `DailyDreamPitch`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `DailyDreamPitchReaction` ADD CONSTRAINT `DailyDreamPitchReaction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
