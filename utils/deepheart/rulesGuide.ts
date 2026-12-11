/**
 * Deepheart rules guide (Silas, 2026-12-07 PT: "everything added to the
 * tutorial sidebar with images and section breaks"). One source for the
 * in-game How to play panel; the channel tutorial sidebar in
 * content/channels/arcade/deepheart.md carries the same sections, and
 * verifyDeepheartVersusProgress checks the two match.
 */
export interface RulesGuideSection {
  key: string
  title: string
  artKey: string
  body: string
}

export const DEEPHEART_RULES_GUIDE: readonly RulesGuideSection[] = [
  {
    key: 'seats',
    title: 'Set the table',
    artKey: 'moment:duo',
    body: 'Choose Versus. You hold one corner of the table; tap each other corner to leave it empty, seat a CPU rival or seat a friend. Two to four delvers play. CPU rivals move at once; friends take their turns whenever they visit, and the match waits for them.',
  },
  {
    key: 'crew',
    title: 'Draft your crew',
    artKey: 'moment:full-party',
    body: 'Every crew has four delvers, one from each class: Muscle, Magic, Support and Wildcard. Each seat sees its own private offer of up to four delvers per class and picks one at a time, in turn. Each delver brings two class cards (Crew Blade, Arcane Focus, Crew Purse or Quick Scout) and one signature card, so you start with twelve cards. Each delver also has a crew passive: a small bonus the first time each turn you play a card of their kind.',
  },
  {
    key: 'turn',
    title: 'Your turn: play your hand',
    artKey: 'deckbuilding/cards/scout-1',
    body: 'Draw five cards and play them in any order. Weapons, coins, gear and trophies are free to play; a spell uses an action, and you start with one. Played cards add attack, guard, gold, draws, actions or extra buys. Fight, open rooms, buy and trash as your resources allow, then end your turn: everything goes to the discard pile and you draw five. A deck holds at most fifteen cards.',
  },
  {
    key: 'fight',
    title: 'Fight monsters',
    artKey: 'enemy:skeleton',
    body: "The dungeon is three piles, and the top card of each is face up. A monster falls when your attack meets its strength; if you are short, guard covers the missing attack point for point. There is no partial damage and no wounds: either you have enough or you leave it. Each defeat puts that monster's trophy card in your discard pile, pays gold and turns up the next card of its pile. A monster nobody takes for a whole round ripens: +1 renown, up to +2, kept on its trophy.",
  },
  {
    key: 'rooms',
    title: 'Open encounter rooms',
    artKey: 'room:treasure',
    body: "Some face-up dungeon cards are rooms. Pay a room's guard to open it; gold covers any missing guard, one for one. The Sealed Chest and Smuggler Cache pay gold. The Forgotten Shrine and Weeping Door let you trash a card for free. The Buried Library and Rune Gate give a free upgrade. The Travelling Merchant sells a magic item for 7 gold, and the Lich's Wager hands you a Crew Purse or a wound.",
  },
  {
    key: 'shop',
    title: 'The merchant',
    artKey: 'deckbuilding/cards/crown-1',
    body: 'Five merchant slots hold weapons, coins, spells, gear and now and then a magic item: two copies of each, never restocked. Crew Blade and Crew Purse are always for sale. You get one buy per turn unless a card gives more. Gear is the second road to renown: keep it for its renown (the copy you buy carries +3 more), or burn it from your hand for gold. Trash a card for 1 gold once a turn; at fifteen cards one trash a turn is free. Upgrading a card one tier costs 3 or 5 gold and your buy, or nothing with a free upgrade.',
  },
  {
    key: 'trophies',
    title: 'Trophies and renown',
    artKey: 'boss-plate:warden',
    body: 'A trophy card is worth renown and also plays for free: attack, guard, gold or draws. Layer-one monsters are worth 1 renown, layer two 2, layer three 3. The Bone Warden is worth 3, Mother Brine 5 and the Hollow King 7. Bosses and the toughest monsters also give a free upgrade, and a defeated boss offers a choice of two magic items, free. Your score is the renown on every trophy, gear card and magic item you own, wherever it is in your deck.',
  },
  {
    key: 'rivals',
    title: 'Rivals and catching up',
    artKey: 'room:choice',
    body: "After you play Quick Scout or your Wildcard's signature card, once a turn you may claim a face-up monster (the next rival needs 2 more attack to take it) or take 1 gold from a rival. The crew in last place pays 1 gold less for gear. A crew four or more renown behind the leader also pays 1 gold less for other merchant cards and starts each turn with 2 extra gold and 2 extra guard.",
  },
  {
    key: 'layers',
    title: 'Three layers, three bosses',
    artKey: 'moment:drowned-halls',
    body: 'The dungeon has three layers: the Ossuary (boss: the Bone Warden, strength 8), the Drowned Halls (Mother Brine, 11) and the Ember Deep (the Hollow King, 14). Each boss is buried in the lower half of one pile. Clear all three piles to open the next layer. Then the merchant reshuffles its unsold stock, and the crew furthest behind gets first pick.',
  },
  {
    key: 'ending',
    title: 'The end of the match',
    artKey: 'moment:empty-throne',
    body: 'The match ends after round nine, when the Hollow King falls, or when the last pile of the Ember Deep is cleared. Either way the round is finished first, so everyone has had the same number of turns. Most renown wins; a tie shares the win. Taking the King ends the match, so take it when you are ahead.',
  },
  {
    key: 'friends',
    title: 'Playing with friends',
    artKey: 'moment:lantern-seed',
    body: 'Seat friends to start an online expedition. They accept from their inbox and play when it is their turn. When you come back, Catch up shows the moves you missed. You can resign or decline from the board, and a finished match offers a rematch.',
  },
  {
    key: 'collections',
    title: 'Collections',
    artKey: 'achievement:deepheart-first-delve',
    body: 'Collections holds your scrapbook, achievements, drafted delvers and quests. All of them are earned by playing Versus. Settings are the gear at the top right.',
  },
]
