import type { Ctx } from '../core/types';
/** Художник: кадр целиком. Вызывает ядро вместо renderer.render. */
export function createPost(ctx: Ctx): { render(dt: number): void; resize(w: number, h: number, pixelRatio: number): void } {
  return {
    resize() {},
    render() {
      ctx.renderer.render(ctx.scene, ctx.camera);
    },
  };
}
