-- Additive shared online match storage. Existing accounts and saves are untouched.
CREATE TABLE `AsyncGameMatch` (
  `id` VARCHAR(128) NOT NULL,
  `game` VARCHAR(40) NOT NULL,
  `status` VARCHAR(16) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `revision` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  INDEX `AsyncGameMatch_status_updatedAt_idx`(`status`, `updatedAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AsyncGameMatchMember` (
  `matchId` VARCHAR(128) NOT NULL,
  `userId` INTEGER NOT NULL,
  INDEX `AsyncGameMatchMember_userId_idx`(`userId`),
  PRIMARY KEY (`matchId`, `userId`),
  CONSTRAINT `AsyncGameMatchMember_matchId_fkey` FOREIGN KEY (`matchId`) REFERENCES `AsyncGameMatch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `AsyncGameMatchMember_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
