import type { SfRomanticPair } from './draftCast'

// Superfamous-specific, mutually willing adult fictional pairings. This is
// compatibility, not a pre-existing relationship: players may decline or
// recruit into a different role. Power, Rizz and morality cannot buy consent.
// Both directions are explicit; two alternatives per identity limit forced
// pairings and let the ordinary identity reservation rules exclude rivals.
type Pair = readonly [
  SfRomanticPair['player'],
  SfRomanticPair['npc'],
  string,
  string,
  NonNullable<SfRomanticPair['bonus']>,
]
const PAIRS: readonly Pair[] = [
  ["accident-fire", "tech-fire", "After the sirens", "They trade late-night kitchen and workshop stories, agreeing never to mistake bravery for being expendable.", "armor"],
  ["tech-fire", "mutant-fire", "Fireproof home", "They build a safe place to recover without making healing a public demonstration.", "armor"],
  ["mutant-fire", "psychic-fire", "Quiet embers", "They agree to ask before touching painful memories or using powers on each other.", "credits"],
  ["psychic-fire", "magic-fire", "Words without flame", "They share an evening of silence where frightening thoughts need not become spectacles.", "armor"],
  ["magic-fire", "alien-fire", "Borrowed sunlight", "They discuss the price of surviving when others did not, without promising to fix each other.", "renown"],
  ["alien-fire", "accident-fire", "A warm table", "They make dinner together and agree that warmth is not a performance.", "credits"],
  ["accident-air", "mutant-air", "An open sky", "They trade stories of first flights and choose the pace of every shared adventure.", "armor"],
  ["mutant-air", "tech-air", "No finish line", "They refuse to turn a flight together into a contest or a publicity stunt.", "credits"],
  ["tech-air", "magic-air", "Weather report", "They invent a private signal to land when either needs rest, even during a show.", "armor"],
  ["magic-air", "alien-air", "Breathing room", "They make music without demanding that either change their body or voice.", "renown"],
  ["alien-air", "psychic-air", "A place to float", "They experiment with weightlessness while respecting the limits of a borrowed atmosphere.", "armor"],
  ["psychic-air", "accident-air", "Grounded by choice", "They find ordinary pleasures on the ground instead of treating flight as an obligation.", "credits"],
  ["accident-earth", "tech-earth", "Building again", "They compare rescue stories and agree to leave room for fear after the work is done.", "armor"],
  ["tech-earth", "mutant-earth", "Made to fit", "They design furniture and equipment around real bodies, not an ideal silhouette.", "credits"],
  ["mutant-earth", "psychic-earth", "Stories in stone", "They ask permission before listening to the memories of a body or building.", "renown"],
  ["psychic-earth", "alien-earth", "Patient foundations", "They visit places that outlasted their makers and share histories without claiming ownership.", "credits"],
  ["alien-earth", "magic-earth", "A second first time", "They choose an absurd but safe new experience together at a pace both welcome.", "armor"],
  ["magic-earth", "accident-earth", "Safety is a choice", "They talk about the difference between surviving a disaster and seeking a thrill.", "armor"],
  ["accident-water", "mutant-water", "Harbor at dusk", "They share a place by the water where nobody has to explain how they breathe.", "armor"],
  ["mutant-water", "tech-water", "Rescue without debt", "They agree that a rescue never creates a romantic obligation.", "renown"],
  ["tech-water", "psychic-water", "Listening to tides", "They learn to distinguish another person's wishes from the emotions in the sea.", "credits"],
  ["psychic-water", "alien-water", "A lamp in the harbor", "They exchange small comforts from their homes without expecting the other to assimilate.", "armor"],
  ["alien-water", "magic-water", "Reflected consent", "They agree that a reflection or duplicate cannot speak for the person it resembles.", "credits"],
  ["magic-water", "accident-water", "A door to the sea", "They share impossible journeys with a clear route home whenever either wants it.", "renown"],
  ["accident-discipline", "mutant-discipline", "A different rhythm", "They practice movement together without treating unfamiliar bodies as problems.", "armor"],
  ["mutant-discipline", "tech-discipline", "Practice partners", "They exchange techniques, ask before offering corrections, and celebrate missed steps.", "credits"],
  ["tech-discipline", "magic-discipline", "The open gate", "They share stories of institutions that failed them and choose their own rules together.", "renown"],
  ["magic-discipline", "alien-discipline", "The monastery behind us", "They find common ground in discipline without demanding loyalty to an old order.", "armor"],
  ["alien-discipline", "psychic-discipline", "A page between worlds", "They share stories of unfamiliar worlds and let each other decide what remains private.", "credits"],
  ["psychic-discipline", "accident-discipline", "Time to listen", "They practice stillness and agree that insight into a mind is never permission to enter.", "renown"],
  ["accident-genius", "mutant-genius", "Lab notes for two", "They agree to share discoveries only with attribution and explicit permission.", "credits"],
  ["mutant-genius", "tech-genius", "A better workshop", "They create accessible laboratory tools together without treating either person as a project.", "armor"],
  ["tech-genius", "alien-genius", "Open notebooks", "They prefer collaboration to theft and choose when a discovery should stay private.", "credits"],
  ["alien-genius", "magic-genius", "Impossible proof", "They delight in puzzles that neither can solve alone, without needing to win an argument.", "renown"],
  ["magic-genius", "psychic-genius", "An unshared thought", "They respect the boundary between understanding another mind and entering it.", "armor"],
  ["psychic-genius", "accident-genius", "The experiment ends here", "They agree that curiosity never overrides a partner's right to say no.", "credits"],
  ["accident-birthright", "tech-birthright", "Unclaimed inheritance", "They discuss the difference between a family gift and a family demand.", "armor"],
  ["tech-birthright", "mutant-birthright", "No press release", "They meet away from their families' cameras and refuse to make the relationship a brand.", "renown"],
  ["mutant-birthright", "psychic-birthright", "An unwritten future", "They decline the futures their families would prescribe and keep each other's choices open.", "credits"],
  ["psychic-birthright", "alien-birthright", "No throne required", "They agree that neither prophecy nor title gives anyone authority over the other.", "armor"],
  ["alien-birthright", "magic-birthright", "The books can wait", "They make room for family histories without letting inheritance dictate their evening.", "credits"],
  ["magic-birthright", "accident-birthright", "A costume off the hook", "They help each other decide which family stories are theirs to keep.", "renown"],
  ["accident-social", "tech-social", "Off the air", "They take a walk without broadcasting, sharing feelings only when asked.", "armor"],
  ["tech-social", "psychic-social", "A source protected", "They agree that trust means letting a private story stay private.", "renown"],
  ["psychic-social", "mutant-social", "Trust freely given", "They meet without using influence or reading thoughts and accept a freely chosen refusal.", "credits"],
  ["mutant-social", "magic-social", "Applause isn't consent", "They explicitly leave their persuasive abilities out of their relationship.", "armor"],
  ["magic-social", "alien-social", "Room for plurality", "They welcome the uncertainty of a shared identity without deciding for any part of it.", "renown"],
  ["alien-social", "accident-social", "A song for ourselves", "They choose a private performance where nobody is required to feel anything on command.", "credits"],
]

export const SF_ROMANTIC_PAIRS: readonly SfRomanticPair[] = PAIRS.flatMap(
  ([a, b, title, reason, bonus]) => [
    { player: a, npc: b, title, reason, bonus },
    { player: b, npc: a, title, reason, bonus },
  ],
)
