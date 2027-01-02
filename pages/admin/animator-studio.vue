<template>
  <main class="kr-surface flex h-full min-h-0 flex-col overflow-hidden">
    <header-page-bar compact>
      <h1 class="truncate text-lg font-bold">Animator Studio</h1>
      <NuxtLink
        v-if="ready && userStore.isAdmin"
        class="btn btn-ghost btn-sm ml-auto"
        to="/admin/holodeck"
        >3D review</NuxtLink
      >
    </header-page-bar>

    <div v-if="!ready" class="grid flex-1 place-items-center">
      <span class="kr-spinner-lg-primary" />
    </div>
    <div v-else-if="!userStore.isAdmin" class="kr-note kr-note-error m-4 p-6">
      Administrator access required.
    </div>

    <div
      v-if="ready && userStore.isAdmin"
      class="mx-3 mt-2 shrink-0 rounded-2xl border border-base-content/15 bg-base-100 p-1.5 text-base-content"
    >
      <nav
        aria-label="Studio workflow"
        class="grid grid-cols-5 gap-1 lg:grid-cols-9"
      >
        <button
          v-for="item in steps"
          :key="item.id"
          type="button"
          class="studio-choice"
          :aria-pressed="pane === item.id"
          @click="openPane(item.id)"
        >
          {{ item.label }}
        </button>
      </nav>
      <div
        v-if="pane === 'references' || pane === 'model'"
        class="mt-1 flex flex-wrap gap-1 border-t border-base-content/15 pt-1"
        role="group"
        aria-label="Source workflow"
      >
        <button
          type="button"
          class="studio-choice"
          :aria-pressed="!useForge"
          @click="chooseSource(false)"
        >
          Existing art
        </button>
        <button
          type="button"
          class="studio-choice"
          :aria-pressed="useForge"
          @click="chooseSource(true)"
        >
          Generate views
        </button>
      </div>
    </div>
    <figure-forge-panel
      v-if="
        ready &&
        userStore.isAdmin &&
        useForge &&
        (pane === 'references' || pane === 'model')
      "
      :phase="pane"
      @model="openPane('model')"
      @existing-art="openOriginalArtUpload"
    />
    <template v-else-if="ready && userStore.isAdmin && pane === 'catalog'">
      <div v-if="store.canUseMatureLook" class="flex shrink-0 gap-2 px-3 pt-2">
        <button
          type="button"
          class="btn btn-sm"
          :aria-pressed="restrictedShelfOpen"
          @click="restrictedShelfOpen = !restrictedShelfOpen"
        >
          {{
            restrictedShelfOpen
              ? 'Back to standard catalog'
              : 'Open private mature models'
          }}
        </button>
      </div>
      <animator-restricted-shelf
        v-if="restrictedShelfOpen && store.canUseMatureLook"
      />
      <animator-model-catalog v-else />
    </template>
    <mesh-workshop
      v-else-if="ready && userStore.isAdmin && pane === 'repair'"
    />
    <character-builder
      v-else-if="ready && userStore.isAdmin && pane === 'build'"
      @scene="addToScene"
      @file="saveFile"
    />
    <div
      v-else-if="ready && userStore.isAdmin"
      class="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row"
    >
      <div class="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
        <section
          class="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-primary/30 bg-base-300"
          aria-label="Animation stage"
        >
          <animator-stage
            ref="stage"
            :src="handoff.previewUrl || store.character.src"
            :preview-only="Boolean(handoff.previewUrl) || store.previewOnly"
            :hair="store.character.hair"
            :makeup="store.character.makeup"
            :gear="store.look.gear"
            :insertable="
              store.matureLook && !handoff.active && !store.previewOnly
                ? store.look.insertable
                : ''
            "
            :label="
              pane === 'scene'
                ? 'Scene stage'
                : `${store.character.label}, animated 3D model`
            "
            :clip="store.clip"
            :speed="store.speed"
            :face="store.face"
            :practice-pose="practiceMode && canPractice ? practicePose : null"
            :inspect-only="
              pane === 'animate' && rigPickerOpen && store.previewOnly
            "
            :scene-mode="pane === 'scene'"
            :lesson="practiceMode && canPractice ? practiceLesson : null"
            @lesson-supported="lessonsAvailable = $event"
            @inspected="inspection = $event"
            @loaded="handoff.active ? handoff.loaded() : store.loaded($event)"
            @failed="handoff.active ? handoff.failed() : (store.error = $event)"
          />
          <p
            v-if="pane !== 'scene'"
            class="absolute top-0 left-0 p-3 font-bold"
          >
            {{ handoff.review?.title || store.character.label }}
          </p>
        </section>
        <animator-scene-timeline v-if="pane === 'scene'" />
      </div>

      <aside
        class="kr-scroll flex shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-base-content/10 bg-base-100 p-3 lg:max-h-none lg:w-96 lg:flex-none"
        :class="pane === 'scene' ? 'max-h-[32%] sm:max-h-[40%]' : 'max-h-[48%]'"
      >
        <template v-if="pane === 'owned' && handoff.active">
          <h2 class="text-lg font-bold">Add from Unreal Vault</h2>
          <p v-if="handoff.pending" role="status">
            Checking your private model.
          </p>
          <p v-if="handoff.error" role="alert" class="text-error">
            {{ handoff.error }}
          </p>
          <template v-if="handoff.review">
            <p class="font-semibold">{{ handoff.review.title }}</p>
            <p class="text-sm">
              Private preview only. Nothing is published, exported, or rigged.
            </p>
            <p v-if="handoff.review.catalogId !== null" role="status">
              Available in My models → Unreal imports.
            </p>
            <button
              v-else
              type="button"
              class="btn btn-primary"
              :disabled="handoff.adding || !handoff.previewReady"
              @click="addUnreal"
            >
              {{ handoff.adding ? 'Adding…' : 'Add privately to My models' }}
            </button>
          </template>
          <button type="button" class="btn btn-ghost" @click="closeUnreal">
            Back to My models
          </button>
        </template>
        <template v-else-if="pane === 'scene'">
          <details class="rounded-xl border border-base-content/15 p-2">
            <summary class="cursor-pointer font-semibold">Saved scenes</summary>
            <animator-saved-scenes class="mt-2" />
          </details>
          <animator-scene-panel
            @frame="stage?.frameScene()"
            @retry="stage?.retryScene()"
            @ground="stage?.groundSelected()"
            @hold="stage?.placeHold($event)"
            @download="downloadScene"
          />
        </template>
        <template v-else-if="pane === 'owned'">
          <div class="flex flex-wrap gap-2" aria-label="My models sources">
            <button
              type="button"
              class="btn btn-sm"
              :aria-pressed="store.shelfKind === 'generated'"
              @click="store.chooseShelf('generated')"
            >
              Generated
            </button>
            <button
              type="button"
              class="btn btn-sm"
              :aria-pressed="store.shelfKind === 'unreal'"
              @click="store.chooseShelf('unreal')"
            >
              {{ importShelfLabel }}
            </button>
          </div>
          <p class="text-sm">
            Preview your own models without publishing or starting a rig.
          </p>
          <p v-if="store.shelfLoading" role="status">Loading models…</p>
          <p v-if="store.previewLoading" role="status">
            Loading private preview…
          </p>
          <template v-if="store.shelfKind === 'generated'">
            <p v-if="!store.shelfLoading && !store.ownedModels.length">
              No delivered models on this page.
            </p>
            <ul class="flex flex-col gap-2">
              <li
                v-for="model in store.ownedModels"
                :key="model.jobId"
                class="rounded-xl border border-base-content/15 p-2"
              >
                <p class="font-semibold">{{ model.title }}</p>
                <p class="text-xs">
                  {{
                    model.isMature
                      ? 'Private · Mature'
                      : model.isPublic
                        ? 'Public'
                        : 'Private'
                  }}
                </p>
                <div class="mt-1 flex flex-wrap gap-1">
                  <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    :aria-label="`Preview original: ${model.title}`"
                    @click="store.previewOwnedModel(model.jobId)"
                  >
                    Preview original
                  </button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    :aria-label="`Preview optimized: ${model.title}`"
                    @click="store.previewOwnedModel(model.jobId, true)"
                  >
                    Preview optimized
                  </button>
                  <button
                    v-if="!model.isMature"
                    type="button"
                    class="btn btn-ghost btn-sm"
                    :aria-label="`Add to scene: ${model.title}`"
                    :disabled="!sceneStore.canAdd"
                    @click="addToScene(`mesh:${model.jobId}`, model.title)"
                  >
                    Add to scene
                  </button>
                </div>
              </li>
            </ul>
          </template>
          <template v-else>
            <animator-private-model-intake
              v-if="store.canStagePrivate && !userStore.showMature"
              @added="store.chooseShelf('unreal')"
            />
            <animator-unreal-vault-browser @review="reviewUnreal" />
            <h3 class="font-bold">Registered private imports</h3>
            <p
              v-if="
                !store.shelfLoading &&
                !store.error &&
                !store.unrealModels.length
              "
            >
              No registered imports on this page.
            </p>
            <button
              v-if="!store.shelfLoading && store.error"
              type="button"
              class="btn btn-outline btn-sm self-start"
              @click="store.loadOwnedShelf()"
            >
              Retry registered imports
            </button>
            <ul class="flex flex-col gap-2">
              <li
                v-for="asset in store.unrealModels"
                :key="asset.id"
                class="rounded-xl border border-base-content/15 p-2"
              >
                <p class="font-semibold">{{ asset.title }}</p>
                <label class="mt-1 flex flex-wrap items-center gap-2 text-sm">
                  Model type
                  <select
                    class="select select-sm"
                    :aria-label="'Model type: ' + asset.title"
                    :disabled="store.classifying.includes(asset.id)"
                    :value="asset.classification || 'unclassified'"
                    @change="
                      chooseImportClass(asset.id, asset.classification, $event)
                    "
                  >
                    <option
                      v-for="(label, key) in studioImportClasses"
                      :key="key"
                      :value="key"
                    >
                      {{ label }}
                    </option>
                  </select>
                </label>
                <p class="my-1 text-xs">
                  Preview only · no rig or destination is assigned by the model
                  type.
                </p>
                <p
                  v-if="store.classificationErrors[asset.id]"
                  role="alert"
                  class="text-xs text-error"
                >
                  {{ store.classificationErrors[asset.id] }}
                </p>
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  :aria-label="
                    asset.producer === 'owner-staged-glb'
                      ? `Preview private GLB: ${asset.title}`
                      : `Preview Unreal import: ${asset.title}`
                  "
                  @click="store.previewOwnedModel(asset.id)"
                >
                  Preview private import
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  :aria-label="`Add to scene: ${asset.title}`"
                  :disabled="!sceneStore.canAdd"
                  @click="addToScene(`import:${asset.id}`, asset.title)"
                >
                  Add to scene
                </button>
              </li>
            </ul>
          </template>
          <button
            v-if="store.shelfCursor"
            type="button"
            class="btn btn-ghost"
            :disabled="store.shelfLoading"
            @click="store.loadOwnedShelf(true)"
          >
            Load more models
          </button>
        </template>
        <template v-else-if="pane === 'looks'">
          <fieldset class="space-y-2 rounded-2xl border border-base-300 p-3">
            <legend class="px-1 text-sm font-semibold">Character look</legend>
            <maturity-toggle
              v-if="!store.canUseMatureLook && !userStore.isMaturityRestricted"
              variant="resource"
              label="Allow mature content on this account"
              hidden-text="Off. This is the account setting, not the current look."
              visible-text="On. Each look still starts in Standard."
            />
            <p v-if="!store.canUseMatureLook" class="text-sm">
              Mature looks require an administrator account with Mature enabled.
            </p>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="btn btn-sm"
                :class="!store.matureLook ? 'btn-primary' : 'btn-outline'"
                :aria-pressed="!store.matureLook"
                @click="store.setMatureLook(false)"
              >
                Standard
              </button>
              <button
                type="button"
                class="btn btn-sm"
                :class="store.matureLook ? 'btn-warning' : 'btn-outline'"
                :aria-pressed="store.matureLook"
                :disabled="!store.canUseMatureLook"
                @click="store.setMatureLook(true)"
              >
                Mature
              </button>
            </div>
            <p class="text-sm" role="status">
              {{
                store.matureLook
                  ? 'Existing optional parts are available in this private editor. The base rig stays clothed.'
                  : 'Standard uses clothed bases, hair, gear, and costumes.'
              }}
            </p>
          </fieldset>
          <div class="grid grid-cols-2 gap-2" aria-label="Studio bases">
            <button
              v-for="sister in SERENDIPITY_LOOKS"
              :key="sister.id"
              type="button"
              class="btn h-auto min-h-10"
              :class="
                store.look.base === sister.id ? 'btn-primary' : 'btn-outline'
              "
              @click="store.showSerendipity(sister.id)"
            >
              {{ sister.label }}
            </button>
            <button
              v-for="base in ADULT_BASES"
              :key="base.id"
              type="button"
              class="btn h-auto min-h-10"
              :class="
                store.look.base === base.id ? 'btn-primary' : 'btn-outline'
              "
              @click="store.showAdultBase(base.id)"
            >
              {{ base.shortLabel }}
            </button>
          </div>
          <label class="flex flex-col gap-1 text-sm">
            <span class="font-semibold">Hair</span>
            <select
              class="select select-bordered w-full"
              :value="store.look.hair"
              @change="
                store.setHair(
                  ($event.target as HTMLSelectElement).value as AdultHairId,
                )
              "
            >
              <option v-for="hair in ADULT_HAIR" :key="hair" :value="hair">
                {{ hair === 'none' ? 'No hair' : hair }}
              </option>
            </select>
          </label>
          <label
            v-for="slot in ADULT_GEAR_SLOTS"
            :key="slot"
            class="flex flex-col gap-1 text-sm"
          >
            <span class="font-semibold">{{ GEAR_LABELS[slot] }}</span>
            <select
              class="select select-bordered w-full"
              :value="store.look.gear[slot] ?? ''"
              @change="
                store.setGear(slot, ($event.target as HTMLSelectElement).value)
              "
            >
              <option value="">None</option>
              <option
                v-for="piece in ADULT_GEAR[slot]"
                :key="piece.id"
                :value="piece.id"
              >
                {{ piece.label }}
              </option>
            </select>
          </label>
          <label v-if="store.matureLook" class="flex flex-col gap-1 text-sm">
            <span class="font-semibold">Optional mature part</span>
            <select
              class="select select-bordered w-full"
              :value="store.look.insertable"
              @change="
                store.setInsertable(
                  ($event.target as HTMLSelectElement).value as
                    | AdultInsertableId
                    | '',
                )
              "
            >
              <option value="">None</option>
              <option
                v-for="item in visibleInsertables(true)"
                :key="item.id"
                :value="item.id"
              >
                {{ item.label }}
              </option>
            </select>
          </label>
        </template>
        <pose-practice
          v-else-if="
            pane === 'animate' && practiceMode && canPractice && accountId
          "
          :key="accountId"
          :account-id="accountId"
          :lessons-available="lessonsAvailable"
          @lesson="practiceLesson = $event"
          @pose="practicePose = $event"
          @close="practiceMode = false"
        />

        <template v-else-if="pane === 'animate'">
          <button
            v-if="canPickRig"
            type="button"
            class="btn btn-outline btn-sm"
            :aria-expanded="rigPickerOpen"
            @click="toggleRigPicker"
          >
            {{
              rigPickerOpen ? 'Close model picker' : 'Choose animation model'
            }}
          </button>
          <section
            v-if="rigPickerOpen && canPickRig"
            aria-label="Animation model picker"
            class="grid gap-2 rounded-box border border-base-content/15 p-2"
          >
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              @click="selectPracticeRig"
            >
              Serendipity · Built-in rig
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              :aria-pressed="debbieSelected"
              @click="selectDebbieRig"
            >
              Debbie Danger · Break a Leg rig
            </button>
            <p class="text-sm font-semibold">Registered imports</p>
            <p v-if="store.shelfLoading" role="status" class="text-sm">
              Loading your imports…
            </p>
            <p
              v-else-if="!store.unrealModels.length && !store.error"
              class="text-sm"
            >
              No registered imports on this page.
            </p>
            <button
              v-for="asset in store.unrealModels"
              :key="asset.id"
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="store.previewLoading"
              @click="inspectOwnedRig(asset.id)"
            >
              {{ asset.title }}
            </button>
            <button
              v-if="store.shelfCursor"
              type="button"
              class="btn btn-ghost btn-sm"
              :disabled="store.shelfLoading"
              @click="store.loadOwnedShelf(true)"
            >
              More registered imports
            </button>
            <p v-if="store.error" role="alert" class="text-sm text-error">
              {{ store.error }}
            </p>
            <div
              v-if="inspection && !store.previewLoading"
              role="status"
              class="text-sm"
            >
              <p class="font-semibold">{{ inspectionStatus }}</p>
              <p>
                {{ inspection.skinnedPrimitives }} skinned primitives ·
                {{ inspection.boundJoints }} bound joints ·
                {{ inspection.nativeClips }} embedded clips
              </p>
              <p v-if="debbieSelected">
                Play Debbie’s original stunt clips. Studio pose mapping is not
                available for this rig.
              </p>
              <p v-else-if="inspectionStatus === 'Needs mapping'">
                Private inspection only. A skeleton does not establish rig
                compatibility.
              </p>
              <p v-else-if="store.previewOnly && inspection.humanoid">
                Its skeleton is a standing body. Use Add to scene in My models
                to pose it.
              </p>
            </div>
          </section>
          <p v-if="store.previewOnly" class="text-sm">
            This private import is not available for posing, playback or export
            here.
          </p>
          <template v-else>
            <button
              v-if="canPractice"
              type="button"
              class="btn btn-primary btn-sm"
              @click="practiceMode = true"
            >
              Pose practice
            </button>
            <p v-else-if="debbieSelected" class="text-sm">
              Original Break a Leg animations. Pose practice, wardrobe, and
              scene editing are not mapped to this rig.
            </p>
            <p v-else class="text-sm">
              Pose practice uses the built-in Serendipity rig with mature
              content off.
            </p>
            <div class="grid grid-cols-3 gap-2" aria-label="Animation clips">
              <button
                v-for="item in availableClips"
                :key="item.name"
                type="button"
                class="btn"
                :class="
                  store.clip === item.name ? 'btn-primary' : 'btn-outline'
                "
                :aria-pressed="store.clip === item.name"
                @click="store.clip = item.name"
              >
                {{ item.label }}
              </button>
            </div>
            <div v-if="store.shapes.length" class="flex flex-col gap-1">
              <p class="text-sm font-semibold">Face</p>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="(_, name) in FACE_PRESETS"
                  :key="name"
                  type="button"
                  class="btn"
                  :class="
                    store.faceName === name ? 'btn-secondary' : 'btn-outline'
                  "
                  :aria-pressed="store.faceName === name"
                  @click="store.faceName = name"
                >
                  {{ name }}
                </button>
              </div>
            </div>
            <p v-else-if="store.clips.length" class="text-sm">
              This model has no face shapes, so only its body moves.
            </p>
            <label class="flex flex-col gap-1 text-sm">
              <span class="font-semibold">Speed {{ store.speed }}×</span>
              <input
                v-model.number="store.speed"
                type="range"
                min="0"
                max="2"
                step="0.25"
                class="range range-primary w-full"
              />
            </label>
            <button
              v-if="!debbieSelected"
              type="button"
              class="btn btn-outline"
              :disabled="exporting || store.previewOnly || !store.clips.length"
              @click="download"
            >
              {{ exporting ? 'Preparing…' : 'Download GLB with clips' }}
            </button>
          </template>
        </template>

        <template v-else-if="pane === 'references'">
          <form class="flex flex-col gap-2" @submit.prevent="useOriginalArt">
            <label class="flex flex-col gap-1 text-sm">
              <span class="font-semibold">Upload original character art</span>
              <input
                ref="originalArtInput"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                class="file-input w-full"
                :disabled="store.working"
                @change="pickOriginalArt"
              />
            </label>
            <p class="text-sm">
              Use a full-body image you have permission to use. The reference
              stays private and goes straight to the 3D step.
            </p>
            <label
              v-if="userStore.showMature"
              class="flex items-start gap-2 text-sm"
            >
              <input
                v-model="store.matureUpload"
                type="checkbox"
                class="checkbox"
              />
              <span>Mark this private adult reference as mature</span>
            </label>
            <button
              type="submit"
              class="btn btn-primary w-fit"
              :disabled="!originalArt || store.working"
            >
              {{ store.working ? 'Saving…' : 'Use this image' }}
            </button>
          </form>
          <button
            type="button"
            class="btn btn-outline"
            @click="showSerendipity"
          >
            Use Serendipity
          </button>

          <form class="flex gap-2" @submit.prevent="store.loadImages()">
            <input
              v-model="store.search"
              type="search"
              class="input input-bordered min-w-0 flex-1"
              aria-label="Search the art library"
              placeholder="Search character art"
            />
            <button type="submit" class="btn">Search</button>
          </form>
          <p class="text-sm">
            Pick a full-body image for a model. Adult references appear when the
            adult preference is on. For a riggable character, choose a pose with
            the arms away from the body.
          </p>
          <div class="grid grid-cols-4 gap-2">
            <button
              v-for="image in store.images"
              :key="image.id"
              type="button"
              class="aspect-[2/3] overflow-hidden rounded-xl border-2"
              :class="
                store.imageId === image.id
                  ? 'border-primary'
                  : 'border-base-content/15'
              "
              :aria-pressed="store.imageId === image.id"
              :aria-label="`Art image ${image.id}`"
              @click="store.imageId = image.id"
            >
              <img
                :src="image.thumbnailUrl"
                alt=""
                loading="lazy"
                class="size-full object-cover"
              />
            </button>
          </div>
          <button
            v-if="store.nextCursor"
            type="button"
            class="btn btn-ghost"
            @click="store.loadImages(true)"
          >
            Show more
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!store.imageId"
            @click="openPane('model')"
          >
            Continue to 3D model
          </button>
        </template>
        <template v-else>
          <p v-if="!store.imageId" class="text-sm">
            Choose a reference first, or select an existing model below.
          </p>
          <p v-else class="text-sm">Selected reference: #{{ store.imageId }}</p>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="
              !store.imageId ||
              store.working ||
              store.rigActive ||
              Boolean(store.buildJobId)
            "
            @click="store.buildModel()"
          >
            Make 3D
          </button>

          <label v-if="store.meshes.length" class="flex flex-col gap-1 text-sm">
            <span class="font-semibold">Rig a finished model</span>
            <select
              class="select select-bordered w-full"
              :value="store.meshId ?? ''"
              :disabled="Boolean(store.buildJobId)"
              @change="pickMesh"
            >
              <option value="" disabled>Choose a model</option>
              <option
                v-for="mesh in store.meshes"
                :key="mesh.jobId"
                :value="mesh.jobId"
              >
                {{ store.meshTitle(mesh) }}
              </option>
            </select>
          </label>
          <template v-if="store.meshId && store.rig?.status !== 'SUCCEEDED'">
            <p v-if="store.rigActive" class="text-sm" role="status">
              Rigging: {{ store.rig?.progress ?? 0 }}%
            </p>
            <template v-else>
              <p class="text-sm">
                Rigging sends this model to Meshy and costs
                {{ MESH_RIG_CREDITS }} credits.
              </p>
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="store.working || Boolean(store.buildJobId)"
                @click="store.startRig()"
              >
                Rig for {{ MESH_RIG_CREDITS }} credits
              </button>
            </template>
            <p v-if="store.rig?.message" class="text-sm text-warning">
              {{ store.rig.message }}
            </p>
          </template>
          <p
            v-else-if="store.rig?.status === 'SUCCEEDED'"
            class="text-sm"
            role="status"
          >
            Rigged. Download it soon, because Meshy deletes old results.
          </p>
          <button
            v-if="store.rig?.status === 'SUCCEEDED'"
            type="button"
            class="btn btn-primary"
            @click="openPane('animate')"
          >
            Animate and export
          </button>
          <p v-if="store.notice" class="text-sm" role="status">
            {{ store.notice }}
          </p>
        </template>
        <p v-if="store.error" class="text-sm text-error" role="alert">
          {{ store.error }}
        </p>
      </aside>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AnimatorStage from '@/components/animator/animator-stage.vue'
import CharacterBuilder from '@/components/animator/character-builder.vue'
import FigureForgePanel from '@/components/animator/figure-forge-panel.vue'
import MeshWorkshop from '@/components/animator/mesh-workshop.vue'
import { useFigureForgeStore } from '@/stores/figureForgeStore'
import {
  FACE_PRESETS,
  useAnimatorStudioStore,
} from '@/stores/animatorStudioStore'
import { useAnimatorSceneStore } from '@/stores/animatorSceneStore'
import { useUserStore } from '@/stores/userStore'
import type { SceneAssetId } from '@/utils/animatorScene'
import { useStudioUnrealHandoffStore } from '@/stores/studioUnrealHandoffStore'
import { studioImportClasses } from '@/utils/studioImportClassification'
import { studioUnrealSource } from '@/utils/studioUnrealHandoff'
import { DEBBIE_NATIVE_RIG, debbieNativeClips } from '@/utils/animatorNativeRig'
import { STUDIO_CLIPS } from '@/utils/animatorClips'
import {
  PRACTICE_RIG,
  type PracticeLesson,
  type PracticePose,
} from '@/utils/animatorPosePractice'
import { rigReadiness, type RigInspection } from '@/utils/animatorRigInspection'
import { MESH_RIG_CREDITS } from '@/utils/meshRig'
import {
  ADULT_BASES,
  ADULT_GEAR,
  ADULT_GEAR_SLOTS,
  ADULT_HAIR,
  SERENDIPITY_LOOKS,
  visibleInsertables,
  type AdultHairId,
  type AdultInsertableId,
} from '@/utils/adultStudio'

const store = useAnimatorStudioStore()
const userStore = useUserStore()
const handoff = useStudioUnrealHandoffStore()
const sceneStore = useAnimatorSceneStore()
const ready = ref(false)
const restrictedShelfOpen = ref(false)
watch(
  [
    () => store.canUseMatureLook,
    () => userStore.user?.id,
    () => userStore.token || userStore.user?.token,
  ],
  () => {
    restrictedShelfOpen.value = false
  },
  { flush: 'sync' },
)
const route = useRoute()
const forge = useFigureForgeStore()
type Pane =
  | 'references'
  | 'model'
  | 'repair'
  | 'looks'
  | 'build'
  | 'animate'
  | 'scene'
  | 'owned'
  | 'catalog'
const steps: { id: Pane; label: string }[] = [
  { id: 'references', label: 'References' },
  { id: 'model', label: '3D model' },
  { id: 'repair', label: 'Repair' },
  { id: 'looks', label: 'Looks' },
  { id: 'build', label: 'Build' },
  { id: 'animate', label: 'Animate' },
  { id: 'scene', label: 'Scene' },
  { id: 'owned', label: 'My models' },
  { id: 'catalog', label: 'Catalog' },
]
const GEAR_LABELS = {
  top: 'Top',
  bottom: 'Bottom',
  footwear: 'Footwear',
  headwear: 'Headwear',
  eyewear: 'Eyewear',
  gloves: 'Gloves',
}
const pane = ref<Pane>(
  route.query.stage === 'model' ||
    route.query.stage === 'repair' ||
    route.query.stage === 'looks' ||
    route.query.stage === 'build' ||
    route.query.stage === 'animate' ||
    route.query.stage === 'scene' ||
    route.query.stage === 'owned' ||
    route.query.stage === 'catalog'
    ? route.query.stage
    : 'references',
)
const useForge = ref(route.query.source !== 'library')
const originalArt = ref<File | null>(null)
const originalArtInput = ref<HTMLInputElement | null>(null)
watch(
  () => userStore.user?.id,
  () => {
    originalArt.value = null
    if (originalArtInput.value) originalArtInput.value.value = ''
  },
  { flush: 'sync' },
)
const exporting = ref(false)
const stage = ref<InstanceType<typeof AnimatorStage> | null>(null)

const accountId = computed(() => userStore.user?.id)
const importShelfLabel = computed(() =>
  store.canStagePrivate ||
  store.unrealModels.some((asset) => asset.producer === 'owner-staged-glb')
    ? 'Imports'
    : 'Unreal imports',
)
const practiceMode = ref(false)
const lessonsAvailable = ref(false)
const practiceLesson = ref<PracticeLesson | null>(null)
const rigPickerOpen = ref(false)
const inspection = ref<RigInspection | null>(null)
const canPickRig = computed(
  () =>
    Boolean(accountId.value) &&
    userStore.isAdmin &&
    !userStore.showMature &&
    !handoff.active,
)
const debbieSelected = computed(
  () => store.character.src === DEBBIE_NATIVE_RIG.src,
)
const inspectionStatus = computed(() => {
  if (debbieSelected.value)
    return inspection.value?.nativeClips
      ? 'Native clip playback'
      : 'Loading rig'
  return inspection.value
    ? rigReadiness(
        inspection.value,
        !store.previewOnly && store.character.src === PRACTICE_RIG,
      )
    : 'Preview only'
})
watch(
  () => store.character.src,
  () => {
    inspection.value = null
  },
  { flush: 'sync' },
)
watch(
  [accountId, canPickRig, pane],
  () => {
    rigPickerOpen.value = false
  },
  { flush: 'sync' },
)

function toggleRigPicker() {
  if (rigPickerOpen.value) {
    rigPickerOpen.value = false
    if (store.previewOnly) store.clearOwnedPreview()
    return
  }
  if (!canPickRig.value) return
  rigPickerOpen.value = true
  store.chooseShelf('unreal')
}

function selectPracticeRig() {
  if (!canPickRig.value) return
  store.showSerendipity()
}

function selectDebbieRig() {
  if (!canPickRig.value || !rigPickerOpen.value) return
  store.showDebbieRig()
}

function inspectOwnedRig(id: number) {
  if (!canPickRig.value || !rigPickerOpen.value) return
  inspection.value = null
  void store.previewOwnedModel(id)
}
const practicePose = ref<PracticePose | null>(null)
const canPractice = computed(
  () =>
    Boolean(accountId.value) &&
    userStore.isAdmin &&
    !userStore.showMature &&
    !store.previewOnly &&
    !handoff.active &&
    store.character.src === PRACTICE_RIG &&
    store.clips.includes('idle'),
)
watch(
  [accountId, canPractice, pane],
  () => {
    practiceMode.value = false
    practicePose.value = null
    practiceLesson.value = null
  },
  { flush: 'sync' },
)

const availableClips = computed(() =>
  debbieSelected.value
    ? debbieNativeClips(store.clips)
    : STUDIO_CLIPS.filter((item) => store.clips.includes(item.name)),
)

watch(
  [
    () => userStore.user?.id,
    () => userStore.showMature,
    () => userStore.isAdmin,
  ],
  () => {
    if (pane.value === 'owned' && userStore.isAdmin) void store.loadOwnedShelf()
  },
)

let forgeOpened = false

function loadSource() {
  if (['build', 'animate', 'scene', 'repair'].includes(pane.value)) return
  if (pane.value === 'owned') {
    void store.loadOwnedShelf()
    return
  }
  if (useForge.value) {
    if (!forgeOpened) {
      forgeOpened = true
      forge.openSheets()
    }
  } else if (pane.value === 'model' || !store.images.length) {
    void store.openLibrary()
  }
}

function addToScene(id: SceneAssetId, title: string) {
  sceneStore.add(id, title)
  openPane('scene')
}

function openPane(next: Pane) {
  if (next !== 'catalog') restrictedShelfOpen.value = false
  if (handoff.active) handoff.clear()
  if (pane.value === 'scene') sceneStore.pause()
  if (
    (pane.value === 'owned' || pane.value === 'animate') &&
    next !== pane.value
  )
    store.clearOwnedPreview()
  pane.value = next
  loadSource()
}

async function chooseImportClass(
  id: number,
  previous: string | undefined,
  event: Event,
) {
  const select = event.target as HTMLSelectElement
  if (!(await store.setImportClassification(id, select.value)))
    select.value = previous || 'unclassified'
}

function reviewUnreal(id: string) {
  store.clearOwnedPreview()
  void handoff.open(`#unreal-import=${id}`)
}

async function addUnreal() {
  if (await handoff.add()) store.chooseShelf('unreal')
}

function closeUnreal() {
  handoff.clear()
  store.chooseShelf('unreal')
}

function chooseSource(figure: boolean) {
  useForge.value = figure
  loadSource()
}

async function openOriginalArtUpload() {
  chooseSource(false)
  await nextTick()
  originalArtInput.value?.focus()
}

function pickOriginalArt(event: Event) {
  originalArt.value =
    (event.currentTarget as HTMLInputElement).files?.[0] ?? null
}

async function useOriginalArt() {
  const file = originalArt.value
  if (!file || !(await store.uploadOriginalArt(file))) return
  originalArt.value = null
  if (originalArtInput.value) originalArtInput.value.value = ''
  if (!useForge.value && pane.value === 'references') openPane('model')
}

function showSerendipity() {
  store.showSerendipity()
  pane.value = 'animate'
}

function pickMesh(event: Event) {
  void store.chooseMesh(Number((event.target as HTMLSelectElement).value))
}

function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

async function downloadScene() {
  const current = stage.value
  if (!current) return
  const file = await sceneStore.exportFile(current.exportScene)
  if (file) saveFile(file, 'scene-animated.glb')
}

async function download() {
  if (!stage.value || exporting.value || debbieSelected.value) return
  exporting.value = true
  store.error = ''
  try {
    saveFile(
      await stage.value.exportGlb(),
      `${store.character.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-animated.glb`,
    )
  } catch {
    store.error = 'The animated model could not be exported.'
  } finally {
    exporting.value = false
  }
}

onMounted(async () => {
  await userStore.initialize()
  ready.value = true
  if (userStore.isAdmin) {
    store.resume()
    const hash = window.location.hash
    if (studioUnrealSource(hash)) {
      history.replaceState(
        history.state,
        '',
        window.location.pathname + window.location.search,
      )
      pane.value = 'owned'
      store.chooseShelf('unreal')
      void handoff.open(hash)
    } else loadSource()
  }
})
onBeforeUnmount(() => {
  store.close()
  handoff.clear()
  if (forgeOpened) forge.close()
})
</script>

<style scoped>
.studio-choice {
  min-height: 2.75rem;
  min-width: 0;
  border-radius: 0.75rem;
  background: var(--color-base-100);
  color: var(--color-base-content);
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.2;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.studio-choice:hover {
  background: var(--color-base-200);
}

.studio-choice[aria-pressed='true'] {
  background: var(--color-base-300);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.studio-choice:focus-visible {
  outline: 2px solid var(--color-base-content);
  outline-offset: -2px;
}
</style>
