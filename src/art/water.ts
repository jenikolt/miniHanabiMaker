// Река: зеркало уменьшенного кадра, растянутое волнами в вертикальные столбы, и аналитические блики залпов.
import * as THREE from 'three';
import type { Ctx, PoseId } from '../core/types';
import { RIVER, Y, type AreaId } from '../core/layout';
import { COMMON } from './glsl';
import { ART, A, artUniform, mirror } from './shared';

/** Позы, где вода или мокрая мостовая в кадре, и что видно в отражении. */
const FAR: AreaId[] = ['far', 'river', 'barge', 'bridge'],
  SEEN: Partial<Record<PoseId, AreaId[]>> = {
    title: FAR,
    room: FAR,
    engawa: FAR,
    window: FAR,
    street: [...FAR, 'street'],
    hill: [...FAR, 'boat'],
    roofs: [...FAR, 'boat'],
    bridge: [...FAR, 'boat', 'street'],
    boat: ['far', 'river', 'barge', 'bridge', 'boat', 'street'],
    barge: ['far', 'river', 'barge', 'bridge', 'boat', 'street'],
  };
/** Что отражается у моста, лодок и улицы: крупное и светящееся; люди, посуда, верёвки в ряби не видны. */
const BIG = /^(water|glow|hullWood|beam|cedarDark|cedar$|lacquerRed|roof|stoneWall|mortar|bark|dec2:(sign|lit|gable))/;
export function createWater(ctx: Ctx) {
  const { quality: q } = ctx,
    normals = ctx.assets.texture('water_n');
  if (normals) normals.anisotropy = 8;
  const uniforms = {
    uArt: artUniform,
    tWave: { value: normals },
    tNoise: { value: ctx.assets.texture('noise') },
    tMirror: mirror.tex,
    uMirrorM: mirror.matrix,
    uFlow: { value: new THREE.Vector2(0.35, 0.05) },
    uFov: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    name: 'water',
    defines: { LEVEL: q.level },
    uniforms,
    vertexShader: /* glsl */ `varying vec3 vP; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
varying vec3 vP; uniform sampler2D tWave, tNoise, tMirror; uniform mat4 uMirrorM; uniform vec2 uFlow; uniform float uFov;
${COMMON}
vec2 slope( vec2 p, float d ) {
  vec2 a = texture2D( tWave, p / 7.0 + uFlow * aTIME * 0.10 ).xy + texture2D( tWave, p.yx / 4.1 - uFlow.yx * aTIME * 0.15 + 0.3 ).yx - 1.0,
    b = texture2D( tWave, p / 31.0 + uFlow * aTIME * 0.03 + 0.7 ).xy - 0.5, c = texture2D( tWave, p / 1.7 - uFlow * aTIME * 0.33 ).xy - 0.5;
  return a * 0.30 / ( 1.0 + d * 0.006 ) + b * 0.24 + c * 0.22 / ( 1.0 + d * 0.08 );
}
float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
void main() {
  vec3 V = cameraPosition - vP; float d = length( V ); V /= d;
  /* ветер ложится пятнами: где тихо, вода зеркальнее */
  float gust = texture2D( tNoise, vP.xz * 0.0061 + aTIME * 0.0016 ).r, amp = mix( 0.35, 1.15, smoothstep( 0.3, 0.7, gust ) ) * ( 0.7 + 0.6 * aWIND );
  vec2 s = slope( vP.xz, d ) * amp; float sig = 0.055 * amp * ( 0.55 + smoothstep( 10.0, 160.0, d ) );
  vec3 N = normalize( vec3( -s.x, 1.0, -s.y ) ); float NV = max( dot( N, V ), 0.02 );
  float F = 0.02 + 0.98 * pow( 1.0 - max( NV, 0.0 ), 5.0 ) / ( 1.0 + 9.0 * sig );
  vec2 vh = normalize( V.xz ); float along = dot( s, vh ), across = dot( s, vec2( -vh.y, vh.x ) );
  vec3 R = reflect( -V, N ); R.y = abs( R.y ); vec3 refl;
  if ( aMIRROR > 0.5 ) {
    vec4 mc = uMirrorM * vec4( vP, 1.0 ); vec2 u = mc.xy / mc.w; float j = ign( gl_FragCoord.xy );
    vec2 o = vec2( across * V.y * 1.2 + across * 0.10, along * 1.0 ) * uFov; refl = vec3( 0.0 ); float ws = 0.0;
    for ( int i = 0; i < TAPS; i ++ ) {
      float k = ( float( i ) + j ) / float( TAPS ) * 2.0 - 1.0, w = exp( -k * k * 1.6 );
      vec2 t = u + o + vec2( k * 0.12 * V.y, k * 2.3 ) * sig * uFov; t = clamp( t, 0.002, 0.998 );
      refl += min( textureLod( tMirror, t, LOD ).rgb, 6.0 ) * w; ws += w;
    }
    refl /= ws;
  } else {
    refl = artSky( R ); refl = mix( refl * 0.35, refl, smoothstep( 0.02, 0.12, R.y ) ) + artHalo( vP, R, 0.9 ) * 0.2;
  }
  vec3 skyE = aZEN * 0.6 + aHOR * 0.4;
  vec3 body = ( skyE + aKEY * 0.10 * max( aSUN.y, 0.05 ) ) * vec3( 0.020, 0.055, 0.052 ) * 1.6;
  vec3 c = refl * F * 0.85;
  /* блики: какой наклон воды нужен, чтобы отразить залп в глаз, и как часто такой встречается */
  for ( int i = 0; i < 4; i ++ ) { float pw = uArt[ 4 + i ].w; if ( pw < 0.004 ) continue;
    vec3 l = uArt[ i ].xyz - vP; float r = length( l ); l /= r; vec3 h = normalize( l + V ); vec2 need = -h.xz / h.y; vec2 df = need - s * 1.7;
    float a = uArt[ i ].w / r * 0.5, sg = sig * sig * 0.8 + a * a * 0.10; float al = dot( df, vh ), ac = dot( df, vec2( -vh.y, vh.x ) );
    float pdf = exp( -( al * al + ac * ac ) / ( 2.0 * sg ) ) / ( 6.283 * sg ); float fr = 0.02 + 0.98 * pow( 1.0 - max( dot( h, V ), 0.0 ), 5.0 );
    vec3 e = uArt[ 4 + i ].rgb * artAtten( r );
    float gk = pdf * fr / ( 4.0 * max( V.y, 0.06 ) ); c += e * gk / ( 1.0 + gk * 0.6 ) * GLINT; body += e * vec3( 0.006, 0.010, 0.010 );
  }
  /* солнце и луна */
  { vec3 h = normalize( aSUN + V ); vec2 df = -h.xz / h.y - s; float sg = sig * sig * 1.3 + 0.0004, pdf = exp( -dot( df, df ) / ( 2.0 * sg ) ) / ( 6.283 * sg );
    c += aKEY * ( 1.0 - aGSHADOW ) * min( pdf * ( 0.02 + 0.98 * pow( 1.0 - max( dot( h, V ), 0.0 ), 5.0 ) ) / ( 4.0 * max( V.y, 0.06 ) ), 5.0 ) * mix( 0.5, 0.16, aNIGHT ); }
  c += body * ( 1.0 - F );
  gl_FragColor = vec4( artFog( c, vP, cameraPosition ), 1.0 );
}`
      .replace(/TAPS/g, q.level > 1 ? '9' : '6')
      // точечные огни дальних фонарей без размытия рассыпаются в зерно
      .replace('LOD', q.level > 1 ? '1.0 + 1.2 * smoothstep( 20.0, 120.0, d )' : '1.0 + 0.7 * smoothstep( 20.0, 120.0, d )')
      .replace('GLINT', q.level ? '0.16' : '0.6'),
  });
  // сетка мельче у берега: одна большая плоскость даёт дрожь на телефоне
  const geo = new THREE.PlaneGeometry(RIVER.x1 - RIVER.x0, RIVER.z1 - RIVER.z0, 14, 6).rotateX(-Math.PI / 2);
  geo.translate((RIVER.x0 + RIVER.x1) / 2, RIVER.y, (RIVER.z0 + RIVER.z1) / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'water';
  mesh.userData.dynamic = true;
  mesh.matrixAutoUpdate = false;
  ctx.group('river').add(mesh);

  const cam = new THREE.PerspectiveCamera(),
    rt = q.level
      ? new THREE.WebGLRenderTarget(8, 8, {
          type: THREE.HalfFloatType,
          samples: 0,
          generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter,
        })
      : null;
  mirror.tex.value = rt?.texture ?? null;
  const plane = new THREE.Plane(),
    clip = new THREE.Vector4(),
    k = new THREE.Vector4(),
    flip = new THREE.Matrix4(),
    size = new THREE.Vector2(),
    bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1),
    was: boolean[] = [];
  let groups: { g: THREE.Object3D; id: string }[] | null = null,
    small: THREE.Object3D[] = [],
    skip = false,
    seen: PoseId | null = null;
  const hid: THREE.Object3D[] = [];
  return {
    mesh,
    /** Нужна ли вторая сцена в этой позе. */
    wants(): AreaId[] | null {
      return rt && ctx.group('river').visible ? (SEEN[ctx.rig.pose] ?? (ctx.rig.moving ? FAR : null)) : null;
    },
    resize(w: number, h: number) {
      size.set(w, h);
      const d = q.level > 1 ? 2 : 3;
      rt?.setSize(Math.max(8, Math.round(w / d)), Math.max(8, Math.round(h / d)));
    },
    /** Нарисовать отражение; вызывает постобработка перед основным кадром. */
    render() {
      const main = ctx.camera,
        on = this.wants();
      uniforms.uFov.value = 1 / Math.tan((main.fov * Math.PI) / 360);
      ART[A.FLAG].z = on ? 1 : 0;
      if (!on || !rt) return;
      const y = ctx.rig.pose === 'street' ? Y.street : Y.water;
      ART[A.FLAG].w = y;
      // на телефоне в спокойной сцене отражение обновляем через кадр
      const calm = q.level < 2 && !ctx.rig.moving && !ctx.fire.active && seen === ctx.rig.pose;
      if (calm && (skip = !skip)) return;
      skip = false;
      seen = ctx.rig.pose;
      if (!groups) {
        groups = ctx.scene.children.filter(o => o.name.startsWith('area:')).map(g => ({ g, id: g.name.slice(5) }));
        for (const { g, id } of groups)
          g.traverse(o => {
            const m = o as THREE.Mesh,
              n = (m.material as THREE.Material)?.name;
            // noMirror ставят декораторы: группа пропускается целиком
            if (o.userData.noMirror || (m.isMesh && !m.children.length && !(id === 'far' ? n !== 'grass' : BIG.test(n)))) small.push(o);
          });
      }
      hid.length = 0;
      for (const o of small)
        if (o.visible) {
          o.visible = false;
          hid.push(o);
        }
      groups.forEach((o, i) => {
        was[i] = o.g.visible;
        o.g.visible = o.g.visible && on.includes(o.id as AreaId);
      });
      mesh.visible = false;
      // зеркальная камера: отражение матрицы вида относительно плоскости воды
      main.updateMatrixWorld();
      flip.set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1);
      cam.matrixAutoUpdate = false;
      // отражение меняет ориентацию граней; второе отражение по X экрана возвращает её
      cam.matrixWorld.multiplyMatrices(flip, main.matrixWorld);
      const e = cam.matrixWorld.elements;
      e[4] *= -1;
      e[5] *= -1;
      e[6] *= -1;
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.matrixWorldAutoUpdate = false;
      cam.projectionMatrix.copy(main.projectionMatrix);
      // косая ближняя плоскость срезает то, что под водой
      plane.normal.set(0, 1, 0);
      plane.constant = -(y - 0.02);
      plane.applyMatrix4(cam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const p = cam.projectionMatrix.elements;
      k.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
      clip.multiplyScalar(2 / clip.dot(k));
      p[2] = clip.x;
      p[6] = clip.y;
      p[10] = clip.z + 1;
      p[14] = clip.w;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      mirror.matrix.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const r = ctx.renderer,
        flag = ART[A.FLAG].z;
      ART[A.FLAG].z = 0; // пока рисуем зеркало, само оно недоступно
      const tex = mirror.tex.value;
      mirror.tex.value = null;
      // тени обновит основной кадр: здесь видна только часть областей
      const auto = r.shadowMap.autoUpdate;
      r.shadowMap.autoUpdate = false;
      r.setRenderTarget(rt);
      r.render(ctx.scene, cam);
      r.shadowMap.autoUpdate = auto;
      mirror.tex.value = tex;
      ART[A.FLAG].z = flag;
      mesh.visible = true;
      groups.forEach((o, i) => (o.g.visible = was[i]));
      hid.forEach(o => (o.visible = true));
    },
  };
}
