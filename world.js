// The town: a small, squashed-up Milton Keynes. x goes east, z goes south.
import * as THREE from 'three';
import { mergeGeometries } from './utils/BufferGeometryUtils.js';
import { COLOURS, PLACES } from './settings.js';

export const VMAT = new THREE.MeshLambertMaterial({ vertexColors: true });
// The town's own paint: soft patches on the ground, and walls that get darker towards the pavement
export const WMAT = new THREE.MeshLambertMaterial({ vertexColors: true });
WMAT.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vN2 = normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vN2;
float h2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
if (vN2.y > .5) { float n = n2(vW.xz * .045) * .5 + n2(vW.xz * .3) * .3 + n2(vW.xz * 2.2) * .2; diffuseColor.rgb *= .8 + n * .38; }
else diffuseColor.rgb *= mix(.66, 1.04, smoothstep(0., 7., vW.y)) * (.96 + .08 * n2(vec2(vW.x + vW.z, vW.y) * .7));`);
};
const C = new THREE.Color();
export function part(geo, colour, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); C.set(colour);
  const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
}
export const merge = (parts, mat = VMAT) => { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = true; m.receiveShadow = true; return m; };

let seed = 11; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const EDGE = { x0: -225, x1: 392, z0: -152, z1: 212 };
export const ROADS = { v: [-130, -45, 55, 140], h: [-100, 0, 100], x0: -160, x1: 165, hx1: [165, 165, 312], z0: -140, z1: 125 };
export const CANAL = { x: 156.5, w: 3 };
export const LAKE = { x: 212, z: -20, rx: 42, rz: 52 };
export const HILL = { x: 98, z: -50, r: 30, h: 6 };
export const POS = {
  station: [-176, 0], cows: [-182, -98], centre: [5, -50], point: [-12, 48], xscape: [98, 52], pyramid: [98, -50], pagoda: [205, -112], stadium: [85, 165], bletchley: [-70, 160], airfield: [326, 20],
};
export const solids = [];                                   // boxes nobody can walk through: x0,x1,z0,z1,h
export const inLake = (x, z) => (Math.abs(x - CANAL.x) < CANAL.w && !ROADS.h.some(q => Math.abs(q - z) < 11.5)) || ((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2 < 1;
export const hill = (x, z) => { const d = Math.hypot(x - HILL.x, z - HILL.z) / HILL.r; return d < 1 ? HILL.h * (.5 + .5 * Math.cos(d * Math.PI)) : 0; };
export function groundAt(x, z, y) { let g = inLake(x, z) ? -.8 : hill(x, z); for (const s of solids) if (s.h > g && y > s.h - .6 && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) g = s.h; return g; }
export function pushOut(e, r) {                             // returns how hard it was pushed
  let hit = 0;
  for (const s of solids) {
    if (e.y > s.h - .6 || e.x < s.x0 - r || e.x > s.x1 + r || e.z < s.z0 - r || e.z > s.z1 + r) continue;
    const cx = Math.max(s.x0, Math.min(s.x1, e.x)), cz = Math.max(s.z0, Math.min(s.z1, e.z)), dx = e.x - cx, dz = e.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > .001) { e.x = cx + dx / d * r; e.z = cz + dz / d * r; hit = Math.max(hit, r - d); }
    else { const a = [e.x - s.x0, s.x1 - e.x, e.z - s.z0, s.z1 - e.z], m = Math.min(...a), i = a.indexOf(m); if (i === 0) e.x = s.x0 - r; if (i === 1) e.x = s.x1 + r; if (i === 2) e.z = s.z0 - r; if (i === 3) e.z = s.z1 + r; hit = r; }
  }
  const ox = e.x, oz = e.z; e.x = Math.max(EDGE.x0, Math.min(EDGE.x1, e.x)); e.z = Math.max(EDGE.z0, Math.min(EDGE.z1, e.z));
  return hit + Math.abs(ox - e.x) + Math.abs(oz - e.z);
}

function sign(scene, text, x, y, z, w, h, ry, bg, fg = '#fff') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.min(c.height * .74, 1500 / text.length)}px "Lilita One", Impact, sans-serif`; g.fillText(text, 512, c.height * .54, 960);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
}

export function buildWorld(scene, models) {
  let water;
  const flat = [], up = [];                                 // painted ground, and everything that stands up
  const plane = (w, d, col, x, y, z) => flat.push(part(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), col, x, y, z));
  const disc = (r, col, x, y, z, n = 28) => flat.push(part(new THREE.CircleGeometry(r, n).rotateX(-Math.PI / 2), col, x, y, z));
  const box = (w, h, d, col, x, y, z, solid = true) => { up.push(part(new THREE.BoxGeometry(w, h, d), col, x, y + h / 2, z)); if (solid) solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: y + h }); };
  const cyl = (a, b, h, col, x, y, z, n = 14) => up.push(part(new THREE.CylinderGeometry(a, b, h, n), col, x, y + h / 2, z));
  const beam = (a, b, r, col) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); up.push(part(g, col, ...A.add(B).multiplyScalar(.5).toArray())); };
  const bands = (w, h, d, x, z, col, glass, step = 3.2) => { box(w, h, d, col, x, 0, z); for (let y = 1.4; y < h - 1; y += step) box(w + .2, 1.9, d + .2, glass, x, y, z, false);
    for (let q = -w / 2 + 2; q < w / 2; q += 3.6) box(.28, h, d + .5, col, x + q, 0, z, false); for (let q = -d / 2 + 2; q < d / 2; q += 3.6) box(w + .5, h, .28, col, x, 0, z + q, false);
    box(w + .7, .6, d + .7, col, x, h - .3, z, false); if (w > 14 && d > 8) { box(4, 1.6, 3, '#aeb6bd', x - w * .2, h, z, false); box(2.4, 1, 2.4, '#8e979f', x + w * .22, h, z + 1, false); }
    skirt(w, d, x, z); };
  const skirt = (w, d, x, z) => { plane(w + 5, d + 5, '#a9a496', x, .062, z); plane(w + 1.6, d + 1.6, '#6f6c66', x, .072, z); };

  // ---- ground, grid roads, roundabouts and the red paths called redways ----
  plane(1500, 1300, COLOURS.grass, 80, 0, 30);
  const { v, h, x0, x1, hx1, z0, z1 } = ROADS, D = z1 - z0, KERB = '#dcd8cc';
  h.forEach((z, i) => { const L = hx1[i] - x0, m = (hx1[i] + x0) / 2; for (const s of [-1, 1]) { plane(L, 3, COLOURS.redway, m, .085, z + s * 9.5); plane(L, .5, KERB, m, .12, z + s * 5.6); } plane(L, 11, COLOURS.road, m, .1, z); });
  for (const x of v) { for (const s of [-1, 1]) { plane(3, D, COLOURS.redway, x + s * 9.5, .09, (z0 + z1) / 2); if (s) plane(.5, D, KERB, x + s * 5.6, .125, (z0 + z1) / 2); } plane(11, D, COLOURS.road, x, .11, (z0 + z1) / 2); }
  for (let i = 0; i < 3; i++) for (let z = h[i], x = x0 + 4; x < hx1[i]; x += 8) if (!v.some(q => Math.abs(q - x) < 16)) plane(3.4, .3, '#fff', x, .15, z);
  for (const x of v) for (let z = z0 + 4; z < z1; z += 8) if (!h.some(q => Math.abs(q - z) < 16)) plane(.3, 3.4, '#fff', x, .15, z);
  for (const x of v) for (const z of h) {
    disc(16.1, KERB, x, .13, z, 40); disc(15.5, COLOURS.road, x, .14, z, 40);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = -4; k <= 4; k += 2) plane(a ? 2.6 : 1, a ? 1 : 2.6, '#f4f4f0', x + a * 20 + b * k, .16, z + b * 20 + a * k);   // zebra crossings up.push(part(new THREE.CylinderGeometry(6.6, 7, .35, 28), '#e9e6da', x, .17, z)); up.push(part(new THREE.CylinderGeometry(6, 6, .5, 28), '#6dbb55', x, .25, z));
    for (let k = 0; k < 10; k++) { const a = k * .628; cyl(.35, .35, .5, ['#ff5a8a', '#ffd23f', '#ffffff'][k % 3], x + Math.cos(a) * 4.3, .4, z + Math.sin(a) * 4.3, 6); }
  }

  // ---- Milton Keynes Central: long dark mirrored offices around a square ----
  plane(34, 56, '#d9d3c5', -178, .06, 0);
  bands(10, 16, 58, -200, 0, '#e8edf0', '#3f5f7d'); bands(24, 13, 9, -182, -34, '#e8edf0', '#3f5f7d'); bands(24, 13, 9, -182, 34, '#e8edf0', '#3f5f7d');
  box(5, .8, 26, '#fff', -192, 5.2, 0, false); for (const z of [-11, 0, 11]) cyl(.35, .35, 5.2, '#fff', -190.4, 0, z);
  sign(scene, 'Milton Keynes Central', -189.2, 7.9, 0, 26, 3, Math.PI / 2, '#c8102e');

  // ---- centre:mk: very long, low, white and glassy ----
  bands(72, 9, 30, 5, -50, '#f2f4f5', '#7fb4cf'); box(74, .8, 34, '#ffffff', 5, 9, -50, false); plane(80, 40, '#e4ded0', 5, .05, -50);
  for (let x = -30; x <= 40; x += 7) for (const z of [-67, -33]) cyl(.4, .4, 9, '#fff', x, 0, z);
  sign(scene, 'centre:mk', 5, 7, -32.6, 22, 4, 0, '#1f2540'); sign(scene, 'centre:mk', 5, 7, -67.4, 22, 4, Math.PI, '#1f2540');

  // ---- The Point: mirrored steps inside a big red pyramid frame ----
  const [px, pz] = POS.point; plane(46, 46, '#d9d3c5', px, .05, pz);
  bands(26, 6, 26, px, pz, '#5f7486', '#26384a', 3); bands(19, 11, 19, px, pz, '#5f7486', '#26384a', 3); bands(12, 16, 12, px, pz, '#5f7486', '#26384a', 3);
  for (const a of [-1, 1]) for (const b of [-1, 1]) beam([px + a * 19, 0, pz + b * 19], [px, 29, pz], .55, '#e2231a');
  for (const s of [.5, .78]) for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) beam([px + a * 19 * (1 - s), 29 * s, pz + b * 19 * (1 - s)], [px + c * 19 * (1 - s), 29 * s, pz + d * 19 * (1 - s)], .3, '#e2231a');
  sign(scene, 'THE POINT', px, 4.2, pz - 13.3, 13, 2.6, Math.PI, '#e2231a');

  // ---- Xscape: huge curved silver roof ----
  const [ex, ez] = POS.xscape; plane(66, 54, '#d9d3c5', ex, .05, ez);
  const shell = new THREE.CylinderGeometry(17, 17, 56, 26, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  shell.computeBoundingBox(); const sb = shell.boundingBox; if (sb.max.y < 1) shell.rotateX(Math.PI); else if (sb.min.y < -1) shell.rotateX(Math.abs(sb.max.z) > Math.abs(sb.min.z) ? -Math.PI / 2 : Math.PI / 2);
  shell.scale(1, 1.25, 1); up.push(part(shell, '#c3ccd4', ex, 0, ez)); solids.push({ x0: ex - 28, x1: ex + 28, z0: ez - 16.5, z1: ez + 16.5, h: 20 });
  for (let x = -24; x <= 24; x += 8) up.push(part(new THREE.TorusGeometry(17.15, .28, 5, 24, Math.PI).rotateY(Math.PI / 2).scale(1, 1.25, 1), '#8f9ca8', ex + x, 0, ez));
  box(30, 7, 6, '#26384a', ex, 0, ez - 18); sign(scene, 'XSCAPE', ex, 9.4, ez - 20.8, 24, 4.6, Math.PI, '#ff6b00'); 

  // ---- Campbell Park: the hill and the Light Pyramid ----
  { const g = new THREE.CircleGeometry(HILL.r, 40, 0, 7), pos = [], idx = [], R = 12, A = 40;
    for (let i = 0; i <= R; i++) for (let j = 0; j < A; j++) { const r = HILL.r * i / R, a = j / A * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, hill(HILL.x + x, HILL.z + z) + .03, z); }
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A; idx.push(a, b, a + A, b, b + A, a + A); }
    g.dispose(); const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setIndex(idx); m.computeVertexNormals(); flat.push(part(m, '#74c25c', HILL.x, 0, HILL.z)); }
  const T0 = 5.6, top = [HILL.x, T0 + 14, HILL.z], cs = [[-4.5, -4.5], [4.5, -4.5], [4.5, 4.5], [-4.5, 4.5]];
  cs.forEach(([a, b], i) => { const [c, d] = cs[(i + 1) % 4]; beam([HILL.x + a, T0 - 1, HILL.z + b], top, .25, '#fff'); for (const s of [.25, .5, .75]) beam([HILL.x + a * (1 - s), T0 + 14 * s, HILL.z + b * (1 - s)], [HILL.x + c * (1 - s), T0 + 14 * s, HILL.z + d * (1 - s)], .15, '#fff'); });
  const glow = new THREE.Mesh(new THREE.ConeGeometry(5.2, 13, 4, 1, true).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false })); glow.position.set(HILL.x, T0 + 6.7, HILL.z); scene.add(glow);

  // ---- Willen Lake and the Peace Pagoda ----
  { const s = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2); flat.push(part(s.clone().scale(LAKE.rx + 3, 1, LAKE.rz + 3), '#efe0b0', LAKE.x, .05, LAKE.z)); 
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = COLOURS.water; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = rnd() * 256, y = rnd() * 256, w = 8 + rnd() * 30; g.strokeStyle = i % 3 ? 'rgba(255,255,255,.22)' : 'rgba(10,70,130,.2)'; g.lineWidth = 1.5 + rnd() * 2.5; for (const q of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + q, y); g.quadraticCurveTo(x + q + w / 2, y - 5, x + q + w, y); g.stroke(); } }
    water = new THREE.CanvasTexture(c); water.wrapS = water.wrapT = THREE.RepeatWrapping; water.colorSpace = THREE.SRGBColorSpace;
    const wet = geo => { const p = geo.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / 22; u[i * 2 + 1] = p.getZ(i) / 22; } geo.setAttribute('uv', new THREE.BufferAttribute(u, 2)); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: water })); m.receiveShadow = true; scene.add(m); };
    wet(s.scale(LAKE.rx, 1, LAKE.rz).translate(LAKE.x, .1, LAKE.z)); const len = EDGE.z1 - EDGE.z0 + 60; plane(CANAL.w * 2 + 2.4, len, '#b9a983', CANAL.x, .06, 30); wet(new THREE.PlaneGeometry(CANAL.w * 2, len).rotateX(-Math.PI / 2).translate(CANAL.x, .075, 30));
    for (const z of h) for (const q of [-1, 1]) { box(8.4, 1, .7, '#b4654a', CANAL.x, .1, z + q * 11.6); box(8.8, .2, 1, '#e6ddc8', CANAL.x, 1.1, z + q * 11.6, false); }
    for (const [z, a, b] of [[-62, '#1f6f54', '#e23b2e'], [48, '#223a7a', '#ffcf1f'], [150, '#8a2338', '#f3e8d2']]) { box(3, 1, 15, a, CANAL.x + .6, 0, z); box(2.4, 1.3, 9.5, b, CANAL.x + .6, 1, z - 1); for (let k = -4; k <= 2; k += 2) box(2.5, .6, .9, '#26384a', CANAL.x + .6, 1.4, z + k - .4, false); cyl(.16, .16, 1.1, '#222', CANAL.x + .6, 2.3, z + 1.8, 8); } }
  const [gx, gz] = POS.pagoda; box(22, 1, 22, '#f4efe2', gx, 0, gz); box(16, 2, 16, '#fffdf6', gx, 0, gz); cyl(6, 6, 3, '#fffdf6', gx, 2, gz, 24); cyl(7.4, 7.4, .5, '#e8dcc0', gx, 5, gz, 24); solids.push({ x0: gx - 5.5, x1: gx + 5.5, z0: gz - 5.5, z1: gz + 5.5, h: 9 });
  up.push(part(new THREE.SphereGeometry(5.6, 24, 12, 0, 7, 0, Math.PI / 2), '#ffffff', gx, 5.5, gz)); box(2, 1.4, 2, '#d9a520', gx, 10.8, gz, false); for (let i = 0; i < 6; i++) cyl(1.3 - i * .18, 1.4 - i * .18, .35, '#d9a520', gx, 12.4 + i * .7, gz, 12); cyl(.12, .2, 6, '#d9a520', gx, 12, gz, 6);

  // ---- Stadium MK: a bowl of dark seats, white roof, and a pitch you can play on ----
  const [sx, sz] = POS.stadium; plane(64, 42, '#58b947', sx, .06, sz); for (let i = -3; i <= 3; i += 2) plane(8, 42, '#66c755', sx + i * 8, .09, sz);
  for (const s of [-1, 1]) { plane(60, .4, '#fff', sx, .13, sz + s * 19); plane(.4, 38, '#fff', sx + s * 30, .13, sz); } plane(.4, 38, '#fff', sx, .13, sz); disc(5, '#fff', sx, .12, sz); disc(4.6, '#58b947', sx, .15, sz);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) { box(76, 3 + k * 3, 3, ['#1c1f2b', '#2a2e3d', '#1c1f2b'][k], sx, 0, sz + s * (23.5 + k * 3)); }
    box(78, .7, 11, '#fff', sx, 13.5, sz + s * 27, false); for (let x = -36; x <= 36; x += 18) cyl(.4, .4, 14, '#fff', sx + x, 0, sz + s * 31.5);
    for (const q of [-1, 1]) for (let k = 0; k < 3; k++) box(3, 3 + k * 3, 15, ['#1c1f2b', '#2a2e3d', '#1c1f2b'][k], sx + s * (35 + k * 3), 0, sz + q * 14);     // gap in the middle to walk or drive in
    for (const q of [-1, 1]) cyl(.18, .18, 3, '#fff', sx + s * 30, 0, sz + q * 4.5, 8); beam([sx + s * 30, 3, sz - 4.5], [sx + s * 30, 3, sz + 4.5], .18, '#fff');
  }
  sign(scene, 'STADIUM MK', sx, 11.4, sz - 32.9, 26, 3.4, Math.PI, '#1c1f2b');

  // ---- Bletchley Park mansion ----
  const [bx, bz] = POS.bletchley; plane(54, 14, '#e4d3a8', bx, .05, bz - 17); box(40, 8, 13, '#b5533c', bx, 0, bz);
  for (const [x, w, hh] of [[-15, 7, 10], [0, 6, 9], [14, 8, 11]]) { box(w, hh, 3, x ? '#f3e8d2' : '#b5533c', bx + x, 0, bz - 7.5); up.push(part(new THREE.CylinderGeometry(.01, w * .72, 4, 4).rotateY(Math.PI / 4), '#7a4436', bx + x, hh + 2, bz - 6)); }
  up.push(part(new THREE.SphereGeometry(3.4, 16, 8, 0, 7, 0, Math.PI / 2), '#5fae8e', bx - 15, 10, bz - 5)); box(41, 1, 14, '#6e3b30', bx, 8, bz, false);
  for (let x = -17; x <= 17; x += 4.8) for (const y of [2, 5.3]) box(1.8, 2, .3, '#fff', bx + x, y, bz - 6.6, false); for (const x of [-8, 7, 18]) box(1.6, 4, 1.6, '#8a3f2d', bx + x, 8, bz + 2, false); box(2.6, 4, .4, '#5a2f1d', bx, 0, bz - 9.1, false);
  sign(scene, 'Bletchley Park', bx, 7.2, bz - 9.15, 5.8, 1.5, Math.PI, '#2f5d46');

  // ---- offices, field fence, stunt ramps ----
  for (const [x, z, w, d, hh, c] of [[-105, 32, 26, 22, 20, '#d8dee4'], [-72, 34, 22, 26, 14, '#c9b79c'], [-104, 72, 24, 24, 12, '#b8c4cc'], [-70, 74, 24, 20, 24, '#dfe5e8']]) bands(w, hh, d, x, z, c, '#4f7f9f');
  for (let x = -212; x <= -152; x += 5) for (const z of [-132, -66]) if (!(z === -66 && x > -190 && x < -172)) box(.4, 1.3, .4, '#8a6a48', x, 0, z, false);
  for (const z of [-132, -66]) for (const [a, b] of z === -66 ? [[-212, -190], [-172, -152]] : [[-212, -152]]) for (const y of [.5, 1]) box(b - a, .18, .15, '#a07c54', (a + b) / 2, y, z, false);

  // ---- Cranfield Airport: runway, hangars and a control tower ----
  plane(24, 236, '#4b5060', 356, .07, 0); plane(44, 120, '#7d8290', 322, .065, 40); for (let z = -100; z <= 100; z += 14) plane(.9, 7, '#fff', 356, .11, z); for (const e of [-1, 1]) for (let k = -8; k <= 8; k += 4) plane(1.8, 9, '#fff', 356 + k, .11, e * 110);
  for (const e of [-1, 1]) for (let z = -112; z <= 112; z += 16) box(.4, .5, .4, '#ffe14d', 356 + e * 12.8, 0, z, false);
  for (const z of [62, 88]) { up.push(part(new THREE.CylinderGeometry(9, 9, 20, 20, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#8fa39a', 312, 0, z)); solids.push({ x0: 302, x1: 322, z0: z - 9, z1: z + 9, h: 9 }); box(.4, 7, 13, '#39434a', 322.1, 0, z, false); }
  cyl(2.6, 3.4, 13, '#f1efe8', 306, 0, 4, 12); cyl(5, 4, 3.4, '#2f4a5c', 306, 13, 4, 12); cyl(5.4, 5.4, .6, '#e8332a', 306, 16.4, 4, 12); cyl(.1, .1, 5, '#fff', 306, 17, 4, 6); solids.push({ x0: 303, x1: 309, z0: 1, z1: 7, h: 13 }); skirt(7, 7, 306, 4);
  sign(scene, 'Cranfield Airport', 322.4, 8.3, 75, 14, 2.2, Math.PI / 2, '#1f2540');

  // ---- lamp posts, benches, hedges and bus stops ----
  const lamp = (x, z, a) => { cyl(.1, .15, 6, '#77808c', x, 0, z, 6); box(a ? .16 : 1.8, .14, a ? 1.8 : .16, '#77808c', x + (a ? 0 : -Math.sign(x - v.reduce((p, q) => Math.abs(q - x) < Math.abs(p - x) ? q : p)) * .8), 6, z + (a || 0) * .8, false); };
  const junction = (x, z) => v.some(q => Math.abs(q - x) < 19) && h.some(q => Math.abs(q - z) < 19);
  h.forEach((z, i) => { for (let x = x0 + 6, k = 0; x < hx1[i]; x += 23, k++) { const s = k % 2 ? 1 : -1; if (!junction(x, z) && Math.abs(x - CANAL.x) > 6) lamp(x, z + s * 7, -s); } });
  v.forEach(x => { for (let z = z0 + 6, k = 0; z < z1; z += 23, k++) { const s = k % 2 ? 1 : -1; if (!junction(x, z)) lamp(x + s * 7, z, 0); } });
  for (const [x, z] of [[-172, -14], [-172, 14], [-24, -29], [34, -29], [20, 30], [70, 24], [126, 24], [170, 40], [190, -80], [220, -84], [-90, 142], [-50, 142]]) { box(2.4, .16, .8, '#a8703f', x, .55, z, false); box(2.4, .7, .14, '#a8703f', x, .8, z - .4, false); for (const q of [-1, 1]) box(.16, .55, .7, '#4a4f5c', x + q, 0, z, false); }
  for (const [x, z, s] of [[-139, 13, 1], [112, 13, 1], [19, -13, -1], [99, 113, 1], [-26, 13, 1], [-84, 113, 1]]) { box(4.6, .18, 1.9, '#e23b2e', x, 2.7, z, false); box(4.4, 2, .1, '#a9d8ea', x, .6, z + s * .85, false); for (const q of [-2.1, 2.1]) box(.14, 2.7, .14, '#3b4252', x + q, 0, z + s * .8, false); box(3, .15, .6, '#a8703f', x, .6, z + s * .4, false); }

  // ---- far-off hills all the way round ----
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, d = 1 + rnd() * .22; up.push(part(new THREE.SphereGeometry(1, 14, 7, 0, 7, 0, Math.PI / 2).scale(60 + rnd() * 50, 16 + rnd() * 34, 55 + rnd() * 40), ['#6fae7a', '#7dbb84', '#639f78'][i % 3], 84 + Math.cos(a) * 430 * d, -2, 30 + Math.sin(a) * 330 * d)); }

  // Sort everything into squares of the map, so the phone only draws the squares it can see
  const CELL = 130, chunk = (list, cast) => { const m = new Map(); for (const g of list) { g.computeBoundingSphere(); const c = g.boundingSphere, k = c.radius > 160 ? 'big' : Math.round(c.center.x / CELL) + ',' + Math.round(c.center.z / CELL); m.has(k) ? m.get(k).push(g) : m.set(k, [g]); } for (const l of m.values()) { const o = merge(l, WMAT); o.castShadow = cast; scene.add(o); } };
  chunk(flat, false); const addUp = () => chunk(up, true);

  // ---- Kenney's trees, houses and clouds, drawn in batches so phones stay quick ----
  const clear = (x, z, m) => !(x > 288 && Math.abs(z) < 128) && Math.abs(x - CANAL.x) > 6 + m && !ROADS.v.some(q => Math.abs(q - x) < 13 + m && z > z0 - 10 && z < z1 + 10) && !ROADS.h.some((q, i) => Math.abs(q - z) < 13 + m && x > x0 - 10 && x < hx1[i] + 10) && !solids.some(s => x > s.x0 - 3 - m && x < s.x1 + 3 + m && z > s.z0 - 3 - m && z < s.z1 + 3 + m)
    && ((x - LAKE.x) / (LAKE.rx + 7)) ** 2 + ((z - LAKE.z) / (LAKE.rz + 7)) ** 2 > 1 && !(x < -145 && z > -140 && z < 45) && Math.hypot(x - HILL.x, z - HILL.z) > 25 && !(Math.abs(x - POS.pagoda[0]) < 24 && Math.abs(z - POS.pagoda[1]) < 34) && Math.hypot(x - sx, (z - sz) * 1.2) > 56 && !(Math.abs(x - bx) < 32 && z > bz - 32 && z < bz);
  function scatter(name, list, cut) {
    let src; models[name].traverse(o => { if (o.isMesh && !src) src = o; }); const geo = src.geometry.clone();
    if (cut && geo.index) { const p = geo.attributes.position, a = geo.index.array, k = []; for (let i = 0; i < a.length; i += 3) if (Math.max(p.getY(a[i]), p.getY(a[i + 1]), p.getY(a[i + 2])) > .06) k.push(a[i], a[i + 1], a[i + 2]); geo.setIndex(k); }
    let mt = src.material; if (name === 'cloud') { mt = mt.clone(); mt.emissive.set('#9fb4c4'); }
    const cells = new Map(); for (const l of list) { const k = name === 'cloud' ? 0 : Math.round(l.x / CELL) + ',' + Math.round(l.z / CELL); cells.has(k) ? cells.get(k).push(l) : cells.set(k, [l]); }
    for (const c of cells.values()) { const m = new THREE.InstancedMesh(geo, mt, c.length), o = new THREE.Object3D(); c.forEach((l, i) => { o.position.set(l.x, l.y || 0, l.z); o.rotation.y = l.r; o.scale.setScalar(l.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = name !== 'cloud'; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); }
  }
  const homes = [[], [], [], []]; let n = 0;
  for (const [ax, az, nx, nz] of [[-112, -80, 4, 4], [-205, 75, 5, 4], [174, 60, 7, 2], [-205, 150, 5, 3], [174, 126, 7, 4]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = ax + i * 16, z = az + j * 19; if (!clear(x, z, -1)) continue; homes[n++ % 4].push({ x, z, s: 9, r: j % 2 ? 0 : Math.PI }); { const q = j % 2 ? 1 : -1; if (clear(x, z + q * 7, -3)) { up.push(part(new THREE.BoxGeometry(12, 1, .7), '#3f8f4b', x, .5, z + q * 8.2)); up.push(part(new THREE.BoxGeometry(2, .1, 4), '#cfc6b2', x, .06, z + q * 6.4)); } } solids.push({ x0: x - 4, x1: x + 4, z0: z - 4, z1: z + 4, h: 7 });
  }
  homes.forEach((l, i) => l.length && scatter('building-small-' + 'abcd'[i], l, false));
  const trees = (count, s) => { const l = []; for (let k = 0; l.length < count && k < count * 30; k++) { const x = EDGE.x0 - 20 + rnd() * (EDGE.x1 - EDGE.x0 + 40), z = EDGE.z0 - 20 + rnd() * (EDGE.z1 - EDGE.z0 + 40); if (clear(x, z, 2)) l.push({ x, z, s: s * (.8 + rnd() * .5), r: Math.floor(rnd() * 4) * 1.571 }); } return l; };
  // Milton Keynes roads are lined with trees and hedges
  const lined = []; const row = (x, z, i, vert) => { if (clear(x, z, 1.5) && !['centre', 'xscape', 'point', 'stadium', 'bletchley', 'pyramid'].some(k => Math.abs(POS[k][0] - x) < 25 && Math.abs(POS[k][1] - z) < 62)) { lined.push({ x, z, s: 8 + rnd() * 3, r: Math.floor(rnd() * 4) * 1.571 }); if (i % 3 === 0) up.push(part(new THREE.BoxGeometry(vert ? 1.2 : 8, 1.1, vert ? 8 : 1.2), '#4b9a4f', x, .5, z)); } };
  h.forEach((z, j) => { for (let x = x0, i = 0; x < hx1[j]; x += 13, i++) for (const s of [-1, 1]) row(x, z + s * 16.5, i, false); }); v.forEach(x => { for (let z = z0, i = 0; z < z1; z += 13, i++) for (const s of [-1, 1]) row(x + s * 16.5, z, i, true); });
  scatter('grass-trees-tall', lined, true); scatter('grass-trees', trees(110, 8), true); scatter('grass-trees-tall', trees(90, 10), true);
  const tuft = [], tg = mergeGeometries([0, 1, 2].map(k => part(new THREE.ConeGeometry(.09, .75, 3), k ? '#5fb653' : '#8fdd6c', (k - 1) * .2, .34, k % 2 * .14, 0, 0, (k - 1) * -.3))), bloom = mergeGeometries([part(new THREE.CylinderGeometry(.03, .03, .5, 3), '#4b9a4f', 0, .25, 0), part(new THREE.SphereGeometry(.15, 6, 4), '#ffffff', 0, .55, 0), part(new THREE.SphereGeometry(.07, 5, 4), '#ffd23f', 0, .66, 0)]);
  for (const [g, n] of [[tg, 1300], [bloom, 380]]) { const cells = new Map(); for (let i = 0; i < n; i++) { const x = EDGE.x0 + rnd() * (EDGE.x1 - EDGE.x0), z = EDGE.z0 + rnd() * (EDGE.z1 - EDGE.z0); if (!clear(x, z, -1)) continue; const k = Math.round(x / 70) + ',' + Math.round(z / 70); (cells.get(k) || cells.set(k, []).get(k)).push([x, z]); } for (const l of cells.values()) { const m = new THREE.InstancedMesh(g, VMAT, l.length), o = new THREE.Object3D(); l.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = rnd() * 6; o.scale.setScalar(.9 + rnd() * .9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); tuft.push(m); scene.add(m); } }
  addUp();
  const puffy = mergeGeometries([[0, 0, 0, 7], [7, -1, 1, 5], [-7.5, -1, 0, 5.4], [3, 2.6, -1, 5], [-3, 1.6, 2, 5.2], [12, -2, 0, 3.2], [-12.5, -2, 0, 3.4]].map(([x, y, z, r]) => part(new THREE.SphereGeometry(r, 12, 8).scale(1, .72, .9), '#ffffff', x, y, z))), sky3 = new THREE.InstancedMesh(puffy, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#a9bccb', fog: false }), 26), co = new THREE.Object3D(); for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = 60 + rnd() * 380; co.position.set(80 + Math.cos(a) * d, 88 + rnd() * 34, 20 + Math.sin(a) * d * .8); co.rotation.y = rnd() * 6; co.scale.setScalar(.8 + rnd() * 1.1); co.updateMatrix(); sky3.setMatrixAt(i, co.matrix); } sky3.frustumCulled = false; scene.add(sky3);
  // ---- sky that fades from deep blue to pale at the horizon ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(640, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color('#3f9fe8') }, b: { value: new THREE.Color(COLOURS.sky) }, s: { value: new THREE.Vector3(-26, 40, 24).normalize() } }, vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b, s; varying vec3 d; void main() { vec3 q = normalize(d); float k = max(0., dot(q, s)); vec3 c = mix(b, a, smoothstep(.0, .6, q.y)) + vec3(1., .85, .55) * (pow(k, 350.) * 1.4 + pow(k, 12.) * .22); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
  return { glow, water, sky, tuft };
}

// ---- Loops for the traffic. Cars keep to the left and go round the roundabouts, like real Milton Keynes ----
export function trafficLoops() {
  const { v, h } = ROADS, O = 2.8, loops = [];
  for (const [a, b, c, d] of [[0, 1, 0, 1], [1, 2, 1, 2], [2, 3, 0, 1], [0, 3, 0, 2], [1, 3, 0, 2]]) {
    const js = []; for (let i = a; i <= b; i++) js.push([v[i], h[d]]); for (let i = d - 1; i >= c; i--) js.push([v[b], h[i]]); for (let i = b - 1; i >= a; i--) js.push([v[i], h[c]]); for (let i = c + 1; i < d; i++) js.push([v[a], h[i]]);
    const pts = []; js.forEach((p, i) => {
      const q = js[(i + js.length - 1) % js.length], n = js[(i + 1) % js.length], dir = (m, k) => { const l = Math.hypot(k[0] - m[0], k[1] - m[1]); return [(k[0] - m[0]) / l, (k[1] - m[1]) / l]; }, e = dir(q, p), f = dir(p, n), L = u => [u[1], -u[0]], le = L(e), lf = L(f), P = (u, l, x, y) => pts.push(new THREE.Vector3(p[0] + u[0] * x + l[0] * y, 0, p[1] + u[1] * x + l[1] * y));
      P(e, le, -30, O); P(e, le, -17, O + .4); if (e[0] === f[0] && e[1] === f[1]) { P(e, le, -9, 7.6); P(e, le, 0, 11); P(e, le, 9, 7.6); } else pts.push(new THREE.Vector3(p[0] + (le[0] + lf[0]) * 7.7, 0, p[1] + (le[1] + lf[1]) * 7.7)); P(f, lf, 17, O + .4); P(f, lf, 30, O);
    }); const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); curve.arcLengthDivisions = 900; loops.push(curve);
  }
  return loops;
}
