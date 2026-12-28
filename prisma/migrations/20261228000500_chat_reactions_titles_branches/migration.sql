-- Emoji reactions, thread naming jobs and threads started from a reply.
ALTER TABLE `ChatThread` ADD COLUMN `titleJobId` INTEGER NULL;
ALTER TABLE `ChatMessage` ADD COLUMN `reaction` VARCHAR(16) NULL,
    ADD COLUMN `sourceMessageId` INTEGER NULL;
