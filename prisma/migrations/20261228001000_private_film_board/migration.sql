-- A private forum can be a film board: its writers pitch, its directors film,
-- and pitches, films and every file they are made of stay in that forum.
-- Additive only.

-- AlterTable
ALTER TABLE `FifteenSecondsFilm` ADD COLUMN `roomId` INTEGER NULL;

-- AlterTable
ALTER TABLE `ForumRoom` ADD COLUMN `isFilms` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `ForumRoomPost` ADD COLUMN `filmId` INTEGER NULL;

-- CreateTable
CREATE TABLE `ForumRoomFilmFile` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `roomId` INTEGER NOT NULL,
    `filmId` INTEGER NOT NULL,
    `part` VARCHAR(8) NOT NULL,
    `artJobId` INTEGER NULL,
    `fileType` VARCHAR(8) NOT NULL,
    `data` LONGBLOB NOT NULL,

    UNIQUE INDEX `ForumRoomFilmFile_artJobId_key`(`artJobId`),
    INDEX `ForumRoomFilmFile_filmId_part_idx`(`filmId`, `part`),
    INDEX `ForumRoomFilmFile_roomId_idx`(`roomId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `FifteenSecondsFilm_roomId_createdAt_idx` ON `FifteenSecondsFilm`(`roomId`, `createdAt`);

-- Silas, 2026-12-27: "And yes add private board". One mature film board on the
-- site owner's account, for his three private mature directors. A migration
-- runs once, so a board he deletes stays deleted.
INSERT INTO `ForumRoom`
    (`slug`, `label`, `description`, `userId`, `isPrivate`, `isMature`, `isFilms`, `dailyPictures`, `updatedAt`)
SELECT
    CONCAT('p-', LEFT(SHA2(CONCAT(UUID(), RAND(), NOW(6)), 256), 18)),
    'Private films',
    'Pitches and fifteen second films for grown-ups. Only you can open it.',
    `id`, true, true, true, 2, CURRENT_TIMESTAMP(3)
FROM `User`
WHERE `id` = 1
  AND EXISTS (
    SELECT 1
    FROM `ForumBot`
    WHERE `ForumBot`.`userId` = 1
      AND `ForumBot`.`kind` = 'DIRECTOR'
      AND `ForumBot`.`isMature` = true
  );
