-- "We Gave AI 15 Seconds": films made from forum ideas, and the limits on
-- making them. Additive only.
-- CreateTable
CREATE TABLE `FifteenSecondsFilm` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `status` VARCHAR(12) NOT NULL DEFAULT 'WRITING',
    `title` VARCHAR(160) NOT NULL DEFAULT '',
    `logline` VARCHAR(400) NULL,
    `doc` LONGTEXT NOT NULL,
    `directorId` INTEGER NULL,
    `directorName` VARCHAR(256) NOT NULL,
    `ideaChatId` INTEGER NULL,
    `authorName` VARCHAR(256) NULL,
    `textJobId` INTEGER NULL,
    `uprightArtImageId` INTEGER NULL,
    `wideArtImageId` INTEGER NULL,
    `posterArtImageId` INTEGER NULL,
    `chatId` INTEGER NULL,
    `error` VARCHAR(400) NULL,
    `finishedAt` DATETIME(3) NULL,
    `isPublic` BOOLEAN NOT NULL DEFAULT true,

    INDEX `FifteenSecondsFilm_status_updatedAt_idx`(`status`, `updatedAt`),
    INDEX `FifteenSecondsFilm_isPublic_finishedAt_idx`(`isPublic`, `finishedAt`),
    INDEX `FifteenSecondsFilm_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FifteenSecondsSettings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `dailyLimit` INTEGER NOT NULL DEFAULT 2,
    `smooth` BOOLEAN NOT NULL DEFAULT false,
    `music` BOOLEAN NOT NULL DEFAULT true,
    `wide` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `FifteenSecondsSettings_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
