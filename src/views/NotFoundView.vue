<script setup lang="ts">
// Neutral F1 404 view — uses fixed F1 red (--color-live), independent of team leader accent
</script>

<template>
  <section class="not-found container">
    <div class="not-found__card">
      <div class="not-found__copy">
        <div class="not-found__head">
          <h1 class="not-found__code" aria-label="Error 404">
            4<span class="not-found__zero">0</span>4
          </h1>
          <span class="not-found__badge">FUERA DE PISTA</span>
        </div>

        <p class="not-found__desc">Esta página no existe en F1.Net.</p>

        <RouterLink to="/" class="not-found__cta">VOLVER AL INICIO</RouterLink>
      </div>

      <div class="not-found__visual" aria-hidden="true">
        <svg viewBox="0 0 240 150" class="not-found__svg">
          <path
            d="M 16 126 C 44 120, 62 78, 94 62 C 126 46, 162 52, 184 86 C 198 108, 212 114, 226 110"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            stroke-width="18"
            stroke-linecap="round"
          />
          <path
            d="M 16 126 C 44 120, 62 78, 94 62 C 126 46, 162 52, 184 86 C 198 108, 212 114, 226 110"
            fill="none"
            stroke="#E2E6EE"
            stroke-width="3"
            stroke-linecap="round"
          />
          <path
            d="M 88 67 C 106 56, 128 54, 145 60"
            fill="none"
            stroke="#E10600"
            stroke-width="3.5"
            stroke-dasharray="6 5"
            stroke-linecap="round"
          />
          <path
            d="M 98 59 Q 116 34 146 26"
            fill="none"
            stroke="#E10600"
            stroke-width="2"
            stroke-dasharray="4 4"
          />
          <circle cx="150" cy="25" r="10" fill="none" stroke="#E10600" stroke-width="1.5" opacity="0.5" />
          <circle cx="150" cy="25" r="5" fill="#E10600" stroke="#050505" stroke-width="1.6" />
        </svg>
      </div>
    </div>
  </section>
</template>

<style scoped>
.not-found {
  padding-block: 4rem;
}

.not-found__card {
  background:
    radial-gradient(circle at 75% 50%, rgba(225, 6, 0, 0.14) 0%, rgba(11, 13, 17, 0) 58%),
    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    var(--color-bg-panel);
  background-size: 100% 100%, 28px 28px, 28px 28px, 100% 100%;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 3rem 3.25rem;
  display: grid;
  grid-template-columns: 1fr 260px;
  align-items: center;
  gap: 2.5rem;
}

.not-found__copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
}

.not-found__head {
  display: flex;
  align-items: baseline;
  gap: 0.9rem;
  flex-wrap: wrap;
}

.not-found__code {
  font-size: clamp(3.6rem, 7vw, 5.2rem);
  font-weight: 900;
  font-style: italic;
  line-height: 0.92;
  letter-spacing: -1px;
  color: #ffffff;
}

.not-found__zero {
  color: var(--color-live);
}

.not-found__badge {
  background: rgba(225, 6, 0, 0.16);
  border: 1px solid rgba(225, 6, 0, 0.58);
  color: #ff6b6b;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 1px;
  padding: 0.25rem 0.6rem;
  border-radius: 4px;
}

.not-found__desc {
  color: var(--color-ink-muted);
  font-size: 0.98rem;
  font-weight: 600;
}

.not-found__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  background: var(--color-live);
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 900;
  letter-spacing: 1px;
  padding: 0.68rem 1.65rem;
  clip-path: polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%);
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.not-found__cta:hover {
  transform: translateY(-1px);
  opacity: 0.92;
}

.not-found__visual {
  display: flex;
  align-items: center;
  justify-content: center;
}

.not-found__svg {
  width: 100%;
  max-width: 245px;
}

@media (max-width: 720px) {
  .not-found {
    padding-block: 2rem;
  }
  .not-found__card {
    grid-template-columns: 1fr;
    padding: 2rem 1.5rem;
    gap: 1.5rem;
  }
  .not-found__visual {
    justify-content: flex-start;
  }
}
</style>
