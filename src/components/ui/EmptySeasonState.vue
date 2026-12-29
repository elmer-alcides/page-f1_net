<script setup lang="ts">
defineProps<{
  title: string;
  description: string;
  badge?: string;
}>();
</script>

<template>
  <section class="empty-state">
    <span v-if="badge" class="empty-state__badge">{{ badge }}</span>
    <h3 class="empty-state__title">{{ title }}</h3>
    <p class="empty-state__desc">{{ description }}</p>
  </section>
</template>

<style scoped>
.empty-state {
  background: var(--color-bg-panel);
  border: 1px dashed rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  padding: 2rem 1.75rem;
  text-align: center;
}

.empty-state__badge {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: var(--color-accent);
  margin-bottom: 8px;
}

.empty-state__title {
  font-size: 1.25rem;
  font-weight: 900;
  text-transform: uppercase;
  margin-bottom: 6px;
}

.empty-state__desc {
  font-size: 0.92rem;
  color: var(--color-ink-muted);
  max-width: 560px;
  margin: 0 auto;
  line-height: 1.5;
}
</style>
