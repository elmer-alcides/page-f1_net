<script setup lang="ts">
import { useChampionship } from '@/composables/useChampionship';

const { season, leaderDriver, leaderConstructor, nextRace } = useChampionship();
</script>

<template>
  <div class="news-banner" role="region" aria-label="Novedades de temporada">
    <div class="news-banner__inner container">
      <div class="news-banner__items">
        <div v-if="nextRace" class="news-banner__item">
          <span class="news-banner__tag">PRÓXIMA</span>
          <span class="news-banner__text">
            {{
              nextRace.raceName.toLowerCase().includes(nextRace.locality.toLowerCase())
                ? nextRace.raceName
                : `${nextRace.raceName} — ${nextRace.locality}`
            }}
          </span>
        </div>

        <div v-if="leaderDriver" class="news-banner__item news-banner__item--desktop">
          <span class="news-banner__tag">LÍDER</span>
          <span>{{ leaderDriver.givenName }} {{ leaderDriver.familyName }} {{ leaderDriver.points }} PT</span>
        </div>

        <div v-if="leaderConstructor" class="news-banner__item news-banner__item--wide">
          <span class="news-banner__tag">ESCUDERÍA</span>
          <span>{{ leaderConstructor.name }} {{ leaderConstructor.points }} PT</span>
        </div>
      </div>

      <span class="news-banner__season">TEMPORADA {{ season }}</span>
    </div>
  </div>
</template>

<style scoped>
.news-banner {
  background: var(--color-accent);
  color: var(--color-ink-inverse);
  font-weight: 900;
  text-transform: uppercase;
  font-size: 0.8rem;
  letter-spacing: 0.7px;
}

.news-banner__inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-block: 0.52rem;
  gap: 1rem;
}

.news-banner__items {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  overflow: hidden;
}

.news-banner__item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  min-width: 0;
}

.news-banner__text {
  overflow: hidden;
  text-overflow: ellipsis;
}

.news-banner__tag {
  background: var(--color-ink-inverse);
  color: var(--color-accent);
  font-size: 0.68rem;
  font-weight: 900;
  letter-spacing: 0.9px;
  padding: 2px 9px;
  clip-path: polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%);
}

.news-banner__season {
  font-size: 0.74rem;
  letter-spacing: 1px;
  white-space: nowrap;
}

@media (max-width: 1120px) {
  .news-banner__item--wide {
    display: none;
  }
}

@media (max-width: 720px) {
  .news-banner {
    font-size: 0.72rem;
  }
  .news-banner__item--desktop {
    display: none;
  }
}
</style>
