<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import type { FlagStatus, LiveDriverRow } from '@/types/f1';

const props = defineProps<{
  drivers: LiveDriverRow[];
  flagStatus: FlagStatus;
  selectedCode: string | null;
  circuitName: string;
  countryName: string;
}>();

const emit = defineEmits<{
  (e: 'select', code: string): void;
}>();

const pathRef = ref<SVGPathElement | null>(null);
const carPositions = ref<
  Array<{
    code: string;
    color: string;
    x: number;
    y: number;
    lx: number;
    ly: number;
    status: 'active' | 'out';
  }>
>([]);

const progressMap = new Map<string, number>();
let rafId = 0;
let lastTime = 0;

function tick(now: number) {
  const path = pathRef.value;
  if (!path) {
    rafId = requestAnimationFrame(tick);
    return;
  }

  const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
  lastTime = now;

  const totalLen = path.getTotalLength();
  const speedMult = props.flagStatus === 'red' ? 0 : props.flagStatus === 'yellow' ? 0.35 : 1;

  const visible = props.drivers.filter((d, idx) => idx < 12 || d.code === props.selectedCode || d.status === 'out');

  carPositions.value = visible.map((d) => {
    const prev = progressMap.get(d.code) ?? d.trackProgress;
    const next = d.status === 'active' ? (prev + d.speedFactor * speedMult * dt) % 1 : prev;
    progressMap.set(d.code, next);

    const pt = path.getPointAtLength(next * totalLen);
    let lx = pt.x + 12;
    let ly = pt.y - 11;
    if (lx + 48 > 752) lx = pt.x - 58;
    if (ly < 6) ly = pt.y + 12;
    if (ly + 24 > 394) ly = pt.y - 32;

    return {
      code: d.code,
      color: d.teamColor,
      x: pt.x,
      y: pt.y,
      lx,
      ly,
      status: d.status,
    };
  });

  rafId = requestAnimationFrame(tick);
}

onMounted(() => {
  rafId = requestAnimationFrame(tick);
});

onUnmounted(() => {
  cancelAnimationFrame(rafId);
});
</script>

<template>
  <section
    class="map-panel"
    :class="{
      'map-panel--yellow': flagStatus === 'yellow',
      'map-panel--red': flagStatus === 'red',
    }"
  >
    <div class="map-panel__header">
      <div class="map-panel__title-group">
        <span class="map-panel__title">{{ circuitName.toUpperCase() }}</span>
        <span class="map-panel__country">{{ countryName.toUpperCase() }}</span>
      </div>
      <slot name="controls" />
    </div>

    <div class="map-panel__stage">
      <div
        v-if="flagStatus === 'yellow'"
        class="map-alert map-alert--yellow"
      >
        BANDERA AMARILLA SECTOR 2 — REDUCIR VELOCIDAD
      </div>
      <div
        v-else-if="flagStatus === 'red'"
        class="map-alert map-alert--red"
      >
        BANDERA ROJA — SESIÓN DETENIDA
      </div>

      <svg viewBox="0 0 760 400" class="track-svg" role="img" aria-label="Mapa de pista en vivo">
        <path
          d="M 105 330 L 258 222 L 188 142 C 164 112 182 82 225 62 L 288 38 C 316 28 334 45 318 70 L 300 100 C 284 126 306 150 346 155 L 452 162 L 528 128 L 668 54 C 696 42 714 64 700 90 L 652 164 C 634 190 600 188 575 170 L 516 138 L 428 252 C 408 278 374 274 350 252 L 298 214 C 276 202 252 214 232 234 L 118 350 C 96 370 78 348 105 330 Z"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          stroke-width="18"
          stroke-linejoin="round"
          stroke-linecap="round"
        />

        <path
          ref="pathRef"
          d="M 105 330 L 258 222 L 188 142 C 164 112 182 82 225 62 L 288 38 C 316 28 334 45 318 70 L 300 100 C 284 126 306 150 346 155 L 452 162 L 528 128 L 668 54 C 696 42 714 64 700 90 L 652 164 C 634 190 600 188 575 170 L 516 138 L 428 252 C 408 278 374 274 350 252 L 298 214 C 276 202 252 214 232 234 L 118 350 C 96 370 78 348 105 330 Z"
          fill="none"
          stroke="#E2E6EE"
          stroke-width="4"
          stroke-linejoin="round"
          stroke-linecap="round"
        />

        <path
          d="M 528 128 L 668 54 C 696 42 714 64 700 90 L 652 164 C 634 190 600 188 575 170 L 516 138"
          fill="none"
          stroke="#FACC15"
          stroke-width="7"
          stroke-linejoin="round"
          stroke-linecap="round"
          :class="{ 'yellow-sector--active': flagStatus === 'yellow' }"
          :opacity="flagStatus === 'yellow' ? 0.9 : 0"
        />

        <path
          d="M 528 128 L 668 54"
          fill="none"
          stroke="#00D26A"
          stroke-width="4.5"
          stroke-dasharray="10 6"
          :opacity="flagStatus === 'green' ? 0.85 : 0.15"
        />
        <text
          x="556"
          y="64"
          fill="#00D26A"
          font-size="11"
          font-weight="900"
          letter-spacing="1.2"
          :opacity="flagStatus === 'green' ? 1 : 0.25"
        >
          ZONA DRS
        </text>

        <line x1="184" y1="264" x2="206" y2="290" stroke="#E10600" stroke-width="5" />

        <text x="164" y="42" fill="rgba(255,255,255,0.42)" font-size="12" font-weight="800" letter-spacing="1.4">
          SECTOR 1
        </text>
        <text
          x="646"
          y="218"
          :fill="flagStatus === 'yellow' ? '#FACC15' : 'rgba(255,255,255,0.42)'"
          font-size="12"
          font-weight="800"
          letter-spacing="1.4"
        >
          SECTOR 2
        </text>
        <text x="150" y="382" fill="rgba(255,255,255,0.42)" font-size="12" font-weight="800" letter-spacing="1.4">
          RECTA DE META
        </text>

        <g
          v-for="car in carPositions"
          :key="car.code"
          class="car-node"
          @click="emit('select', car.code)"
        >
          <template v-if="car.status === 'active'">
            <circle
              :cx="car.x"
              :cy="car.y"
              r="14"
              fill="none"
              :stroke="car.color"
              stroke-width="2"
              :opacity="selectedCode === car.code ? 0.95 : 0"
            />
            <circle
              :cx="car.x"
              :cy="car.y"
              :r="selectedCode === car.code ? 9.5 : 7.5"
              :fill="car.color"
              stroke="#050505"
              stroke-width="2.2"
            />
            <rect
              :x="car.lx"
              :y="car.ly"
              width="46"
              height="22"
              rx="4"
              fill="#0B0D11"
              :stroke="car.color"
              :stroke-width="selectedCode === car.code ? 2.4 : 1.5"
            />
            <text
              :x="car.lx + 23"
              :y="car.ly + 15"
              text-anchor="middle"
              fill="#FFFFFF"
              font-size="11"
              font-weight="900"
            >
              {{ car.code }}
            </text>
          </template>

          <template v-else>
            <circle :cx="car.x" :cy="car.y" r="7" fill="#E10600" stroke="#FFFFFF" stroke-width="1.5" />
            <text
              :x="car.x"
              :y="car.y - 11"
              text-anchor="middle"
              fill="#FF6B6B"
              font-size="10"
              font-weight="900"
            >
              {{ car.code }} OUT
            </text>
          </template>
        </g>
      </svg>
    </div>
  </section>
</template>

<style scoped>
.map-panel {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  transition: border-color 0.25s ease;
}

.map-panel--yellow {
  border-color: rgba(250, 204, 21, 0.5);
}

.map-panel--red {
  border-color: rgba(225, 6, 0, 0.7);
}

.map-panel__header {
  padding: 0.68rem 1.15rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--color-bg-panel-header);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.map-panel__title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.map-panel__title {
  font-size: 0.8rem;
  font-weight: 900;
  letter-spacing: 1.3px;
}

.map-panel__country {
  font-size: 0.68rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.55);
  background: rgba(255, 255, 255, 0.06);
  padding: 2px 8px;
  border-radius: 3px;
  letter-spacing: 0.8px;
}

.map-panel__stage {
  position: relative;
  height: 500px;
  background:
    radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.035) 0%, rgba(11, 13, 17, 0) 68%),
    linear-gradient(rgba(255, 255, 255, 0.028) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.028) 1px, transparent 1px);
  background-size: 100% 100%, 34px 34px, 34px 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 1rem;
}

.track-svg {
  width: 100%;
  height: 100%;
  max-width: 760px;
}

.car-node {
  cursor: pointer;
}

.yellow-sector--active {
  animation: yellowBlink 0.9s ease-in-out infinite;
}

@keyframes yellowBlink {
  0%,
  100% {
    opacity: 0.95;
  }
  50% {
    opacity: 0.3;
  }
}

.map-alert {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 14px;
  border-radius: 4px;
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 1px;
  text-transform: uppercase;
  z-index: 4;
  white-space: nowrap;
}

.map-alert--yellow {
  background: rgba(250, 204, 21, 0.16);
  border: 1px solid #facc15;
  color: #facc15;
}

.map-alert--red {
  background: #e10600;
  border: 1px solid #ff4d4d;
  color: #ffffff;
  box-shadow: 0 6px 24px rgba(225, 6, 0, 0.45);
}

@media (max-width: 1024px) {
  .map-panel__stage {
    height: 390px;
  }
}

@media (max-width: 640px) {
  .map-panel__stage {
    height: 220px;
    padding: 0.25rem;
  }
  .map-alert {
    font-size: 0.62rem;
    padding: 4px 10px;
  }
}
</style>
