-- Songs are public (Silas, 2026-12-08 PT: "Songs should all be public").
-- Data-only and backward-compatible: ACE-Step songs were saved private; this
-- publishes the existing ones. New songs are queued public by
-- /api/art/enqueue. Mature songs stay private. Only audio files rendered for
-- radio, music video, arcade and rainbow score songs change, matched by the
-- designer key each one is queued with or by the radio entry that holds it,
-- so a person's own private audio upload is left alone.

UPDATE `ArtImage`
SET `isPublic` = true
WHERE `isPublic` = false
  AND (`isMature` = false OR `isMature` IS NULL)
  AND LOWER(`fileType`) IN ('mp3', 'wav', 'ogg', 'oga', 'flac', 'm4a', 'aac')
  AND (
    `designer` LIKE 'slime-radio:%'
    OR `designer` LIKE 'arcade-audio:%'
    OR `designer` LIKE 'rainbow-score:%'
    OR `designer` = 'Music Video'
    OR `id` IN (
      SELECT `audioArtImageId` FROM `SlimeRadioEntry`
      WHERE `kind` = 'song' AND `audioArtImageId` IS NOT NULL
    )
  );
