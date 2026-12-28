// The town: a small, squashed-up Milton Keynes. x goes east, z goes south.
import * as THREE from 'three';
import { mergeGeometries } from './utils/BufferGeometryUtils.js';
import { COLOURS, PLACES, ESTATES } from './settings.js';
import { buildOuter } from './outer.js';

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
export const GMAT = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffc766', emissiveIntensity: 0 });   // windows: these light up at night
export const merge = (parts, mat = VMAT) => { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = true; m.receiveShadow = true; return m; };

let seed = 11; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const EDGE = { x0: -780, x1: 1150, z0: -830, z1: 790 }, CORE = { x0: -225, x1: 392, z0: -292, z1: 212 };   // the whole map, and the middle of town
export const ROADS = { v: [-130, -45, 55, 140], h: [-200, -100, 0, 100], x0: -160, x1: 165, hx1: [165, 165, 165, 312], z0: -240, z1: 125 };
// The bigger road grid round the outside: where each road is, where it starts and where it ends
export const XS = [-690, -500, -310, -130, 55, 262, 460, 650, 840, 1040], ZS = [-740, -520, -300, -100, 100, 290, 490, 690];
export const OUTV = [...[-690, -500, -310, 460, 650, 840, 1040].map(x => [x, -780, 740]), [-130, -780, -240], [-130, 125, 740], [55, -780, -240], [55, 290, 740], [262, -780, -300], [262, 100, 740]];
export const OUTH = [...[-740, -520, -300, 290, 490, 690].map(z => [z, -740, 1090]), [-100, -740, -310], [100, -740, -160], [-100, 460, 1090], [100, 460, 1090]];
export const crossings = []; for (const [x, a, b] of OUTV) for (const [z, c, d] of OUTH) if (z >= a - 1 && z <= b + 1 && x >= c - 1 && x <= d + 1 && !crossings.some(q => q[0] === x && q[1] === z)) crossings.push([x, z]);
crossings.push([262, 100]);
export const nearRoadV = (x, z, m) => ROADS.v.some(q => Math.abs(q - x) < m) && z > ROADS.z0 - 4 && z < ROADS.z1 + 4 || OUTV.some(([c, a, b]) => Math.abs(c - x) < m && z > a - 4 && z < b + 4), nearRoadH = (x, z, m) => ROADS.h.some((q, k) => Math.abs(q - z) < m && x > ROADS.x0 - 4 && x < ROADS.hx1[k] + 4) || OUTH.some(([c, a, b]) => Math.abs(c - z) < m && x > a - 4 && x < b + 4), onRoad = (x, z, m = 8) => nearRoadV(x, z, m) || nearRoadH(x, z, m);
export const blocks = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) if (!(c > 1 && c < 6 && r > 1 && r < 5)) { const [name, kind] = ESTATES[r][c]; blocks.push({ id: r * 9 + c, name, kind, x: (XS[c] + XS[c + 1]) / 2, z: (ZS[r] + ZS[r + 1]) / 2, w: XS[c + 1] - XS[c], d: ZS[r + 1] - ZS[r] }); }
export const blockAt = (x, z) => blocks.find(b => Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2);
export const DOORS = {};                                    // doors you can go through: x, z, which way they face
export const CANAL = { x: 156.5, w: 3 };
export const LAKE = { x: 212, z: -20, rx: 42, rz: 52 };
export const LAKES = [LAKE, { x: -595, z: 195, rx: 52, rz: 44, b: 36 }, { x: 361, z: 590, rx: 62, rz: 54, b: 59 }, { x: 150, z: -632, rx: 34, rz: 26, b: 4 }, { x: -405, z: 0, rx: 32, rz: 26, b: 28 }, { x: 555, z: 190, rx: 34, rz: 24, b: 42 }, { x: 945, z: 560, rx: 22, rz: 15, b: 62 }];
export const BOWL = { x: -405, z: 390, at(x, z) { const d = Math.hypot(x - this.x, z - this.z); if (d > 84 || d < 30) return 0; const a = Math.abs(Math.atan2(x - this.x, -(z - this.z))), k = Math.max(0, Math.min(1, (a - .7) / .35)); return 9 * k * Math.exp(-(((d - 58) / 14) ** 2)); } };
export const HILL = { x: 98, z: -50, r: 30, h: 6 };
export const POS = {
  station: [-176, 0], cows: [-182, -98], centre: [5, -50], point: [-12, 48], xscape: [98, 52], pyramid: [98, -50], pagoda: [205, -112], stadium: [85, 165], bletchley: [-70, 160], airfield: [326, 20],
  gullivers: [97, -150], windmill: [-88, -150], rose: [5, -168], buszy: [5, -132], theatre: [29, 50], trees: [200, -188], university: [325, 168], museum: [-190, -214],
  home: [-268, 66], stony: [-595, -630], wolverton: [-405, -630], newport: [745, -630], linford: [-37, -410], bowl: [-405, 390], furzton: [-595, 252], caldecotte: [361, 522], safari: [745, 590], kingston: [745, 0], raceway: [555, -410], factory: [555, -630], crash: [940, -630], manor: [940, 390],
};
// Places where no random tree or house may grow: x, z, half width, half depth
const KEEP = [[97, -150, 29, 40], [-88, -150, 22, 26], [5, -150, 30, 36], [29, 50, 15, 24], [200, -188, 26, 34], [325, 168, 40, 28], [-190, -214, 30, 26], [-70, 182, 30, 14], [98, 80, 14, 9]];
export const BOUNCE = [];                                   // trampolines: x, z, radius
export const LAMPS = [];                                    // where the street lights shine at night
export const SNOW = { x: 98, z: 24, r: 34 };                // it always snows by Xscape
// the rollercoaster track: goes round Gulliver's Land
export const COASTER = new THREE.CatmullRomCurve3([[78, 2.5, -138], [78, 3, -150], [78, 9, -162], [80, 17, -174], [88, 19, -181], [96, 10, -181], [104, 5, -180], [112, 11, -180], [118, 14, -172], [116, 6, -162], [118, 3.5, -152], [117, 9, -142], [110, 12, -134], [102, 6, -133], [94, 3, -136], [88, 5, -131], [82, 3, -131]].map(p => new THREE.Vector3(...p)), true, 'centripetal');
export const solids = [];                                   // boxes nobody can walk through: x0,x1,z0,z1,h
// The map is cut into squares, so we only check the boxes nearby
const GRID = 24, squares = new Map(), none = [], into = s => { for (let i = Math.floor((s.x0 - 6) / GRID); i <= Math.floor((s.x1 + 6) / GRID); i++) for (let j = Math.floor((s.z0 - 6) / GRID); j <= Math.floor((s.z1 + 6) / GRID); j++) { const k = i * 4096 + j; squares.has(k) ? squares.get(k).push(s) : squares.set(k, [s]); } };
solids.push = function (...l) { for (const s of l) { this[this.length] = s; into(s); } return this.length; };
export const unsolid = l => { for (const s of l) { const i = solids.indexOf(s); if (i >= 0) solids.splice(i, 1); for (const q of squares.values()) { const k = q.indexOf(s); if (k >= 0) q.splice(k, 1); } } };
export const solidsAt = (x, z) => squares.get(Math.floor(x / GRID) * 4096 + Math.floor(z / GRID)) || none;
export const FLOORS = [];                                   // rooms with a sloping floor: x0, x1 and at(x, z)
const bridge = [...ROADS.h, ...OUTH.filter(([, a, b]) => a < CANAL.x && b > CANAL.x).map(q => q[0])];
export const inLake = (x, z) => x < 2000 && ((Math.abs(x - CANAL.x) < CANAL.w && !bridge.some(q => Math.abs(q - z) < 11.5)) || LAKES.some(l => ((x - l.x) / l.rx) ** 2 + ((z - l.z) / l.rz) ** 2 < 1));
export const hill = (x, z) => { if (x > 2000) { const f = FLOORS.find(f => x > f.x0 && x < f.x1); return f ? f.at(x, z) : 0; } const d = Math.hypot(x - HILL.x, z - HILL.z) / HILL.r; return d < 1 ? HILL.h * (.5 + .5 * Math.cos(d * Math.PI)) : x < -310 ? BOWL.at(x, z) : 0; };
export function groundAt(x, z, y) { let g = inLake(x, z) ? -.8 : hill(x, z); for (const s of solidsAt(x, z)) if (s.h > g && y > s.h - .6 && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) g = s.h; return g; }
export function pushOut(e, r) {                             // returns how hard it was pushed
  let hit = 0;
  for (const s of solidsAt(e.x, e.z)) {
    if (e.y > s.h - .6 || e.x < s.x0 - r || e.x > s.x1 + r || e.z < s.z0 - r || e.z > s.z1 + r) continue;
    const cx = Math.max(s.x0, Math.min(s.x1, e.x)), cz = Math.max(s.z0, Math.min(s.z1, e.z)), dx = e.x - cx, dz = e.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > .001) { e.x = cx + dx / d * r; e.z = cz + dz / d * r; hit = Math.max(hit, r - d); }
    else { const a = [e.x - s.x0, s.x1 - e.x, e.z - s.z0, s.z1 - e.z], m = Math.min(...a), i = a.indexOf(m); if (i === 0) e.x = s.x0 - r; if (i === 1) e.x = s.x1 + r; if (i === 2) e.z = s.z0 - r; if (i === 3) e.z = s.z1 + r; hit = r; }
  }
  if (e.x > 2000) return hit;                               // indoors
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
  let water, wet;
  const farList = [], far = m => { const c = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere; farList.push({ m, x: c.center.x, z: c.center.z, r: c.radius }); }, flat = [], up = [], panes = [], moving = [];                                 // painted ground, and everything that stands up
  const plane = (w, d, col, x, y, z) => flat.push(part(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), col, x, y, z));
  const disc = (r, col, x, y, z, n = 28) => flat.push(part(new THREE.CircleGeometry(r, n).rotateX(-Math.PI / 2), col, x, y, z));
  const box = (w, h, d, col, x, y, z, solid = true) => { up.push(part(new THREE.BoxGeometry(w, h, d), col, x, y + h / 2, z)); if (solid) solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: y + h }); };
  const cyl = (a, b, h, col, x, y, z, n = 14) => up.push(part(new THREE.CylinderGeometry(a, b, h, n), col, x, y + h / 2, z));
  const beam = (a, b, r, col) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); up.push(part(g, col, ...A.add(B).multiplyScalar(.5).toArray())); };
  const bands = (w, h, d, x, z, col, glass, step = 3.2) => { box(w, h, d, col, x, 0, z); for (let y = 1.4; y < h - 1; y += step) panes.push(part(new THREE.BoxGeometry(w + .2, 1.9, d + .2), glass, x, y + .95, z));
    for (let q = -w / 2 + 2; q < w / 2; q += 3.6) box(.28, h, d + .5, col, x + q, 0, z, false); for (let q = -d / 2 + 2; q < d / 2; q += 3.6) box(w + .5, h, .28, col, x, 0, z + q, false);
    box(w + .7, .6, d + .7, col, x, h - .3, z, false); if (w > 14 && d > 8) { box(4, 1.6, 3, '#aeb6bd', x - w * .2, h, z, false); box(2.4, 1, 2.4, '#8e979f', x + w * .22, h, z + 1, false); }
    skirt(w, d, x, z); };
  const skirt = (w, d, x, z) => { plane(w + 5, d + 5, '#a9a496', x, .062, z); plane(w + 1.6, d + 1.6, '#6f6c66', x, .072, z); };

  // ---- ground, grid roads, roundabouts and the red paths called redways ----
  for (let x = -1600; x < 2000; x += 300) for (let z = -1600; z < 1600; z += 300) plane(300, 300, COLOURS.grass, x + 150, 0, z + 150);
  const { v, h, x0, x1, hx1, z0, z1 } = ROADS, D = z1 - z0, KERB = '#dcd8cc';
  h.forEach((z, i) => { const L = hx1[i] - x0, m = (hx1[i] + x0) / 2; for (const s of [-1, 1]) { plane(L, 3, COLOURS.redway, m, .085, z + s * 9.5); plane(L, .5, KERB, m, .12, z + s * 5.6); } plane(L, 11, COLOURS.road, m, .1, z); });
  for (const x of v) { for (const s of [-1, 1]) { plane(3, D, COLOURS.redway, x + s * 9.5, .09, (z0 + z1) / 2); if (s) plane(.5, D, KERB, x + s * 5.6, .125, (z0 + z1) / 2); } plane(11, D, COLOURS.road, x, .11, (z0 + z1) / 2); }
  for (let i = 0; i < h.length; i++) for (let z = h[i], x = x0 + 4; x < hx1[i]; x += 8) if (!v.some(q => Math.abs(q - x) < 16)) plane(3.4, .3, '#fff', x, .15, z);
  for (const x of v) for (let z = z0 + 4; z < z1; z += 8) if (!h.some(q => Math.abs(q - z) < 16)) plane(.3, 3.4, '#fff', x, .15, z);
  for (const x of v) for (const z of h) {
    disc(16.1, KERB, x, .13, z, 40); disc(15.5, COLOURS.road, x, .14, z, 40);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = -4; k <= 4; k += 2) plane(a ? 2.6 : 1, a ? 1 : 2.6, '#f4f4f0', x + a * 20 + b * k, .16, z + b * 20 + a * k);   // zebra crossings
    up.push(part(new THREE.CylinderGeometry(6.6, 7, .35, 28), '#e9e6da', x, .17, z)); up.push(part(new THREE.CylinderGeometry(6, 6, .5, 28), '#6dbb55', x, .25, z));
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
    wet = geo => { const p = geo.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / 22; u[i * 2 + 1] = p.getZ(i) / 22; } geo.setAttribute('uv', new THREE.BufferAttribute(u, 2)); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: water })); m.receiveShadow = true; m.geometry.computeBoundingSphere(); far(m); scene.add(m); };
    wet(s.scale(LAKE.rx, 1, LAKE.rz).translate(LAKE.x, .1, LAKE.z)); const len = EDGE.z1 - EDGE.z0 + 60; for (let z = EDGE.z0 - 30; z < EDGE.z1 + 30; z += 120) { plane(CANAL.w * 2 + 2.4, 120, '#b9a983', CANAL.x, .06, z + 60); wet(new THREE.PlaneGeometry(CANAL.w * 2, 120).rotateX(-Math.PI / 2).translate(CANAL.x, .075, z + 60)); }
    for (const z of bridge) for (const q of [-1, 1]) { box(8.4, 1, .7, '#b4654a', CANAL.x, .1, z + q * 11.6); box(8.8, .2, 1, '#e6ddc8', CANAL.x, 1.1, z + q * 11.6, false); }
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

  // ---- extra detail on the older landmarks ----
  const drum = (r, len, col, x, y, z, alongX) => up.push(part(new THREE.CylinderGeometry(r, r, len, 22).rotateX(Math.PI / 2).rotateY(alongX ? Math.PI / 2 : 0), col, x, y, z));
  for (const x of [-22, 5, 32]) for (const s of [-1, 1]) { const q = -50 + s * 23.5; box(9, .5, 7, '#23272f', x, 5.2, q, false); box(6, .3, 4.4, '#9fd0e4', x, 5.7, q, false); for (const a of [-4, 4]) for (const b of [-3, 3]) box(.35, 5.2, .35, '#23272f', x + a, 0, q + b, false); }   // the black porches outside centre:mk
  drum(5.5, 26, '#8fc4dc', 5, 8.6, -50, true); for (let x = -8; x <= 18; x += 5.2) up.push(part(new THREE.TorusGeometry(5.6, .18, 5, 24).rotateY(Math.PI / 2), '#ffffff', x, 8.6, -50));
  for (const x of [-26, -14, 24, 36]) for (const z of [-26, -74]) { box(2.6, .7, 2.6, '#cfc6b2', x, 0, z, false); up.push(part(new THREE.SphereGeometry(1.5, 10, 7), '#4aa653', x, 2.1, z)); }
  box(9, 24, 9, '#5b2a86', ex, 0, 80); panes.push(part(new THREE.BoxGeometry(3.4, 18, 9.3), '#b79be0', ex, 13, 80)); drum(1.6, 9.4, '#ffcf1f', ex, 25, 80, false); sign(scene, 'SKY DIVE', ex, 4, 75.3, 7, 1.8, Math.PI, '#5b2a86');   // indoor sky diving next to Xscape
  disc(24, '#f4fbff', SNOW.x, .155, SNOW.z + 3, 32); for (const [x, z] of [[84, 27], [113, 27], [88, 19]]) { up.push(part(new THREE.SphereGeometry(1.1, 12, 9), '#ffffff', x, .9, z), part(new THREE.SphereGeometry(.8, 12, 9), '#ffffff', x, 2.4, z), part(new THREE.SphereGeometry(.55, 12, 9), '#ffffff', x, 3.5, z), part(new THREE.ConeGeometry(.12, .7, 6).rotateX(-Math.PI / 2), '#ff8a1f', x, 3.5, z - .8), part(new THREE.CylinderGeometry(.4, .4, .5, 12), '#22242e', x, 4.2, z)); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { cyl(.3, .45, 21, '#cfd6de', sx + a * 43, 0, sz + b * 31, 8); box(4.4, 2.6, .5, '#fdf7dc', sx + a * 43, 20.5, sz + b * 31, false); }
  for (const x of [-18, 0, 18]) { box(13, 3.4, 6, '#5f7f63', bx + x, 0, bz + 21); up.push(part(new THREE.CylinderGeometry(.01, 4.6, 2.2, 4).rotateY(Math.PI / 4).scale(2, 1, 1), '#4c5560', bx + x, 4.5, bz + 21)); for (const q of [-4, 0, 4]) panes.push(part(new THREE.BoxGeometry(1.6, 1.2, .2), '#cfe3ea', bx + x + q, 1.9, bz + 17.9)); }
  // the railway: a train rushes past the station
  { const len = EDGE.z1 - EDGE.z0 + 60, m = (EDGE.z1 + EDGE.z0) / 2; for (let z = EDGE.z0 - 30; z < EDGE.z1 + 30; z += 120) { plane(5.4, 120, '#9a9184', -219, .055, z + 60); for (const s of [-1, 1]) box(.16, .22, 120, '#7b828e', -219 + s * .8, .06, z + 60, false); } for (let z = EDGE.z0; z < EDGE.z1; z += 3) plane(2.8, .7, '#6d5a49', -219, .07, z);
    const train = new THREE.Group(); [0, 1, 2, 3].forEach(i => { const c = i % 3 ? '#3f4a63' : '#2f8f4e', l = [part(new THREE.BoxGeometry(2.7, 2.7, 13), c, 0, 1.9, i * 13.8), part(new THREE.BoxGeometry(2.8, .9, 11.6), '#cfeaf5', 0, 2.4, i * 13.8), part(new THREE.BoxGeometry(2.3, .4, 12.6), '#e8edf0', 0, 3.4, i * 13.8)]; if (i % 3 === 0) l.push(part(new THREE.BoxGeometry(2.72, 1.3, .3), '#ffd23f', 0, 1.3, i * 13.8 + (i ? 6.5 : -6.5))); train.add(merge(l)); }); train.position.set(-219, 0, -900); scene.add(train);
    moving.push(t => { const q = (t % 60) / 60; train.position.z = EDGE.z1 + 60 - q * 1800; train.visible = q < .97; }); moving.train = train; }

  // ---- Gulliver's Land: castle gate, big wheel, rollercoaster and trampolines ----
  { const [x, z] = POS.gullivers; plane(52, 70, '#f0d9a8', x, .05, z); for (let i = 0; i < 6; i++) plane(5, 5, i % 2 ? '#ff9fb5' : '#8fd8f5', x - 8 + i * 5, .08, z + 24);
    for (const s of [-1, 1]) { const q = x + s * 9; cyl(3, 3.3, 11, '#e9c7e8', q, 0, -116, 14); solids.push({ x0: q - 3, x1: q + 3, z0: -119, z1: -113, h: 11 }); up.push(part(new THREE.ConeGeometry(3.9, 6, 14), s > 0 ? '#ff5a8a' : '#3a86ff', q, 14, -116)); cyl(.08, .08, 2.4, '#fff', q, 16.6, -116, 6); box(1.4, .8, .1, '#ffd23f', q + .7, 18.2, -116, false); box(11, 5, 1.6, '#f3ddf2', x + s * 17.5, 0, -116); for (let k = -4; k <= 4; k += 2) box(1.1, 1, 1.6, '#f3ddf2', x + s * 17.5 + k, 5, -116, false); }
    box(13, 2.8, 1.4, '#e9c7e8', x, 7.4, -116, false); sign(scene, "GULLIVER'S LAND", x, 8.8, -115.2, 13, 2.3, 0, '#d6246e');
    const wheel = new THREE.Group(), wl = []; for (const s of [-1, 1]) { wl.push(part(new THREE.TorusGeometry(10, .22, 6, 36), '#ffffff', 0, 0, s * 1.1)); for (let i = 0; i < 6; i++) wl.push(part(new THREE.BoxGeometry(20, .25, .25), '#ff8fb1', 0, 0, s * 1.1, 0, 0, i * Math.PI / 6)); } wheel.add(merge(wl)); const pods = []; for (let i = 0; i < 12; i++) { const c = ['#ff5a5f', '#ffd23f', '#2ec4b6', '#3a86ff', '#b15cff', '#ff9f1c'][i % 6], p = merge([part(new THREE.CylinderGeometry(1.2, .9, 1.3, 10), c, 0, -1.6, 0), part(new THREE.ConeGeometry(1.4, .8, 10), '#ffffff', 0, .1, 0), part(new THREE.CylinderGeometry(.08, .08, 1.4, 5), '#fff', 0, -.6, 0)]); wheel.add(p); pods.push(p); }
    wheel.position.set(x, 12.6, z - 12); scene.add(wheel); for (const s of [-1, 1]) for (const q of [-1, 1]) beam([x + s * 6, 0, z - 12 + q * 2.4], [x, 12.6, z - 12 + q * 2], .3, '#5b6ee1'); solids.push({ x0: x - 6.5, x1: x + 6.5, z0: z - 14.6, z1: z - 9.4, h: 3 });
    moving.push(t => { wheel.rotation.z = t * .16; pods.forEach((p, i) => { const a = i / 12 * Math.PI * 2; p.position.set(Math.cos(a) * 10, Math.sin(a) * 10, 0); p.rotation.z = -wheel.rotation.z; }); });
    const N = 150, P = []; for (let i = 0; i <= N; i++) P.push(COASTER.getPointAt(i / N % 1)); for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, ox = -dz / l * .7, oz = dx / l * .7; for (const s of [-1, 1]) beam([a.x + ox * s, a.y, a.z + oz * s], [b.x + ox * s, b.y, b.z + oz * s], .13, '#e8332a'); if (i % 2 === 0) beam([a.x - ox, a.y - .1, a.z - oz], [a.x + ox, a.y - .1, a.z + oz], .1, '#ffd23f'); if (i % 6 === 0) beam([a.x, 0, a.z], [a.x, a.y - .1, a.z], .2, '#ffffff'); }
    [[90, -143, '#35c9f0'], [98, -143, '#ff5a8a'], [106, -143, '#b6ff3c'], [98, -152, '#ffd23f']].forEach(([a, b, c]) => { cyl(2.9, 2.9, .7, '#3b4252', a, 0, b, 20); cyl(2.4, 2.4, .1, c, a, .7, b, 20); solids.push({ x0: a - 2.5, x1: a + 2.5, z0: b - 2.5, z1: b + 2.5, h: .55 }); BOUNCE.push([a, b, 2.9]); }); }

  // ---- Bradwell Windmill ----
  { const [x, z] = POS.windmill; plane(30, 34, '#d9c98f', x, .05, z); cyl(3.6, 5, 13, '#e6d9bd', x, 0, z, 16); solids.push({ x0: x - 4.4, x1: x + 4.4, z0: z - 4.4, z1: z + 4.4, h: 13 }); up.push(part(new THREE.SphereGeometry(3.8, 16, 9, 0, 7, 0, Math.PI / 2), '#3b4252', x, 13, z)); for (const y of [3, 7, 10.4]) panes.push(part(new THREE.BoxGeometry(1.1, 1.4, .5), '#cfe3ea', x, y, z + 4.6 - y * .1)); box(1.8, 3, .5, '#7a4a2e', x + 2.4, 0, z + 4.2, false);
    const sails = new THREE.Group(), l = [part(new THREE.CylinderGeometry(.5, .5, 1.6, 10).rotateX(Math.PI / 2), '#5a3f2a')]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, g = []; g.push(part(new THREE.BoxGeometry(.3, 10, .3), '#5a3f2a', 0, 5, 0), part(new THREE.BoxGeometry(2, 7.4, .12), '#fffaf0', .9, 6, 0)); for (let k = 3; k < 10; k += 1.4) g.push(part(new THREE.BoxGeometry(2.2, .14, .2), '#8a6a48', .9, k, 0)); for (const q of g) l.push(q.applyMatrix4(new THREE.Matrix4().makeRotationZ(a))); } sails.add(merge(l)); sails.position.set(x, 13.2, z + 5); scene.add(sails); moving.push(t => { sails.rotation.z = -t * .5; });
    for (let i = 0; i < 12; i++) up.push(part(new THREE.CylinderGeometry(1, 1, 1.5, 12).rotateZ(Math.PI / 2), '#e9c75a', x - 14 + (i % 4) * 2.6, 1, z + 13 + Math.floor(i / 4) * 2.6 - 3)); sign(scene, 'Bradwell Windmill', x + 11, 2.4, z + 12, 7, 1.4, 0, '#5a3f2a'); }

  // ---- The MK Rose: a ring of tall stone pillars, and the Buszy skate park ----
  { const [x, z] = POS.rose; disc(17, '#d9d3c5', x, .06, z, 36); disc(14, '#8fcf78', x, .08, z, 36); disc(5, '#d9d3c5', x, .1, z); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, r = i % 2 ? 12.5 : 9.5, hh = 2.6 + (i * 7 % 5) * .3; box(.7, hh, .7, i % 5 ? '#e7e2d6' : '#c9b79c', x + Math.cos(a) * r, 0, z + Math.sin(a) * r, false); }
    const [a, b] = POS.buszy; plane(54, 26, '#b9bec8', a, .055, b); box(46, .8, 9, '#e8edf0', a, 6.4, b + 8, false); for (let q = -20; q <= 20; q += 10) cyl(.4, .4, 6.4, '#c8102e', a + q, 0, b + 8, 10); sign(scene, 'THE BUSZY', a, 6.8, b + 12.6, 16, 1.7, 0, '#c8102e');
    for (const [q, w, col] of [[-19, 7, '#ff9f1c'], [-4, 9, '#2ec4b6'], [12, 8, '#b15cff']]) for (let k = 0; k < 7; k++) { const hh = .28 * (k < 4 ? k + 1 : 7 - k); box(w / 7 + .02, hh, 7, k === 3 ? '#fff' : col, a + q + (k - 3) * w / 7, 0, b - 5); } box(8, .5, .5, '#5b6ee1', a + 22, 0, b - 3); box(8, .5, .5, '#ffd23f', a - 10, 0, b + 2); }

  // ---- Milton Keynes Theatre: glass front under a big wavy roof ----
  { const [x, z] = POS.theatre; plane(28, 46, '#d9d3c5', x, .052, z); box(20, 10, 26, '#e8a33d', x, 0, z + 5); box(14, 17, 13, '#c9632f', x, 0, z + 11); box(20, 9, 9, '#f2f4f5', x, 0, z - 12.5); for (let q = -8; q <= 8; q += 4) panes.push(part(new THREE.BoxGeometry(3.4, 7.4, .3), '#8fd0ea', x + q, 4.4, z - 17.1)); for (let k = 0; k < 14; k++) box(26, .5, 2.7, k % 2 ? '#ffffff' : '#dfe6ec', x, 10.4 + Math.sin(k * .62) * 1.4, z - 19 + k * 2.5, false); for (const q of [-11, 11]) cyl(.35, .35, 10.5, '#fff', x + q, 0, z - 18.5); sign(scene, 'THEATRE', x, 9.2, z - 17.3, 12, 1.8, Math.PI, '#7a1f4a'); }

  // ---- The Tree Cathedral: trees planted in the shape of a church ----
  { const [x, z] = POS.trees, tree = (a, b, s, c) => { cyl(.35, .5, 5 * s, '#7a5a3c', a, 0, b, 7); up.push(part(new THREE.SphereGeometry(2.6 * s, 10, 8).scale(1, 1.5, 1), c, a, 7.2 * s, b)); solids.push({ x0: a - .5, x1: a + .5, z0: b - .5, z1: b + .5, h: 9 }); }; plane(9, 58, '#e3d3a0', x, .055, z); plane(38, 9, '#e3d3a0', x, .056, z - 8);
    for (let k = -28; k <= 28; k += 7) if (Math.abs(k + 8) > 5) for (const s of [-1, 1]) tree(x + s * 7, z + k, 1, '#3f9a54'); for (const s of [-1, 1]) for (const k of [-13.5, -2.5]) for (const q of [13, 19]) tree(x + s * q, z + k, .9, '#5fb653'); for (const s of [-1, 0, 1]) tree(x + s * 5, z - 32 - (s ? 0 : 2), 1.25, '#2f7f46'); for (const k of [10, 16, 22]) for (const s of [-1, 1]) box(1.6, .5, .7, '#a8703f', x + s * 2.6, 0, z + k, false); }

  // ---- The Open University ----
  { const [x, z] = POS.university; plane(74, 50, '#cfd8c4', x, .05, z); bands(26, 12, 14, x - 20, z + 8, '#d9a06a', '#3f5f7d'); bands(20, 18, 14, x + 12, z + 12, '#e8edf0', '#4f7f9f'); box(18, 6, 11, '#f4efe2', x - 4, 0, z - 12); for (let q = -7; q <= 7; q += 3.5) { cyl(.35, .35, 5, '#fff', x - 4 + q, 0, z - 19, 10); panes.push(part(new THREE.BoxGeometry(1.4, 1.8, .2), '#cfe3ea', x - 4 + q, 3, z - 17.6)); } box(20, 1, 14, '#5c6470', x - 4, 6, z - 12.5, false); drum(3.4, .6, '#1f5fa8', x + 27, 6, z - 6, false); drum(2, .7, '#ffffff', x + 27, 6, z - 6, false); cyl(.4, .5, 3, '#1f5fa8', x + 27, 0, z - 6); sign(scene, 'The Open University', x - 4, 5.4, z - 18.4, 12, 1.4, Math.PI, '#1f5fa8'); }

  // ---- Milton Keynes Museum: an old farm, with a tractor and a red phone box ----
  { const [x, z] = POS.museum; plane(56, 46, '#d6c493', x, .05, z); box(24, 6, 9, '#b5533c', x, 0, z - 10); up.push(part(new THREE.CylinderGeometry(.01, 7.6, 4, 4).rotateY(Math.PI / 4).scale(2.2, 1, .9), '#7a4436', x, 8, z - 10)); box(9, 7, 18, '#9c4632', x - 18, 0, z + 6); up.push(part(new THREE.CylinderGeometry(.01, 7.6, 4, 4).rotateY(Math.PI / 4).scale(.9, 1, 1.8), '#5a3f2a', x - 18, 9, z + 6)); box(.3, 5, 5, '#3f8f4b', x - 13.4, 0, z + 6, false); for (const q of [-9, -4, 4, 9]) panes.push(part(new THREE.BoxGeometry(1.7, 1.8, .2), '#cfe3ea', x + q, 3.2, z - 5.4));
    for (const q of [8, 12]) { box(1.5, 3.4, 1.5, '#d8131f', x + q, 0, z + 4); panes.push(part(new THREE.BoxGeometry(1.56, 2, 1), '#e9f6fb', x + q, 1.8, z + 4)); } box(1.6, 1.3, 4, '#2f8f4e', x + 2, .9, z + 12); box(1.7, 1.6, 1.4, '#2f8f4e', x + 2, 1.9, z + 11, false); for (const s of [-1, 1]) { drum(1.2, .5, '#22242e', x + 2 + s * 1.1, 1.2, z + 11, true); drum(.7, .4, '#22242e', x + 2 + s * 1, .7, z + 13.6, true); drum(.5, .6, '#ffd23f', x + 2 + s * 1.1, 1.2, z + 11, true); } sign(scene, 'Milton Keynes Museum', x, 4.9, z - 5.3, 13, 1.4, 0, '#2f5d46'); }

  // ---- sailing boats on Willen Lake ----
  { const boats = ['#ff5a5f', '#ffd23f', '#3a86ff', '#ffffff'].map((c, i) => { const g = new THREE.Group(), sail = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0, 6], [3, .4]].map(p => new THREE.Vector2(...p))), { depth: .08, bevelEnabled: false }); g.add(merge([part(new THREE.SphereGeometry(1, 12, 8).scale(1.1, .6, 2.6), '#f4efe2', 0, .3, 0), part(new THREE.CylinderGeometry(.07, .07, 6.6, 6), '#8a6a48', 0, 3.6, .3), part(sail, c, 0, 1.1, .3, 0, Math.PI / 2, 0)])); scene.add(g); return g; });
    moving.push(t => boats.forEach((g, i) => { const a = t * (.06 + i * .012) * (i % 2 ? -1 : 1) + i * 1.7, f = .5 + (i % 3) * .14; g.position.set(LAKE.x + Math.cos(a) * LAKE.rx * f, .1 + Math.sin(t * 1.6 + i) * .08, LAKE.z + Math.sin(a) * LAKE.rz * f); g.rotation.y = -a + (i % 2 ? Math.PI : 0); g.rotation.z = Math.sin(t * 1.2 + i) * .07; })); }

  // ---- lamp posts, benches, hedges and bus stops ----
  const lamp = (x, z, a) => { LAMPS.push([x, z]); cyl(.1, .15, 6, '#77808c', x, 0, z, 6); box(a ? .16 : 1.8, .14, a ? 1.8 : .16, '#77808c', x + (a ? 0 : -Math.sign(x - v.reduce((p, q) => Math.abs(q - x) < Math.abs(p - x) ? q : p)) * .8), 6, z + (a || 0) * .8, false); };
  const junction = (x, z) => v.some(q => Math.abs(q - x) < 19) && h.some(q => Math.abs(q - z) < 19);
  h.forEach((z, i) => { for (let x = x0 + 6, k = 0; x < hx1[i]; x += 23, k++) { const s = k % 2 ? 1 : -1; if (!junction(x, z) && Math.abs(x - CANAL.x) > 6) lamp(x, z + s * 7, -s); } });
  v.forEach(x => { for (let z = z0 + 6, k = 0; z < z1; z += 23, k++) { const s = k % 2 ? 1 : -1; if (!junction(x, z)) lamp(x + s * 7, z, 0); } });
  for (const [x, z] of [[-70, -128], [120, -118], [-172, -14], [-172, 14], [-24, -29], [34, -29], [20, 30], [70, 24], [126, 24], [170, 40], [190, -80], [220, -84], [-90, 142], [-50, 142]]) { box(2.4, .16, .8, '#a8703f', x, .55, z, false); box(2.4, .7, .14, '#a8703f', x, .8, z - .4, false); for (const q of [-1, 1]) box(.16, .55, .7, '#4a4f5c', x + q, 0, z, false); }
  for (const [x, z, s] of [[-139, 13, 1], [112, 13, 1], [19, -13, -1], [99, 113, 1], [-26, 13, 1], [-84, 113, 1]]) { box(4.6, .18, 1.9, '#e23b2e', x, 2.7, z, false); box(4.4, 2, .1, '#a9d8ea', x, .6, z + s * .85, false); for (const q of [-2.1, 2.1]) box(.14, 2.7, .14, '#3b4252', x + q, 0, z + s * .8, false); box(3, .15, .6, '#a8703f', x, .6, z + s * .4, false); }

  // ---- far-off hills all the way round ----
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, d = 1 + rnd() * .22; up.push(part(new THREE.SphereGeometry(1, 14, 7, 0, 7, 0, Math.PI / 2).scale(60 + rnd() * 50, 16 + rnd() * 34, 55 + rnd() * 40), ['#6fae7a', '#7dbb84', '#639f78'][i % 3], 185 + Math.cos(a) * 1330 * d, -2, -20 + Math.sin(a) * 1150 * d)); }

  // Sort everything into squares of the map, so the phone only draws the squares it can see
  const CELL = 130, chunk = (list, cast, mat = WMAT) => { const m = new Map(); for (const g of list) { g.computeBoundingSphere(); const c = g.boundingSphere, k = c.radius > 160 ? 'big' : Math.round(c.center.x / CELL) + ',' + Math.round(c.center.z / CELL); m.has(k) ? m.get(k).push(g) : m.set(k, [g]); } for (const [k, l] of m) { const o = merge(l, mat); o.castShadow = cast; o.geometry.computeBoundingSphere(); if (k !== 'big') far(o); scene.add(o); } };
  const homes = [[], [], [], []], outerTrees = []; homes.n = 0; buildOuter({ scene, plane, disc, box, cyl, beam, bands, up, flat, panes, sign, moving, wet, homes, trees: outerTrees, KERB, far });
  chunk(flat, false); const addUp = () => { chunk(up, true); chunk(panes, false, GMAT); };

  // ---- Kenney's trees, houses and clouds, drawn in batches so phones stay quick ----
  const clear = (x, z, m) => !KEEP.some(k => Math.abs(k[0] - x) < k[2] + m && Math.abs(k[1] - z) < k[3] + m) && !(x < -211) && !(x > 288 && Math.abs(z) < 128) && Math.abs(x - CANAL.x) > 6 + m && !onRoad(x, z, 13 + m) && !ROADS.v.some(q => Math.abs(q - x) < 13 + m && z > z0 - 10 && z < z1 + 10) && !ROADS.h.some((q, i) => Math.abs(q - z) < 13 + m && x > x0 - 10 && x < hx1[i] + 10) && !solidsAt(x, z).some(s => x > s.x0 - 3 - m && x < s.x1 + 3 + m && z > s.z0 - 3 - m && z < s.z1 + 3 + m)
    && ((x - LAKE.x) / (LAKE.rx + 7)) ** 2 + ((z - LAKE.z) / (LAKE.rz + 7)) ** 2 > 1 && !(x < -145 && z > -140 && z < 45) && Math.hypot(x - HILL.x, z - HILL.z) > 25 && !(Math.abs(x - POS.pagoda[0]) < 24 && Math.abs(z - POS.pagoda[1]) < 34) && Math.hypot(x - sx, (z - sz) * 1.2) > 56 && !(Math.abs(x - bx) < 32 && z > bz - 32 && z < bz);
  function scatter(name, list, cut) {
    let src; models[name].traverse(o => { if (o.isMesh && !src) src = o; }); const geo = src.geometry.clone();
    if (cut && geo.index) { const p = geo.attributes.position, a = geo.index.array, k = []; for (let i = 0; i < a.length; i += 3) if (Math.max(p.getY(a[i]), p.getY(a[i + 1]), p.getY(a[i + 2])) > .06) k.push(a[i], a[i + 1], a[i + 2]); geo.setIndex(k); }
    let mt = src.material; if (name === 'cloud') { mt = mt.clone(); mt.emissive.set('#9fb4c4'); }
    const cells = new Map(); for (const l of list) { const k = name === 'cloud' ? 0 : Math.round(l.x / CELL) + ',' + Math.round(l.z / CELL); cells.has(k) ? cells.get(k).push(l) : cells.set(k, [l]); }
    for (const c of cells.values()) { const m = new THREE.InstancedMesh(geo, mt, c.length), o = new THREE.Object3D(); c.forEach((l, i) => { o.position.set(l.x, l.y || 0, l.z); o.rotation.y = l.r; o.scale.setScalar(l.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = name !== 'cloud'; m.receiveShadow = true; m.computeBoundingSphere(); if (name !== 'cloud') far(m); scene.add(m); }
  }
  let n = 0;
  for (const [ax, az, nx, nz] of [[-112, -80, 4, 4], [-203, 75, 5, 4], [174, 60, 7, 2], [-203, 150, 5, 3], [174, 126, 7, 4]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = ax + i * 16, z = az + j * 19; if (!clear(x, z, -1)) continue; homes[n++ % 4].push({ x, z, s: 9, r: j % 2 ? 0 : Math.PI }); { const q = j % 2 ? 1 : -1; if (clear(x, z + q * 7, -3)) { up.push(part(new THREE.BoxGeometry(12, 1, .7), '#3f8f4b', x, .5, z + q * 8.2)); up.push(part(new THREE.BoxGeometry(2, .1, 4), '#cfc6b2', x, .06, z + q * 6.4)); } } solids.push({ x0: x - 4, x1: x + 4, z0: z - 4, z1: z + 4, h: 7 });
  }
  homes.forEach((l, i) => l.length && scatter('building-small-' + 'abcd'[i], l, false));
  const trees = (count, s) => { const l = []; for (let k = 0; l.length < count && k < count * 30; k++) { const x = CORE.x0 + rnd() * (CORE.x1 - CORE.x0), z = CORE.z0 + rnd() * (CORE.z1 - CORE.z0); if (clear(x, z, 2)) l.push({ x, z, s: s * (.8 + rnd() * .5), r: Math.floor(rnd() * 4) * 1.571 }); } return l; };
  // Milton Keynes roads are lined with trees and hedges
  const lined = []; const row = (x, z, i, vert) => { if (clear(x, z, 1.5) && !['centre', 'xscape', 'point', 'stadium', 'bletchley', 'pyramid', 'windmill', 'gullivers', 'buszy', 'theatre'].some(k => Math.abs(POS[k][0] - x) < 25 && Math.abs(POS[k][1] - z) < 62)) { lined.push({ x, z, s: 8 + rnd() * 3, r: Math.floor(rnd() * 4) * 1.571 }); if (i % 3 === 0) up.push(part(new THREE.BoxGeometry(vert ? 1.2 : 8, 1.1, vert ? 8 : 1.2), '#4b9a4f', x, .5, z)); } };
  h.forEach((z, j) => { for (let x = x0, i = 0; x < hx1[j]; x += 13, i++) for (const s of [-1, 1]) row(x, z + s * 16.5, i, false); }); v.forEach(x => { for (let z = z0, i = 0; z < z1; z += 13, i++) for (const s of [-1, 1]) row(x + s * 16.5, z, i, true); });
  scatter('grass-trees-tall', lined, true); scatter('grass-trees-tall', outerTrees.filter((_, i) => i % 2), true); scatter('grass-trees', outerTrees.filter((_, i) => !(i % 2)), true); scatter('grass-trees', trees(170, 8), true); scatter('grass-trees-tall', trees(150, 10), true);
  const tuft = [], tg = mergeGeometries([0, 1, 2].map(k => part(new THREE.ConeGeometry(.09, .75, 3), k ? '#5fb653' : '#8fdd6c', (k - 1) * .2, .34, k % 2 * .14, 0, 0, (k - 1) * -.3))), bloom = mergeGeometries([part(new THREE.CylinderGeometry(.03, .03, .5, 3), '#4b9a4f', 0, .25, 0), part(new THREE.SphereGeometry(.15, 6, 4), '#ffffff', 0, .55, 0), part(new THREE.SphereGeometry(.07, 5, 4), '#ffd23f', 0, .66, 0)]);
  for (const [g, n] of [[tg, 1700], [bloom, 480]]) { const cells = new Map(); for (let i = 0; i < n; i++) { const x = CORE.x0 + rnd() * (CORE.x1 - CORE.x0), z = CORE.z0 + rnd() * (CORE.z1 - CORE.z0); if (!clear(x, z, -1)) continue; const k = Math.round(x / 70) + ',' + Math.round(z / 70); (cells.get(k) || cells.set(k, []).get(k)).push([x, z]); } for (const l of cells.values()) { const m = new THREE.InstancedMesh(g, VMAT, l.length), o = new THREE.Object3D(); l.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = rnd() * 6; o.scale.setScalar(.9 + rnd() * .9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); tuft.push(m); scene.add(m); } }
  addUp();
  const puffy = mergeGeometries([[0, 0, 0, 7], [7, -1, 1, 5], [-7.5, -1, 0, 5.4], [3, 2.6, -1, 5], [-3, 1.6, 2, 5.2], [12, -2, 0, 3.2], [-12.5, -2, 0, 3.4]].map(([x, y, z, r]) => part(new THREE.SphereGeometry(r, 12, 8).scale(1, .72, .9), '#ffffff', x, y, z))), sky3 = new THREE.InstancedMesh(puffy, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#a9bccb', fog: false }), 26), co = new THREE.Object3D(); for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = 60 + rnd() * 380; co.position.set(80 + Math.cos(a) * d, 88 + rnd() * 34, 20 + Math.sin(a) * d * .8); co.rotation.y = rnd() * 6; co.scale.setScalar(.8 + rnd() * 1.1); co.updateMatrix(); sky3.setMatrixAt(i, co.matrix); } sky3.frustumCulled = false; scene.add(sky3);
  // ---- sky that fades from deep blue to pale at the horizon ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(640, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color('#3f9fe8') }, b: { value: new THREE.Color(COLOURS.sky) }, s: { value: new THREE.Vector3(-26, 40, 24).normalize() } }, vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b, s; varying vec3 d; void main() { vec3 q = normalize(d); float k = max(0., dot(q, s)); vec3 c = mix(b, a, smoothstep(.0, .6, q.y)) + vec3(1., .85, .55) * (pow(k, 350.) * 1.4 + pow(k, 12.) * .22); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
  return { glow, water, sky, tuft, moving, cloud: sky3.material, clouds: sky3, farList };
}

// ---- Loops for the traffic. Cars keep to the left and go round the roundabouts, like real Milton Keynes ----
export function trafficLoops() {
  const { v, h } = ROADS, O = 2.8, loops = [];
  for (const [a, b, c, d] of [[0, 1, 1, 2], [1, 2, 2, 3], [2, 3, 1, 2], [0, 3, 1, 3], [1, 3, 1, 3], [0, 2, 0, 1], [2, 3, 0, 1]]) {
    const js = []; for (let i = a; i <= b; i++) js.push([v[i], h[d]]); for (let i = d - 1; i >= c; i--) js.push([v[b], h[i]]); for (let i = b - 1; i >= a; i--) js.push([v[i], h[c]]); for (let i = c + 1; i < d; i++) js.push([v[a], h[i]]);
    const pts = []; js.forEach((p, i) => {
      const q = js[(i + js.length - 1) % js.length], n = js[(i + 1) % js.length], dir = (m, k) => { const l = Math.hypot(k[0] - m[0], k[1] - m[1]); return [(k[0] - m[0]) / l, (k[1] - m[1]) / l]; }, e = dir(q, p), f = dir(p, n), L = u => [u[1], -u[0]], le = L(e), lf = L(f), P = (u, l, x, y) => pts.push(new THREE.Vector3(p[0] + u[0] * x + l[0] * y, 0, p[1] + u[1] * x + l[1] * y));
      P(e, le, -30, O); P(e, le, -17, O + .4); if (e[0] === f[0] && e[1] === f[1]) { P(e, le, -9, 7.6); P(e, le, 0, 11); P(e, le, 9, 7.6); } else pts.push(new THREE.Vector3(p[0] + (le[0] + lf[0]) * 7.7, 0, p[1] + (le[1] + lf[1]) * 7.7)); P(f, lf, 17, O + .4); P(f, lf, 30, O);
    }); const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); curve.arcLengthDivisions = 900; loops.push(curve);
  }
  return loops;
}
