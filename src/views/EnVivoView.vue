<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useChampionship } from '@/composables/useChampionship';
import { useLiveRace } from '@/composables/useLiveRace';
import LiveTrackMap from '@/components/live/LiveTrackMap.vue';
import LiveTimingTower from '@/components/live/LiveTimingTower.vue';

const { drivers, nextRace } = useChampionship();
const {
  session,
  rows,
  raceControl,
  flagStatus,
  replayActive,
  selectedDriverCode,
  gapMode,
  isStreamingOrReplay,
  duelSummary,
  initLiveSession,
  setFlag,
  triggerOvertake,
  triggerAbandonment,
} = useLiveRace();

const mobileTab = ref<'positions' | 'control' | 'stats'>('positions');
let autoTimer = 0;

function toggleDriver(code: string) {
  selectedDriverCode.value = selectedDriverCode.value === code ? null : code;
}

watch(
  drivers,
  (list) => {
    if (list.length > 0 && rows.value.length === 0) {
      initLiveSession(list);
    }
  },
  { immediate: true },
);

onMounted(() => {
  autoTimer = window.setInterval(() => {
    if (isStreamingOrReplay.value && flagStatus.value === 'green') {
      triggerOvertake();
    }
  }, 7500);
});

onUnmounted(() => {
  window.clearInterval(autoTimer);
});
</script>

<template>
  <div class="live-page">
    <!-- Offline state when no live race is active and user hasn't started Replay -->
    <section v-if="!isStreamingOrReplay" class="offline-wrap container">
      <div class="offline-card">
        <div>
          <span class="offline-card__kicker">TRANSMISIÓN INACTIVA</span>
          <h1 class="offline-card__title">NO HAY SESIÓN EN CURSO</h1>
          <p class="offline-card__desc">
            Cuando comience la próxima práctica, clasificación o carrera, esta vista habilitará el
            mapa interactivo, control de carrera y las posiciones en tiempo real.
          </p>
        </div>

        <div class="offline-card__right">
          <div class="offline-card__next">
            <span class="offline-card__label">PRÓXIMA CARRERA</span>
            <strong>{{ nextRace?.raceName ?? session?.meetingName ?? 'UNITED STATES GRAND PRIX' }}</strong>
            <span class="offline-card__date">
              {{ nextRace?.date ?? '2026-10-25' }} &nbsp; {{ (nextRace?.time ?? '19:00:00Z').slice(0, 5) }} UTC
            </span>
          </div>
          <button type="button" class="replay-btn" @click="replayActive = true">
            VER REPLAY ÚLTIMA CARRERA
          </button>
        </div>
      </div>
    </section>

    <!-- Live / Replay Neutral Broadcast Workspace -->
    <template v-else>
      <div
        class="race-bar"
        :class="{
          'race-bar--yellow': flagStatus === 'yellow',
          'race-bar--red': flagStatus === 'red',
        }"
      >
        <div class="race-bar__inner container">
          <div class="race-bar__left">
            <span class="race-bar__live">{{ session?.isLiveNow ? 'EN VIVO' : 'REPLAY' }}</span>
            <strong class="race-bar__gp">{{ session?.meetingName ?? 'UNITED STATES GRAND PRIX' }}</strong>
            <span class="race-bar__session">{{ session?.sessionName ?? 'CARRERA' }}</span>
            <span class="race-bar__lap">
              VUELTA <strong>{{ session?.currentLap ?? 41 }} / {{ session?.totalLaps ?? 56 }}</strong>
            </span>
          </div>

          <div class="race-bar__right">
            <span
              class="flag-badge"
              :class="{
                'flag-badge--yellow': flagStatus === 'yellow',
                'flag-badge--red': flagStatus === 'red',
              }"
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M5 3v18h2v-7h12l-2.5-4L19 6H7V3H5z" />
              </svg>
              <span>
                {{
                  flagStatus === 'yellow'
                    ? 'BANDERA AMARILLA'
                    : flagStatus === 'red'
                      ? 'BANDERA ROJA'
                      : 'BANDERA VERDE'
                }}
              </span>
            </span>
            <span class="weather-item">PISTA <strong>{{ session?.trackTemp ?? 42 }}°C</strong></span>
            <span class="weather-item weather-item--desktop">
              AIRE <strong>{{ session?.airTemp ?? 28 }}°C</strong>
            </span>
            <span class="weather-item weather-item--desktop">
              {{ session?.rainfall ? 'LLUVIA' : 'SECO' }}
            </span>
          </div>
        </div>
      </div>

      <div class="workspace container">
        <div class="workspace__left">
          <LiveTrackMap
            :drivers="rows"
            :flag-status="flagStatus"
            :selected-code="selectedDriverCode"
            :circuit-name="session?.circuitShortName ?? 'Circuit of the Americas'"
            :country-name="session?.countryName ?? 'Austin, EE. UU.'"
            @select="toggleDriver"
          >
            <template #controls>
              <div class="sim-controls">
                <div class="pill-group">
                  <button
                    type="button"
                    class="pill"
                    :class="{ 'pill--active': flagStatus === 'green' }"
                    @click="setFlag('green')"
                  >
                    Verde
                  </button>
                  <button
                    type="button"
                    class="pill pill--yellow"
                    :class="{ 'pill--active': flagStatus === 'yellow' }"
                    @click="setFlag('yellow')"
                  >
                    Amarilla
                  </button>
                  <button
                    type="button"
                    class="pill pill--red"
                    :class="{ 'pill--active': flagStatus === 'red' }"
                    @click="setFlag('red')"
                  >
                    Roja
                  </button>
                </div>
                <div class="pill-group">
                  <button type="button" class="pill" @click="triggerOvertake">Rebase</button>
                  <button type="button" class="pill" @click="triggerAbandonment">Abandono</button>
                </div>
              </div>
            </template>
          </LiveTrackMap>

          <!-- Mobile segmented tabs -->
          <div class="mobile-seg">
            <button
              type="button"
              class="mobile-seg__btn"
              :class="{ 'mobile-seg__btn--active': mobileTab === 'positions' }"
              @click="mobileTab = 'positions'"
            >
              Posiciones ({{ rows.length }})
            </button>
            <button
              type="button"
              class="mobile-seg__btn"
              :class="{ 'mobile-seg__btn--active': mobileTab === 'control' }"
              @click="mobileTab = 'control'"
            >
              Control
            </button>
            <button
              type="button"
              class="mobile-seg__btn"
              :class="{ 'mobile-seg__btn--active': mobileTab === 'stats' }"
              @click="mobileTab = 'stats'"
            >
              Datos
            </button>
          </div>

          <div class="bottom-cards">
            <section
              class="info-panel"
              :class="{ 'mobile-hidden': mobileTab !== 'control' }"
            >
              <div class="info-panel__head">
                <span>CONTROL DE CARRERA</span>
                <span class="muted">VUELTA {{ session?.currentLap ?? 41 }}</span>
              </div>
              <div class="event-list">
                <div v-for="ev in raceControl" :key="ev.id" class="event-row">
                  <span class="event-lap">V{{ ev.lap }}</span>
                  <div>
                    <span class="event-tag" :class="`event-tag--${ev.tone}`">{{ ev.tag }}</span>
                    <span class="event-msg">{{ ev.message }}</span>
                  </div>
                </div>
              </div>
            </section>

            <section
              class="info-panel"
              :class="{ 'mobile-hidden': mobileTab !== 'stats' }"
            >
              <div class="info-panel__head">
                <span>DATOS DE SESIÓN</span>
                <span class="muted">TIEMPO REAL</span>
              </div>
              <div class="stats-grid">
                <div class="stat-cell">
                  <span class="stat-label">VUELTA RÁPIDA</span>
                  <strong class="stat-val stat-val--purple">1:34.812</strong>
                  <span class="stat-sub">{{ rows[0]?.code ?? 'ANT' }} (V39)</span>
                </div>
                <div class="stat-cell">
                  <span class="stat-label">VELOCIDAD PUNTA</span>
                  <strong class="stat-val">334 KM/H</strong>
                  <span class="stat-sub">{{ rows[1]?.code ?? 'VER' }}</span>
                </div>
                <div class="stat-cell">
                  <span class="stat-label">DUELO P1 VS P2</span>
                  <strong class="stat-val">{{ duelSummary.gap }}</strong>
                  <span class="stat-sub">{{ duelSummary.pair }}</span>
                </div>
                <div class="stat-cell">
                  <span class="stat-label">CLIMA EN PISTA</span>
                  <strong class="stat-val">{{ session?.trackTemp ?? 42 }}°C PISTA</strong>
                  <span class="stat-sub">
                    AIRE {{ session?.airTemp ?? 28 }}°C &nbsp; VIENTO {{ session?.windSpeed ?? 11 }} KM/H
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div
          class="workspace__right"
          :class="{ 'mobile-hidden': mobileTab !== 'positions' }"
        >
          <LiveTimingTower
            :rows="rows"
            :gap-mode="gapMode"
            :selected-code="selectedDriverCode"
            @update:gap-mode="gapMode = $event"
            @select="toggleDriver"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.live-page {
  background: #050505;
}

.offline-wrap {
  padding-block: 3rem;
}

.offline-card {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 2.25rem 2.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 2rem;
}

.offline-card__kicker {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 1.2px;
  color: rgba(255, 255, 255, 0.55);
  margin-bottom: 8px;
}

.offline-card__title {
  font-size: clamp(1.35rem, 2.5vw, 1.85rem);
  font-weight: 900;
  margin-bottom: 8px;
}

.offline-card__desc {
  color: var(--color-ink-muted);
  max-width: 560px;
  line-height: 1.5;
  font-size: 0.94rem;
}

.offline-card__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 14px;
  flex-shrink: 0;
}

.offline-card__next {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.offline-card__label {
  font-size: 0.7rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 1px;
}

.offline-card__date {
  font-size: 0.84rem;
  color: rgba(255, 255, 255, 0.72);
  font-weight: 700;
}

.replay-btn {
  background: #ffffff;
  color: #050505;
  border: none;
  border-radius: 4px;
  padding: 0.65rem 1.35rem;
  font-size: 0.82rem;
  font-weight: 900;
  letter-spacing: 1px;
  cursor: pointer;
}

.replay-btn:hover {
  opacity: 0.9;
}

.race-bar {
  background: #101319;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  transition: background 0.25s ease, border-color 0.25s ease;
}

.race-bar--yellow {
  border-bottom-color: rgba(250, 204, 21, 0.55);
  background: linear-gradient(90deg, #101319 0%, rgba(250, 204, 21, 0.08) 100%);
}

.race-bar--red {
  border-bottom-color: rgba(225, 6, 0, 0.75);
  background: linear-gradient(90deg, #101319 0%, rgba(225, 6, 0, 0.14) 100%);
}

.race-bar__inner {
  padding-block: 0.65rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.race-bar__left,
.race-bar__right {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.race-bar__live {
  background: var(--color-live);
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 900;
  letter-spacing: 1px;
  padding: 3px 9px;
  border-radius: 3px;
}

.race-bar__gp {
  font-size: 0.94rem;
  font-weight: 900;
  letter-spacing: 0.7px;
}

.race-bar__session {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.8px;
  padding: 2px 8px;
  border-radius: 3px;
}

.race-bar__lap {
  font-size: 0.86rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.75);
}

.race-bar__lap strong {
  color: #ffffff;
}

.flag-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 210, 106, 0.12);
  border: 1px solid rgba(0, 210, 106, 0.55);
  color: var(--color-flag-green);
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.9px;
  padding: 3px 9px;
  border-radius: 4px;
}

.flag-badge--yellow {
  background: rgba(250, 204, 21, 0.18);
  border-color: var(--color-flag-yellow);
  color: var(--color-flag-yellow);
}

.flag-badge--red {
  background: var(--color-live);
  border-color: #ff4d4d;
  color: #ffffff;
}

.weather-item {
  font-size: 0.76rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.62);
}

.weather-item strong {
  color: #ffffff;
}

.workspace {
  padding-block: 1.35rem 2.25rem;
  display: grid;
  grid-template-columns: 1fr 418px;
  gap: 1.25rem;
  align-items: stretch;
}

.workspace__left {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.sim-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pill-group {
  display: inline-flex;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 5px;
  padding: 2px;
  gap: 2px;
}

.pill {
  font-size: 0.68rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.7px;
  padding: 3px 8px;
  border-radius: 3px;
  color: rgba(255, 255, 255, 0.62);
  background: transparent;
  border: none;
  cursor: pointer;
}

.pill--active {
  background: #ffffff;
  color: #050505;
}

.pill--yellow.pill--active {
  background: var(--color-flag-yellow);
  color: #050505;
}

.pill--red.pill--active {
  background: var(--color-live);
  color: #ffffff;
}

.mobile-seg {
  display: none;
}

.bottom-cards {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 1.25rem;
  flex: 1;
}

.info-panel {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.info-panel__head {
  padding: 0.65rem 1.05rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--color-bg-panel-header);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 1.2px;
}

.muted {
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.5);
}

.event-row {
  padding: 0.62rem 1rem;
  border-bottom: 1px solid var(--color-border-subtle);
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 0.82rem;
}

.event-row:last-child {
  border-bottom: none;
}

.event-lap {
  font-size: 0.72rem;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.45);
  width: 28px;
  flex-shrink: 0;
}

.event-tag {
  font-size: 0.64rem;
  font-weight: 900;
  letter-spacing: 0.7px;
  padding: 2px 6px;
  border-radius: 3px;
  margin-right: 6px;
}

.event-tag--green {
  background: rgba(0, 210, 106, 0.14);
  color: var(--color-flag-green);
  border: 1px solid rgba(0, 210, 106, 0.4);
}
.event-tag--purple {
  background: rgba(168, 85, 247, 0.18);
  color: var(--color-fastest);
  border: 1px solid rgba(168, 85, 247, 0.45);
}
.event-tag--neutral {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.event-tag--yellow {
  background: rgba(250, 204, 21, 0.18);
  color: var(--color-flag-yellow);
  border: 1px solid rgba(250, 204, 21, 0.5);
}
.event-tag--red {
  background: rgba(225, 6, 0, 0.22);
  color: #ff6b6b;
  border: 1px solid rgba(225, 6, 0, 0.55);
}

.event-msg {
  color: rgba(255, 255, 255, 0.88);
  font-weight: 600;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  flex: 1;
}

.stat-cell {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid var(--color-border-subtle);
  border-right: 1px solid var(--color-border-subtle);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
}

.stat-cell:nth-child(2n) {
  border-right: none;
}

.stat-cell:nth-last-child(-n + 2) {
  border-bottom: none;
}

.stat-label {
  font-size: 0.66rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.48);
  letter-spacing: 0.9px;
}

.stat-val {
  font-size: 1.2rem;
  font-weight: 900;
}

.stat-val--purple {
  color: var(--color-fastest);
}

.stat-sub {
  font-size: 0.74rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.72);
}

@media (max-width: 1120px) {
  .workspace {
    grid-template-columns: 1fr 310px;
  }
}

@media (max-width: 820px) {
  .offline-card {
    flex-direction: column;
    align-items: flex-start;
    padding: 1.5rem;
  }
  .offline-card__right,
  .offline-card__next {
    align-items: flex-start;
  }
  .weather-item--desktop,
  .race-bar__session {
    display: none;
  }
  .workspace {
    grid-template-columns: 1fr;
    padding-block: 1rem 1.75rem;
  }
  .mobile-seg {
    display: flex;
    gap: 4px;
    background: var(--color-bg-panel-header);
    border: 1px solid var(--color-border);
    border-radius: 7px;
    padding: 3px;
  }
  .mobile-seg__btn {
    flex: 1;
    border: none;
    background: transparent;
    color: rgba(255, 255, 255, 0.6);
    font-size: 0.72rem;
    font-weight: 900;
    text-transform: uppercase;
    padding: 0.5rem 0.4rem;
    border-radius: 5px;
    cursor: pointer;
  }
  .mobile-seg__btn--active {
    background: #ffffff;
    color: #050505;
  }
  .bottom-cards {
    grid-template-columns: 1fr;
  }
  .mobile-hidden {
    display: none !important;
  }
}
</style>
