// Шрифт кисти для надписей на CanvasTexture. Рисовать после brushReady: до загрузки браузер подставит системный.
import type { Ctx } from '../core/types';
let done: () => void;
/** Выполняется, когда семейство 'Yuji Syuku' готово к рисованию (или файл недоступен). */
export const brushReady = new Promise<void>(r => (done = r));
export function loadBrush(ctx: Ctx) {
  const face = new FontFace('Yuji Syuku', `url(${ctx.assets.url('fonts/brush.woff2')}) format('woff2')`);
  document.fonts.add(face);
  face.load().then(
    () => done(),
    e => {
      console.warn('Шрифт кисти недоступен', e);
      done();
    },
  );
  return brushReady;
}
