---
contentType: tab
channelKey: admin
tabKey: text-manager
label: Text Manager
title: Text Manager
subtitle: Private text generation on the home GPU
summary: Queue local text jobs and read the results.
description: Choose a verified local checkpoint, queue private prompts with a system prompt, format, temperature, priority and due time, watch them run between art jobs, reuse past prompts, and manage scheduled duties.
icon: kind-icon:pen
titleArt: /title-art/admin-text-manager.webp
route: /admin/text-manager
sort: 11
requiredRole: ADMIN
tutorial:
  title: Text Manager
  body: >-
    Text jobs run only on the home GPU, never on a cloud provider. Compose is
    where you write: pick a checkpoint card (only models the live scheduler
    serves can be chosen), add an optional system prompt, choose plain text or
    JSON, and set priority, a later start and a due time. Queue sends it; the
    Latest request card follows it until the result lands, with Copy and, for
    JSON task lists, the Todo handoff. Text waits for the next art boundary
    unless its deadline is close, so art keeps flowing. Queue lists every job by
    status, with Cancel, the lane pause switch, the live GPU state, and Reuse,
    which loads a past prompt and checkpoint back into Compose. Duties holds the
    daily and weekly scheduled prompts.
  image: /images/channels/admin/text-manager.webp
---

Queue private prompts on local checkpoints and read the results, alongside the art queue.
