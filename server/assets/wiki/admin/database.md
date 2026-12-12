---
title: Database rules
summary: The standing rules for a database that holds real data.
icon: kind-icon:database
section: Running the site
order: 30
---

The production database holds real people's work. These rules come from Silas and apply to every person and agent.

## Never

- Never run `prisma migrate reset`, or anything else that drops or recreates the database, unless Silas declares a reset explicitly in that session.
- Never rename or edit a migration that may have been applied anywhere. Ship a new migration instead, even for a cosmetic rename (for example `ALTER TABLE ... CHANGE COLUMN`).

## Repairing drift

Fix drift with targeted, data-preserving steps: `prisma db execute`, correct the `_prisma_migrations` bookkeeping, then `prisma migrate resolve --applied <name>`. Explain each step in the pull request or handoff.

## Writing data

Prefer the existing API routes over raw SQL whenever a route already does the job, so validation and ownership checks still run.

## Commands for a human

Any command block handed to Silas starts from a fresh window: it includes the `cd` and `git pull` it needs, uses the right shell (PowerShell on Windows when unsure), and can never print a secret.
