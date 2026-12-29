<script setup lang="ts">
import { useChampionship } from '@/composables/useChampionship';
import ConstructorCard from '@/components/constructors/ConstructorCard.vue';
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue';

const { season, constructors, loading } = useChampionship();
</script>

<template>
  <div class="constructors-page container">
    <div class="page-head">
      <div>
        <span class="section-kicker">CAMPEONATO DE CONSTRUCTORES {{ season }}</span>
        <h1 class="section-title">TODAS LAS ESCUDERÍAS</h1>
      </div>
      <span class="page-count">{{ constructors.length }} ESCUDERÍAS</span>
    </div>

    <div v-if="loading" class="constructors-grid">
      <SkeletonBlock v-for="n in 6" :key="n" height="265px" radius="10px" />
    </div>
    <div v-else class="constructors-grid f1-stagger">
      <ConstructorCard
        v-for="item in constructors"
        :key="item.constructorId"
        :constructor-item="item"
      />
    </div>
  </div>
</template>

<style scoped>
.constructors-page {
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

.constructors-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
}

@media (max-width: 780px) {
  .constructors-page {
    padding-block: 1.25rem 2rem;
  }
  .constructors-grid {
    grid-template-columns: 1fr;
    gap: 0.9rem;
  }
}
</style>
