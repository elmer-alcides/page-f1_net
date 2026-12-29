<script setup lang="ts">
import { computed } from 'vue';
import { ArrowRight } from '@lucide/vue';
import { useChampionship } from '@/composables/useChampionship';
import { TEAM_REGISTRY } from '@/services/f1-registry';
import { activeTransitionDriverId } from '@/router';
import TeamEmblem from '@/components/ui/TeamEmblem.vue';
import NationalityFlag from '@/components/ui/NationalityFlag.vue';
import EmptySeasonState from '@/components/ui/EmptySeasonState.vue';
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue';

const { season, drivers, constructors, nextRace, calendar, completedRacesCount, loading, error } =
  useChampionship();

const top3Drivers = computed(() => drivers.value.slice(0, 3));
const top3Constructors = computed(() => constructors.value.slice(0, 3));
const standingsSplit = computed(() => Math.ceil(drivers.value.length / 2));
const leftStandings = computed(() => drivers.value.slice(0, standingsSplit.value));
const rightStandings = computed(() => drivers.value.slice(standingsSplit.value));
</script>

<template>
  <div class="resumen container">
    <div v-if="loading" class="skeleton-resumen">
      <div class="bento-hero">
        <SkeletonBlock height="295px" radius="6px" />
        <div class="bento-right">
          <div class="bento-right-top">
            <SkeletonBlock height="180px" radius="6px" />
            <SkeletonBlock height="180px" radius="6px" />
          </div>
          <SkeletonBlock height="96px" radius="6px" />
        </div>
      </div>
      <div class="podium-grid">
        <SkeletonBlock height="205px" radius="10px" />
        <SkeletonBlock height="248px" radius="10px" />
        <SkeletonBlock height="205px" radius="10px" />
      </div>
    </div>
    <EmptySeasonState
      v-else-if="error"
      badge="ERROR DE CONEXIÓN"
      title="No se pudieron cargar los datos"
      :description="error"
    />
    <template v-else-if="drivers.length > 0">
      <!-- TOP BENTO HERO (F1.Net identidad original evolucionada) -->
      <section class="bento-hero">
        <RouterLink to="/calendario" class="bento-card bento-card--next">
          <span class="bento-watermark" aria-hidden="true">F1.NET</span>
          <img
            v-if="nextRace?.circuitImageUrl"
            :src="nextRace.circuitImageUrl"
            :alt="nextRace.circuitName"
            class="bento-circuit-img"
            :class="{ 'bento-circuit-img--invert': nextRace.invertCircuit }"
            fetchpriority="high"
            decoding="async"
          />
          <div class="bento-next-content">
            <span class="bento-kicker">
              {{ nextRace?.status === 'completed' ? 'ÚLTIMA RONDA' : 'NEXT ROUND' }}
              <template v-if="nextRace"> &nbsp; R{{ String(nextRace.round).padStart(2, '0') }}</template>
            </span>
            <h1 class="bento-gp-title">
              {{ nextRace?.raceName ?? 'FORMULA 1 GRAND PRIX' }}
            </h1>
            <span v-if="nextRace" class="bento-gp-sub">
              {{ nextRace.circuitName }} — {{ nextRace.locality }} &nbsp; {{ nextRace.date }}
            </span>
          </div>
        </RouterLink>

        <div class="bento-right">
          <div class="bento-right-top">
            <article class="bento-card">
              <span class="bento-kicker">TOP 3 COMPETIDORES</span>
              <div class="bento-list">
                <RouterLink
                  v-for="d in top3Drivers"
                  :key="d.driverId"
                  :to="{ path: `/pilotos/${d.driverId}`, query: { from: 'resumen' } }"
                  class="bento-row"
                  @pointerdown="activeTransitionDriverId = null"
                  @click="activeTransitionDriverId = null"
                >
                  <span class="bento-pos">{{ d.position }}</span>
                  <div class="bento-row-main">
                    <strong>{{ d.familyName.toUpperCase() }}</strong>
                    <span class="bento-row-sub">{{ d.teamName.toUpperCase() }}</span>
                  </div>
                  <span class="bento-pts">{{ d.points }} PT</span>
                </RouterLink>
              </div>
            </article>

            <article class="bento-card">
              <span class="bento-kicker">TOP 3 ESCUDERÍAS</span>
              <div class="bento-list">
                <RouterLink
                  v-for="c in top3Constructors"
                  :key="c.constructorId"
                  to="/constructores"
                  class="bento-row"
                >
                  <span class="bento-pos">{{ c.position }}</span>
                  <strong class="bento-team-name" :style="{ color: c.meta.color }">
                    {{ c.name.toUpperCase() }}
                  </strong>
                  <span class="bento-pts">{{ c.points }} PT</span>
                </RouterLink>
              </div>
            </article>
          </div>

          <article class="bento-card bento-card--counter">
            <span class="bento-kicker">COMPETENCIAS DE TEMPORADA</span>
            <strong class="bento-counter-val">
              {{ completedRacesCount }} / {{ calendar.length }}
            </strong>
          </article>
        </div>
      </section>

      <!-- PODIO DEL CAMPEONATO -->
      <section class="section-block">
        <div class="section-head">
          <div>
            <span class="section-kicker">PODIO DEL CAMPEONATO</span>
            <h2 class="section-title">LÍDERES DE TEMPORADA</h2>
          </div>
          <RouterLink to="/pilotos" class="section-link">
            <span>VER TODOS LOS PILOTOS</span>
            <ArrowRight :size="15" />
          </RouterLink>
        </div>

        <div class="podium-grid f1-stagger">
          <RouterLink
            v-for="d in top3Drivers"
            :key="d.driverId"
            :to="{ path: `/pilotos/${d.driverId}`, query: { from: 'resumen' } }"
            class="podium-card"
            :class="`podium-slot--p${d.position}`"
            :style="{
              background: `linear-gradient(105deg, ${TEAM_REGISTRY[d.teamSlug].gradientStart} 0%, ${TEAM_REGISTRY[d.teamSlug].gradientEnd} 100%)`,
              viewTransitionName: activeTransitionDriverId === d.driverId ? 'f1-driver-hero' : undefined,
            }"
            @pointerdown="activeTransitionDriverId = d.driverId"
            @click="activeTransitionDriverId = d.driverId"
          >
            <div class="speed-streaks"></div>
            <div class="podium-card__info">
              <strong class="podium-card__rank">{{ d.position }}°</strong>
              <div class="podium-card__name">
                <span>{{ d.givenName }}</span>
                <strong>{{ d.familyName.toUpperCase() }}</strong>
              </div>
              <span class="podium-card__team">{{ d.teamName }}</span>
              <div class="podium-card__meta">
                <NationalityFlag :code="d.countryCode" :size="16" />
                <span>#{{ d.permanentNumber }}</span>
              </div>
              <div class="podium-card__pts">
                <strong>{{ d.points }}</strong>
                <span>PTS</span>
              </div>
            </div>
            <div
              v-if="d.headshotUrl"
              class="podium-card__portrait-slot"
              :style="{
                viewTransitionName:
                  activeTransitionDriverId === d.driverId ? 'f1-driver-portrait' : undefined,
              }"
            >
              <img
                :src="d.headshotUrl"
                :alt="`${d.givenName} ${d.familyName}`"
                class="podium-card__photo"
                fetchpriority="high"
                decoding="async"
              />
            </div>
          </RouterLink>
        </div>
      </section>

      <!-- CLASIFICACIÓN GENERAL -->
      <section class="section-block">
        <div class="section-head">
          <div>
            <span class="section-kicker">CAMPEONATO DE PILOTOS {{ season }}</span>
            <h2 class="section-title">CLASIFICACIÓN GENERAL</h2>
          </div>
          <span class="section-count">{{ drivers.length }} PILOTOS</span>
        </div>

        <div class="standings-grid">
          <div class="standings-card">
            <RouterLink
              v-for="driver in leftStandings"
              :key="driver.driverId"
              :to="{ path: `/pilotos/${driver.driverId}`, query: { from: 'resumen' } }"
              class="standings-row"
              @pointerdown="activeTransitionDriverId = null"
              @click="activeTransitionDriverId = null"
            >
              <span class="st-pos" :class="{ 'st-pos--leader': driver.position === 1 }">
                {{ String(driver.position).padStart(2, '0') }}
              </span>
              <span class="st-name">
                <span class="st-bar" :style="{ background: driver.teamColor }"></span>
                {{ driver.givenName }} <strong>{{ driver.familyName.toUpperCase() }}</strong>
              </span>
              <span class="st-team">
                <TeamEmblem :team-slug="driver.teamSlug" size="xs" />
                <span class="st-team-name">{{ driver.teamName }}</span>
              </span>
              <span class="st-pts">{{ driver.points }} PT</span>
            </RouterLink>
          </div>

          <div v-if="rightStandings.length > 0" class="standings-card">
            <RouterLink
              v-for="driver in rightStandings"
              :key="driver.driverId"
              :to="{ path: `/pilotos/${driver.driverId}`, query: { from: 'resumen' } }"
              class="standings-row"
              @pointerdown="activeTransitionDriverId = null"
              @click="activeTransitionDriverId = null"
            >
              <span class="st-pos">{{ String(driver.position).padStart(2, '0') }}</span>
              <span class="st-name">
                <span class="st-bar" :style="{ background: driver.teamColor }"></span>
                {{ driver.givenName }} <strong>{{ driver.familyName.toUpperCase() }}</strong>
              </span>
              <span class="st-team">
                <TeamEmblem :team-slug="driver.teamSlug" size="xs" />
                <span class="st-team-name">{{ driver.teamName }}</span>
              </span>
              <span class="st-pts">{{ driver.points }} PT</span>
            </RouterLink>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.resumen {
  padding-block: 1.75rem 3rem;
}

.bento-hero {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  gap: 1.15rem;
  margin-bottom: 2.75rem;
}

.bento-card {
  position: relative;
  background: #080a0d;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 1.25rem 1.4rem;
  overflow: hidden;
  text-decoration: none;
  display: flex;
  flex-direction: column;
}

.bento-card--next {
  justify-content: flex-end;
  min-height: 295px;
  background: radial-gradient(
      circle at 82% 38%,
      color-mix(in srgb, var(--color-accent) 18%, transparent) 0%,
      transparent 60%
    ),
    #080a0d;
  transition: border-color 0.2s ease;
}

.bento-card--next:hover {
  border-color: var(--color-accent);
}

.bento-circuit-img {
  position: absolute;
  right: 22px;
  top: 22px;
  height: 165px;
  max-width: 48%;
  object-fit: contain;
  opacity: 0.9;
  z-index: 1;
  filter: drop-shadow(0 8px 18px rgba(0, 0, 0, 0.65));
  pointer-events: none;
}

.bento-circuit-img--invert {
  filter: invert(1) brightness(1.6) drop-shadow(0 8px 18px rgba(0, 0, 0, 0.65));
}

.bento-watermark {
  position: absolute;
  top: 12px;
  left: 16px;
  font-size: clamp(4.2rem, 8vw, 7.2rem);
  font-weight: 900;
  font-style: italic;
  color: rgba(255, 255, 255, 0.045);
  letter-spacing: 2px;
  line-height: 1;
  pointer-events: none;
  user-select: none;
}

.bento-next-content {
  position: relative;
  z-index: 2;
}

.bento-kicker {
  display: block;
  font-size: 0.72rem;
  font-weight: 900;
  color: var(--color-accent);
  letter-spacing: 1.3px;
  text-transform: uppercase;
  margin-bottom: 0.65rem;
}

.bento-gp-title {
  font-size: clamp(1.85rem, 3.2vw, 2.85rem);
  font-weight: 900;
  text-transform: uppercase;
  line-height: 0.98;
  letter-spacing: 0.5px;
}

.bento-gp-sub {
  display: block;
  margin-top: 0.5rem;
  font-size: 0.84rem;
  color: var(--color-ink-muted);
  font-weight: 600;
}

.bento-right {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.bento-right-top {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.15rem;
  flex: 1;
}

.bento-list {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.bento-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  text-decoration: none;
}

.bento-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.bento-pos {
  font-size: 0.95rem;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.55);
  width: 16px;
}

.bento-row-main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.bento-row-main strong {
  font-size: 0.96rem;
  font-weight: 900;
  line-height: 1.05;
}

.bento-row-sub {
  font-size: 0.68rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 0.6px;
}

.bento-team-name {
  flex: 1;
  font-size: 0.95rem;
  font-weight: 900;
}

.bento-pts {
  font-size: 0.82rem;
  font-weight: 900;
  color: var(--color-accent);
  white-space: nowrap;
}

.bento-card--counter {
  justify-content: center;
}

.bento-counter-val {
  font-size: 1.75rem;
  font-weight: 900;
  letter-spacing: 1px;
}

.section-block {
  margin-bottom: 2.75rem;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  margin-bottom: 1.35rem;
}

.section-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-accent);
  text-decoration: none;
  font-size: 0.82rem;
  font-weight: 900;
  letter-spacing: 1px;
  white-space: nowrap;
}

.section-count {
  font-size: 0.78rem;
  font-weight: 800;
  color: var(--color-ink-muted);
  letter-spacing: 1px;
}

.podium-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.25rem;
  align-items: end;
}

.podium-card {
  position: relative;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  background-clip: padding-box;
  overflow: hidden;
  min-height: 205px;
  padding: 1.15rem 1.25rem;
  display: flex;
  justify-content: space-between;
  text-decoration: none;
  transition: transform 0.2s ease;
}

.podium-card:hover {
  transform: translateY(-4px);
}

.podium-slot--p1 {
  order: 2;
  min-height: 248px;
}

.podium-slot--p2 {
  order: 1;
}

.podium-slot--p3 {
  order: 3;
}

.podium-card__info {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  max-width: 55%;
}

.podium-card__rank {
  font-size: 1.65rem;
  font-weight: 900;
  line-height: 1;
  margin-bottom: 6px;
}

.podium-card__name {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
  font-size: 0.96rem;
  line-height: 1.1;
}

.podium-card__team {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 2px;
}

.podium-card__meta {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: 8px;
  font-size: 0.78rem;
  font-weight: 800;
}

.podium-card__pts {
  margin-top: auto;
  padding-top: 12px;
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.podium-card__pts strong {
  font-size: 1.6rem;
  font-weight: 900;
  line-height: 1;
}

.podium-card__pts span {
  font-size: 0.72rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.75);
}

.podium-card__portrait-slot {
  position: absolute;
  right: 4px;
  top: 10px;
  bottom: 0;
  width: 56%;
  overflow: hidden;
  z-index: 2;
  pointer-events: none;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.podium-card__photo {
  width: 100%;
  height: 230%;
  object-fit: contain;
  object-position: top center;
  pointer-events: none;
}

.standings-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
}

.standings-card {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  overflow: hidden;
}

.standings-row {
  display: grid;
  grid-template-columns: 34px 1fr 164px 68px;
  align-items: center;
  gap: 10px;
  padding: 0.68rem 1rem;
  border-bottom: 1px solid var(--color-border-subtle);
  text-decoration: none;
  font-size: 0.88rem;
  transition: background 0.15s ease;
}

.standings-row:last-child {
  border-bottom: none;
}

.standings-row:hover {
  background: rgba(255, 255, 255, 0.04);
}

.st-pos {
  font-weight: 900;
  color: rgba(255, 255, 255, 0.68);
}

.st-pos--leader {
  color: var(--color-accent);
}

.st-name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.st-bar {
  width: 3px;
  height: 15px;
  flex-shrink: 0;
}

.st-team {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 0.8rem;
}

.st-pts {
  text-align: right;
  font-weight: 900;
}

@media (max-width: 1024px) {
  .bento-hero {
    grid-template-columns: 1fr;
  }
  .bento-card--next {
    min-height: 220px;
  }
  .standings-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .standings-card:first-child {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
    border-bottom: 1px solid var(--color-border-subtle);
  }
  .standings-card:last-child:not(:first-child) {
    border-top-left-radius: 0;
    border-top-right-radius: 0;
    border-top: none;
  }
}

@media (max-width: 640px) {
  .resumen {
    padding-block: 1.25rem 2rem;
  }
  .bento-card--next {
    min-height: auto;
    padding: 1.15rem;
    gap: 0.75rem;
  }
  .bento-circuit-img {
    position: relative;
    right: auto;
    top: auto;
    height: 105px;
    max-width: 75%;
    align-self: flex-end;
    margin-bottom: 0.25rem;
  }
  .bento-right-top {
    grid-template-columns: 1fr;
  }
  .section-link {
    display: none;
  }
  .podium-grid {
    grid-template-columns: 1fr;
    gap: 0.85rem;
  }
  .podium-card,
  .podium-slot--p1 {
    min-height: 185px;
  }
  .podium-slot--p1 {
    order: 1;
  }
  .podium-slot--p2 {
    order: 2;
  }
  .podium-slot--p3 {
    order: 3;
  }
  .podium-card__info {
    max-width: 58%;
  }
  .podium-card__photo {
    width: 46%;
    right: 6px;
  }
  .standings-row {
    grid-template-columns: 28px 1fr 50px 58px;
    padding: 0.58rem 0.8rem;
    font-size: 0.82rem;
  }
  .st-team-name {
    display: none;
  }
}
</style>
