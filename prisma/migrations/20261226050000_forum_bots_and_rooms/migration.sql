-- Forum bots with their own schedules, art ideas and votes, and private forums
-- whose posts and pictures live in their own tables. Additive only: new
-- tables, nothing existing is touched.

-- CreateTable
CREATE TABLE `ForumBot` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `userId` INTEGER NOT NULL,
    `kind` VARCHAR(12) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `avatarImage` VARCHAR(764) NULL,
    `bio` TEXT NOT NULL,
    `inspirations` VARCHAR(600) NOT NULL DEFAULT '',
    `style` VARCHAR(600) NOT NULL DEFAULT '',
    `loras` TEXT NULL,
    `checkpoints` VARCHAR(1000) NULL,
    `dailyPictures` INTEGER NOT NULL DEFAULT 0,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `approvedAt` DATETIME(3) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    INDEX `ForumBot_userId_isActive_idx`(`userId`, `isActive`),
    INDEX `ForumBot_enabled_isActive_idx`(`enabled`, `isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumBotSchedule` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `botId` INTEGER NOT NULL,
    `room` VARCHAR(80) NOT NULL,
    `action` VARCHAR(12) NOT NULL,
    `everyMinutes` INTEGER NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 1,
    `brief` VARCHAR(500) NOT NULL DEFAULT '',
    `nextRunAt` DATETIME(3) NULL,

    INDEX `ForumBotSchedule_nextRunAt_idx`(`nextRunAt`),
    INDEX `ForumBotSchedule_room_idx`(`room`),
    UNIQUE INDEX `ForumBotSchedule_botId_room_action_key`(`botId`, `room`, `action`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumBotRun` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `botId` INTEGER NOT NULL,
    `room` VARCHAR(80) NOT NULL,
    `action` VARCHAR(12) NOT NULL,
    `trigger` VARCHAR(8) NOT NULL,
    `scheduleId` INTEGER NULL,
    `slotAt` DATETIME(3) NOT NULL,
    `outcome` VARCHAR(12) NOT NULL,
    `textJobId` INTEGER NULL,
    `artJobId` INTEGER NULL,
    `ideaId` INTEGER NULL,
    `threadId` INTEGER NULL,
    `parentId` INTEGER NULL,
    `postId` INTEGER NULL,
    `title` VARCHAR(255) NULL,
    `body` TEXT NULL,
    `prompt` TEXT NULL,
    `sources` TEXT NULL,
    `detail` VARCHAR(300) NULL,

    INDEX `ForumBotRun_botId_room_id_idx`(`botId`, `room`, `id`),
    INDEX `ForumBotRun_outcome_id_idx`(`outcome`, `id`),
    INDEX `ForumBotRun_room_trigger_createdAt_idx`(`room`, `trigger`, `createdAt`),
    INDEX `ForumBotRun_artJobId_idx`(`artJobId`),
    UNIQUE INDEX `ForumBotRun_scheduleId_slotAt_key`(`scheduleId`, `slotAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumArtIdea` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `room` VARCHAR(80) NOT NULL,
    `botId` INTEGER NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `prompt` TEXT NOT NULL,
    `inspiredBy` VARCHAR(255) NULL,
    `status` VARCHAR(12) NOT NULL DEFAULT 'OPEN',

    INDEX `ForumArtIdea_room_status_id_idx`(`room`, `status`, `id`),
    INDEX `ForumArtIdea_botId_id_idx`(`botId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumArtIdeaVote` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ideaId` INTEGER NOT NULL,
    `botId` INTEGER NOT NULL DEFAULT 0,
    `userId` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `ForumArtIdeaVote_ideaId_botId_userId_key`(`ideaId`, `botId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumBotAuthor` (
    `chatId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `botId` INTEGER NOT NULL,
    `name` VARCHAR(80) NOT NULL,

    INDEX `ForumBotAuthor_botId_idx`(`botId`),
    PRIMARY KEY (`chatId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumBotControl` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `paused` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumRoom` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `slug` VARCHAR(80) NOT NULL,
    `label` VARCHAR(80) NOT NULL,
    `description` VARCHAR(300) NOT NULL DEFAULT '',
    `userId` INTEGER NULL,
    `isPrivate` BOOLEAN NOT NULL DEFAULT true,
    `isMature` BOOLEAN NOT NULL DEFAULT false,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `dailyPictures` INTEGER NOT NULL DEFAULT 10,
    `nextPictureAt` DATETIME(3) NULL,

    UNIQUE INDEX `ForumRoom_slug_key`(`slug`),
    INDEX `ForumRoom_userId_isActive_idx`(`userId`, `isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumRoomPost` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `roomId` INTEGER NOT NULL,
    `threadId` INTEGER NULL,
    `parentId` INTEGER NULL,
    `userId` INTEGER NOT NULL,
    `botId` INTEGER NULL,
    `authorName` VARCHAR(120) NOT NULL,
    `title` VARCHAR(255) NULL,
    `content` TEXT NOT NULL,
    `pictureId` INTEGER NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    INDEX `ForumRoomPost_roomId_threadId_id_idx`(`roomId`, `threadId`, `id`),
    INDEX `ForumRoomPost_threadId_id_idx`(`threadId`, `id`),
    INDEX `ForumRoomPost_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ForumRoomPicture` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `roomId` INTEGER NOT NULL,
    `botId` INTEGER NULL,
    `artJobId` INTEGER NULL,
    `prompt` TEXT NOT NULL,
    `mimeType` VARCHAR(40) NOT NULL,
    `data` MEDIUMBLOB NOT NULL,

    UNIQUE INDEX `ForumRoomPicture_artJobId_key`(`artJobId`),
    INDEX `ForumRoomPicture_roomId_id_idx`(`roomId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

