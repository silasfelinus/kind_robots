-- Rainbow Butterflies: community fundraisers that link to established
-- donation platforms, with an admin review step and reports.
-- Purely additive.

CREATE TABLE `Fundraiser` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'pending',
    `title` VARCHAR(120) NOT NULL,
    `summary` VARCHAR(255) NOT NULL,
    `story` TEXT NOT NULL,
    `cause` VARCHAR(32) NOT NULL,
    `beneficiary` VARCHAR(160) NOT NULL,
    `relation` VARCHAR(24) NOT NULL,
    `donationUrl` VARCHAR(500) NOT NULL,
    `platform` VARCHAR(32) NOT NULL,
    `submittedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `approvedAt` DATETIME(3) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `reviewedById` INTEGER NULL,
    `reviewNote` TEXT NULL,
    `hiddenAt` DATETIME(3) NULL,

    INDEX `Fundraiser_status_approvedAt_idx`(`status`, `approvedAt`),
    INDEX `Fundraiser_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `FundraiserReport` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fundraiserId` INTEGER NOT NULL,
    `reporterUserId` INTEGER NOT NULL,
    `reason` VARCHAR(24) NOT NULL,
    `details` TEXT NULL,
    `resolvedAt` DATETIME(3) NULL,

    UNIQUE INDEX `FundraiserReport_fundraiserId_reporterUserId_key`(`fundraiserId`, `reporterUserId`),
    INDEX `FundraiserReport_reporterUserId_idx`(`reporterUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `FundraiserReport`
    ADD CONSTRAINT `FundraiserReport_fundraiserId_fkey`
    FOREIGN KEY (`fundraiserId`) REFERENCES `Fundraiser`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
