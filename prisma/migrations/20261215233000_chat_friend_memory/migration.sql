-- CreateTable
CREATE TABLE `PartnerMemory` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `partnerKey` VARCHAR(40) NOT NULL,
    `botId` INTEGER NULL,
    `characterId` INTEGER NULL,
    `kind` VARCHAR(16) NOT NULL DEFAULT 'FACT',
    `content` VARCHAR(500) NOT NULL,
    `importance` INTEGER NOT NULL DEFAULT 3,
    `pinned` BOOLEAN NOT NULL DEFAULT false,
    `recallCount` INTEGER NOT NULL DEFAULT 0,
    `lastRecalledAt` DATETIME(3) NULL,
    `followedUpAt` DATETIME(3) NULL,
    `sourceThreadId` INTEGER NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    INDEX `PartnerMemory_userId_partnerKey_isActive_idx`(`userId`, `partnerKey`, `isActive`),
    FULLTEXT INDEX `PartnerMemory_content_idx`(`content`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PartnerBond` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `partnerKey` VARCHAR(40) NOT NULL,
    `botId` INTEGER NULL,
    `characterId` INTEGER NULL,
    `nickname` VARCHAR(80) NULL,
    `messageCount` INTEGER NOT NULL DEFAULT 0,
    `callCount` INTEGER NOT NULL DEFAULT 0,
    `lastSeenAt` DATETIME(3) NULL,
    `affinity` INTEGER NOT NULL DEFAULT 0,
    `rollingSummary` TEXT NULL,
    `memoryThroughId` INTEGER NOT NULL DEFAULT 0,
    `memoryJobId` INTEGER NULL,
    `memoryJobThrough` INTEGER NULL,
    `lastDigestAt` DATETIME(3) NULL,
    `firstTextJobId` INTEGER NULL,
    `firstTextAt` DATETIME(3) NULL,

    INDEX `PartnerBond_userId_firstTextAt_idx`(`userId`, `firstTextAt`),
    UNIQUE INDEX `PartnerBond_userId_partnerKey_key`(`userId`, `partnerKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

