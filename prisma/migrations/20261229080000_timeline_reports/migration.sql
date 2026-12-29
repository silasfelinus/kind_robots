-- Additive: reports about the Timeline of Everything atlas and their audit trail. No existing table or row is changed.
-- CreateTable
CREATE TABLE `TimelineReport` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `code` VARCHAR(12) NOT NULL,
    `userId` INTEGER NOT NULL,
    `kind` VARCHAR(8) NOT NULL,
    `eventId` VARCHAR(120) NULL,
    `reason` VARCHAR(16) NOT NULL,
    `title` VARCHAR(160) NOT NULL DEFAULT '',
    `whenText` VARCHAR(80) NOT NULL DEFAULT '',
    `placeText` VARCHAR(120) NOT NULL DEFAULT '',
    `link` VARCHAR(300) NOT NULL DEFAULT '',
    `comment` VARCHAR(1000) NOT NULL DEFAULT '',
    `status` VARCHAR(12) NOT NULL DEFAULT 'OPEN',
    `reviewNote` VARCHAR(500) NOT NULL DEFAULT '',

    UNIQUE INDEX `TimelineReport_code_key`(`code`),
    INDEX `TimelineReport_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `TimelineReport_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TimelineReportAction` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reportId` INTEGER NOT NULL,
    `actorId` INTEGER NULL,
    `action` VARCHAR(12) NOT NULL,
    `note` VARCHAR(500) NOT NULL DEFAULT '',

    INDEX `TimelineReportAction_reportId_idx`(`reportId`),
    INDEX `TimelineReportAction_actorId_action_createdAt_idx`(`actorId`, `action`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TimelineReport` ADD CONSTRAINT `TimelineReport_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TimelineReportAction` ADD CONSTRAINT `TimelineReportAction_reportId_fkey` FOREIGN KEY (`reportId`) REFERENCES `TimelineReport`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

