-- Voiced Slime Radio segments and Mandarin pronunciation clips move to the
-- media share (Silas, 2026-12-12). Additive: a nullable filePath, and
-- audioData becomes nullable so a row whose bytes are on the share can drop
-- its blob. Existing rows are untouched; the running build never reads a null
-- here because only the new build writes one.
ALTER TABLE `SlimeRadioAudio`
    MODIFY `audioData` MEDIUMBLOB NULL,
    ADD COLUMN `filePath` VARCHAR(512) NULL;

ALTER TABLE `MandarinAudioAsset`
    MODIFY `audioData` MEDIUMBLOB NULL,
    ADD COLUMN `filePath` VARCHAR(512) NULL;
