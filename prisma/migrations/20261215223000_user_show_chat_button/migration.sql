-- Chat Friend corner button (voice chat plan phase 2): whether the
-- bottom-corner chat button shows for this account. Additive, defaults on.
ALTER TABLE `User` ADD COLUMN `showChatButton` BOOLEAN NOT NULL DEFAULT true;
