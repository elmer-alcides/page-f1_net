<script setup lang="ts">
import type { LiveDriverRow } from '@/types/f1';
import TeamEmblem from '@/components/ui/TeamEmblem.vue';

defineProps<{
  rows: LiveDriverRow[];
  gapMode: 'int' | 'leader';
  selectedCode: string | null;
}>();

const emit = defineEmits<{
  (e: 'update:gapMode', mode: 'int' | 'leader'): void;
  (e: 'select', code: string): void;
}>();
</script>

<template>
  <aside class="tower">
    <div class="tower__header">
      <span class="tower__title">POSICIONES EN VIVO</span>
      <div class="pill-group">
        <button
          type="button"
          class="pill"
          :class="{ 'pill--active': gapMode === 'int' }"
          @click="emit('update:gapMode', 'int')"
        >
          Int
        </button>
        <button
          type="button"
          class="pill"
          :class="{ 'pill--active': gapMode === 'leader' }"
          @click="emit('update:gapMode', 'leader')"
        >
          Líder
        </button>
      </div>
    </div>

    <div class="timing-row timing-row--head">
      <span>POS</span>
      <span>PILOTO</span>
      <span>{{ gapMode === 'leader' ? 'LÍDER' : 'INT' }}</span>
      <span>GOMA</span>
      <span class="col-lap">ÚLT. V.</span>
    </div>

    <div class="tower__list">
      <div
        v-for="(row, idx) in rows"
        :key="row.code"
        class="timing-row timing-row--driver"
        :class="{
          'timing-row--leader': idx === 0 && row.status === 'active',
          'timing-row--selected': selectedCode === row.code,
          'timing-row--out': row.status === 'out',
          'timing-row--up': row.delta === 'up',
          'timing-row--down': row.delta === 'down',
        }"
        @click="emit('select', row.code)"
      >
        <span class="col-pos" :class="{ 'col-pos--top': idx < 10 && row.status === 'active' }">
          {{ row.status === 'out' ? '—' : String(row.position).padStart(2, '0') }}
        </span>

        <span class="col-driver">
          <span class="team-bar" :style="{ background: row.teamColor }"></span>
          <TeamEmblem :team-slug="row.teamSlug" size="xs" />
          <span>{{ row.code }}</span>
          <span v-if="row.delta === 'up'" class="delta delta--up">▲</span>
          <span v-else-if="row.delta === 'down'" class="delta delta--down">▼</span>
        </span>

        <span class="col-gap">
          <span v-if="row.status === 'out'" class="out-pill">OUT</span>
          <strong v-else-if="idx === 0">LÍDER</strong>
          <span v-else>
            +{{ (gapMode === 'leader' ? row.gapToLeader : row.interval).toFixed(3) }}
          </span>
        </span>

        <span class="col-tyre">
          <span v-if="row.status === 'out'" class="box-label">BOX</span>
          <template v-else>
            <span class="tyre" :class="`tyre--${row.tyre.toLowerCase()}`">{{ row.tyre }}</span>
            <span class="stint">{{ row.stintLaps }}V</span>
          </template>
        </span>

        <span
          class="col-lap"
          :class="{
            'lap--purple': row.lapHighlight === 'purple',
            'lap--green': row.lapHighlight === 'green',
            'lap--out': row.status === 'out',
          }"
        >
          {{ row.lastLap }}
        </span>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.tower {
  background: var(--color-bg-panel);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.tower__header {
  padding: 0.68rem 1.05rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--color-bg-panel-header);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.tower__title {
  font-size: 0.8rem;
  font-weight: 900;
  letter-spacing: 1.3px;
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
  padding: 3px 9px;
  border-radius: 3px;
  color: rgba(255, 255, 255, 0.6);
  background: transparent;
  border: none;
  cursor: pointer;
}

.pill--active {
  background: #ffffff;
  color: #050505;
}

.tower__list {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.18) transparent;
}

.timing-row {
  display: grid;
  grid-template-columns: 30px 116px 78px 64px 76px;
  align-items: center;
  padding: 0.34rem 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.055);
  gap: 6px;
  font-size: 0.82rem;
  min-height: 33px;
}

.timing-row:last-child {
  border-bottom: none;
}

.timing-row--head {
  font-size: 0.65rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.45);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  background: rgba(255, 255, 255, 0.02);
  min-height: 28px;
}

.timing-row--driver {
  cursor: pointer;
  transition: background 0.15s ease;
}

.timing-row--driver:hover {
  background: rgba(255, 255, 255, 0.05);
}

.timing-row--leader {
  background: rgba(255, 255, 255, 0.03);
}

.timing-row--selected {
  background: rgba(255, 255, 255, 0.09) !important;
  box-shadow: inset 2px 0 0 #ffffff;
}

.timing-row--out {
  opacity: 0.45;
  background: rgba(225, 6, 0, 0.04);
}

.timing-row--up {
  animation: flashUp 1.2s ease-out;
}

.timing-row--down {
  animation: flashDown 1.2s ease-out;
}

@keyframes flashUp {
  0% {
    background: rgba(0, 210, 106, 0.28);
  }
  100% {
    background: transparent;
  }
}

@keyframes flashDown {
  0% {
    background: rgba(225, 6, 0, 0.24);
  }
  100% {
    background: transparent;
  }
}

.col-pos {
  font-weight: 800;
  color: rgba(255, 255, 255, 0.52);
}

.col-pos--top {
  color: #ffffff;
}

.col-driver {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 900;
}

.team-bar {
  width: 3px;
  height: 13px;
  flex-shrink: 0;
}

.delta {
  font-size: 0.64rem;
  font-weight: 900;
}

.delta--up {
  color: var(--color-flag-green);
}

.delta--down {
  color: var(--color-live);
}

.col-gap {
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9);
}

.out-pill {
  display: inline-block;
  background: rgba(225, 6, 0, 0.2);
  border: 1px solid rgba(225, 6, 0, 0.55);
  color: #ff6b6b;
  font-size: 0.65rem;
  font-weight: 900;
  letter-spacing: 0.7px;
  padding: 1px 6px;
  border-radius: 3px;
}

.col-tyre {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.box-label {
  font-size: 0.68rem;
  color: rgba(255, 255, 255, 0.45);
}

.tyre {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.65rem;
  font-weight: 900;
  border: 2px solid;
  background: rgba(0, 0, 0, 0.7);
}

.tyre--s {
  border-color: #ff3333;
  color: #ff3333;
}
.tyre--m {
  border-color: #ffd12e;
  color: #ffd12e;
}
.tyre--h {
  border-color: #e8e8e8;
  color: #e8e8e8;
}
.tyre--i {
  border-color: #00d26a;
  color: #00d26a;
}
.tyre--w {
  border-color: #38bdf8;
  color: #38bdf8;
}

.stint {
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.55);
}

.col-lap {
  text-align: right;
  font-weight: 700;
}

.lap--purple {
  color: var(--color-fastest);
  font-weight: 900;
}

.lap--green {
  color: var(--color-flag-green);
}

.lap--out {
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.48);
}

@media (max-width: 1120px) and (min-width: 821px) {
  .timing-row {
    grid-template-columns: 26px 1fr 70px 44px;
  }
  .col-lap,
  .stint {
    display: none;
  }
}

@media (max-width: 820px) {
  .timing-row {
    grid-template-columns: 26px 1fr 68px 46px 68px;
    padding-inline: 0.8rem;
    font-size: 0.78rem;
  }
  .stint {
    display: none;
  }
}
</style>
