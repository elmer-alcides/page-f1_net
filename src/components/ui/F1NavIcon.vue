<script setup lang="ts">
defineProps<{
  name: 'resumen' | 'pilotos' | 'constructores' | 'calendario';
  active?: boolean;
}>();
</script>

<template>
  <!-- Resumen: Velocímetro / Telemetría (Tabler Gauge) -->
  <svg
    v-if="name === 'resumen'"
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    class="f1-icon"
    :class="{ 'f1-icon--active': active }"
    aria-hidden="true"
  >
    <g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
      <path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0" />
      <path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0m2.41-1.41L16 8m-9 4a5 5 0 0 1 5-5" />
    </g>
  </svg>

  <!-- Pilotos: Casco oficial de carreras (MDI Racing Helmet) -->
  <svg
    v-else-if="name === 'pilotos'"
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    class="f1-icon"
    :class="{ 'f1-icon--active': active }"
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M2.2 11.2c-.2 2.4.5 4.4 2 6.2S7.7 20 10.1 20h10c.5 0 1-.2 1.4-.6s.6-.9.6-1.4v-.8c0-.6-.1-1.3-.2-2.2h-8.2c-1 0-1.8-.4-2.5-1.1s-1.1-1.6-1.1-2.5c0-1.6.7-2.7 2.2-3.3L17.1 6c-1.7-1.2-3.7-1.9-6-2c-2.2-.2-4.2.5-6 1.9S2.4 9 2.2 11.2m9.9.2c0 .4.2.8.5 1.1s.7.5 1.1.5h7.8c-.6-2.2-1.5-4-2.8-5.4l-5.6 2.3c-.7.2-1 .7-1 1.5"
    />
  </svg>

  <!-- Equipos: Auto de competición aerodinámico (MDI Car Sports) -->
  <svg
    v-else-if="name === 'constructores'"
    viewBox="0 0 24 24"
    width="24"
    height="22"
    fill="none"
    class="f1-icon"
    :class="{ 'f1-icon--active': active }"
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M12 8.5H7L4 11H3c-1.11 0-2 .89-2 2v3h2.17c.43 1.2 1.56 2 2.83 2s2.4-.8 2.82-2h6.35c.43 1.2 1.56 2 2.83 2s2.4-.8 2.82-2H23v-1c0-1.11-1.03-1.47-2-2zM5.25 12l2.25-2h4l4 2zM6 13.5A1.5 1.5 0 0 1 7.5 15A1.5 1.5 0 0 1 6 16.5A1.5 1.5 0 0 1 4.5 15A1.5 1.5 0 0 1 6 13.5m12 0a1.5 1.5 0 0 1 1.5 1.5a1.5 1.5 0 0 1-1.5 1.5a1.5 1.5 0 0 1-1.5-1.5a1.5 1.5 0 0 1 1.5-1.5"
    />
  </svg>

  <!-- Calendario: Trazado de circuito GP con grilla de salida (MDI Track) -->
  <svg
    v-else
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    class="f1-icon"
    :class="{ 'f1-icon--active': active }"
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M22 5.5A3.5 3.5 0 0 0 18.5 2A3.5 3.5 0 0 0 15 5.5V6a3 3 0 0 1-3 3c-2 0-3-3-6-3a4 4 0 0 0-4 4v1h2v-1a2 2 0 0 1 2-2c.86 0 1.42.45 2.32 1.24A5.58 5.58 0 0 0 12 11a5 5 0 0 0 5-5v-.5A1.5 1.5 0 0 1 18.5 4A1.5 1.5 0 0 1 20 5.5c-.14.85-.42 1.68-.83 2.44C18.5 9.2 18.11 10.58 18 12c.09 1.37.5 2.71 1.21 3.89c.39.65.66 1.36.79 2.11a2 2 0 0 1-2 2a2 2 0 0 1-2-2a3.75 3.75 0 0 0-3.75-3.75A3.75 3.75 0 0 0 8.5 18v.5A1.5 1.5 0 0 1 7 20a3 3 0 0 1-3-3v-2h2v-2H0v2h2v2a5 5 0 0 0 5 5a3.5 3.5 0 0 0 3.5-3.5V18a1.75 1.75 0 0 1 1.75-1.75A1.75 1.75 0 0 1 14 18a4 4 0 0 0 4 4a4 4 0 0 0 4-4c0-2-2-4-2-6s2-4.5 2-6.5"
    />
  </svg>
</template>

<style scoped>
.f1-icon {
  display: block;
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), color 0.18s ease;
}

.f1-icon--active {
  transform: translateY(-1px) scale(1.06);
}
</style>
