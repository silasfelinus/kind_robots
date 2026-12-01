-- Additive: Slime City Radio entries and voiced segment audio (slime-city/t-082).
-- CREATE TABLE only; running builds never read these tables.
CREATE TABLE `SlimeRadioEntry` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    `slug` VARCHAR(128) NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `segmentType` VARCHAR(32) NULL,
    `station` VARCHAR(64) NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `artist` VARCHAR(255) NOT NULL DEFAULT '',
    `pitch` TEXT NOT NULL,
    `genre` VARCHAR(255) NOT NULL DEFAULT '',
    `styleTags` TEXT NOT NULL,
    `doc` LONGTEXT NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `audioStatus` VARCHAR(16) NOT NULL DEFAULT 'NONE',
    `audioJobId` INTEGER NULL,
    `audioArtImageId` INTEGER NULL,
    `audioError` TEXT NULL,
    `audioUpdatedAt` DATETIME(3) NULL,

    UNIQUE INDEX `SlimeRadioEntry_slug_key`(`slug`),
    INDEX `SlimeRadioEntry_station_sortOrder_idx`(`station`, `sortOrder`),
    INDEX `SlimeRadioEntry_kind_isActive_idx`(`kind`, `isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SlimeRadioAudio` (
    `entryId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    `contentType` VARCHAR(64) NOT NULL,
    `byteLength` INTEGER NOT NULL,
    `durationSec` DOUBLE NOT NULL,
    `recipe` VARCHAR(255) NOT NULL,
    `audioData` MEDIUMBLOB NOT NULL,

    PRIMARY KEY (`entryId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
