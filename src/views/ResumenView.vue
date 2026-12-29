<script setup lang="ts">
import { computed } from 'vue';
import { useChampionship } from '@/composables/useChampionship';
import DriverCard from '@/components/drivers/DriverCard.vue';
import TeamEmblem from '@/components/ui/TeamEmblem.vue';
import EmptySeasonState from '@/components/ui/EmptySeasonState.vue';

const { season, drivers, loading, error } = useChampionship();

const top3 = computed(() => drivers.value.slice(0, 3));
const leftStandings = computed(() => drivers.value.slice(0, 11));
const rightStandings = computed(() => drivers.value.slice(11, 22));
</script>

<template>
  <div class="resumen container">
    <div v-if="loading" class="loading-shell">Cargando campeonato {{ season }}...</div>
    <EmptySeasonState
      v-else-if="error"
      badge="ERROR DE CONEXIÓN"
      title="No se pudieron cargar los datos"
      :description="error"
    />
    <template v-else-if="drivers.length > 0">
      <section class="section-block">
        <div class="section-head">
          <div>
            <span class="section-kicker">CAMPEONATO MUNDIAL {{ season }}</span>
            <h1 class="section-title">LÍDERES DE TEMPORADA</h1>
          </div>
          <RouterLink to="/pilotos" class="section-link">VER TODOS LOS PILOTOS →</RouterLink>
        </div>

        <!-- Desktop/Laptop stepped podium (P2, P1, P3); Mobile stacks P1 full-width + P2/P3 side-by-side -->
        <div class="podium-grid">
          <DriverCard
            v-if="top3[0]"
            :driver="top3[0]"
            variant="podium-leader"
            class="podium-slot podium-slot--p1"
          />
          <DriverCard
            v-if="top3[1]"
            :driver="top3[1]"
            variant="podium"
            class="podium-slot podium-slot--p2"
          />
          <DriverCard
            v-if="top3[2]"
            :driver="top3[2]"
            variant="podium"
            class="podium-slot podium-slot--p3"
          />
        </div>
      </section>

      <section class="section-block">
        <div class="section-head">
          <div>
            <span class="section-kicker">TEMPORADA {{ season }}</span>
            <h2 class="section-title">CLASIFICACIÓN GENERAL</h2>
          </div>
          <span class="section-count">{{ drivers.length }} PILOTOS</span>
        </div>

        <div class="standings-grid">
          <div class="standings-card">
            <RouterLink
              v-for="driver in leftStandings"
              :key="driver.driverId"
              :to="`/pilotos/${driver.driverId}`"
              class="standings-row"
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
              :to="`/pilotos/${driver.driverId}`"
              class="standings-row"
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
  padding-block: 2rem 3rem;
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

.podium-slot--p2 {
  order: 1;
}

.podium-slot--p1 {
  order: 2;
}

.podium-slot--p3 {
  order: 3;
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
  grid-template-columns: 34px 1fr 140px 68px;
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

@media (max-width: 960px) {
  .standings-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .resumen {
    padding-block: 1.25rem 2rem;
  }
  .section-link {
    display: none;
  }
  .podium-grid {
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }
  .podium-slot--p1 {
    order: 1;
    grid-column: 1 / -1;
  }
  .podium-slot--p2 {
    order: 2;
  }
  .podium-slot--p3 {
    order: 3;
  }
  .standings-row {
    grid-template-columns: 28px 1fr 24px 58px;
    padding: 0.58rem 0.8rem;
    font-size: 0.82rem;
  }
  .st-team-name {
    display: none;
  }
}
</style>
