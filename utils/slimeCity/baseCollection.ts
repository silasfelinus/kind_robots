// The free starter entitlement every account owns: exactly the six crews'
// 20-card starter decks (five of them carry one mercenary each).
//
// Collection reset (Silas, 2026-12-01 PT): "make the alliance decks only
// buildable from the base faction set. So there are more unlocks, and more
// surprises ... we can even keep cards opened already in packs, so just lock
// the ones that were used to pad alliance decks." The 50 cards granted on top
// of the starters (Nov 10/11 grants and former starter cards) moved back into
// packs as RELOCKED_CARD_IDS. Cards anyone opened from a pack stay owned.
//
// From here on the base is append-only again: when a starter recipe needs a
// new card, append its ID here rather than moving a free card into packs.
// Exception, the one-vs-two-play starter refresh (2026-12-02 PT): four
// starters swapped one card each, so Van Radio, Low-Budget Grenade, Blackout
// and Debt Holiday gave their slots to the new starter cards. Saves that own
// them keep them (load never drops an owned card); new accounts find them in
// packs.
export const BASE_CARD_IDS: readonly string[] = [
  // catgirls
  'calico',
  'chimera',
  'lynx',
  'mau',
  'mutual-aid',
  'pounce',
  'reknit',
  's1-alley-vet',
  's1-nine-lives',
  's1-roof-phantom',
  's2-catgirls-backstreet-organ-donor',
  's3-catgirls-alley-vet',
  's3-catgirls-bicycle-clinic',
  's3-catgirls-escaped-tiger',
  's3-catgirls-glasswalker',
  's3-catgirls-hollow-scalpel',
  's3-catgirls-patent-saboteur',
  'scentmine',
  'shredders',
  'splice-runner',
  // bloodfairies
  'bloodwire',
  'choker',
  'feedback',
  'mosh',
  'pinprick',
  'pogo',
  'pogo-punk',
  'queen',
  'razor',
  's1-pocket-punk',
  's2-bloodfairies-bassquake-colossus',
  's2-bloodfairies-earworm-feedback',
  's3-bloodfairies-backstage-vamp',
  's3-bloodfairies-headliner',
  's3-bloodfairies-mosh-firefly',
  's3-bloodfairies-tour-bus',
  's3-bloodfairies-festival-triage',
  'sprite',
  'spurs',
  // ironjaw
  'bulldozer',
  'ducttape',
  'juggernaut',
  'overclock',
  'plating',
  's1-scrap-welder',
  's1-walking-foundry',
  's2-ironjaw-foundry-lion',
  's3-ironjaw-coal-racer',
  's3-ironjaw-dreadnought',
  's3-ironjaw-matriarch',
  's3-ironjaw-night-welder',
  's3-ironjaw-union-cook',
  'scrapper',
  'shocktrap',
  'slap',
  'spare-pistons',
  'welder',
  'wreckingfist',
  // riot
  'badluck',
  'bomber',
  'confetti',
  'drink',
  'firebrand',
  'firestorm',
  'fuse',
  'kaboom',
  'rat',
  's1-blast-radius',
  's1-mime-fuse',
  's2-riot-fuse-lit-bicycle-courier',
  's2-riot-radioactive-parade-float',
  's3-riot-alley-prophet',
  's3-riot-detonation-deacon',
  's3-riot-wrong-side-of-blast',
  's3-riot-riot-bike-messenger',
  's3-riot-thermite-archangel',
  'spark-diver',
  // undertow
  's3-undertow-long-drain-sting',
  'eel',
  'frogtrooper',
  'grate',
  'oracle',
  'pipe-seer',
  's1-static-listener',
  's2-undertow-drainpipe-interrogator',
  's2-undertow-subsurface-warden',
  's3-undertow-basement-watchdog',
  's3-undertow-drain-sniper',
  's3-undertow-needle-rain-agent',
  's3-undertow-quiet-listener',
  's3-undertow-red-tape-sensor',
  's3-undertow-sewer-leviathan',
  'sonar',
  'tripwire',
  'visor',
  'watcher',
  // exchange
  'audit-fiend',
  'broker',
  'collection',
  'collector',
  'contract',
  's3-exchange-compound-notice',
  'debttrap',
  'foreclosure',
  'handshake',
  'hushmoney',
  'mogul',
  'repo',
  's1-executive-repo',
  's1-guild-clerk',
  's3-exchange-golden-foreclosure',
  's3-exchange-hostile-takeover-goon',
  's3-exchange-mortgage-minotaur',
  's3-exchange-retainer-clerk',
  's3-exchange-seizure-executive',
  // mercenary
  'merc-bribe-rat',
  'merc-debt-slug',
  'merc-escape-crab',
  'merc-fungal-bouncer',
  'merc-union-owl',
]
export const BASE_CARD_SET: ReadonlySet<string> = new Set(BASE_CARD_IDS)

/**
 * Formerly free cards returned to packs by the 2026-12-01 collection reset.
 * A save from before the reset holds them only because they were free (packs
 * never dealt base cards), so restoring such a save drops them once.
 */
export const RELOCKED_CARD_IDS: readonly string[] = [
  // catgirls
  'laser',
  'ninthlife',
  's1-surgical-piercers',
  's2-catgirls-emergency-molt',
  's2-catgirls-lab-escape-atlas',
  's2-catgirls-parapet-ghost-kitten',
  's2-catgirls-sterile-alley-wire',
  's3-catgirls-garrote',
  's3-catgirls-scalpel-captain',
  's3-catgirls-suture-line',
  // bloodfairies
  's1-blood-mic',
  's1-confetti-cannon',
  's1-riot-choir',
  's2-bloodfairies-roadie-megaphone',
  's3-bloodfairies-banana-bouncer',
  's3-bloodfairies-karaoke-oracle',
  's3-bloodfairies-pollen-queen',
  's3-bloodfairies-tripcord',
  // ironjaw
  's1-forge-spark',
  's3-ironjaw-bonus-plate',
  's3-ironjaw-bridgebreaker',
  // riot
  'firebreak-parade',
  'fusevest',
  's2-riot-homemade-bottle-rocket',
  's3-riot-firework-bishop',
  // undertow
  'drysuit',
  's2-undertow-culvert-tollwire',
  's3-undertow-floodgate-clamp',
  // exchange
  's2-exchange-executive-health-coverage',
  's3-exchange-escrow-snare',
  // mercenary
  'merc-allergy-season',
  'merc-angry-bees',
  'merc-counterfeit-license',
  'merc-cursed-sign',
  'merc-edible-kevlar',
  'merc-flashmob-diversion',
  'merc-homebrew-antidote',
  'merc-invisible-bump',
  'merc-living-scaffold',
  'merc-market-tripwire',
  'merc-misaddressed-parcel',
  'merc-parking-meter',
  'merc-roof-dentist',
  'merc-sewer-sommelier',
  'merc-spark-midwife',
  'merc-squeaky-wheel',
  'merc-tourist-trapdoor',
  'merc-traffic-witch',
  'merc-whisper-network',
]
export const RELOCKED_CARD_SET: ReadonlySet<string> = new Set(RELOCKED_CARD_IDS)
/**
 * Progression saves stamped with this have already had the latest reset.
 * Edition 3 was the collection purge (Silas, 2026-12-02 PT): "The users
 * entire collection starts at zero. Any card can be opened in a pack."
 * Edition 4 reverses its starting point the same day: "Users should have all
 * start cards. So they have 120 to begin (all 20 of their faction cards) and
 * the meat packs again block those starter cards." Every account owns
 * BASE_CARD_IDS; cards opened under edition 3 stay; packs deal only the rest.
 * Saves from before edition 3 keep that purge: they start from the base.
 * Edition 5 is faction unlocks (Silas, 2026-12-03 PT): "We start with only
 * the catgirls unlocked. Each time they win a game they unlock a new
 * faction." A new save owns only the Catgirls starter; each win adds the
 * next crew's (utils/slimeCity/factionUnlocks.ts). Saves stamped 4 or
 * earlier are grandfathered with `legacyUnlocks` and keep all six.
 */
export const COLLECTION_EDITION = 5 as const
