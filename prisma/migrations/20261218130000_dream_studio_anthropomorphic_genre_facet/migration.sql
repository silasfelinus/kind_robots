-- Dream Studio (conductor daily-dream-studio t-016): the "Fang & Fur" starter
-- preset needs one fixed, public GENRE Facet whose canonical value is
-- "Anthropomorphic" (server/utils/dailyDreamPresets.ts starters()). Production
-- had none, so the starter was served as unavailable and the vampire-hunter
-- acceptance recipe could not run.
--
-- Additive and idempotent: reuse an existing row by slug or alias lookup key
-- before inserting one, fill only an absent profile, never delete or rewrite.
-- Not randomizable: it is the recipe's fixed modifier, so the two random GENRE
-- rolls in the same recipe can never land on it as well.

SET @fid := NULL;
SET @fid := COALESCE(@fid, (SELECT MIN(`id`) FROM `Facet` WHERE `slug` = 'anthropomorphic'));
SET @fid := COALESCE(@fid, (SELECT MIN(`facetId`) FROM `FacetAlias` WHERE `lookupKey` = 'anthropomorphic'));

INSERT INTO `Facet` (`title`, `slug`, `description`, `artPrompt`, `creationSource`, `userId`, `isPublic`, `isMature`, `isActive`, `updatedAt`)
SELECT
  'Anthropomorphic',
  'anthropomorphic',
  'Animals who walk, talk, dress and scheme like people: a creature''s instincts in a person''s life.',
  'A hare in a long travelling coat buying a train ticket at a small country station, ears folded under a felt hat, a badger clerk counting out the change.',
  'HUMAN',
  (SELECT `id` FROM `User` WHERE `id` = 1),
  TRUE, FALSE, TRUE,
  CURRENT_TIMESTAMP(3)
FROM DUAL WHERE @fid IS NULL;

SET @fid := COALESCE(@fid, (SELECT `id` FROM `Facet` WHERE `slug` = 'anthropomorphic'));

INSERT INTO `FacetProfile` (`facetId`, `taxonomy`, `canonicalValue`, `groupKey`, `groupLabel`, `sortOrder`, `isRandomizable`, `randomWeight`, `artRequired`, `sourceRank`, `metadata`, `updatedAt`)
SELECT @fid, 'GENRE', 'Anthropomorphic', 'scenario-genre', 'Scenario Genres', 0, FALSE, 1, TRUE, 30,
  '{"source":"dream-studio-starter","fieldKey":"genres","cardKey":"genre","stepKey":"scenarioGenre"}',
  CURRENT_TIMESTAMP(3)
FROM DUAL WHERE @fid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM `FacetProfile` WHERE `facetId` = @fid);

INSERT INTO `FacetAlias` (`facetId`, `alias`, `lookupKey`, `isCanonical`, `isActive`, `updatedAt`)
SELECT @fid, 'Anthropomorphic', 'anthropomorphic', TRUE, TRUE, CURRENT_TIMESTAMP(3)
FROM DUAL WHERE @fid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM `FacetAlias` WHERE `lookupKey` = 'anthropomorphic');
