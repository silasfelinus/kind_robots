-- GameAppearance: additive link table between resources and Play games.
-- See prisma/game-appearance.prisma and utils/gameRegistry.ts.

-- CreateTable
CREATE TABLE `GameAppearance` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `entityType` VARCHAR(32) NOT NULL,
    `entityId` INTEGER NOT NULL,
    `gameKey` VARCHAR(96) NOT NULL,
    `role` VARCHAR(64) NOT NULL,
    `gameEntityKey` VARCHAR(128) NULL,
    `status` ENUM('PLANNED', 'WIRED', 'CANON') NOT NULL DEFAULT 'PLANNED',
    `source` ENUM('BACKFILL', 'CARD', 'DAILY_DREAM') NOT NULL DEFAULT 'CARD',
    `note` VARCHAR(512) NULL,
    `projectId` INTEGER NULL,
    `todoId` INTEGER NULL,
    `userId` INTEGER NULL,

    INDEX `GameAppearance_gameKey_role_idx`(`gameKey`, `role`),
    INDEX `GameAppearance_entityType_entityId_idx`(`entityType`, `entityId`),
    INDEX `GameAppearance_projectId_idx`(`projectId`),
    INDEX `GameAppearance_todoId_idx`(`todoId`),
    UNIQUE INDEX `GameAppearance_entityType_entityId_gameKey_role_key`(`entityType`, `entityId`, `gameKey`, `role`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
