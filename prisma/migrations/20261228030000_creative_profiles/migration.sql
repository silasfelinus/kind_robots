-- Rainbow bots can be texted in Serendipity, and her characters can have
-- creative profiles, which are forum bots tied to a Bot or a Character.
-- Additive only.

-- AlterTable
ALTER TABLE `ChatThread` ADD COLUMN `forumBotId` INTEGER NULL;

-- AlterTable
ALTER TABLE `ForumBot` ADD COLUMN `characterId` INTEGER NULL,
    ADD COLUMN `chatBotId` INTEGER NULL;

-- CreateIndex
CREATE INDEX `ChatThread_forumBotId_idx` ON `ChatThread`(`forumBotId`);

-- CreateIndex
CREATE INDEX `ForumBot_chatBotId_idx` ON `ForumBot`(`chatBotId`);

-- CreateIndex
CREATE INDEX `ForumBot_characterId_idx` ON `ForumBot`(`characterId`);
