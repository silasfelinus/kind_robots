# Serendipity Route Contract

Serendipity is the canonical voice-led product identity in Kind Robots.

- The canonical product route is `/serendipity`, and it is admin-only.
- The root content page and active `Admin` tab keep the `serendipity` identity, while Admin access and the tab role keep route access restricted to administrators.
- `/serendipity-voice` is not a redirect, alias, compatibility route, content slug, component identity, or dashboard key.
- The external relay repository and internal voice integration types may retain the `serendipity-voice` name when referring specifically to that subsystem.
- Voice Lab links to `/serendipity`.

The browser bridge targets only http://127.0.0.1:4173, requires explicit
session-only local authentication and exact runtime origin opt-in. No relay
URL or credential is persisted. A fresh connection or runtime boot baselines
cursors without replaying historical commands. The Windows app is the listener;
Echo is optional output only. Remote browser access is not a relay tunnel.

The Kind Robots placement registry maps the `serendipity` Project to Admin / Serendipity and the canonical route. The existing authenticated Project API supports a focused administrator repair from the voice console: verify the exact conductorSlug, update only channelKey, tabKey and liveUrl, and verify the returned receipt. This does not change lifecycle, ownership or Conductor projection state. The console keeps message feed, effects and art drafts in switchable, bounded scroll panes.

## Private agent work orders (t-019)

`GET /api/serendipity/todos` requires a validated signed-in user JWT.
Service/admin keys, machine credentials and other delegated auth kinds are
not accepted. Even administrators see only the open agent work orders associated
with their authenticated account. Todos are assigned to future Conductor AI agents,
not a human reminder list. The response contains the authenticated account ID,
total open count, and up to 20 items in Conductor pickup order (HIGH, NORMAL, LOW,
then newest ID first within priority). It includes ID, title, priority, due date
and project ID; no descriptions or project-wide reads. Responses are private/no-store. No user or project ID
from the caller is accepted. This endpoint is read-only; native session
binding, private transcript isolation and explicit confirmed writes are
separate follow-up implementation steps. Never put account credentials in
the general voice bus, logs, URLs or persistent client storage.

Every valid Serendipity interaction is routed to an immediate supported action,
a response, and/or one or more durable agent work orders. New voice-generated
Todos use the existing Todo model and AGENT category, preserve project context,
and contain enough actionable scope and acceptance details for a future Worker.
Do not create a separate queue, assign chores to the human, or imply that queued
work is finished. Conductor's existing fetch_todos.py pickup and complete_todo.py
completion paths remain authoritative. Return actual Todo IDs after successful
creation; explicitly distinguish drafts, queued work, immediate completion,
ambiguity and failed/unknown submissions. Apply required safety and confirmation
boundaries to consequential or ambiguous writes, not routine questions.
