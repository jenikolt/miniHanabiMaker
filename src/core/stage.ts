import * as THREE from 'three';
import type { AreaId, Quality } from './types';

export function pickQuality(): Quality {
  const mobile = matchMedia('(pointer: coarse)').matches || /iPhone|iPad|Android/.test(navigator.userAgent),
    q = new URLSearchParams(location.search).get('quality') ?? saved();
  const level = Math.max(0, Math.min(2, q !== null && q !== '' ? +q : mobile ? 1 : 2)) as 0 | 1 | 2;
  return { mobile, level, shadow: [512, 1024, 2048][level] };
}
function saved() {
  try {
    return localStorage.getItem('hanabi:quality');
  } catch {
    return null;
  }
}
/** Рендерер, камера, корни областей, подстройка разрешения. Свет и постобработка — у художника (src/art). */
export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.05, 2500);
  groups = new Map<AreaId, THREE.Group>();
  onResize: ((w: number, h: number, pr: number) => void) | null = null;
  scale = 1;
  /** Угол обзора позы для широкого экрана; на узком расширяется. zoom — приближение щипком 1..2.2 */
  fov = 60;
  zoom = 1;
  /** Для видов неба на вертикальном экране берём больше высоты, а не ширины. */
  tall = false;
  /** Сколько пикселей снизу/справа занято панелью шага: середина кадра сдвигается в свободную часть. */
  pad = { x: 0, y: 0 };
  private padNow = { x: 0, y: 0 };
  private slow = 0;
  private fast = 0;
  constructor(
    canvas: HTMLCanvasElement,
    public quality: Quality,
    qa: boolean,
  ) {
    const r = (this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // сглаживание — в HDR-цели постобработки
      powerPreference: 'high-performance',
      preserveDrawingBuffer: qa,
    }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.debug.checkShaderErrors = qa;
    r.info.autoReset = false;
    this.scene.background = new THREE.Color(0x0a0d18);
    this.scene.add(this.camera);
    this.resize();
    addEventListener('resize', () => this.resize());
    visualViewport?.addEventListener('resize', () => this.resize());
  }
  group(a: AreaId) {
    let g = this.groups.get(a);
    if (!g) {
      g = new THREE.Group();
      g.name = 'area:' + a;
      this.groups.set(a, g);
      this.scene.add(g);
    }
    return g;
  }
  resize() {
    const w = innerWidth,
      h = innerHeight,
      cap = [1, 1.5, 1.75][this.quality.level],
      pr = Math.min(devicePixelRatio, cap) * this.scale;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.applyFov();
    this.onResize?.(w, h, pr);
  }
  applyFov() {
    const aspect = innerWidth / innerHeight,
      base = Math.tan((this.fov * Math.PI) / 360),
      want = this.tall ? 0.95 : 1.25,
      half = aspect >= want ? base : Math.min((base * want) / aspect, Math.tan((46 * Math.PI) / 180));
    this.camera.aspect = aspect;
    this.camera.fov = (Math.atan(Math.max(base, half) / this.zoom) * 360) / Math.PI;
    const { x, y } = this.padNow,
      w = innerWidth,
      h = innerHeight;
    if (x || y) {
      // свободная часть меньше экрана: чуть расширяем обзор, чтобы предмет не вырос из неё
      this.camera.fov = (Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * (1 + (0.55 * y) / h)) * 360) / Math.PI;
      this.camera.setViewOffset(w, h, x / 2, y / 2, w, h);
      this.camera.aspect = aspect;
    } else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }
  /** Плавно ведёт сдвиг кадра к pad. */
  slide(dt: number) {
    const n = this.padNow,
      k = 1 - Math.exp(-dt * 7);
    if (n.x === this.pad.x && n.y === this.pad.y) return;
    n.x += (this.pad.x - n.x) * k;
    n.y += (this.pad.y - n.y) * k;
    if (Math.abs(this.pad.x - n.x) + Math.abs(this.pad.y - n.y) < 0.6) Object.assign(n, this.pad);
    this.applyFov();
  }
  /** Подстройка разрешения под видеокарту; ms — среднее время кадра при цели 60 к/с. */
  adapt(ms: number, dt: number) {
    if (ms > 27) {
      this.slow += dt;
      this.fast = 0;
    } else if (ms < 18) {
      this.fast += dt;
      this.slow = 0;
    } else this.slow = this.fast = 0;
    if (this.slow > 2.5 && this.scale > 0.55) {
      this.scale = Math.max(0.55, this.scale - 0.12);
      this.slow = 0;
      this.resize();
    } else if (this.fast > 15 && this.scale < 1) {
      this.scale = Math.min(1, this.scale + 0.08);
      this.fast = 0;
      this.resize();
    }
  }
}
