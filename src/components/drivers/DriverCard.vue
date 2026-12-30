<script setup lang="ts">
import { computed } from 'vue';
import type { DriverStanding } from '@/types/f1';
import { TEAM_REGISTRY } from '@/services/f1-registry';
import { activeTransitionDriverId } from '@/router';
import NationalityFlag from '@/components/ui/NationalityFlag.vue';

const props = withDefaults(
  defineProps<{
    driver: DriverStanding;
    variant?: 'grid' | 'podium' | 'podium-leader';
    eager?: boolean;
  }>(),
  { variant: 'grid', eager: false },
);

const teamMeta = computed(() => TEAM_REGISTRY[props.driver.teamSlug]);
const gradientStyle = computed(() => ({
  background: `linear-gradient(105deg, ${teamMeta.value.gradientStart} 0%, ${teamMeta.value.gradientEnd} 100%)`,
}));
</script>

<template>
  <RouterLink
    :to="`/pilotos/${driver.driverId}`"
    class="driver-card"
    :class="[`driver-card--${variant}`, { 'driver-card--leader': driver.position === 1 }]"
    @pointerdown="activeTransitionDriverId = driver.driverId"
    @click="activeTransitionDriverId = driver.driverId"
  >
    <div
      class="driver-card__visual"
      :style="{
        ...gradientStyle,
        viewTransitionName:
          activeTransitionDriverId === driver.driverId ? 'f1-driver-hero' : undefined,
      }"
    >
      <div class="speed-streaks"></div>

      <span
        class="driver-card__badge"
        :class="{ 'driver-card__badge--leader': driver.position === 1 }"
      >
        P{{ driver.position }} &nbsp; {{ driver.points }} PT
      </span>

      <span class="driver-card__number">{{ driver.permanentNumber }}</span>

      <!-- Official 2026 car tucked on bottom-left behind the driver portrait -->
      <img
        v-if="variant === 'grid'"
        :src="teamMeta.carUrl"
        :alt="`Monoplaza ${driver.teamName}`"
        class="driver-card__car"
        :loading="eager ? 'eager' : 'lazy'"
        :fetchpriority="eager ? 'high' : 'auto'"
        :decoding="eager ? 'sync' : 'async'"
      />

      <div
        v-if="driver.headshotUrl"
        class="driver-card__portrait-slot"
        :style="{
          viewTransitionName:
            activeTransitionDriverId === driver.driverId ? 'f1-driver-portrait' : undefined,
        }"
      >
        <img
          :src="driver.headshotUrl"
          :alt="`${driver.givenName} ${driver.familyName}`"
          class="driver-card__photo"
          :loading="eager ? 'eager' : 'lazy'"
          :fetchpriority="eager ? 'high' : 'auto'"
          :decoding="eager ? 'sync' : 'async'"
        />
      </div>
      <div v-else class="driver-card__fallback">{{ driver.code }}</div>
    </div>

    <div class="driver-card__body" :style="{ borderTopColor: teamMeta.color }">
      <div class="driver-card__info">
        <span class="driver-card__fullname">
          <span class="driver-card__given">{{ driver.givenName }}</span>
          <strong class="driver-card__family" :style="{ color: teamMeta.color }">
            {{ driver.familyName }}
          </strong>
        </span>
        <span class="driver-card__team">
          {{ driver.teamName }}
        </span>
      </div>
      <NationalityFlag :code="driver.countryCode" :size="22" />
    </div>
  </RouterLink>
</template>

<style scoped>
.driver-card {
  display: flex;
  flex-direction: column;
  text-decoration: none;
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  background-clip: padding-box;
  border-radius: 10px;
  overflow: hidden;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.driver-card:hover {
  transform: translateY(-4px);
  border-color: #323947;
}

.driver-card--leader {
  border-color: #2b313d;
}

.driver-card__visual {
  position: relative;
  height: 196px;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  padding: 0 0.5rem;
  overflow: hidden;
}

.driver-card--podium .driver-card__visual {
  height: 215px;
}

.driver-card--podium-leader .driver-card__visual {
  height: 255px;
}

.driver-card__badge {
  position: absolute;
  top: 12px;
  left: 12px;
  background: rgba(5, 5, 5, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #ffffff;
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 0.6px;
  padding: 3px 9px;
  border-radius: 4px;
  z-index: 4;
}

.driver-card__badge--leader {
  background: #050505;
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.driver-card__number {
  position: absolute;
  left: 14px;
  top: 46px;
  font-size: 2.8rem;
  font-weight: 900;
  line-height: 1;
  color: rgba(255, 255, 255, 0.16);
  z-index: 1;
  pointer-events: none;
}

.driver-card__car {
  position: absolute;
  left: -14px;
  bottom: 4px;
  width: 68%;
  max-width: 215px;
  object-fit: contain;
  z-index: 2;
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.55));
  pointer-events: none;
}

.driver-card__portrait-slot {
  position: absolute;
  right: 4px;
  top: 8px;
  bottom: 0;
  width: 58%;
  overflow: hidden;
  z-index: 3;
  pointer-events: none;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.driver-card__photo {
  width: 100%;
  height: 230%;
  object-fit: contain;
  object-position: top center;
  pointer-events: none;
}

.driver-card--podium .driver-card__portrait-slot,
.driver-card--podium-leader .driver-card__portrait-slot {
  width: 66%;
  right: 8px;
  top: 10px;
}

.driver-card--podium .driver-card__photo,
.driver-card--podium-leader .driver-card__photo {
  height: 215%;
}

.driver-card__fallback {
  font-size: 2.5rem;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.3);
  padding: 1rem;
  z-index: 3;
}

.driver-card__body {
  padding: 0.85rem 1rem;
  border-top: 3px solid var(--color-accent);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.driver-card__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.driver-card__fullname {
  display: flex;
  align-items: baseline;
  gap: 5px;
  flex-wrap: wrap;
  line-height: 1.1;
}

.driver-card__given {
  font-size: 0.9rem;
  font-weight: 800;
  color: #ffffff;
  text-transform: uppercase;
}

.driver-card__family {
  font-size: 1.02rem;
  font-weight: 900;
  text-transform: uppercase;
  line-height: 1.1;
}

.driver-card__team {
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--color-ink-muted);
  margin-top: 3px;
}

@media (max-width: 640px) {
  .driver-card__visual {
    height: 180px;
  }
  .driver-card__badge {
    top: 10px;
    left: 10px;
    font-size: 0.72rem;
    padding: 3px 8px;
  }
  .driver-card__number {
    top: 42px;
    font-size: 2.4rem;
  }
  .driver-card__car {
    width: 64%;
    max-width: 225px;
    left: -10px;
  }
  .driver-card__photo {
    width: 52%;
    right: 6px;
  }
  .driver-card__body {
    padding: 0.8rem 0.95rem;
  }
}
</style>
