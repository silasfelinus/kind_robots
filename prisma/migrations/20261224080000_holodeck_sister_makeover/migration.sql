-- CreateTable
CREATE TABLE `HolodeckSisterMakeover` (
    `userId` INTEGER NOT NULL,
    `slug` VARCHAR(32) NOT NULL,
    `revision` INTEGER NOT NULL,
    `payload` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`userId`, `slug`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `HolodeckSisterMakeover` ADD CONSTRAINT `HolodeckSisterMakeover_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
