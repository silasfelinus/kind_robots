-- CreateTable
CREATE TABLE `ChatThread` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `partnerKey` VARCHAR(40) NOT NULL,
    `partnerKind` VARCHAR(16) NOT NULL,
    `botId` INTEGER NULL,
    `characterId` INTEGER NULL,
    `origin` VARCHAR(24) NOT NULL DEFAULT 'DIRECT',
    `scene` TEXT NULL,
    `isFavorite` BOOLEAN NOT NULL DEFAULT false,
    `favoriteOrder` INTEGER NULL,
    `unreadCount` INTEGER NOT NULL DEFAULT 0,
    `lastMessageAt` DATETIME(3) NULL,
    `summary` TEXT NULL,
    `muteFirstTexts` BOOLEAN NOT NULL DEFAULT false,

    INDEX `ChatThread_userId_lastMessageAt_idx`(`userId`, `lastMessageAt`),
    INDEX `ChatThread_botId_idx`(`botId`),
    INDEX `ChatThread_characterId_idx`(`characterId`),
    UNIQUE INDEX `ChatThread_userId_partnerKey_key`(`userId`, `partnerKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ChatMessage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `threadId` INTEGER NOT NULL,
    `sender` VARCHAR(16) NOT NULL,
    `kind` VARCHAR(16) NOT NULL DEFAULT 'TEXT',
    `content` TEXT NOT NULL,
    `expression` VARCHAR(24) NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'DONE',
    `textJobId` INTEGER NULL,
    `replyToId` INTEGER NULL,
    `readByUserAt` DATETIME(3) NULL,
    `error` VARCHAR(300) NULL,
    `clientId` VARCHAR(64) NULL,

    UNIQUE INDEX `ChatMessage_textJobId_key`(`textJobId`),
    UNIQUE INDEX `ChatMessage_replyToId_key`(`replyToId`),
    INDEX `ChatMessage_threadId_id_idx`(`threadId`, `id`),
    INDEX `ChatMessage_threadId_sender_status_idx`(`threadId`, `sender`, `status`),
    UNIQUE INDEX `ChatMessage_threadId_clientId_key`(`threadId`, `clientId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ChatMessage` ADD CONSTRAINT `ChatMessage_threadId_fkey` FOREIGN KEY (`threadId`) REFERENCES `ChatThread`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

