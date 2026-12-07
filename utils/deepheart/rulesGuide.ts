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
    body: 'Every seat drafts two delvers in a snake draft (the last seat picks twice in a row). Each delver brings five cards: four basics shaped by their role and one signature card. Your two delvers make your ten-card starting deck.',
  },
  {
    key: 'turn',
    title: 'Your turn: play your hand',
    artKey: 'deckbuilding/cards/scout-1',
    body: 'Draw five cards. Playing a card uses an action, and you start with one; cards that give +actions keep the turn going. Treasure and trophy cards are free to play. Played cards add attack, guard, gold, draws or extra buys. When you are done playing, move on to the fight.',
  },
  {
    key: 'fight',
    title: 'Fight monsters',
    artKey: 'enemy:skeleton',
    body: "Three monsters wait in the row, each with a strength. You defeat any monster whose strength your attack meets, and the attack is spent. There is no partial damage and no wounds: either your attack is enough or you leave it. Spare attack can take another monster. Each defeat adds that monster's trophy card to your discard pile and gives you half its loot in gold. A new monster fills the gap.",
  },
  {
    key: 'rooms',
    title: 'Open rooms with guard',
    artKey: 'room:treasure',
    body: "Three rooms sit beside the monsters. Spend guard equal to a room's number (at least 1) to open it for gold, plus 1 gold if it is a healing room. Puzzling rooms (Rune Gate, Buried Library, Keystone and the like) also give a free upgrade.",
  },
  {
    key: 'shop',
    title: 'Shop and upgrade',
    artKey: 'deckbuilding/cards/crown-1',
    body: 'Spend gold at the market: one buy per turn unless a card gives more. Market cards cost 2 to 6 gold, and deeper layers stock stronger cards. Instead of buying, you can upgrade a card one tier: 3 gold (tier 1 to 2) or 5 gold (tier 2 to 3), using your buy. Free upgrades cost nothing. Then end your turn: your hand and played cards go to the discard pile and you draw five.',
  },
  {
    key: 'trophies',
    title: 'Trophies and renown',
    artKey: 'boss-plate:warden',
    body: 'A trophy card is worth renown and also plays for free when you draw it: attack, guard, gold or draws. Layer-one monsters are worth 1 renown, layer two 2, layer three 3. Bosses are worth more: the Bone Warden 3, Mother Brine 5 and the Hollow King 7. Bosses and the toughest layer-three monsters also give a free upgrade.',
  },
  {
    key: 'layers',
    title: 'Three layers, three bosses',
    artKey: 'moment:drowned-halls',
    body: 'A match has nine rounds. Rounds 1 to 3 are the Ossuary (boss: Bone Warden, strength 10), rounds 4 to 6 the Drowned Halls (Mother Brine, 15) and rounds 7 to 9 the Ember Deep (the Hollow King, 20). Each boss waits in the row for its whole layer. When a new layer opens, the monster row, rooms and market change, and an undefeated boss is gone for good.',
  },
  {
    key: 'ending',
    title: 'The end of the match',
    artKey: 'moment:empty-throne',
    body: 'The match ends after round nine, or sooner if the Hollow King falls. Either way the round is finished first, so everyone has had the same number of turns. Renown is counted on every trophy you own, wherever it is in your deck. Most renown wins; a tie shares the win.',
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
