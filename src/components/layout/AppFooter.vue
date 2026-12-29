<script setup lang="ts">
const year = new Date().getFullYear();
</script>

<template>
  <footer class="app-footer">
    <div class="app-footer__inner container">
      <p class="app-footer__copy">&copy; {{ year }} F1.Net - Todos los derechos reservados.</p>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  background: var(--color-bg-footer);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-block: 1.5rem;
  margin-top: auto;
}

.app-footer__inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.app-footer__copy {
  color: rgba(255, 255, 255, 0.48);
  font-size: 0.86rem;
  font-weight: 600;
  letter-spacing: 0.7px;
}

@media (max-width: 720px) {
  .app-footer {
    padding-bottom: calc(4.8rem + env(safe-area-inset-bottom, 0px));
  }
}
</style>
