-- Every forum bot can write, draw and film. What it needs for the two crafts
-- it is not known for gets a row here. Additive only.

-- CreateTable
CREATE TABLE `ForumBotCraft` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `botId` INTEGER NOT NULL,
    `kind` VARCHAR(12) NOT NULL,
    `inspirations` VARCHAR(600) NOT NULL DEFAULT '',
    `style` VARCHAR(600) NOT NULL DEFAULT '',
    `statement` VARCHAR(900) NOT NULL DEFAULT '',
    `role` VARCHAR(400) NOT NULL DEFAULT '',
    `loras` TEXT NULL,
    `checkpoints` VARCHAR(1000) NULL,

    UNIQUE INDEX `ForumBotCraft_botId_kind_key`(`botId`, `kind`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Writers and directors had no pictures of their own to make, so their
-- allotment was 0. They get the usual one: 12 a day for the site owner's bots
-- and 2 for everyone else's. A job still has to be given before any is made.
UPDATE `ForumBot`
SET `dailyPictures` = IF(`userId` = 1, 12, 2)
WHERE `kind` <> 'ART' AND `dailyPictures` = 0;
