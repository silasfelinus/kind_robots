<template>
  <section class="grid gap-3" aria-label="Scene">
    <div class="flex items-center justify-between gap-2">
      <h2 class="font-semibold">On stage</h2>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="!store.scene.instances.length"
        @click="emit('frame')"
      >
        Show all
      </button>
    </div>
    <ul v-if="store.scene.instances.length" class="grid gap-1">
      <li
        v-for="item in store.scene.instances"
        :key="item.id"
        class="flex items-center gap-1"
      >
        <button
          type="button"
          class="btn btn-sm min-w-0 flex-1 justify-start"
          :class="
            item.id === store.scene.selectedId ? 'btn-primary' : 'btn-outline'
          "
          :aria-pressed="item.id === store.scene.selectedId"
          @click="store.select(item.id)"
        >
          <icon
            :name="
              store.rigged.includes(item.id)
                ? 'kind-icon:person'
                : 'kind-icon:cube'
            "
            class="size-4 shrink-0"
          />
          <span class="truncate">{{ item.name }}</span>
          <span v-if="item.keys.length" class="ml-auto text-xs font-normal">
            {{ item.keys.length }}
            {{ item.keys.length === 1 ? 'key' : 'keys' }}
          </span>
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-square btn-sm"
          :aria-label="`Duplicate ${item.name}`"
          :disabled="!store.canAdd"
          @click="store.duplicate(item.id)"
        >
          <icon name="kind-icon:copy" class="size-4" />
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-square btn-sm"
          :aria-label="`Remove ${item.name}`"
          @click="store.remove(item.id)"
        >
          <icon name="kind-icon:trash" class="size-4" />
        </button>
      </li>
    </ul>
    <div v-if="store.scene.instances.length" class="grid gap-1 text-sm">
      <button
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="!store.canExport || store.exporting"
        @click="emit('download')"
      >
        {{ store.exporting ? 'Preparing…' : 'Download animated scene' }}
      </button>
      <p v-if="!store.canExport">
        Your own models stay private, so this scene can't be downloaded.
      </p>
      <p v-if="store.exportError" role="alert" class="text-error">
        {{ store.exportError }}
      </p>
    </div>
    <p v-if="store.loading" role="status" class="text-sm">Loading models…</p>
    <div v-if="store.failed.length" role="alert" class="text-sm text-error">
      <p>Could not load {{ failedNames }}.</p>
      <button
        type="button"
        class="btn btn-outline btn-sm mt-1"
        @click="emit('retry')"
      >
        Try again
      </button>
    </div>

    <div
      v-for="group in catalog"
      :key="group.label"
      role="group"
      :aria-label="`Add ${group.label.toLowerCase()}`"
      class="grid grid-cols-2 gap-1"
    >
      <p class="col-span-2 text-sm font-semibold">Add {{ group.label }}</p>
      <button
        v-for="asset in group.assets"
        :key="asset.id"
        type="button"
        class="btn btn-sm justify-start"
        :aria-label="`Add ${asset.label}`"
        :disabled="!store.canAdd"
        @click="store.add(asset.id)"
      >
        <icon name="kind-icon:plus" class="size-4 shrink-0" />
        <span class="truncate">{{ asset.label }}</span>
      </button>
    </div>

    <div
      v-if="cast.length"
      role="group"
      aria-label="Add your characters"
      class="grid grid-cols-2 gap-1"
    >
      <p class="col-span-2 text-sm font-semibold">Add your characters</p>
      <button
        v-for="card in cast"
        :key="card.id"
        type="button"
        class="btn btn-sm justify-start"
        :aria-label="`Add ${card.name}`"
        :disabled="!store.canAdd"
        @click="store.add(`built:${card.id}`, card.name)"
      >
        <icon name="kind-icon:plus" class="size-4 shrink-0" />
        <span class="truncate">{{ card.name }}</span>
      </button>
    </div>

    <template v-if="store.selected && store.selectedState">
      <label class="grid gap-1 border-t border-base-content/15 pt-3 text-sm">
        <span class="font-semibold">Name</span>
        <input
          class="input input-sm w-full"
          maxlength="60"
          :value="store.selected.name"
          @change="rename"
        />
      </label>
      <div
        class="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-2"
        role="group"
        aria-label="Stage tool"
      >
        <button
          v-for="item in tools"
          :key="item.id"
          type="button"
          class="btn btn-sm"
          :class="store.tool === item.id ? 'btn-primary' : 'btn-outline'"
          :aria-pressed="store.tool === item.id"
          :disabled="item.id === 'pose' && !isCharacter"
          @click="store.tool = item.id"
        >
          <icon :name="item.icon" class="size-4" />
          {{ item.label }}
        </button>
      </div>

      <animator-scene-holds
        v-if="store.tool === 'hold'"
        @hold="emit('hold', $event)"
      />

      <template v-else-if="store.tool === 'pose' && isCharacter">
        <label class="grid gap-1 text-sm">
          <span class="font-semibold">Joint</span>
          <select
            class="select select-sm w-full"
            :value="joint"
            @change="
              store.select(
                store.selected.id,
                ($event.target as HTMLSelectElement).value as PoseJoint,
              )
            "
          >
            <option v-for="(name, key) in POSE_JOINTS" :key="key" :value="key">
              {{ name }}
            </option>
          </select>
        </label>
        <p v-if="jointHeld" class="text-sm">
          A hold places this {{ jointHeld }}. Turning its joints moves the
          {{ jointHeld === 'arm' ? 'elbow' : 'knee' }}.
        </p>
        <label
          v-for="(axis, index) in ['Bend', 'Twist', 'Lean']"
          :key="axis"
          class="grid gap-1 text-sm"
        >
          <span>{{ axis }}: {{ Math.round(angles[index]!) }}°</span>
          <input
            type="range"
            min="-180"
            max="180"
            class="range range-primary range-sm w-full"
            :aria-label="`${axis} ${POSE_JOINTS[joint]}`"
            :value="angles[index]"
            @input="
              turn(index, Number(($event.target as HTMLInputElement).value))
            "
          />
        </label>
        <div
          class="grid grid-cols-2 gap-1"
          role="group"
          aria-label="Pose shortcuts"
        >
          <button
            v-for="(pose, name) in SCENE_POSES"
            :key="name"
            type="button"
            class="btn btn-outline btn-sm"
            @click="store.setPose(store.selected.id, pose)"
          >
            {{ name }}
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            @click="
              store.setPose(
                store.selected.id,
                mirrorScenePose(store.selectedState.pose),
              )
            "
          >
            Mirror
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            @click="store.copyPose()"
          >
            Copy pose
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="!store.copiedPose"
            @click="
              store.copiedPose &&
              store.setPose(store.selected.id, store.copiedPose)
            "
          >
            Paste pose
          </button>
        </div>
      </template>

      <div v-else-if="store.held.includes('Root')" class="grid gap-2 text-sm">
        <p>{{ store.selected.name }} is riding along.</p>
        <button type="button" class="btn btn-outline btn-sm" @click="openRide">
          Change where
        </button>
      </div>

      <template v-else-if="store.tool === 'turn'">
        <label
          v-for="(axis, index) in ['Tip', 'Turn', 'Roll']"
          :key="axis"
          class="grid gap-1 text-sm"
        >
          <span>
            {{ axis }}:
            {{ Math.round(store.selectedState.transform.rotation[index]!) }}°
          </span>
          <input
            type="range"
            min="-360"
            max="360"
            class="range range-primary range-sm w-full"
            :aria-label="`${axis} ${store.selected.name}`"
            :value="store.selectedState.transform.rotation[index]"
            @input="
              place(
                'rotation',
                index,
                Number(($event.target as HTMLInputElement).value),
              )
            "
          />
        </label>
      </template>

      <template v-else>
        <div class="grid grid-cols-3 gap-2">
          <label
            v-for="(axis, index) in ['Across', 'Up', 'Forward']"
            :key="axis"
            class="grid gap-1 text-sm"
          >
            {{ axis }}
            <input
              type="number"
              step="0.1"
              min="-100"
              max="100"
              class="input input-sm w-full"
              :aria-label="`${axis}, ${store.selected.name}, in meters`"
              :value="store.selectedState.transform.position[index]"
              @change="
                place(
                  'position',
                  index,
                  ($event.target as HTMLInputElement).valueAsNumber,
                )
              "
            />
          </label>
        </div>
        <label class="grid gap-1 text-sm">
          <span>
            Size:
            {{ Math.round(store.selectedState.transform.scale[0] * 100) }}%
          </span>
          <input
            type="range"
            min="0.25"
            max="3"
            step="0.05"
            class="range range-primary range-sm w-full"
            :aria-label="`Size, ${store.selected.name}`"
            :value="store.selectedState.transform.scale[0]"
            @input="resize(Number(($event.target as HTMLInputElement).value))"
          />
        </label>
        <button
          type="button"
          class="btn btn-ghost btn-sm w-fit"
          @click="store.reset(store.selected.id)"
        >
          Back to center
        </button>
      </template>
      <button
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="store.held.includes('Root')"
        @click="emit('ground')"
      >
        Set on the floor
      </button>
      <div class="grid grid-cols-2 gap-1" role="group" aria-label="Motion">
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="!store.selected.keys.length"
          @click="store.copyMotion()"
        >
          Copy motion
        </button>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="!store.copiedMotion"
          @click="store.pasteMotion(store.selected.id)"
        >
          Paste motion
        </button>
      </div>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="!changed"
        @click="store.startOver(store.selected.id)"
      >
        Clear pose, keys and holds
      </button>
    </template>
    <p v-else-if="store.scene.instances.length" class="text-sm">
      Select someone on the stage or in the list.
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useAnimatorSceneStore } from '@/stores/animatorSceneStore'
import { useCharacterBuilderStore } from '@/stores/characterBuilderStore'
import {
  POSE_JOINTS,
  type PoseJoint,
  type PoseRotation,
} from '@/utils/animatorPosePractice'
import {
  SCENE_ASSETS,
  sceneAsset,
  type SceneAssetId,
  type SceneVector,
} from '@/utils/animatorScene'
import { limbOf, type HoldRequest } from '@/utils/animatorSceneContacts'
import { mirrorScenePose, SCENE_POSES } from '@/utils/animatorSceneMotion'

const emit = defineEmits<{
  frame: []
  retry: []
  ground: []
  hold: [HoldRequest]
  download: []
}>()
const store = useAnimatorSceneStore()
const characters = useCharacterBuilderStore()
const cast = computed(() =>
  characters.characters.filter(({ readable }) => readable),
)
onMounted(() => characters.load())

const tools = [
  { id: 'move', label: 'Move', icon: 'kind-icon:move' },
  { id: 'turn', label: 'Turn', icon: 'kind-icon:rotate' },
  { id: 'pose', label: 'Pose', icon: 'kind-icon:person' },
  { id: 'hold', label: 'Hold', icon: 'kind-icon:link' },
] as const
const assets = (Object.keys(SCENE_ASSETS) as SceneAssetId[]).map((id) => ({
  id,
  ...sceneAsset(id),
}))
const catalog = [
  {
    label: 'Characters',
    assets: assets.filter((asset) => asset.kind === 'character'),
  },
  { label: 'Props', assets: assets.filter((asset) => asset.kind === 'prop') },
]

const isCharacter = computed(
  () => store.selected !== null && store.rigged.includes(store.selected.id),
)
const changed = computed(() => {
  const item = store.selected
  return Boolean(
    item &&
    (item.keys.length || item.contacts.length || Object.keys(item.pose).length),
  )
})
const joint = computed<PoseJoint>(() => store.joint ?? 'Spine')
const jointHeld = computed(() => {
  const limb = limbOf(joint.value)
  if (!limb || !store.held.includes(limb)) return null
  return limb.endsWith('Hand') ? 'arm' : 'leg'
})
const angles = computed<PoseRotation>(
  () => store.selectedState?.pose[joint.value] ?? [0, 0, 0],
)
const failedNames = computed(() =>
  store.failed.map((id) => sceneAsset(id).label).join(', '),
)

function openRide() {
  store.chosenLimb = 'Root'
  store.tool = 'hold'
}

function rename(event: Event) {
  const input = event.target as HTMLInputElement
  if (!store.selected) return
  store.rename(store.selected.id, input.value)
  input.value = store.selected.name
}

function turn(axis: number, angle: number) {
  if (!store.selected) return
  const next: PoseRotation = [...angles.value]
  next[axis] = angle
  store.select(store.selected.id, joint.value)
  store.turnJoint(store.selected.id, joint.value, next)
}

function place(part: 'position' | 'rotation', axis: number, value: number) {
  if (!store.selected || !store.selectedState || !Number.isFinite(value)) return
  const { transform } = store.selectedState
  const next: SceneVector = [...transform[part]]
  next[axis] = value
  store.transform(store.selected.id, { ...transform, [part]: next })
}

function resize(size: number) {
  if (!store.selected || !store.selectedState) return
  store.transform(store.selected.id, {
    ...store.selectedState.transform,
    scale: [size, size, size],
  })
}
</script>
