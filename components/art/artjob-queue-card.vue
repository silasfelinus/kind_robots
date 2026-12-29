<!-- /components/art/artjob-queue-card.vue -->
<template>
  <!--
    A mature job does not exist for a maturity-restricted account.

    Not hidden, not placeholdered -- absent. Silas, 2026-09-17: "a mature object
    should not even look like it exists for children accounts, so that things
    like text should not be viewable either." The prompt was already behind
    canShowJobContent, but the title, the destination and the linked resource
    name were not, so a CHILD could read what a mature job was for and which
    LoRA it belonged to.

    userStore.showMature already reads false for a CHILD even when they set it
    and even when they are also an ADMIN, so this needs no separate rule -- it
    needs the whole card to stop rendering.
  -->
  <article
    v-if="!hiddenFromViewer"
    class="@container min-w-0 overflow-hidden rounded-2xl border bg-base-100 shadow-sm"
    :class="isStrip ? 'border-info/40' : 'border-base-300'"
    :data-layout="isStrip ? 'strip' : 'row'"
  >
    <div v-if="isStrip" class="flex min-w-0 flex-col gap-1 px-3 py-1.5">
      <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span
          class="h-2 w-2 shrink-0 animate-pulse rounded-full bg-info"
          aria-hidden="true"
        />
        <span class="badge badge-neutral badge-sm rounded-2xl font-mono">
          #{{ job.id }}
        </span>
        <span class="kr-badge-outline-sm rounded-2xl">{{ job.engine }}</span>
        <span
          v-if="job.priority > 0"
          class="badge badge-accent badge-sm rounded-2xl"
        >
          Priority {{ job.priority }}
        </span>
        <h3
          class="min-w-0 max-w-[24rem] truncate text-sm font-black"
          :title="jobTitle"
        >
          {{ jobTitle }}
        </h3>
        <span
          class="kr-badge-sm rounded-2xl"
          :class="jobVisibility.isMature ? 'badge-warning' : 'badge-outline'"
        >
          {{ jobVisibility.isMature ? 'Mature' : 'General' }}
        </span>
        <span
          class="kr-badge-sm rounded-2xl"
          :class="
            jobVisibility.isPublic
              ? 'badge-success badge-outline'
              : 'badge-neutral'
          "
        >
          {{ jobVisibility.isPublic ? 'Public' : 'Private' }}
        </span>
        <span v-if="job.projectSlug" class="kr-badge-secondary-sm rounded-2xl">
          {{ job.projectSlug }}
        </span>
        <span
          v-if="runningElapsed"
          class="font-semibold tabular-nums text-info"
          :title="`${isMeshJob ? 'Renewed' : 'Started'} ${formatDateTime(isMeshJob ? job.claimedAt : jobStartedAtValue)}`"
        >
          {{ isMeshJob ? 'Last lease renewal' : 'Actively processing' }}
          {{ runningElapsed }}{{ isMeshJob ? ' ago' : '' }}
        </span>
        <span class="text-[11px] text-base-content/50">
          queued {{ formatDateTime(job.createdAt) }} · attempt
          {{ job.attempts }}
        </span>

        <div class="ml-auto flex shrink-0 items-center gap-1">
          <button
            v-if="!isMeshJob"
            type="button"
            class="kr-btn-ghost-xs-2xl"
            :disabled="!jobPrompt || !canShowJobContent"
            @click="handleCopy"
          >
            {{ copied ? 'Copied' : 'Copy prompt' }}
          </button>
          <button
            v-if="!isMeshJob"
            type="button"
            class="btn btn-primary btn-xs rounded-2xl"
            :disabled="!canShowJobContent"
            @click="emit('edit', job, 'NEW_OUTPUT')"
          >
            Edit as new job
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-xs rounded-2xl text-error"
            @click="artJobStore.cancelJob(job.id)"
          >
            Cancel
          </button>
        </div>
      </div>

      <p
        v-if="canShowJobContent && !isMeshJob && jobCheckpoint"
        class="text-xs leading-snug wrap-anywhere text-base-content/80"
        data-active-checkpoint
      >
        <span class="font-semibold">Checkpoint:</span>
        {{ jobCheckpoint }}
      </p>

      <div class="flex min-w-0 items-start gap-2 text-[11px]">
        <p v-if="meshSummary && canShowJobContent" class="min-w-0 flex-1">
          {{ meshSummary.stage }} · Source #{{
            meshSummary.referenceArtImageId
          }}
          · {{ meshSummary.profile }} · Seed {{ meshSummary.seed }}
          <template v-if="meshSummary.reportedAt">
            · Reported {{ formatDateTime(meshSummary.reportedAt) }}
          </template>
        </p>
        <template v-else-if="canShowJobContent && !isMeshJob">
          <button
            type="button"
            class="min-w-0 flex-1 text-left text-base-content/75"
            :class="promptExpanded ? 'whitespace-pre-wrap' : 'truncate'"
            :aria-expanded="promptExpanded"
            :title="promptExpanded ? 'Collapse prompt' : 'Show full prompt'"
            @click="promptExpanded = !promptExpanded"
          >
            {{ jobPrompt || 'Prompt unavailable.' }}
          </button>
        </template>
        <div
          v-else-if="!canShowJobContent"
          class="flex min-w-0 flex-1 items-center gap-2 text-warning-content"
        >
          <span class="truncate">{{ hiddenMatureMessage }}</span>
          <button
            v-if="canRevealMatureJob"
            type="button"
            class="kr-btn-outline-plain btn-xs rounded-2xl"
            :aria-label="`Reveal mature ArtJob ${job.id}`"
            @click="revealMatureJob"
          >
            Reveal
          </button>
        </div>
        <div
          class="hidden shrink-0 flex-wrap justify-end gap-1 @min-[48rem]:flex"
        >
          <span
            v-for="setting in activeJobSettings"
            :key="setting"
            class="kr-badge-ghost-sm max-w-56 justify-start rounded-2xl text-[10px]"
            :title="setting"
          >
            <span class="truncate">{{ setting }}</span>
          </span>
        </div>
      </div>

      <p v-if="job.error" class="kr-text-error-xs truncate" :title="job.error">
        <span v-if="errorIsFromEarlierAttempt" class="font-semibold">
          Earlier attempt ·
        </span>
        {{ job.error }}
      </p>
    </div>

    <div v-else class="flex h-full min-w-0 flex-col @min-[30rem]:flex-row">
      <div
        v-if="job.status === 'DONE' && !isRestylePilot && !isMeshJob"
        class="relative flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden bg-base-200/60 @min-[30rem]:aspect-auto @min-[30rem]:min-h-44 @min-[30rem]:w-48 @min-[44rem]:w-60"
      >
        <!-- The output opens its art card, not the raw file. Silas, 2026-09-28:
             "clicking the art should take us to the art card, not the actual
             final art link ... i should be able to adjust its maturity/privacy
             rating, or delete it". The file is still one click away on the
             corner link. -->
        <template v-if="jobImageSrc && canShowJobContent">
          <!-- A song plays in place. <audio controls> cannot sit inside the
               art-card button (interactive content in a button is invalid, and
               every click on play would open the card), so audio gets its own
               layout with the icon as the art-card button. -->
          <div
            v-if="jobImageKind === 'audio'"
            class="flex h-full w-full flex-col items-center justify-center gap-3 bg-base-200 p-3"
          >
            <button
              type="button"
              class="cursor-pointer rounded-2xl p-2 transition hover:bg-base-300"
              :title="`Open art card for ArtImage ${job.artImageId}`"
              :aria-label="`Open art card for ArtImage ${job.artImageId}`"
              :disabled="openingArtCard"
              @click="openArtCard"
            >
              <Icon
                name="kind-icon:music"
                class="kr-icon-10 text-base-content/60"
              />
            </button>
            <audio
              :src="jobImageSrc"
              class="w-full"
              controls
              preload="metadata"
              :aria-label="`Generated audio for ArtJob ${job.id}`"
            />
          </div>
          <div
            v-else-if="jobImageKind === 'video'"
            class="flex h-full w-full flex-col"
          >
            <video
              :src="jobImageSrc"
              class="min-h-0 w-full flex-1 object-contain"
              controls
              muted
              playsinline
              preload="metadata"
              :aria-label="`Generated video for ArtJob ${job.id}`"
            />
            <button
              type="button"
              class="btn btn-ghost btn-xs mx-auto my-1"
              :disabled="openingArtCard"
              @click="openArtCard"
            >
              Open art card
            </button>
          </div>
          <button
            v-else
            type="button"
            class="absolute inset-0 block h-full w-full cursor-pointer"
            :title="`Open art card for ArtImage ${job.artImageId}`"
            :aria-label="`Open art card for ArtImage ${job.artImageId}`"
            :disabled="openingArtCard"
            @click="openArtCard"
          >
            <img
              :src="jobImageSrc"
              alt="Generated ArtJob output"
              class="h-full w-full object-contain"
              loading="lazy"
              decoding="async"
              data-missing-image-report="false"
            />
          </button>
          <a
            :href="jobImageSrc"
            target="_blank"
            rel="noopener"
            class="btn btn-circle btn-ghost btn-xs absolute bottom-2 right-2 bg-base-100/80"
            :title="`Open the ${jobImageKind} file for ArtImage ${job.artImageId}`"
            :aria-label="`Open the ${jobImageKind} file for ArtImage ${job.artImageId}`"
          >
            <Icon name="kind-icon:link" class="h-3.5 w-3.5" />
          </a>
        </template>

        <button
          v-else-if="canRevealMatureJob"
          type="button"
          class="group absolute inset-0 flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 border-dashed border-warning/30 bg-warning/5 p-3 text-center transition hover:bg-warning/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-warning"
          :aria-label="`Reveal mature ArtJob ${job.id}`"
          @click="revealMatureJob"
        >
          <Icon
            name="kind-icon:eye"
            class="h-6 w-6 text-warning/70 transition group-hover:text-warning"
          />
          <span
            class="kr-text-eyebrow text-xs tracking-widest text-base-content/45"
          >
            Mature hidden
          </span>
          <span class="text-xs text-warning-content/80">Click to reveal</span>
        </button>

        <div
          v-else
          class="flex h-full w-full flex-col items-center justify-center gap-2 p-3 pt-9 text-center"
        >
          <span
            class="kr-text-eyebrow text-xs tracking-widest text-base-content/35"
          >
            {{ canShowJobContent ? previewPlaceholder : 'Mature hidden' }}
          </span>
          <button
            v-if="canLoadProtectedPreview"
            type="button"
            class="kr-btn-outline-plain btn-xs rounded-2xl"
            :disabled="isLoadingPreview"
            @click="revealPrivateOutput()"
          >
            <span v-if="isLoadingPreview" class="kr-spinner-xs" />
            {{
              isLoadingPreview
                ? 'Loading preview'
                : adminMayOverridePrivate
                  ? 'Admin override · show private output'
                  : 'Load preview'
            }}
          </button>
          <p v-if="!canShowJobContent" class="text-[11px] text-warning-content">
            {{ hiddenMatureMessage }}
          </p>
        </div>

        <button
          v-if="canHideMatureJob"
          type="button"
          class="kr-btn-xs-2xl btn-warning btn-outline absolute bottom-2 left-2 z-10 bg-base-100/80"
          :aria-label="`Hide mature ArtJob ${job.id} again`"
          @click.stop.prevent="hideMatureJob"
        >
          <Icon name="kind-icon:eye" class="kr-icon-4" />
          Hide
        </button>

        <div
          class="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1"
        >
          <span class="badge badge-neutral badge-sm rounded-2xl font-mono">
            #{{ job.id }}
          </span>
          <span
            class="kr-badge-sm rounded-2xl"
            :class="jobStatusClass(job.status)"
          >
            {{ job.status }}
          </span>
        </div>
      </div>

      <div
        v-else
        class="flex w-full shrink-0 flex-row items-center justify-center gap-3 px-3 py-2 @min-[30rem]:w-28 @min-[30rem]:flex-col @min-[30rem]:gap-1.5 @min-[30rem]:py-3"
        :class="statusTileClass"
      >
        <Icon :name="statusTileIcon" class="h-7 w-7 opacity-80" />
        <span class="font-mono text-sm font-black text-base-content/80">
          #{{ job.id }}
        </span>
        <span class="text-[10px] font-bold uppercase tracking-widest">
          {{ job.status }}
        </span>
        <span
          class="text-[10px] tabular-nums text-base-content/55"
          :title="`Priority ${job.priority}`"
        >
          P {{ job.priority }}
        </span>
      </div>

      <div class="flex min-w-0 flex-1 flex-col gap-1.5 p-2.5">
        <div class="flex min-w-0 items-start gap-2">
          <div class="min-w-0 flex-1">
            <h3 class="truncate text-sm font-black" :title="jobTitle">
              {{ jobTitle }}
            </h3>
            <p
              v-if="jobPageLabel"
              class="truncate text-[11px] font-semibold text-primary"
              :title="jobPageLabel"
            >
              Destination · {{ jobPageLabel }}
            </p>

            <!-- What this image was made for. Only an entity origin has
                 somewhere to go; the rest state themselves and stop. -->
            <button
              v-if="resolvedOrigin?.exists"
              type="button"
              class="flex min-w-0 max-w-full items-center gap-1 truncate text-[11px] font-semibold text-secondary hover:underline"
              :title="`View ${originTypeLabel}: ${originLabel}`"
              @click="showOriginCard = true"
            >
              <Icon name="kind-icon:link" class="h-3 w-3 shrink-0" />
              <span class="truncate"
                >{{ originTypeLabel }} · {{ originLabel }}</span
              >
            </button>
            <p
              v-else-if="originText"
              class="truncate text-[11px] text-base-content/55"
              :title="originText"
            >
              {{ originText }}
            </p>
          </div>
          <div class="flex shrink-0 flex-wrap justify-end gap-1">
            <span class="kr-badge-outline-sm rounded-2xl">
              {{ job.engine }}
            </span>
            <span
              v-if="job.priority > 0"
              class="badge badge-accent badge-sm rounded-2xl"
            >
              Priority {{ job.priority }}
            </span>
            <span v-if="jobVariant" class="kr-badge-ghost-sm rounded-2xl">
              {{ jobVariant }}
            </span>
          </div>
        </div>

        <div class="flex min-w-0 flex-wrap gap-1">
          <span
            class="kr-badge-sm rounded-2xl"
            :class="jobVisibility.isMature ? 'badge-warning' : 'badge-outline'"
          >
            {{ jobVisibility.isMature ? 'Mature' : 'General' }}
          </span>
          <span
            class="kr-badge-sm rounded-2xl"
            :class="
              jobVisibility.isPublic
                ? 'badge-success badge-outline'
                : 'badge-neutral'
            "
          >
            {{ jobVisibility.isPublic ? 'Public' : 'Private' }}
          </span>
          <span
            v-if="job.projectSlug"
            class="kr-badge-secondary-sm rounded-2xl"
          >
            {{ job.projectSlug }}
          </span>
          <span
            v-if="jobRequestId"
            class="kr-badge-ghost-sm max-w-48 justify-start rounded-2xl"
            :title="jobRequestId"
          >
            <span class="truncate">{{ jobRequestId }}</span>
          </span>
          <span
            v-for="setting in isMeshJob ? [] : jobSettings.slice(0, 4)"
            :key="setting"
            class="kr-badge-ghost-sm max-w-56 justify-start rounded-2xl text-[10px]"
            :title="setting"
          >
            <span class="truncate">{{ setting }}</span>
          </span>
        </div>

        <div
          v-if="meshSummary && canShowJobContent"
          class="space-y-1 rounded-xl border border-info/30 bg-info/5 p-2 text-xs"
        >
          <p class="font-semibold">{{ meshSummary.stage }}</p>
          <p v-if="meshSummary.reportedAt">
            Last stage report {{ formatDateTime(meshSummary.reportedAt) }}
          </p>
          <p>
            Source #{{ meshSummary.referenceArtImageId }} ·
            {{ meshSummary.profile }} · Seed {{ meshSummary.seed }} · GLB
            geometry
          </p>
          <p v-if="job.status === 'RUNNING' && job.claimedBy">
            Relay: {{ job.claimedBy }}
          </p>
          <p v-if="meshSummary.delivery">
            {{ (meshSummary.delivery.bytes / 1024).toFixed(1) }} KiB · Blender
            validated
          </p>
        </div>
        <div v-else-if="canShowJobContent && !isMeshJob" class="min-w-0">
          <p
            class="whitespace-pre-wrap text-xs leading-snug text-base-content/80"
            :class="promptExpanded ? '' : 'line-clamp-3'"
          >
            {{ jobPrompt || 'Prompt unavailable.' }}
          </p>
          <button
            v-if="jobPrompt.length > 180"
            type="button"
            class="text-[11px] font-semibold text-primary hover:underline"
            :aria-expanded="promptExpanded"
            @click="promptExpanded = !promptExpanded"
          >
            {{ promptExpanded ? 'Show less' : 'Show full prompt' }}
          </button>
        </div>
        <div
          v-else-if="!canShowJobContent"
          class="flex flex-wrap items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-2 py-1 text-[11px] text-warning-content"
        >
          <span class="min-w-0 flex-1">{{ hiddenMatureMessage }}</span>
          <button
            v-if="canRevealMatureJob"
            type="button"
            class="kr-btn-outline-plain btn-xs rounded-2xl"
            :aria-label="`Reveal mature ArtJob ${job.id}`"
            @click="revealMatureJob"
          >
            <Icon name="kind-icon:eye" class="kr-icon-4" />
            Reveal
          </button>
        </div>

        <div
          v-if="isRestylePilot"
          class="space-y-1 rounded-xl border border-info/30 bg-info/10 p-2 text-[11px]"
        >
          <p class="font-semibold">Coat Dance · motion-controlled VACE pilot</p>
          <p>
            Registered in ArtJob. KR Relay will claim this VACE pilot when its
            GPU reports the required Wan VACE 1.3B model, video nodes, and
            FFmpeg. The normal relay process handles rendering and completion.
          </p>
          <NuxtLink
            to="/admin/coat-dance"
            class="btn btn-primary btn-xs text-primary-content"
          >
            Open Coat Dance Studio
          </NuxtLink>
        </div>

        <p class="text-[11px] text-base-content/50">
          <span
            v-if="runningStartedAt !== null && runningElapsed"
            class="font-semibold text-info"
          >
            {{ isMeshJob ? 'Last lease renewal' : 'Actively processing' }}
            {{ runningElapsed }}{{ isMeshJob ? ' ago' : '' }} ·
          </span>
          <span
            v-if="jobFinishedAtValue && !isMeshJob"
            class="font-semibold tabular-nums"
          >
            Processing time: {{ generationDuration || 'Unavailable' }} ·
          </span>
          Queued {{ formatDateTime(job.createdAt) }}
          <template
            v-if="
              !isMeshJob &&
              jobStartedAtValue &&
              job.status !== 'RUNNING' &&
              job.status !== 'PENDING'
            "
          >
            · Started {{ formatDateTime(jobStartedAtValue) }}
          </template>
          <template v-if="jobFinishedAtValue">
            · Finished {{ formatDateTime(jobFinishedAtValue) }}
          </template>
          · attempt {{ job.attempts }} · priority {{ job.priority }}
        </p>

        <div
          v-if="job.error"
          class="kr-text-error-xs line-clamp-3 rounded-xl border border-error/30 bg-error/10 px-2 py-1"
          :title="job.error"
        >
          <span v-if="errorIsFromEarlierAttempt" class="font-semibold">
            Earlier attempt ·
          </span>
          {{ job.error }}
        </div>

        <div class="mt-auto flex flex-wrap items-center gap-1 pt-1">
          <button
            type="button"
            class="kr-btn-ghost-xs-2xl"
            :aria-expanded="briefOpen"
            @click="briefOpen = !briefOpen"
          >
            {{
              briefOpen
                ? 'Hide brief'
                : isMeshJob
                  ? 'Mesh receipt'
                  : 'Full brief'
            }}
          </button>
          <button
            v-if="!isMeshJob"
            type="button"
            class="kr-btn-ghost-xs-2xl"
            :disabled="!jobPrompt || !canShowJobContent"
            :title="
              canShowJobContent
                ? 'Copy prompt'
                : 'Reveal mature content before copying this prompt'
            "
            @click="handleCopy"
          >
            {{ copied ? 'Copied' : 'Copy prompt' }}
          </button>

          <div
            v-if="!isRestylePilot"
            class="ml-auto flex flex-wrap items-center justify-end gap-1"
          >
            <form
              v-if="job.status === 'PENDING'"
              class="flex items-center gap-1"
              @submit.prevent="applyPriority"
            >
              <input
                v-model="priorityDraft"
                type="number"
                inputmode="numeric"
                step="1"
                :min="MIN_ART_JOB_PRIORITY"
                :max="MAX_ART_JOB_PRIORITY"
                class="input input-bordered input-xs w-16 rounded-2xl font-mono"
                :class="parsedPriorityDraft === null ? 'input-error' : ''"
                :aria-label="`Priority for ArtJob ${job.id}`"
                :aria-invalid="parsedPriorityDraft === null"
                :title="`Priority from ${MIN_ART_JOB_PRIORITY} to ${MAX_ART_JOB_PRIORITY}; higher jobs run first`"
              />
              <button
                type="submit"
                class="kr-btn-xs-2xl btn-accent"
                :disabled="!canSetPriority"
              >
                <span v-if="priorityBusy" class="kr-spinner-xs" />
                {{ priorityBusy ? 'Saving' : 'Set priority' }}
              </button>
            </form>
            <button
              v-if="!isMeshJob && isEditableInPlace"
              type="button"
              class="btn btn-primary btn-xs rounded-2xl"
              :disabled="!canShowJobContent"
              @click="emit('edit', job, 'EDIT')"
            >
              Edit & queue
            </button>
            <button
              v-else-if="!isMeshJob && job.status === 'RUNNING'"
              type="button"
              class="btn btn-primary btn-xs rounded-2xl"
              :disabled="!canShowJobContent"
              @click="emit('edit', job, 'NEW_OUTPUT')"
            >
              Edit as new job
            </button>
            <button
              v-if="!isMeshJob && job.status === 'DONE'"
              type="button"
              class="btn btn-primary btn-xs rounded-2xl"
              :disabled="!canShowJobContent"
              @click="emit('edit', job, 'NEW_OUTPUT')"
            >
              Edited output
            </button>
            <button
              v-if="!isMeshJob && job.status === 'DONE' && job.artImageId"
              type="button"
              class="btn btn-warning btn-xs rounded-2xl"
              :disabled="!canShowJobContent"
              @click="emit('edit', job, 'OVERWRITE')"
            >
              Edit & replace
            </button>
            <button
              v-if="job.status === 'FAILED' && !isMeshJob"
              type="button"
              class="kr-btn-ghost-xs-2xl"
              :disabled="failedActionBusy"
              @click="handleFailedAction('retry')"
            >
              Retry unchanged
            </button>
            <button
              v-if="
                job.status === 'PENDING' ||
                job.status === 'RUNNING' ||
                job.status === 'FAILED'
              "
              type="button"
              class="btn btn-ghost btn-xs rounded-2xl text-error"
              :disabled="failedActionBusy"
              @click="
                job.status === 'FAILED'
                  ? handleFailedAction('dismiss')
                  : artJobStore.cancelJob(job.id)
              "
            >
              {{ job.status === 'FAILED' ? 'Dismiss failure' : 'Cancel' }}
            </button>
          </div>
        </div>

        <p v-if="failedActionError" class="text-xs text-error" role="alert">
          {{ failedActionError }}
        </p>
        <p v-else-if="job.status === 'FAILED' && isMeshJob" class="text-xs">
          Retry a mesh from its original request.
        </p>

        <div
          v-if="briefOpen"
          class="flex flex-col gap-2 rounded-xl border border-base-300 bg-base-200/40 p-2 text-xs"
        >
          <div
            v-if="!canShowJobContent"
            class="flex flex-wrap items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 p-2 text-warning-content"
          >
            <span class="min-w-0 flex-1">{{ hiddenMatureMessage }}</span>
            <button
              v-if="canRevealMatureJob"
              type="button"
              class="kr-btn-outline-plain btn-xs rounded-2xl"
              :aria-label="`Reveal mature ArtJob ${job.id}`"
              @click="revealMatureJob"
            >
              <Icon name="kind-icon:eye" class="kr-icon-4" />
              Reveal
            </button>
          </div>
          <template v-else-if="meshSummary">
            <div v-if="meshSummary.requestKey">
              <div class="font-semibold text-base-content/60">Request key</div>
              <p class="break-all font-mono">{{ meshSummary.requestKey }}</p>
            </div>
            <div v-if="meshSummary.delivery">
              <div class="font-semibold text-base-content/60">
                Model SHA-256
              </div>
              <p class="break-all font-mono">
                {{ meshSummary.delivery.sha256 }}
              </p>
            </div>
            <p v-else>Delivery receipt not yet verified.</p>
          </template>
          <template v-else-if="!isMeshJob">
            <div v-if="jobPageLabel || jobImagePath">
              <div
                class="font-semibold uppercase tracking-wide text-base-content/50"
              >
                Destination
              </div>
              <p v-if="jobPageLabel" class="mt-1">{{ jobPageLabel }}</p>
              <p
                v-if="jobImagePath"
                class="mt-1 break-all font-mono text-[10px] text-base-content/70"
              >
                {{ jobImagePath }}
              </p>
            </div>
            <div>
              <div
                class="font-semibold uppercase tracking-wide text-base-content/50"
              >
                Prompt
              </div>
              <p class="mt-1 whitespace-pre-wrap leading-relaxed">
                {{ jobPrompt }}
              </p>
            </div>
            <div>
              <div
                class="font-semibold uppercase tracking-wide text-base-content/50"
              >
                Negative prompt
              </div>
              <p class="mt-1 whitespace-pre-wrap text-base-content/70">
                {{ jobNegativePrompt || 'None' }}
              </p>
            </div>
            <div class="flex flex-wrap gap-1">
              <span
                v-for="setting in jobSettings"
                :key="setting"
                class="kr-badge-outline-sm h-auto rounded-2xl py-1 text-[10px]"
              >
                {{ setting }}
              </span>
            </div>
          </template>
        </div>
      </div>
    </div>
    <EntityObjectCard
      v-if="showOriginCard && resolvedOrigin"
      :link="resolvedOrigin"
      @close="showOriginCard = false"
    />

    <Teleport to="body">
      <div
        v-if="showArtCard && artStore.currentArtImage?.id === job.artImageId"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
        role="dialog"
        aria-modal="true"
        :aria-label="`Art card for ArtImage ${job.artImageId}`"
        @click.self="closeArtCard"
        @keydown.esc="closeArtCard"
      >
        <div class="max-h-[90dvh] w-full max-w-5xl overflow-y-auto">
          <ArtInteract embedded @close="closeArtCard" />
        </div>
      </div>
    </Teleport>
  </article>
</template>

<script setup lang="ts">
import {
  isMesh3dArtJobPayload,
  isVideoRestyleArtJobPayload,
} from '@/utils/artJobMedia'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  watchEffect,
} from 'vue'
import { useArtJobStore, type ArtJobRecord } from '@/stores/artJobStore'
import { useArtJobPriorityStore } from '@/stores/artJobPriorityStore'
import {
  MAX_ART_JOB_PRIORITY,
  MIN_ART_JOB_PRIORITY,
  parseArtJobPriority,
} from '@/utils/artJobPriority'
import { useArtStore } from '@/stores/artStore'
import { useUserStore } from '@/stores/userStore'
import { useEntityArtLinkStore } from '@/stores/entityArtLinkStore'
import { entityArtTypeLabel } from '@/utils/entityArtLink'
import EntityObjectCard from '@/components/art/entity-object-card.vue'
import ArtInteract from '@/components/art/art-interact.vue'
import {
  artJobOrigin,
  artJobOriginLabel,
  artJobFinishedAt,
  artJobImagePath,
  artJobImageVersion,
  artJobNegativePrompt,
  artJobMeshSummary,
  artJobOutputKind,
  artJobPageLabel,
  artJobPrompt,
  artJobPublicImageSrc,
  artJobRequestId,
  artJobSettings,
  artJobTitle,
  artJobVariant,
  artJobVisibility,
  formatArtJobProcessingTime,
  type ArtJobOutputKind,
} from '@/utils/artJobFields'

type EditorAction = 'EDIT' | 'NEW_OUTPUT' | 'OVERWRITE'

const props = defineProps<{
  job: ArtJobRecord
  layout?: 'row' | 'strip'
}>()

const isMeshJob = computed(() => isMesh3dArtJobPayload(props.job.payload))
const meshSummary = computed(() => artJobMeshSummary(props.job))

const isStrip = computed(() => props.layout === 'strip')
const briefOpen = ref(false)

const statusTileClass = computed<string>(() => {
  const status = props.job.status
  if (status === 'FAILED') return 'bg-error/10 text-error'
  if (status === 'RUNNING') return 'bg-info/10 text-info'
  if (status === 'CANCELLED') return 'bg-base-200 text-base-content/40'
  if (status === 'DONE') return 'bg-success/10 text-success'
  return 'bg-warning/10 text-warning'
})

const statusTileIcon = computed<string>(() => {
  const status = props.job.status
  if (status === 'FAILED') return 'kind-icon:alert-triangle'
  if (status === 'RUNNING') return 'kind-icon:sparkles'
  if (status === 'CANCELLED') return 'kind-icon:x'
  if (status === 'DONE') return 'kind-icon:check-circle'
  return 'kind-icon:clock'
})

const isRestylePilot = computed(() =>
  isVideoRestyleArtJobPayload(props.job.payload),
)

const emit = defineEmits<{
  edit: [job: ArtJobRecord, action: EditorAction]
}>()

const artJobStore = useArtJobStore()

const failedActionBusy = ref(false)
const failedActionError = ref('')

async function handleFailedAction(action: 'retry' | 'dismiss'): Promise<void> {
  if (failedActionBusy.value || props.job.status !== 'FAILED') return
  failedActionBusy.value = true
  failedActionError.value = ''
  try {
    const saved =
      action === 'retry'
        ? await artJobStore.requeueJob(props.job.id)
        : await artJobStore.cancelJob(props.job.id)
    if (!saved)
      failedActionError.value = artJobStore.error || 'Job not updated.'
  } catch {
    failedActionError.value =
      'Could not update this job. Refresh and try again.'
  } finally {
    failedActionBusy.value = false
  }
}

const priorityStore = useArtJobPriorityStore()
const artStore = useArtStore()
const userStore = useUserStore()
const entityArtLinkStore = useEntityArtLinkStore()
const copied = ref(false)
const priorityDraft = ref(String(props.job.priority))
const promptExpanded = ref(false)
const locallyRevealedMature = ref(false)
const runningElapsed = ref('')
let runningTimer: ReturnType<typeof setInterval> | null = null

const parsedPriorityDraft = computed<number | null>(() => {
  const parsed = parseArtJobPriority(priorityDraft.value)
  return parsed.ok ? parsed.priority : null
})

const priorityBusy = computed<boolean>(() =>
  priorityStore.prioritizingJobIds.includes(props.job.id),
)

const canSetPriority = computed<boolean>(() => {
  const priority = parsedPriorityDraft.value
  return (
    priority !== null && priority !== props.job.priority && !priorityBusy.value
  )
})

watch(
  () => props.job.priority,
  (priority) => {
    priorityDraft.value = String(priority)
  },
)

const jobPrompt = computed<string>(() => artJobPrompt(props.job))

const jobNegativePrompt = computed<string>(() =>
  artJobNegativePrompt(props.job),
)

const jobVisibility = computed(() => artJobVisibility(props.job))

const ownsJob = computed<boolean>(() => {
  const viewerId = userStore.userId
  return typeof viewerId === 'number' && props.job.userId === viewerId
})

const canShowJobContent = computed<boolean>(
  () =>
    !jobVisibility.value.isMature ||
    artStore.showMature ||
    locallyRevealedMature.value,
)

/** Only a DONE job renders the image block that carries the click-to-reveal. */
const hasPreviewSurface = computed<boolean>(() => props.job.status === 'DONE')

const canRevealMatureJob = computed<boolean>(() => {
  return (
    jobVisibility.value.isMature &&
    !canShowJobContent.value &&
    !userStore.isMaturityRestricted &&
    (jobVisibility.value.isPublic || ownsJob.value)
  )
})

const hiddenMatureMessage = computed<string>(() => {
  if (userStore.isMaturityRestricted) {
    return 'Mature content is unavailable for this account.'
  }
  if (!jobVisibility.value.isPublic && !ownsJob.value) {
    return "Inline reveal is unavailable for another user's private job."
  }
  /*
   * Only a DONE job renders a preview surface to click (see the
   * `job.status === 'DONE'` guard on the preview block). Telling the owner of a
   * FAILED or still-queued mature job to "click the preview" pointed at an
   * affordance that was never rendered, so its prompt -- and on a failure, the
   * error context that makes the prompt worth reading -- could not be reached
   * at all. Silas hit this on ArtJob 22838, 2026-09-16.
   */
  if (!hasPreviewSurface.value) {
    return 'Mature prompt is hidden. Use Reveal to read it.'
  }
  return 'Mature prompt and preview are hidden. Click the preview to reveal this job.'
})

const jobTitle = computed<string>(() => artJobTitle(props.job))

const jobPageLabel = computed<string>(() => artJobPageLabel(props.job))

/*
 * The object this image was made for.
 *
 * An ArtImage is a standalone generation, something made by hand in the art
 * generator, or art made FOR another object -- and until now the card showed
 * no trace of the third case even though the payload has always carried it.
 * The id is all the payload holds, so the name comes from a batched lookup;
 * the link renders as soon as it lands and the card shows the type meanwhile.
 */
const showOriginCard = ref(false)

const showArtCard = ref(false)
const openingArtCard = ref(false)

async function openArtCard() {
  const id = props.job.artImageId
  if (typeof id !== 'number' || openingArtCard.value) return
  openingArtCard.value = true
  try {
    const result = await artStore.selectArtImage(id)
    showArtCard.value = result.success !== false
  } finally {
    openingArtCard.value = false
  }
}

function closeArtCard() {
  showArtCard.value = false
  if (artStore.currentArtImage?.id === props.job.artImageId) {
    artStore.deselectArtImage()
  }
}

const jobOrigin = computed(() => artJobOrigin(props.job))

const resolvedOrigin = computed(() =>
  jobOrigin.value.kind === 'entity'
    ? entityArtLinkStore.get(
        jobOrigin.value.entityType,
        jobOrigin.value.entityId,
      )
    : null,
)

const originTypeLabel = computed<string>(() =>
  jobOrigin.value.kind === 'entity'
    ? entityArtTypeLabel(jobOrigin.value.entityType)
    : '',
)

const originLabel = computed<string>(() => resolvedOrigin.value?.label ?? '')

/** Shown when there is nothing to link to: a non-entity origin, a reference
 *  still resolving, or an object deleted after its art was queued. */
const originText = computed<string>(() => {
  const origin = jobOrigin.value
  if (origin.kind !== 'entity') {
    return origin.kind === 'standalone' ? '' : artJobOriginLabel(origin)
  }
  const resolved = resolvedOrigin.value
  if (!resolved) return `${originTypeLabel.value} #${origin.entityId}`
  if (!resolved.exists) {
    return `${originTypeLabel.value} #${origin.entityId} · deleted`
  }
  return `${originTypeLabel.value} · ${resolved.label ?? ''}`
})

watchEffect(() => {
  const origin = jobOrigin.value
  if (origin.kind === 'entity') {
    entityArtLinkStore.request(origin.entityType, origin.entityId)
  }
})

const jobVariant = computed<string>(() => artJobVariant(props.job))

const jobRequestId = computed<string>(() => artJobRequestId(props.job))

const jobImagePath = computed<string>(() => artJobImagePath(props.job))

const jobSettings = computed<string[]>(() => artJobSettings(props.job))
const jobCheckpoint = computed<string>(
  () =>
    jobSettings.value
      .find((setting) => setting.startsWith('model: '))
      ?.slice(7) || '',
)

const activeJobSettings = computed<string[]>(() =>
  isMeshJob.value || !canShowJobContent.value
    ? []
    : jobSettings.value
        .slice(0, 4)
        .filter((setting) => !setting.startsWith('model: ')),
)

const jobFinishedAtValue = computed<string | Date | null>(() =>
  props.job.status === 'DONE' ? artJobFinishedAt(props.job) : null,
)

const errorIsFromEarlierAttempt = computed<boolean>(
  () => props.job.status === 'RUNNING' || props.job.status === 'PENDING',
)

const imageVersion = computed<string>(() => artJobImageVersion(props.job))

const publicImageSrc = computed<string>(() => artJobPublicImageSrc(props.job))

const jobImageSrc = computed<string>(() => {
  const id = props.job.artImageId
  if (typeof id !== 'number') return ''
  return publicImageSrc.value || artJobStore.imageSrcById[id] || ''
})

const jobImageKind = computed<ArtJobOutputKind>(() => {
  const id = props.job.artImageId
  const cachedKind =
    typeof id === 'number' && !publicImageSrc.value
      ? artJobStore.imageInfoById[id]?.kind
      : null
  return artJobOutputKind(props.job, cachedKind)
})

const isLoadingPreview = computed<boolean>(() => {
  const id = props.job.artImageId
  return typeof id === 'number' && artJobStore.loadingImageIds.includes(id)
})

/*
 * WHO MAY SEE THIS AT ALL. Two independent rules, per Silas 2026-09-17.
 *
 *   isMature  -- shown only to a non-child account that has opted into mature
 *                content. A local reveal exists for a shared screen, and it is
 *                still bounded by that account setting.
 *   isPublic  -- FALSE means the admin or the owner, full stop. There is no
 *                override for anyone else and no affordance offering one; the
 *                image simply is not theirs to see. The server enforces this
 *                independently in /api/art/images/[id]/file.get.ts.
 *
 * A private image therefore needs no gate for its OWNER: "Load protected
 * preview" was asking Silas to click past a boundary that does not apply to
 * him, once per card, across a queue of thousands. The click existed because
 * the card only ever built an anonymous URL, which a private row has none of,
 * so it fell back to a manual authenticated fetch.
 */
/** The image is mine, so privacy has nothing to say about it. */
const viewerOwnsJob = computed<boolean>(() => {
  const viewerId = userStore.user?.id
  return typeof viewerId === 'number' && viewerId === props.job.userId
})

/*
 * The card does not render at all. Two independent reasons, both absolute.
 *
 *   mature + a maturity-restricted account -- "a mature object should not even
 *     look like it exists for children accounts, so that things like text
 *     should not be viewable either".
 *
 *   private + neither owner nor admin -- "a private object should not show up
 *     AT ALL for non-admin non-owners. they don't exist" (Silas, 2026-09-17).
 *
 * A placeholder reading "Private output" was the wrong answer to the second:
 * it still told someone the job existed, who made it and that there was
 * something there to want. Absence is the answer. An admin still sees it,
 * behind the deliberate override below, because someone has to be able to
 * moderate what they cannot see by default.
 */
const hiddenFromViewer = computed<boolean>(() => {
  if (jobVisibility.value.isMature && userStore.isMaturityRestricted)
    return true
  if (jobVisibility.value.isPublic) return false
  return !viewerOwnsJob.value && !userStore.isAdmin
})

/*
 * An admin who is NOT the owner keeps the gate.
 *
 * Silas, 2026-09-17: "an admin, including me, should actually have the gate
 * with an optional unblock if I am not the owner but it is not public. that's
 * an admin override consideration but that still respects someone's decision
 * to make something non-public."
 *
 * So the override exists and is deliberate: it is never automatic, it is
 * labelled as an override rather than as a preview, and someone else's choice
 * to keep an image private is visible in the act of crossing it.
 */
const adminMayOverridePrivate = computed<boolean>(
  () =>
    userStore.isAdmin && !viewerOwnsJob.value && !jobVisibility.value.isPublic,
)

const adminOverrodePrivate = ref(false)

/** No boundary at all: the owner, or an admin who has chosen to override. */
const viewerMaySeePrivate = computed<boolean>(
  () => viewerOwnsJob.value || adminOverrodePrivate.value,
)

const canLoadProtectedPreview = computed<boolean>(() => {
  return (
    // Never offered to someone the privacy rule excludes: a private image is
    // not theirs to load, so there is no button inviting them to try. The
    // server refuses them regardless; this stops the UI implying otherwise.
    (viewerMaySeePrivate.value || adminMayOverridePrivate.value) &&
    canShowJobContent.value &&
    typeof props.job.artImageId === 'number' &&
    !publicImageSrc.value &&
    !jobImageSrc.value
  )
})

const previewPlaceholder = computed<string>(() => {
  if (props.job.status !== 'DONE') return props.job.status
  if (typeof props.job.artImageId !== 'number') {
    return props.job.payload.outputImageDeleted === true
      ? 'Image deleted'
      : 'No output image'
  }
  // For anyone else this is not a gate to cross, it is simply not theirs.
  if (viewerMaySeePrivate.value) return 'Loading preview'
  // Same words either way: an admin sees that it is private and is offered the
  // override button below; everyone else sees only that it is not theirs.
  return 'Private output'
})

const isEditableInPlace = computed<boolean>(() =>
  ['PENDING', 'FAILED', 'CANCELLED'].includes(props.job.status),
)

const jobStartedAtValue = computed<string | Date | null>(() => {
  const payloadValue = props.job.payload.processingStartedAt
  if (typeof payloadValue === 'string' && payloadValue.trim()) {
    const timestamp = new Date(payloadValue).getTime()
    if (Number.isFinite(timestamp)) return payloadValue
  }
  return props.job.claimedAt
})

const runningStartedAt = computed<number | null>(() => {
  if (props.job.status !== 'RUNNING') return null
  const value = isMeshJob.value ? props.job.claimedAt : jobStartedAtValue.value
  if (!value) return null
  const startedAt = new Date(value).getTime()
  return Number.isFinite(startedAt) ? startedAt : null
})

const generationDuration = computed<string>(() =>
  formatArtJobProcessingTime(jobStartedAtValue.value, jobFinishedAtValue.value),
)

/*
 * Fetch it automatically for a viewer who is allowed it anyway.
 *
 * Gated on maturity as well: `isMature` is a separate rule with its own
 * deliberate reveal, so an owner who hides mature content still gets the
 * reveal step rather than the image.
 */
/*
 * `watch` ON EXPLICIT SOURCES, NOT watchEffect.
 *
 * watchEffect tracks everything read inside it -- including, through
 * loadProtectedPreview, artJobStore.loadJobImage, which READS and then WRITES
 * `loadingImageIds`. So the effect depended on its own side effect: every load
 * that finished mutated the array, re-triggered the effect, and started
 * another. A load that SUCCEEDS settles (the version cache short-circuits the
 * next run), but a load that FAILS never records a version, so it retried
 * forever -- the finished previews "popping in and out of loading state" Silas
 * reported on 2026-09-18.
 *
 * Naming the sources breaks the cycle: this re-runs when the job, the viewer's
 * rights, or the image version change, and never because the store noted that
 * a fetch started or stopped.
 */
watch(
  () => [
    props.job.artImageId,
    imageVersion.value,
    viewerOwnsJob.value,
    canLoadProtectedPreview.value,
    jobVisibility.value.isMature,
    artStore.showMature,
  ],
  () => {
    // Owner only. An admin overriding someone else's privacy choice does it by
    // hand, every time, rather than having it done silently on their behalf.
    if (!viewerOwnsJob.value) return
    if (!canLoadProtectedPreview.value) return
    if (jobVisibility.value.isMature && !artStore.showMature) return
    void loadProtectedPreview()
  },
  { immediate: true },
)

/** Cross the privacy gate deliberately, then fetch. */
async function revealPrivateOutput(): Promise<void> {
  if (adminMayOverridePrivate.value) adminOverrodePrivate.value = true
  await loadProtectedPreview()
}

async function loadProtectedPreview(includeMature = false): Promise<void> {
  const id = props.job.artImageId
  if (typeof id !== 'number') return
  // Pass the job's version so an OVERWRITE retry — which reuses this ArtImage
  // id with new bytes — refetches instead of serving the previous render.
  await artJobStore.loadJobImage(id, imageVersion.value, includeMature)
}

/**
 * Re-hide a job revealed on this card.
 *
 * Reveal used to be one-way: once clicked there was no way back without a
 * reload, which is the wrong default for mature content on a shared screen
 * (Silas, 2026-09-16). Only the local reveal is undone -- artStore.showMature
 * is the account-level setting and is not touched here.
 */
function hideMatureJob(): void {
  locallyRevealedMature.value = false
}

const canHideMatureJob = computed<boolean>(
  () =>
    jobVisibility.value.isMature &&
    locallyRevealedMature.value &&
    !artStore.showMature,
)

async function revealMatureJob(): Promise<void> {
  if (!canRevealMatureJob.value) return

  locallyRevealedMature.value = true
  if (!jobImageSrc.value && typeof props.job.artImageId === 'number') {
    await loadProtectedPreview(true)
  }
}

async function handleCopy(): Promise<void> {
  if (!canShowJobContent.value) return
  const prompt = jobPrompt.value
  if (!prompt || !navigator.clipboard) return
  await navigator.clipboard.writeText(prompt)
  copied.value = true
  window.setTimeout(() => {
    copied.value = false
  }, 1500)
}

async function applyPriority(): Promise<void> {
  const priority = parsedPriorityDraft.value
  if (priority === null || priority === props.job.priority) return
  await priorityStore.setPriority(props.job.id, priority)
}

function stopRunningTimer(): void {
  if (runningTimer === null) return
  clearInterval(runningTimer)
  runningTimer = null
}

function formatElapsed(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
  }
  return `${minutes}:${String(remainder).padStart(2, '0')}`
}

function updateRunningElapsed(): void {
  const startedAt = runningStartedAt.value
  if (startedAt === null) {
    runningElapsed.value = ''
    return
  }
  runningElapsed.value = formatElapsed((Date.now() - startedAt) / 1000)
}

function syncRunningTimer(): void {
  stopRunningTimer()
  updateRunningElapsed()
  if (runningStartedAt.value === null) return
  runningTimer = setInterval(updateRunningElapsed, 1000)
}

watch(runningStartedAt, syncRunningTimer)
onMounted(syncRunningTimer)
onBeforeUnmount(stopRunningTimer)

function jobStatusClass(status: string): string {
  if (status === 'DONE') return 'badge-success'
  if (status === 'FAILED') return 'badge-error'
  if (status === 'RUNNING') return 'badge-info'
  if (status === 'CANCELLED') return 'badge-ghost'
  return 'badge-warning'
}

function formatDateTime(value: string | Date | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>
