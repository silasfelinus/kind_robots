ALTER TABLE `Todo`
    ADD COLUMN `serendipityRequestKey` VARCHAR(96) NULL,
    ADD COLUMN `serendipityRequestHash` VARCHAR(64) NULL,
    ADD UNIQUE INDEX `Todo_serendipityRequestKey_key` (`serendipityRequestKey`);
