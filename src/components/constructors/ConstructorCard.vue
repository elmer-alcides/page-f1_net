<script setup lang="ts">
import { computed } from 'vue';
import type { ConstructorStanding } from '@/types/f1';
import TeamEmblem from '@/components/ui/TeamEmblem.vue';
import NationalityFlag from '@/components/ui/NationalityFlag.vue';

const props = defineProps<{
  constructorItem: ConstructorStanding;
}>();

const primaryDrivers = computed(() => props.constructorItem.drivers.slice(0, 2));
const reserveDrivers = computed(() => props.constructorItem.drivers.slice(2));

const gradientStyle = computed(() => ({
  background: `linear-gradient(105deg, ${props.constructorItem.meta.gradientStart} 0%, ${props.constructorItem.meta.gradientEnd} 100%)`,
}));
</script>

<template>
  <article
    class="constructor-card"
    :class="{ 'constructor-card--leader': constructorItem.position === 1 }"
  >
    <div class="constructor-card__stage" :style="gradientStyle">
      <div class="speed-streaks"></div>

      <div class="constructor-card__top">
        <div>
          <span
            class="constructor-card__pos"
            :class="{ 'constructor-card__pos--leader': constructorItem.position === 1 }"
          >
            P{{ constructorItem.position }} &nbsp; {{ constructorItem.points }} PT
          </span>
          <h3 class="constructor-card__name">{{ constructorItem.name }}</h3>
          <div class="constructor-card__origin">
            <NationalityFlag :code="constructorItem.meta.countryCode" :size="16" />
            <span>{{ constructorItem.meta.country }}</span>
          </div>
        </div>

        <span v-if="constructorItem.wins > 0" class="constructor-card__wins">
          {{ constructorItem.wins }} {{ constructorItem.wins === 1 ? 'VICTORIA' : 'VICTORIAS' }}
        </span>
      </div>

      <div class="constructor-card__emblem">
        <TeamEmblem :team-slug="constructorItem.teamSlug" size="hero" />
      </div>

      <img
        :src="constructorItem.meta.carUrl"
        :alt="`Monoplaza 2026 ${constructorItem.name}`"
        class="constructor-card__car"
        loading="lazy"
      />
    </div>

    <div
      class="constructor-card__drivers"
      :style="{ borderTopColor: constructorItem.meta.color }"
    >
      <RouterLink
        v-for="driver in primaryDrivers"
        :key="driver.driverId"
        :to="{ path: `/pilotos/${driver.driverId}`, query: { from: 'constructores' } }"
        class="constructor-card__driver-link"
      >
        <span>
          <span class="driver-num">#{{ driver.permanentNumber }}</span>
          {{ driver.givenName }}
          <strong :style="{ color: constructorItem.meta.color }">
            {{ driver.familyName.toUpperCase() }}
          </strong>
        </span>
        <span class="driver-pts">{{ driver.points }} PT</span>
      </RouterLink>
    </div>

    <div v-if="reserveDrivers.length > 0" class="constructor-card__reserves">
      <span class="reserves-label">SUPLENTES</span>
      <div class="reserves-list">
        <RouterLink
          v-for="driver in reserveDrivers"
          :key="driver.driverId"
          :to="{ path: `/pilotos/${driver.driverId}`, query: { from: 'constructores' } }"
          class="reserve-chip"
        >
          <span>#{{ driver.permanentNumber }} {{ driver.familyName.toUpperCase() }}</span>
          <strong :style="{ color: constructorItem.meta.color }">{{ driver.points }} PT</strong>
        </RouterLink>
      </div>
    </div>
  </article>
</template>

<style scoped>
.constructor-card {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  background-clip: padding-box;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.constructor-card--leader {
  border-color: #2b313d;
}

.constructor-card__stage {
  position: relative;
  min-height: 215px;
  padding: 1.1rem 1.25rem 0.9rem 1.25rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}

.constructor-card__top {
  position: relative;
  z-index: 3;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.constructor-card__pos {
  display: inline-block;
  background: rgba(5, 5, 5, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #ffffff;
  font-size: 0.74rem;
  font-weight: 900;
  padding: 2px 9px;
  border-radius: 4px;
}

.constructor-card__pos--leader {
  background: #050505;
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.constructor-card__name {
  font-size: 1.5rem;
  font-weight: 900;
  text-transform: uppercase;
  line-height: 1.05;
  margin-top: 6px;
}

.constructor-card__origin {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 4px;
}

.constructor-card__wins {
  background: rgba(5, 5, 5, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 900;
  letter-spacing: 0.8px;
  padding: 3px 9px;
  border-radius: 4px;
  white-space: nowrap;
}

.constructor-card__emblem {
  position: absolute;
  right: 22px;
  top: 52%;
  transform: translateY(-50%);
  z-index: 1;
  pointer-events: none;
}

.constructor-card__car {
  width: 72%;
  max-width: 390px;
  object-fit: contain;
  position: relative;
  z-index: 2;
  margin-top: 0.7rem;
  filter: drop-shadow(0 10px 14px rgba(0, 0, 0, 0.55));
}

.constructor-card__drivers {
  border-top: 3px solid var(--color-accent);
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.constructor-card__driver-link {
  padding: 0.72rem 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  font-weight: 800;
  text-decoration: none;
  border-right: 1px solid var(--color-border-subtle);
  transition: background 0.15s ease;
}

.constructor-card__driver-link:last-child {
  border-right: none;
}

.constructor-card__driver-link:hover {
  background: rgba(255, 255, 255, 0.04);
}

.driver-num {
  color: rgba(255, 255, 255, 0.55);
  margin-right: 4px;
}

.driver-pts {
  color: rgba(255, 255, 255, 0.9);
  white-space: nowrap;
}

.constructor-card__reserves {
  border-top: 1px solid var(--color-border-subtle);
  padding: 0.5rem 1rem;
  background: rgba(255, 255, 255, 0.02);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.reserves-label {
  font-size: 0.65rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.45);
  letter-spacing: 0.9px;
}

.reserves-list {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.reserve-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  background: rgba(255, 255, 255, 0.05);
  padding: 2px 8px;
  border-radius: 4px;
}

.reserve-chip:hover {
  background: rgba(255, 255, 255, 0.1);
}

@media (max-width: 640px) {
  .constructor-card__stage {
    min-height: 175px;
    padding: 0.9rem 1rem;
  }
  .constructor-card__name {
    font-size: 1.22rem;
  }
  .constructor-card__car {
    width: 78%;
  }
  .constructor-card__drivers {
    grid-template-columns: 1fr;
  }
  .constructor-card__driver-link {
    border-right: none;
    border-bottom: 1px solid var(--color-border-subtle);
    padding: 0.62rem 0.9rem;
  }
  .constructor-card__driver-link:last-child {
    border-bottom: none;
  }
}
</style>
