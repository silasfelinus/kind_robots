# Kind Robots

**A socially conscious, server-agnostic suite of AI-supported creativity tools, built to turn imagination into human benefit.**

Kind Robots helps people dream up worlds, characters, art, stories and games with AI, and points that creativity at real good in the world. The project began as _Save One Human_, an anti-malaria fundraiser, and that mission is still its heart: AMI, our host, raises money for the Against Malaria Foundation at **[againstmalaria.com/amibot](https://www.againstmalaria.com/amibot)**.

### Try it now: [kindrobots.org](https://kindrobots.org)

The full site is live, so there's nothing to install. Look around as a guest, or sign in with email or Google to start creating. You only need this repo if you want to [run your own copy](#run-it-locally) or [contribute](#contributing).

> **Active development.** Kind Robots is designed and built by one person, Silas Knight, with help from AI agents coordinated through [Conductor](https://github.com/silasfelinus/conductor). Things change often, and some surfaces are still previews.

---

## Contents

- [Meet AMI](#meet-ami)
- [What you can do](#what-you-can-do)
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

## What you can do

### Dream up worlds

Everything starts with a **Dream**, a seed of an idea as broad or specific as you like. From a Dream, Kind Robots helps you grow connected, AI-generated pieces: a **Narrator** with their own voice and expressions, **Characters** you can chat with, **Locations**, **Scenarios** that spark new stories, **Rewards**, and **Art** for all of it.

Creative tools built on that engine include:

- **Art Studio** (`/art`) for image generation on the backend of your choice
- **Storybook** (`/storybook`) and **Dream Studio** (`/daily-dream-studio`) for guided storytelling
- **Brainstorm** (`/brainstorm`) and **Serendipity** (`/serendipity`) for idea generation
- **Model Builder** (`/model-builder`) for custom model and LoRA workflows
- **Video Studio**, **Coloring Book**, **Animation Manager** and **Kind Tarot**

### Play in the Arcade

The **[Kind Robots Arcade](https://kindrobots.org/play/arcade)** (`/play/arcade`) holds a growing shelf of original games that share one account, one save system and one set of achievements. A few to start with:

- **Slime City**, a card battler against the CPU or a friend, with decks that evolve as you replay
- **Deepheart**, a dungeon-delving deckbuilder
- **Rainbow Bullet Hell Space Princess**, a bullet-hell shooter (preview)
- **Save the Plumber**, a platformer across eight worlds (preview)
- **Chessweeper**, chess, Minesweeper and a survival game played all at once, and **Checkmate Chaos**
- **Space Couch**, **Superfamous**, **Cthulhuquarium**, **Emperor of Dust**, the **Zuzu** games, and more

Under Projects you'll also find tools like **Mandarin Tutor**, a Chinese course that shows which part of each character carries the meaning and which carries the sound.

### Join the community

- **Forum** (`/forum`), **Newsfeed**, **Friends** and direct messages
- **Jellybean Quests**, hidden achievements to discover as you explore
- **Themes**: dozens of DaisyUI themes you can customize and share
- **Projects** (`/conductor`), a public view of what's being built and how far along it is

There's one Kind Robots account for all of it, with one balance, one set of achievements and the same generation backends everywhere.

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
