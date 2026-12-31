<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useSeasonTheme } from '@/composables/useSeasonTheme';
import { useLiveRace } from '@/composables/useLiveRace';
import F1NavIcon from '@/components/ui/F1NavIcon.vue';

const route = useRoute();
const { isNeutralBroadcast } = useSeasonTheme();
const { session, checkLiveSessionStatus } = useLiveRace();

const navItems: Array<{
  id: 'resumen' | 'pilotos' | 'constructores' | 'calendario';
  label: string;
  desktopLabel?: string;
  to: string;
}> = [
  { id: 'resumen', label: 'Resumen', to: '/' },
  { id: 'pilotos', label: 'Pilotos', to: '/pilotos' },
  { id: 'constructores', label: 'Equipos', desktopLabel: 'Constructores', to: '/constructores' },
  { id: 'calendario', label: 'Calendario', to: '/calendario' },
];

const hasActiveLive = computed(() => Boolean(session.value?.isLiveNow));

onMounted(() => {
  void checkLiveSessionStatus();
});

function isActive(to: string): boolean {
  if (route.name === 'not-found') return false;
  return to === '/' ? route.path === '/' : route.path.startsWith(to);
}
</script>

<template>
  <header class="app-header">
    <div class="app-header__inner container">
      <div class="app-header__left">
        <RouterLink to="/" class="brand">
          F1<span class="brand__dot" :class="{ 'brand__dot--neutral': isNeutralBroadcast }">.</span>NET
        </RouterLink>

        <nav class="desktop-nav" aria-label="Secciones principales">
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="desktop-nav__link"
            :class="{ 'desktop-nav__link--active': isActive(item.to) }"
          >
            {{ item.desktopLabel ?? item.label }}
          </RouterLink>
        </nav>
      </div>

      <RouterLink
        to="/en-vivo"
        class="live-cta"
        :class="hasActiveLive ? 'live-cta--active' : 'live-cta--idle'"
      >
        <span v-if="hasActiveLive" class="live-cta__dot" aria-hidden="true"></span>
        <span>{{ hasActiveLive ? 'EN VIVO' : 'SIN CARRERA EN VIVO' }}</span>
      </RouterLink>
    </div>
  </header>

  <!-- Fixed bottom navigation bar for mobile -->
  <nav class="mobile-bottom-nav" aria-label="Navegación móvil">
    <RouterLink
      v-for="item in navItems"
      :key="item.to"
      :to="item.to"
      class="mobile-bottom-nav__item"
      :class="{ 'mobile-bottom-nav__item--active': isActive(item.to) }"
    >
      <F1NavIcon :name="item.id" :active="isActive(item.to)" />
      <span class="mobile-bottom-nav__label">{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.app-header {
  background: var(--color-bg);
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
  position: sticky;
  top: 0;
  z-index: 40;
}

.app-header__inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-block: 0.9rem;
  gap: 1rem;
}

.app-header__left {
  display: flex;
  align-items: center;
  gap: 2.75rem;
}

.brand {
  font-size: 1.9rem;
  font-weight: 900;
  font-style: italic;
  letter-spacing: 1px;
  text-decoration: none;
  color: var(--color-ink);
  line-height: 1;
}

.brand__dot {
  color: var(--color-accent);
}

.brand__dot--neutral {
  color: var(--color-live);
}

.desktop-nav {
  display: flex;
  align-items: center;
  gap: 1.85rem;
}

.desktop-nav__link {
  color: var(--color-ink-muted);
  text-decoration: none;
  font-size: 0.92rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  padding: 0.4rem 0;
  border-bottom: 2px solid transparent;
  transition: color 0.18s ease, border-color 0.18s ease;
}

.desktop-nav__link:hover,
.desktop-nav__link--active {
  color: var(--color-ink);
}

.desktop-nav__link--active {
  border-bottom-color: var(--color-accent);
}

.live-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 1.1px;
  white-space: nowrap;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.live-cta:hover {
  transform: translateY(-1px);
}

.live-cta--active {
  background: var(--color-live);
  color: #ffffff;
  padding: 0.54rem 1.4rem;
  clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%);
  box-shadow: 0 0 18px rgba(225, 6, 0, 0.42);
}

.live-cta--idle {
  border: 1.5px solid rgba(255, 255, 255, 0.24);
  color: rgba(255, 255, 255, 0.78);
  padding: 0.46rem 1.15rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.03);
}

.live-cta__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.28);
  animation: livePulse 1.4s ease-in-out infinite;
}

@keyframes livePulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.2);
    opacity: 0.7;
  }
}

.mobile-bottom-nav {
  display: none;
}

@media (max-width: 1024px) {
  .app-header__left {
    gap: 1.75rem;
  }
  .brand {
    font-size: 1.7rem;
  }
  .desktop-nav {
    gap: 1.25rem;
  }
  .desktop-nav__link {
    font-size: 0.84rem;
  }
}

@media (max-width: 720px) {
  .desktop-nav {
    display: none;
  }
  .app-header__inner {
    padding-block: 0.72rem;
  }
  .brand {
    font-size: 1.45rem;
  }
  .live-cta--active {
    font-size: 0.72rem;
    padding: 0.38rem 0.9rem;
    clip-path: polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%);
  }
  .live-cta--idle {
    font-size: 0.68rem;
    padding: 0.36rem 0.75rem;
  }
  .mobile-bottom-nav {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 50;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    background: rgba(5, 5, 5, 0.96);
    backdrop-filter: blur(12px);
    border-top: 1px solid var(--color-border);
    padding: 0.45rem 0.5rem calc(0.5rem + env(safe-area-inset-bottom, 0px)) 0.5rem;
  }
  .mobile-bottom-nav__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    text-decoration: none;
    color: rgba(255, 255, 255, 0.46);
    padding: 0.2rem 0;
    transition: color 0.16s ease;
  }
  .mobile-bottom-nav__item--active {
    color: #ffffff;
  }
  .mobile-bottom-nav__label {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.3px;
  }
  .mobile-bottom-nav__item--active .mobile-bottom-nav__label {
    font-weight: 800;
  }
}
</style>
