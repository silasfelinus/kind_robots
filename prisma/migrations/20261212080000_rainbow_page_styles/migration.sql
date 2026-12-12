-- CreateTable
CREATE TABLE `RainbowPageRequest` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `note` VARCHAR(600) NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    `flagged` VARCHAR(200) NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `leaseToken` VARCHAR(64) NULL,
    `leaseOwner` VARCHAR(80) NULL,
    `leaseExpiresAt` DATETIME(3) NULL,
    `processedAt` DATETIME(3) NULL,
    `processedBy` VARCHAR(80) NULL,
    `resultStyleId` INTEGER NULL,
    `agentSummary` VARCHAR(400) NULL,
    `rejectReason` VARCHAR(300) NULL,

    UNIQUE INDEX `RainbowPageRequest_leaseToken_key`(`leaseToken`),
    INDEX `RainbowPageRequest_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `RainbowPageRequest_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RainbowPageStyle` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `theme` JSON NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT false,
    `source` VARCHAR(16) NOT NULL,
    `sourceId` VARCHAR(80) NULL,
    `requestId` INTEGER NULL,
    `revertedFromId` INTEGER NULL,
    `bannerPrompt` VARCHAR(600) NULL,
    `bannerArtJobId` INTEGER NULL,

    INDEX `RainbowPageStyle_userId_isActive_idx`(`userId`, `isActive`),
    INDEX `RainbowPageStyle_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `RainbowPageStyle_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
