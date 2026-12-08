import type { SfEncounter, SfEncounterChoice } from './draftContent'

// Current-edition alternatives for the original twelve occult encounters.
// Keep stable card IDs, resource/follow-up effects and the old printed choices
// in their original edition so existing command journals replay unchanged.
const CHOICES: Record<string, readonly [string, string]> = {
  'unknown-fallen-star': [
    'Study the star to learn how to protect the bay',
    'Hide it from rescuers and extract its protective energy',
  ],
  'unknown-door-in-rain': [
    'Help the stranded traveler',
    'Sell access to the shadows',
  ],
  'unknown-reflection': [
    'Listen to its warnings and prevent the disaster',
    'Sell its knowledge of the future to the highest bidder',
  ],
  'unknown-house-without-doors': [
    'Find them a stable home',
    'Take their impossible key',
  ],
  'unknown-memory-market': [
    'Recover a stolen childhood and safeguard its owner',
    'Sell a treasured memory that belongs to someone else',
  ],
  'unknown-signal': [
    'Follow the signal and answer the distress call',
    'Publicize the coordinates before the rescue crews arrive',
  ],
  'unknown-quiet-god': [
    'Bring it food and conceal it',
    'Exploit it for a spectacular broadcast',
  ],
  'unknown-city-of-tomorrow': [
    'Search its archive for a way to prevent catastrophe',
    'Stage a publicity stunt at your future monument while the city fades',
  ],
  'unknown-unfinished-body': [
    'Offer a safe place to develop',
    'Coerce it into showing its abilities',
  ],
  'unknown-orbit': [
    'Observe in silence to keep the living moon safe',
    'Sell the anomaly as an exclusive spectacle',
  ],
  'unknown-debt': [
    'Pay one Credit to settle the debt and free the other you',
    'Refuse and leave your double to the collectors',
  ],
  'unknown-echo': [
    'Preserve its testimony',
    'Extract its remaining energy',
  ],
}

export function sfMoralEncounter(card: SfEncounter): SfEncounter {
  const lines = CHOICES[card.id]
  if (!lines) return card
  const rewrite = (index: 0 | 1, morality: 1 | -1): SfEncounterChoice => ({
    text: lines[index],
    effect: { ...card.choices[index].effect, morality },
  })
  return { ...card, choices: [rewrite(0, 1), rewrite(1, -1)] }
}
