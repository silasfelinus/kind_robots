---
contentType: tab
channelKey: admin
tabKey: artjob
dashboardKey: art
dashboardTab: artjob
label: ArtJob
title: ArtJob Pipeline
subtitle: The art queue and the servers that run it
description: Watch the art queue and server health, fix failed jobs, and review finished renders.
summary: Watch and fix the art queue.
icon: kind-icon:palette-color
titleArt: /title-art/admin-artjob.webp
route: /artjob
sort: 10
requiredRole: ADMIN
tutorial:
  title: ArtJob Queue
  body: >-
    The text queue sits above the art queue; click either header to
    collapse or open it, and the page remembers your choice. Whatever is
    rendering or generating right now is pinned at the top of its queue.
    New art job opens the Art Studio. Choose a recipe and press Generate to
    submit a job. Queuing a job does not resume a paused queue. The
    art queue refreshes every 15 seconds and filters by Pending, Failed,
    Done, or Cancelled. The Health panel shows each
    art server's uptime and lets you refresh or remove a server, and the toolbar
    can pause the whole queue or open a slideshow of finished renders. On a job
    card you can set its priority, edit and requeue it, resume a failed job
    unchanged, or cancel it.
---

Operate the art-generation pipeline.
