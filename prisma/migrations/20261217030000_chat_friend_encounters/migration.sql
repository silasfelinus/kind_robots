-- AlterTable
ALTER TABLE `ChatThread` ADD COLUMN `passedAt` DATETIME(3) NULL,
    ADD COLUMN `drift` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `driftPending` VARCHAR(80) NULL,
    ADD COLUMN `openerJobId` INTEGER NULL;

-- AlterTable
ALTER TABLE `ChatMessage` ADD COLUMN `speaker` VARCHAR(40) NULL,
    ADD COLUMN `linkThreadId` INTEGER NULL;
