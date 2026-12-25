import './ui/fonts.css';
import './ui/style.css';
import './ui/steps.css';
import { boot } from './core/app';
boot(document.getElementById('scene') as HTMLCanvasElement).catch(e => {
  console.error(e);
  const n = document.getElementById('loadtext');
  if (n) n.textContent = 'Не удалось запустить графику. Нужен браузер с WebGL 2.';
});
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !new URLSearchParams(location.search).has('qa'))
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
