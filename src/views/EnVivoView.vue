<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { Flag, Pause, Play } from '@lucide/vue';
import { useChampionship } from '@/composables/useChampionship';
import { formatReplayClock, useLiveRace } from '@/composables/useLiveRace';
import LiveTrackMap from '@/components/live/LiveTrackMap.vue';
import LiveTimingTower from '@/components/live/LiveTimingTower.vue';

const { drivers, nextRace } = useChampionship();
const {
  session,
  rows,
  raceControl,
  flagStatus,
  yellowSectors,
  replayActive,
  replayPlaying,
  replayLaps,
  replayTimeMs,
  replayTotalDurationMs,
  replayCurrentLap,
  replaySpeed,
  replayChunkLoading,
  selectedDriverCode,
  gapMode,
  loadingLive,
  liveError,
  circuitGeometry,
  currentCarLocations,
  hasReplayTimeline,
  telemetryStats,
  isStreamingOrReplay,
  duelSummary,
  initLiveSession,
  seekReplayToMs,
  seekToLap,
  cycleReplaySpeed,
  startLivePolling,
  stopLivePolling,
  startReplayPlayback,
  toggleReplayPlayback,
  stopReplayPlayback,
} = useLiveRace();

const mobileTab = ref<'positions' | 'control' | 'stats'>('positions');

const replayProgressPct = computed(() => {
  if (replayTotalDurationMs.value <= 0) return 0;
  return Math.min(100, Math.max(0, (replayTimeMs.value / replayTotalDurationMs.value) * 100));
});

function toggleDriver(code: string) {
  selectedDriverCode.value = selectedDriverCode.value === code ? null : code;
}

function openReplay() {
  replayActive.value = true;
  startReplayPlayback();
}

function onScrubInput(event: Event) {
  const value = Number((event.target as HTMLInputElement).value);
  if (Number.isFinite(value)) {
    seekReplayToMs(value);
  }
}

function onLapSelect(event: Event) {
  const lap = Number((event.target as HTMLSelectElement).value);
  if (Number.isFinite(lap)) {
    seekToLap(lap);
  }
}

watch(
  drivers,
  (list) => {
    if (rows.value.length === 0 && !loadingLive.value) {
      void initLiveSession(list);
    }
  },
  { immediate: true },
);

onMounted(() => {
  startLivePolling(drivers.value);
});

onUnmounted(() => {
  stopLivePolling();
  stopReplayPlayback();
});
</script>

<template>
  <div class="live-page">
    <!-- Offline state when no live session is active and user hasn't opened Replay -->
    <section v-if="!isStreamingOrReplay" class="offline-wrap container">
      <div class="offline-card">
        <div>
          <span class="offline-card__kicker">TRANSMISIÓN INACTIVA</span>
          <h1 class="offline-card__title">NO HAY SESIÓN EN CURSO</h1>
          <p class="offline-card__desc">
            Cuando comience la próxima práctica, clasificación o carrera, esta vista habilitará el
            mapa interactivo, control de carrera y las posiciones en tiempo real desde OpenF1.
          </p>
        </div>

        <div class="offline-card__right">
          <div v-if="nextRace || session" class="offline-card__next">
            <span class="offline-card__label">
              {{ nextRace?.status === 'completed' ? 'ÚLTIMA CARRERA DISPUTADA' : 'PRÓXIMA CARRERA' }}
            </span>
            <strong>{{ nextRace?.raceName ?? session?.meetingName }}</strong>
            <span v-if="nextRace" class="offline-card__date">
              {{ nextRace.date }}
              <template v-if="nextRace.time"> &nbsp; {{ nextRace.time.slice(0, 5) }} UTC</template>
            </span>
            <span v-else-if="session?.dateStart" class="offline-card__date">
              {{ session.dateStart.slice(0, 10) }}
            </span>
          </div>
          <button
            type="button"
            class="replay-btn"
            :disabled="!session && !loadingLive"
            @click="openReplay"
          >
            <Play :size="14" />
            <span>VER TELEMETRÍA ÚLTIMA SESIÓN</span>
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
            <strong class="race-bar__gp">{{ session?.meetingName ?? 'SESIÓN F1' }}</strong>
            <span v-if="session?.sessionName" class="race-bar__session">{{ session.sessionName }}</span>
            <span v-if="replayCurrentLap !== null" class="race-bar__lap">
              VUELTA
              <strong>
                {{ replayCurrentLap }}
                <template v-if="session?.totalLaps"> / {{ session.totalLaps }}</template>
              </strong>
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
              <Flag :size="12" />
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
            <span v-if="session?.trackTemp !== null && session?.trackTemp !== undefined" class="weather-item">
              PISTA <strong>{{ session.trackTemp }}°C</strong>
            </span>
            <span
              v-if="session?.airTemp !== null && session?.airTemp !== undefined"
              class="weather-item weather-item--desktop"
            >
              AIRE <strong>{{ session.airTemp }}°C</strong>
            </span>
            <span
              v-if="session?.rainfall !== null && session?.rainfall !== undefined"
              class="weather-item weather-item--desktop"
            >
              {{ session.rainfall ? 'LLUVIA' : 'SECO' }}
            </span>
          </div>
        </div>
      </div>

      <div v-if="liveError && rows.length === 0" class="container live-error">
        {{ liveError }}
      </div>

      <div class="workspace container">
        <div class="workspace__left">
          <LiveTrackMap
            :drivers="rows"
            :geometry="circuitGeometry"
            :locations="currentCarLocations"
            :flag-status="flagStatus"
            :yellow-sectors="yellowSectors"
            :selected-code="selectedDriverCode"
            :circuit-name="session?.circuitShortName ?? ''"
            :country-name="session?.countryName ?? ''"
            :loading="loadingLive"
            @select="toggleDriver"
          >
            <!-- Subtle video-style replay scrubber docked cleanly at the bottom of the map -->
            <template v-if="hasReplayTimeline && !session?.isLiveNow" #footer>
              <div class="replay-dock" role="region" aria-label="Control de replay de telemetría">
                <button
                  type="button"
                  class="dock-icon-btn"
                  :aria-label="replayPlaying ? 'Pausar replay' : 'Reproducir replay'"
                  @click="toggleReplayPlayback"
                >
                  <Pause v-if="replayPlaying" :size="13" />
                  <Play v-else :size="13" />
                </button>

                <button
                  type="button"
                  class="dock-speed-btn"
                  title="Velocidad de reproducción"
                  @click="cycleReplaySpeed"
                >
                  {{ replaySpeed }}x
                </button>

                <span class="dock-clock">{{ formatReplayClock(replayTimeMs) }}</span>

                <div class="dock-scrubber-wrap">
                  <input
                    type="range"
                    class="dock-scrubber"
                    :min="0"
                    :max="replayTotalDurationMs"
                    :step="500"
                    :value="Math.round(replayTimeMs)"
                    :style="{ '--progress': `${replayProgressPct}%` }"
                    aria-label="Línea de tiempo de la carrera"
                    @input="onScrubInput"
                  />
                </div>

                <span class="dock-clock dock-clock--muted">
                  {{ formatReplayClock(replayTotalDurationMs) }}
                </span>

                <span v-if="replayChunkLoading" class="dock-sync-dot" title="Cargando tramo..."></span>

                <label v-if="replayLaps.length > 0" class="dock-lap-select-wrap">
                  <span class="sr-only">Seleccionar vuelta</span>
                  <select
                    class="dock-lap-select"
                    :value="replayCurrentLap ?? replayLaps[0].lapNumber"
                    @change="onLapSelect"
                  >
                    <option v-for="l in replayLaps" :key="l.lapNumber" :value="l.lapNumber">
                      Vuelta {{ l.lapNumber }} de {{ session?.totalLaps ?? replayLaps.length }}
                    </option>
                  </select>
                </label>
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
                <span v-if="replayCurrentLap" class="muted">VUELTA {{ replayCurrentLap }}</span>
              </div>
              <div v-if="raceControl.length > 0" class="event-list">
                <div v-for="ev in raceControl" :key="ev.id" class="event-row">
                  <span class="event-lap" :title="ev.lap !== null ? `Vuelta ${ev.lap}` : undefined">
                    {{ ev.lap !== null ? `Vta. ${ev.lap}` : '—' }}
                  </span>
                  <div>
                    <span class="event-tag" :class="`event-tag--${ev.tone}`">{{ ev.tag }}</span>
                    <span class="event-msg">{{ ev.message }}</span>
                  </div>
                </div>
              </div>
              <div v-else class="panel-empty">
                Sin mensajes registrados en Control de Carrera.
              </div>
            </section>

            <section
              class="info-panel"
              :class="{ 'mobile-hidden': mobileTab !== 'stats' }"
            >
              <div class="info-panel__head">
                <span>DATOS DE SESIÓN</span>
                <span class="muted">{{ session?.isLiveNow ? 'TIEMPO REAL' : 'OPENF1' }}</span>
              </div>
              <div class="stats-grid">
                <div class="stat-cell">
                  <span class="stat-label">VUELTA RÁPIDA</span>
                  <strong class="stat-val stat-val--purple">
                    {{ telemetryStats.fastestLap?.time ?? '—' }}
                  </strong>
                  <span class="stat-sub">
                    {{
                      telemetryStats.fastestLap
                        ? `${telemetryStats.fastestLap.driverCode} — Vuelta ${telemetryStats.fastestLap.lapNumber}`
                        : 'Sin datos'
                    }}
                  </span>
                </div>
                <div class="stat-cell">
                  <span class="stat-label">VELOCIDAD PUNTA</span>
                  <strong class="stat-val">
                    {{ telemetryStats.topSpeed ? `${telemetryStats.topSpeed.speedKmh} KM/H` : '—' }}
                  </strong>
                  <span class="stat-sub">
                    {{ telemetryStats.topSpeed?.driverCode ?? 'Sin datos' }}
                  </span>
                </div>
                <div class="stat-cell">
                  <span class="stat-label">DUELO P1 VS P2</span>
                  <strong class="stat-val">{{ duelSummary.gap }}</strong>
                  <span class="stat-sub">{{ duelSummary.pair }}</span>
                </div>
                <div class="stat-cell">
                  <span class="stat-label">CLIMA EN PISTA</span>
                  <strong class="stat-val">
                    {{
                      session?.trackTemp !== null && session?.trackTemp !== undefined
                        ? `${session.trackTemp}°C PISTA`
                        : '—'
                    }}
                  </strong>
                  <span class="stat-sub">
                    AIRE {{ session?.airTemp !== null && session?.airTemp !== undefined ? `${session.airTemp}°C` : '—' }}
                    &nbsp; VIENTO
                    {{ session?.windSpeed !== null && session?.windSpeed !== undefined ? `${session.windSpeed} KM/H` : '—' }}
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

.live-error {
  padding-top: 1.25rem;
  color: #ff6b6b;
  font-size: 0.88rem;
  font-weight: 700;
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
  display: inline-flex;
  align-items: center;
  gap: 8px;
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

.replay-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.replay-btn:hover:not(:disabled) {
  opacity: 0.9;
}

/* Subtle video-style replay dock integrated at the bottom edge of LiveTrackMap */
.replay-dock {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0.44rem 0.9rem;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(9, 11, 15, 0.92);
}

.dock-icon-btn {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: none;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.88);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.15s ease, color 0.15s ease;
}

.dock-icon-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
}

.dock-speed-btn {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: rgba(255, 255, 255, 0.65);
  font-size: 0.66rem;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 3px;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.dock-speed-btn:hover {
  border-color: rgba(255, 255, 255, 0.25);
  color: #ffffff;
}

.dock-clock {
  font-size: 0.68rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.72);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex-shrink: 0;
}

.dock-clock--muted {
  color: rgba(255, 255, 255, 0.38);
}

.dock-scrubber-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  min-width: 60px;
}

.dock-scrubber {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  outline: none;
  cursor: pointer;
  background: linear-gradient(
    90deg,
    rgba(225, 6, 0, 0.85) 0%,
    rgba(225, 6, 0, 0.85) var(--progress, 0%),
    rgba(255, 255, 255, 0.14) var(--progress, 0%),
    rgba(255, 255, 255, 0.14) 100%
  );
  transition: height 0.12s ease;
}

.dock-scrubber:hover {
  height: 5px;
}

.dock-scrubber::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ffffff;
  border: 2px solid #e10600;
  cursor: pointer;
  transition: transform 0.12s ease;
}

.dock-scrubber:hover::-webkit-slider-thumb {
  transform: scale(1.2);
}

.dock-scrubber::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ffffff;
  border: 2px solid #e10600;
  cursor: pointer;
}

.dock-sync-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #38bdf8;
  flex-shrink: 0;
  animation: syncBlink 0.9s ease-in-out infinite;
}

@keyframes syncBlink {
  0%,
  100% {
    opacity: 0.95;
  }
  50% {
    opacity: 0.25;
  }
}

.dock-lap-select-wrap {
  flex-shrink: 0;
}

.dock-lap-select {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.88);
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  outline: none;
}

.dock-lap-select option {
  background: #101319;
  color: #ffffff;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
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
  padding-block: 1.2rem 2rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 464px;
  gap: 1.2rem;
  align-items: stretch;
}

.workspace__left {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  min-width: 0;
}

.workspace__right {
  min-width: 0;
  display: flex;
}

.mobile-seg {
  display: none;
}

.bottom-cards {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 1.2rem;
  flex: 1;
  min-height: 0;
}

.info-panel {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.info-panel__head {
  padding: 0.62rem 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--color-bg-panel-header);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 1.2px;
  flex-shrink: 0;
}

.event-list {
  flex: 1;
  min-height: 0;
  max-height: 222px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
}

.muted {
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.5);
}

.panel-empty {
  padding: 1.25rem 1rem;
  font-size: 0.82rem;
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
  font-size: 0.7rem;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.5);
  width: 46px;
  flex-shrink: 0;
  white-space: nowrap;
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

@media (max-width: 1180px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr) 360px;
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
  .race-bar__session,
  .dock-clock--muted {
    display: none;
  }
  .replay-dock {
    gap: 7px;
    padding: 0.4rem 0.65rem;
  }
  .workspace {
    grid-template-columns: minmax(0, 1fr);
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
