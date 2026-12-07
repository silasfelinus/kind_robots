---
contentType: tab
channelKey: admin
tabKey: lora-studio
parentTabKey: retired
label: LoRA Studio
title: LoRA Studio
subtitle: Train, sample and manage site LoRAs
summary: Train and sample site LoRAs.
description: Turn an images/lora folder into a trained LoRA on the render box, adjust its training settings, and see it in a spread of styles.
icon: kind-icon:flask
titleArt: /title-art/admin-lora-studio.webp
route: /admin/lora-studio
sort: 73
requiredRole: ADMIN
tutorial:
  title: LoRA Studio
  body: >-
    Every site LoRA in one place: the ones trained here and existing ones you
    adopt, like the Zuzu cast. Put images in images/lora/<name>/ on the share
    (or create a folder and upload here) and it appears as a folder waiting to
    become a LoRA. Make LoRA opens the editor: pick which images to use, give
    each one a caption, choose a trigger word, a base model and the training
    settings, then press Train. The render box's kr-lora-train agent claims the
    request, pauses the art queue while it holds the GPU, trains with kohya
    sd-scripts, registers the file as a private LoRA Resource and resumes the
    queue. Example renders in a range of styles (photo, watercolor, anime, oil,
    comic ink, 3D, sketch, pixel art and more) queue on the art queue as soon
    as training finishes, and you can queue more at any strength or on other
    checkpoints. Retrain makes the next version beside the old one.
  image: /images/art/resources.webp
---

Train and manage site LoRAs from images/lora folders, with style samples rendered through the art queue.
