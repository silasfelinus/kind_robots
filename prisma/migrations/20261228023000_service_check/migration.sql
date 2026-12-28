CREATE TABLE `ServiceCheck` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `tool` VARCHAR(40) NOT NULL,
    `state` VARCHAR(16) NOT NULL,
    `detail` VARCHAR(400) NULL,
    `checkedAt` DATETIME(3) NOT NULL,
    `lastSuccessfulAt` DATETIME(3) NULL,

    UNIQUE INDEX `ServiceCheck_userId_tool_key`(`userId`, `tool`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
