// The wobbly people, the aliens, the cows and the vehicles from the drawings. Everything faces +z.
import * as THREE from 'three';
import { part, merge, VMAT } from './world.js';
import { COLOURS, WOBBLE } from './settings.js';

const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12), tube = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), cube = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const group = (x = 0, y = 0, z = 0, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };
export const jellyMat = c => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: .72, emissive: c, emissiveIntensity: .25 });
export const dispose = g => g.traverse(o => o.geometry?.dispose());

// ---- A spring: this is what makes everything wobble ----
export class Spring { constructor(k = 90, c = 5) { this.x = 0; this.v = 0; this.k = k; this.c = c; } to(t, dt) { this.v += ((t - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; return this.x; } }

const hats = {
  cap: () => [part(ball(.52, 16, 10).scale(1, .72, 1), '#e8332a', 0, .34, -.03), part(tube(.36, .36, .07, 16).scale(1, 1, 1.25), '#b81f1a', 0, .36, .42), part(ball(.08), '#fff', 0, .72, 0)],
  party: () => [part(tube(.01, .33, .85), '#35c9f0', 0, .8, 0), part(ball(.12), '#ffd23f', 0, 1.24, 0), part(tube(.24, .28, .1), '#ff5a8a', 0, .62, 0)],
  cow: () => [part(cap(.09, .35), '#fff4dc', -.48, .42, 0, 0, 0, .9), part(cap(.09, .35), '#fff4dc', .48, .42, 0, 0, 0, -.9), part(ball(.2), '#222', .12, .36, 0)],
  alien: () => [-1, 1].flatMap(s => [part(tube(.04, .04, .6, 6), COLOURS.alien, s * .28, .62, 0, 0, 0, -s * .4), part(ball(.13), COLOURS.alien, s * .4, .92, 0)]),
  crown: () => [part(tube(.42, .38, .26, 12), '#ffcf1f', 0, .48, 0), ...[0, 1, 2, 3, 4].map(i => part(tube(.01, .13, .3, 6), '#ffcf1f', Math.sin(i * 1.257) * .36, .74, Math.cos(i * 1.257) * .36))],
};
export function makePerson({ skin, shirt, legs = '#36456b', hair = '#5a3a22', hat = 'none', small = 1 }) {
  const g = group(), flop = group(0, .9, 0, g), torso = group(0, -.15, 0, flop), head = group(0, 1.02, 0, torso);
  torso.add(merge([part(cap(.42, .42), shirt, 0, .42, 0), part(ball(.44).scale(1, .55, 1), legs, 0, .08, 0)]));
  head.add(merge([part(ball(.46), skin, 0, .12, 0), part(ball(.48, 14, 8).scale(1, .72, 1), hair, 0, .24, -.09),
    ...[-1, 1].flatMap(s => [part(ball(.13), '#fff', s * .17, .16, .37), part(ball(.065), '#1b1d2e', s * .17, .16, .48)]), part(ball(.09).scale(1.6, .6, .5), '#a8323e', 0, -.08, .43), ...(hats[hat]?.() || [])]));
  const arm = s => { const a = group(s * .46, .72, 0, torso); a.add(merge([part(cap(.13, .5), shirt, 0, -.28, 0), part(ball(.17), skin, 0, -.66, 0)])); return a; };
  const leg = s => { const l = group(s * .2, -.15, 0, flop); l.add(merge([part(cap(.15, .4), legs, 0, -.32, 0), part(ball(.2).scale(1, .7, 1.4), '#2b2b38', 0, -.63, .08)])); return l; };
  g.scale.setScalar(small);
  return { g, flop, torso, head, arms: [arm(1), arm(-1)], legs: [leg(1), leg(-1)], ...springs() };
}
const D = k => 2 * Math.sqrt(k) * (1 - .75 * WOBBLE);      // less wobble = more damping
const springs = () => ({ tx: new Spring(90, D(90)), tz: new Spring(90, D(90)), hx: new Spring(120, D(120)), hz: new Spring(120, D(120)), sq: new Spring(170, D(170)), fl: new Spring(60, 10), ph: Math.random() * 6 });

export function makeAlien() {
  const c = COLOURS.alien, g = group(), flop = group(0, .8, 0, g), torso = group(0, 0, 0, flop), head = group(0, .75, 0, torso);
  torso.add(merge([part(cap(.15, .6), c, 0, .35, 0)]));
  head.add(merge([part(ball(.5).scale(1, .92, .9), c, 0, .3, 0), ...[-1, 1].flatMap(s => [part(ball(.13).scale(1, 1.5, .6), '#0c0f12', s * .2, .36, .4), part(tube(.04, .04, .5, 6), c, s * .32, .86, 0, 0, 0, -s * .5), part(ball(.14), c, s * .46, 1.12, 0)]), part(ball(.07), '#0c0f12', 0, .1, .43)]));
  const arm = s => { const a = group(s * .14, .5, 0, torso); a.add(merge([part(tube(.05, .05, .7, 6), c, 0, -.32, 0), part(ball(.11), c, 0, -.68, 0)])); return a; };
  const leg = s => { const l = group(s * .08, 0, 0, flop); l.add(merge([part(tube(.06, .06, .8, 6), c, s * .16, -.34, 0, 0, 0, s * .45), part(ball(.17), c, s * .33, -.7, .03)])); return l; };
  const a = { g, flop, torso, head, arms: [arm(1), arm(-1)], legs: [leg(1), leg(-1)], ...springs() };
  a.jelly = new THREE.Mesh(cube(1.7, 2.3, 1.7), jellyMat('#f0364f')); a.jelly.position.y = 1.1; a.bubble = new THREE.Mesh(ball(1.5, 20, 14), new THREE.MeshLambertMaterial({ color: '#aeefff', transparent: true, opacity: .4, depthWrite: false })); a.bubble.position.y = 1.1;
  a.jelly.visible = a.bubble.visible = false; g.add(a.jelly, a.bubble); return a;
}
// speed: how fast it walks. ax/az: how hard it is being shoved sideways/forwards. air: off the ground. down: flopped over
export function wobble(p, dt, { speed = 0, ax = 0, az = 0, air = false, down = false, aim = false, sit = false }) {
  p.ph += dt * (3 + speed * 1.35); const s = Math.sin(p.ph), go = Math.min(1, speed / 3);
  p.torso.rotation.x = p.tx.to(go * .1 - az * .035 * WOBBLE, dt); p.torso.rotation.z = p.tz.to((s * go * .17 - ax * .035) * WOBBLE, dt);
  p.head.rotation.x = p.hx.to(-p.tx.x * 1.3, dt); p.head.rotation.z = p.hz.to(-p.tz.x * 1.6, dt);
  const q = p.sq.to(Math.abs(s) * go * .1 * WOBBLE, dt); p.torso.scale.set(1 - q * .5, 1 + q, 1 - q * .5);
  p.flop.rotation.x = -p.fl.to(down ? 1.5 : 0, dt); p.flop.position.y = .9 - Math.abs(p.fl.x) * .38;
  const wild = air || down; p.arms.forEach((a, i) => { const k = i ? -1 : 1; a.rotation.z = wild ? k * (1.7 + Math.sin(p.ph * 3 + i) * .4) : k * (.2 + go * .12); a.rotation.x = aim && !i ? -1.45 : sit ? -1.2 : wild ? 0 : k * s * go * .9; });
  p.legs.forEach((l, i) => { l.rotation.x = sit ? -1.4 : wild ? Math.sin(p.ph * 2.5 + i * 3) * .7 : (i ? -1 : 1) * s * go * .95; });
}

export function makeCow(small) {
  const w = '#f7f4ec', k = '#23232b', g = group();
  g.add(merge([part(cube(1.3, 1.3, 2.6), w, 0, 1.6, 0), part(cube(1.34, .7, .8), k, 0, 1.8, .5), part(cube(1.34, .6, .7), k, 0, 1.4, -.8), part(cube(.8, .85, 1), w, 0, 2.3, 1.7), part(cube(.84, .4, .5), k, 0, 2.55, 1.5), part(cube(.6, .4, .2), '#e9a5a0', 0, 2.05, 2.25),
    ...[-1, 1].flatMap(s => [part(cube(.35, .16, .2), k, s * .55, 2.6, 1.4), part(cube(.09, .13, .04), k, s * .22, 2.45, 2.21), ...[-.95, .95].map(z => part(cube(.32, 1, .32), w, s * .42, .5, z))])]));
  g.scale.setScalar(small ? .62 : 1); return g;
}

// ---- Vehicles ----
const wheel = (r, w, tyre, hub) => merge([part(tube(r, r, w, 18).rotateZ(Math.PI / 2), tyre), part(tube(r * .5, r * .5, w + .06, 10).rotateZ(Math.PI / 2), hub), part(cube(w + .08, r * 1.5, r * .22), hub)]);
const wheels = (list, r, w, tyre, hub, parent) => list.map(([x, z]) => { const m = wheel(r, w, tyre, hub); m.position.set(x, r, z); parent.add(m); return m; });

function bus() {
  const g = group(), body = group(0, 0, 0, g), c = COLOURS.bus, w = '#152a80';
  body.add(merge([part(cube(3, 1.3, 7.6), c, 0, 1.35, 0), part(cap(.62, 7.2).rotateX(Math.PI / 2).scale(2.5, 1, 1), c, 0, 1.2, 0), part(cube(2.8, 1.9, 6), c, 0, 2.7, -.4), part(cap(.45, 5.4).rotateX(Math.PI / 2).scale(3, 1, 1), c, 0, 3.6, -.4),
    ...[-2.2, -.4, 1.4].flatMap(z => [-1, 1].map(s => part(cube(.1, 1, 1.15), w, s * 1.41, 2.85, z))), part(cube(2.3, 1.05, .1), w, 0, 2.85, 2.62), part(cube(2.3, .9, .1), w, 0, 2.85, -3.43), ...[-1, 1].flatMap(s => [part(ball(.27), '#fff6c2', s * .95, 1.4, 4.3), part(ball(.2), '#ff4d4d', s * .95, 1.4, -4.3)]), part(cube(1.7, .5, .1), '#ffd23f', 0, 3.75, 2.95)]));
  return { g, body, wheels: wheels([[1.35, 2.5], [-1.35, 2.5], [1.35, -2.5], [-1.35, -2.5]], .72, .5, '#20222e', '#dfe6ff', g), r: 2.5, h: 4.2, seat: null, muzzle: [0, 2, 4.8] };
}
function cake() {
  const g = group(), body = group(0, 0, 0, g), c = COLOURS.jellyCake, tiers = [];
  body.add(merge([part(cap(.55, 4.6).rotateX(Math.PI / 2).scale(2.9, 1, 1), '#ffe9ee', 0, 1.1, 0), part(cube(1, .6, .8), c, 0, 1.2, -3.2), ...[-1, 1].map(s => part(ball(.24), '#fff6c2', s * .9, 1.2, 2.85))]));
  for (const [r, h, y] of [[1.75, 1.15, 1.6], [1.35, 1, 2.7], [.95, .85, 3.65], [.58, .65, 4.45]]) { const t = group(0, y, -.2, body); const m = new THREE.Mesh(tube(r * .9, r, h, 22).translate(0, h / 2, 0), jellyMat(c)); m.castShadow = true; t.add(m, merge([...Array(9)].map((_, i) => part(ball(.17 * (r / 1.75 + .5), 8, 6), '#fff', Math.sin(i * .698) * r * .93, h, Math.cos(i * .698) * r * .93)))); tiers.push({ g: t, s: new Spring(85, 4 + 9 * (1 - WOBBLE)), q: new Spring(95, 4 + 9 * (1 - WOBBLE)) }); }
  const topper = group(0, .65, 0, tiers[3].g); topper.add(merge([part(tube(.05, .05, .8, 6), '#ffd23f', .16, .4, 0, 0, 0, -.25), part(ball(.16), c, .26, .85, 0), part(tube(.05, .05, .6, 6), '#ffd23f', -.18, .3, 0, 0, 0, .3)]));
  return { g, body, tiers, wheels: wheels([[1.45, 1.8], [-1.45, 1.8], [1.45, -1.8], [-1.45, -1.8]], .68, .5, '#c4142c', '#fff', g), r: 2.1, h: 5.2, seat: [0, 1.15, 1.75], muzzle: [0, 5.2, 0] };
}
function rocket() {                                         // long and pointy, six wheels a side, two laser boxes on long poles
  const g = group(), body = group(0, 0, 0, g), c = COLOURS.rocket;
  body.add(merge([part(tube(.05, .85, 6.4, 16).rotateX(Math.PI / 2), c, 0, 1.25, 3.2), part(tube(.85, .95, 3.8, 16).rotateX(Math.PI / 2), c, 0, 1.25, -1.9), part(tube(.9, .55, .8, 16).rotateX(-Math.PI / 2), '#3a3d4c', 0, 1.25, -4.1), part(tube(.62, .62, .5, 14), '#26283a', 0, 1.95, -1.6), part(cube(.12, 1.5, 1.4), '#fff', 0, 2.5, -3.4), part(cube(3.4, .12, 1), '#fff', 0, 1.4, -3.3),
    part(tube(.28, .56, 1.4, 14).rotateX(Math.PI / 2), '#fff', 0, 1.25, 2.4), ...[-1, 1].flatMap(s => [part(cube(.6, .6, .9), '#3a3d4c', s * 1.75, 1.7, -2.2), part(cube(1, .16, .3), '#3a3d4c', s * 1.2, 1.6, -2.2), part(tube(.09, .09, 4.4, 8).rotateX(Math.PI / 2), '#dfe3ee', s * 1.75, 1.7, .4), part(ball(.17), '#39ff6a', s * 1.75, 1.7, 2.6)])]));
  const fire = new THREE.Mesh(tube(.55, .02, 3, 12).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb000' })); fire.position.set(0, 1.25, -5.9); fire.visible = false; body.add(fire);
  const l = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) l.push([s * (1.05 - Math.max(0, i - 3) * .17), -3 + i * 1.25]);
  return { g, body, fire, wheels: wheels(l, .56, .36, '#20222e', '#ffd23f', g), r: 2.1, h: 2.6, seat: [0, 1.2, -1.6], muzzle: [0, 1.7, 3] };
}
function ufo() {
  const g = group(), body = group(0, 0, 0, g), c = COLOURS.ufo;
  body.add(merge([part(ball(3.6, 28, 12).scale(1, .24, 1), c, 0, 1.9, 0), part(tube(1.75, 2, .4, 24), '#3c9e2d', 0, 2.55, 0), ...[...Array(12)].map((_, i) => part(ball(.2, 8, 6), i % 2 ? '#ffe14d' : '#ff5a8a', Math.sin(i * .5236) * 2.95, 2.4, Math.cos(i * .5236) * 2.95)),
    ...[.785, 2.356, 3.927, 5.498].flatMap(a => [part(tube(.09, .09, 1.5, 6), '#3c9e2d', Math.sin(a) * 2.35, .8, Math.cos(a) * 2.35, 0, a, 0), part(ball(.26), '#3c9e2d', Math.sin(a) * 2.35, .22, Math.cos(a) * 2.35)])]));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 14, 0, 7, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#d5fbff', transparent: true, opacity: .32, depthWrite: false })); dome.position.y = 2.7; dome.scale.y = 1.15; body.add(dome);
  const beam = new THREE.Mesh(tube(.8, 5, 1, 28).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: '#c9ff6b', transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 1.4; beam.visible = false; g.add(beam);
  return { g, body, beam, wheels: [], r: 3.2, h: 4.5, seat: [0, 2.35, 0], muzzle: [0, 0, 0], flies: true };
}
const flat = (pts, t) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: t, bevelEnabled: false }).rotateX(Math.PI / 2);
function fighter(main, dark, trim) {
  const g = group(), body = group(0, 0, 0, g), n = '#2a2f3f';
  const wing = s => flat([[s * .7, 1.2], [s * 5.2, -2.4], [s * 5.2, -3.4], [s * .7, -3]], .16), tail = s => flat([[s * .6, -3.6], [s * 2.6, -5], [s * 2.6, -5.7], [s * .6, -5.4]], .14), fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-3, 0], [-4.8, 2.3], [-5.7, 2.3], [-5.3, 0]].map(p => new THREE.Vector2(...p))), { depth: .14, bevelEnabled: false }).rotateY(-Math.PI / 2);
  body.add(merge([part(tube(.06, .8, 3.6, 16).rotateX(Math.PI / 2), main, 0, 1.7, 4), part(tube(.03, .3, 1.1, 14).rotateX(Math.PI / 2), trim, 0, 1.7, 5.45), part(tube(.8, .95, 4.4, 16).rotateX(Math.PI / 2), main, 0, 1.7, 0), part(tube(.95, .75, 3, 16).rotateX(Math.PI / 2), main, 0, 1.7, -3.7), part(cube(2.7, .8, 4.6), main, 0, 1.55, -1.6), part(cube(2.5, .6, .1), n, 0, 1.55, .74),
    ...[-1, 1].flatMap(s => [part(wing(s), main, 0, 1.75, 0), part(cube(.5, .2, 1.1), trim, s * 4.95, 1.68, -2.9), part(tail(s), dark, 0, 1.85, 0), part(fin, dark, s * .85, 2, 0, 0, 0, -s * .22), part(tube(.42, .5, .9, 14).rotateX(Math.PI / 2), n, s * .5, 1.65, -5.3), part(tube(.17, .17, 3.4, 10).rotateX(Math.PI / 2), n, s * 2.4, 1.25, -.5), part(ball(.24), '#35f0ff', s * 2.4, 1.25, 1.3), part(tube(.06, .06, .9, 6), n, s * 1.1, .8, -1.8), part(tube(.3, .3, .2, 12).rotateZ(Math.PI / 2), '#1b1d26', s * 1.1, .32, -1.8)]),
    part(tube(.06, .06, .9, 6), n, 0, .8, 3), part(tube(.28, .28, .2, 12).rotateZ(Math.PI / 2), '#1b1d26', 0, .3, 3), part(cube(1.62, .12, .5), trim, 0, 2.02, 2.6)]));
  const glass = new THREE.Mesh(ball(.78, 18, 12).scale(1, .95, 2), new THREE.MeshLambertMaterial({ color: '#bff3ff', transparent: true, opacity: .36, depthWrite: false })); glass.position.set(0, 2.35, 1.7); body.add(glass);
  const fire = group(0, 0, 0, body); for (const s of [-1, 1]) for (const [q, c, l] of [[.38, '#ff8a00', 3], [.22, '#fff1a8', 2]]) { const f = new THREE.Mesh(tube(q, .02, l, 10).rotateX(Math.PI / 2).translate(0, 0, -l / 2), new THREE.MeshBasicMaterial({ color: c })); f.position.set(s * .5, 1.65, -5.7); fire.add(f); } fire.visible = false;
  return { g, body, fire, wheels: [], r: 3, h: 4.4, seat: [0, 1.45, 1.4], muzzle: [0, 1.5, 6], jet: true };
}
export const makeVehicle = { bus, cake, rocket, ufo, jet: () => fighter('#c9d2dc', '#8b98a8', '#e8332a'), jet2: () => fighter('#39405a', '#262b40', '#b6ff3c'), jet3: () => fighter('#ffc21f', '#d98a00', '#3a7bff') };

// ---- The alien fleet ----
export function makeSaucer() { const g = group(), c = COLOURS.ufo; g.add(merge([part(ball(2.6, 22, 10).scale(1, .26, 1), c), part(ball(1.1, 16, 10), '#d5fbff', 0, .5, 0), part(tube(.7, .4, .5, 14), '#2f7f25', 0, -.7, 0), ...[...Array(8)].map((_, i) => part(ball(.17, 8, 6), '#ff5a8a', Math.sin(i * .785) * 2.1, .4, Math.cos(i * .785) * 2.1))])); return g; }
export function makeDrone() { const g = group(); g.add(merge([part(ball(1.1, 18, 12), '#6b3fd1'), part(ball(.55, 14, 10), '#fff', 0, 0, .75), part(ball(.27, 10, 8), '#111', 0, 0, 1.2), part(tube(.05, .05, .8, 6), '#b6ff3c', 0, 1.3, 0), part(ball(.17), '#b6ff3c', 0, 1.75, 0), ...[-1, 1].map(s => part(cube(1.3, .1, .4), '#b6ff3c', s * 1.6, .2, 0))])); return g; }
export function makeMother() {
  const g = group(), c = '#3c8f32';
  g.add(merge([part(ball(26, 44, 14).scale(1, .16, 1), c), part(tube(17, 23, 4, 40), '#2c6e27', 0, 3.4, 0), part(tube(24, 14, 4, 40), '#25591f', 0, -3.6, 0), ...[...Array(28)].map((_, i) => part(ball(.8, 8, 6), i % 2 ? '#ffe14d' : '#ff5a8a', Math.sin(i * .2244) * 24.4, 1.6, Math.cos(i * .2244) * 24.4)), ...[0, 1, 2, 3].map(i => part(cube(2.4, 1.4, 26), '#2c6e27', Math.sin(i * .785) * 0, 1, 0, 0, i * .785, 0))]));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(12, 30, 14, 0, 7, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#d5fbff', transparent: true, opacity: .38, depthWrite: false })); dome.position.y = 4.6; g.add(dome);
  const king = makeAlien(); king.g.scale.setScalar(4.4); king.g.position.y = 5; g.add(king.g); king.head.add(merge([part(tube(.46, .4, .26, 12), '#ffcf1f', 0, .74, 0), ...[0, 1, 2, 3, 4].map(i => part(tube(.01, .13, .3, 6), '#ffcf1f', Math.sin(i * 1.257) * .4, 1, Math.cos(i * 1.257) * .4))]));
  const pods = [0, 1, 2, 3].map(i => { const p = new THREE.Mesh(ball(3, 18, 12), new THREE.MeshLambertMaterial({ color: '#ff3f7f', emissive: '#ff1f5f', emissiveIntensity: .7 })); p.position.set(Math.sin(i * 1.571 + .785) * 21, -3.2, Math.cos(i * 1.571 + .785) * 21); g.add(p); return p; });
  const core = new THREE.Mesh(ball(5, 22, 14), new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: '#ffb300', emissiveIntensity: .8 })); core.position.y = -5.5; g.add(core);
  const shield = new THREE.Mesh(ball(7.4, 26, 16), new THREE.MeshLambertMaterial({ color: '#6fe9ff', transparent: true, opacity: .42, depthWrite: false })); shield.position.y = -5.5; g.add(shield);
  return { g, king, pods, core, shield };
}

// ---- Weapons, held in the hand and pointing forwards ----
export const makeWeapon = {
  jelly: () => merge([part(tube(.2, .27, 1.1).rotateX(Math.PI / 2), '#f0364f', 0, 0, .4), part(tube(.32, .2, .3).rotateX(Math.PI / 2), '#ffd23f', 0, 0, 1), part(ball(.32), '#ff8fa0', 0, .3, 0), part(cube(.14, .4, .2), '#36456b', 0, -.28, 0)]),
  fart: () => merge([part(ball(.45).scale(1, .5, 1), '#c77dff', 0, .1, .4), part(cube(.24, .1, .4), '#c77dff', 0, .1, .92)]),
  glove: () => merge([part(ball(.42), '#ff3b30', 0, 0, .6), part(ball(.18), '#ff3b30', .32, .1, .55), part(tube(.26, .26, .3).rotateX(Math.PI / 2), '#fff', 0, 0, .18)]),
  bubble: () => merge([part(cube(.28, .34, .8), '#35c9f0', 0, 0, .25), part(new THREE.TorusGeometry(.32, .07, 8, 18), '#ff5a8a', 0, .05, .85), part(cube(.16, .4, .2), '#ffd23f', 0, -.3, 0)]),
  snow: () => merge([part(tube(.3, .3, .9).rotateX(Math.PI / 2), '#5bb8ff', 0, 0, .3), part(tube(.2, .2, .5).rotateX(Math.PI / 2), '#fff', 0, 0, .95), part(ball(.34), '#fff', 0, .38, .1), part(cube(.14, .4, .2), '#36456b', 0, -.3, 0)]),
  duck: () => merge([part(ball(.42).scale(1, .8, 1.25), '#ffcf1f', 0, 0, .3), part(ball(.29), '#ffcf1f', 0, .42, .6), part(cube(.26, .09, .26), '#ff7a1a', 0, .38, .92), ...[-1, 1].map(s => part(ball(.06), '#111', s * .16, .5, .82))]),
  plunger: () => merge([part(tube(.08, .08, 1.2, 8).rotateX(Math.PI / 2), '#d9a066', 0, 0, .4), part(tube(.2, .42, .4, 16).rotateX(-Math.PI / 2), '#c4513a', 0, 0, 1.1)]),
  disco: () => { const l = [part(ball(.42, 12, 8), '#e9ecff', 0, .1, .4)]; for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - (i + .5) / 13, q = Math.sqrt(1 - y * y); l.push(part(cube(.14, .14, .14), ['#ff4fd8', '#35f0ff', '#ffd23f', '#fff'][i % 4], Math.cos(a) * q * .4, .1 + y * .4, .4 + Math.sin(a) * q * .4)); } return merge(l); },
  banana: () => merge([part(new THREE.TorusGeometry(.5, .15, 8, 12, 2.3).rotateX(Math.PI / 2), '#ffcf1f', 0, 0, .1), part(ball(.13), '#6b4a1a', .5, 0, .1)]),
};
export { VMAT };
