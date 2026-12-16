-- AlterTable
ALTER TABLE `ChatThread` ADD COLUMN `callVoice` VARCHAR(40) NULL;

-- CreateTable
CREATE TABLE `ChatCall` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `threadId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `partnerKey` VARCHAR(40) NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'RINGING',
    `artWasBusy` BOOLEAN NOT NULL DEFAULT false,
    `connectedAt` DATETIME(3) NULL,
    `endedAt` DATETIME(3) NULL,
    `heartbeatAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastTurnAt` DATETIME(3) NULL,
    `turnCount` INTEGER NOT NULL DEFAULT 0,
    `endReason` VARCHAR(24) NULL,
    `endedBy` VARCHAR(255) NULL,

    INDEX `ChatCall_status_idx`(`status`),
    INDEX `ChatCall_threadId_id_idx`(`threadId`, `id`),
    INDEX `ChatCall_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
