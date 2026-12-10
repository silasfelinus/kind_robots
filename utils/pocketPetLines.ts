// /utils/pocketPetLines.ts
//
// Static greeting pool for Pocket Pet Robot (pocket-pet-robot/t-004, spec §4).
// Shown when the pet wakes after a long absence. Warm, never guilt-tripping:
// no "you left me", no "I was starving". Pre-authored; no LLM at runtime.

export const POCKET_PET_GREETINGS: readonly string[] = [
  "You're back!",
  'Oh hi! I had the nicest nap.',
  'I saved you a spot on the windowsill.',
  'Beep boop — welcome home!',
  'I dreamed about gears and clouds. Hello!',
  'There you are! Want to play?',
  'I counted the stars while you were out. Lots of them.',
  'Hello again, friend!',
]
