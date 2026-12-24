-- CreateTable
CREATE TABLE `SoundWorkshopVerdict` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `workshop` VARCHAR(32) NOT NULL,
    `soundId` VARCHAR(64) NOT NULL,
    `soundVersion` INTEGER NOT NULL,
    `soundName` VARCHAR(80) NOT NULL,
    `verdict` VARCHAR(16) NOT NULL,
    `comment` TEXT NULL,
    `settings` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SoundWorkshopVerdict_userId_workshop_soundId_id_idx`(`userId`, `workshop`, `soundId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SoundWorkshopRequest` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `workshop` VARCHAR(32) NOT NULL,
    `text` TEXT NOT NULL,
    `issue` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SoundWorkshopRequest_userId_workshop_id_idx`(`userId`, `workshop`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
