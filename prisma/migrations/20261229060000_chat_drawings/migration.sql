CREATE TABLE `ChatDrawing` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `threadId` INTEGER NOT NULL,
    `askedById` INTEGER NOT NULL,
    `messageId` INTEGER NOT NULL,
    `artJobId` INTEGER NOT NULL,
    `subject` TEXT NOT NULL,
    `isMature` BOOLEAN NOT NULL DEFAULT false,
    `landedAt` DATETIME(3) NULL,
    `artImageId` INTEGER NULL,
    `pictureMessageId` INTEGER NULL,

    UNIQUE INDEX `ChatDrawing_askedById_key`(`askedById`),
    UNIQUE INDEX `ChatDrawing_messageId_key`(`messageId`),
    UNIQUE INDEX `ChatDrawing_artJobId_key`(`artJobId`),
    UNIQUE INDEX `ChatDrawing_pictureMessageId_key`(`pictureMessageId`),
    INDEX `ChatDrawing_userId_landedAt_createdAt_idx`(`userId`, `landedAt`, `createdAt`),
    INDEX `ChatDrawing_threadId_id_idx`(`threadId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ChatDrawing` ADD CONSTRAINT `ChatDrawing_threadId_fkey` FOREIGN KEY (`threadId`) REFERENCES `ChatThread`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
