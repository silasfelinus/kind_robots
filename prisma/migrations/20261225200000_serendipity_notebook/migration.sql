CREATE TABLE `SerendipityNote` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `requestId` VARCHAR(36) NOT NULL,
    `body` TEXT NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'PLANNING',
    `allowDelegate` BOOLEAN NOT NULL DEFAULT false,
    `plannedLines` INTEGER NOT NULL DEFAULT 0,
    `planAttempts` INTEGER NOT NULL DEFAULT 0,
    `planJobId` INTEGER NULL,
    `planError` VARCHAR(300) NULL,
    `settledAt` DATETIME(3) NULL,

    UNIQUE INDEX `SerendipityNote_userId_requestId_key`(`userId`, `requestId`),
    INDEX `SerendipityNote_status_id_idx`(`status`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SerendipityNoteAction` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
    `noteId` INTEGER NOT NULL,
    `position` INTEGER NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `tool` VARCHAR(40) NULL,
    `title` VARCHAR(160) NOT NULL,
    `sourceText` TEXT NOT NULL,
    `args` TEXT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'QUEUED',
    `question` VARCHAR(300) NULL,
    `detail` VARCHAR(400) NULL,
    `result` TEXT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `nextAttemptAt` DATETIME(3) NULL,
    `approvedAt` DATETIME(3) NULL,
    `textJobId` INTEGER NULL,
    `todoId` INTEGER NULL,
    `finishedAt` DATETIME(3) NULL,

    UNIQUE INDEX `SerendipityNoteAction_noteId_position_key`(`noteId`, `position`),
    INDEX `SerendipityNoteAction_status_nextAttemptAt_idx`(`status`, `nextAttemptAt`),
    PRIMARY KEY (`id`),
    CONSTRAINT `SerendipityNoteAction_noteId_fkey` FOREIGN KEY (`noteId`) REFERENCES `SerendipityNote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
