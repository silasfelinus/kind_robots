<!-- /components/conductor/voice-lab-page.vue -->
<template>
  <project-front-page class="kr-surface" slug="serendipity" :fallback="config">
    <template #interactive>
      <section class="flex flex-col gap-4 kr-panel-section">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Icon name="kind-icon:server" class="kr-icon-primary-5" />
            <h3 class="kr-text-eyebrow kr-text-dim-sm-70 tracking-wide">
              Relay status
            </h3>
          </div>
          <span
            class="flex items-center gap-1.5 rounded-xl border border-base-300 px-2.5 py-1 text-xs font-semibold"
          >
            <span
              class="size-2 rounded-full"
              :class="voice.connected ? 'bg-success' : 'bg-error'"
            />
            {{ voice.connected ? 'Relay connected' : 'Relay offline' }}
          </span>
        </div>
        <p class="kr-text-dim-sm-70">
          The Windows microphone app listens locally and routes commands through
          the authenticated Serendipity runtime. Open the admin view to connect.
          Echo devices are optional audio output only.
        </p>

        <NuxtLink
          to="/admin/serendipity"
          class="btn btn-ghost btn-sm w-fit gap-1.5 rounded-xl border border-base-300"
        >
          <Icon name="kind-icon:external-link" class="kr-icon-4" />
          Open the full Serendipity view
        </NuxtLink>
      </section>

      <section class="flex flex-col gap-3 kr-panel-section">
        <div class="flex items-center gap-2">
          <Icon name="kind-icon:book" class="kr-icon-primary-5" />
          <h3 class="kr-text-eyebrow kr-text-dim-sm-70 tracking-wide">
            What you can say
          </h3>
        </div>
        <div class="overflow-x-auto">
          <table class="table table-sm">
            <thead>
              <tr>
                <th>Domain</th>
                <th>Status</th>
                <th>Try saying</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="adapter in ADAPTERS" :key="adapter.domain">
                <td class="font-semibold">{{ adapter.domain }}</td>
                <td>
                  <span
                    class="kr-badge-sm rounded-lg"
                    :class="adapter.badgeClass"
                    >{{ adapter.status }}</span
                  >
                </td>
                <td class="text-base-content/70">
                  <code>{{ adapter.example }}</code>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </project-front-page>
</template>

<script setup lang="ts">
import type { ProjectFrontConfig } from '@/components/conductor/projectFront'
import { useSerendipityVoiceStore } from '@/stores/serendipityVoiceStore'

const voice = useSerendipityVoiceStore()
// Mirrors the "Adapter status" table in silasfelinus/serendipity-voice's README.
const ADAPTERS = [
  {
    domain: 'chat',
    status: 'stubbed',
    badgeClass: 'badge-ghost',
    example: 'Serendipity: ask AMI why my relay is cranky',
  },
  {
    domain: 'character',
    status: 'stubbed',
    badgeClass: 'badge-ghost',
    example: 'Serendipity: ask Dotti about the weather',
  },
  {
    domain: 'dream',
    status: 'public context / draft',
    badgeClass: 'badge-info',
    example: 'Serendipity: continue the Redwood Library dream',
  },
  {
    domain: 'art',
    status: 'draft-only',
    badgeClass: 'badge-info',
    example: 'Serendipity: generate art of a robot fox painting a portal',
  },
  {
    domain: 'music',
    status: 'Windows playback',
    badgeClass: 'badge-warning',
    example: 'Serendipity: play the rainy day coding playlist',
  },
  {
    domain: 'project',
    status: 'partly live',
    badgeClass: 'badge-info',
    example: 'Serendipity: draft a task for newsfeed to fix the feed sort',
  },
  {
    domain: 'control',
    status: 'live (local relay)',
    badgeClass: 'badge-success',
    example: 'Serendipity: turn butterflies on',
  },
] as const

const config: ProjectFrontConfig = {
  slug: 'serendipity',
  title: 'Voice Lab',
  icon: 'kind-icon:microphone',
  tagline: 'Kind Robots, out loud.',
  description:
    'Windows-first private voice interaction with optional Echo output.',
  launch: {
    label: 'Open Serendipity view',
    href: '/admin/serendipity',
    icon: 'kind-icon:microphone',
  },
  deliverables: {
    done: [
      'Windows microphone, wake phrase and local speech',
      'Relay status readout',
      'Private local transport and project read adapter',
      'Public Dream context and approved local music playback',
      'Private agent queue, confirmed work orders and reusable commands',
      'Shared native/browser microphone lease with on-device browser speech',
    ],
    next: [
      'Ferngrotto physical microphone and speaker verification',
      'Shared local text scheduler',
    ],
  },
}
</script>
