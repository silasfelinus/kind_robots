<template>
  <section
    v-if="store.selected"
    class="grid gap-3 text-sm"
    :aria-label="`Holds, ${store.selected.name}`"
  >
    <label v-if="limbs.length > 1" class="grid gap-1">
      <span class="font-semibold">Hold with</span>
      <select
        class="select select-sm w-full"
        :value="store.limb"
        @change="
          store.chosenLimb = ($event.target as HTMLSelectElement)
            .value as SceneLimb
        "
      >
        <option v-for="limb in limbs" :key="limb" :value="limb">
          {{ SCENE_LIMBS[limb] }}{{ holdsWith(limb) ? ' (holding)' : '' }}
        </option>
      </select>
    </label>
    <label class="grid gap-1">
      <span class="font-semibold">{{ riding ? 'Ride on' : 'Stay on' }}</span>
      <select
        class="select select-sm w-full"
        :value="contact ? targetKey(contact.to) : ''"
        @change="choose"
      >
        <option value="">Nothing</option>
        <option v-if="!riding" value="spot">This spot on the stage</option>
        <template v-for="group in targets" :key="group.id">
          <optgroup v-if="group.options.length" :label="group.name">
            <option
              v-for="option in group.options"
              :key="option.key"
              :value="option.key"
            >
              {{ option.label }}
            </option>
          </optgroup>
        </template>
      </select>
    </label>

    <template v-if="contact">
      <p v-if="tooFar" role="status" class="text-warning">
        Out of reach. Move closer, or keep the gap.
      </p>
      <div v-if="contact.to" class="grid grid-cols-2 gap-1">
        <button
          type="button"
          class="btn btn-outline btn-sm"
          @click="emit('hold', { to: contact.to, touch: true })"
        >
          Bring together
        </button>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          @click="emit('hold', { to: contact.to, touch: false })"
        >
          Keep the gap
        </button>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <label
          v-for="(axis, index) in ['Across', 'Up', 'Forward']"
          :key="axis"
          class="grid gap-1"
        >
          {{ axis }}
          <input
            type="number"
            step="0.01"
            min="-100"
            max="100"
            class="input input-sm w-full"
            :aria-label="`${axis} from the hold, in meters`"
            :value="Math.round(contact.position[index]! * 1000) / 1000"
            @change="
              change(
                'position',
                index,
                ($event.target as HTMLInputElement).valueAsNumber,
              )
            "
          />
        </label>
      </div>
      <label v-if="!riding" class="flex items-center gap-2">
        <input
          type="checkbox"
          class="checkbox checkbox-sm"
          :checked="contact.rotation !== null"
          @change="
            emit('hold', {
              to: contact.to,
              touch: false,
              steady: ($event.target as HTMLInputElement).checked,
            })
          "
        />
        Keep the {{ store.limb.endsWith('Hand') ? 'wrist' : 'ankle' }} steady
      </label>
      <template v-if="contact.rotation">
        <label
          v-for="(axis, index) in ['Tip', 'Turn', 'Roll']"
          :key="axis"
          class="grid gap-1"
        >
          <span>{{ axis }}: {{ Math.round(contact.rotation[index]!) }}°</span>
          <input
            type="range"
            min="-180"
            max="180"
            class="range range-primary range-sm w-full"
            :aria-label="`${axis} in the hold`"
            :value="contact.rotation[index]"
            @input="
              change(
                'rotation',
                index,
                Number(($event.target as HTMLInputElement).value),
              )
            "
          />
        </label>
      </template>
      <div class="grid gap-1">
        <p>
          <span class="font-semibold">When</span>
          {{
            always
              ? 'the whole loop'
              : `${seconds(contact.start)} to ${seconds(contact.end)} s`
          }}
        </p>
        <div class="grid grid-cols-3 gap-1">
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="store.frame > contact.end"
            @click="time(store.frame, contact.end)"
          >
            Start here
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="store.frame < contact.start"
            @click="time(contact.start, store.frame)"
          >
            End here
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="always"
            @click="time(0, last)"
          >
            Always
          </button>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAnimatorSceneStore } from '@/stores/animatorSceneStore'
import { POSE_JOINTS, type PoseJoint } from '@/utils/animatorPosePractice'
import { SCENE_FPS, setSceneContact } from '@/utils/animatorScene'
import {
  SCENE_LIMBS,
  type HoldRequest,
  type SceneContact,
  type SceneLimb,
  type SceneTarget,
} from '@/utils/animatorSceneContacts'

const emit = defineEmits<{
  hold: [HoldRequest]
}>()
const store = useAnimatorSceneStore()

const JOINTS = Object.entries(POSE_JOINTS).map(([joint, name]) => ({
  joint: joint as PoseJoint,
  label: name
    .replace('upper arm', 'shoulder')
    .replace('wrist', 'hand')
    .replace('ankle', 'foot'),
}))

const contact = computed(() => store.contact)
const riding = computed(() => store.limb === 'Root')
const last = computed(() => store.scene.timeline.frames - 1)
const limbs = computed<SceneLimb[]>(() =>
  store.selected && store.rigged.includes(store.selected.id)
    ? (Object.keys(SCENE_LIMBS) as SceneLimb[])
    : ['Root'],
)
const always = computed(
  () => contact.value?.start === 0 && contact.value.end === last.value,
)
const tooFar = computed(() =>
  store.short.includes(`${store.selected?.id} ${store.limb}`),
)
const targets = computed(() =>
  store.scene.instances.map((item) => {
    const own = item.id === store.selected?.id
    const posable = store.rigged.includes(item.id)
    const options = [
      ...(own
        ? []
        : [{ joint: null, label: posable ? 'Beside them' : item.name }]),
      ...(posable ? JOINTS : []),
    ]
      .map(({ joint, label }) => ({ to: { id: item.id, joint }, label }))
      .filter(({ to }) => fits(to))
      .map(({ to, label }) => ({ key: targetKey(to), label }))
    return { id: item.id, name: own ? 'Own body' : item.name, options }
  }),
)

function targetKey(to: SceneTarget | null) {
  return to ? `${to.id} ${to.joint ?? ''}` : 'spot'
}

function seconds(frame: number) {
  return (frame / SCENE_FPS).toFixed(1)
}

function holdsWith(limb: SceneLimb) {
  return store.selected?.contacts.some((item) => item.limb === limb)
}

function fits(to: SceneTarget) {
  if (!store.selected) return false
  const trial: SceneContact = {
    limb: store.limb,
    to,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    start: 0,
    end: last.value,
  }
  return setSceneContact(store.scene, store.selected.id, trial) !== store.scene
}

function choose(event: Event) {
  const { value } = event.target as HTMLSelectElement
  if (!store.selected) return
  if (!value) return store.letGo(store.selected.id, store.limb)
  if (value === 'spot') return emit('hold', { to: null, touch: false })
  const [id, joint] = value.split(' ')
  emit('hold', {
    to: { id: id!, joint: (joint || null) as PoseJoint | null },
    touch: true,
  })
}

function change(part: 'position' | 'rotation', axis: number, value: number) {
  const values = contact.value?.[part]
  if (!store.selected || !contact.value || !values || !Number.isFinite(value))
    return
  const next: [number, number, number] = [...values]
  next[axis] = value
  store.setContact(store.selected.id, { ...contact.value, [part]: next })
}

function time(start: number, end: number) {
  if (store.selected && contact.value)
    store.setContact(store.selected.id, { ...contact.value, start, end })
}
</script>
