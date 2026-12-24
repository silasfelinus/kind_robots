<template>
  <section v-if="gadget" class="gadget" :aria-label="def.name + ' settings'">
    <header>
      <strong>{{ def.icon }} {{ def.name }}</strong>
      <button
        type="button"
        class="gadget-delete"
        @click="maker.changeGadget(index!, null)"
      >
        ✕ REMOVE
      </button>
    </header>
    <p>{{ def.help }}</p>
    <label v-for="field in def.fields ?? []" :key="field.key">
      <span>{{ field.label }}</span>
      <select
        v-if="field.choices"
        :value="gadgetValue(gadget, field.key)"
        @change="set(field.key, $event)"
      >
        <option
          v-for="option in field.choices"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>
      <span v-else class="gadget-number">
        <input
          type="range"
          :min="field.min"
          :max="field.max"
          :step="field.step"
          :value="gadgetValue(gadget, field.key)"
          @change="set(field.key, $event)"
        />
        <output>{{
          field.time
            ? (gadgetValue(gadget, field.key) / 60).toFixed(1) + ' s'
            : gadgetValue(gadget, field.key)
        }}</output>
      </span>
    </label>
    <div class="gadget-place" role="group" aria-label="Position in tiles">
      <label v-for="spot in spots" :key="spot.key">
        <span>{{ spot.label }}</span>
        <input
          type="number"
          min="1"
          :max="spot.max"
          :value="gadget[spot.key] + 1"
          @change="place(spot.key, $event)"
        />
      </label>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSavePlumberMakerStore } from '~/stores/savePlumberMakerStore'
import {
  gadgetDef,
  gadgetValue,
} from '~/utils/arcade/games/savePlumberMakerCatalog'

const maker = useSavePlumberMakerStore()
const index = computed(() => maker.activeGadget)
const gadget = computed(() =>
  index.value === null ? undefined : maker.level.gadgets?.[index.value],
)
const def = computed(() => gadgetDef(gadget.value!.kind))

type Spot = { key: 'x' | 'y' | 'x2' | 'y2'; label: string; max: number }
const spots = computed<Spot[]>(() => {
  const { cols, rows } = maker.grid
  const { shape } = def.value
  const all: Spot[] = [
    { key: 'x', label: 'Column', max: cols },
    { key: 'y', label: 'Row', max: rows },
    { key: 'x2', label: 'To column', max: cols },
    { key: 'y2', label: 'To row', max: rows },
  ]
  if (shape === 'point') return all.slice(0, 2)
  if (shape === 'columns') return all.filter((s) => s.key[0] === 'x')
  return shape === 'row' ? all.slice(0, 3) : all
})

function set(key: string, event: Event) {
  const input = event.target as HTMLInputElement | HTMLSelectElement
  maker.setGadgetValue(key, Number(input.value))
}
function place(key: Spot['key'], event: Event) {
  const input = event.target as HTMLInputElement
  const now = gadget.value
  if (!now) return
  const value = Math.round(input.valueAsNumber) - 1
  const next = { ...now, [key]: value }
  const { shape } = def.value
  if (shape === 'point') {
    next.x2 = next.x
    next.y2 = next.y
  } else if (shape === 'row' && key === 'y') next.y2 = value
  maker.changeGadget(index.value!, next)
  input.value = String((gadget.value ?? now)[key] + 1)
}
</script>

<style scoped>
.gadget {
  display: grid;
  gap: 0.45rem;
  margin-bottom: 0.6rem;
  padding: 0.55rem;
  background: #2c4a3f;
  border: 1px solid #ffd684;
  border-radius: 0.55rem;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
}
p {
  margin: 0;
  font-size: 0.7rem;
  font-weight: 500;
  line-height: 1.4;
}
label {
  display: grid;
  grid-template-columns: minmax(4.5rem, auto) minmax(0, 1fr);
  align-items: center;
  gap: 0.4rem;
  font-size: 0.72rem;
}
.gadget-number {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.gadget-number output {
  min-width: 2rem;
  text-align: right;
}
input,
select {
  width: 100%;
  min-width: 0;
  min-height: 2rem;
}
select,
input[type='number'] {
  padding: 0.2rem 0.35rem;
  color: #162c38;
  background: #eaf2e4;
  border: 1px solid #9db9b2;
  border-radius: 0.35rem;
}
input[type='range'] {
  accent-color: #ffd684;
}
.gadget-place {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(4.2rem, 1fr));
  gap: 0.35rem;
}
.gadget-place label {
  grid-template-columns: minmax(0, 1fr);
  gap: 0.1rem;
}
.gadget-delete {
  min-height: 2rem;
  padding: 0.2rem 0.5rem;
  font: inherit;
  font-size: 0.7rem;
  color: #ffe1d9;
  background: #7a3434;
  border: 1px solid #d98a7c;
  border-radius: 0.4rem;
  cursor: pointer;
}
:is(input, select, button):focus-visible {
  outline: 3px solid #fff1a8;
  outline-offset: 1px;
}
</style>
