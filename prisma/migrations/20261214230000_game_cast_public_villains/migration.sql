-- Silas asked for the game cast Characters to be public unless mature, and
-- chose to include the spoiler characters (Dec 14). The Crystal Street cast
-- wave created its 23 villains as private rows. Make those rows public. The
-- rows carry only each villain's logline, epithet, taunts and portrait, never
-- the backstory or the answer to its mystery. Only rows the wave made are
-- touched: matched by slug, owned by user 1, designer Terrors on Crystal
-- Street, and never mature. Running it again changes nothing.
UPDATE `Character`
SET `isPublic` = TRUE, `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` IN (
    'crystal-street-villain-frieda-krueger',
    'crystal-street-villain-screwhead',
    'crystal-street-villain-big-gertie',
    'crystal-street-villain-mister-fuzzbutton',
    'crystal-street-villain-vonda-velour',
    'crystal-street-villain-bog-baby',
    'crystal-street-villain-spring-queen',
    'crystal-street-villain-prudence-thorn',
    'crystal-street-villain-mallrat-mothman',
    'crystal-street-villain-countess-lacroix',
    'crystal-street-villain-counselor-jess',
    'crystal-street-villain-hungry-house',
    'crystal-street-villain-brightwaters',
    'crystal-street-villain-bobo',
    'crystal-street-villain-sugarlings',
    'crystal-street-villain-goody-hale',
    'crystal-street-villain-heartstone',
    'crystal-street-villain-varsity-beast',
    'crystal-street-villain-queen-neferet',
    'crystal-street-villain-mom-3000',
    'crystal-street-villain-the-shape',
    'crystal-street-villain-final-cut',
    'crystal-street-villain-dot-ruskin'
  )
  AND `isPublic` = FALSE
  AND `isMature` = FALSE
  AND `userId` = 1
  AND `designer` = 'Terrors on Crystal Street';
