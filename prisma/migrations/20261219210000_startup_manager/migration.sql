-- Startup Manager: per-game startup loop pool, loop requests, editable
-- loading message decks, and Screen FX startup settings.
-- Additive only: four new tables, nothing existing is touched. With every
-- table empty the site behaves exactly as before.
-- CreateTable
CREATE TABLE `StartupLoop` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `gameKey` VARCHAR(64) NOT NULL,
    `sceneKey` VARCHAR(160) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'RETIRED') NOT NULL DEFAULT 'PENDING',
    `clipAbImageId` INTEGER NULL,
    `clipBaImageId` INTEGER NULL,
    `posterImageId` INTEGER NULL,
    `clipAbJobId` INTEGER NULL,
    `clipBaJobId` INTEGER NULL,
    `src` VARCHAR(764) NULL,
    `durationMs` INTEGER NOT NULL DEFAULT 2000,
    `comment` TEXT NULL,
    `sourceNote` TEXT NULL,
    `sourceLedger` VARCHAR(255) NULL,
    `reviewedById` INTEGER NULL,
    `reviewedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `StartupLoop_gameKey_status_idx`(`gameKey`, `status`),
    UNIQUE INDEX `StartupLoop_gameKey_sceneKey_key`(`gameKey`, `sceneKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StartupLoopRequest` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `gameKey` VARCHAR(64) NOT NULL,
    `note` TEXT NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'OPEN',
    `createdById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `StartupLoopRequest_gameKey_status_idx`(`gameKey`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LoadingMessage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `gameKey` VARCHAR(64) NOT NULL,
    `text` VARCHAR(512) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `LoadingMessage_gameKey_sortOrder_idx`(`gameKey`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ScreenFxSetting` (
    `effectId` VARCHAR(128) NOT NULL,
    `startupEnabled` BOOLEAN NOT NULL DEFAULT true,
    `comment` TEXT NULL,
    `updatedById` INTEGER NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`effectId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
