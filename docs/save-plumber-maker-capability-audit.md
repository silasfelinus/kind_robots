# Save the Plumber level maker: what it can do

Checked against the code on 2026-12-24 (conductor save-the-plumber t-027). The matrix keeps four words apart: **shipped** (in the maker and played by the real engine), **partial** (some of it, with the gap named), **absent** (not there), **planned** (absent, with a backlog entry). Counting icons is not a measure of depth, so the table compares what a builder can do.

## How it is put together

| Part                                                                                         | Where                                                                                              |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Level format, validation, editing, share codes, sub-area rooms                               | `utils/arcade/games/savePlumberMaker.ts`                                                           |
| Gadgets, course rules, and the catalog that says how each runtime mechanic reaches the maker | `utils/arcade/games/savePlumberMakerCatalog.ts`                                                    |
| Route, softlock and fairness check                                                           | `utils/arcade/games/savePlumberMakerCheck.ts`                                                      |
| Recorded clears, played back the same in the browser and on the server                       | `utils/arcade/games/savePlumberMakerProof.ts`                                                      |
| Drafts, tools and history in the browser                                                     | `stores/savePlumberMakerStore.ts`                                                                  |
| Account courses: versions, publishing, copies, runs, reports                                 | `stores/savePlumberCourseStore.ts`, `server/api/plumber-courses`, `server/utils/plumberCourses.ts` |
| Screens                                                                                      | `components/arcade/plumber-level-maker.vue` and `plumber-maker-*.vue`                              |

A level is version 1 until it uses gadgets, course rules or more than 96 columns, and then it is version 2. Version 1 levels keep the exact contents they always had, so their links, reviews and best times still point at them.

## Publishing is switched off

Account courses are private. A course can be marked published once the server has watched a clear of that exact version, but nobody except its builder and admins sees it until the server runs with `PLUMBER_COURSES_PUBLIC=true`. Turning that on is Silas's decision and is not part of t-027.

## In step with the game

`STAGE_SUPPORT` and `WILDWATER_SUPPORT` name every field a campaign course can have and say whether the maker offers it as a tile, a gadget, a rule or an option, or why it stays campaign only (story beats, one-off set pieces, painted scenery). They are typed over the engine's own `StageDef`, so a new mechanic does not typecheck until someone has made that choice.

`npx tsx utils/scripts/verifyPlumberMaker.test.ts` plays every gadget, starter and rule, and checks imports, edits, the route check and clear proofs. `cypress/e2e/api/plumber-courses.cy.ts` covers ownership, versions, publishing, runs, reports and moderation against a running site.

## Matrix

| What a builder can do              | Save the Plumber                                                                                                                    | Super Mario Maker 1 and 2         | Geometry Dash 2.2                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------- |
| Place tiles and play at once       | **Shipped**: real engine, any heroine, sound, replay of the last run                                                                | Yes                               | Yes                                 |
| Paint, rectangle, fill, erase      | **Shipped**                                                                                                                         | Yes                               | Yes                                 |
| Several regions at once            | **Shipped**: select, add, move, copy, cut, clear, flip, overlay, gadgets included                                                   | Yes                               | Yes, with saved groups              |
| Saved object groups                | **Absent, planned**                                                                                                                 | No                                | Yes                                 |
| Undo and redo                      | **Shipped**: 40 steps                                                                                                               | Yes                               | Yes                                 |
| Mouse, keyboard, touch, controller | **Shipped**: every tool in each; two fingers move and zoom                                                                          | Touch and controller              | Mouse, keyboard, touch              |
| Terrain, foes, power-ups           | **Shipped**: every tile the course parser knows, 14 giant foes, 8 world bosses                                                      | Broader, in several game styles   | Very large object library           |
| Slopes                             | **Shipped**: up and down ramps, one grade                                                                                           | Two grades (2)                    | Many shapes                         |
| Moving and timed parts             | **Shipped**: 38 gadgets in seven groups, each with its own settings                                                                 | Yes, combinable                   | Yes, freely animated                |
| Swimming, wind, dark, snow, space  | **Shipped**                                                                                                                         | Water, night and wind variants    | Player modes and gravity            |
| Turning a tap to change the course | **Partial**: a Wildwater tap, Pearl, rising steps and filling wells; the campaign's one-course transformations stay in the campaign | ON/OFF blocks and P switches      | Triggers                            |
| Sub-areas and secret exits         | **Shipped**: linked pipes, ready-made rooms in three sizes, a second exit                                                           | One sub-area                      | One long level                      |
| Vertical courses                   | **Shipped**: 16 to 48 rows, 32 to 240 columns                                                                                       | Vertical sub-areas (2)            | Free                                |
| Forced scrolling                   | **Partial**: one straight stretch at one speed                                                                                      | Three speeds and custom paths (2) | Always scrolls, with camera control |
| Switches and doors                 | **Partial**: wrench valves and gates, bells, keys, light and beat gates; no switch a builder can wire to any object                 | ON/OFF blocks, P switches, keys   | Triggers wired to groups            |
| Clear conditions                   | **Absent, planned**                                                                                                                 | Yes (2)                           | No                                  |
| Triggers, keyframes, camera moves  | **Absent, planned**                                                                                                                 | No                                | Its defining strength               |
| Timing to music                    | **Partial**: floors that beat at four speeds; no custom track                                                                       | Music blocks                      | Yes                                 |
| Visual themes                      | **Partial**: eight worlds with their own backdrop and boss; no custom colours or decoration layers                                  | Several styles and themes         | Full colour and layer control       |
| Several players                    | **Absent**                                                                                                                          | Yes (2)                           | Two-player mode                     |
| Check for unfinishable courses     | **Shipped**: finds missing routes, walls, pits, traps, unread pipes; it does not judge foes or timing                               | No                                | No                                  |
| Clear needed before publishing     | **Shipped**: the server plays the recorded buttons back                                                                             | Yes                               | Yes, for verified levels            |
| Share without an account           | **Shipped**: a link holds the whole course, up to about 12,000 characters                                                           | No                                | No                                  |
| Save to an account                 | **Shipped**: 100 courses, short codes, older versions, copies with credit                                                           | Course IDs, no versions           | Level IDs                           |
| Find other builders' courses       | **Built, switched off**: search, world, tag, four orders, not cleared yet                                                           | Yes                               | Yes                                 |
| Ratings and comments               | **Shipped** for linked courses: one per account per version, best after a clear; comments on a spoiler course wait                  | Likes and comments                | Likes, difficulty votes, comments   |
| Clear rate, runs, best time        | **Built, switched off** with the listings                                                                                           | Yes                               | Downloads and leaderboards          |
| Reports and moderation             | **Built, switched off** with the listings                                                                                           | Yes                               | Yes                                 |
| Follow a builder, curated lists    | **Absent, planned**                                                                                                                 | Yes                               | Yes                                 |

Both Mario Makers still have more parts that combine in unplanned ways, and Geometry Dash is far ahead in triggers, camera and visual scripting. What is this maker's own is the campaign's hand-made mechanics, the same engine for building, playing and checking, versions, and links that need no account.

The comparison columns come from general knowledge of the released games, not from a hands-on test. Never copy their art, courses or branding.

## When the game gains a mechanic

1. Typecheck fails in `STAGE_SUPPORT`: decide how the maker offers it.
2. A tile needs an entry in `MAKER_GROUPS`; anything with a size or a setting needs a gadget.
3. The maker test plays it without further changes.
4. Correct this matrix.
