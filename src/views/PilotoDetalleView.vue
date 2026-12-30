<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ChevronLeft } from '@lucide/vue';
import type { DriverRaceResult } from '@/types/f1';
import { useChampionship } from '@/composables/useChampionship';
import { TEAM_REGISTRY, getCountryNameEs } from '@/services/f1-registry';
import { fetchDriverSeasonResults } from '@/services/jolpica.service';
import NationalityFlag from '@/components/ui/NationalityFlag.vue';
import EmptySeasonState from '@/components/ui/EmptySeasonState.vue';
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue';

const route = useRoute();
const { season, drivers, calendar } = useChampionship();

const results = ref<DriverRaceResult[]>([]);
const loadingResults = ref(false);

const driver = computed(() =>
  drivers.value.find((d) => d.driverId === String(route.params.driverId)),
);

const teamMeta = computed(() => (driver.value ? TEAM_REGISTRY[driver.value.teamSlug] : null));

const backTarget = computed(() => {
  const from = String(route.query.from || '');
  if (from === 'constructores') return { to: '/constructores', label: 'VOLVER A CONSTRUCTORES' };
  if (from === 'resumen') return { to: '/', label: 'VOLVER A RESUMEN' };
  return { to: '/pilotos', label: 'TODOS LOS PILOTOS' };
});

const heroStyle = computed(() => {
  if (!teamMeta.value) return {};
  return {
    background: `linear-gradient(105deg, ${teamMeta.value.gradientStart} 0%, ${teamMeta.value.gradientEnd} 100%)`,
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
    <RouterLink :to="backTarget.to" class="back-link">
      <ChevronLeft :size="16" />
      <span>{{ backTarget.label }}</span>
    </RouterLink>

    <div v-if="!driver || !teamMeta" class="detail-skeleton">
      <SkeletonBlock height="360px" radius="12px" />
      <div class="kpi-grid" style="margin-top: 1.25rem">
        <SkeletonBlock v-for="n in 4" :key="n" height="92px" radius="6px" />
      </div>
      <div class="detail-columns">
        <SkeletonBlock height="340px" radius="6px" />
        <SkeletonBlock height="340px" radius="6px" />
      </div>
    </div>

    <template v-else>
      <!-- HERO (fiel a F1.Net — Detalle de Piloto en Doop) -->
      <section
        class="hero"
        :style="{ ...heroStyle, viewTransitionName: 'f1-driver-hero' }"
      >
        <div class="speed-streaks"></div>

        <div class="hero__left">
          <div class="hero__stripes" aria-hidden="true"><span></span><span></span></div>
          <div class="hero__given">{{ driver.givenName }}</div>
          <h1 class="hero__family">{{ driver.familyName.toUpperCase() }}</h1>

          <div class="hero__meta">
            <NationalityFlag :code="driver.countryCode" :size="18" />
            <span>{{ getCountryNameEs(driver.nationality) }}</span>
            <span>{{ driver.teamName }}</span>
            <strong>#{{ driver.permanentNumber }}</strong>
          </div>

          <div class="hero__pill">
            <strong :style="{ color: teamMeta.color }">P{{ driver.position }}</strong>
            <span>{{ driver.points }} PTS</span>
            <span>{{ driver.wins }} {{ driver.wins === 1 ? 'VICTORIA' : 'VICTORIAS' }}</span>
          </div>

          <img
            :src="teamMeta.carUrl"
            :alt="`Monoplaza ${season} ${driver.teamName}`"
            class="hero__car"
            fetchpriority="high"
            decoding="sync"
          />
        </div>

        <div class="hero__right">
          <span class="hero__big-num">{{ driver.permanentNumber }}</span>
          <div
            v-if="driver.headshotUrl"
            class="hero__portrait-slot"
            :style="{ viewTransitionName: 'f1-driver-portrait' }"
          >
            <img
              :src="driver.headshotUrl"
              :alt="`${driver.givenName} ${driver.familyName}`"
              class="hero__portrait"
              fetchpriority="high"
              decoding="sync"
            />
          </div>
        </div>
      </section>

      <!-- 4 KPIs -->
      <section class="kpi-grid f1-stagger">
        <div class="kpi-card">
          <span class="kpi-card__label">POSICIÓN ACTUAL</span>
          <div class="kpi-card__row">
            <strong class="kpi-card__val">{{ driver.position }}°</strong>
            <span v-if="driver.position === 1" class="kpi-card__unit">LÍDER</span>
          </div>
        </div>
        <div class="kpi-card">
          <span class="kpi-card__label">PUNTOS {{ season }}</span>
          <div class="kpi-card__row">
            <strong class="kpi-card__val" :style="{ color: teamMeta.color }">{{ driver.points }}</strong>
            <span class="kpi-card__unit">PT</span>
          </div>
        </div>
        <div class="kpi-card">
          <span class="kpi-card__label">VICTORIAS</span>
          <div class="kpi-card__row">
            <strong class="kpi-card__val">{{ driver.wins }}</strong>
            <span class="kpi-card__unit">GP</span>
          </div>
        </div>
        <div class="kpi-card">
          <span class="kpi-card__label">CARRERAS DISPUTADAS</span>
          <div class="kpi-card__row">
            <SkeletonBlock v-if="loadingResults" width="46px" height="28px" radius="4px" />
            <strong v-else class="kpi-card__val">{{ results.length }}</strong>
            <span v-if="calendar.length > 0" class="kpi-card__unit">DE {{ calendar.length }}</span>
          </div>
        </div>
      </section>

      <!-- 2 COLUMNAS: FICHA DEL PILOTO (IZQ) + TABLA RESULTADOS (DER) -->
      <section class="detail-columns">
        <aside class="panel bio-panel">
          <div class="panel__head">
            <h2 class="panel__title" :style="{ color: teamMeta.color }">FICHA DEL PILOTO</h2>
          </div>
          <dl class="bio-list">
            <div class="bio-row">
              <dt>NOMBRE COMPLETO</dt>
              <dd>{{ driver.givenName }} {{ driver.familyName }}</dd>
            </div>
            <div class="bio-row">
              <dt>NACIONALIDAD</dt>
              <dd class="bio-flag">
                <NationalityFlag :code="driver.countryCode" :size="16" />
                <span>{{ getCountryNameEs(driver.nationality) }}</span>
              </dd>
            </div>
            <div class="bio-row">
              <dt>FECHA DE NACIMIENTO</dt>
              <dd>{{ driver.dateOfBirth }}</dd>
            </div>
            <div class="bio-row">
              <dt>CÓDIGO FIA</dt>
              <dd :style="{ color: teamMeta.color }">{{ driver.code }}</dd>
            </div>
            <div class="bio-row">
              <dt>ESCUDERÍA</dt>
              <dd :style="{ color: teamMeta.color }">{{ driver.teamName }}</dd>
            </div>
            <div class="bio-row">
              <dt>DORSAL PERMANENTE</dt>
              <dd>#{{ driver.permanentNumber }}</dd>
            </div>
          </dl>
        </aside>

        <section class="panel results-panel">
          <div class="panel__head">
            <h2 class="panel__title" :style="{ color: teamMeta.color }">
              RESULTADOS DE LA TEMPORADA {{ season }}
            </h2>
            <span class="panel__sub">PUESTO Y PUNTOS POR GP</span>
          </div>

          <div v-if="loadingResults" class="results-skeleton">
            <SkeletonBlock v-for="n in 7" :key="n" height="38px" radius="4px" />
          </div>

          <div v-else-if="results.length === 0" class="results-empty-wrap">
            <EmptySeasonState
              badge="TEMPORADA SIN INICIAR — RONDA 0"
              title="Todavía no hay resultados registrados"
              description="Cuando se dispute la primera carrera de la temporada, acá vas a ver el puesto final, puntos sumados y victorias de cada Gran Premio."
            />
          </div>

          <div v-else class="results-table">
            <div class="res-row res-row--head">
              <span>RONDA</span>
              <span>GRAN PREMIO</span>
              <span class="col-center">PUESTO</span>
              <span class="col-right">PUNTOS</span>
            </div>

            <div v-for="r in results" :key="r.round" class="res-row">
              <span class="res-round">R{{ String(r.round).padStart(2, '0') }}</span>
              <strong class="res-gp">{{ r.raceName.toUpperCase() }}</strong>
              <span class="col-center">
                <span
                  v-if="r.position === 1"
                  class="pos-pill pos-pill--win"
                  :style="{ background: teamMeta.color, color: '#050505' }"
                >
                  P1 GANÓ
                </span>
                <span v-else class="pos-pill">
                  {{ r.position ? `P${r.position}` : r.positionText }}
                </span>
              </span>
              <span
                class="col-right res-pts"
                :style="r.points > 0 ? { color: teamMeta.color } : undefined"
              >
                {{ r.points }} PT
              </span>
            </div>
          </div>
        </section>
      </section>
    </template>
  </div>
</template>

<style scoped>
.detail-page {
  padding-block: 1.5rem 3rem;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: rgba(255, 255, 255, 0.72);
  text-decoration: none;
  font-size: 0.78rem;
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
  border: 1px solid var(--color-border);
  background-clip: padding-box;
  overflow: hidden;
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  align-items: end;
  padding: 0 2.25rem;
  min-height: 365px;
  margin-bottom: 1.35rem;
}

.hero__left {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-bottom: 1.25rem;
}

.hero__stripes {
  display: inline-flex;
  gap: 5px;
  height: 38px;
  margin-bottom: 10px;
}

.hero__stripes span {
  width: 2.5px;
  height: 100%;
  background: rgba(255, 255, 255, 0.75);
}

.hero__given {
  font-family: var(--font-brush);
  font-size: 2.55rem;
  line-height: 0.95;
  color: #ffffff;
}

.hero__family {
  font-size: clamp(2.1rem, 3.8vw, 3.35rem);
  font-weight: 900;
  line-height: 0.98;
  letter-spacing: 1px;
  margin-bottom: 0.5rem;
}

.hero__meta {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 0.86rem;
  font-weight: 700;
  margin-bottom: 0.85rem;
}

.hero__pill {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  background: rgba(5, 5, 5, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 999px;
  padding: 5px 16px;
  font-size: 0.76rem;
  font-weight: 900;
  letter-spacing: 0.8px;
  margin-bottom: 1.15rem;
}

.hero__car {
  width: 100%;
  max-width: 520px;
  object-fit: contain;
  display: block;
  filter: drop-shadow(0 12px 16px rgba(0, 0, 0, 0.55));
}

.hero__right {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  height: 365px;
  overflow: hidden;
}

.hero__big-num {
  position: absolute;
  right: 12px;
  top: 26px;
  font-size: 12rem;
  font-weight: 900;
  color: transparent;
  -webkit-text-stroke: 2px rgba(5, 5, 5, 0.34);
  line-height: 1;
  pointer-events: none;
}

.hero__portrait-slot {
  position: relative;
  z-index: 2;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  overflow: hidden;
}

.hero__portrait {
  height: 700px;
  width: auto;
  object-fit: contain;
  object-position: top center;
  margin-top: 12px;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin-bottom: 1.35rem;
}

.kpi-card {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 1rem 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.kpi-card__label {
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--color-accent);
  letter-spacing: 1px;
}

.kpi-card__row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.kpi-card__val {
  font-size: 2rem;
  font-weight: 900;
  line-height: 1;
}

.kpi-card__unit {
  font-size: 0.76rem;
  font-weight: 800;
  color: var(--color-ink-muted);
  letter-spacing: 0.8px;
}

.detail-columns {
  display: grid;
  grid-template-columns: 0.78fr 1.22fr;
  gap: 1.25rem;
  align-items: stretch;
}

.panel {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.panel__head {
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--color-border-subtle);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.panel__title {
  font-size: 0.84rem;
  font-weight: 900;
  letter-spacing: 1.2px;
  text-transform: uppercase;
}

.panel__sub {
  font-size: 0.68rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.45);
  letter-spacing: 0.9px;
}

.bio-list {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.bio-row {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.95rem 1.25rem;
  border-bottom: 1px solid var(--color-border-subtle);
  gap: 1rem;
  font-size: 0.88rem;
}

.bio-row:last-child {
  border-bottom: none;
}

.bio-row dt {
  font-size: 0.72rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 0.8px;
}

.bio-row dd {
  font-weight: 800;
  text-align: right;
}

.bio-flag {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.results-empty-wrap,
.results-skeleton {
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.results-table {
  max-height: 360px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.22) transparent;
}

.res-row {
  display: grid;
  grid-template-columns: 62px 1fr 110px 76px;
  align-items: center;
  padding: 0.72rem 1.25rem;
  border-bottom: 1px solid var(--color-border-subtle);
  gap: 10px;
  font-size: 0.86rem;
}

.res-row:last-child {
  border-bottom: none;
}

.res-row--head {
  position: sticky;
  top: 0;
  z-index: 2;
  font-size: 0.68rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.55);
  letter-spacing: 0.9px;
  background: #0f1218;
}

.res-round {
  font-weight: 800;
  color: rgba(255, 255, 255, 0.55);
}

.res-gp {
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.col-center {
  text-align: center;
}

.col-right {
  text-align: right;
}

.pos-pill {
  display: inline-block;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.6px;
  padding: 2px 10px;
  border-radius: 4px;
}

.pos-pill--win {
  border-color: transparent;
}

.res-pts {
  font-weight: 900;
  color: rgba(255, 255, 255, 0.5);
}

@media (max-width: 1024px) {
  .detail-columns {
    grid-template-columns: 1fr;
  }
  .hero {
    min-height: 320px;
    padding: 0 1.5rem;
  }
  .hero__right {
    height: 320px;
  }
}

@media (max-width: 720px) {
  .hero {
    grid-template-columns: 1.05fr 0.95fr;
    grid-template-rows: auto auto;
    align-items: end;
    padding: 1rem 1rem 0.85rem 1rem;
    min-height: auto;
    gap: 0.35rem;
  }
  .hero__stripes {
    display: none;
  }
  .hero__left {
    display: contents;
  }
  .hero__given,
  .hero__family,
  .hero__meta {
    grid-column: 1;
    text-align: left;
    align-self: start;
    justify-self: start;
  }
  .hero__given {
    font-size: 1.85rem;
    margin-top: 0.25rem;
  }
  .hero__family {
    font-size: 1.85rem;
    margin-bottom: 0.35rem;
  }
  .hero__meta {
    font-size: 0.74rem;
    gap: 7px;
    flex-wrap: wrap;
    margin-bottom: 0.35rem;
  }
  .hero__pill {
    grid-column: 1 / -1;
    justify-self: start;
    white-space: nowrap;
    font-size: 0.7rem;
    gap: 10px;
    padding: 4px 13px;
    margin-top: 0.15rem;
    margin-bottom: 0.25rem;
  }
  .hero__right {
    grid-column: 2;
    grid-row: 1 / 4;
    display: flex;
    justify-content: flex-end;
    align-items: flex-start;
    height: 176px;
    overflow: hidden;
  }
  .hero__big-num {
    font-size: 6.5rem;
    right: 4px;
    top: 4px;
  }
  .hero__portrait {
    height: 360px;
    margin-top: 4px;
  }
  .hero__car {
    grid-column: 1 / -1;
    max-width: 100%;
    margin-top: 0.35rem;
  }
  .kpi-grid {
    grid-template-columns: 1fr 1fr;
    gap: 0.65rem;
  }
  .res-row {
    grid-template-columns: 44px 1fr 84px 54px;
    padding: 0.62rem 0.85rem;
    font-size: 0.78rem;
  }
}
</style>
