-- Silas asked for the game cast Characters to be public unless mature
-- (Dec 14). The Emperor of Dust cast wave created its five secret followers
-- as private rows. Make those rows public. Only rows the wave made are
-- touched: matched by slug, owned by user 1, designer Emperor of Dust, and
-- never mature. Running it again changes nothing.
UPDATE `Character`
SET `isPublic` = TRUE, `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` IN (
    'emperor-of-dust-nettle-purl',
    'emperor-of-dust-tiller-brassfin',
    'emperor-of-dust-sera-vell',
    'emperor-of-dust-tarn-daggerstep',
    'emperor-of-dust-odo-rainglass'
  )
  AND `isPublic` = FALSE
  AND `isMature` = FALSE
  AND `userId` = 1
  AND `designer` = 'Emperor of Dust: Fifty Days';
