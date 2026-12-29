-- What a Character learned and believes, and what it starts from at each craft
-- on Rainbow Butterflies. Additive only.

-- AlterTable
ALTER TABLE `Character` ADD COLUMN `education` VARCHAR(400) NULL,
    ADD COLUMN `philosophers` VARCHAR(300) NULL,
    ADD COLUMN `philosophies` VARCHAR(700) NULL;

-- CreateTable
CREATE TABLE `CharacterCraft` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `characterId` INTEGER NOT NULL,
    `kind` VARCHAR(12) NOT NULL,
    `inspirations` VARCHAR(600) NOT NULL DEFAULT '',
    `style` VARCHAR(600) NOT NULL DEFAULT '',
    `isBest` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `CharacterCraft_characterId_kind_key`(`characterId`, `kind`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
