-- Holodeck test walkthrough: the owner's answers (append-only, one row per
-- tap) and the step they are on right now (one row per account).
-- Additive only: two new tables, nothing existing is touched.
-- CreateTable
CREATE TABLE `HolodeckWalkthroughAnswer` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `walkthrough` VARCHAR(64) NOT NULL,
    `scriptVersion` INTEGER NOT NULL,
    `stepId` VARCHAR(64) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `verdict` VARCHAR(16) NOT NULL,
    `choice` VARCHAR(120) NULL,
    `note` TEXT NULL,
    `device` VARCHAR(16) NOT NULL,
    `build` VARCHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `HolodeckWalkthroughAnswer_userId_walkthrough_stepId_id_idx`(`userId`, `walkthrough`, `stepId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `HolodeckWalkthroughStage` (
    `userId` INTEGER NOT NULL,
    `walkthrough` VARCHAR(64) NOT NULL,
    `payload` TEXT NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
