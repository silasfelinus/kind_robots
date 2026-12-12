---
title: Adding a page or tab
summary: How navigation is built from Markdown, and what a finished surface needs.
icon: kind-icon:map
section: Building
order: 50
---

Navigation is defined by Markdown files in `content/channels/`. The channel picker, tab menus, page help and artwork all read the same front matter.

## Before you add anything

Check the Ecosystem Map in Conductor (`projects/ecosystem-map/`) and the related docs. Prefer, in order: an existing surface, an existing channel tab, WonderLab, and only with Silas's approval a new top-level channel.

## Add a tab

Create `content/channels/<channel>/<tab>.md` with `contentType: tab`, the `channelKey`, a `tabKey`, a `label`, a `route` and a `sort`. Admin tools add `requiredRole: ADMIN`.

## Page help is required

Every routed tab needs its own `tutorial.title` and `tutorial.body`. Trace the route to the component that really renders it and describe the controls by their on-screen labels. Check the API routes for sign-in and mana gates before mentioning them. Open every image before you reference it; if none fits, leave the image out and record the gap.

## Done is more than rendering

A surface may also need tutorial registration, artwork, the project's `liveUrl`, `channelKey` and `tabKey`, and checks for direct load, refresh, phone, tablet and desktop widths, typecheck and preview.

## Validation

Run `npm run test:channel-content`, `npm run test:channel-resolver` and `npx tsx utils/scripts/verifyNavigationRouteAccess.ts`. The full guide is `docs/channel-content-authoring.md`.
