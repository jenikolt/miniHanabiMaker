// Кадр: отражение реки → HDR-цель со сглаживанием → затенение щелей → свечение → плёнка. Вызывает ядро вместо renderer.render.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { lightRig } from './lights';
import { AO_FRAG, BLUR_FRAG, DOWN_FRAG, FINAL_FRAG, FS_VERT, UP_FRAG } from './post-shaders';
import type { createWater } from './water';

export function createPost(ctx: Ctx): { render(dt: number): void; resize(w: number, h: number, pixelRatio: number): void } {
  const { renderer: r, scene, camera, quality: q, env } = ctx,
    rig = lightRig(ctx),
    water = scene.userData.water as ReturnType<typeof createWater> | undefined;
  // полноэкранный треугольник
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const mesh = new THREE.Mesh(tri),
    fs = new THREE.Scene(),
    cam = new THREE.Camera();
  mesh.frustumCulled = false;
  fs.matrixWorldAutoUpdate = false;
  fs.add(mesh);
  const pass = (frag: string, uniforms: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({
        vertexShader: FS_VERT,
        fragmentShader: frag,
        uniforms,
        defines: { LEVEL: q.level },
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    draw = (m: THREE.Material, to: THREE.WebGLRenderTarget | null) => {
      mesh.material = m;
      r.setRenderTarget(to);
      r.render(fs, cam);
    },
    target = (type: THREE.TextureDataType = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false });

  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.level ? 4 : 2 }),
    ao = q.level > 1;
  if (ao) {
    main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    main.depthTexture.minFilter = main.depthTexture.magFilter = THREE.NearestFilter;
  }
  const aoA = ao ? target(THREE.UnsignedByteType) : null,
    aoB = ao ? target(THREE.UnsignedByteType) : null,
    LV = [4, 5, 6][q.level],
    down = Array.from({ length: LV }, () => target()),
    up = Array.from({ length: LV - 1 }, () => target()),
    px = new THREE.Vector2(),
    near = { value: camera.near },
    far = { value: camera.far },
    proj = { value: new THREE.Vector4() },
    aoPx = { value: new THREE.Vector2() },
    tDepth = { value: main.depthTexture };
  const aoM = pass(AO_FRAG, { tDepth, uPx: aoPx, uNear: near, uFar: far, uProj: proj }),
    blurM = pass(BLUR_FRAG, { tMap: { value: aoA?.texture }, tDepth, uPx: aoPx, uNear: near, uFar: far }),
    downM = pass(DOWN_FRAG, { tMap: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 }, uCut: { value: 1 } }),
    upM = pass(UP_FRAG, { tMap: { value: null }, tAdd: { value: null }, uPx: { value: new THREE.Vector2() } }),
    F = {
      tMain: { value: main.texture },
      tAo: { value: aoB?.texture ?? null },
      tBloom: { value: up[0].texture },
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uExpo: { value: 1 },
      uNight: { value: 0 },
      uRes: { value: new THREE.Vector2() },
    },
    finalM = pass(FINAL_FRAG, F);
  let time = 0,
    W = 0,
    H = 0;
  const size = (w: number, h: number) => {
    if (w === W && h === H) return;
    W = w;
    H = h;
    main.setSize(w, h);
    water?.resize(w, h);
    aoA?.setSize(w >> 1, h >> 1);
    aoB?.setSize(w >> 1, h >> 1);
    aoPx.value.set(2 / w, 2 / h);
    for (let i = 0, a = w >> 1, b = h >> 1; i < LV; i++, a >>= 1, b >>= 1) {
      down[i].setSize(Math.max(2, a), Math.max(2, b));
      up[i]?.setSize(Math.max(2, a), Math.max(2, b));
    }
    F.uRes.value.set(w, h);
    F.uAspect.value = w / h;
  };
  // прогрев шейдеров в ядре идёт для текущей цели: варианты для HDR-цели и холста разные
  r.setRenderTarget(main);
  return {
    resize(w, h, pr) {
      size(Math.max(16, Math.floor(w * pr)), Math.max(16, Math.floor(h * pr)));
    },
    render(dt) {
      if (!W) {
        r.getDrawingBufferSize(px);
        size(px.x, px.y);
      }
      time = (time + dt) % 3600;
      const auto = r.autoClear;
      water?.render();
      r.setRenderTarget(main);
      r.render(scene, camera);
      r.autoClear = false;
      near.value = camera.near;
      far.value = camera.far;
      const p = camera.projectionMatrix.elements;
      proj.value.set(1 / p[0], 1 / p[5], p[8] / p[0], p[9] / p[5]);
      if (aoA) {
        draw(aoM, aoA);
        draw(blurM, aoB);
      }
      downM.uniforms.uCut.value = THREE.MathUtils.lerp(1.5, 0.5, env.night);
      let src = main.texture;
      for (let i = 0; i < LV; i++) {
        downM.uniforms.tMap.value = src;
        downM.uniforms.uPx.value.set(1 / (i ? down[i - 1].width : W), 1 / (i ? down[i - 1].height : H));
        downM.uniforms.uFirst.value = i ? 0 : 1;
        draw(downM, down[i]);
        src = down[i].texture;
      }
      for (let i = LV - 2; i >= 0; i--) {
        const low = i === LV - 2 ? down[LV - 1] : up[i + 1];
        upM.uniforms.tMap.value = low.texture;
        upM.uniforms.tAdd.value = down[i].texture;
        upM.uniforms.uPx.value.set(1 / low.width, 1 / low.height);
        draw(upM, up[i]);
      }
      F.uTime.value = time;
      F.uNight.value = env.night;
      // глаз привыкает к темноте и щурится от вспышки
      F.uExpo.value = rig.expo / (1 + 0.16 * rig.flash);
      draw(finalM, null);
      r.autoClear = auto;
    },
  };
}
