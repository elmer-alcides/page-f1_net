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
  <img
    :src="meta.logoUrl"
    :alt="meta.displayName"
    class="team-emblem"
    :class="[`team-emblem--${size}`, `team-emblem--${meta.logoScaleClass ?? 'standard'}`]"
    loading="lazy"
  />
</template>

<style scoped>
.team-emblem {
  object-fit: contain;
  display: block;
  flex-shrink: 0;
}

.team-emblem--xs {
  width: 24px;
  height: 18px;
  padding: 1px;
}

.team-emblem--xs.team-emblem--wide {
  width: 34px;
  height: 18px;
}

.team-emblem--sm {
  width: 28px;
  height: 20px;
}

.team-emblem--sm.team-emblem--wide {
  width: 38px;
  height: 20px;
}

.team-emblem--hero {
  width: 132px;
  height: 104px;
  opacity: 0.92;
}

.team-emblem--hero.team-emblem--wide {
  width: 158px;
  height: 92px;
}

.team-emblem--hero.team-emblem--tall {
  width: 112px;
  height: 118px;
}

@media (max-width: 1024px) {
  .team-emblem--hero {
    width: 108px;
    height: 86px;
  }
  .team-emblem--hero.team-emblem--wide {
    width: 128px;
    height: 76px;
  }
}

@media (max-width: 640px) {
  .team-emblem--hero {
    width: 84px;
    height: 66px;
  }
  .team-emblem--hero.team-emblem--wide {
    width: 100px;
    height: 58px;
  }
}
</style>
