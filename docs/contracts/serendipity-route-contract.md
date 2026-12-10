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
