<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from '@/components/layout/AppHeader.vue';
import NewsBanner from '@/components/layout/NewsBanner.vue';
import AppFooter from '@/components/layout/AppFooter.vue';
import { useChampionship } from '@/composables/useChampionship';
import { useSeasonTheme } from '@/composables/useSeasonTheme';

const route = useRoute();
const { loadChampionshipData } = useChampionship();
const { setNeutralMode } = useSeasonTheme();

onMounted(() => {
  loadChampionshipData();
});

watch(
  () => [route.path, route.name],
  ([path, name]) => {
    setNeutralMode(path === '/en-vivo' || name === 'not-found');
  },
  { immediate: true },
);
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--bare': route.name === 'not-found' }">
    <AppHeader v-if="route.name !== 'not-found'" />
    <NewsBanner v-if="route.path !== '/en-vivo' && route.name !== 'not-found'" />
    <main class="app-main">
      <RouterView />
    </main>
    <AppFooter v-if="route.name !== 'not-found'" />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-main {
  flex: 1;
}

@media (max-width: 720px) {
  .app-shell:not(.app-shell--bare) {
    padding-bottom: 64px;
  }
}
</style>
