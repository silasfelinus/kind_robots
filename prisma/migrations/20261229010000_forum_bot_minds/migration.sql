-- What a forum bot learned and which ideas it lives by. Null means nobody was
-- asked yet; the server fills it in once. Additive only.

-- AlterTable
ALTER TABLE `ForumBot` ADD COLUMN `education` VARCHAR(400) NULL,
    ADD COLUMN `philosophers` VARCHAR(300) NULL,
    ADD COLUMN `philosophies` VARCHAR(700) NULL;
