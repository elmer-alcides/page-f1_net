# F1.Net — Temporada 2026

Aplicación web de seguimiento de Fórmula 1 construida con **Vue 3**, **TypeScript**, **Vue Router**, **Vite+ (`vp`)** y **Bun**, diseñada para Desktop (`1440px`), Laptop (`1024px`) y Móvil (`390px`).

## Vistas implementadas

- **Resumen (`/`)**: Podio escalonado de líderes de temporada y Clasificación General con emblemas de escudería.
- **Pilotos (`/pilotos`)**: Parrilla completa de los 22 pilotos con degradados por escudería y banderas circulares.
- **Detalle de Piloto (`/pilotos/:driverId`)**: Hero con monoplaza 2026, KPIs, ficha técnica, resultados carrera por carrera y estado vacío para Ronda 0.
- **Constructores (`/constructores`)**: Las 11 escuderías 2026 (incluyendo Audi y Cadillac) con monoplazas y emblemas oficiales 2026.
- **Calendario (`/calendario`)**: Próxima carrera destacada y las 23 rondas con trazados de circuito en sus 3 estados (*Completada*, *Próxima* y *Por disputar*).
- **En Vivo (`/en-vivo`)**: Interfaz neutral para seguimiento en vivo o *watch-along* con mapa SVG animado, torre completa de 22 pilotos (`INT / LÍDER`), banderas (verde, amarilla, roja), abandonos (`OUT`), Control de Carrera, Datos de Sesión y vista de *Sin sesión activa* con modo Replay.

## APIs gratuitas utilizadas

- **Jolpica F1 (`https://api.jolpi.ca/ergast/f1/current`)**: Gratuita y de libre uso (sin API key) para clasificaciones, calendario, ganadores y resultados por piloto.
- **OpenF1 (`https://api.openf1.org/v1`)**: Gratuita y de libre uso para sesiones completadas, retratos 2026, stints, clima y control de carrera.

## Desarrollo local

```bash
bun install
vp dev
```

## Validación y build

```bash
vp test run
bunx vue-tsc --noEmit
vp build
```
