CREATE TABLE `SerendipityHost` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `hostKey` VARCHAR(40) NOT NULL,
    `userId` INTEGER NULL,
    `name` VARCHAR(40) NOT NULL,
    `folders` TEXT NOT NULL,
    `inventoryRevision` INTEGER NOT NULL DEFAULT 1,
    `policyRevision` INTEGER NOT NULL DEFAULT 1,
    `lastSeenAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SerendipityHost_hostKey_key`(`hostKey`),
    INDEX `SerendipityHost_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SerendipityFolderGrant` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `hostKey` VARCHAR(40) NOT NULL,
    `folderId` VARCHAR(40) NOT NULL,
    `enabled` BOOLEAN NOT NULL,
    `except` VARCHAR(200) NOT NULL DEFAULT '',
    `expiresAt` DATETIME(3) NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SerendipityFolderGrant_hostKey_folderId_key`(`hostKey`, `folderId`),
    INDEX `SerendipityFolderGrant_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SerendipityFolderChange` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `hostKey` VARCHAR(40) NOT NULL,
    `folderId` VARCHAR(40) NOT NULL,
    `folderName` VARCHAR(40) NOT NULL,
    `change` VARCHAR(16) NOT NULL,
    `policyRevision` INTEGER NOT NULL,

    INDEX `SerendipityFolderChange_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
