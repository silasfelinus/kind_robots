CREATE TABLE `SerendipityRequest` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `userId` INTEGER NOT NULL,
    `threadId` INTEGER NOT NULL,
    `askedById` INTEGER NOT NULL,
    `confirmedById` INTEGER NULL,
    `service` VARCHAR(20) NOT NULL,
    `choices` TEXT NOT NULL,
    `choice` INTEGER NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'PROPOSED',
    `detail` VARCHAR(300) NULL,
    `expiresAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SerendipityRequest_askedById_key`(`askedById`),
    UNIQUE INDEX `SerendipityRequest_confirmedById_key`(`confirmedById`),
    INDEX `SerendipityRequest_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `SerendipityRequest_threadId_status_idx`(`threadId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
