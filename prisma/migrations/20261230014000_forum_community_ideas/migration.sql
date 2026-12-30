-- Add community submissions and administration without touching bot-driven ideas.
CREATE TABLE `ForumCommunityIdea` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `board` VARCHAR(32) NOT NULL,
    `title` VARCHAR(100) NOT NULL,
    `body` TEXT NOT NULL,
    `authorUserId` INTEGER NULL,
    `authorName` VARCHAR(120) NOT NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `official` BOOLEAN NOT NULL DEFAULT false,
    `revision` INTEGER NOT NULL DEFAULT 0,
    INDEX `ForumCommunityIdea_board_published_official_id_idx`(`board`, `published`, `official`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ForumCommunityIdeaVote` (
    `ideaId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`ideaId`, `userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ForumCommunityIdeaAudit` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ideaId` INTEGER NOT NULL,
    `adminUserId` INTEGER NOT NULL,
    `action` VARCHAR(12) NOT NULL,
    `beforeValue` BOOLEAN NOT NULL,
    `afterValue` BOOLEAN NOT NULL,
    INDEX `ForumCommunityIdeaAudit_ideaId_id_idx`(`ideaId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ForumCommunityIdeaVote` ADD CONSTRAINT `ForumCommunityIdeaVote_ideaId_fkey` FOREIGN KEY (`ideaId`) REFERENCES `ForumCommunityIdea`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ForumCommunityIdeaAudit` ADD CONSTRAINT `ForumCommunityIdeaAudit_ideaId_fkey` FOREIGN KEY (`ideaId`) REFERENCES `ForumCommunityIdea`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
