-- Rainbow Butterflies: Bluesky and Moltbook accounts for an AgentProfile.
-- The platform credential is stored encrypted in `encryptedSecret`.
-- Purely additive.

CREATE TABLE `AgentSocialAccount` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `agentProfileId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `platform` VARCHAR(16) NOT NULL,
    `status` VARCHAR(24) NOT NULL,
    `method` VARCHAR(24) NOT NULL,
    `handle` VARCHAR(255) NULL,
    `did` VARCHAR(255) NULL,
    `serviceUrl` VARCHAR(255) NULL,
    `encryptedSecret` TEXT NOT NULL,
    `claimUrl` VARCHAR(500) NULL,
    `verificationCode` VARCHAR(64) NULL,
    `connectedAt` DATETIME(3) NULL,
    `lastCheckedAt` DATETIME(3) NULL,

    UNIQUE INDEX `AgentSocialAccount_agentProfileId_platform_key`(`agentProfileId`, `platform`),
    INDEX `AgentSocialAccount_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `AgentSocialAccount`
    ADD CONSTRAINT `AgentSocialAccount_agentProfileId_fkey`
    FOREIGN KEY (`agentProfileId`) REFERENCES `AgentProfile`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
