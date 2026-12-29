<script setup lang="ts">
import { computed } from 'vue';
import type { CalendarRace } from '@/types/f1';
import { TEAM_REGISTRY } from '@/services/f1-registry';
import TeamEmblem from '@/components/ui/TeamEmblem.vue';
import NationalityFlag from '@/components/ui/NationalityFlag.vue';

const props = defineProps<{
  race: CalendarRace;
}>();

const stageStyle = computed(() => {
  if (props.race.status === 'completed' && props.race.winner) {
    const meta = TEAM_REGISTRY[props.race.winner.teamSlug];
    return {
      background: `linear-gradient(105deg, ${meta.gradientStart} 0%, ${meta.gradientEnd} 100%)`,
    };
  }
  if (props.race.status === 'next') {
    return {
      background: 'linear-gradient(105deg, #072622 0%, #16564E 100%)',
    };
  }
  return {
    background: 'linear-gradient(105deg, #11141B 0%, #1D222D 100%)',
  };
});

const accentBarColor = computed(() => {
  if (props.race.status === 'completed' && props.race.winner) {
    return props.race.winner.teamColor;
  }
  if (props.race.status === 'next') {
    return 'var(--color-accent)';
  }
  return 'rgba(255, 255, 255, 0.22)';
});

const formattedDate = computed(() => {
  const d = new Date(`${props.race.date}T12:00:00Z`);
  return d
    .toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
    .replace('.', '')
    .toUpperCase();
});
</script>

<template>
  <article class="gp-card" :class="`gp-card--${race.status}`">
    <div class="gp-card__stage" :style="stageStyle">
      <div class="speed-streaks"></div>

      <span class="gp-card__round">
        RONDA {{ String(race.round).padStart(2, '0') }}
        <template v-if="race.status === 'next'"> PRÓXIMA</template>
      </span>
      <span class="gp-card__date">{{ formattedDate }}</span>

      <img
        :src="race.circuitImageUrl"
        :alt="race.circuitName"
        class="gp-card__track"
        :class="{
          'gp-card__track--invert': race.invertCircuit,
          'gp-card__track--upcoming': race.status === 'upcoming',
        }"
        width="121"
        height="85"
        decoding="async"
      />
    </div>

    <div class="gp-card__body" :style="{ borderTopColor: accentBarColor }">
      <div class="gp-card__title-row">
        <NationalityFlag :code="race.countryCode" :size="20" />
        <h3 class="gp-card__name">{{ race.raceName }}</h3>
      </div>
      <p class="gp-card__circuit">{{ race.circuitName }} — {{ race.locality }}</p>

      <div class="gp-card__footer">
        <template v-if="race.status === 'completed' && race.winner">
          <span class="gp-card__winner">
            GANADOR
            <strong :style="{ color: race.winner.teamColor }">
              {{ race.winner.familyName.toUpperCase() }}
            </strong>
          </span>
          <TeamEmblem :team-slug="race.winner.teamSlug" size="sm" />
        </template>

        <template v-else-if="race.status === 'next'">
          <span class="gp-card__next-label">PRÓXIMA CARRERA</span>
          <span class="gp-card__next-date">{{ formattedDate }}</span>
        </template>

        <template v-else>
          <span class="gp-card__upcoming-label">POR DISPUTAR</span>
          <span class="gp-card__upcoming-label">SIN GANADOR</span>
        </template>
      </div>
    </div>
  </article>
</template>

<style scoped>
.gp-card {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  background-clip: padding-box;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.gp-card--next {
  border-color: #2c3340;
}

.gp-card__stage {
  position: relative;
  height: 175px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  overflow: hidden;
}

.gp-card__round {
  position: absolute;
  top: 10px;
  left: 10px;
  background: rgba(5, 5, 5, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #ffffff;
  font-size: 0.68rem;
  font-weight: 900;
  letter-spacing: 0.8px;
  padding: 2px 8px;
  border-radius: 4px;
  z-index: 2;
}

.gp-card--next .gp-card__round {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: #050505;
}

.gp-card__date {
  position: absolute;
  top: 10px;
  right: 12px;
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 0.8px;
  z-index: 2;
}

.gp-card__track {
  height: 138px;
  max-width: 84%;
  object-fit: contain;
  position: relative;
  z-index: 2;
  filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.45));
}

.gp-card__track--invert {
  filter: invert(1) brightness(1.6) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.45));
}

.gp-card__track--upcoming {
  opacity: 0.82;
}

.gp-card__body {
  padding: 0.9rem 1rem;
  border-top: 3px solid rgba(255, 255, 255, 0.2);
  display: flex;
  flex-direction: column;
  flex: 1;
}

.gp-card__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.gp-card__name {
  font-size: 1.02rem;
  font-weight: 900;
  text-transform: uppercase;
  line-height: 1.15;
}

.gp-card__circuit {
  font-size: 0.78rem;
  color: var(--color-ink-muted);
  margin-top: 4px;
  margin-bottom: 0.8rem;
}

.gp-card__footer {
  margin-top: auto;
  border-top: 1px solid var(--color-border-subtle);
  padding-top: 0.6rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 0.6px;
}

.gp-card__winner {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: rgba(255, 255, 255, 0.72);
}

.gp-card__next-label,
.gp-card__next-date {
  color: var(--color-accent);
}

.gp-card__upcoming-label {
  color: rgba(255, 255, 255, 0.5);
  font-weight: 800;
}

@media (max-width: 640px) {
  .gp-card__stage {
    height: 140px;
  }
  .gp-card__track {
    height: 106px;
  }
}
</style>
