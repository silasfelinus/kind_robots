CREATE TABLE `SerendipityCommand` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `userId` INTEGER NOT NULL,
  `phrase` VARCHAR(100) NOT NULL,
  `action` VARCHAR(32) NOT NULL,
  `instruction` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `SerendipityCommand_userId_phrase_key` (`userId`, `phrase`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SerendipityCommand` ADD CONSTRAINT `SerendipityCommand_userId_fkey`
FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
