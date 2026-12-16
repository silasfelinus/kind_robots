-- Silas, 2026-12-15 PT: everyone should have access to SuperKate,
-- Kind Robots and Zuzu Tarot. One-time, scoped publication; later admin
-- visibility changes remain authoritative. Do not approve any new variants.
UPDATE `TarotDeck`
SET `isPublic` = TRUE, `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` IN ('superkate', 'kind-robots', 'zuzu')
  AND `isPublic` = FALSE;

-- Mirror the existing deck publication API for selected approved faces.
-- Restrict ownership joins and omit mature or inactive images.
UPDATE `ArtImage` AS image
JOIN `TarotArt` AS art ON art.`artImageId` = image.`id`
JOIN `TarotCard` AS card ON card.`selectedArtId` = art.`id`
  AND card.`id` = art.`cardId` AND card.`deckId` = art.`deckId`
JOIN `TarotDeck` AS deck ON deck.`id` = card.`deckId`
SET image.`isPublic` = TRUE, image.`updatedAt` = CURRENT_TIMESTAMP(3)
WHERE deck.`slug` IN ('superkate', 'kind-robots', 'zuzu')
  AND deck.`isPublic` = TRUE
  AND card.`status` = 'APPROVED'
  AND art.`side` = 'FACE'
  AND art.`status` = 'RENDERED'
  AND image.`isPublic` = FALSE
  AND image.`isMature` = FALSE
  AND image.`isActive` = TRUE;

-- Publish only the currently selected card back of each named deck.
UPDATE `ArtImage` AS image
JOIN `TarotArt` AS art ON art.`artImageId` = image.`id`
JOIN `TarotDeck` AS deck ON deck.`backArtId` = art.`id`
  AND deck.`id` = art.`deckId`
SET image.`isPublic` = TRUE, image.`updatedAt` = CURRENT_TIMESTAMP(3)
WHERE deck.`slug` IN ('superkate', 'kind-robots', 'zuzu')
  AND deck.`isPublic` = TRUE
  AND art.`side` = 'BACK'
  AND art.`status` = 'RENDERED'
  AND image.`isPublic` = FALSE
  AND image.`isMature` = FALSE
  AND image.`isActive` = TRUE;
