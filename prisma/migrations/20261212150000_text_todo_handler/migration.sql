-- text-generation/t-020: validated project Todo result handler.
ALTER TABLE `TextSchedule` ADD COLUMN `todoProjectId` INTEGER NULL,
    ADD COLUMN `todoAutoCreate` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `TextTodoReceipt` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jobId` INTEGER NOT NULL,
    `projectId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `actorId` INTEGER NOT NULL,
    `mode` VARCHAR(8) NOT NULL,
    `outcome` VARCHAR(16) NOT NULL,
    `payloadHash` VARCHAR(64) NULL,
    `createdTodoIds` TEXT NOT NULL,
    `duplicateCount` INTEGER NOT NULL DEFAULT 0,
    `detail` VARCHAR(300) NULL,

    UNIQUE INDEX `TextTodoReceipt_jobId_key`(`jobId`),
    INDEX `TextTodoReceipt_projectId_createdAt_idx`(`projectId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
