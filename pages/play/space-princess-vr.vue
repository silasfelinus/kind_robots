<template>
  <main class="kr-surface" data-testid="space-princess-vr-preview">
    <div
      class="kr-scroll focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
      role="region"
      aria-label="Space Princess VR preview and Pinkwake studies"
      tabindex="0"
    >
      <div class="mx-auto w-full max-w-7xl space-y-12 px-4 pt-4 pb-12 sm:px-8">
        <header
          class="grid gap-6 overflow-hidden rounded-2xl border border-base-300 bg-base-200 p-5 sm:p-8 lg:grid-cols-2 lg:items-center"
        >
          <div>
            <span class="badge badge-info badge-sm font-bold"
              >In development</span
            >
            <h1 class="mt-3 text-4xl font-black tracking-tight sm:text-6xl">
              Space Princess VR
            </h1>
            <p class="my-4 max-w-xl text-base leading-relaxed">
              Take the captain's chair. A giant curved viewport opens onto outer
              space ahead. Look over your shoulder and the bridge opens up
              behind you, with the crew at their stations and the ship in view.
            </p>
            <p class="mb-5 max-w-xl text-sm leading-relaxed">
              A seated, on-rails shooter for Holodeck, with controller aiming
              and giant creature encounters. The artwork below explores the
              look; the VR game is not playable yet.
            </p>
            <nav
              class="flex flex-wrap gap-3"
              aria-label="Space Princess preview"
            >
              <a
                class="btn btn-neutral focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                href="#style-studies"
                >Browse Pinkwake styles</a
              >
              <a
                class="btn btn-outline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                href="/play/rainbow-bullet-hell-space-princess"
                data-testid="space-princess-original"
                >Play the original browser game</a
              >
              <NuxtLink
                v-if="user.isAdmin"
                to="/admin/rainbow-bullet-hell-space-princess"
                class="btn btn-outline"
              >
                Admin checkpoint review
              </NuxtLink>
            </nav>
          </div>
          <figure>
            <img
              :src="artPath(concepts[0][0])"
              :alt="concepts[0][3]"
              width="760"
              height="760"
              fetchpriority="high"
              class="aspect-[3/2] w-full rounded-2xl border border-base-300 object-cover object-center"
            />
            <figcaption class="mt-2 text-sm">
              Pinkwake Estuary flight study · Stickerbomb Supernova
            </figcaption>
          </figure>
        </header>
        <section
          id="style-studies"
          class="scroll-mt-4"
          aria-labelledby="style-studies-heading"
        >
          <h2 id="style-studies-heading" class="text-3xl font-bold">
            Pinkwake Estuary: {{ concepts.length }} style studies
          </h2>
          <p class="mt-2 mb-5 max-w-2xl text-sm leading-relaxed">
            This public sample contains one subject: the Pinkwake flight path.
            Scroll to see all {{ concepts.length }} treatments. Open an image to
            see the full study. These are concept tests, not final game
            screenshots.
          </p>
          <ul
            class="grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-3"
            role="list"
          >
            <li v-for="[slug, title, checkpoint, alt] in concepts" :key="slug">
              <a
                :href="artPath(slug)"
                class="block overflow-hidden rounded-2xl border border-base-300 bg-base-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                :aria-label="`Open full ${title} concept, ${checkpoint}`"
                data-testid="space-princess-concept"
              >
                <img
                  :src="artPath(slug)"
                  :alt="alt"
                  width="760"
                  height="760"
                  loading="lazy"
                  decoding="async"
                  class="aspect-square w-full object-cover"
                />
                <div class="space-y-1 p-4">
                  <h3 class="text-lg font-bold">{{ title }}</h3>
                  <p class="text-sm">{{ checkpoint }}</p>
                </div>
              </a>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
const user = useUserStore()

const concepts = [
  [
    'stickerbomb-supernova',
    'Stickerbomb Supernova',
    'Krea 2 Turbo',
    'Sticker-like coral arches and rainbow rails over dark water',
  ],
  [
    'intergalactic-fashion-doll',
    'Intergalactic Fashion Doll',
    'Krea 2 Turbo',
    'Rounded pink toy-like towers across a dark bay',
  ],
  [
    'technicolor-sublime',
    'Technicolor Sublime',
    'Krea 2 Turbo',
    'A rainbow sea creature arcs over a distant planet',
  ],
  [
    'living-sketchbook',
    'Living Sketchbook',
    'Krea 2 Turbo',
    'Textured pink arches frame a hand-drawn flight path',
  ],
  [
    'bubblegum-metaphysics',
    'Bubblegum Metaphysics',
    'Krea 2 Turbo',
    'Iridescent bubbles and ribbons over coral-colored bridges',
  ],
  [
    'cosmic-saturday-morning',
    'Cosmic Saturday Morning',
    'Arthemy Western Art 3.0',
    'Bold cel-shaded towers under a pale violet sky',
  ],
  [
    'hologram-heaven',
    'Hologram Heaven',
    'iVision Illustration 1.0',
    'A pink moon and bright cyan water below angular ships',
  ],
  [
    'magical-girl-supernova',
    'Magical Girl Supernova',
    'IllustriJ 2.1',
    'A pink starfighter above a painterly coral canyon',
  ],
  [
    'plasticine-planets',
    'Plasticine Planets',
    'DreamShaper XL 2.1 Turbo',
    'Sculpted pink rock formations over turquoise water',
  ],
  [
    'blacklight-kingdom',
    'Blacklight Kingdom',
    'Dusk Mix XL Illustration 1.5',
    'Glowing cyan towers silhouetted against an enormous pink moon',
  ],
  [
    'sticker-galaxy',
    'Sticker Galaxy',
    'Cartoon Arcadia SDXL SD1 v2',
    'Floating pink harbor structures under a rose-colored planet',
  ],
  [
    'arcade-hypercolor',
    'Arcade Hypercolor',
    'Nova Comic XL 2.0',
    'Neon coral and reflective columns beneath a bright moon',
  ],
] as const
const artPath = (slug: string) => `/space-princess-vr/concepts/${slug}.webp`

useSeoMeta({
  title: 'Space Princess VR | Kind Robots',
  description:
    'See original checkpoint studies for a seated Holodeck space shooter. Play the original Rainbow Bullet Hell Space Princess in your browser today.',
  ogImage: artPath(concepts[0][0]),
})
</script>
