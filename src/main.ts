import { createApp } from 'vue';
import '@fontsource/titillium-web/400.css';
import '@fontsource/titillium-web/600.css';
import '@fontsource/titillium-web/700.css';
import '@fontsource/titillium-web/700-italic.css';
import '@fontsource/titillium-web/900.css';
import '@fontsource/caveat/700.css';
import App from './App.vue';
import router from './router';
import './styles/tokens.css';
import './styles/base.css';

// Eagerly decode critical display & brush fonts so driver detail never flashes fallback text
if (typeof document !== 'undefined' && 'fonts' in document) {
  void document.fonts.load('700 1em "Caveat"');
  void document.fonts.load('900 1em "Titillium Web"');
}

createApp(App).use(router).mount('#app');
