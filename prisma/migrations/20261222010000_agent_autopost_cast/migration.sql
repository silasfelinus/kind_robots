-- A cast of characters for AMI's automatic forum posts: who may speak, what
-- each one remembers, how they talk, and which character a post belongs to.
-- Additive only; existing rows keep working and count as AMI's own.
ALTER TABLE `AgentAutoPost`
    ADD COLUMN `chatReplies` INTEGER NOT NULL DEFAULT 2,
    ADD COLUMN `chatTurns` INTEGER NOT NULL DEFAULT 4,
    ADD COLUMN `peopleMode` VARCHAR(16) NOT NULL DEFAULT 'answers',
    ADD COLUMN `castSeededAt` DATETIME(3) NULL;

ALTER TABLE `AgentAutoPostRun`
    ADD COLUMN `characterId` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `speaker` VARCHAR(256) NULL,
    ADD COLUMN `replyKind` VARCHAR(8) NULL,
    ADD COLUMN `threadId` INTEGER NULL,
    ADD COLUMN `parentChatId` INTEGER NULL,
    ADD COLUMN `withCharacterId` INTEGER NULL;

-- CreateTable
CREATE TABLE `AgentAutoPostCast` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `autoPostId` INTEGER NOT NULL,
    `characterId` INTEGER NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `AgentAutoPostCast_autoPostId_characterId_key`(`autoPostId`, `characterId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AgentAutoPostMemory` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `autoPostId` INTEGER NOT NULL,
    `characterId` INTEGER NOT NULL,
    `kind` VARCHAR(8) NOT NULL,
    `content` VARCHAR(300) NOT NULL,
    `pinned` BOOLEAN NOT NULL DEFAULT false,
    `chatId` INTEGER NULL,
    `threadId` INTEGER NULL,
    `threadTitle` VARCHAR(255) NULL,
    `withCharacterId` INTEGER NULL,
    `withName` VARCHAR(256) NULL,

    UNIQUE INDEX `AgentAutoPostMemory_autoPostId_characterId_kind_chatId_key`(`autoPostId`, `characterId`, `kind`, `chatId`),
    INDEX `AgentAutoPostMemory_autoPostId_characterId_id_idx`(`autoPostId`, `characterId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumCharacterAuthor` (
    `chatId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `characterId` INTEGER NOT NULL,
    `name` VARCHAR(256) NOT NULL,

    INDEX `ForumCharacterAuthor_characterId_idx`(`characterId`),
    PRIMARY KEY (`chatId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
