CREATE TABLE `SerendipityWorkerRun` (
    `todoId` INTEGER NOT NULL,
    `workerId` INTEGER NOT NULL,
    `attemptDigest` VARCHAR(64) NOT NULL,
    `startedAt` DATETIME(3) NOT NULL,
    `stoppedAt` DATETIME(3) NULL,
    `outcome` VARCHAR(6) NULL,

    PRIMARY KEY (`todoId`),
    CONSTRAINT `SerendipityWorkerRun_todoId_fkey` FOREIGN KEY (`todoId`) REFERENCES `Todo`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
