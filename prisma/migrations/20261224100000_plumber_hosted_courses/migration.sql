-- Additive: Save the Plumber maker courses saved to an account. No existing table or row is changed.
CREATE TABLE `PlumberCourse` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `code` VARCHAR(12) NOT NULL,
    `userId` INTEGER NOT NULL,
    `title` VARCHAR(64) NOT NULL,
    `summary` VARCHAR(240) NOT NULL DEFAULT '',
    `theme` INTEGER NOT NULL,
    `tags` VARCHAR(120) NOT NULL DEFAULT '',
    `spoiler` BOOLEAN NOT NULL DEFAULT false,
    `forkable` BOOLEAN NOT NULL DEFAULT true,
    `version` INTEGER NOT NULL DEFAULT 1,
    `publishedAt` DATETIME(3) NULL,
    `removedAt` DATETIME(3) NULL,
    `removedNote` VARCHAR(240) NULL,
    `forkedFromId` INTEGER NULL,

    UNIQUE INDEX `PlumberCourse_code_key`(`code`),
    INDEX `PlumberCourse_userId_updatedAt_idx`(`userId`, `updatedAt`),
    INDEX `PlumberCourse_publishedAt_idx`(`publishedAt`),
    INDEX `PlumberCourse_forkedFromId_idx`(`forkedFromId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `PlumberCourseVersion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `courseId` INTEGER NOT NULL,
    `version` INTEGER NOT NULL,
    `levelId` INTEGER NOT NULL,
    `clearTicks` INTEGER NULL,
    `clearRules` INTEGER NULL,

    INDEX `PlumberCourseVersion_levelId_idx`(`levelId`),
    UNIQUE INDEX `PlumberCourseVersion_courseId_version_key`(`courseId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `PlumberCoursePlay` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `updatedAt` DATETIME(3) NOT NULL,
    `levelId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `clears` INTEGER NOT NULL DEFAULT 0,
    `bestTicks` INTEGER NULL,

    INDEX `PlumberCoursePlay_userId_idx`(`userId`),
    UNIQUE INDEX `PlumberCoursePlay_levelId_userId_key`(`levelId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `PlumberCourseReport` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `courseId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `reason` VARCHAR(16) NOT NULL,
    `detail` VARCHAR(500) NOT NULL DEFAULT '',
    `status` VARCHAR(12) NOT NULL DEFAULT 'OPEN',
    `resolvedAt` DATETIME(3) NULL,
    `resolvedBy` INTEGER NULL,

    INDEX `PlumberCourseReport_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `PlumberCourseReport_userId_idx`(`userId`),
    UNIQUE INDEX `PlumberCourseReport_courseId_userId_key`(`courseId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `PlumberCourse` ADD CONSTRAINT `PlumberCourse_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `PlumberCourse` ADD CONSTRAINT `PlumberCourse_forkedFromId_fkey` FOREIGN KEY (`forkedFromId`) REFERENCES `PlumberCourse`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `PlumberCourseVersion` ADD CONSTRAINT `PlumberCourseVersion_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `PlumberCourse`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `PlumberCourseVersion` ADD CONSTRAINT `PlumberCourseVersion_levelId_fkey` FOREIGN KEY (`levelId`) REFERENCES `PlumberLevel`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `PlumberCoursePlay` ADD CONSTRAINT `PlumberCoursePlay_levelId_fkey` FOREIGN KEY (`levelId`) REFERENCES `PlumberLevel`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `PlumberCoursePlay` ADD CONSTRAINT `PlumberCoursePlay_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `PlumberCourseReport` ADD CONSTRAINT `PlumberCourseReport_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `PlumberCourse`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `PlumberCourseReport` ADD CONSTRAINT `PlumberCourseReport_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

