CREATE TABLE `DailyDreamArtSet` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `userId` INTEGER NOT NULL,
  `requestKey` VARCHAR(80) NOT NULL,
  `input` JSON NOT NULL,
  `plan` JSON NOT NULL,
  `isPublic` BOOLEAN NOT NULL DEFAULT false,
  `isMature` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `DailyDreamArtSet_userId_requestKey_key` (`userId`, `requestKey`),
  INDEX `DailyDreamArtSet_userId_id_idx` (`userId`, `id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `DailyDreamArtSet` ADD CONSTRAINT `DailyDreamArtSet_userId_fkey`
FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
