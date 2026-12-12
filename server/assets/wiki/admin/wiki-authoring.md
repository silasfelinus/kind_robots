---
title: Adding a wiki page
summary: How this wiki is built and how to add or change a guide.
icon: kind-icon:book
section: Building
order: 80
---

Each guide is one Markdown file. Adding a file adds a card.

## Where the files live

- Visitor guides: `server/assets/wiki/visitor/<slug>.md`, shown at `/wiki`.
- Admin guides: `server/assets/wiki/admin/<slug>.md`, shown at `/admin/wiki`.

The file name is the guide's address, so `deploying.md` opens at `/admin/wiki?guide=deploying`. Use lowercase words joined by hyphens.

## Front matter

```yaml
---
title: Deploying to production
summary: One line shown on the card.
icon: kind-icon:server
section: Running the site
order: 20
---
```

Cards are grouped by `section`, and sections and guides are sorted by `order`. Icons come from `assets/icons/`.

## Why not content/

Guides are kept out of `content/` on purpose. Every Nuxt Content collection can be downloaded by anyone, so an admin guide there would be public. The server reads these files itself: `/api/wiki` serves visitor guides to everyone, and `/api/admin/wiki` checks for an administrator before it reads a single file.

## Writing guides

- Describe what the site really does today. Trace a feature to its page before describing it.
- Link to other guides with `/wiki?guide=<slug>` or `/admin/wiki?guide=<slug>`.
- Never put secrets, tokens, passwords, keys or private connection strings in any guide, admin ones included. Name the variable or file, never its value.

`npm run test:wiki` checks every guide's front matter, the admin gate on the admin routes, and scans for anything that looks like a secret.
