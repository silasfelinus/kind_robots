-- Pictures by forum bots were queued at 60, below the 100 that ordinary art
-- gets, so they were drawn only when nothing else waited. New ones now join
-- the ordinary line; this moves the ones that still wait there too.
UPDATE `ArtJob`
SET `priority` = 100
WHERE `projectSlug` = 'rainbow-butterflies'
  AND `status` = 'PENDING'
  AND `priority` = 60;
