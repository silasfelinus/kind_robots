-- Silas chose the private kindrobots folder for files sent in chat (2027-01-01),
-- so a row now says where the file is instead of holding its bytes. No build has
-- ever written to this table. `bytes` stays, unused and nullable.
ALTER TABLE `ChatMessageAttachment`
    DROP CONSTRAINT IF EXISTS `ChatMessageAttachment_size_check`,
    MODIFY `bytes` MEDIUMBLOB NULL,
    ADD COLUMN `storageKey` VARCHAR(80) NOT NULL;
