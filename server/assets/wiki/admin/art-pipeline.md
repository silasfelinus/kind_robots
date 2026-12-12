---
title: How art generation works
summary: ArtJobs from request to delivered image, and how to read the queue.
icon: kind-icon:art-queue
section: Running the site
order: 40
---

Every image, clip and piece of generated art goes through a durable **ArtJob**, normally created with `POST /api/art/enqueue`.

## The path of a job

request → ArtJob → kr-relay → render → ArtImage → attached to its entity → delivery → final URL

`kr-relay` owns rendering. Browser polling only displays progress; it never drives the work.

## Queued is not done

Queued, rendered, delivered and verified are four different states. Check the final URL before calling a job finished.

## Retries

After a temporary failure, resume or retry the same ArtJob instead of enqueueing a duplicate. Pass the exact repository, path, variant, dimensions, format, engine and entity details so the result lands where it belongs.

## The ArtJob page

[ArtJob](/artjob) lists every job, refreshes every 15 seconds and filters by Pending, Running, Failed, Done or Cancelled. The Health panel shows each art server's uptime. The toolbar can pause the whole queue or open a slideshow of finished renders, and each job card can change priority, edit and requeue, resume a failed job unchanged, or cancel.
