CREATE TABLE `SerendipityFullFolder` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `hostKey` VARCHAR(40) NOT NULL,
    `place` VARCHAR(40) NOT NULL,
    `path` VARCHAR(500) NOT NULL,

    INDEX `SerendipityFullFolder_hostKey_idx`(`hostKey`),
    INDEX `SerendipityFullFolder_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
