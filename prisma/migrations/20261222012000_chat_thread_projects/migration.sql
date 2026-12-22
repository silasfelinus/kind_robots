-- Named conversations and optional project grouping; preserve every existing
-- thread, partner key, message and memory row. Project removal unlinks only.
ALTER TABLE `ChatThread`
    ADD COLUMN `title` VARCHAR(120) NULL,
    ADD COLUMN `projectId` INTEGER NULL,
    ADD INDEX `ChatThread_projectId_userId_lastMessageAt_idx` (`projectId`, `userId`, `lastMessageAt`),
    ADD CONSTRAINT `ChatThread_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
