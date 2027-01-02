<template>
  <div
    class="@container flex h-full min-h-0 flex-col gap-2"
    data-testid="daily-dream-studio"
  >
    <header-page-bar>
      <nav
        class="flex min-w-0 flex-1 gap-1 overflow-x-auto"
        aria-label="Dream Studio views"
      >
        <button
          v-for="tab in visibleViews"
          :key="tab.id"
          type="button"
          class="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold transition"
          :class="
            view === tab.id
              ? 'bg-primary text-primary-content shadow'
              : 'hover:bg-base-200'
          "
          :aria-pressed="view === tab.id"
          @click="view = tab.id"
        >
          <Icon :name="tab.icon" class="size-4" aria-hidden="true" />
          <span :class="view === tab.id ? '' : 'sr-only sm:not-sr-only'">{{
            tab.label
          }}</span>
          <span
            v-if="tab.id === 'pitches' && reviewCount"
            class="grid min-w-5 place-items-center rounded-full bg-secondary px-1 text-xs text-secondary-content"
            >{{ reviewCount }}</span
          >
        </button>
      </nav>
    </header-page-bar>

    <daily-dream-preset-console
      v-if="canCreate"
      v-show="view === 'presets'"
      :key="viewerKey"
      :active="view === 'presets'"
      @custom="newDraft"
      @edit="openPreset"
    />

    <div
      v-if="view === 'create' && canCreate"
      class="kr-panes gap-2 @min-[56rem]:grid-cols-[minmax(0,1fr)_19rem]"
    >
      <section
        class="kr-pane relative isolate rounded-2xl border border-primary/25 bg-neutral text-neutral-content"
        data-testid="dream-studio-table"
      >
        <img
          v-if="!heroFailed"
          :key="heroArt"
          :src="heroArt"
          alt=""
          class="absolute inset-0 -z-10 size-full object-cover opacity-35"
          @error="heroFailed = true"
        />
        <div
          class="absolute inset-0 -z-10 bg-linear-to-b from-neutral/40 via-neutral/75 to-neutral"
        />
        <div class="kr-pane-scroll max-h-full min-h-0 flex-1 px-3 pb-3 sm:px-4">
          <fieldset
            class="min-w-0 space-y-3 py-3"
            :disabled="busy || !!submission"
          >
            <div class="space-y-2">
              <label class="block text-sm font-bold">
                Title
                <input
                  v-model="recipeTitle"
                  maxlength="80"
                  class="input input-bordered mt-1 w-full bg-base-100 text-base-content"
                  placeholder="Give this dream a name (optional)"
                />
              </label>
              <label class="block text-sm font-bold">
                Concept description
                <textarea
                  v-model="sharedDirection"
                  maxlength="2000"
                  rows="3"
                  class="textarea textarea-bordered mt-1 w-full bg-base-100 text-base-content"
                  placeholder="What should we dream up?"
                />
              </label>
            </div>
            <div class="flex flex-wrap items-start gap-2 text-base-content">
              <resource-hybrid-composer :key="viewerKey" />
              <div class="min-w-48 flex-1">
                <art-facet-selector
                  v-model="sharedFacetIds"
                  label="Facets for everything"
                  :public-only="visibility === 'public'"
                  :allow-mature="mature"
                  :owner-only-private="true"
                  :allow-artwork-request="false"
                  inspect-on-click
                  compact
                />
              </div>
              <div class="rounded-2xl bg-base-100/90 px-2 py-1.5">
                <daily-dream-reference-picker
                  v-model="sharedReferences"
                  :is-public="visibility === 'public'"
                  :is-mature="mature"
                  :disabled="busy"
                  :remaining="remainingReferences"
                  label="Resources"
                  fixed-only
                />
              </div>
              <daily-dream-image-model-picker
                :key="viewerKey + ':shared-model'"
                v-model="sharedImageModel"
                label="Recipe image model"
                default-label="Default · Krea 2"
                :is-public="visibility === 'public'"
                :is-mature="mature"
                :disabled="busy"
              />
              <daily-dream-recipe-editor
                v-model="sharedIngredients"
                label="Shared recipe"
                :is-public="visibility === 'public'"
                :is-mature="mature"
                :disabled="busy"
                :remaining="remainingIngredients()"
              />
            </div>
            <div
              class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-3"
            >
              <button
                v-for="output in outputs"
                :key="output.key"
                type="button"
                class="group relative aspect-3/4 overflow-hidden rounded-2xl border-2 border-white/15 text-left shadow-lg transition hover:-translate-y-0.5 hover:border-primary"
                :aria-label="'Edit ' + dailyDreamOutputLabel(output.kind)"
                @click="editingKey = output.key"
              >
                <dream-studio-output-card-art
                  :kind="output.kind"
                  :fallback="heroFailed ? undefined : heroArt"
                />
                <div class="absolute inset-x-0 bottom-0 space-y-1 p-3">
                  <p class="font-serif text-xl font-black leading-none">
                    {{ dailyDreamOutputLabel(output.kind) }}
                  </p>
                  <p class="line-clamp-3 text-xs leading-snug opacity-85">
                    {{ output.direction || 'Tap to add a detail' }}
                  </p>
                  <p
                    v-if="
                      output.facetIds.length ||
                      output.references?.length ||
                      output.ingredients?.length
                    "
                    class="text-[11px] font-bold text-primary"
                  >
                    {{
                      output.facetIds.length
                        ? output.facetIds.length + ' facets'
                        : ''
                    }}
                    {{
                      output.references?.length
                        ? output.references.length + ' resources'
                        : ''
                    }}
                    {{
                      output.ingredients?.length
                        ? output.ingredients.length + ' recipe slots'
                        : ''
                    }}
                  </p>
                </div>
              </button>
              <div
                v-if="!queuedEdit && outputs.length < DAILY_DREAM_MAX_OUTPUTS"
                class="grid aspect-3/4 grid-rows-5 gap-1.5"
                aria-label="Add a creation"
              >
                <button
                  v-for="kind in resourceKinds"
                  :key="kind"
                  type="button"
                  class="relative overflow-hidden rounded-xl border border-dashed border-white/30 text-sm font-bold hover:border-primary disabled:opacity-40"
                  :disabled="busy"
                  @click="addOutput(kind)"
                >
                  <dream-studio-output-card-art
                    :kind="kind"
                    :fallback="heroFailed ? undefined : heroArt"
                    compact
                  />
                  <span class="absolute inset-0 flex items-center pl-2"
                    ><span class="rounded-full bg-neutral/80 px-2 py-0.5"
                      >+ {{ dailyDreamOutputLabel(kind) }}</span
                    ></span
                  >
                </button>
              </div>
            </div>
          </fieldset>
        </div>

        <footer
          class="shrink-0 border-t border-white/15 bg-neutral/95 p-2 sm:p-3"
          data-testid="dream-studio-compose-actions"
        >
          <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div
              class="flex rounded-full bg-white/10 p-0.5"
              role="group"
              aria-label="Text engine"
            >
              <button
                v-for="option in providerOptions"
                :key="option.id"
                type="button"
                class="rounded-full px-3 py-1 text-xs font-bold"
                :class="
                  provider === option.id
                    ? 'bg-primary text-primary-content'
                    : 'opacity-75'
                "
                :disabled="busy || !!submission"
                :aria-pressed="provider === option.id"
                @click="provider = option.id"
              >
                {{ option.label }}
              </button>
            </div>
            <div
              class="flex items-center rounded-full bg-white/10 p-0.5"
              role="group"
              aria-label="Pitches per creation"
            >
              <button
                v-for="count in [0, 1, 2, 3, 4, 5]"
                :key="count"
                type="button"
                class="min-w-7 rounded-full px-2 py-1 text-xs font-bold disabled:opacity-40"
                :class="
                  pitchCount === count
                    ? 'bg-secondary text-secondary-content'
                    : 'opacity-75'
                "
                :disabled="queuedEdit || busy || !!submission"
                :aria-pressed="pitchCount === count"
                :aria-label="
                  count
                    ? count + ' pitches each'
                    : 'Create directly, no pitches'
                "
                @click="pitchCount = count"
              >
                {{ count || 'Direct' }}
              </button>
            </div>
            <button
              type="button"
              class="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-bold"
              :disabled="busy || !!submission"
              :aria-pressed="visibility === 'public'"
              @click="
                visibility = visibility === 'public' ? 'private' : 'public'
              "
            >
              <Icon
                :name="
                  visibility === 'public' ? 'kind-icon:globe' : 'kind-icon:lock'
                "
                class="size-3.5"
              />
              {{ visibility === 'public' ? 'Public' : 'Private' }}
            </button>
            <button
              v-if="userStore.showMature"
              type="button"
              class="rounded-full px-3 py-1 text-xs font-bold"
              :class="
                mature ? 'bg-warning text-warning-content' : 'bg-white/10'
              "
              :disabled="busy || !!submission"
              :aria-pressed="mature"
              @click="mature = !mature"
            >
              Mature
            </button>
            <span class="flex-1" />
            <span class="text-xs opacity-75">{{ planSummary }}</span>
            <button
              type="button"
              class="btn btn-ghost btn-sm text-neutral-content @min-[56rem]:hidden"
              @click="queueOpen = true"
            >
              My dreams
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm text-neutral-content"
              :disabled="busy || !!submission || !outputs.length"
              @click="saveDraft(false)"
            >
              {{ queuedEdit ? 'Save changes' : 'Save' }}
            </button>
            <button
              v-if="!queuedEdit"
              type="button"
              class="btn btn-ghost btn-sm text-neutral-content"
              :disabled="busy || !!submission || !outputs.length"
              @click="showPresetSave"
            >
              Save preset
            </button>
            <button
              v-if="!queuedEdit && !submission?.presetSaved"
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="busy || !outputs.length"
              @click="saveDraft(true)"
            >
              <Icon name="kind-icon:sparkles" class="size-4" />
              {{
                busy
                  ? 'Working…'
                  : submission?.accepted
                    ? 'Retry preset save'
                    : submission
                      ? 'Retry submission'
                      : 'Dream it'
              }}
            </button>
            <button
              v-if="submission?.presetSaved"
              type="button"
              class="btn btn-primary btn-sm"
              @click="newDraft"
            >
              New recipe
            </button>
          </div>
          <p
            v-if="requestMessage"
            :role="requestError ? 'alert' : 'status'"
            class="mt-1 text-sm"
            :class="requestError ? 'text-error' : 'opacity-75'"
          >
            {{ requestMessage }}
          </p>
        </footer>

        <div
          v-if="presetSaveOpen"
          class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Save recipe preset"
          @click.self="presetSaveOpen = false"
          @keydown.esc="presetSaveOpen = false"
        >
          <form
            class="kr-scroll max-h-full w-full max-w-md space-y-3 rounded-2xl bg-base-100 p-4 text-base-content shadow-xl"
            @submit.prevent="savePreset"
          >
            <h2 class="font-serif text-xl font-black">Save recipe preset</h2>
            <label class="block text-sm font-bold">
              Name
              <input
                v-model="presetName"
                class="input input-bordered w-full"
                maxlength="80"
                required
              />
            </label>
            <label class="block text-sm font-bold">
              Description
              <textarea
                v-model="presetDescription"
                class="textarea textarea-bordered w-full"
                maxlength="500"
                rows="3"
              />
            </label>
            <daily-dream-preset-cover-picker
              v-model="presetCoverKey"
              :disabled="busy"
            />
            <p v-if="requestError" role="alert" class="text-sm text-error">
              {{ requestMessage }}
            </p>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                :disabled="busy"
                @click="presetSaveOpen = false"
              >
                Cancel
              </button>
              <button
                type="submit"
                class="btn btn-primary btn-sm"
                :disabled="busy || !presetName.trim()"
              >
                Save preset
              </button>
            </div>
          </form>
        </div>

        <template v-for="output in outputs" :key="'edit-' + output.key">
          <div
            v-if="editingKey === output.key"
            class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-6"
            role="dialog"
            aria-modal="true"
            :aria-label="'Edit ' + dailyDreamOutputLabel(output.kind)"
            @click.self="editingKey = ''"
            @keydown.esc="editingKey = ''"
          >
            <section
              class="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-base-100 text-base-content shadow-2xl"
            >
              <div class="relative h-28 shrink-0 bg-neutral sm:h-36">
                <dream-studio-output-card-art :kind="output.kind" />
                <h3
                  class="absolute bottom-3 left-4 font-serif text-3xl font-black text-neutral-content"
                >
                  {{ dailyDreamOutputLabel(output.kind) }}
                </h3>
              </div>
              <div class="kr-pane-scroll min-h-0 flex-1 space-y-3 p-4">
                <textarea
                  v-model="output.direction"
                  maxlength="2000"
                  class="textarea textarea-bordered w-full text-base"
                  rows="3"
                  :aria-label="dailyDreamOutputLabel(output.kind) + ' detail'"
                  :placeholder="
                    'Describe this ' +
                    dailyDreamOutputLabel(output.kind).toLowerCase() +
                    '…'
                  "
                />
                <art-facet-selector
                  v-model="output.facetIds"
                  :label="dailyDreamOutputLabel(output.kind) + ' facets'"
                  :public-only="visibility === 'public'"
                  :allow-mature="mature"
                  :owner-only-private="true"
                  :allow-artwork-request="false"
                  inspect-on-click
                  compact
                />
                <daily-dream-reference-picker
                  :model-value="output.references ?? []"
                  :output-kind="output.kind"
                  :is-public="visibility === 'public'"
                  :is-mature="mature"
                  :disabled="busy"
                  :remaining="remainingReferences"
                  label="Resources"
                  fixed-only
                  @update:model-value="output.references = $event"
                />
                <daily-dream-image-model-picker
                  :key="viewerKey + ':' + output.key + ':model'"
                  v-model="output.imageModel"
                  label="Image model for this piece"
                  default-label="Inherit recipe model"
                  :is-public="visibility === 'public'"
                  :is-mature="mature"
                  :disabled="busy"
                />
                <daily-dream-recipe-editor
                  :model-value="output.ingredients ?? []"
                  :output-kind="output.kind"
                  label="Recipe ingredients"
                  :is-public="visibility === 'public'"
                  :is-mature="mature"
                  :disabled="busy"
                  :remaining="remainingIngredients(output)"
                  @update:model-value="output.ingredients = $event"
                />
                <p class="text-xs opacity-70">
                  {{ effectiveFacetSummary(output) }}
                </p>
              </div>
              <footer
                class="flex shrink-0 items-center justify-between gap-2 border-t border-base-300 p-3"
              >
                <button
                  type="button"
                  class="btn btn-ghost btn-sm text-error"
                  :disabled="outputs.length <= 1 || busy || queuedEdit"
                  @click="removeOutput(output.key)"
                >
                  Remove
                </button>
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  @click="editingKey = ''"
                >
                  Done
                </button>
              </footer>
            </section>
          </div>
        </template>
      </section>

      <aside
        class="min-h-0 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xl @min-[56rem]:static @min-[56rem]:flex @min-[56rem]:shadow-none"
        :class="
          queueOpen ? 'fixed inset-x-2 bottom-2 top-32 z-40 flex' : 'hidden'
        "
        data-testid="dream-studio-queue"
      >
        <header
          class="flex shrink-0 items-center gap-1 border-b border-base-300 p-2"
        >
          <h2 class="flex-1 font-serif text-lg font-black">My dreams</h2>
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-circle"
            aria-label="New dream"
            :disabled="busy"
            @click="newDraft"
          >
            <Icon name="kind-icon:plus" class="size-4" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-circle"
            aria-label="Refresh"
            :disabled="busy"
            @click="loadDrafts()"
          >
            <Icon name="kind-icon:refresh-cw" class="size-4" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-circle @min-[56rem]:hidden"
            aria-label="Close"
            @click="queueOpen = false"
          >
            <Icon name="kind-icon:x" class="size-4" />
          </button>
        </header>
        <div class="kr-pane-scroll min-h-0 flex-1 space-y-2 p-2">
          <p
            v-if="!busy && !drafts.length"
            class="p-4 text-center text-sm opacity-60"
          >
            Nothing queued yet.
          </p>
          <article
            v-for="draft in drafts"
            :key="draft.id"
            class="overflow-hidden rounded-xl border border-base-300 bg-base-200"
            :class="editing?.id === draft.id ? 'ring-2 ring-primary' : ''"
          >
            <div class="flex h-12">
              <div
                v-for="(output, index) in draft.input.outputs.slice(0, 5)"
                :key="index"
                class="relative min-w-0 flex-1"
              >
                <img
                  v-if="deliveredArt(draft, output.key)"
                  :src="deliveredArt(draft, output.key)!"
                  :alt="dailyDreamOutputLabel(output.kind)"
                  loading="lazy"
                  class="absolute inset-0 size-full object-cover"
                />
                <dream-studio-output-card-art v-else :kind="output.kind" />
              </div>
            </div>
            <div class="space-y-1 p-2">
              <p class="line-clamp-2 text-sm font-bold leading-tight">
                {{
                  draft.input.title ||
                  draft.input.sharedDirection ||
                  draft.input.outputs
                    .map((output) => dailyDreamOutputLabel(output.kind))
                    .join(' · ')
                }}
              </p>
              <p class="flex flex-wrap items-center gap-1 text-[11px]">
                <span
                  class="rounded-full px-1.5 py-0.5 font-bold"
                  :class="statusTone(draft.status)"
                  >{{ statusLabel(draft.status) }}</span
                >
                <span class="opacity-70"
                  >{{ draft.isPublic ? 'Public' : 'Private' }} ·
                  {{
                    (draft.provider ?? draft.input.provider) === 'agent'
                      ? 'Agent'
                      : 'Local'
                  }}</span
                >
                <span v-if="draft.isMature" class="font-bold text-warning"
                  >Mature</span
                >
              </p>
              <p v-if="draft.schedule" class="text-[11px] opacity-70">
                {{ draft.schedule.etaDay || 'Awaiting schedule' }} · #{{
                  draft.schedule.position
                }}
                ·
                {{ providerStateLabel(draft) }}
              </p>
              <p v-if="draft.lastError" class="text-[11px] text-error">
                {{ draft.lastError }}
              </p>
              <div class="flex flex-wrap gap-1">
                <button
                  v-if="queueControls(draft).review"
                  type="button"
                  class="btn btn-secondary btn-xs"
                  :disabled="busy"
                  @click="view = 'pitches'"
                >
                  Choose pitches
                </button>
                <button
                  v-if="draft.status === 'DRAFT'"
                  type="button"
                  class="btn btn-primary btn-xs"
                  :disabled="busy"
                  @click="submitSavedDraft(draft)"
                >
                  Dream it
                </button>
                <button
                  v-if="
                    queueControls(draft).edit || dailyDreamCanEditQueued(draft)
                  "
                  type="button"
                  class="btn btn-ghost btn-xs"
                  :disabled="busy"
                  :aria-label="'Edit request ' + draft.id"
                  @click="openDraft(draft)"
                >
                  <Icon name="kind-icon:edit" class="size-3.5" />
                </button>
                <button
                  v-if="queueNeighbor(draft, 'earlier')"
                  type="button"
                  class="btn btn-ghost btn-xs"
                  :disabled="busy"
                  aria-label="Move earlier"
                  @click="reorderRequest(draft, 'earlier')"
                >
                  ↑
                </button>
                <button
                  v-if="queueNeighbor(draft, 'later')"
                  type="button"
                  class="btn btn-ghost btn-xs"
                  :disabled="busy"
                  aria-label="Move later"
                  @click="reorderRequest(draft, 'later')"
                >
                  ↓
                </button>
                <button
                  v-if="queueControls(draft).retry"
                  type="button"
                  class="btn btn-ghost btn-xs"
                  :disabled="busy"
                  @click="retryRequest(draft)"
                >
                  Retry
                </button>
                <button
                  v-if="queueControls(draft).reroute"
                  type="button"
                  class="btn btn-ghost btn-xs"
                  :disabled="busy"
                  @click="rerouteRequest(draft)"
                >
                  Use
                  {{
                    (draft.provider ?? draft.input.provider) === 'agent'
                      ? 'local'
                      : 'agent'
                  }}
                </button>
                <button
                  v-if="queueControls(draft).cancel"
                  type="button"
                  class="btn btn-ghost btn-xs text-error"
                  :disabled="busy"
                  :aria-label="'Cancel request ' + draft.id"
                  @click="cancelDraft(draft)"
                >
                  <Icon name="kind-icon:x" class="size-3.5" />
                </button>
              </div>
            </div>
          </article>
          <button
            v-if="nextBefore"
            type="button"
            class="btn btn-ghost btn-xs w-full"
            :disabled="busy"
            @click="loadDrafts(nextBefore)"
          >
            Older
          </button>
        </div>
      </aside>
    </div>

    <section
      v-else-if="view === 'pitches' && canCreate"
      class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100"
    >
      <div
        class="flex shrink-0 items-center gap-1 border-b border-base-300 p-2"
      >
        <button
          v-for="option in pitchScopes"
          :key="option.id"
          type="button"
          class="rounded-full px-3 py-1 text-sm font-bold"
          :class="
            pitchScope === option.id
              ? 'bg-primary text-primary-content'
              : 'hover:bg-base-200'
          "
          :aria-pressed="pitchScope === option.id"
          @click="pitchScope = option.id"
        >
          {{ option.label }}
        </button>
        <span class="flex-1" />
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-circle"
          aria-label="Refresh"
          :disabled="busy"
          @click="refreshPitches"
        >
          <Icon name="kind-icon:refresh-cw" class="size-4" />
        </button>
      </div>
      <div class="kr-pane-scroll min-h-0 flex-1 p-3">
        <daily-dream-pitch-review
          v-if="pitchScope === 'mine'"
          :requests="drafts"
          :busy="busy"
          :message="requestMessage"
          :error="requestError"
          :has-more="nextBefore !== null"
          :viewer-key="viewerKey"
          @refresh="loadDrafts()"
          @more="loadDrafts(nextBefore ?? undefined)"
          @choose="choosePitch"
          @revise="reviseReview"
        />
        <daily-dream-shared-workshop v-else ref="familyView" :key="viewerKey" />
      </div>
    </section>

    <section
      v-else-if="view === 'art-sets' && canCreate"
      class="kr-pane-scroll min-h-0 flex-1 rounded-2xl border border-base-300 bg-base-100 p-3"
    >
      <dream-art-set-console :key="viewerKey" />
    </section>

    <section
      v-else-if="view === 'digest' || !canCreate"
      class="kr-pane-scroll min-h-0 flex-1 space-y-4 rounded-2xl border border-base-300 bg-base-100 p-3"
    >
      <dream-studio-creation-digest v-if="canCreate" :key="viewerKey" />
      <daily-digest-browser v-else />
      <div
        v-if="!canCreate"
        class="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-base-200 p-3"
      >
        <p class="font-serif font-bold">
          Family members dream up new worlds here.
        </p>
        <NuxtLink
          v-if="!userStore.isLoggedIn"
          to="/login?redirect=/admin/daily-dream-studio"
          class="btn btn-primary btn-sm"
          >Sign in</NuxtLink
        >
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useDailyDreamArchiveStore } from '@/stores/dailyDreamArchiveStore'
import { useUserStore } from '@/stores/userStore'
import { useDailyDreamPresetStore } from '@/stores/dailyDreamPresetStore'
import type { DailyDreamImageModelChoice } from '@/utils/dailyDreamImageModel'
import type {
  DailyDreamPresetCard,
  DailyDreamPresetDraft,
} from '@/utils/dailyDreamPresets'
import { useFacetCatalogStore } from '@/stores/facetCatalogStore'
import {
  useDailyDreamRequestStore,
  type DailyDreamDraft,
  type DailyDreamOutputRow,
} from '@/stores/dailyDreamRequestStore'
import {
  DAILY_DREAM_MAX_OUTPUTS,
  DAILY_DREAM_MAX_TOTAL_REFERENCES,
  DAILY_DREAM_OUTPUT_KINDS,
  dailyDreamOutputLabel,
  effectiveDailyDreamFacetIds,
  type DailyDreamOutputInput,
  type DailyDreamOutputKind,
  type DailyDreamReference,
} from '@/utils/dailyDreamRequest'
import { resolveEntityArtwork } from '@/utils/artImageSrc'
import { composeDailyDreamRecipeInput } from '@/utils/dailyDreamRecipeComposer'
import {
  DAILY_DREAM_MAX_RECIPE_SLOTS,
  type DailyDreamRecipeSlot,
} from '@/utils/dailyDreamRecipe'
import { dailyDreamQueueControls } from '@/utils/dailyDreamQueueUi'
import {
  dailyDreamCanEditQueued,
  dailyDreamQueueNeighbor,
} from '@/utils/dailyDreamQueueEdit'

type View = 'presets' | 'create' | 'pitches' | 'digest' | 'art-sets'
const archive = useDailyDreamArchiveStore()
const requests = useDailyDreamRequestStore()
const presets = useDailyDreamPresetStore()
const presetEditing = ref<DailyDreamPresetCard | null>(null)
const recipeTitle = ref('')
const presetName = ref('')
const presetDescription = ref('')
const presetCoverKey = ref<string | null>(null)
const presetSaveOpen = ref(false)
let presetSaveKey = ''
const userStore = useUserStore()
const facetCatalog = useFacetCatalogStore()
const canCreate = computed(
  () => userStore.isLoggedIn && (userStore.isFamily || userStore.isAdmin),
)
const route = useRoute()
const view = ref<View>(canCreate.value ? 'presets' : 'digest')
const views: Array<{
  id: View
  label: string
  icon: string
  family?: boolean
}> = [
  { id: 'presets', label: 'Presets', icon: 'kind-icon:cards', family: true },
  { id: 'create', label: 'Custom', icon: 'kind-icon:sparkles', family: true },
  { id: 'pitches', label: 'Pitches', icon: 'kind-icon:cards', family: true },
  { id: 'digest', label: 'Digest', icon: 'kind-icon:moon' },
  {
    id: 'art-sets',
    label: 'Art Sets',
    icon: 'kind-icon:palette',
    family: true,
  },
]
const visibleViews = computed(() =>
  views.filter((tab) => !tab.family || canCreate.value),
)
const providerOptions = [
  { id: 'agent', label: 'Agent' },
  { id: 'local', label: 'Local' },
] as const
const pitchScopes = [
  { id: 'mine', label: 'Mine' },
  { id: 'family', label: 'Family' },
] as const
const pitchScope = ref<'mine' | 'family'>('mine')
const editingKey = ref('')
const queueOpen = ref(false)
const familyView = ref<{ load: () => Promise<void> } | null>(null)
const heroArt = computed(() => {
  const dream = archive.dreams[0]
  return (
    resolveEntityArtwork(dream?.ArtImage) ||
    resolveEntityArtwork(dream) ||
    '/images/tutorials/dream/dreams.webp'
  )
})
const heroFailed = ref(false)
watch(heroArt, () => {
  heroFailed.value = false
})

const resourceKinds = DAILY_DREAM_OUTPUT_KINDS
let nextId = 1
const outputs = ref<DailyDreamOutputInput[]>([
  { key: 'output-1', kind: 'Dream Vibe', direction: '', facetIds: [] },
])
const sharedDirection = ref('')
const sharedFacetIds = ref<number[]>([])
const sharedReferences = ref<DailyDreamReference[]>([])
const sharedIngredients = ref<DailyDreamRecipeSlot[]>([])
const sharedImageModel = ref<DailyDreamImageModelChoice>()
const recipeVersion = ref<1 | 2>(1)
const provider = ref<'agent' | 'local'>('agent')
const pitchCount = ref(3)
const visibility = ref('private')
const mature = ref(false)
const drafts = ref<DailyDreamDraft[]>([])
/** Finished art for a delivered output, through the Family art route. */
function deliveredArt(draft: DailyDreamDraft, key: string): string | null {
  const output = draft.Outputs?.find((row) => row.outputKey === key)
  return output?.status === 'DELIVERED' && output.entityType && output.entityId
    ? `/api/daily-dream-studio/creations/${output.entityType}/${output.entityId}/art?v=${output.revision}`
    : null
}
const providerStateLabel = (draft: DailyDreamDraft) =>
  draft.schedule
    ? draft.schedule.providerState.replaceAll('_', ' ').toLowerCase()
    : ''
const editing = ref<DailyDreamDraft | null>(null)
const queuedEdit = computed(
  () => !!editing.value && editing.value.status !== 'DRAFT',
)
const nextBefore = ref<number | null>(null)
const reviewCount = computed(
  () => drafts.value.filter((draft) => queueControls(draft).review).length,
)
const planSummary = computed(() => {
  const creations = outputs.value.length
  const made = creations + (creations === 1 ? ' creation' : ' creations')
  return pitchCount.value
    ? creations * pitchCount.value + ' pitches → ' + made
    : made
})
const statusLabels: Record<string, string> = {
  DRAFT: 'Draft',
  QUEUED: 'Queued',
  PITCHING: 'Writing pitches',
  AWAITING_SELECTION: 'Your pick',
  QUEUED_FOR_CREATION: 'Ready to create',
  MATERIALIZING: 'Creating',
  RENDERING: 'Painting',
  DELIVERED: 'Delivered',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
}
function statusLabel(status: string) {
  return statusLabels[status] ?? status.replaceAll('_', ' ').toLowerCase()
}
function statusTone(status: string) {
  if (status === 'DELIVERED') return 'bg-success/20 text-success'
  if (status === 'FAILED') return 'bg-error/20 text-error'
  if (status === 'AWAITING_SELECTION')
    return 'bg-secondary text-secondary-content'
  if (status === 'DRAFT' || status === 'CANCELLED') return 'bg-base-300'
  return 'bg-info/20 text-info'
}
const busy = ref(false)
const requestMessage = ref('')
const requestError = ref(false)
let requestKey = ''
type PendingSubmission = {
  draft: DailyDreamDraft
  presetKey: string
  presetRevision?: number
  preset: DailyDreamPresetDraft
  accepted?: DailyDreamDraft
  presetSaved?: boolean
}
const submission = ref<PendingSubmission>()
let accountEpoch = 0
const viewerKey = computed(() =>
  [userStore.userId, canCreate.value, userStore.showMature].join(':'),
)
function queueControls(draft: DailyDreamDraft) {
  return dailyDreamQueueControls(draft.status, draft.input.pitchCount)
}
const remainingReferences = computed(() =>
  Math.max(
    0,
    DAILY_DREAM_MAX_TOTAL_REFERENCES -
      sharedReferences.value.length -
      outputs.value.reduce(
        (sum, output) => sum + (output.references?.length ?? 0),
        0,
      ),
  ),
)

function remainingIngredients(output?: DailyDreamOutputInput): number {
  const count = (
    slots: DailyDreamRecipeSlot[] = [],
    references: DailyDreamReference[] = [],
  ) =>
    slots.length +
    references.filter((reference) => reference.mode === 'random').length
  const shared = count(sharedIngredients.value, sharedReferences.value)
  const counts = outputs.value.map((item) =>
    count(item.ingredients, item.references),
  )
  const local = output
    ? count(output.ingredients, output.references)
    : Math.max(0, ...counts)
  return Math.max(
    0,
    Math.min(
      DAILY_DREAM_MAX_RECIPE_SLOTS - shared - local,
      48 - shared - counts.reduce((sum, value) => sum + value, 0),
    ),
  )
}

function effectiveFacetSummary(output: DailyDreamOutputInput): string {
  const ids = effectiveDailyDreamFacetIds(sharedFacetIds.value, output.facetIds)
  if (!ids.length) return 'No Facets selected.'
  const eligible = new Map(
    facetCatalog.entries
      .filter(
        (facet) =>
          facet.isActive &&
          (facet.isPublic ||
            (visibility.value !== 'public' &&
              facet.userId === userStore.userId)) &&
          (!facet.isMature || (mature.value && userStore.showMature)),
      )
      .map((facet) => [facet.id, facet.title]),
  )
  const labels = ids.map((id) => eligible.get(id)).filter(Boolean)
  const unavailable = ids.length - labels.length
  return [
    ...labels,
    ...(unavailable ? [unavailable + ' unavailable or loading'] : []),
  ].join(' · ')
}

function addOutput(kind: DailyDreamOutputKind): void {
  if (queuedEdit.value || outputs.value.length >= DAILY_DREAM_MAX_OUTPUTS)
    return
  let key: string
  do {
    key = 'output-' + ++nextId
  } while (outputs.value.some((output) => output.key === key))
  outputs.value.push({ key, kind, direction: '', facetIds: [] })
}
function removeOutput(key: string): void {
  if (!queuedEdit.value && outputs.value.length > 1) {
    outputs.value = outputs.value.filter((output) => output.key !== key)
    editingKey.value = ''
  }
}
function resetDraft() {
  requestKey = ''
  submission.value = undefined
  presetEditing.value = null
  presetSaveOpen.value = false
  recipeTitle.value = ''
  presetName.value = ''
  presetDescription.value = ''
  presetCoverKey.value = null
  presetSaveKey = ''
  editing.value = null
  editingKey.value = ''
  nextId = 1
  outputs.value = [
    { key: 'output-1', kind: 'Dream Vibe', direction: '', facetIds: [] },
  ]
  sharedDirection.value = ''
  sharedFacetIds.value = []
  sharedReferences.value = []
  sharedIngredients.value = []
  sharedImageModel.value = undefined
  recipeVersion.value = 1
  provider.value = 'agent'
  pitchCount.value = 3
  visibility.value = 'private'
  mature.value = false
  requestMessage.value = ''
  requestError.value = false
}
function newDraft() {
  if (busy.value) return
  resetDraft()
  queueOpen.value = false
  view.value = 'create'
}
function openDraft(draft: DailyDreamDraft) {
  if (busy.value) return
  if (draft.status !== 'DRAFT' && !dailyDreamCanEditQueued(draft)) return
  if (
    draft.userId !== userStore.userId ||
    (draft.isMature && !userStore.showMature)
  )
    return
  resetDraft()
  editing.value = draft
  requestKey = draft.requestKey
  outputs.value = draft.input.outputs.map((output) => ({
    ...output,
    facetIds: [...output.facetIds],
    references: [...(output.references ?? [])],
    ingredients: (output.ingredients ?? []).map((slot) => ({ ...slot })),
  }))
  recipeTitle.value = draft.input.title ?? ''
  sharedDirection.value = draft.input.sharedDirection
  sharedFacetIds.value = [...draft.input.sharedFacetIds]
  sharedReferences.value = [...(draft.input.sharedReferences ?? [])]
  sharedIngredients.value = (draft.input.sharedIngredients ?? []).map(
    (slot) => ({ ...slot }),
  )
  sharedImageModel.value = draft.input.sharedImageModel
  recipeVersion.value = draft.input.version
  provider.value =
    draft.status === 'DRAFT'
      ? draft.input.provider
      : (draft.provider ?? draft.input.provider)
  pitchCount.value = draft.input.pitchCount
  visibility.value = draft.isPublic ? 'public' : 'private'
  mature.value = draft.isMature
  queueOpen.value = false
  view.value = 'create'
}
function openPreset(card: DailyDreamPresetCard, duplicate = false) {
  if (!card.input || busy.value || !canCreate.value) return
  if (card.isMature && !userStore.showMature) return
  resetDraft()
  const input = card.input
  outputs.value = input.outputs.map((output) => ({
    ...output,
    facetIds: [...output.facetIds],
    references: [...(output.references ?? [])],
    ingredients: (output.ingredients ?? []).map((slot) => ({ ...slot })),
  }))
  sharedDirection.value = input.sharedDirection
  sharedFacetIds.value = [...input.sharedFacetIds]
  sharedReferences.value = [...(input.sharedReferences ?? [])]
  sharedIngredients.value = (input.sharedIngredients ?? []).map((slot) => ({
    ...slot,
  }))
  sharedImageModel.value = input.sharedImageModel
  recipeVersion.value = input.version
  provider.value = input.provider
  pitchCount.value = input.pitchCount
  visibility.value = card.isPublic ? 'public' : 'private'
  mature.value = card.isMature
  presetEditing.value = card
  recipeTitle.value = duplicate
    ? [...(card.name + ' copy')].slice(0, 80).join('')
    : card.name
  presetDescription.value = card.description
  presetCoverKey.value = card.coverKey
  presetSaveKey =
    card.sourceKind === 'custom' && !duplicate
      ? card.presetKey
      : crypto.randomUUID()
  view.value = 'create'
}

function showPresetSave() {
  if (
    busy.value ||
    submission.value ||
    queuedEdit.value ||
    !outputs.value.length
  )
    return
  presetName.value = recipeTitle.value
  presetDescription.value = sharedDirection.value.trim()
    ? [...sharedDirection.value.trim()].slice(0, 500).join('')
    : (presetEditing.value?.description ?? '')
  presetSaveKey ||= crypto.randomUUID()
  presetSaveOpen.value = true
}

async function savePreset() {
  if (busy.value || !canCreate.value || !presetName.value.trim()) return
  const epoch = accountEpoch
  const original = presetEditing.value
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    const input = composeDailyDreamRecipeInput({
      version: recipeVersion.value,
      provider: provider.value,
      pitchCount: pitchCount.value,
      title: presetName.value,
      sharedDirection: sharedDirection.value,
      sharedFacetIds: sharedFacetIds.value,
      sharedReferences: sharedReferences.value,
      sharedIngredients: sharedIngredients.value,
      ...(sharedImageModel.value
        ? { sharedImageModel: sharedImageModel.value }
        : {}),
      outputs: outputs.value,
    })
    await presets.save(
      presetSaveKey,
      {
        input,
        name: presetName.value,
        description: presetDescription.value,
        coverKey: presetCoverKey.value,
        isPublic: visibility.value === 'public',
        isMature: mature.value,
      },
      original?.sourceKind === 'custom' && original.presetKey === presetSaveKey
        ? original.revision
        : undefined,
    )
    if (epoch !== accountEpoch) return
    resetDraft()
    view.value = 'presets'
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}

function failure(error: unknown) {
  requestError.value = true
  requestMessage.value =
    error instanceof Error ? error.message : 'Request failed.'
}
async function saveDraft(submit = false) {
  if (busy.value || !canCreate.value || !outputs.value.length) return
  const epoch = accountEpoch
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    requestKey ||= crypto.randomUUID()
    if (submit && submission.value) {
      await finishSubmission(submission.value, epoch)
      return
    }
    const input = composeDailyDreamRecipeInput({
      version: recipeVersion.value,
      provider: provider.value,
      pitchCount: pitchCount.value,
      title: recipeTitle.value,
      sharedDirection: sharedDirection.value,
      sharedFacetIds: sharedFacetIds.value,
      sharedReferences: sharedReferences.value,
      sharedIngredients: sharedIngredients.value,
      ...(sharedImageModel.value
        ? { sharedImageModel: sharedImageModel.value }
        : {}),
      outputs: outputs.value,
    })
    if (input.version === 2) {
      recipeVersion.value = 2
      sharedReferences.value = input.sharedReferences ?? []
      sharedIngredients.value = input.sharedIngredients ?? []
      outputs.value = input.outputs
    }
    const result = await requests.save(
      requestKey,
      {
        input,
        isPublic: visibility.value === 'public',
        isMature: mature.value,
      },
      editing.value,
    )
    if (!ownsRequest(epoch, result)) return
    editing.value = result
    if (submit && result.status === 'DRAFT') {
      submission.value = prepareSubmission(result)
      await finishSubmission(submission.value, epoch)
    } else {
      if (result.status !== 'DRAFT') resetDraft()
      requestMessage.value =
        result.status === 'DRAFT'
          ? 'Draft saved. No generation has been scheduled.'
          : 'Queued request updated.'
    }
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) {
      busy.value = false
      void loadDrafts(undefined, true)
    }
  }
}

function ownsRequest(epoch: number, draft: DailyDreamDraft): boolean {
  return (
    epoch === accountEpoch &&
    canCreate.value &&
    draft.userId === userStore.userId &&
    (!draft.isMature || userStore.showMature)
  )
}

function prepareSubmission(draft: DailyDreamDraft): PendingSubmission {
  const original = presetEditing.value
  const updatePrivate =
    original?.sourceKind === 'custom' &&
    !original.isPublic &&
    original.presetKey === presetSaveKey
  const concept = draft.input.sharedDirection
  return {
    draft,
    presetKey: updatePrivate ? original.presetKey : 'dream-request-' + draft.id,
    presetRevision: updatePrivate ? original.revision : undefined,
    preset: {
      input: draft.input,
      name:
        draft.input.title ||
        [...concept.split(/\r?\n/, 1)[0]!].slice(0, 80).join('') ||
        'Dream #' + draft.id,
      description: [...concept].slice(0, 500).join(''),
      coverKey: presetCoverKey.value,
      isPublic: false,
      isMature: draft.isMature,
    },
  }
}

async function finishSubmission(attempt: PendingSubmission, epoch: number) {
  if (attempt.presetSaved || !ownsRequest(epoch, attempt.draft)) return
  if (!attempt.accepted) {
    try {
      // Replay the original draft revision after an ambiguous transport failure.
      const accepted = await requests.submit(attempt.draft)
      if (!ownsRequest(epoch, accepted)) return
      if (!accepted.submittedAt || accepted.status === 'DRAFT')
        throw new Error('The queue did not return a submission receipt.')
      attempt.accepted = accepted
    } catch (error) {
      if (epoch !== accountEpoch) return
      failure(error)
      const status =
        error instanceof Error && 'status' in error ? error.status : undefined
      if (
        status === 400 ||
        status === 401 ||
        status === 403 ||
        status === 422
      ) {
        submission.value = undefined
        requestMessage.value +=
          ' Your draft is still here; fix the issue and try again.'
      } else {
        requestMessage.value +=
          ' Check My dreams or retry this same submission.'
      }
      return
    }
  }
  try {
    const saved = await presets.save(
      attempt.presetKey,
      attempt.preset,
      attempt.presetRevision,
    )
    if (!ownsRequest(epoch, attempt.draft)) return
    attempt.presetSaved = true
    requestMessage.value =
      'Sent to My dreams. Private preset “' + saved.name + '” is in Presets.'
  } catch (error) {
    if (epoch !== accountEpoch) return
    failure(error)
    requestMessage.value =
      'Dream sent to My dreams. Preset not confirmed: ' +
      requestMessage.value +
      ' Retry preset save without sending another dream.'
  }
}

async function loadDrafts(before?: number, preserveNotice = false) {
  if (busy.value || !canCreate.value) return
  const epoch = accountEpoch
  busy.value = true
  // Queue refresh is separate from the last form mutation. Do not erase its
  // receipt merely because the queue reloaded or the user switched tabs.
  const keepFormNotice = preserveNotice || !!requestMessage.value
  try {
    const page = await requests.list(before)
    if (epoch !== accountEpoch) return
    const items = page.items.filter(
      (draft) =>
        draft.userId === userStore.userId &&
        (!draft.isMature || userStore.showMature),
    )
    drafts.value = before ? [...drafts.value, ...items] : items
    nextBefore.value = page.nextBefore
  } catch (error) {
    if (epoch === accountEpoch && !keepFormNotice) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}
async function mutateRequest(
  draft: DailyDreamDraft,
  mutate: () => Promise<DailyDreamDraft>,
  message: string,
) {
  if (
    busy.value ||
    !canCreate.value ||
    draft.userId !== userStore.userId ||
    (draft.isMature && !userStore.showMature)
  )
    return
  const epoch = accountEpoch
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    const result = await mutate()
    if (
      epoch !== accountEpoch ||
      result.userId !== userStore.userId ||
      (result.isMature && !userStore.showMature)
    )
      return
    drafts.value = drafts.value.map((item) =>
      item.id === result.id ? result : item,
    )
    requestMessage.value = message
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}
async function choosePitch(
  draft: DailyDreamDraft,
  output: DailyDreamOutputRow,
  pitchId: number,
  comment: string,
  imageModel?: DailyDreamImageModelChoice | null,
) {
  if (!queueControls(draft).review) return
  await mutateRequest(
    draft,
    () => requests.selectPitch(draft, output, pitchId, comment, imageModel),
    'Pitch chosen.',
  )
}
async function reviseReview(
  draft: DailyDreamDraft,
  action: 'regenerate' | 'defer',
) {
  if (!queueControls(draft).review) return
  await mutateRequest(
    draft,
    () => requests.revisePitchReview(draft, action),
    action === 'regenerate' ? 'New pitches requested.' : 'Creation on hold.',
  )
}
async function retryRequest(draft: DailyDreamDraft) {
  if (!queueControls(draft).retry) return
  await mutateRequest(draft, () => requests.retry(draft), 'Retrying.')
}
async function rerouteRequest(draft: DailyDreamDraft) {
  if (!queueControls(draft).reroute) return
  const next =
    (draft.provider ?? draft.input.provider) === 'agent' ? 'local' : 'agent'
  await mutateRequest(
    draft,
    () => requests.reroute(draft, next),
    'Text engine changed.',
  )
}
function queueNeighbor(draft: DailyDreamDraft, direction: 'earlier' | 'later') {
  return dailyDreamQueueNeighbor(draft, drafts.value, direction)
}
async function reorderRequest(
  draft: DailyDreamDraft,
  direction: 'earlier' | 'later',
) {
  const other = queueNeighbor(draft, direction)
  if (
    !other ||
    busy.value ||
    !canCreate.value ||
    draft.userId !== userStore.userId
  )
    return
  const epoch = accountEpoch
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    await requests.swap(draft, other)
    if (epoch !== accountEpoch) return
    busy.value = false
    await loadDrafts()
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}
async function submitSavedDraft(draft: DailyDreamDraft) {
  if (draft.status !== 'DRAFT') return
  await mutateRequest(
    draft,
    () => requests.submit(draft),
    'Sent to the dream queue.',
  )
}
async function cancelDraft(draft: DailyDreamDraft) {
  if (busy.value || !canCreate.value) return
  const epoch = accountEpoch
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    const result = await requests.cancel(draft)
    if (
      epoch !== accountEpoch ||
      result.userId !== userStore.userId ||
      (result.isMature && !userStore.showMature)
    )
      return
    drafts.value = drafts.value.map((item) =>
      item.id === result.id ? result : item,
    )
    if (editing.value?.id === result.id) resetDraft()
    requestMessage.value = 'Request cancelled.'
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}
function refreshPitches() {
  if (pitchScope.value === 'mine') void loadDrafts()
  else void familyView.value?.load()
}
watch(view, (next) => {
  queueOpen.value = false
  if (next === 'create' || next === 'pitches') void loadDrafts()
})
watch(
  () => userStore.showMature,
  (allowed) => {
    if (!allowed) {
      accountEpoch++
      busy.value = false
      drafts.value = drafts.value.filter((draft) => !draft.isMature)
      if (mature.value || editing.value?.isMature) resetDraft()
    }
  },
  { flush: 'sync' },
)
watch(
  canCreate,
  (allowed) => {
    if (allowed) return
    accountEpoch++
    busy.value = false
    drafts.value = []
    nextBefore.value = null
    view.value = 'digest'
    resetDraft()
  },
  { flush: 'sync' },
)
watch(canCreate, (allowed) => {
  if (allowed && view.value === 'digest') {
    view.value = 'presets'
    void loadDrafts()
  }
})
watch(
  () => userStore.userId,
  () => {
    accountEpoch++
    busy.value = false
    drafts.value = []
    nextBefore.value = null
    view.value = canCreate.value ? 'presets' : 'digest'
    resetDraft()
  },
  { flush: 'sync' },
)
watch(
  [() => route.query.hybrid, canCreate],
  async ([id, allowed]) => {
    if (!allowed || typeof id !== 'string' || !/^\d+$/.test(id)) return
    const alreadyCreating = view.value === 'create'
    view.value = 'create'
    await nextTick()
    if (!canCreate.value || route.query.hybrid !== id) return
    queueOpen.value = true
    if (alreadyCreating) void loadDrafts()
  },
  { immediate: true, flush: 'post' },
)
onMounted(() => {
  void archive.fetchArchive()
  if (canCreate.value) void loadDrafts()
})
</script>
