import { ref } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import ResumenView from '@/views/ResumenView.vue';
import PilotosView from '@/views/PilotosView.vue';
import PilotoDetalleView from '@/views/PilotoDetalleView.vue';
import ConstructoresView from '@/views/ConstructoresView.vue';
import CalendarioView from '@/views/CalendarioView.vue';
import EnVivoView from '@/views/EnVivoView.vue';

export const activeTransitionDriverId = ref<string | null>(null);

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior() {
    return { top: 0 };
  },
  routes: [
    { path: '/', name: 'resumen', component: ResumenView },
    { path: '/pilotos', name: 'pilotos', component: PilotosView },
    { path: '/pilotos/:driverId', name: 'piloto-detalle', component: PilotoDetalleView },
    { path: '/constructores', name: 'constructores', component: ConstructoresView },
    { path: '/calendario', name: 'calendario', component: CalendarioView },
    { path: '/en-vivo', name: 'en-vivo', component: EnVivoView },
  ],
});

router.beforeResolve((to, from, next) => {
  const targetDriver =
    typeof to.params.driverId === 'string'
      ? to.params.driverId
      : typeof from.params.driverId === 'string'
        ? from.params.driverId
        : null;
  activeTransitionDriverId.value = targetDriver;

  const doc = document as Document & {
    startViewTransition?: (cb: () => void | Promise<void>) => { finished: Promise<void> };
  };
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (!doc.startViewTransition || prefersReduced || to.path === from.path) {
    next();
    return;
  }

  doc.startViewTransition(() => {
    next();
  });
});

export default router;
