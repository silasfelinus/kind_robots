-- Additive: Save the Plumber time-trial boards. No existing table or row is changed.
CREATE TABLE `PlumberCourseTime` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `courseKey` VARCHAR(32) NOT NULL,
    `revision` VARCHAR(16) NOT NULL,
    `userId` INTEGER NOT NULL,
    `ticks` INTEGER NOT NULL,
    `setAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PlumberCourseTime_courseKey_revision_userId_key`(`courseKey`, `revision`, `userId`),
    INDEX `PlumberCourseTime_courseKey_revision_ticks_setAt_id_idx`(`courseKey`, `revision`, `ticks`, `setAt`, `id`),
    INDEX `PlumberCourseTime_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `PlumberCourseTime`
    ADD CONSTRAINT `PlumberCourseTime_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
