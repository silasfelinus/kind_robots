<template>
  <section
    class="border bg-base-100"
    :class="tone === 'accent' ? 'border-accent' : 'border-primary'"
  >
    <component
      :is="sub ? 'h3' : 'h2'"
      class="px-2 py-1 text-sm font-bold"
      :class="
        tone === 'accent'
          ? 'bg-accent text-accent-content'
          : 'bg-primary text-primary-content'
      "
    >
      {{ title }}
    </component>
    <div class="p-2 text-xs">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ title: string; tone?: 'primary' | 'accent'; sub?: boolean }>(),
  { tone: 'primary', sub: false },
)
</script>
