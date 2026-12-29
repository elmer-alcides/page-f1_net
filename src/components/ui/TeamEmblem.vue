<script setup lang="ts">
import { computed } from 'vue';
import type { TeamSlug } from '@/types/f1';
import { TEAM_REGISTRY } from '@/services/f1-registry';

const props = withDefaults(
  defineProps<{
    teamSlug: TeamSlug;
    size?: 'xs' | 'sm' | 'hero';
  }>(),
  { size: 'sm' },
);

const meta = computed(() => TEAM_REGISTRY[props.teamSlug]);
</script>

<template>
  <span class="emblem-box" :class="[`emblem-box--${size}`, `emblem-box--${meta.logoScaleClass ?? 'standard'}`]">
    <img
      :src="meta.logoUrl"
      :alt="meta.displayName"
      class="team-emblem"
      loading="lazy"
    />
  </span>
</template>

<style scoped>
.emblem-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.team-emblem {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  display: block;
}

/* Uniform optical bounding box for tables & badges */
.emblem-box--xs {
  width: 24px;
  height: 15px;
}

.emblem-box--sm {
  width: 28px;
  height: 18px;
}

/* Hero emblems on Constructores cards */
.emblem-box--hero {
  width: 132px;
  height: 104px;
  opacity: 0.92;
}

.emblem-box--hero.emblem-box--wide {
  width: 156px;
  height: 86px;
}

.emblem-box--hero.emblem-box--tall {
  width: 106px;
  height: 112px;
}

@media (max-width: 1024px) {
  .emblem-box--hero {
    width: 108px;
    height: 84px;
  }
  .emblem-box--hero.emblem-box--wide {
    width: 126px;
    height: 70px;
  }
}

@media (max-width: 640px) {
  .emblem-box--hero {
    width: 84px;
    height: 64px;
  }
  .emblem-box--hero.emblem-box--wide {
    width: 98px;
    height: 54px;
  }
}
</style>
