-- AlterTable
ALTER TABLE `DailyDreamRequest` ADD COLUMN `submittedAt` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `DailyDreamOutput` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `requestId` INTEGER NOT NULL,
    `outputKey` VARCHAR(80) NOT NULL,
    `kind` VARCHAR(32) NOT NULL,
    `status` VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    `revision` INTEGER NOT NULL DEFAULT 1,
    `pitchRound` INTEGER NOT NULL DEFAULT 0,
    `selectedPitchId` INTEGER NULL,
    `selectionComment` VARCHAR(1000) NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `lastError` VARCHAR(500) NULL,
    `entityType` VARCHAR(32) NULL,
    `entityId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `DailyDreamOutput_status_id_idx`(`status`, `id`),
    UNIQUE INDEX `DailyDreamOutput_requestId_outputKey_key`(`requestId`, `outputKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DailyDreamPitch` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `requestId` INTEGER NOT NULL,
    `outputId` INTEGER NOT NULL,
    `round` INTEGER NOT NULL,
    `ordinal` INTEGER NOT NULL,
    `provider` VARCHAR(16) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `body` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `DailyDreamPitch_requestId_id_idx`(`requestId`, `id`),
    UNIQUE INDEX `DailyDreamPitch_outputId_round_ordinal_key`(`outputId`, `round`, `ordinal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `DailyDreamOutput` ADD CONSTRAINT `DailyDreamOutput_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `DailyDreamRequest`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DailyDreamPitch` ADD CONSTRAINT `DailyDreamPitch_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `DailyDreamRequest`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DailyDreamPitch` ADD CONSTRAINT `DailyDreamPitch_outputId_fkey` FOREIGN KEY (`outputId`) REFERENCES `DailyDreamOutput`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

