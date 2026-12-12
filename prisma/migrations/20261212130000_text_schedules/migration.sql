-- CreateTable
CREATE TABLE `TextSchedule` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `recurrence` VARCHAR(200) NOT NULL,
    `missedPolicy` VARCHAR(16) NOT NULL DEFAULT 'skip',
    `dueMinutes` INTEGER NOT NULL,
    `provider` VARCHAR(16) NOT NULL,
    `model` VARCHAR(200) NOT NULL,
    `template` TEXT NOT NULL,
    `nextRunAt` DATETIME(3) NOT NULL,
    `lastOccurrenceAt` DATETIME(3) NULL,
    `lastJobId` INTEGER NULL,

    INDEX `TextSchedule_enabled_nextRunAt_idx`(`enabled`, `nextRunAt`),
    INDEX `TextSchedule_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TextScheduleRun` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `scheduleId` INTEGER NOT NULL,
    `occurrenceAt` DATETIME(3) NOT NULL,
    `outcome` VARCHAR(24) NOT NULL,
    `jobId` INTEGER NULL,
    `detail` VARCHAR(300) NULL,

    INDEX `TextScheduleRun_scheduleId_createdAt_idx`(`scheduleId`, `createdAt`),
    UNIQUE INDEX `TextScheduleRun_scheduleId_occurrenceAt_key`(`scheduleId`, `occurrenceAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
