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
  <span
    class="emblem-box"
    :class="[
      `emblem-box--${size}`,
      `emblem-box--${meta.logoScaleClass ?? 'standard'}`,
      `emblem-box--team-${teamSlug}`,
    ]"
  >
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

/* Optically balanced table emblems (clear presence for every team) */
.emblem-box--xs {
  width: 30px;
  height: 20px;
}

.emblem-box--xs.emblem-box--wide {
  width: 42px;
  height: 20px;
}

.emblem-box--xs.emblem-box--team-astonmartin {
  width: 48px;
  height: 20px;
}

/* GP card footer & prominent badge emblems */
.emblem-box--sm {
  width: 34px;
  height: 24px;
}

.emblem-box--sm.emblem-box--wide {
  width: 48px;
  height: 24px;
}

.emblem-box--sm.emblem-box--team-astonmartin {
  width: 56px;
  height: 24px;
}

/* Hero emblems on Constructores cards */
.emblem-box--hero {
  width: 136px;
  height: 104px;
  opacity: 0.94;
}

.emblem-box--hero.emblem-box--wide {
  width: 164px;
  height: 88px;
}

.emblem-box--hero.emblem-box--team-astonmartin {
  width: 184px;
  height: 76px;
}

.emblem-box--hero.emblem-box--tall {
  width: 108px;
  height: 114px;
}

@media (max-width: 1024px) {
  .emblem-box--hero {
    width: 110px;
    height: 84px;
  }
  .emblem-box--hero.emblem-box--wide {
    width: 132px;
    height: 72px;
  }
}

@media (max-width: 640px) {
  .emblem-box--hero {
    width: 86px;
    height: 66px;
  }
  .emblem-box--hero.emblem-box--wide {
    width: 106px;
    height: 58px;
  }
}
</style>
