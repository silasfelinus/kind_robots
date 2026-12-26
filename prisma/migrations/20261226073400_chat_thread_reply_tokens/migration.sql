-- Preserve the current token defaults for all existing chat threads.
ALTER TABLE `ChatThread` ADD COLUMN `replyTokens` INTEGER NULL;
