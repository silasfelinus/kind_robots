---
contentType: tab
channelKey: admin
tabKey: lora-triage
label: LoRA Triage
title: LoRA Maturity Triage
subtitle: Mark every LoRA SFW or NSFW
description: Mark LoRAs SFW or NSFW in batches, set their categories, and render missing previews.
icon: kind-icon:microscope
titleArt: /title-art/admin-lora-triage.webp
route: /admin/lora-triage
sort: 74
navigation: false
requiredRole: ADMIN
tutorial:
  title: LoRA Triage
  body: >-
    A catalog cleanup page for marking every LoRA SFW or NSFW and saying what
    each one is for: a character, a style or a setting. The category is what
    the image generator rolls from, so an unclassified LoRA is one a
    {character} prompt can never pick. Filter by base
    model, preview state, category, who set the category, and maturity, then
    select a page of cards and use Mark selected SFW, Mark selected NSFW, or a
    bulk category. The toolbar renders missing previews and saves your changes.
    Unsaved decisions stay in this browser until you press Save.
  image: /images/art/resources.webp
---

Review LoRA maturity classifications in batches while preserving local triage progress between sessions.
