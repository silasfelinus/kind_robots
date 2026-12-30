CREATE TABLE `ForumCommunityIdeaReceipt` (
    `ideaId` INTEGER NOT NULL,
    `ideaRevision` INTEGER NOT NULL,
    `forumBotRunId` INTEGER NOT NULL,
    `filmId` INTEGER NOT NULL,
    `scriptJobId` INTEGER NOT NULL,
    `usedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ForumCommunityIdeaReceipt_forumBotRunId_key`(`forumBotRunId`),
    UNIQUE INDEX `ForumCommunityIdeaReceipt_filmId_key`(`filmId`),
    UNIQUE INDEX `ForumCommunityIdeaReceipt_scriptJobId_key`(`scriptJobId`),
    PRIMARY KEY (`ideaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ForumCommunityIdeaReceipt` ADD CONSTRAINT `ForumCommunityIdeaReceipt_ideaId_fkey`
  FOREIGN KEY (`ideaId`) REFERENCES `ForumCommunityIdea`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
