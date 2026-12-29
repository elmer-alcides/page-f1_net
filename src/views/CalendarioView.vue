<script setup lang="ts">
import { useChampionship } from '@/composables/useChampionship';
import GrandPrixCard from '@/components/calendar/GrandPrixCard.vue';
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue';

const { season, calendar, nextRace, completedRacesCount, loading } = useChampionship();
</script>

<template>
  <div class="calendar-page container">
    <div class="page-head">
      <div>
        <span class="section-kicker">TEMPORADA {{ season }}</span>
        <h1 class="section-title">CALENDARIO DE GRANDES PREMIOS</h1>
      </div>
      <span class="page-count">{{ completedRacesCount }} / {{ calendar.length }} RONDAS</span>
    </div>

    <template v-if="loading">
      <SkeletonBlock height="180px" radius="12px" style="margin-bottom: 1.75rem" />
      <div class="calendar-grid f1-stagger">
        <SkeletonBlock v-for="n in 6" :key="n" height="285px" radius="10px" />
      </div>
    </template>

    <template v-else>
      <section v-if="nextRace" class="next-hero">
        <div>
          <span class="next-hero__badge">
            {{ nextRace.status === 'completed' ? 'ÚLTIMA CARRERA' : 'PRÓXIMA CARRERA' }}
            &nbsp; RONDA {{ String(nextRace.round).padStart(2, '0') }}
          </span>
          <h2 class="next-hero__title">{{ nextRace.raceName }}</h2>
          <p class="next-hero__meta">
            {{ nextRace.circuitName }} — {{ nextRace.locality }} &nbsp; {{ nextRace.date }}
          </p>
        </div>

        <div class="next-hero__track-wrap">
          <img
            :src="nextRace.circuitImageUrl"
            :alt="nextRace.circuitName"
            class="next-hero__track"
            :class="{ 'next-hero__track--invert': nextRace.invertCircuit }"
          />
        </div>
      </section>

      <div class="calendar-grid f1-stagger">
        <GrandPrixCard v-for="race in calendar" :key="race.round" :race="race" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.calendar-page {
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

.next-hero {
  background: linear-gradient(105deg, #072622 0%, #103a35 58%, #1c5e56 100%);
  border: 1px solid var(--color-border);
  background-clip: padding-box;
  border-radius: 12px;
  padding: 1.5rem 1.85rem;
  display: grid;
  grid-template-columns: 1.3fr 0.7fr;
  align-items: center;
  gap: 1.5rem;
  margin-bottom: 1.75rem;
}

.next-hero__badge {
  display: inline-block;
  background: var(--color-accent);
  color: #050505;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.9px;
  padding: 3px 10px;
  border-radius: 4px;
  margin-bottom: 8px;
}

.next-hero__title {
  font-size: clamp(1.35rem, 2.5vw, 2rem);
  font-weight: 900;
  text-transform: uppercase;
  line-height: 1.05;
}

.next-hero__meta {
  font-size: 0.92rem;
  color: rgba(255, 255, 255, 0.82);
  font-weight: 600;
  margin-top: 6px;
}

.next-hero__track-wrap {
  display: flex;
  justify-content: flex-end;
}

.next-hero__track {
  height: 132px;
  max-width: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.5));
}

.next-hero__track--invert {
  filter: invert(1) brightness(1.6) drop-shadow(0 8px 16px rgba(0, 0, 0, 0.5));
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.2rem;
}

@media (max-width: 1120px) {
  .calendar-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
  }
}

@media (max-width: 680px) {
  .calendar-page {
    padding-block: 1.25rem 2rem;
  }
  .next-hero {
    grid-template-columns: 1fr;
    padding: 1.15rem;
  }
  .next-hero__track-wrap {
    justify-content: center;
  }
  .next-hero__track {
    height: 105px;
  }
  .calendar-grid {
    grid-template-columns: 1fr;
    gap: 0.85rem;
  }
}
</style>
