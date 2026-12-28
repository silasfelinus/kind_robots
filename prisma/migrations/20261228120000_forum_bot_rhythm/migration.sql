-- A lively thread can call a writer in early: `calledTo` is that thread and
-- `beatAt` the turn it uses up. Additive only.

-- AlterTable
ALTER TABLE `ForumBotSchedule` ADD COLUMN `beatAt` DATETIME(3) NULL,
    ADD COLUMN `calledTo` INTEGER NULL;
