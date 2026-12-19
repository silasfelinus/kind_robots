-- Serendipity God Button (t-046): presets, single-row effective state, audit.
-- Additive only: three new tables, nothing existing is touched. No override is
-- active until the owner applies one.
-- CreateTable
CREATE TABLE `GlobalOverridePreset` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(80) NOT NULL,
    `audience` VARCHAR(24) NOT NULL,
    `durationMinutes` INTEGER NOT NULL,
    `message` VARCHAR(240) NOT NULL,
    `settings` JSON NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `retiredAt` DATETIME(3) NULL,
    `createdById` INTEGER NOT NULL,
    `updatedById` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `GlobalOverridePreset_retiredAt_idx`(`retiredAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GlobalOverrideState` (
    `id` INTEGER NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `presetId` INTEGER NULL,
    `name` VARCHAR(80) NULL,
    `audience` VARCHAR(24) NULL,
    `message` VARCHAR(240) NULL,
    `settings` JSON NULL,
    `durationMinutes` INTEGER NULL,
    `appliedById` INTEGER NULL,
    `appliedAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GlobalOverrideAudit` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `operation` VARCHAR(16) NOT NULL,
    `actorId` INTEGER NOT NULL,
    `presetId` INTEGER NULL,
    `previousRevision` INTEGER NOT NULL,
    `revision` INTEGER NOT NULL,
    `expired` BOOLEAN NOT NULL DEFAULT false,
    `snapshot` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GlobalOverrideAudit_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

