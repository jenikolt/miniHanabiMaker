// Косой столб солнца в мастерской: стопка мягких сечений проёма, сдвинутых вдоль луча. Пылинки — шум, плывущий вверх.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { OPENING } from '../core/layout';
import { COMMON } from './glsl';
import { artUniform } from './shared';
const N = 9;
export function createBeam(ctx: Ctx, noise: THREE.Texture | null) {
  const pos: number[] = [],
    idx: number[] = [];
  for (let i = 0; i < N; i++) {
    const b = i * 4;
    pos.push(0, 0, i, 1, 0, i, 1, 1, i, 0, 1, i);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    name: 'beam',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uArt: artUniform, tNoise: { value: noise } },
    vertexShader: /* glsl */ `varying vec3 vP; varying vec2 vQ; varying float vK; ${COMMON}
void main() {
  float dz = 0.25 + position.z * 0.50; vec3 s = aSUN; float top = min( ${OPENING.y1.toFixed(2)}, 2.7 - 1.6 * s.y / max( -s.z, 0.1 ) );
  vec3 p = vec3( mix( ${OPENING.x0.toFixed(2)}, ${OPENING.x1.toFixed(2)}, position.x ), top * position.y, ${OPENING.z.toFixed(2)} );
  p += s / min( s.z, -0.1 ) * dz; p.z = ${OPENING.z.toFixed(2)} + dz; vP = p; vQ = position.xy; vK = position.z / ${(N - 1).toFixed(1)};
  gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`,
    fragmentShader: /* glsl */ `varying vec3 vP; varying vec2 vQ; varying float vK; uniform sampler2D tNoise; ${COMMON}
void main() {
  vec2 e = smoothstep( vec2( 0.0 ), vec2( 0.06 + 0.12 * vK, 0.10 + 0.25 * vK ), min( vQ, 1.0 - vQ ) ); if ( vP.x > 3.75 ) discard;
  float n = texture2D( tNoise, vP.xy * 0.16 + vec2( aTIME * 0.004, -aTIME * 0.006 ) + vP.z * 0.31 ).r;
  float dust = smoothstep( 0.80, 0.90, texture2D( tNoise, vP.xy * 1.9 + vec2( aTIME * 0.006, -aTIME * 0.011 ) + vP.z * 1.7 ).g );
  gl_FragColor = vec4( aKEY * e.x * e.y * ( 0.0030 * ( 0.3 + 1.2 * n ) + 0.012 * dust ) * ( 1.0 - 0.55 * vK ), 1.0 );
}`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'beam';
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.userData.dynamic = true;
  ctx.scene.add(mesh);
  return {
    update() {
      mesh.visible = ctx.env.night < 0.56 && ctx.group('indoor').visible && ctx.rig.pose !== 'window' && ctx.rig.pose !== 'engawa';
    },
  };
}
