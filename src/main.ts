// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { i18n } from './i18n';
import './assets/icons.css';
import './styles.css';
import './assets/fonts/fonts.css';

createApp(App).use(createPinia()).use(i18n).mount('#app');

// Bring a focused text field clear of the on-screen keyboard once it has finished resizing the page.
document.addEventListener('focusin', (event) => {
  const field = event.target;
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    window.setTimeout(() => field.scrollIntoView({ block: 'center' }), 300);
  }
});

const splash = document.getElementById('splash');
if (splash) {
  splash.style.opacity = '0';
  window.setTimeout(() => splash.remove(), 300);
}
