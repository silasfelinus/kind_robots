-- Rainbow Butterflies pitch picker: visitor style suggestions and found
-- secret styles. Purely additive.

CREATE TABLE `MissionPitchIdea` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `text` VARCHAR(280) NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'new',
    `matchedKind` VARCHAR(16) NOT NULL DEFAULT 'none',
    `matchedSlug` VARCHAR(48) NULL,

    INDEX `MissionPitchIdea_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `MissionPitchIdea_matchedSlug_idx`(`matchedSlug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `MissionPitchUnlock` (
    `slug` VARCHAR(48) NOT NULL,
    `unlockedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `suggestionCount` INTEGER NOT NULL DEFAULT 1,

    PRIMARY KEY (`slug`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
