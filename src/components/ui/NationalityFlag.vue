<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    code: string;
    size?: number;
  }>(),
  { size: 22 },
);

const flagUrl = computed(() => {
  const lower = props.code.toLowerCase();
  if (!lower || lower === 'un') return null;
  return `https://flagcdn.com/w80/${lower}.png`;
});
</script>

<template>
  <span
    class="nat-flag"
    :style="{ width: `${size}px`, height: `${size}px` }"
    :title="code"
  >
    <img v-if="flagUrl" :src="flagUrl" :alt="code" class="nat-flag__img" decoding="sync" />
    <span v-else class="nat-flag__code">{{ code }}</span>
  </span>
</template>

<style scoped>
.nat-flag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  overflow: hidden;
  border: 1.5px solid rgba(255, 255, 255, 0.32);
  background: #141821;
  flex-shrink: 0;
}

.nat-flag__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.nat-flag__code {
  font-size: 0.55rem;
  font-weight: 900;
  color: #ffffff;
}
</style>
