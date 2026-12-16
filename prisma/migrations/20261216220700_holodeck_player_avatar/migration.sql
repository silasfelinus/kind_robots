CREATE TABLE `HolodeckPlayerAvatar` (
  `userId` INTEGER NOT NULL,
  `revision` INTEGER NOT NULL,
  `payload` TEXT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `HolodeckPlayerAvatar` ADD CONSTRAINT `HolodeckPlayerAvatar_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
