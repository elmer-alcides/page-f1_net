<script setup lang="ts">
import { useChampionship } from '@/composables/useChampionship';
import DriverCard from '@/components/drivers/DriverCard.vue';
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue';

const { season, drivers, loading } = useChampionship();
</script>

<template>
  <div class="pilotos-page container">
    <div class="page-head">
      <div>
        <span class="section-kicker">PARRILLA OFICIAL {{ season }}</span>
        <h1 class="section-title">TODOS LOS PILOTOS</h1>
      </div>
      <span class="page-count">{{ drivers.length }} PILOTOS</span>
    </div>

    <div v-if="loading" class="drivers-grid">
      <SkeletonBlock v-for="n in 8" :key="n" height="265px" radius="10px" />
    </div>
    <div v-else class="drivers-grid f1-stagger">
      <DriverCard
        v-for="(driver, idx) in drivers"
        :key="driver.driverId"
        :driver="driver"
        :eager="idx < 4"
      />
    </div>
  </div>
</template>

<style scoped>
.pilotos-page {
  padding-block: 2rem 3rem;
}

.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 1.5rem;
  gap: 1rem;
}

.page-count {
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--color-ink-muted);
  letter-spacing: 1px;
}

.drivers-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.2rem;
}

@media (max-width: 1120px) {
  .drivers-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;
  }
}

@media (max-width: 680px) {
  .pilotos-page {
    padding-block: 1.25rem 2rem;
  }
  .drivers-grid {
    grid-template-columns: 1fr;
    gap: 0.9rem;
  }
}
</style>
