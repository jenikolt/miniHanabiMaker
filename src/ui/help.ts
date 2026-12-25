// Подсказка по управлению и установка на домашний экран (iOS — через «Поделиться», Android/ПК — системное окно).
import type { UI } from '../core/types';
import { btn, el } from './dom';
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as any).standalone === true;
let deferred: any = null;
const watchers = new Set<() => void>();
export const onInstallChange = (f: () => void) => watchers.add(f);
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferred = e;
  watchers.forEach(f => f());
});
addEventListener('appinstalled', () => {
  deferred = null;
  watchers.forEach(f => f());
});
export const canInstall = (_touch: boolean) => /^https?:$/.test(location.protocol) && !standalone() && (ios || !!deferred);
export function install(ui: UI) {
  if (deferred) {
    deferred.prompt();
    return;
  }
  const b = el('div', 'help');
  b.innerHTML = `<ol><li>Откройте страницу в Safari.</li>
    <li>Нажмите «Поделиться» <svg class="inl" viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg> внизу или вверху экрана.</li>
    <li>Выберите «На экран „Домой“» и подтвердите.</li></ol>
    <p>Игра появится среди приложений, откроется на весь экран и будет работать без сети.</p>
    <p>Если звука нет, проверьте переключатель беззвучного режима на боку телефона.</p>`;
  ui.panel({ title: 'На домашний экран', body: b });
}
/** Рисованные жесты: палец с короткой анимацией. */
const G = (path: string, move: string) =>
  `<svg class="gest" viewBox="0 0 96 64" aria-hidden="true"><path class="tr" d="${path}"/><circle r="8"><animateMotion dur="2.4s" repeatCount="indefinite" path="${move}"/></circle></svg>`;
const ROWS: [string, string, string, string][] = [
  [G('M16 32H80', 'M16 32H80H16'), 'Осмотр', 'Ведите пальцем по сцене.', 'Ведите мышью с нажатой кнопкой или нажимайте стрелки.'],
  [G('M48 32h.1', 'M48 32h.1'), 'Подойти и взять', 'Коснитесь метки с подписью.', 'Щёлкните метку с подписью.'],
  [
    G('M48 12a20 20 0 1 1-.1 0', 'M48 12a20 20 0 1 1-.1 0'),
    'Накатка',
    'Водите пальцем кругами над тазом: ровно, не слишком быстро.',
    'Водите мышью кругами над тазом с нажатой кнопкой.',
  ],
  [
    G('M20 46C30 16 66 16 76 46', 'M20 46C30 16 66 16 76 46'),
    'Укладка',
    'Касайтесь гнёзд или проведите по ним, чтобы уложить ряд.',
    'Щёлкайте по гнёздам или ведите по ним с нажатой кнопкой.',
  ],
  [
    G('M20 20L76 44', 'M20 20L76 44'),
    'Оклейка',
    'Проведите по шару, чтобы приклеить полосу. Проведите мимо шара, чтобы его повернуть.',
    'Проведите по шару, чтобы приклеить полосу. Проведите мимо шара, чтобы его повернуть.',
  ],
];
const ZOOM = ['Приблизить', 'Разведите два пальца.', 'Прокрутите колесо мыши.'];
export function controlsHelp(ui: UI, then?: () => void) {
  const touch = document.body.classList.contains('touch'),
    b = el('div', 'help'),
    list = el('div', 'gests');
  for (const [svg, name, t, m] of [...ROWS, [G('M48 32L16 50M48 32L80 14', 'M48 32L80 14'), ...ZOOM] as (typeof ROWS)[0]]) {
    const r = el('div', 'gr');
    r.innerHTML = svg;
    const d = el('div');
    d.append(el('b', '', name), el('span', '', touch ? t : m));
    r.append(d);
    list.append(r);
  }
  b.append(list);
  if (touch)
    b.append(el('p', 'dim', 'Залп красивее на весь экран: поверните телефон, как удобно. Для звука на iPhone снимите беззвучный режим.'));
  let used = false;
  const p = ui.panel({ title: 'Управление', body: b, onClose: () => then && !used && ((used = true), then()) });
  if (then) b.append(btn('Понятно', () => p.close()));
}
