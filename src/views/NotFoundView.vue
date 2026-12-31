<script setup lang="ts">
// Standalone full-screen neutral F1 404 view
</script>

<template>
  <section class="not-found">
    <div class="not-found__inner container">
      <RouterLink to="/" class="not-found__brand" aria-label="F1.Net Inicio">
        F1<span class="not-found__brand-dot">.</span>NET
      </RouterLink>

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
    </div>
  </section>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-block: 2rem;
  background:
    radial-gradient(circle at 68% 48%, rgba(225, 6, 0, 0.12) 0%, rgba(5, 5, 5, 0) 52%),
    linear-gradient(rgba(255, 255, 255, 0.022) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.022) 1px, transparent 1px),
    #050505;
  background-size: 100% 100%, 34px 34px, 34px 34px, 100% 100%;
}

.not-found__inner {
  width: 100%;
  max-width: 920px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.5rem;
}

.not-found__brand {
  font-size: 1.75rem;
  font-weight: 900;
  font-style: italic;
  letter-spacing: 1px;
  text-decoration: none;
  color: #ffffff;
  line-height: 1;
}

.not-found__brand-dot {
  color: var(--color-live);
}

.not-found__card {
  width: 100%;
  background:
    radial-gradient(circle at 75% 50%, rgba(225, 6, 0, 0.14) 0%, rgba(11, 13, 17, 0) 58%),
    var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 3.25rem 3.5rem;
  display: grid;
  grid-template-columns: 1fr 270px;
  align-items: center;
  gap: 2.5rem;
}

.not-found__copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.1rem;
}

.not-found__head {
  display: flex;
  align-items: baseline;
  gap: 0.9rem;
  flex-wrap: wrap;
}

.not-found__code {
  font-size: clamp(3.8rem, 7.5vw, 5.5rem);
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
  font-size: 1rem;
  font-weight: 600;
}

.not-found__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  background: var(--color-live);
  color: #ffffff;
  font-size: 0.82rem;
  font-weight: 900;
  letter-spacing: 1px;
  padding: 0.72rem 1.75rem;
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
  max-width: 260px;
}

@media (max-width: 720px) {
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
