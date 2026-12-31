import { nextTick, ref } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import ResumenView from '@/views/ResumenView.vue';
import PilotosView from '@/views/PilotosView.vue';
import PilotoDetalleView from '@/views/PilotoDetalleView.vue';
import ConstructoresView from '@/views/ConstructoresView.vue';
import CalendarioView from '@/views/CalendarioView.vue';
import EnVivoView from '@/views/EnVivoView.vue';
import NotFoundView from '@/views/NotFoundView.vue';

export const activeTransitionDriverId = ref<string | null>(null);
const savedScrollByPath = new Map<string, number>();

const ROUTE_META: Record<string, { title: string; description: string }> = {
  resumen: {
    title: 'F1.Net — Temporada 2026 | Clasificación, Pilotos y Calendario',
    description:
      'Resumen del campeonato 2026 de Fórmula 1: líderes de temporada, podio, top 3 escuderías y clasificación general.',
  },
  pilotos: {
    title: 'Pilotos F1 2026 — Parrilla Oficial y Puntos | F1.Net',
    description:
      'Todos los pilotos de la parrilla oficial 2026 de Fórmula 1 con sus monoplazas, puntos y posiciones.',
  },
  constructores: {
    title: 'Constructores F1 2026 — Escuderías y Monoplazas | F1.Net',
    description:
      'Campeonato de constructores 2026 de Fórmula 1: todas las escuderías, pilotos titulares, reservas y puntos.',
  },
  calendario: {
    title: 'Calendario F1 2026 — Circuitos y Ganadores | F1.Net',
    description:
      'Calendario completo de Grandes Premios 2026 de Fórmula 1 con trazados de circuitos, fechas y ganadores.',
  },
  'en-vivo': {
    title: 'F1 En Vivo — Telemetría y Posiciones | F1.Net',
    description:
      'Seguimiento de sesión en vivo de Fórmula 1: posiciones, intervalos, neumáticos y estado de pista.',
  },
  'not-found': {
    title: '404 — Página no encontrada | F1.Net',
    description: 'La ruta solicitada no existe en F1.Net.',
  },
};

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    if (from.name === 'piloto-detalle' && savedScrollByPath.has(to.path)) {
      const top = savedScrollByPath.get(to.path) ?? 0;
      savedScrollByPath.delete(to.path);
      return { top };
    }
    return { top: 0 };
  },
  routes: [
    { path: '/', name: 'resumen', component: ResumenView },
    { path: '/pilotos', name: 'pilotos', component: PilotosView },
    { path: '/pilotos/:driverId', name: 'piloto-detalle', component: PilotoDetalleView },
    { path: '/constructores', name: 'constructores', component: ConstructoresView },
    { path: '/calendario', name: 'calendario', component: CalendarioView },
    { path: '/en-vivo', name: 'en-vivo', component: EnVivoView },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
  ],
});

let pendingTransitionResolve: (() => void) | null = null;

router.beforeResolve(async (to, from) => {
  // Remember scroll position when entering driver detail so returning lands back on the same section
  if (to.name === 'piloto-detalle' && from.name && from.name !== 'piloto-detalle') {
    savedScrollByPath.set(from.path, window.scrollY);
  }

  // Only morph when explicitly triggered by a visual card click (or returning from detail)
  if (from.name === 'piloto-detalle' && typeof from.params.driverId === 'string') {
    activeTransitionDriverId.value = from.params.driverId;
  } else if (to.name !== 'piloto-detalle') {
    activeTransitionDriverId.value = null;
  }

  const doc = document as Document & {
    startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> };
  };
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (!doc.startViewTransition || prefersReduced || to.path === from.path) {
    return;
  }

  // Flush reactive view-transition-name onto the source card BEFORE the browser captures the old snapshot
  await nextTick();

  await new Promise<void>((resolveReady) => {
    const transition = doc.startViewTransition!(
      () =>
        new Promise<void>((resolveUpdate) => {
          pendingTransitionResolve = resolveUpdate;
          resolveReady();
        }),
    );
    transition.finished
      .catch(() => {})
      .finally(() => {
        if (!to.params.driverId) {
          activeTransitionDriverId.value = null;
        }
      });
  });
});

router.afterEach(async (to) => {
  if (pendingTransitionResolve) {
    await nextTick();
    pendingTransitionResolve();
    pendingTransitionResolve = null;
  }

  // Dynamic SEO title & meta description per route
  if (typeof document !== 'undefined') {
    const name = String(to.name || '');
    if (name === 'piloto-detalle' && typeof to.params.driverId === 'string') {
      const slug = to.params.driverId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      document.title = `${slug} — Estadísticas F1 2026 | F1.Net`;
      const desc = document.querySelector('meta[name="description"]');
      if (desc) {
        desc.setAttribute(
          'content',
          `Ficha técnica, puntos, victorias y resultados por Gran Premio de ${slug} en la temporada 2026 de Fórmula 1.`,
        );
      }
    } else if (ROUTE_META[name]) {
      document.title = ROUTE_META[name].title;
      const desc = document.querySelector('meta[name="description"]');
      if (desc) desc.setAttribute('content', ROUTE_META[name].description);
    }
  }
});

export default router;
