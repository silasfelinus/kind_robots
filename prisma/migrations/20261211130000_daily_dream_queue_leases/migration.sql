-- AlterTable
ALTER TABLE `DailyDreamRequest` ADD COLUMN `attempts` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `lastError` VARCHAR(500) NULL,
    ADD COLUMN `leaseExpiresAt` DATETIME(3) NULL,
    ADD COLUMN `leaseOwner` VARCHAR(80) NULL,
    ADD COLUMN `leaseToken` VARCHAR(64) NULL,
    ADD COLUMN `nextAttemptAt` DATETIME(3) NULL,
    ADD COLUMN `provider` VARCHAR(16) NOT NULL DEFAULT 'agent',
    ADD COLUMN `providerState` VARCHAR(32) NULL,
    ADD COLUMN `queuePosition` INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `DailyDreamClaim` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `requestId` INTEGER NOT NULL,
    `stage` VARCHAR(16) NOT NULL,
    `dayKey` VARCHAR(10) NOT NULL,
    `provider` VARCHAR(16) NOT NULL,
    `workerId` VARCHAR(80) NOT NULL,
    `leaseToken` VARCHAR(64) NOT NULL,
    `outcome` VARCHAR(16) NULL,
    `error` VARCHAR(500) NULL,
    `claimedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `finishedAt` DATETIME(3) NULL,

    UNIQUE INDEX `DailyDreamClaim_leaseToken_key`(`leaseToken`),
    INDEX `DailyDreamClaim_stage_dayKey_idx`(`stage`, `dayKey`),
    INDEX `DailyDreamClaim_requestId_id_idx`(`requestId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DailyDreamWorker` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `provider` VARCHAR(16) NOT NULL,
    `workerId` VARCHAR(80) NOT NULL,
    `lastSeenAt` DATETIME(3) NOT NULL,

    INDEX `DailyDreamWorker_provider_lastSeenAt_idx`(`provider`, `lastSeenAt`),
    UNIQUE INDEX `DailyDreamWorker_provider_workerId_key`(`provider`, `workerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `DailyDreamRequest_status_provider_nextAttemptAt_idx` ON `DailyDreamRequest`(`status`, `provider`, `nextAttemptAt`);

-- AddForeignKey
ALTER TABLE `DailyDreamClaim` ADD CONSTRAINT `DailyDreamClaim_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `DailyDreamRequest`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill routing for any existing request whose versioned input chose the local engine.
UPDATE `DailyDreamRequest` SET `provider` = 'local'
WHERE JSON_UNQUOTE(JSON_EXTRACT(`input`, '$.provider')) = 'local';
