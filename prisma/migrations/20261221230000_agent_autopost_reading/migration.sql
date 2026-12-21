-- AMI's posting controls in Serendipity: chosen boards, a reading budget, and
-- what each slot read and used. Additive only; existing rows keep working.
ALTER TABLE `AgentAutoPost`
    ADD COLUMN `postBoards` VARCHAR(1000) NULL,
    ADD COLUMN `readBoards` VARCHAR(1000) NULL,
    ADD COLUMN `readTokens` INTEGER NOT NULL DEFAULT 1000;

ALTER TABLE `AgentAutoPostRun`
    ADD COLUMN `readThreads` TEXT NULL,
    ADD COLUMN `readTokens` INTEGER NULL,
    ADD COLUMN `sourceChatId` INTEGER NULL,
    ADD COLUMN `why` VARCHAR(300) NULL,
    ADD COLUMN `promptTokens` INTEGER NULL,
    ADD COLUMN `completionTokens` INTEGER NULL,
    ADD COLUMN `durationMs` INTEGER NULL;
