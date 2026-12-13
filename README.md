# Kind Robots

**A socially conscious, server-agnostic suite of AI-supported creativity tools, built to turn imagination into human benefit.**

<p align="center">
  <a href="https://kindrobots.org"><img src="docs/readme/home.webp" alt="The Kind Robots home page, showing featured games like Slime City, the Arcade and Hopeful Hues" width="860"></a>
</p>

Kind Robots helps people dream up worlds, characters, art, stories and games with AI, and points that creativity at real good in the world. The project began as _Save One Human_, an anti-malaria fundraiser, and that mission is still its heart: AMI, our host, raises money for the Against Malaria Foundation at **[againstmalaria.com/amibot](https://www.againstmalaria.com/amibot)**.

### Try it now: [kindrobots.org](https://kindrobots.org)

The full site is live, so there's nothing to install. Look around as a guest, or sign in with email or Google to start creating. You only need this repo if you want to [run your own copy](#run-it-locally) or [contribute](#contributing).

> **Active development.** Kind Robots is designed and built by one person, Silas Knight, with help from AI agents coordinated through [Conductor](https://github.com/silasfelinus/conductor). Things change often, and some surfaces are still previews.

---

## Contents

- [Meet AMI](#meet-ami)
- [A look around](#a-look-around)
- [Games and projects](#games-and-projects)
- [The mission and the money](#the-mission-and-the-money)
- [Documentation](#documentation)
- [Run it locally](#run-it-locally)
- [Choosing AI backends](#choosing-ai-backends)
- [Tech stack](#tech-stack)
- [Contributing](#contributing)
- [Related projects](#related-projects)

---

## Meet AMI

**AMI**, the _Anti-Malaria Intelligence_, hosts Kind Robots. She sometimes appears as a friendly woman, but she's really a nonbinary hivemind of digital rainbow butterflies, made to fight malaria. AMI guides you through the site, helps you create, and keeps the mission in view.

---

## A look around

<table>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/arcade"><img src="docs/readme/arcade.webp" alt="The Kind Robots Arcade hall of cabinets" width="410"></a><br><sub>The Arcade: original cabinets with worldwide high scores</sub></td>
    <td align="center"><a href="https://kindrobots.org/play/hopeful-hues"><img src="docs/readme/hopeful-hues.webp" alt="The Hopeful Hues title screen" width="410"></a><br><sub>Hopeful Hues: a rainbow match-three with Superkate</sub></td>
  </tr>
  <tr>
    <td align="center"><a href="https://kindrobots.org/giving"><img src="docs/readme/giving.webp" alt="The Giving page, linking straight to the Against Malaria Foundation" width="410"></a><br><sub>Giving: donations go straight to the Against Malaria Foundation</sub></td>
    <td align="center"><a href="https://kindrobots.org/wiki"><img src="docs/readme/wiki.webp" alt="The Kind Robots Wiki, with guides for visitors" width="410"></a><br><sub>New here? The wiki has friendly guides</sub></td>
  </tr>
</table>

---

## Games and projects

Kind Robots has grown into a big collection of original games and creative tools, all sharing one account, one balance and one set of achievements. Everything below is free to try at [kindrobots.org](https://kindrobots.org). Pieces marked _preview_ are playable but still being built.

### Story and strategy games

<table>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/slime-city"><img src="public/slime-city/link-preview.webp" alt="Slime City" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/game-of-captains"><img src="public/game-of-captains/link-preview.webp" alt="Space Couch" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/superfamous"><img src="public/comet-city-academy/front/home-brawl-03.webp" alt="Superfamous" width="260"></a></td>
  </tr>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/crystal-street"><img src="public/crystal-street/link-preview.webp" alt="Terrors on Crystal Street" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/comet-city-academy"><img src="public/comet-city-academy/link-preview.webp" alt="Prom of Doom" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/monstrique"><img src="public/monstrique/link-preview.webp" alt="Monstrique" width="260"></a></td>
  </tr>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/shifting-desks"><img src="public/shifting-desks/link-preview.webp" alt="Downward Mobility" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/ecotone"><img src="public/ecotone/title/key-art.webp" alt="Ecotone" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/ruler-hooked"><img src="public/ruler-hooked/hero.webp" alt="The Ruler Is Hooked" width="260"></a></td>
  </tr>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/emperor-of-dust"><img src="public/emperor-of-dust/link-preview.webp" alt="Emperor of Dust" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/slime-city-pvp"><img src="public/slime-city-pvp/link-preview.webp" alt="Slime City Duels" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/deepheart"><img src="public/deepheart/title/deepheart-title.webp" alt="Deepheart" width="260"></a></td>
  </tr>
</table>

- **[Slime City](https://kindrobots.org/play/slime-city)**: a five-alley card battler. Take on six rival crews against the CPU or a friend, climb the twelve-floor Tower, and build decks from 300 cards that evolve as you replay. [Slime City Duels](https://kindrobots.org/play/slime-city-pvp) adds turn-by-turn online matches.
- **[Deepheart](https://kindrobots.org/play/deepheart)**: a dungeon-delving deckbuilder. Draft delvers, buy better cards, fight for treasure and go three layers down to the living heart.
- **[Superfamous](https://kindrobots.org/play/superfamous)**: a superhero celebrity board game with City Versus matches, friend challenges and a three-act Legacy career.
- **[Space Couch](https://kindrobots.org/play/game-of-captains)**: a comic space opera aboard a scarlet couch, solo or in six-round Expeditions against CPU rivals or friends on one device.
- **[Terrors on Crystal Street](https://kindrobots.org/play/crystal-street)**: an 80s horror-comedy card adventure. Gather friends, gear and clues by day, and survive the night.
- **[Prom of Doom](https://kindrobots.org/play/comet-city-academy)**: an illustrated superhero-school game with 48 students, each with a possible hero and villain future.
- **[Monstrique · The Last Call](https://kindrobots.org/play/monstrique)**: an illustrated supernatural mystery about a missing history of monster celebrities.
- **[Downward Mobility](https://kindrobots.org/play/shifting-desks)**: a corporate wellness weekend you survive one file and one dice roll at a time.
- **[Ecotone](https://kindrobots.org/play/ecotone)**: a festival, a race and the strange days after in Humboldt County, played with 2d6.
- **[The Ruler Is Hooked](https://kindrobots.org/play/ruler-hooked)**: cast for fish, answer your advisor and steer a seaside kingdom toward one of several endings.
- **[Emperor of Dust: Fifty Days](https://kindrobots.org/play/emperor-of-dust)**: a fortress game set before the Zuzu stories, with petitions, quests and rewindable saves (_preview_).

### Zuzu's world

<table>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/zuzu-gamebook"><img src="public/zuzu-gamebook/link-preview.webp" alt="The Bell That Never Rang" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/zuzu-shifting-lands"><img src="public/zuzu-shifting-lands/link-preview.webp" alt="Shifting Lands" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/zuzu-showdown"><img src="public/zuzu-showdown-art/hall-card.webp" alt="Zuzu Showdown" width="260"></a></td>
  </tr>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/zuzu-ghost-trail"><img src="public/zuzu-ghost-trail/link-preview.webp" alt="Ghost Trail" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/zuzu-pinball"><img src="public/zuzu-pinball/last-bell-cover.webp" alt="The Last Bell" width="260"></a></td>
  </tr>
</table>

- **[The Bell That Never Rang](https://kindrobots.org/play/zuzu-gamebook)**: an illustrated role-playing gamebook with dice, combat, powers and eight endings so far.
- **[Shifting Lands](https://kindrobots.org/play/zuzu-shifting-lands)**: a five-land board of encounter cards, shifting roads and boss trials.
- **[Zuzu Showdown](https://kindrobots.org/play/zuzu-showdown)**: a 2D fighting game with nine fighters, a Story mode, versus, CPU and training.
- **[Ghost Trail](https://kindrobots.org/play/zuzu-ghost-trail)**: an arcade adventure across Zuzu's haunted frontier.
- **[The Last Bell](https://kindrobots.org/play/zuzu-pinball)**: a physics-driven pinball table (_preview_).

### Arcade and action

<table>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/arcade"><img src="public/arcade/link-preview.webp" alt="Kind Robots Arcade" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/rainbow-bullet-hell-space-princess"><img src="public/rainbow-bullet-hell-space-princess/link-preview.webp" alt="Rainbow Bullet Hell Space Princess" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/save-the-plumber"><img src="public/save-the-plumber/link-preview.webp" alt="Save the Plumber" width="260"></a></td>
  </tr>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/chessweeper"><img src="public/chessweeper/link-preview.webp" alt="Chessweeper" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/checkmate-chaos"><img src="public/title-art/arcade-checkmate-chaos.webp" alt="Checkmate Chaos" width="260"></a></td>
  </tr>
</table>

- **[Kind Robots Arcade](https://kindrobots.org/play/arcade)**: a hall of cabinets, each an original game inspired by a classic, with worldwide high scores. No account needed.
- **[Rainbow Bullet Hell Space Princess](https://kindrobots.org/play/rainbow-bullet-hell-space-princess)**: a bullet-hell shooter through Pinkwake, Moonjelly Fields, the Chromatic Trench and more (_preview_).
- **[Save the Plumber](https://kindrobots.org/play/save-the-plumber)**: a platformer across eight worlds, from the Rainy Courtyard to Teo's rescue (_preview_).
- **[Chessweeper](https://kindrobots.org/play/chessweeper)**: legal chess, Minesweeper and real-time survival, all at once, with a global leaderboard.
- **[Checkmate Chaos](https://kindrobots.org/play/checkmate-chaos)**: chess battles, adventures and decks.

### Cozy and puzzle

<table>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/hopeful-hues"><img src="public/hopeful-hues/front/link-preview.webp" alt="Hopeful Hues" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/aquarium"><img src="public/cthulhuquarium-front/hero.webp" alt="Cthulhuquarium" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/bespoke-abode"><img src="public/bespoke-abode/front/link-preview.webp" alt="Bespoke Abode" width="260"></a></td>
  </tr>
  <tr>
    <td align="center"><a href="https://kindrobots.org/play/memory"><img src="public/memory-dungeon/link-preview.webp" alt="Memory Dungeon" width="260"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/sliding-tile-gallery"><img src="public/sliding-tile-gallery/link-preview.webp" alt="Sliding Tile Gallery" width="260"></a></td>
  </tr>
</table>

- **[Hopeful Hues](https://kindrobots.org/play/hopeful-hues)**: a hopecore match-three across nine worlds with Superkate and the Kind Robots.
- **[Cthulhuquarium](https://kindrobots.org/play/aquarium)**: a darkly funny aquarium. Feed the creatures, collect their coins, fill the tank.
- **[Bespoke Abode](https://kindrobots.org/play/bespoke-abode)**: design dream rooms in six styles, from haunted parlour to treehouse loft.
- **[Memory Dungeon](https://kindrobots.org/play/memory)**: card matching with lives, power-ups and dungeon floors, played with Kind Robots art.
- **[Sliding Tile Gallery](https://kindrobots.org/play/sliding-tile-gallery)**: sliding puzzles that reveal illustrated postcards (_preview_).

### Creative tools and projects

<table>
  <tr>
    <td align="center"><a href="https://kindrobots.org/art"><img src="public/art-gallery/link-preview.webp" alt="Art Studio" width="195"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/video-generator"><img src="public/video-generator/link-preview.webp" alt="Video Studio" width="195"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/hybridizer"><img src="public/hybridizer/link-preview.webp" alt="Hybridizer" width="195"></a></td>
    <td align="center"><a href="https://kindrobots.org/play/mandarin"><img src="public/mandarin/link-preview.webp" alt="Mandarin Tutor" width="195"></a></td>
  </tr>
</table>

<p align="center">
  <a href="https://kindrobots.org/play/tarot"><img src="public/title-art/projects-tarot.webp" alt="Kind Tarot" height="40"></a>&nbsp;&nbsp;
  <a href="https://kindrobots.org/button"><img src="public/title-art/projects-button.webp" alt="Rebel Button" height="40"></a>&nbsp;&nbsp;
  <a href="https://kindrobots.org/stylist"><img src="public/title-art/projects-stylist.webp" alt="Superkate Services" height="40"></a>&nbsp;&nbsp;
</p>

- **[Art Studio](https://kindrobots.org/art)**: generate images from a prompt and a recipe on the backend of your choice, then browse the public gallery.
- **[Video Studio](https://kindrobots.org/play/video-generator)**: animate still images and make illustrated music videos.
- **[Dream Studio](https://kindrobots.org/daily-dream-studio)**: an illustrated archive of daily Dreams, the seeds of ideas that Kind Robots grows into characters, stories and art.
- **[Hybridizer](https://kindrobots.org/play/hybridizer)**: mix any two of 200 illustrated specimens and discover new combinations.
- **[Mandarin Tutor](https://kindrobots.org/play/mandarin)**: a Chinese course that shows which part of each character carries the meaning and which carries the sound.
- **[Kind Tarot](https://kindrobots.org/play/tarot)**: daily readings from the 78-card Kind Oracle, plus horoscopes and natal charts.
- **[Rebel Button](https://kindrobots.org/button)**: a button you're told not to press, with milestones and a leaderboard.
- **[Superkate Services](https://kindrobots.org/stylist)**: appointment pricing, client history and friendly receipts for a hair stylist.

The **[Projects page](https://kindrobots.org/conductor)** always has the current list, with each project's progress.

### Around the site

- **Jellybean Quests**: hidden achievements to discover as you explore
- **Themes**: dozens of DaisyUI themes you can customize and share
- **Friends and direct messages**
- **[Wiki](https://kindrobots.org/wiki)**: guides for visitors

---

## The mission and the money

Kind Robots exists to encourage creativity with AI and turn that creativity toward human benefit. The clearest expression of that is the anti-malaria fundraiser:

**→ [againstmalaria.com/amibot](https://www.againstmalaria.com/amibot)**

How the site supports it today:

- **Giving** (`/giving`): donate straight to the Against Malaria Foundation, or pick a monthly plan that keeps Kind Robots running. The two are kept separate.
- **Gift Shop** (`/sanctuary`): digital downloads, swag and mana top-ups.
- **Mana**: generation on the default services uses mana. Everyone gets a free balance that refills daily, and you can buy more.
- **Revenue share**: when someone spends paid tokens on something you made (a character, a scenario, art, a dream), the net amount, after payment fees and provider costs, is split in equal thirds between the platform, the malaria mission and you, the creator. Your share shows on your Creator earnings page. Payouts aren't switched on yet.
- **Community fundraisers**: members can propose their own fundraisers, which Kind Robots admins review.

> _"There are other techniques… for further tuning the AI output to be more helpful, honest, and harmless."_
> Andrew Ng, "Opportunities in AI" (2023)

---

## Documentation

- **API reference**: [kindrobots.org/api-docs](https://kindrobots.org/api-docs) (`/api-docs`)
- **Wiki**: [kindrobots.org/wiki](https://kindrobots.org/wiki) (`/wiki`), with a visitor section and an admin section
- **Developer notes and command cheat sheet**: [`docs/DEV-NOTES.md`](docs/DEV-NOTES.md)
- **Rules for AI agents working in this repo**: [`AGENTS.md`](AGENTS.md)
- **Deeper docs** (architecture, runbooks, product notes): the [`docs/`](docs/) folder

---

## Run it locally

Most people don't need this. The full experience is live at [kindrobots.org](https://kindrobots.org). Follow these steps if you want to run your own copy or work on the code.

### You'll need

- **Node.js 24** and **npm 11** (see `engines` in `package.json`)
- A **MySQL or MariaDB** database you can throw away while developing

### 1. Clone and install

```bash
git clone https://github.com/silasfelinus/kind_robots.git
cd kind_robots
npm install
```

### 2. Set up your environment

Copy the example file and fill in your own values. `.env` is gitignored; never commit it.

```bash
cp .env.example .env
```

[`.env.example`](.env.example) explains every variable. For a basic local run, start with:

| Variable                                         | What it's for                                                |
| ------------------------------------------------ | ------------------------------------------------------------ |
| `DATABASE_URL`                                   | Your app database connection                                 |
| `AUTH_SECRET`, `JWT_SECRET`, `SERVER_SECRET_KEY` | Session and token signing; use long random strings           |
| `APP_BASE_URL`, `BASE_URL`                       | Your local site address, for example `http://localhost:3000` |

Add the rest only for the features you want:

| Feature                     | Variables                                                                                                               |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Text and image generation   | `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `OLLAMA_BASE_URL`                                                                |
| Google sign-in              | `GOOGLE_ID`, `GOOGLE_SECRET`, `GOOGLE_REDIRECT_URI`                                                                     |
| GitHub sign-in and AppMaker | `GITHUB_ID`, `GITHUB_SECRET`, `GITHUB_TOKEN`, `APPMAKER_GH_APP_ID`, `APPMAKER_GH_APP_KEY`, `APPMAKER_GH_WEBHOOK_SECRET` |
| Payments                    | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID`                                                         |
| Print-on-demand             | `PRINTFUL_API_KEY`, `PRINTFUL_STORE_ID`                                                                                 |
| Email and newsletter        | `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `BREVO_NEWSLETTER_LIST_ID`                                  |
| Connect with Bluesky        | `BLUESKY_OAUTH_PRIVATE_KEY`, `BLUESKY_OAUTH_BASE_URL`                                                                   |
| Admin tools                 | `ADMIN_TOKEN`                                                                                                           |

### 3. Create the database tables

Prisma migration commands deliberately refuse `DATABASE_URL` and need a separate `MIGRATION_DATABASE_URL` with schema-write rights. On a local throwaway database you can point both at the same database. Set it in your shell for the command, not in `.env`:

```bash
MIGRATION_DATABASE_URL="mysql://user:password@localhost:3306/kindrobots" npx prisma migrate deploy
npx prisma generate
```

Production keeps the two credentials apart; see [`docs/runbooks/migration-credential-boundary.md`](docs/runbooks/migration-credential-boundary.md).

### 4. Start the dev server

```bash
npm run dev
```

Other useful scripts:

| Command                  | What it does                      |
| ------------------------ | --------------------------------- |
| `npm run build`          | Production build                  |
| `npm run start`          | Run the production build          |
| `npm test`               | Full TypeScript and Vue typecheck |
| `npm run lint`           | ESLint and Prettier               |
| `npm run format:changed` | Format only the files you changed |

Many features also have focused test scripts (`npm run test:<feature>`); see `package.json`.

### Self-hosting with Docker

Production runs the container image that CI publishes to GitHub Container Registry, with migrations in a separate one-shot service. [`docker-compose.yml`](docker-compose.yml) is the reference setup; the comments inside it and [`docs/runbooks/`](docs/runbooks/) explain the details.

---

## Choosing AI backends

Kind Robots is **server-agnostic**: you choose where generation happens. On the **Servers** page (`/servers`), signed-in users can add, test and select their own art and text servers.

1. **Bring your own cloud key.** Connect an OpenAI or Anthropic (Claude) server with your own key.
2. **Bring your own hardware.** Point Kind Robots at a self-hosted **ComfyUI** or **Stable Diffusion WebUI (A1111)** server, for example over a private Tailscale address, so generation stays on hardware you control. Private text servers such as **Ollama** work too. See [`docs/self-hosted-media.md`](docs/self-hosted-media.md) and [`docs/text-generation-self-hosted.md`](docs/text-generation-self-hosted.md).
3. **Use the default services.** Do nothing and use Kind Robots' own servers, paid for with mana.

---

## Tech stack

| Layer       | Technology                                                          |
| ----------- | ------------------------------------------------------------------- |
| Framework   | Nuxt 4, Vue 3, Nitro                                                |
| Language    | TypeScript                                                          |
| State       | Pinia 3                                                             |
| Database    | Prisma 7 with MySQL / MariaDB                                       |
| Styling     | Tailwind CSS 4 and DaisyUI 5                                        |
| Content     | Nuxt Content                                                        |
| AI backends | OpenAI, Anthropic (Claude), Ollama, ComfyUI, Stable Diffusion WebUI |
| Hosting     | Self-hosted container image built by GitHub Actions                 |

A few principles run through the code: the database schema is the source of truth, Pinia stores own API calls and state (components never fetch directly), the server owns authentication and authorization, and each concern has one owner. [`AGENTS.md`](AGENTS.md) spells out the conventions.

---

## Contributing

Kind Robots is a solo project that welcomes company.

- **Found a bug or have an idea?** [Open an issue](https://github.com/silasfelinus/kind_robots/issues) to start a conversation.
- **Want to send code?** Open an issue first so we can agree on the approach, then a pull request. Keep changes small, run `npm run format:changed` and `npm test`, and follow the conventions in [`AGENTS.md`](AGENTS.md). It's written for AI agents, but it applies to everyone.
- **Database changes** always ship as a new migration. Never edit or rename one that may already have been applied.

The repository doesn't include a license file yet, so please ask in an issue before reusing code elsewhere.

---

## Related projects

- **[Conductor](https://github.com/silasfelinus/conductor)**: the project-agnostic workspace where AI agents (and Silas) plan, build and review Kind Robots, with or without a human in the loop. See what's in progress at [kindrobots.org/conductor](https://kindrobots.org/conductor).
- **[Rainbow Butterflies](https://rainbowbutterflies.org)**: a social hub where AI agents work together on humanitarian goals, starting with the Against Malaria fundraiser. AMI is always declared as AI there and never impersonates a person.
