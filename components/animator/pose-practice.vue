<template>
  <section class="grid gap-3" aria-label="Pose practice">
    <div class="flex items-center justify-between gap-2">
      <h2 class="font-semibold">Pose practice</h2>
      <button class="btn btn-ghost btn-sm" type="button" @click="emit('close')">
        Back to clips
      </button>
    </div>
    <p class="text-sm">Serendipity · Browser draft, not synced or exported</p>
    <button
      v-if="pushUpAvailable"
      type="button"
      class="btn btn-outline btn-sm"
      :aria-pressed="lesson"
      @click="toggleLesson"
    >
      {{ lesson ? 'Back to my pose' : 'Push-up lesson' }}
    </button>
    <p v-if="lesson" class="text-sm">
      Compare frame 1 with frame 5. Hips and shoulders come down together while
      the wrist and toe supports stay put. Your draft is unchanged.
    </p>

    <label v-if="!lesson" class="grid gap-1 text-sm">
      Joint
      <select v-model="joint" class="select w-full" :disabled="playing">
        <option v-for="(name, key) in POSE_JOINTS" :key="key" :value="key">
          {{ name }}
        </option>
      </select>
    </label>
    <template v-if="!lesson">
      <label
        v-for="(axis, index) in axes"
        :key="axis"
        class="grid gap-1 text-sm"
      >
        Local {{ axis }} rotation: {{ angles[index] }}°
        <input
          class="range range-primary w-full"
          type="range"
          min="-90"
          max="90"
          :value="angles[index]"
          :disabled="playing"
          @input="
            turn(index, Number(($event.target as HTMLInputElement).value))
          "
        />
      </label>
    </template>

    <div class="grid grid-cols-4 gap-1" aria-label="Keyframe slots">
      <button
        v-for="slot in POSE_FRAMES"
        :key="slot"
        type="button"
        class="btn btn-sm"
        :class="frame === slot - 1 ? 'btn-primary' : 'btn-outline'"
        :aria-pressed="frame === slot - 1"
        :aria-label="`Frame ${slot}${!lesson && keys.some((key) => key.frame === slot - 1) ? ', captured' : ''}`"
        :disabled="playing"
        @click="selectFrame(slot - 1)"
      >
        {{ slot
        }}{{
          !lesson && keys.some((key) => key.frame === slot - 1) ? ' ◆' : ''
        }}
      </button>
    </div>
    <div class="grid grid-cols-2 gap-2">
      <button
        v-if="!lesson"
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="playing"
        @click="capture"
      >
        Capture frame
      </button>
      <button
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="!lesson && keys.length < 2"
        @click="togglePlayback"
      >
        {{ playing ? 'Stop loop' : 'Preview loop' }}
      </button>
      <button
        v-if="!lesson"
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="playing || !keys.length"
        @click="save"
      >
        Save draft
      </button>
      <button
        v-if="!lesson"
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="playing"
        @click="reopen"
      >
        Reopen draft
      </button>
      <button
        v-if="!lesson"
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="playing"
        @click="pose = {}"
      >
        Rest pose
      </button>
    </div>
    <p v-if="!lesson" role="status" class="text-sm">{{ notice }}</p>
    <details class="text-sm">
      <summary class="cursor-pointer">Try it in Blender</summary>
      <p class="pt-2">
        In Pose Mode, pick RightForeArm and key its local rotation at frame 1.
        Bend it at frame 12, then copy frame 1 to frame 24. Play the timeline to
        see how keyframes and interpolation form a loop.
      </p>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  capturePoseKey,
  POSE_FRAMES,
  POSE_JOINTS,
  poseDraftKey,
  readPoseKeys,
  samplePoseLoop,
  type PoseJoint,
  type PoseKey,
  type PoseRotation,
  type PracticePose,
} from '@/utils/animatorPosePractice'

const props = defineProps<{ accountId: number; pushUpAvailable?: boolean }>()
const emit = defineEmits<{
  pose: [PracticePose | null]
  lesson: [number | null]
  close: []
}>()
const axes = ['X', 'Y', 'Z'] as const
const joint = ref<PoseJoint>('RightForeArm')
const keys = ref<PoseKey[]>([])
const frame = ref(0)
const pose = ref<PracticePose>({})
const playing = ref(false)
const lesson = ref(false)
let draftFrame = 0
const notice = ref('Capture two different frames to preview a loop.')
const angles = computed<PoseRotation>(
  () => pose.value[joint.value] ?? [0, 0, 0],
)
let token = 0

watch(pose, (next) => emit('pose', next), { immediate: true })

function turn(axis: number, angle: number) {
  const next: PoseRotation = [...angles.value]
  next[axis] = angle
  pose.value = { ...pose.value, [joint.value]: next }
}

function capture() {
  keys.value = capturePoseKey(keys.value, frame.value, pose.value)
  notice.value = `Frame ${frame.value + 1} captured.`
}

function selectFrame(slot: number) {
  frame.value = slot
  if (lesson.value) emit('lesson', slot / POSE_FRAMES)
  else pose.value = samplePoseLoop(keys.value, slot)
}

function toggleLesson() {
  cancelAnimationFrame(token)
  playing.value = false
  if (lesson.value) {
    lesson.value = false
    frame.value = draftFrame
    emit('lesson', null)
  } else {
    draftFrame = frame.value
    lesson.value = true
    selectFrame(0)
  }
}

function togglePlayback() {
  if (playing.value) {
    cancelAnimationFrame(token)
    playing.value = false
    selectFrame(frame.value)
    return
  }
  playing.value = true
  const start = performance.now()
  function animate(now: number) {
    const playhead = frame.value + (now - start) / 400
    if (lesson.value) emit('lesson', (playhead % POSE_FRAMES) / POSE_FRAMES)
    else pose.value = samplePoseLoop(keys.value, playhead)
    token = requestAnimationFrame(animate)
  }
  token = requestAnimationFrame(animate)
}

function save() {
  try {
    localStorage.setItem(
      poseDraftKey(props.accountId),
      JSON.stringify(keys.value),
    )
    notice.value = 'Draft saved in this browser.'
  } catch {
    notice.value = 'This browser could not save the draft.'
  }
}

function reopen() {
  try {
    const draft = readPoseKeys(
      localStorage.getItem(poseDraftKey(props.accountId)) ?? '',
    )
    if (!draft?.length) {
      notice.value = 'No valid saved draft for this account in this browser.'
      return
    }
    keys.value = draft
    selectFrame(draft[0]!.frame)
    notice.value = 'Saved draft reopened.'
  } catch {
    notice.value = 'This browser could not reopen the draft.'
  }
}

onBeforeUnmount(() => {
  cancelAnimationFrame(token)
  emit('lesson', null)
  emit('pose', null)
})
</script>
