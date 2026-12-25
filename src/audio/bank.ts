// Записи: загрузка, раскодирование по одному, поправка на задержку mp3.
import type { Assets } from '../core/types';
/** Раскодированный файл: buf и сдвиг base — где в нём начинается содержимое, секунды. */
export interface Clip {
  buf: AudioBuffer;
  base: number;
}
/** Щелчок-метка и начало содержимого в исходном файле (tools/audio/lib.mjs). */
const MARK = 0.1,
  LEAD = 0.3;
export class Bank {
  private raw = new Map<string, Promise<ArrayBuffer | null>>();
  private clips = new Map<string, Clip>();
  private jobs = new Map<string, Promise<Clip | null>>();
  /** Очередь: память и процессор телефона не выдерживают пять файлов сразу. */
  private line: Promise<unknown> = Promise.resolve();
  constructor(private assets: Assets) {}
  get(name: string) {
    return this.clips.get(name);
  }
  /** Скачать заранее; раскодируется позже. */
  fetch(name: string) {
    let p = this.raw.get(name);
    if (!p) {
      p = fetch(this.assets.url(`audio/${name}.mp3`))
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null)
        .then(b => {
          if (!b) this.raw.delete(name);
          return b;
        });
      this.raw.set(name, p);
    }
    return p;
  }
  /** rate — частота хранения; файлы записаны в 32 и 24 кГц, держать их в памяти в 48 незачем. */
  need(name: string, rate = 32000): Promise<Clip | null> {
    const have = this.clips.get(name);
    if (have) return Promise.resolve(have);
    let job = this.jobs.get(name);
    if (!job) {
      job = this.fetch(name)
        .then(b => {
          if (!b) return null;
          const next = this.line.then(() => this.decode(b, rate));
          this.line = next.catch(() => null);
          return next;
        })
        .then(clip => {
          if (clip) this.clips.set(name, clip);
          return clip;
        })
        .catch(e => {
          console.warn('Звук не раскодирован:', name, e);
          return null;
        })
        .finally(() => {
          this.jobs.delete(name);
          this.raw.delete(name);
        });
      this.jobs.set(name, job);
    }
    return job;
  }
  /** Забыть раскодированное: музыка дня ночью не нужна, а весит десяток мегабайт. */
  drop(name: string) {
    this.clips.delete(name);
  }
  private async decode(b: ArrayBuffer, rate: number): Promise<Clip> {
    // отдельный контекст: раскодирование не зависит от того, разбужен ли основной
    const ac = new OfflineAudioContext(1, 1, rate),
      buf = await ac.decodeAudioData(b),
      d = buf.getChannelData(0),
      n = Math.min(d.length, Math.round(0.26 * buf.sampleRate));
    let at = 0,
      top = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.abs(d[i]);
      if (v > top) {
        top = v;
        at = i;
      }
    }
    return { buf, base: (top > 0.2 ? at / buf.sampleRate : MARK) + LEAD - MARK };
  }
}
