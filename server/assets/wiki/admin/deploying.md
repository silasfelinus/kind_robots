---
title: Deploying to production
summary: Why a merge is not a deploy, and the four states every handoff names.
icon: kind-icon:server
section: Running the site
order: 20
---

Production is kindrobots.org, running as the `KindRobots` container on the Alexandria Unraid host. Vercel is retired, and its status does not block review or merge.

## Four separate states

Keep these apart in every handoff:

1. **Merged** into `main` on GitHub.
2. **Image published**: the merge builds `ghcr.io/silasfelinus/kind_robots:latest`.
3. **Deployed**: Alexandria pulled that image and replaced the container.
4. **Schema verified**: the database migrations in that image have run.

A merge does only the first two. Nothing reaches visitors until the host deploys.

## How the host deploys

An Unraid User Script runs `scripts/unraid-user-script.sh` every few minutes, which calls `scripts/deploy-unraid.sh`. It fast-forwards the production checkout, pulls the latest image, runs that image's pending Prisma migrations with a separate migration credential, and only then asks Unraid to recreate the container. It waits for the health check, retries one start if the check fails, and cleans up old Kind Robots images.

If a migration fails, the container is not touched.

## Rules that keep it safe

- Force Update is not the normal deploy step. The User Script owns updates, and Community Applications Auto Update stays off for this container.
- The migration credential never goes into the app's own environment.
- Any change to `prisma/schema.prisma` or `prisma/migrations/` is **schema-affecting** and must be called out. Migrations run unattended, so they must work with the build that is still running: additive by default, staged when destructive.
- If automation is unavailable, the manual fallback is `bash scripts/deploy-unraid.sh` on the host.

The full runbook is `docs/runbooks/unraid-auto-deploy.md` in the repository.
