---
title: Projects and Conductor
summary: Who owns which project data, and how the two systems stay in sync.
icon: kind-icon:rocket
section: Building
order: 70
---

Every Conductor project has exactly one Kind Robots `Project` row, joined only by `Project.conductorSlug`.

## Who owns what

- **Conductor owns coordination:** lifecycle, priority, tasks, milestones, dependencies, claims, notes, gates, approvals and pitches.
- **Kind Robots owns presentation and application data:** title, description, routes, channel, tab, live and repository URLs, artwork, and everything players create.

Kind Robots keeps a commit-stamped copy of Conductor's coordination data. It is a cache, never a second authority. Actions in the UI send a task event or pitch update to Conductor, and a change counts only after the next sync brings back that commit.

## What sync changes

Sync updates only status, priority, a missing `conductorSlug` and `lastSyncedAt` on an existing row. A project Conductor retires is set inactive and loses its live URL, channel and tab.

## Member apps

Projects with a Conductor parent, such as the Daily Dream micro apps, keep their own page but never appear as first-tier projects or in the main navigation.

## Progress only

Pages that only need progress use `GET /api/conductor/progress`, not the full projects projection. The full rules are in `docs/conductor-projection.md`.
