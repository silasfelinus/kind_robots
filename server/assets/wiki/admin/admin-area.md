---
title: The admin area
summary: What the Admin channel holds and where new admin tools belong.
icon: kind-icon:lock
section: Running the site
order: 10
---

The Admin channel only appears for accounts with the ADMIN role. It covers five jobs: keeping art generation working, steering the agent projects, building unreleased studios, looking after accounts and the forum, and keeping side tools and retired pages within reach.

## Where things live

- **ArtJob** (`/artjob`) is the render queue and art server health.
- **Projects** (`/conductor`) shows every Conductor project, its roadmap and blocked tasks, and the **Proposed** pitch review.
- **Users & Moderation** (`/user-admin`) and **Forum Moderation** (`/admin/forum-moderation`) look after people and posts.
- **Retired** keeps older pages reachable without crowding the menu.
- **Admin Wiki** is this page.

## Where new admin tools go

An admin-only feature or development preview lives at an `/admin/...` route with its own tab in `content/channels/admin/` that sets `requiredRole: ADMIN`. It does not go under `/play/...` and is not hidden with `navigation: false` unless Silas decides so. Public releases move to `/play/...` when they actually launch.

## Two locks, not one

Hiding a tab is only the first lock. Every admin API route must also call `requireAdminApiUser(event)` on the server before it reads or changes anything, so a direct request from a non-admin is refused. Pages also check `userStore.isAdmin` and show "Administrator access required" instead of their controls.

## Admin versus visitor views

Opening a project sends an admin to its manage screen and everyone else to the project itself. `/api/conductor/projects` hides task notes, gates, owners and Silas's notes from non-admins.
