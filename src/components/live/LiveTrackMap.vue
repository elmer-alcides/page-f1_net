<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CircuitGeometry, FlagStatus, LiveDriverRow } from '@/types/f1';

const props = defineProps<{
  drivers: LiveDriverRow[];
  geometry: CircuitGeometry | null;
  locations: Map<number, { x: number; y: number }>;
  flagStatus: FlagStatus;
  yellowSectors?: number[];
  selectedCode: string | null;
  circuitName: string;
  countryName: string;
  loading?: boolean;
}>();

const emit = defineEmits<{
  (e: 'select', code: string): void;
}>();

const showZones = ref(true);
const showCorners = ref(true);

const SVG_W = 760;
const SVG_H = 400;
const PADDING = 46;
const LABEL_W = 42;
const LABEL_H = 19;

function rotatePoint(x: number, y: number, angleRad: number): { rx: number; ry: number } {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return {
    rx: x * cos - y * sin,
    ry: x * sin + y * cos,
  };
}

function buildPolylinePath(pts: Array<{ px: number; py: number }>, close = false): string {
  if (pts.length === 0) return '';
  const d = pts
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.px.toFixed(1)} ${pt.py.toFixed(1)}`)
    .join(' ');
  return close ? `${d} Z` : d;
}

function findClosestPointIndex(
  points: Array<{ px: number; py: number }>,
  tx: number,
  ty: number,
): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < points.length; i += 1) {
    const dx = points[i].px - tx;
    const dy = points[i].py - ty;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDist) {
      bestDist = d2;
      bestIdx = i;
    }
  }
  return bestIdx;
}

const projection = computed(() => {
  const geo = props.geometry;
  if (!geo || geo.x.length < 2 || geo.x.length !== geo.y.length) return null;

  const angleRad = ((geo.rotation || 0) * Math.PI) / 180;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const rotated: Array<{ rx: number; ry: number }> = [];
  for (let i = 0; i < geo.x.length; i += 1) {
    const pt = rotatePoint(geo.x[i], geo.y[i], angleRad);
    rotated.push(pt);
    if (pt.rx < minX) minX = pt.rx;
    if (pt.rx > maxX) maxX = pt.rx;
    if (pt.ry < minY) minY = pt.ry;
    if (pt.ry > maxY) maxY = pt.ry;
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const scale = Math.min((SVG_W - PADDING * 2) / spanX, (SVG_H - PADDING * 2) / spanY);
  const offsetX = (SVG_W - spanX * scale) / 2 - minX * scale;
  const offsetY = (SVG_H - spanY * scale) / 2 + maxY * scale;

  const project = (x: number, y: number) => {
    const { rx, ry } = rotatePoint(x, y, angleRad);
    return {
      px: rx * scale + offsetX,
      py: -ry * scale + offsetY,
    };
  };

  const points = rotated.map((pt) => ({
    px: pt.rx * scale + offsetX,
    py: -pt.ry * scale + offsetY,
  }));

  const pathD = buildPolylinePath(points, true);

  // Track center for pushing sector / corner labels cleanly outward
  const centerX = SVG_W / 2;
  const centerY = SVG_H / 2;

  // Split track into 3 real sectors using MultiViewer miniSectorsIndexes when available
  const n = points.length;
  const mini = geo.miniSectorsIndexes ?? [];
  let s1End = Math.floor(n / 3);
  let s2End = Math.floor((n * 2) / 3);
  if (mini.length >= 6) {
    s1End = Math.min(n - 2, Math.max(2, mini[Math.floor(mini.length / 3)]));
    s2End = Math.min(n - 1, Math.max(s1End + 2, mini[Math.floor((mini.length * 2) / 3)]));
  }

  const s1Pts = points.slice(0, s1End + 1);
  const s2Pts = points.slice(s1End, s2End + 1);
  const s3Pts = [...points.slice(s2End), points[0]];

  const makeSectorLabel = (pts: Array<{ px: number; py: number }>, label: string, color: string) => {
    const mid = pts[Math.floor(pts.length / 2)] ?? points[0];
    const vx = mid.px - centerX;
    const vy = mid.py - centerY;
    const vLen = Math.hypot(vx, vy) || 1;
    return {
      label,
      color,
      x: Math.max(22, Math.min(SVG_W - 22, mid.px + (vx / vLen) * 24)),
      y: Math.max(18, Math.min(SVG_H - 14, mid.py + (vy / vLen) * 24)),
    };
  };

  const sectors = [
    { id: 'S1', d: buildPolylinePath(s1Pts), color: '#f87171', badge: makeSectorLabel(s1Pts, 'S1', '#f87171') },
    { id: 'S2', d: buildPolylinePath(s2Pts), color: '#38bdf8', badge: makeSectorLabel(s2Pts, 'S2', '#38bdf8') },
    { id: 'S3', d: buildPolylinePath(s3Pts), color: '#fbbf24', badge: makeSectorLabel(s3Pts, 'S3', '#fbbf24') },
  ];

  // Project real official turns (T1..TN) pushed slightly outside the track curve
  const corners = (geo.corners ?? []).map((c) => {
    const pt = project(c.x, c.y);
    const vx = pt.px - centerX;
    const vy = pt.py - centerY;
    const vLen = Math.hypot(vx, vy) || 1;
    return {
      number: c.number,
      x: Math.max(14, Math.min(SVG_W - 14, pt.px + (vx / vLen) * 16)),
      y: Math.max(14, Math.min(SVG_H - 10, pt.py + (vy / vLen) * 16)),
    };
  });

  // Map marshal sectors to track point indices so yellow flags highlight exact real zones
  const marshalIndexMap = new Map<number, number>();
  for (const m of geo.marshalSectors ?? []) {
    const pt = project(m.x, m.y);
    marshalIndexMap.set(m.number, findClosestPointIndex(points, pt.px, pt.py));
  }

  // Perpendicular start/finish line across track at point 0
  const p0 = points[0];
  const pNext = points[Math.min(3, points.length - 1)];
  const dx = pNext.px - p0.px;
  const dy = pNext.py - p0.py;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 10;
  const ny = (dx / len) * 10;

  return {
    pathD,
    points,
    sectors,
    corners,
    marshalIndexMap,
    startLine: {
      x1: p0.px - nx,
      y1: p0.py - ny,
      x2: p0.px + nx,
      y2: p0.py + ny,
    },
    project,
  };
});

// Highlight exact marshal sector segments when OpenF1 race control reports yellow flags
const yellowSegmentPaths = computed<string[]>(() => {
  const proj = projection.value;
  const active = props.yellowSectors ?? [];
  if (!proj || active.length === 0) return [];

  const n = proj.points.length;
  const halfSpan = Math.max(8, Math.floor(n / 30));
  const paths: string[] = [];

  for (const sectorNum of active) {
    const centerIdx = proj.marshalIndexMap.get(sectorNum);
    if (centerIdx === undefined) continue;
    const seg: Array<{ px: number; py: number }> = [];
    for (let offset = -halfSpan; offset <= halfSpan; offset += 1) {
      const idx = (centerIdx + offset + n) % n;
      seg.push(proj.points[idx]);
    }
    paths.push(buildPolylinePath(seg));
  }

  return paths;
});

interface BoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function overlaps(a: BoxRect, b: BoxRect, margin = 3): boolean {
  return !(
    a.x + a.w + margin <= b.x ||
    b.x + b.w + margin <= a.x ||
    a.y + a.h + margin <= b.y ||
    b.y + b.h + margin <= a.y
  );
}

const carPositions = computed(() => {
  const proj = projection.value;
  if (!proj || props.locations.size === 0) return [];

  const visible = props.drivers.filter(
    (d, idx) =>
      (d.status === 'active' && (idx < 12 || d.code === props.selectedCode)) ||
      d.code === props.selectedCode,
  );

  const prioritized = [...visible].sort((a, b) => {
    if (a.code === props.selectedCode) return -1;
    if (b.code === props.selectedCode) return 1;
    return a.position - b.position;
  });

  // Pre-calculate projected car dots so labels also avoid covering another car's dot
  const projectedDots: Array<{ driverNumber: number; px: number; py: number }> = [];
  for (const d of prioritized) {
    const loc = props.locations.get(d.driverNumber);
    if (!loc) continue;
    const { px, py } = proj.project(loc.x, loc.y);
    projectedDots.push({ driverNumber: d.driverNumber, px, py });
  }
  const dotByDriver = new Map(projectedDots.map((p) => [p.driverNumber, p]));

  const placedBoxes: BoxRect[] = [];
  const items: Array<{
    code: string;
    color: string;
    x: number;
    y: number;
    lx: number;
    ly: number;
    cx: number;
    cy: number;
    status: 'active' | 'out';
    statusLabel: string;
  }> = [];

  // Two concentric rings of candidate offsets (near + far) prevent overlap even in 4-5 car packs
  const makeCandidates = (px: number, py: number): Array<{ x: number; y: number }> => {
    const hw = LABEL_W / 2;
    const hh = LABEL_H / 2;
    return [
      // Ring 1 (tight around car)
      { x: px + 11, y: py - hh },
      { x: px - LABEL_W - 11, y: py - hh },
      { x: px - hw, y: py - LABEL_H - 11 },
      { x: px - hw, y: py + 11 },
      { x: px + 10, y: py - LABEL_H - 8 },
      { x: px - LABEL_W - 10, y: py + 8 },
      { x: px + 10, y: py + 8 },
      { x: px - LABEL_W - 10, y: py - LABEL_H - 8 },
      // Ring 2 (stepped outward for tight packs)
      { x: px + 26, y: py - LABEL_H - 14 },
      { x: px - LABEL_W - 26, y: py - LABEL_H - 14 },
      { x: px + 26, y: py + 16 },
      { x: px - LABEL_W - 26, y: py + 16 },
      { x: px - hw, y: py - LABEL_H - 30 },
      { x: px - hw, y: py + 30 },
      { x: px + 44, y: py - hh },
      { x: px - LABEL_W - 44, y: py - hh },
    ];
  };

  for (const d of prioritized) {
    const dot = dotByDriver.get(d.driverNumber);
    if (!dot) continue;
    const { px, py } = dot;

    const candidates = makeCandidates(px, py);
    let best = candidates[0];
    let bestScore = Infinity;

    for (let i = 0; i < candidates.length; i += 1) {
      const c = candidates[i];
      const clampedX = Math.max(6, Math.min(SVG_W - LABEL_W - 6, c.x));
      const clampedY = Math.max(6, Math.min(SVG_H - LABEL_H - 6, c.y));
      const rect: BoxRect = { x: clampedX, y: clampedY, w: LABEL_W, h: LABEL_H };

      let score = i * 2; // Slight preference for closer ring positions
      for (const b of placedBoxes) {
        if (overlaps(rect, b, 3)) score += 1000;
      }
      for (const other of projectedDots) {
        const dotRect: BoxRect = { x: other.px - 6, y: other.py - 6, w: 12, h: 12 };
        if (overlaps(rect, dotRect, 1)) score += 120;
      }

      if (score < bestScore) {
        bestScore = score;
        best = { x: clampedX, y: clampedY };
        if (score < 20) break;
      }
    }

    placedBoxes.push({ x: best.x, y: best.y, w: LABEL_W, h: LABEL_H });

    items.push({
      code: d.code,
      color: d.teamColor,
      x: px,
      y: py,
      lx: best.x,
      ly: best.y,
      cx: best.x + LABEL_W / 2,
      cy: best.y + LABEL_H / 2,
      status: d.status,
      statusLabel: d.statusLabel ?? 'OUT',
    });
  }

  return items.reverse();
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
        <span class="map-panel__title">{{ circuitName ? circuitName.toUpperCase() : 'CIRCUITO' }}</span>
        <span v-if="countryName" class="map-panel__country">{{ countryName.toUpperCase() }}</span>
      </div>

      <div class="map-panel__right">
        <div v-if="projection" class="layer-toggles">
          <button
            type="button"
            class="layer-pill"
            :class="{ 'layer-pill--active': showZones }"
            @click="showZones = !showZones"
          >
            Sectores
          </button>
          <button
            v-if="projection.corners.length > 0"
            type="button"
            class="layer-pill"
            :class="{ 'layer-pill--active': showCorners }"
            @click="showCorners = !showCorners"
          >
            Curvas
          </button>
        </div>
        <slot name="controls" />
      </div>
    </div>

    <div class="map-panel__stage">
      <div v-if="flagStatus === 'yellow'" class="map-alert map-alert--yellow">
        BANDERA AMARILLA
        <template v-if="yellowSectors && yellowSectors.length > 0">
          — SECTOR {{ yellowSectors.join(', ') }}
        </template>
      </div>
      <div v-else-if="flagStatus === 'red'" class="map-alert map-alert--red">
        BANDERA ROJA — SESIÓN DETENIDA
      </div>

      <div v-if="projection && showZones" class="sector-legend" aria-hidden="true">
        <span class="legend-item"><i class="dot dot--s1"></i>S1</span>
        <span class="legend-item"><i class="dot dot--s2"></i>S2</span>
        <span class="legend-item"><i class="dot dot--s3"></i>S3</span>
      </div>

      <svg
        v-if="projection"
        :viewBox="`0 0 ${SVG_W} ${SVG_H}`"
        class="track-svg"
        role="img"
        :aria-label="`Trazado real de ${circuitName}`"
      >
        <!-- Outer asphalt casing -->
        <path
          :d="projection.pathD"
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          stroke-width="15"
          stroke-linejoin="round"
          stroke-linecap="round"
        />

        <!-- Base neutral track line or colored S1/S2/S3 real zones -->
        <template v-if="showZones">
          <path
            v-for="sec in projection.sectors"
            :key="sec.id"
            :d="sec.d"
            fill="none"
            :stroke="sec.color"
            stroke-width="3.6"
            stroke-linejoin="round"
            stroke-linecap="round"
            opacity="0.82"
          />
          <text
            v-for="sec in projection.sectors"
            :key="`${sec.id}-lbl`"
            :x="sec.badge.x"
            :y="sec.badge.y"
            text-anchor="middle"
            :fill="sec.badge.color"
            font-size="10"
            font-weight="900"
            letter-spacing="1"
            opacity="0.72"
          >
            {{ sec.badge.label }}
          </text>
        </template>
        <path
          v-else
          :d="projection.pathD"
          fill="none"
          stroke="#E2E6EE"
          stroke-width="3.5"
          stroke-linejoin="round"
          stroke-linecap="round"
        />

        <!-- Active yellow flag FIA marshal sectors -->
        <path
          v-for="(segD, idx) in yellowSegmentPaths"
          :key="`ys-${idx}`"
          :d="segD"
          fill="none"
          stroke="#FACC15"
          stroke-width="7"
          stroke-linejoin="round"
          stroke-linecap="round"
          class="yellow-sector--active"
        />

        <!-- Official corner numbers (T1..TN) -->
        <g v-if="showCorners" class="corners-layer" aria-hidden="true">
          <text
            v-for="c in projection.corners"
            :key="`c-${c.number}`"
            :x="c.x"
            :y="c.y"
            text-anchor="middle"
            fill="rgba(255,255,255,0.34)"
            font-size="8.5"
            font-weight="800"
          >
            T{{ c.number }}
          </text>
        </g>

        <!-- Start / Finish perpendicular line -->
        <line
          :x1="projection.startLine.x1"
          :y1="projection.startLine.y1"
          :x2="projection.startLine.x2"
          :y2="projection.startLine.y2"
          stroke="#E10600"
          stroke-width="4"
          stroke-linecap="round"
        />

        <!-- Real-time / Replay car nodes -->
        <g
          v-for="car in carPositions"
          :key="car.code"
          class="car-node"
          @click="emit('select', car.code)"
        >
          <template v-if="car.status === 'active'">
            <line
              :x1="car.x"
              :y1="car.y"
              :x2="car.cx"
              :y2="car.cy"
              :stroke="car.color"
              stroke-width="1"
              opacity="0.45"
            />
            <circle
              :cx="car.x"
              :cy="car.y"
              r="12"
              fill="none"
              :stroke="car.color"
              stroke-width="2"
              :opacity="selectedCode === car.code ? 0.95 : 0"
            />
            <circle
              :cx="car.x"
              :cy="car.y"
              :r="selectedCode === car.code ? 7.5 : 5.5"
              :fill="car.color"
              stroke="#050505"
              stroke-width="1.8"
            />
            <rect
              :x="car.lx"
              :y="car.ly"
              :width="LABEL_W"
              :height="LABEL_H"
              rx="3.5"
              fill="#0B0D11"
              :stroke="car.color"
              :stroke-width="selectedCode === car.code ? 2.2 : 1.3"
            />
            <text
              :x="car.lx + LABEL_W / 2"
              :y="car.ly + 13"
              text-anchor="middle"
              fill="#FFFFFF"
              font-size="10"
              font-weight="900"
            >
              {{ car.code }}
            </text>
          </template>

          <template v-else>
            <circle :cx="car.x" :cy="car.y" r="5.5" fill="#E10600" stroke="#FFFFFF" stroke-width="1.4" />
            <text
              :x="car.x"
              :y="car.y - 10"
              text-anchor="middle"
              fill="#FF6B6B"
              font-size="9.5"
              font-weight="900"
            >
              {{ car.code }} {{ car.statusLabel }}
            </text>
          </template>
        </g>
      </svg>

      <div v-else class="map-empty">
        {{ loading ? 'Cargando trazado oficial y telemetría...' : 'Trazado de telemetría no disponible para esta sesión.' }}
      </div>
    </div>

    <slot name="footer" />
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
  padding: 0.62rem 1.05rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--color-bg-panel-header);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.map-panel__title-group,
.map-panel__right {
  display: flex;
  align-items: center;
  gap: 8px;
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

.layer-toggles {
  display: inline-flex;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  padding: 2px;
  gap: 2px;
}

.layer-pill {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.48);
  font-size: 0.64rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  padding: 2px 7px;
  border-radius: 3px;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.layer-pill--active {
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
}

.map-panel__stage {
  position: relative;
  height: 468px;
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

.sector-legend {
  position: absolute;
  top: 10px;
  left: 12px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 3px 8px;
  border-radius: 4px;
  background: rgba(11, 13, 17, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.07);
  z-index: 2;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.64rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.65);
  letter-spacing: 0.6px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
}

.dot--s1 { background: #f87171; }
.dot--s2 { background: #38bdf8; }
.dot--s3 { background: #fbbf24; }

.track-svg {
  width: 100%;
  height: 100%;
  max-width: 760px;
}

.car-node {
  cursor: pointer;
}

.corners-layer {
  pointer-events: none;
}

.yellow-sector--active {
  animation: yellowPulse 0.9s ease-in-out infinite;
}

@keyframes yellowPulse {
  0%,
  100% {
    opacity: 0.92;
  }
  50% {
    opacity: 0.28;
  }
}

.map-empty {
  color: rgba(255, 255, 255, 0.55);
  font-size: 0.88rem;
  font-weight: 700;
  text-align: center;
  padding: 1rem;
}

.map-alert {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 5px 12px;
  border-radius: 4px;
  font-size: 0.72rem;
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
    height: 365px;
  }
}

@media (max-width: 640px) {
  .map-panel__stage {
    height: 220px;
    padding: 0.25rem;
  }
  .sector-legend {
    top: 6px;
    left: 6px;
    gap: 6px;
    padding: 2px 6px;
  }
  .map-alert {
    font-size: 0.6rem;
    padding: 4px 8px;
  }
}
</style>
