-- Rainbow Butterflies: Connect with Bluesky (AT Protocol OAuth).
-- Sign-in state, OAuth sessions and pending confirmations, each value
-- encrypted in `encryptedValue`. Purely additive.

CREATE TABLE `AtprotoOAuthStore` (
    `key` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `encryptedValue` TEXT NOT NULL,
    `expiresAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AtprotoOAuthStore_kind_expiresAt_idx`(`kind`, `expiresAt`),
    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
