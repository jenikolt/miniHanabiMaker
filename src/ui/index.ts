import type { Ctx, Panel, UI } from '../core/types';
import { canInstall, controlsHelp, install, onInstallChange } from './help';
import { btn, el } from './dom';
declare const __CREDITS__: string;
export interface Settings {
  sens: number;
  vol: number;
  music: number;
  fire: number;
}
export interface UIRoot extends UI {
  started: boolean;
  settings: Settings;
  loading(k: number): void;
  ready(): void;
  closePanel(): void;
  openMenu(): void;
  /** Заголовок шага слева вверху. */
  where(title: string, note?: string): void;
  /** Нижняя панель инструментов шага; null — убрать. */
  dock(body: HTMLElement | null, cls?: string): void;
  /** Показать кнопку «Назад». */
  back(on: boolean): void;
  /** Спрятать интерфейс на время залпа (касание вернёт). */
  quiet(on: boolean): void;
  hooks: {
    start(fresh: boolean): void;
    back(): void;
    started(): boolean;
    /** Место, занятое панелью шага (пиксели справа и снизу): ядро сдвигает кадр. */
    pad(x: number, y: number): void;
    /** Кадр в JPEG. */
    photo(): Promise<Blob | null>;
  };
}
const $ = (id: string) => document.getElementById(id)!;
const LOAD = ['Просеиваем порошки', 'Варим клейстер', 'Сушим звёзды', 'Режем бумагу', 'Ждём темноты'];

export function createUI(ctx: Ctx): UIRoot {
  const stack: Panel[] = [],
    touch = matchMedia('(pointer: coarse)').matches,
    body = document.body;
  body.classList.toggle('touch', touch);
  let sayTimer = 0,
    sayDone: (() => void) | null = null,
    open = false;
  const ui: UIRoot = {
    started: false,
    get panelOpen() {
      return open;
    },
    settings: { sens: 1, vol: 0.85, music: 0.6, fire: 0.9, ...ctx.save.get<Partial<Settings>>('settings', {}) },
    hooks: { start() {}, back() {}, started: () => false, pad() {}, photo: async () => null },
    loading(k) {
      ($('loadbar').firstElementChild as HTMLElement).style.transform = `scaleX(${k})`;
      $('loadtext').textContent = LOAD[Math.min(LOAD.length - 1, Math.floor(k * LOAD.length))];
    },
    ready() {
      const had = ui.hooks.started();
      $('go').textContent = had ? 'Продолжить' : 'Войти в мастерскую';
      $('again').hidden = !had;
      body.classList.add('ready');
      if (!touch) $('go').focus({ preventScroll: true });
    },
    toast(text, ms = 3400) {
      const d = el('div', '', text);
      $('toasts').replaceChildren(d);
      setTimeout(() => d.remove(), ms);
    },
    say(text, ms = 1500 + text.length * 58) {
      clearTimeout(sayTimer);
      sayDone?.();
      const s = $('subtitle');
      s.textContent = text;
      s.classList.add('on');
      return new Promise<void>(ok => {
        sayDone = ok;
        sayTimer = window.setTimeout(() => {
          s.classList.remove('on');
          sayDone = null;
          ok();
        }, ms);
      });
    },
    panel(o) {
      const wrap = el('div', 'wrap'),
        root = el('div', 'panel' + (o.wide ? ' wide' : '')),
        head = el('header'),
        x = btn('', () => p.close(), 'round');
      x.setAttribute('aria-label', 'Закрыть');
      x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      head.append(el('h2', '', o.title), x);
      const inner = el('div', 'inner');
      inner.append(o.body);
      root.append(head, inner);
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-label', o.title);
      wrap.append(root);
      $('panels').append(wrap);
      const back = document.activeElement as HTMLElement | null,
        p: Panel = {
          root,
          close() {
            const i = stack.indexOf(p);
            if (i < 0) return;
            stack.splice(i, 1);
            wrap.remove();
            refresh();
            ctx.events.emit('ui', { kind: 'close' });
            if (!touch && back?.isConnected) back.focus({ preventScroll: true });
            o.onClose?.();
          },
        };
      wrap.onclick = e => {
        if (e.target === wrap) p.close();
      };
      stack.push(p);
      refresh();
      ctx.events.emit('ui', { kind: 'open' });
      if (!touch) x.focus({ preventScroll: true });
      return p;
    },
    closePanel() {
      stack[stack.length - 1]?.close();
    },
    fade(on, ms = 600) {
      const f = $('fade');
      if (ctx.qa) ms = 0;
      f.style.transition = `opacity ${ms}ms`;
      f.getBoundingClientRect();
      f.style.opacity = on ? '1' : '0';
      return new Promise(ok => setTimeout(ok, ms));
    },
    where(title, note = '') {
      const w = $('where');
      w.children[0].textContent = title;
      w.children[1].textContent = note;
    },
    dock(b, cls = '') {
      const d = $('dock');
      d.className = cls;
      d.replaceChildren(...(b ? [b] : []));
      body.classList.toggle('docked', !!b);
      measure();
    },
    back(on) {
      $('back').hidden = !on;
    },
    quiet(on) {
      body.classList.toggle('quiet', on);
      if (on) $('toasts').replaceChildren();
    },
    openMenu,
  };
  // высота (или ширина, если панель сбоку) панели шага → сдвиг кадра и подписи
  const measure = () => {
    const d = $('dock'),
      r = d.getBoundingClientRect(),
      has = !!d.firstElementChild,
      side = has && r.width < innerWidth * 0.55 && r.height > innerHeight * 0.6;
    ui.hooks.pad(side ? innerWidth - r.left : 0, has && !side ? innerHeight - r.top : 0);
    body.style.setProperty('--dock', has && !side ? `${Math.round(innerHeight - r.top)}px` : '0px');
    body.style.setProperty('--dockx', side ? `${Math.round(innerWidth - r.left)}px` : '0px');
  };
  new ResizeObserver(measure).observe($('dock'));
  addEventListener('resize', measure);
  function refresh() {
    open = stack.length > 0;
    body.classList.toggle('modal', open);
  }
  function openMenu() {
    if (open) return;
    const b = el('div', 'menu');
    const range = (label: string, k: keyof Settings, min: number, max: number, on?: (v: number) => void) => {
      const l = el('label', '', label),
        i = document.createElement('input');
      Object.assign(i, { type: 'range', min: String(min), max: String(max), step: '0.05', value: String(ui.settings[k]) });
      i.oninput = () => {
        ui.settings[k] = +i.value;
        on?.(+i.value);
        ctx.save.set('settings', ui.settings);
      };
      l.append(i);
      b.append(l);
    };
    range('Громкость', 'vol', 0, 1, v => ctx.audio.setVolume('all', v));
    range('Музыка', 'music', 0, 1, v => ctx.audio.setVolume('music', v));
    range('Залпы', 'fire', 0, 1, v => ctx.audio.setVolume('fire', v));
    range('Чувствительность осмотра', 'sens', 0.3, 2.5);
    const q = el('label', '', 'Графика (страница перезапустится)'),
      sel = document.createElement('select');
    ['Простая', 'Обычная', 'Полная'].forEach((n, i) => sel.add(new Option(n, String(i), false, i === ctx.quality.level)));
    sel.onchange = () => {
      ctx.save.set('quality', +sel.value);
      location.reload();
    };
    q.append(sel);
    b.append(q);
    const p = ui.panel({ title: 'Меню', body: b });
    b.append(btn('Продолжить', () => p.close()));
    b.append(btn('Управление', () => controlsHelp(ui), 'btn ghost'));
    if (canInstall(touch)) b.append(btn('На домашний экран', () => install(ui), 'btn ghost'));
    b.append(btn('Авторы звуков и текстур', credits, 'btn ghost'));
    let sure = false;
    const again = btn(
      'Начать заново',
      () => {
        if (!sure) {
          sure = true;
          again.textContent = 'Стереть все шары? Нажмите ещё раз';
          return;
        }
        ctx.save.clear();
        location.reload();
      },
      'btn ghost',
    );
    b.append(again);
  }
  function credits() {
    const b = el('div', 'credits');
    b.innerHTML = __CREDITS__;
    ui.panel({ title: 'Авторы', body: b, wide: true });
  }
  const start = (fresh: boolean) => {
    if (ui.started) return;
    ctx.audio.unlock();
    ctx.audio.setVolume('all', ui.settings.vol);
    ctx.audio.setVolume('music', ui.settings.music);
    ctx.audio.setVolume('fire', ui.settings.fire);
    ui.started = true;
    body.classList.add('play');
    $('intro').classList.add('off');
    setTimeout(() => ($('intro').hidden = true), 1200);
    ui.hooks.start(fresh);
  };
  $('go').onclick = () => {
    if (touch && !ctx.save.get('seenHelp', false) && !ctx.qa) {
      ctx.save.set('seenHelp', true);
      controlsHelp(ui, () => start(false));
    } else start(false);
  };
  $('again').onclick = () => {
    ctx.save.clear();
    start(true);
  };
  $('how').onclick = () => controlsHelp(ui);
  const offer = () => ($('install').hidden = !canInstall(touch));
  offer();
  onInstallChange(offer);
  $('install').onclick = () => install(ui);
  $('bMenu').onclick = openMenu;
  $('back').onclick = () => ui.hooks.back();
  return ui;
}
