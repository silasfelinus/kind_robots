---
title: Code conventions
summary: The house rules for components, stores, server routes and formatting.
icon: kind-icon:code
section: Building
order: 60
---

The full contract is `AGENTS.md` at the repository root. These are the rules that matter most day to day.

## Components and stores

- Use `<script setup lang="ts">`. Components are auto-imported, so they need no import lines.
- **Components never call APIs or localStorage directly.** Pinia stores own API calls, persistence and state. Async store actions check `success` before storing anything.
- Keep root folders where they are (`components/`, `pages/`, `stores/`, `middleware/`, `utils/`), and do not add a root `composables/` folder.
- Icons are `<icon name="kind-icon:name" />`. Style with responsive Tailwind and DaisyUI color tokens rather than fixed colors.

## Server routes

Routes live under `server/api/`, one folder per model, with `index.ts` for collections and `{name}.{verb}.ts` for the rest. Failures go through `errorHandler()`, which returns `{ success, message, statusCode }`.

## Screens

Pages fit one visible screen at phone, tablet and desktop sizes, with secondary content in panels that scroll inside themselves. A page never draws its own persistent header; it docks its controls into the shared header with `<header-page-bar>`.

## Formatting and checks

Run `npm run format:changed` before opening or updating a pull request, and never weaken the Prettier ratchet to go green. Typecheck with `npm run test` and run the tests that cover what you touched. Never skip or delete a legitimate test to get a pass.
