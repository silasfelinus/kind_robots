<template>
  <section class="kr-surface desk-page" data-testid="abode-desk-page">
    <div class="desk-hero">
      <img
        src="/bespoke-abode/items/kawaii-bunny-armchair.webp"
        alt=""
        class="desk-hero-art"
      />
      <div>
        <p class="desk-kicker">Bespoke Abode</p>
        <h2 class="desk-title">Request Desk</h2>
        <p class="desk-lead">
          Ask for new pieces, room styles and features. Every request becomes a
          task for the Conductor workers and lands on the roadmap or in the art
          queue.
        </p>
      </div>
    </div>
    <abode-request-desk />
  </section>
</template>

<style scoped>
.desk-page {
  display: grid;
  gap: 1.2rem;
  max-width: 52rem;
  margin: 0 auto;
  padding: 1.2rem;
  border-radius: 1.4rem;
  background: linear-gradient(160deg, #2a1c3c, #160e22);
  color: #fff7ee;
}
.desk-hero {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.desk-hero-art {
  width: 5.5rem;
  height: 5.5rem;
  object-fit: contain;
  filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.5));
}
.desk-kicker {
  margin: 0;
  font-size: calc(0.7rem * var(--abode-text, 1));
  letter-spacing: 0.24em;
  text-transform: uppercase;
  opacity: 0.7;
}
.desk-title {
  margin: 0.1rem 0;
  font-family: Georgia, serif;
  font-size: calc(1.8rem * var(--abode-text, 1));
}
.desk-lead {
  margin: 0;
  font-size: calc(0.85rem * var(--abode-text, 1));
  opacity: 0.85;
}
</style>
