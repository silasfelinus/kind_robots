---
contentType: tab
channelKey: admin
tabKey: coat-dance
parentTabKey: retired
label: Coat Dance
title: Coat Dance Studio
subtitle: Transform a full performance into a new animated film
description: Privately stage a full-length source video, choose a visual treatment, and return later to the saved render project.
summary: Restyle full-length dance videos.
icon: kind-icon:video
titleArt: /title-art/admin-coat-dance.webp
image: /images/channels/plan/video-generator.webp
route: /admin/coat-dance
sort: 40
requiredRole: ADMIN
tutorial:
  title: Full-length animation restyling
  body: >-
    Upload the full performance as MP4, MOV, WebM, MPEG or GIF (128 MiB maximum, fifteen
    minutes maximum), select a look, and save the source privately. Your file,
    segment manifest and preferences persist under PRIVATE_PATH/video-restyle.
    The 24-second pilot (2:38–3:02 in the original) queues a native WAN VACE\n    1.3B control-video worker job on the private mounted directory.\n    This stage prepares the motion-preserving WAN VACE rendering recipe,
    but does not yet enqueue ArtJobs or claim a finished animated movie.
    A separate GPU worker must be built and verified on a 20-30 second excerpt
    before unattended processing, stitched exports, progress updates and
    notifications are enabled. The original framing and soundtrack are
    protected by the recipe. Return here to inspect staged projects.
---

A private studio for long-form animation experiments, starting with the original Coat Dance.
