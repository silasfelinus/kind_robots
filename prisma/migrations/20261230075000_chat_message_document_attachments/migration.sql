CREATE TABLE `ChatMessageAttachment` (
    `messageId` INTEGER NOT NULL,
    `kind` ENUM('PDF', 'TEXT', 'MARKDOWN') NOT NULL,
    `fileName` VARCHAR(140) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `isMature` BOOLEAN NOT NULL DEFAULT true,
    `bytes` MEDIUMBLOB NOT NULL,

    PRIMARY KEY (`messageId`),
    CONSTRAINT `ChatMessageAttachment_size_check`
        CHECK (`sizeBytes` BETWEEN 1 AND 2097152 AND OCTET_LENGTH(`bytes`) = `sizeBytes`),
    CONSTRAINT `ChatMessageAttachment_messageId_fkey`
        FOREIGN KEY (`messageId`) REFERENCES `ChatMessage`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
