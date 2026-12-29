<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { DriverRaceResult } from '@/types/f1';
import { useChampionship } from '@/composables/useChampionship';
import { TEAM_REGISTRY } from '@/services/f1-registry';
import { fetchDriverSeasonResults } from '@/services/jolpica.service';
import NationalityFlag from '@/components/ui/NationalityFlag.vue';
import EmptySeasonState from '@/components/ui/EmptySeasonState.vue';

const route = useRoute();
const { season, drivers } = useChampionship();

const results = ref<DriverRaceResult[]>([]);
const loadingResults = ref(false);

const driver = computed(() =>
  drivers.value.find((d) => d.driverId === String(route.params.driverId)),
);

const teamMeta = computed(() => (driver.value ? TEAM_REGISTRY[driver.value.teamSlug] : null));

const heroStyle = computed(() => {
  if (!teamMeta.value) return {};
  return {
    background: `linear-gradient(105deg, ${teamMeta.value.gradientStart} 0%, ${teamMeta.value.gradientEnd} 100%)`,
    borderColor: `${teamMeta.value.color}66`,
  };
});

async function loadResults(driverId: string) {
  loadingResults.value = true;
  try {
    results.value = await fetchDriverSeasonResults(driverId);
  } catch {
    results.value = [];
  } finally {
    loadingResults.value = false;
  }
}

watch(
  () => route.params.driverId,
  (id) => {
    if (typeof id === 'string' && id) {
      loadResults(id);
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="detail-page container">
    <RouterLink to="/pilotos" class="back-link">&lt; TODOS LOS PILOTOS</RouterLink>

    <div v-if="!driver || !teamMeta" class="loading-shell">Cargando ficha del piloto...</div>

    <template v-else>
      <section class="hero" :style="heroStyle">
        <div class="speed-streaks"></div>

        <div class="hero__left">
          <div class="hero__given">{{ driver.givenName }}</div>
          <h1 class="hero__family">{{ driver.familyName.toUpperCase() }}</h1>

          <div class="hero__meta">
            <NationalityFlag :code="driver.countryCode" :size="20" />
            <span>{{ driver.nationality }}</span>
            <span>{{ driver.teamName }}</span>
            <strong>#{{ driver.permanentNumber }}</strong>
          </div>

          <img
            :src="teamMeta.carUrl"
            :alt="`Monoplaza 2026 ${driver.teamName}`"
            class="hero__car"
          />
        </div>

        <div class="hero__right">
          <span class="hero__big-num">{{ driver.permanentNumber }}</span>
          <img
            v-if="driver.headshotUrl"
            :src="driver.headshotUrl"
            :alt="`${driver.givenName} ${driver.familyName}`"
            class="hero__portrait"
          />
        </div>
      </section>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-card__label">POSICIÓN ACTUAL</span>
          <strong class="kpi-card__val" :style="{ color: teamMeta.color }">{{ driver.position }}°</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-card__label">PUNTOS {{ season }}</span>
          <strong class="kpi-card__val">{{ driver.points }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-card__label">VICTORIAS</span>
          <strong class="kpi-card__val">{{ driver.wins }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-card__label">CARRERAS DISPUTADAS</span>
          <strong class="kpi-card__val">{{ results.length }}</strong>
        </div>
      </section>

      <section class="bio-card">
        <h2 class="sub-title">FICHA DEL PILOTO</h2>
        <div class="bio-grid">
          <div>
            <span class="bio-label">NOMBRE COMPLETO</span>
            <strong>{{ driver.givenName }} {{ driver.familyName }}</strong>
          </div>
          <div>
            <span class="bio-label">ESCUDERÍA</span>
            <strong :style="{ color: teamMeta.color }">{{ driver.teamName }}</strong>
          </div>
          <div>
            <span class="bio-label">NACIMIENTO</span>
            <strong>{{ driver.dateOfBirth }}</strong>
          </div>
          <div>
            <span class="bio-label">CÓDIGO / DORSAL</span>
            <strong>{{ driver.code }} #{{ driver.permanentNumber }}</strong>
          </div>
        </div>
      </section>

      <section class="results-section">
        <h2 class="sub-title">RESULTADOS EN LA TEMPORADA {{ season }}</h2>

        <div v-if="loadingResults" class="loading-shell">Cargando historial de carreras...</div>

        <EmptySeasonState
          v-else-if="results.length === 0"
          badge="TEMPORADA SIN INICIAR — RONDA 0"
          title="Todavía no hay resultados registrados"
          description="Cuando se dispute la primera carrera de la temporada, acá vas a ver el puesto final, puntos sumados y victorias de cada Gran Premio."
        />

        <div v-else class="results-grid">
          <article
            v-for="r in results"
            :key="r.round"
            class="race-chip"
            :class="{ 'race-chip--win': r.position === 1 }"
            :style="r.position === 1 ? { borderColor: `${teamMeta.color}80` } : undefined"
          >
            <div>
              <span
                class="race-chip__round"
                :style="r.position === 1 ? { color: teamMeta.color } : undefined"
              >
                R{{ String(r.round).padStart(2, '0') }} {{ r.country.toUpperCase() }}
              </span>
              <strong class="race-chip__circuit">{{ r.locality }}</strong>
            </div>
            <span
              class="race-chip__pos"
              :style="
                r.position === 1
                  ? { background: teamMeta.color, color: '#050505' }
                  : undefined
              "
            >
              {{ r.position ? `P${r.position}` : r.positionText }}
            </span>
          </article>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.detail-page {
  padding-block: 1.5rem 3rem;
}

.back-link {
  display: inline-block;
  color: rgba(255, 255, 255, 0.72);
  text-decoration: none;
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 1px;
  margin-bottom: 1rem;
}

.back-link:hover {
  color: #ffffff;
}

.hero {
  position: relative;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  overflow: hidden;
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  align-items: end;
  padding: 2rem 2.25rem 0 2.25rem;
  min-height: 360px;
  margin-bottom: 1.5rem;
}

.hero__left {
  position: relative;
  z-index: 2;
  padding-bottom: 1.25rem;
}

.hero__given {
  font-family: var(--font-brush);
  font-size: 2.8rem;
  line-height: 1;
  color: #ffffff;
}

.hero__family {
  font-size: clamp(2.2rem, 4vw, 3.6rem);
  font-weight: 900;
  line-height: 0.95;
  letter-spacing: 1px;
  margin-bottom: 0.75rem;
}

.hero__meta {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 0.9rem;
  font-weight: 700;
  margin-bottom: 1.15rem;
}

.hero__car {
  width: 100%;
  max-width: 540px;
  object-fit: contain;
  display: block;
  filter: drop-shadow(0 14px 18px rgba(0, 0, 0, 0.55));
}

.hero__right {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
  height: 350px;
  overflow: hidden;
}

.hero__big-num {
  position: absolute;
  right: 16px;
  top: 4px;
  font-size: 11.5rem;
  font-weight: 900;
  color: transparent;
  -webkit-text-stroke: 2px rgba(5, 5, 5, 0.34);
  line-height: 1;
  pointer-events: none;
}

.hero__portrait {
  height: 680px;
  width: auto;
  object-fit: contain;
  object-position: top center;
  margin-top: 10px;
  position: relative;
  z-index: 2;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.kpi-card {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.05rem 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kpi-card__label {
  font-size: 0.72rem;
  font-weight: 800;
  color: var(--color-ink-muted);
  letter-spacing: 0.9px;
}

.kpi-card__val {
  font-size: 2rem;
  font-weight: 900;
  line-height: 1.05;
}

.bio-card {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 1.25rem 1.4rem;
  margin-bottom: 1.75rem;
}

.sub-title {
  font-size: 1.15rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.9px;
  color: var(--color-accent);
  margin-bottom: 1rem;
}

.bio-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  font-size: 0.92rem;
}

.bio-label {
  display: block;
  font-size: 0.68rem;
  font-weight: 800;
  color: var(--color-ink-muted);
  letter-spacing: 0.8px;
  margin-bottom: 4px;
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.75rem;
}

.race-chip {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 0.7rem 0.8rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.race-chip__round {
  display: block;
  font-size: 0.66rem;
  font-weight: 800;
  color: var(--color-ink-muted);
}

.race-chip__circuit {
  font-size: 0.84rem;
  font-weight: 800;
}

.race-chip__pos {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  font-size: 0.78rem;
  font-weight: 900;
  padding: 3px 8px;
  border-radius: 4px;
  flex-shrink: 0;
}

@media (max-width: 1120px) {
  .results-grid {
    grid-template-columns: repeat(4, 1fr);
  }
  .hero {
    min-height: 310px;
    padding: 1.5rem 1.75rem 0 1.75rem;
  }
  .hero__portrait {
    height: 290px;
  }
}

@media (max-width: 720px) {
  .hero {
    grid-template-columns: 1fr;
    padding: 1.25rem 1rem 1rem 1rem;
    min-height: auto;
  }
  .hero__right {
    display: none;
  }
  .hero__given {
    font-size: 2rem;
  }
  .kpi-grid,
  .bio-grid,
  .results-grid {
    grid-template-columns: 1fr 1fr;
    gap: 0.65rem;
  }
}
</style>
