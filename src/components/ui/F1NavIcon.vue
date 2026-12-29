<script setup lang="ts">
defineProps<{
  name: 'resumen' | 'pilotos' | 'constructores' | 'calendario';
  active?: boolean;
}>();
</script>

<template>
  <!-- Resumen: Velocímetro / Arco aerodinámico de telemetría -->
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
    <path
      d="M4.2 17.8A9 9 0 1 1 19.8 17.8"
      stroke="currentColor"
      stroke-width="2.1"
      stroke-linecap="round"
    />
    <path
      d="M7.6 17.5A5.2 5.2 0 0 1 16.4 17.5"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      opacity="0.45"
    />
    <path
      d="M12 15.2L17.4 9.6"
      stroke="currentColor"
      stroke-width="2.3"
      stroke-linecap="round"
    />
    <circle cx="12" cy="15.5" r="2.1" fill="currentColor" />
  </svg>

  <!-- Pilotos: Casco aerodinámico de Fórmula 1 con visera curva -->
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
      d="M4 14.5C4 8.8 7.8 5 13 5C17.4 5 20.5 7.7 20.5 11.4C20.5 13.4 19.4 15.2 17.8 16.3L16 17.5C14.8 18.3 13.4 18.8 11.8 18.8H6.5C5 18.8 4 17.4 4 15.8V14.5Z"
      stroke="currentColor"
      stroke-width="2.1"
      stroke-linejoin="round"
    />
    <path
      d="M11.6 10.2C14.4 9.7 17.8 9.8 20.1 10.9C19.8 12.8 18.6 14 16.4 14.4L12.4 14.8C11.1 14.9 10.4 14.1 10.4 12.8C10.4 11.5 10.8 10.4 11.6 10.2Z"
      :fill="active ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linejoin="round"
    />
    <path d="M5.2 15.6H9.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
  </svg>

  <!-- Equipos / Constructores: Perfil aerodinámico de monoplaza F1 -->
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
      d="M2.5 13.5L4.5 9.8H7.2L8.6 12.2H12.4L14.2 10.6C15.5 10.6 17.4 11.5 19.8 12.6L21.8 13.4V15.4H19.4"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path d="M8.8 15.4H14.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    <circle
      cx="6.4"
      cy="15.6"
      r="2.4"
      :fill="active ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="2"
    />
    <circle
      cx="17.2"
      cy="15.6"
      r="2.4"
      :fill="active ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="2"
    />
    <path d="M10.4 12.1C11.4 9.8 13.2 9.2 14.8 10.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
  </svg>

  <!-- Calendario: Trazado curvo de circuito GP con línea de meta -->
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
      d="M5.5 18.2C3.6 18.2 3 16 4.4 14.6L9.4 9.8C10.9 8.4 10.1 5.6 12.4 5.2C14.7 4.8 16.5 6.4 15.6 8.6L14.5 11.2C13.8 12.8 15.2 14.2 16.9 13.5L18.4 12.9C20.2 12.2 21.3 14.5 19.8 16L17.6 18.2C16.5 19.2 14.8 19.2 13.2 18.2H5.5Z"
      stroke="currentColor"
      stroke-width="2.1"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path d="M6.8 15.8L9.2 18.2" stroke="var(--color-accent)" stroke-width="2.3" stroke-linecap="round" />
  </svg>
</template>

<style scoped>
.f1-icon {
  display: block;
  transition: transform 0.16s ease, color 0.16s ease;
}

.f1-icon--active {
  transform: translateY(-1px);
}
</style>
