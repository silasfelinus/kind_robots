-- Additive: a negative prompt per tarot design, snapshotted on each art row.
-- The Zuzu Arthemy house lane (SDXL/Illustrious + cast LoRA) needs one to keep
-- figures clothed and banners free of garbled text. Old builds ignore the columns.
ALTER TABLE `TarotDesign`
    ADD COLUMN `negativePrompt` VARCHAR(2000) NOT NULL DEFAULT '';

ALTER TABLE `TarotArt`
    ADD COLUMN `negativePrompt` VARCHAR(2000) NOT NULL DEFAULT '';
