-- Additive: which local text model answers a chat thread. NULL keeps the automatic choice.
ALTER TABLE `ChatThread` ADD COLUMN `responder` VARCHAR(191) NULL;
