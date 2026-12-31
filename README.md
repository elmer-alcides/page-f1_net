<div align="center">

# F1.NET — Temporada 2026

**Dashboard interactivo de Fórmula 1 con datos oficiales en tiempo real, telemetría de circuitos y reproductor de replay vuelta por vuelta.**

![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883?style=flat-square&logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vite+](https://img.shields.io/badge/Vite+-1.12-646cff?style=flat-square&logo=vite&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-runtime-000000?style=flat-square&logo=bun&logoColor=white)
![APIs](https://img.shields.io/badge/APIs-Jolpica%20%7C%20OpenF1%20%7C%20MultiViewer-e10600?style=flat-square)

<br />

<img src="docs/screenshots/resumen.png" alt="F1.Net — Vista de Resumen con podio, líderes y clasificación general" width="100%" />

</div>

---

## Inicio rápido

Requisitos previos: [Bun](https://bun.sh/) instalado. No requiere claves de API ni archivo `.env`.

```bash
# 1. Instalar dependencias
bun install

# 2. Levantar el servidor de desarrollo (http://localhost:5173)
bun run dev

# 3. Ejecutar pruebas, verificación de tipos y build de producción
bun run test && bunx vue-tsc --noEmit && bun run build
```

---

## Telemetría en Vivo y Reproductor de Replay

La vista **`/en-vivo`** utiliza una paleta neutral de transmisión (independiente del color del líder del campeonato) y consume telemetría real de **OpenF1** junto con la geometría oficial de cada circuito vía **MultiViewer**:

<img src="docs/screenshots/en-vivo.png" alt="F1.Net — Telemetría en vivo y replay interactivo de Yas Marina" width="100%" />

- **Trazado real por circuito:** proyecta coordenadas oficiales `(x, y)` con rotación real, sectores coloreados (`S1 / S2 / S3`), numeración oficial de curvas (`T1..TN`) y resaltado de sectores de comisarios ante banderas amarillas.
- **Movimiento fluido a 60 FPS:** interpola linealmente las muestras reales de `/location` entre timestamps consecutivos, con separación 2D de etiquetas para evitar solapamientos.
- **Reproductor tipo video en carreras finalizadas:** barra de progreso (*scrubber*), selector de vuelta (`Vuelta 1..N`), velocidad (`1x / 2x / 4x`) y carga por tramos de vuelta bajo demanda con precarga automática de la vuelta siguiente.
- **Sincronización total al instante elegido:** al saltar a cualquier vuelta se actualizan en sincronía las posiciones en pista, la torre de 22 pilotos (`INT / LÍDER`), los compuestos/edad de neumáticos, los abandonos (`DNF / DNS / DSQ`), Control de Carrera y banderas.

---

## Recorrido por las vistas

<table>
  <tr>
    <td width="50%">
      <strong>Parrilla de Pilotos (<code>/pilotos</code>)</strong><br />
      <sub>Los pilotos oficiales de la temporada con degradados por escudería, monoplazas, banderas y vista de detalle con estadísticas y resultados carrera por carrera.</sub>
      <br /><br />
      <img src="docs/screenshots/pilotos.png" alt="F1.Net — Parrilla de pilotos" />
    </td>
    <td width="50%">
      <strong>Constructores (<code>/constructores</code>)</strong><br />
      <sub>Las 11 escuderías 2026 con monoplazas, emblemas oficiales, conteo de victorias y alineación titular con puntuación individual.</sub>
      <br /><br />
      <img src="docs/screenshots/constructores.png" alt="F1.Net — Campeonato de constructores" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Calendario de Grandes Premios (<code>/calendario</code>)</strong><br />
      <sub>Carrera destacada y las 23 rondas con trazados oficiales en sus tres estados: <em>Completada</em> (con ganador), <em>Próxima</em> y <em>Por disputar</em>.</sub>
      <br /><br />
      <img src="docs/screenshots/calendario.png" alt="F1.Net — Calendario de circuitos" />
    </td>
    <td width="50%">
      <strong>Resumen del Campeonato (<code>/</code>)</strong><br />
      <sub>Bento hero con la ronda activa, Top 3 de pilotos y constructores, podio escalonado, tema dinámico según la escudería líder y clasificación general.</sub>
      <br /><br />
      <img src="docs/screenshots/resumen.png" alt="F1.Net — Resumen del campeonato" />
    </td>
  </tr>
</table>

### Mapa de rutas

| Ruta | Vista | Descripción |
| :--- | :--- | :--- |
| `/` | `ResumenView` | Podio de líderes, bento hero de temporada y clasificación general. |
| `/pilotos` | `PilotosView` | Parrilla completa con transición *View Transitions* hacia el detalle. |
| `/pilotos/:driverId` | `PilotoDetalleView` | Ficha técnica, KPIs y resultados carrera por carrera desde Jolpica. |
| `/constructores` | `ConstructoresView` | Ranking de las 11 escuderías con monoplazas y pilotos asignados. |
| `/calendario` | `CalendarioView` | Próxima/última ronda destacada y calendario completo de circuitos. |
| `/en-vivo` | `EnVivoView` | Telemetría en vivo (polling 10 s) o reproductor de replay de última sesión. |
| `/:pathMatch(.*)*` | `NotFoundView` | Pantalla 404 neutral a pantalla completa con retorno al inicio. |

---

## Arquitectura técnica

### Stack

| Capa | Tecnología | Uso principal |
| :--- | :--- | :--- |
| **UI & Enrutado** | Vue 3 (`3.5`), TypeScript (`5.8`), Vue Router (`4.5`) | Vistas reactivas, *View Transitions* y tipado estricto. |
| **Tooling & Tests** | Vite+ (`vp 1.12`), `vue-tsc`, Vitest | Dev server, build optimizado, typecheck y pruebas unitarias. |
| **Runtime** | Bun | Gestión de dependencias (`bun.lock`) y ejecución de scripts. |
| **Estilos & Assets** | CSS Custom Properties, `@fontsource`, `@lucide/vue` | Fuentes self-hosted (`Titillium Web`, `Caveat`), assets `.webp`/`.svg` locales y acento dinámico (`--color-accent`). |

### APIs públicas y estrategia de datos

Todas las APIs son gratuitas y de acceso público (sin necesidad de API key):

| Proveedor | Base URL | Endpoints consumidos | Estrategia de resiliencia |
| :--- | :--- | :--- | :--- |
| **Jolpica F1** | `https://api.jolpi.ca/ergast/f1/current` | `/driverStandings`, `/constructorStandings`, `/.json`, `/results/1`, `/drivers/:id/results` | Caché *Stale-While-Revalidate* en `localStorage` + snapshot síncrono inicial para evitar parpadeos al cargar. |
| **OpenF1** | `https://api.openf1.org/v1` | `/sessions`, `/meetings`, `/drivers`, `/session_result`, `/laps`, `/position`, `/intervals`, `/stints`, `/race_control`, `/weather`, `/location` | Cola de ritmo (`~2.6 req/s`), deduplicación de peticiones en vuelo, reintento exponencial ante `HTTP 429` y persistencia en **IndexedDB** (24 h para sesiones finalizadas). |
| **MultiViewer** | `circuit_info_url` (provisto por OpenF1) | `/api/v1/circuits/:key/:year` | Geometría oficial `(x, y)`, rotación, curvas (`corners`), sectores (`miniSectorsIndexes`) y sectores de comisarios (`marshalSectors`), cacheada en IndexedDB. |

### Flujo de caché y telemetría

```mermaid
flowchart LR
  UI["Vistas Vue 3"] --> Champ["useChampionship"]
  UI --> Live["useLiveRace"]

  Champ --> LS["localStorage (SWR + Snapshot)"]
  Champ --> Jolpica["Jolpica F1 API"]

  Live --> Queue["Cola OpenF1 (~2.6 req/s + Retry 429)"]
  Live --> IDB["IndexedDB (24h historial + chunks de vuelta)"]
  Queue --> OpenF1["OpenF1 API"]
  Live --> MV["MultiViewer Circuit API"]
```

### Estructura del proyecto

```text
src/
├── components/
│   ├── calendar/       # GrandPrixCard (estados completada / próxima / por disputar)
│   ├── constructors/   # ConstructorCard (monoplazas y emblemas 2026)
│   ├── drivers/        # DriverCard (tarjetas con retratos y monoplazas)
│   ├── layout/         # AppHeader, NewsBanner, AppFooter
│   ├── live/           # LiveTrackMap (SVG real + zonas + 60fps), LiveTimingTower
│   └── ui/             # TeamEmblem, NationalityFlag, SkeletonBlock, EmptySeasonState
├── composables/        # useChampionship, useLiveRace, useSeasonTheme
├── router/             # Definición de rutas, SEO dinámico y View Transitions
├── services/           # jolpica.service, openf1.service, idb-cache, f1-registry
├── styles/             # tokens.css, base.css
├── types/              # Contratos TypeScript (f1.ts)
└── views/              # Resumen, Pilotos, PilotoDetalle, Constructores, Calendario, EnVivo, NotFound
```

---

## Scripts y pruebas

| Comando | Acción |
| :--- | :--- |
| `bun run dev` | Inicia el entorno de desarrollo con HMR (`vp dev`). |
| `bun run test` | Ejecuta las suites unitarias con Vitest (`vp test run`). |
| `bunx vue-tsc --noEmit` | Verifica tipado estricto en archivos `.ts` y `.vue`. |
| `bun run build` | Genera el bundle optimizado en `dist/` (`vp build`). |
| `bun run preview` | Sirve localmente el build de producción (`vp preview`). |
| `bun run check` / `bun run fmt` | Revisa o formatea el código con Vite+. |

**Cobertura actual (5 archivos · 17 tests):**
- `src/services/f1-registry.test.ts` — resolución de escuderías, banderas y assets locales.
- `src/services/jolpica.service.test.ts` — standings, clasificación de rondas y resultados por piloto.
- `src/services/openf1.service.test.ts` — banderas/sectores FIA, geometría MultiViewer, interpolación `/location`, reintentos `429` y deduplicación.
- `src/composables/useLiveRace.test.ts` — sincronización completa del replay al cambiar de vuelta.
- `src/composables/useSeasonTheme.test.ts` — modo neutral y acento dinámico del líder.

---

## Despliegue

El proyecto genera una SPA estática en `dist/` e incluye `public/_redirects` (`/* /index.html 200`) listo para desplegar en **Netlify**, **Cloudflare Pages** u otro hosting estático con soporte de rewrites SPA.
