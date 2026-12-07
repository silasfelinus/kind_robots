import { slimeArtId } from './artManifest'

/**
 * Slime City paintings shown on achievement badges that have no art of their
 * own yet. Used by the Collection's Achievements tab (Silas, 2026-12-07 PT:
 * "achievements can be linked from collections, we don't need a front end
 * link"), which replaced the splash trophy panel.
 */
export const SLIME_CITY_ACHIEVEMENT_FALLBACKS: Readonly<
  Record<string, number | null>
> = {
  'slime-city-first-clash-win': slimeArtId('bosses', 'catgirls/gloat'),
  'slime-city-chapter-won': slimeArtId('story', 'catgirls/journey-mixed'),
  'slime-city-third-form': slimeArtId('evolutions', 'pogo-punk@3'),
  'slime-city-first-pack': slimeArtId('cards', 'broker'),
  'slime-city-alliance-builder': slimeArtId('ui', 'title-splash'),
  'slime-city-district-champion': slimeArtId('districts', 'pitworks'),
  'slime-city-campaign-catgirls': slimeArtId('story', 'catgirls/journey-left'),
  'slime-city-campaign-bloodfairies': slimeArtId(
    'story',
    'bloodfairies/journey-left',
  ),
  'slime-city-campaign-ironjaw': slimeArtId('story', 'ironjaw/journey-left'),
  'slime-city-campaign-riot': slimeArtId('story', 'riot/journey-left'),
  'slime-city-campaign-undertow': slimeArtId('story', 'undertow/journey-left'),
  'slime-city-campaign-exchange': slimeArtId('story', 'exchange/journey-left'),
  'slime-city-conviction-triumph': slimeArtId('story', 'ironjaw/journey-mixed'),
  'slime-city-cunning-compromise': slimeArtId(
    'story',
    'exchange/journey-right',
  ),
  'slime-city-power-play': slimeArtId('attacks', 'blast'),
  'slime-city-last-breath': slimeArtId('bosses', 'bloodfairies/hit'),
  'slime-city-untouchable': slimeArtId('bosses', 'undertow/gloat'),
  'slime-city-triple-threat': slimeArtId('evolutions', 's1-confetti-cannon@3'),
  'slime-city-pack-rat': slimeArtId('rewards', 'street-pack'),
  'slime-city-pvp-win': 272642,
  'slime-city-tower-floor-6': slimeArtId('districts', 'foundry'),
  'slime-city-tower-summit': 272644,
  'slime-city-all-crews': 272641,
  'slime-city-city-finale': slimeArtId('districts', 'crown'),
}
