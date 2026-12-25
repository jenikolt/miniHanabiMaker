export class Emitter<E extends object> {
  private map = new Map<keyof E, Set<(e: any) => void>>();
  on<K extends keyof E>(k: K, fn: (e: E[K]) => void) {
    let s = this.map.get(k);
    if (!s) this.map.set(k, (s = new Set()));
    s.add(fn);
    return () => {
      s!.delete(fn);
    };
  }
  emit<K extends keyof E>(k: K, e: E[K]) {
    this.map.get(k)?.forEach(fn => {
      try {
        fn(e);
      } catch (err) {
        console.error('Событие', k, err);
      }
    });
  }
}
