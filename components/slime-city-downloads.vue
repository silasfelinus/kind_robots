<template>
  <section
    class="scd"
    aria-labelledby="scd-heading"
    data-testid="slime-downloads"
  >
    <div class="scd-sky" aria-hidden="true">
      <SlimeCityArtwork
        class="scd-backdrop"
        :image-id="slimeArtId('ui', 'title-splash')"
        alt="Slime City skyline"
        compact
      />
    </div>

    <header class="scd-marquee">
      <img
        class="scd-medallion"
        src="/slime-city/icons/icon-192.png"
        alt=""
        width="96"
        height="96"
      />
      <div>
        <p class="scd-flicker">TAKE THE CITY WITH YOU</p>
        <h2 id="scd-heading" class="scd-title">GET THE APP</h2>
        <p class="scd-copy">
          Same account, same save, same Meat on every device. Sign in and pick
          up where you left off.
        </p>
      </div>
    </header>

    <div class="scd-signs">
      <article
        v-for="item in ordered"
        :key="item.platform"
        class="scd-sign"
        :class="[`is-${item.platform}`, { mine: item.platform === platform }]"
        :data-testid="`slime-download-${item.platform}`"
      >
        <p v-if="item.platform === platform" class="scd-yours">THIS DEVICE</p>
        <Icon :name="icons[item.platform]" class="scd-glyph" />
        <h3>{{ item.title }}</h3>
        <template v-if="item.asset">
          <a
            v-if="links[item.platform]"
            class="scd-grab"
            :href="links[item.platform]!.url"
            rel="noopener"
            download
            :data-testid="`slime-download-${item.platform}-link`"
          >
            DOWNLOAD
            <small>{{ links[item.platform]!.detail }}</small>
          </a>
          <p v-else class="scd-wait" role="status">
            {{
              status === 'loading'
                ? 'Checking the latest build…'
                : 'Not out on the street yet. Check back soon.'
            }}
          </p>
        </template>
        <ol class="scd-steps">
          <li v-for="step in item.steps" :key="step">{{ step }}</li>
        </ol>
      </article>
    </div>

    <p class="scd-foot">
      Early-access builds, not in the app stores yet. You can always play right
      here in the browser.
    </p>
  </section>
</template>

<script setup lang="ts">
import { slimeArtId } from '@/utils/slimeCity/artManifest'
import {
  SLIME_CITY_DOWNLOAD_API,
  SLIME_CITY_DOWNLOADS,
  detectSlimeCityPlatform,
  formatDownloadSize,
  safeDownloadUrl,
  type SlimeCityPlatform,
  type SlimeCityReleaseAsset,
} from '@/utils/slimeCity/appDownloads'

const icons: Record<Exclude<SlimeCityPlatform, 'other'>, string> = {
  android: 'mdi:android',
  windows: 'mdi:microsoft-windows',
  ios: 'mdi:apple',
}

const platform = ref<SlimeCityPlatform>('other')
const status = ref<'loading' | 'ready' | 'missing'>('loading')
const assets = ref<SlimeCityReleaseAsset[]>([])

const ordered = computed(() =>
  [...SLIME_CITY_DOWNLOADS].sort(
    (a, b) =>
      Number(b.platform === platform.value) -
      Number(a.platform === platform.value),
  ),
)

const links = computed(() => {
  const found: Partial<
    Record<SlimeCityPlatform, { url: string; detail: string }>
  > = {}
  for (const item of SLIME_CITY_DOWNLOADS) {
    const asset = assets.value.find((a) => a.name === item.asset)
    const url = safeDownloadUrl(asset?.browser_download_url)
    if (!asset || !url) continue
    const date = new Date(asset.updated_at)
    const built = Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    found[item.platform] = {
      url,
      detail: [formatDownloadSize(asset.size), built && `built ${built}`]
        .filter(Boolean)
        .join(' · '),
    }
  }
  return found
})

onMounted(async () => {
  platform.value = detectSlimeCityPlatform(
    navigator.userAgent,
    navigator.maxTouchPoints,
  )
  try {
    const response = await fetch(SLIME_CITY_DOWNLOAD_API, {
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!response.ok) throw new Error(String(response.status))
    const release = (await response.json()) as {
      assets?: SlimeCityReleaseAsset[]
    }
    assets.value = Array.isArray(release.assets) ? release.assets : []
    status.value = 'ready'
  } catch {
    status.value = 'missing'
  }
})
</script>

<style scoped>
.scd {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: clamp(0.7rem, 2cqw, 1.2rem);
  overflow: hidden;
  border-radius: 1rem;
  padding: clamp(0.8rem, 2.4cqw, 1.6rem) clamp(0.7rem, 2.4cqw, 1.6rem);
  color: #e8e0ef;
  background: #0c0812;
}
.scd-sky {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
}
.scd-backdrop {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.4;
  filter: saturate(1.2);
}
.scd-sky::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 50% 0%, rgb(255 79 200 / 0.18), transparent 60%),
    linear-gradient(180deg, rgb(12 8 18 / 0.35), rgb(12 8 18 / 0.92) 70%);
}
.scd-marquee {
  display: flex;
  align-items: center;
  gap: clamp(0.7rem, 2cqw, 1.2rem);
}
.scd-medallion {
  flex: none;
  width: clamp(4rem, 12cqw, 6rem);
  height: auto;
  border-radius: 1.4rem;
  border: 3px solid #b6ff5a;
  box-shadow:
    0 0 22px rgb(182 255 90 / 0.5),
    0 6px 0 #3c5e14;
  transform: rotate(-4deg);
}
.scd-flicker {
  font-weight: 900;
  font-size: 0.75rem;
  letter-spacing: 0.35em;
  color: #ff4fc8;
  text-shadow: 0 0 12px #ff4fc8;
  animation: scd-flicker 2.8s infinite;
}
.scd-title {
  font-size: clamp(1.9rem, 6cqw, 3.4rem);
  line-height: 0.95;
  font-weight: 950;
  color: #b6ff5a;
  text-shadow:
    0 0 18px rgb(182 255 90 / 0.55),
    3px 3px 0 #2a0f33;
}
.scd-copy {
  max-width: 34rem;
  margin-top: 0.35rem;
  font-size: 0.9rem;
  color: #e8e0ef;
}
.scd-signs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16.5rem), 1fr));
  gap: clamp(0.7rem, 2cqw, 1.1rem);
  align-items: start;
}
.scd-sign {
  --neon: #4fd8ff;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.55rem;
  padding: 1.1rem 1rem 1rem;
  text-align: center;
  border-radius: 1.4rem;
  border: 3px solid var(--neon);
  background: rgb(24 18 30 / 0.9);
  box-shadow:
    0 0 20px color-mix(in srgb, var(--neon) 45%, transparent),
    inset 0 0 18px color-mix(in srgb, var(--neon) 22%, transparent);
}
.scd-sign:nth-child(2) {
  transform: rotate(0.8deg);
}
.scd-sign:nth-child(3) {
  transform: rotate(-0.8deg);
}
.scd-sign.is-android {
  --neon: #b6ff5a;
}
.scd-sign.is-windows {
  --neon: #4fd8ff;
}
.scd-sign.is-ios {
  --neon: #ff4fc8;
}
.scd-sign.mine {
  box-shadow:
    0 0 34px color-mix(in srgb, var(--neon) 70%, transparent),
    inset 0 0 22px color-mix(in srgb, var(--neon) 30%, transparent);
}
.scd-yours {
  position: absolute;
  top: -0.8rem;
  padding: 0.1rem 0.7rem;
  border-radius: 999px;
  background: var(--neon);
  color: #18121e;
  font-size: 0.68rem;
  font-weight: 950;
  letter-spacing: 0.2em;
}
.scd-glyph {
  width: 2.6rem;
  height: 2.6rem;
  color: var(--neon);
  filter: drop-shadow(0 0 8px var(--neon));
}
.scd-sign h3 {
  font-size: 1.05rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #fff;
}
.scd-grab {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 3rem;
  justify-content: center;
  padding: 0.45rem 1.6rem;
  border-radius: 999px;
  font-weight: 950;
  font-size: 1.05rem;
  letter-spacing: 0.08em;
  color: #18121e;
  background: var(--neon);
  box-shadow: 0 4px 0 color-mix(in srgb, var(--neon) 45%, #000);
  text-decoration: none;
}
.scd-grab:active {
  transform: translateY(2px);
  box-shadow: 0 2px 0 color-mix(in srgb, var(--neon) 45%, #000);
}
.scd-grab:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}
.scd-grab small {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0;
}
.scd-wait {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--neon);
}
.scd-steps {
  margin: 0;
  padding-left: 1.2rem;
  list-style: decimal;
  text-align: left;
  font-size: 0.84rem;
  color: #e8e0ef;
}
.scd-steps li + li {
  margin-top: 0.25rem;
}
.scd-foot {
  font-size: 0.8rem;
  color: #b9adc6;
}
@keyframes scd-flicker {
  0%,
  90%,
  100% {
    opacity: 1;
  }
  93%,
  96% {
    opacity: 0.35;
  }
}
@media (prefers-reduced-motion: reduce) {
  .scd-flicker {
    animation: none;
  }
}
</style>
