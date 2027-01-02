-- Additive: sharing for saved Animator Studio scenes.
-- One new table, and one new value at the end of an existing list. No existing
-- row changes, and the running build never reads either.
-- AlterTable
ALTER TABLE `Grant` MODIFY `subjectType` ENUM('PROJECT', 'RESOURCE', 'PACK', 'ANIMATOR_SCENE') NOT NULL;

-- CreateTable
CREATE TABLE `AnimatorSceneShare` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `ownerUserId` INTEGER NOT NULL,
    `sceneId` VARCHAR(16) NOT NULL,
    `sceneRevision` INTEGER NOT NULL,
    `visibility` ENUM('SHARED', 'PUBLIC') NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `payload` MEDIUMTEXT NOT NULL,

    UNIQUE INDEX `AnimatorSceneShare_ownerUserId_sceneId_key`(`ownerUserId`, `sceneId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AnimatorSceneShare` ADD CONSTRAINT `AnimatorSceneShare_ownerUserId_fkey` FOREIGN KEY (`ownerUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
