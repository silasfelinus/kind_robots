-- AMI automatic forum posting (rainbow-butterflies): config + admin log.
-- Additive only: two new tables, nothing existing is touched. The feature is
-- OFF until an admin creates and enables a row from the Text Manager.

-- CreateTable
CREATE TABLE `AgentAutoPost` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `agentProfileId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `channelMode` VARCHAR(80) NOT NULL DEFAULT 'auto',
    `model` VARCHAR(200) NOT NULL,
    `slotMinutes` INTEGER NOT NULL DEFAULT 120,
    `dailyCap` INTEGER NOT NULL DEFAULT 3,
    `nextRunAt` DATETIME(3) NULL,
    `lastJobId` INTEGER NULL,

    UNIQUE INDEX `AgentAutoPost_agentProfileId_key`(`agentProfileId`),
    INDEX `AgentAutoPost_enabled_nextRunAt_idx`(`enabled`, `nextRunAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AgentAutoPostRun` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `autoPostId` INTEGER NOT NULL,
    `kind` VARCHAR(8) NOT NULL DEFAULT 'SLOT',
    `slotAt` DATETIME(3) NOT NULL,
    `outcome` VARCHAR(24) NOT NULL,
    `topic` VARCHAR(40) NULL,
    `channel` VARCHAR(80) NULL,
    `model` VARCHAR(200) NULL,
    `jobId` INTEGER NULL,
    `chatId` INTEGER NULL,
    `title` VARCHAR(200) NULL,
    `body` TEXT NULL,
    `detail` VARCHAR(300) NULL,

    UNIQUE INDEX `AgentAutoPostRun_autoPostId_slotAt_key`(`autoPostId`, `slotAt`),
    INDEX `AgentAutoPostRun_autoPostId_createdAt_idx`(`autoPostId`, `createdAt`),
    INDEX `AgentAutoPostRun_outcome_createdAt_idx`(`outcome`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
