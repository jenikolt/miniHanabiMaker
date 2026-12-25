import * as THREE from 'three';
import type { Ctx, Hotspot } from './types';
/** Метки в сцене: настоящие кнопки поверх холста (работают касание, мышь и клавиатура). */
export class Hotspots {
  private list = new Map<string, { h: Hotspot; el: HTMLButtonElement; text: HTMLSpanElement; shown: boolean; label: string }>();
  private v = new THREE.Vector3();
  hidden = false;
  constructor(
    private ctx: Ctx,
    private root: HTMLElement,
  ) {}
  add(h: Hotspot) {
    this.remove(h.id);
    const el = document.createElement('button'),
      text = document.createElement('span');
    el.type = 'button';
    el.className = 'spot';
    el.append(document.createElement('i'), text);
    el.hidden = true;
    el.onclick = () => {
      if (!this.ctx.rig.moving) h.onUse();
    };
    this.root.append(el);
    this.list.set(h.id, { h, el, text, shown: false, label: '' });
    return h;
  }
  remove(id: string) {
    this.list.get(id)?.el.remove();
    this.list.delete(id);
  }
  clear(prefix: string) {
    for (const k of [...this.list.keys()]) if (k.startsWith(prefix)) this.remove(k);
  }
  update() {
    const { rig, camera } = this.ctx;
    for (const s of this.list.values()) {
      const on = !this.hidden && !rig.moving && s.h.from.includes(rig.pose) && (s.h.enabled?.() ?? true);
      let vis = on;
      if (on) {
        this.v.copy(s.h.pos).project(camera);
        const marked = !!s.h.marked?.(),
          back = this.v.z >= 1;
        vis = !back && Math.abs(this.v.x) < 1.02 && Math.abs(this.v.y) < 1.02;
        // текущее дело за краем экрана: метка прилипает к ближней стороне
        if (!vis && marked) {
          vis = true;
          const side = back ? -Math.sign(this.v.x) : Math.sign(this.v.x);
          this.v.x = Math.abs(this.v.x) > 1 || back ? side : this.v.x;
          this.v.y = back ? -0.1 : Math.max(-0.9, Math.min(0.9, this.v.y));
        }
        if (vis) {
          const w = innerWidth,
            x = Math.max(30, Math.min(w - 30, ((this.v.x + 1) / 2) * w)),
            y = Math.max(70, Math.min(innerHeight - 96, ((1 - this.v.y) / 2) * innerHeight));
          s.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
          s.el.classList.toggle('left', x > w * 0.72);
          s.el.classList.toggle('mark', marked);
          const l = typeof s.h.label === 'string' ? s.h.label : s.h.label();
          if (l !== s.label) s.text.textContent = s.label = l;
        }
      }
      if (vis !== s.shown) {
        s.shown = vis;
        s.el.hidden = !vis;
      }
    }
  }
}
