import { createRouter, createWebHashHistory } from 'vue-router';
import ResumenView from '@/views/ResumenView.vue';
import PilotosView from '@/views/PilotosView.vue';
import PilotoDetalleView from '@/views/PilotoDetalleView.vue';
import ConstructoresView from '@/views/ConstructoresView.vue';
import CalendarioView from '@/views/CalendarioView.vue';
import EnVivoView from '@/views/EnVivoView.vue';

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

export default router;
