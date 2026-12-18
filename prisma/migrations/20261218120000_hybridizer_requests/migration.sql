-- CreateTable
CREATE TABLE `HybridizerRequest` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `fusionId` VARCHAR(64) NOT NULL,
    `artJobId` INTEGER NULL,
    `notifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `HybridizerRequest_userId_updatedAt_idx`(`userId`, `updatedAt`),
    INDEX `HybridizerRequest_artJobId_idx`(`artJobId`),
    UNIQUE INDEX `HybridizerRequest_userId_fusionId_key`(`userId`, `fusionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `HybridizerFusion_isPublic_updatedAt_idx` ON `HybridizerFusion`(`isPublic`, `updatedAt`);

-- Backfill: every player-requested Hybridizer render already in the queue
-- (admin launch batch and bulk curation excluded). Rows start notified so nobody is sent a
-- burst of old "ready" notices; renders still in flight notify on completion.
-- Plain string extraction rather than JSON_EXTRACT, as in the 2026-08-09
-- attempt-fingerprint backfill; the join keeps only real fusion ids.
INSERT IGNORE INTO `HybridizerRequest`
    (`userId`, `fusionId`, `artJobId`, `notifiedAt`, `createdAt`, `updatedAt`)
SELECT j.`userId`, f.`id`, j.`id`,
    IF(j.`status` IN ('PENDING', 'RUNNING'), NULL, CURRENT_TIMESTAMP(3)),
    j.`createdAt`, j.`createdAt`
FROM `ArtJob` j
JOIN `HybridizerFusion` f
    ON f.`id` = SUBSTRING_INDEX(
        SUBSTRING_INDEX(j.`payload`, '"fusionId":"', -1), '"', 1
    )
WHERE j.`projectSlug` LIKE 'hybridizer%'
    AND j.`payload` LIKE '%"fusionId":"%'
    AND j.`payload` NOT LIKE '%"origin":"launch-batch"%'
    AND j.`payload` NOT LIKE '%"revisionMode":"curation"%'
ORDER BY j.`id` DESC;
