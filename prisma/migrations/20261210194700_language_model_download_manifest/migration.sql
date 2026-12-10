-- Add nullable metadata and an identity unique only for language-model requests.
ALTER TABLE `DownloadRequest`
  MODIFY `source` ENUM('CIVITAI', 'CIVARCHIVE', 'URL', 'OLLAMA', 'HUGGINGFACE')
    NOT NULL DEFAULT 'CIVITAI',
  ADD COLUMN `languageModelKey` VARCHAR(80) NULL,
  ADD COLUMN `languageModelManifest` TEXT NULL,
  ADD UNIQUE INDEX `DownloadRequest_languageModelKey_key` (`languageModelKey`);
