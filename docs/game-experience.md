# Game onboarding and loading (issue #7642)

One shared layer gives every game its own arrival: its own intro, How to Play
guide, loading heading and messages, and its own Skip startup animations
switch. Add a game by writing one config file; no game needs its own dialog,
loader or settings plumbing.

## Adding a game

1. Create `utils/gameExperience/games/<game>.ts` exporting a
   `GameExperience` (`utils/gameExperience/types.ts`).
2. Add it to `GAME_EXPERIENCES` in `utils/gameExperience/registry.ts`.

| Field          | Meaning                                                                                                         |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| `key`          | Stable id. Used for first-visit memory and the skip cookie. Never rename.                                       |
| `routes`       | Paths that count as this game. A route matches itself and its sub-paths, not look-alikes (`-pvp`).              |
| `introMode`    | `guide`: the shared dialog opens once on first arrival. `page`: the game runs its own intro. `none`: help only. |
| `introVersion` | Raise it to show a rewritten intro once more to returning players.                                              |
| `pageOwnsHelp` | The page already registers its own `<page-help>`; the shared guide does not register a second one.              |
| `guide`        | `label`, 3 to 7 `steps` (title, body, image, imageAlt), optional in-character `welcome`.                        |
| `loading`      | `heading`, a `messages` deck, optional `animations` (loop sources) and `poster` (still for reduced motion).     |

## What the shared layer does

- **Route-aware intro.** On a game route the generic Kind Robots welcome
  (`first-launch-intro.vue`) never auto-opens; it waits for a site-level page.
  The game's intro opens only when the generic one is closed, so two dialogs
  never stack.
- **First-visit memory.** `stores/gameExperienceStore.ts` records `seen`,
  `completed` or `dismissed` per game key and `introVersion` in local storage
  (`kindrobots:game-intro:v1`). Guests are included. The account's
  `introDismissedAt` is untouched.
- **Page-owned intros.** A game with `introMode: 'page'` asks
  `shouldShowIntro(key)` on arrival and calls `recordIntro(key, status)` when
  the player finishes or skips. `openGuide(key)` opens the shared How to Play
  dialog from anywhere, for replay.
- **One presenter.** `components/navigation/step-dialog.vue` is the stepped
  dialog for both the site welcome and game guides (Back, Next, Skip, Replay,
  arrow keys, labelled for screen readers). `components/navigation/game-intro.vue`
  mounts it once in `app.vue` and registers the game's guide with the single
  `?` help button.
- **Loading copy.** The startup cover and the Vue loader use the game's
  heading and shuffle its own message deck; other pages keep the Kind Robots
  deck.
- **Skipping.** `startupAnimationStore.setSkipForGame(key, value)` stores the
  game in the `kr-skip-startup-games-v1` cookie, which the server also reads,
  so a skipped game gets no boot cover at all. The global switch in account
  settings still skips everything. `components/navigation/game-startup-toggle.vue`
  is the per-game switch; it shows in the tutorial sheet on every configured
  game and can be dropped into a game's own settings.
- **Never held back.** A game may call `gameExperienceStore.markGameReady()`
  once it is playable; the cover fades as soon as the shell is ready too.
  Existing hard caps are unchanged.
- **Reduced motion.** With `prefers-reduced-motion`, the cover and loader show
  the game's `poster` (or the Kind Robots logo) instead of an animated loop.
