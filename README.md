# 🏎️ F1.Net - Dashboard Interactivo de Fórmula 1

Bienvenido a **F1.Net**, un proyecto web *Frontend* enfocado en brindar la mejor experiencia visual y de datos en tiempo real sobre la temporada actual de la Fórmula 1. 

A diferencia de una web estática tradicional, esta página funciona como un **dashboard completamente dinámico y reactivo**: la interfaz se construye sobre la marcha consumiendo datos deportivos y multimedia.

![Vista principal del proyecto](img/portada.png)

---

## ✨ Características del Proyecto

F1.Net está diseñado para sentirse vivo e interactivo, adaptándose visualmente a la información actual:

- **💯 Reactividad al instante**: Al entrar, la web hace peticiones asíncronas para construir toda la interfaz. El próximo circuito, la clasificación, los puntos y las tarjetas de los 20 pilotos se renderizan dinámicamente usando JavaScript Vanilla.
- **🎨 Tematización inteligente**: La web detecta qué escudería ganó la última carrera y **cambia su paleta de colores global (Acentos Neón)** de forma automática para homenajear al equipo ganador.  
- **📱 Totalmente Responsive (`@media queries`)**: El layout estilo *Bento Grid* en escritorio se transforma limpiamente en una vista apilada de columnas en dispositivos móviles o tablets, asegurando una experiencia perfecta sin importar la pantalla.
- **⚡ Animaciones fluidas**: Cada tarjeta cuenta con efectos *Hover* y transiciones escalonadas que le dan un look ultra moderno.

## 🔌 El "Motor" detrás: APIs Gratuitas

Para mantener el proyecto ágil, libre de un back-end propio y siempre actualizado, nos conectamos en paralelo al ecosistema de APIs públicas gratuitas:

1. **[Jolpi / Ergast F1 API](https://api.jolpi.ca/)**: Es nuestro pilar de datos. Nos entrega en formato JSON el calendario oficial, el circuito actual, posiciones en vivo del campeonato mundial de pilotos (Top 3) y el campeonato de constructores.
2. **[OpenF1 API](https://api.openf1.org/)**: La capa multimedia. Cruzamos la metadata de cada piloto para obtener sus *Headshots* (fotografías oficiales en alta calidad) e integrarlas a las tarjetas.


---

## 📸 Recorrido Visual

Aquí tienes capturas reales de cómo luce la plataforma, mostrando las imágenes del proyecto:

| Logo Corporativo | Vista Principal del Dashboard |
| :---: | :---: |
| ![Logo F1 Net](img/F1.Net.png) | ![Vista completa de Portada](img/portada.png) |

| Top Circuitos y Constructores | Parrilla Completa de Pilotos |
| :---: | :---: |
| ![Detalle de la interfaz de posiciones](img/captura1.png) | ![Hover interactivo sobre pilotos](img/captura2.png) |

---

## 🛠️ Stack Tecnológico

Este es un proyecto Frontend puro (Sin frameworks externos, enfocado en dominar las bases web):
- **Estructura**: HTML5 Semántico.
- **Estilos modulares**: CSS3 con uso avanzado de Variables (Custom Properties), Flexbox, CSS Grid y Media Queries.
- **Lógica e Interactividad**: JavaScript ES6+ Puro (Vanilla JS), consumiendo la `Fetch API` con sintaxis `async / await`.

## 🚀 Cómo probarlo localmente

Al no tener dependencias como `node_modules`, ejecutar este proyecto es inmediato:

1. **Clona el repositorio**:
   ```bash
   git clone https://github.com/elmer-alcides/page-f1_net.git
   ```
2. **Abre el entorno**: Entra a la carpeta del proyecto con Visual Studio Code o tu editor favorito.
3. **Lanza el servidor**: Puedes abrir el archivo `index.html` en tu navegador, aunque es sumamente recomendado iniciarlo usando la extensión **Live Server** para una experiencia real. ¡Y a disfrutar, el semáforo está en verde! 🚥💨
