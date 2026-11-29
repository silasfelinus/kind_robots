-- Additive: Bespoke Abode gallery shares, likes and weekly contest votes.
-- New tables only; the running build never reads them.
-- CreateTable
CREATE TABLE `AbodeShare` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `userId` INTEGER NOT NULL,
    `title` VARCHAR(64) NOT NULL,
    `theme` VARCHAR(24) NOT NULL,
    `pieces` INTEGER NOT NULL DEFAULT 0,
    `payload` MEDIUMTEXT NOT NULL,
    `likes` INTEGER NOT NULL DEFAULT 0,
    `visits` INTEGER NOT NULL DEFAULT 0,
    `contestKey` VARCHAR(16) NULL,
    `rating` DOUBLE NOT NULL DEFAULT 1000,
    `matches` INTEGER NOT NULL DEFAULT 0,
    `hiddenAt` DATETIME(3) NULL,

    INDEX `AbodeShare_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `AbodeShare_createdAt_idx`(`createdAt`),
    INDEX `AbodeShare_contestKey_rating_idx`(`contestKey`, `rating`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AbodeLike` (
    `userId` INTEGER NOT NULL,
    `shareId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AbodeLike_shareId_idx`(`shareId`),
    PRIMARY KEY (`userId`, `shareId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AbodeVote` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `contestKey` VARCHAR(16) NOT NULL,
    `winnerId` INTEGER NOT NULL,
    `loserId` INTEGER NOT NULL,

    INDEX `AbodeVote_contestKey_idx`(`contestKey`),
    INDEX `AbodeVote_userId_createdAt_idx`(`userId`, `createdAt`),
    UNIQUE INDEX `AbodeVote_userId_winnerId_loserId_key`(`userId`, `winnerId`, `loserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AbodeLike` ADD CONSTRAINT `AbodeLike_shareId_fkey` FOREIGN KEY (`shareId`) REFERENCES `AbodeShare`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

