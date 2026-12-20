-- Holodeck companion looks: one shared row per sister (Serendipity, Sabrina).
-- Additive only: a new table, nothing existing is touched. Until the owner
-- saves a look, each sister uses her built-in default.
-- CreateTable
CREATE TABLE `HolodeckCompanionAvatar` (
    `slug` VARCHAR(32) NOT NULL,
    `revision` INTEGER NOT NULL,
    `payload` TEXT NOT NULL,
    `updatedById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`slug`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
