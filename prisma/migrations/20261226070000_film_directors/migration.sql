-- Director bots: what their films add to their look, and which turn a film
-- came from. Additive only: one new table, one new nullable column.

-- AlterTable
ALTER TABLE `FifteenSecondsFilm` ADD COLUMN `botRunId` INTEGER NULL;

-- CreateTable
CREATE TABLE `ForumBotFilmLook` (
    `botId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `shots` INTEGER NOT NULL DEFAULT 4,
    `music` VARCHAR(300) NOT NULL DEFAULT '',
    `videoLoras` TEXT NULL,

    PRIMARY KEY (`botId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `FifteenSecondsFilm_botRunId_idx` ON `FifteenSecondsFilm`(`botRunId`);
