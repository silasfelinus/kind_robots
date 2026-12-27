-- Forum bots get a statement, a way of taking part, and a private or shared
-- and a mature setting; a new table remembers which ready-made bots were
-- already made. Additive only.

-- AlterTable
ALTER TABLE `ForumBot` ADD COLUMN `isMature` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `isPublic` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `role` VARCHAR(400) NOT NULL DEFAULT '',
    ADD COLUMN `statement` VARCHAR(900) NOT NULL DEFAULT '';

-- CreateIndex
CREATE INDEX `ForumBot_isPublic_isActive_kind_idx` ON `ForumBot`(`isPublic`, `isActive`, `kind`);

-- CreateTable
CREATE TABLE `ForumBotPreset` (
    `key` VARCHAR(60) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `botId` INTEGER NOT NULL,
    `avatarJobId` INTEGER NULL,
    `avatarTries` INTEGER NOT NULL DEFAULT 0,
    `avatarDone` BOOLEAN NOT NULL DEFAULT false,

    INDEX `ForumBotPreset_avatarDone_idx`(`avatarDone`),
    INDEX `ForumBotPreset_avatarJobId_idx`(`avatarJobId`),
    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Until now a bot at work in a public forum had a page everyone could open.
-- Those stay shared.
UPDATE `ForumBot`
SET `isPublic` = true
WHERE EXISTS (
    SELECT 1
    FROM `ForumBotSchedule`
    WHERE `ForumBotSchedule`.`botId` = `ForumBot`.`id`
      AND `ForumBotSchedule`.`room` IN ('the-collective', 'fifteen-seconds')
);
