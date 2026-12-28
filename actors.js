// The wobbly people, the aliens, the cows and the vehicles from the drawings. Everything faces +z.
import * as THREE from 'three';
import { kitGroup } from './kit.js';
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
  chef: () => [part(tube(.4, .38, .3, 16), '#fff', 0, .56, 0), ...[0, 1, 2, 3, 4].map(i => part(ball(.24), '#fff', Math.sin(i * 1.257) * .24, .84, Math.cos(i * 1.257) * .24)), part(ball(.26), '#fff', 0, .98, 0)],
  viking: () => [part(ball(.51, 16, 10).scale(1, .75, 1), '#9aa4b2', 0, .32, -.02), part(tube(.52, .52, .12, 18), '#c98f3a', 0, .32, 0), ...[-1, 1].map(s => part(tube(.02, .14, .6, 8), '#fff4dc', s * .62, .66, 0, 0, 0, -s * .5))],
  wizard: () => [part(tube(.66, .66, .06, 20), '#4b2fb0', 0, .46, 0), part(tube(.02, .42, 1.2, 16), '#4b2fb0', 0, 1.08, 0, .12, 0, 0), ...[0, 1, 2].map(i => part(ball(.08), '#ffd23f', Math.sin(i * 2.1) * .3, .75 + i * .2, Math.cos(i * 2.1) * .3))],
  gold: () => [part(cube(.34, .3, .62), '#ffc21f', 0, .78, 0), part(cube(.24, .24, .26), '#ffc21f', 0, .98, .38), ...[-1, 1].flatMap(s => [part(cube(.08, .24, .08), '#ffc21f', s * .11, .56, .22), part(cube(.08, .24, .08), '#ffc21f', s * .11, .56, -.22), part(cap(.03, .1), '#fff4dc', s * .14, 1.14, .36)])],
};
const eyes = (c = '#1b1d2e') => [-1, 1].flatMap(s => [part(ball(.13), '#fff', s * .17, .16, .37), part(ball(.065), c, s * .17, .16, .48)]);
// the heads: what makes each character different
const heads = {
  person: (skin, hair) => [part(ball(.46), skin, 0, .12, 0), part(ball(.48, 14, 8).scale(1, .72, 1), hair, 0, .24, -.09), ...eyes(), part(ball(.09).scale(1.6, .6, .5), '#a8323e', 0, -.08, .43)],
  cow: () => [part(ball(.47), '#f7f4ec', 0, .12, 0), part(ball(.3).scale(1, 1, .6), '#23232b', .2, .28, .2), ...eyes(), part(ball(.27).scale(1.25, .75, .8), '#e9a5a0', 0, -.1, .34), ...[-1, 1].flatMap(s => [part(ball(.05), '#7a3a3a', s * .12, -.08, .56), part(ball(.17).scale(1.5, .7, .5), '#23232b', s * .56, .2, 0)])],
  bear: () => [part(ball(.47), '#8a5a35', 0, .12, 0), ...eyes(), part(ball(.2).scale(1.2, .9, 1), '#d9b48a', 0, -.05, .38), part(ball(.08), '#1b1d2e', 0, .01, .57), ...[-1, 1].flatMap(s => [part(ball(.17), '#8a5a35', s * .34, .5, 0), part(ball(.1), '#d9b48a', s * .34, .5, .1)])],
  penguin: () => [part(ball(.47), '#23263a', 0, .12, 0), part(ball(.38).scale(1, 1, .5), '#fff', 0, .06, .28), ...[-1, 1].map(s => part(ball(.075), '#1b1d2e', s * .16, .17, .46)), part(tube(.01, .13, .34, 10).rotateX(Math.PI / 2), '#ff9f1c', 0, .02, .58)],
  robot: () => [part(cube(.86, .74, .72), '#b9c4d4', 0, .14, 0), part(cube(.66, .3, .06), '#1b1d2e', 0, .2, .37), ...[-1, 1].flatMap(s => [part(ball(.08), '#35f0ff', s * .17, .2, .4), part(tube(.09, .09, .12, 10).rotateZ(Math.PI / 2), '#ff5a5f', s * .48, .14, 0)]), part(cube(.4, .07, .06), '#5b6ee1', 0, -.1, .37)],
  lion: () => [part(ball(.62).scale(1.05, 1, .6), '#b8621b', 0, .14, -.14), part(ball(.45), '#f2b544', 0, .12, 0), ...eyes(), part(ball(.2).scale(1.2, .8, 1), '#fff0d0', 0, -.06, .36), part(ball(.08).scale(1.4, 1, 1), '#5a2f1a', 0, .02, .54), ...[-1, 1].map(s => part(ball(.14), '#f2b544', s * .38, .52, 0))],
  ghost: () => [part(ball(.5).scale(1, 1.1, .95), '#f4f6ff', 0, .14, 0), ...[-1, 1].map(s => part(ball(.12).scale(1, 1.5, .5), '#1b1d2e', s * .17, .2, .43)), part(ball(.13).scale(1, 1.4, .5), '#1b1d2e', 0, -.1, .42), ...[-1, 1].map(s => part(ball(.09).scale(1.4, .8, .4), '#ffb3cf', s * .32, .02, .36))],
  dino: () => [part(ball(.46), '#4fbf5a', 0, .14, 0), part(ball(.3).scale(1.1, .75, 1.2), '#6fd673', 0, -.02, .34), ...eyes(), ...[-1, 1].map(s => part(ball(.035), '#1b5a2a', s * .1, .08, .68)), ...[0, 1, 2, 3].map(i => part(tube(.01, .13, .32, 6), '#ff9f1c', 0, .62 - i * .17, -.12 - i * .13, -.4 - i * .35, 0, 0))],
  unicorn: () => [part(ball(.46), '#ffffff', 0, .12, 0), part(ball(.27).scale(1.1, .85, 1.1), '#ffd9e8', 0, -.08, .34), ...eyes(), part(tube(.01, .1, .6, 8), '#ffc21f', 0, .78, .22, .35, 0, 0), ...['#ff5a8a', '#ffb300', '#7ed957', '#35c9f0', '#b15cff'].map((c, i) => part(ball(.17), c, 0, .58 - i * .2, -.2 - Math.sin(i * .8) * .22)), ...[-1, 1].map(s => part(tube(.01, .1, .28, 6), '#ffffff', s * .32, .58, 0, 0, 0, -s * .3))],
  alien: () => [part(ball(.5).scale(1, .95, .92), '#7ee06b', 0, .16, 0), ...[-1, 1].flatMap(s => [part(ball(.13).scale(1, 1.5, .6), '#0c0f12', s * .2, .2, .42), part(tube(.04, .04, .4, 6), '#7ee06b', s * .28, .66, 0, 0, 0, -s * .5), part(ball(.12), '#ffd23f', s * .38, .86, 0)]), part(ball(.09).scale(1.8, .5, .5), '#0c0f12', 0, -.08, .43)],
};
const HANDS = { cow: '#f7f4ec', bear: '#8a5a35', penguin: '#23263a', robot: '#b9c4d4', alien: '#7ee06b' };
export function makePerson({ skin, shirt, legs = '#36456b', hair = '#5a3a22', hat = 'none', small = 1, who = 'person' }) {
  if (!heads[who]) who = 'person'; skin = HANDS[who] || skin;
  const g = group(), flop = group(0, .9, 0, g), torso = group(0, -.15, 0, flop), head = group(0, 1.02, 0, torso);
  torso.add(merge([part(cap(.42, .42), shirt, 0, .42, 0), part(ball(.44).scale(1, .55, 1), legs, 0, .08, 0)]));
  head.add(merge([...heads[who](skin, hair), ...(hats[hat]?.() || [])]));
  const arm = s => { const a = group(s * .46, .72, 0, torso); a.add(merge([part(cap(.13, .5), shirt, 0, -.28, 0), part(ball(.17), skin, 0, -.66, 0)])); return a; };
  const leg = s => { const l = group(s * .2, -.15, 0, flop); l.add(merge([part(cap(.15, .4), legs, 0, -.32, 0), part(ball(.2).scale(1, .7, 1.4), '#2b2b38', 0, -.63, .08)])); return l; };
  g.scale.setScalar(small);
  return { g, flop, torso, head, arms: [arm(1), arm(-1)], legs: [leg(1), leg(-1)], ...springs() };
}
const D = k => 2 * Math.sqrt(k) * (1 - .75 * WOBBLE);      // less wobble = more damping
const springs = () => ({ tx: new Spring(90, D(90)), tz: new Spring(90, D(90)), hx: new Spring(120, D(120)), hz: new Spring(120, D(120)), sq: new Spring(170, D(170)), fl: new Spring(60, 10), ph: Math.random() * 6 });

export function makeAlien(c = COLOURS.alien) {
  const g = group(), flop = group(0, .8, 0, g), torso = group(0, 0, 0, flop), head = group(0, .75, 0, torso);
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
function kart() {
  const g = group(), body = group(0, 0, 0, g), c = '#ff00aa', n = '#2a2f3f';
  body.add(merge([part(cap(.42, 1.9).rotateX(Math.PI / 2).scale(1.9, .8, 1), c, 0, .55, 0), part(ball(.55).scale(1.1, .6, 1.1), c, 0, .72, 1.35), part(cube(1.5, .5, .5), c, 0, .85, -1.2), part(cube(2, .12, .5), '#fff', 0, 1.55, -1.45), ...[-1, 1].flatMap(s => [part(cube(.12, .7, .3), n, s * .7, 1.2, -1.45), part(tube(.14, .18, .5, 10).rotateX(Math.PI / 2), n, s * .5, .6, -1.65), part(ball(.14), '#fff6c2', s * .4, .75, 1.85)]), part(new THREE.TorusGeometry(.24, .05, 6, 14), n, 0, 1.12, .62, -.6)]));
  const fire = group(0, 0, 0, body); for (const s of [-1, 1]) { const f = new THREE.Mesh(tube(.16, .01, 1.1, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb000' })); f.position.set(s * .5, .6, -2.3); fire.add(f); } fire.visible = false;
  return { g, body, fire, wheels: wheels([[.95, 1], [-.95, 1], [1, -1], [-1, -1]], .42, .42, '#20222e', '#ffd23f', g), r: 1.45, h: 2, seat: [0, .5, -.35], muzzle: [0, 1, 2] };
}
function coaster() {
  const g = group(), body = group(0, 0, 0, g); body.add(merge([part(cube(1.7, .9, 3.4), '#3a86ff', 0, .75, 0), part(ball(.85).scale(1, .6, 1), '#3a86ff', 0, .75, 1.7), part(cube(1.74, .2, 3.4), '#ffd23f', 0, 1.15, 0), part(cube(1.3, .9, .2), '#ffffff', 0, 1.4, -1.3), ...[-1, 1].map(s => part(ball(.16), '#fff6c2', s * .4, .85, 2.4))]));
  return { g, body, wheels: [], r: 1.7, h: 2.2, seat: [0, .55, -.3], muzzle: [0, 1, 2], rail: true };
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
// taxis and police cars, from the free city models
const saloon = k => () => { const g = group(), body = group(0, 0, 0, g); body.add(kitGroup([['city/car_' + k, 0, 0, 0, 0, 5]])); return { g, body, wheels: [], r: 2.2, h: 3, seat: null, muzzle: [0, 1.5, 3] }; };
export const makeVehicle = { bus, taxi: saloon('taxi'), police: saloon('police'), cake, rocket, ufo, jet: () => fighter('#c9d2dc', '#8b98a8', '#e8332a'), jet2: () => fighter('#39405a', '#262b40', '#b6ff3c'), jet3: () => fighter('#ffc21f', '#d98a00', '#3a7bff'), jet4: () => fighter('#ff8fc4', '#c94f8f', '#35f0ff'), coaster, kart1: kart, kart2: kart, kart3: kart, kart4: kart };
export const BASE = { bus: COLOURS.bus, rocket: COLOURS.rocket, jet: '#c9d2dc', jet2: '#39405a', jet3: '#ffc21f', jet4: '#ff8fc4', kart1: '#ff00aa', kart2: '#ff00aa', kart3: '#ff00aa', kart4: '#ff00aa' };
const P1 = new THREE.Color();
export function repaint(car, colour) {                       // swaps a vehicle's main colour for another
  if (!BASE[car.k] || car.paint === colour) return; car.paint = colour;
  car.def.body.traverse(o => { const a = o.geometry?.attributes.color; if (!a || o.userData.noPaint) return; if (!o.userData.was) { o.userData.was = a.array.slice(); } const w = o.userData.was; P1.set(BASE[car.k]); const [r, g, b] = [P1.r, P1.g, P1.b]; P1.set(colour || BASE[car.k]); for (let i = 0; i < w.length; i += 3) if (Math.abs(w[i] - r) + Math.abs(w[i + 1] - g) + Math.abs(w[i + 2] - b) < .004) a.setXYZ(i / 3, P1.r, P1.g, P1.b); a.needsUpdate = true; });
}

// ---- Pets, golden cows and the big bosses ----
const petLooks = {
  duck: () => [part(ball(.34).scale(1, .85, 1.25), '#ffcf1f', 0, .4, 0), part(ball(.24), '#ffcf1f', 0, .82, .26), part(cube(.2, .08, .22), '#ff7a1a', 0, .78, .52), ...[-1, 1].flatMap(s => [part(ball(.05), '#111', s * .12, .88, .45), part(cube(.14, .06, .24), '#ff7a1a', s * .14, .04, .06), part(cube(.1, .1, .1), '#ff7a1a', s * .14, .12, 0)])],
  dog: () => [part(cap(.24, .5).rotateX(Math.PI / 2), '#c98a4b', 0, .46, 0), part(ball(.28), '#c98a4b', 0, .8, .44), part(ball(.15), '#fff1dc', 0, .73, .68), part(ball(.06), '#111', 0, .79, .82), part(cap(.05, .3), '#c98a4b', 0, .74, -.52, -.6), ...[-1, 1].flatMap(s => [part(ball(.045), '#111', s * .11, .88, .68), part(ball(.13).scale(.6, 1.3, .8), '#7a4a26', s * .27, .8, .4), part(cap(.07, .2), '#c98a4b', s * .15, .18, .28), part(cap(.07, .2), '#c98a4b', s * .15, .18, -.28)])],
  blob: () => [part(ball(.46).scale(1, .85, 1), '#ff5a78', 0, .4, 0), part(ball(.12), '#ffb3c1', -.18, .64, .22), ...[-1, 1].flatMap(s => [part(ball(.1), '#fff', s * .16, .5, .38), part(ball(.05), '#111', s * .16, .5, .47)]), part(ball(.07).scale(1.6, .6, .5), '#7a1030', 0, .3, .43)],
};
export function makePet(k) { if (k === 'calf') { const g = group(); const c = makeCow(true); c.scale.setScalar(.34); g.add(c); return g; } if (!petLooks[k]) return null; const g = group(); g.add(merge(petLooks[k]())); return g; }
const goldMat = new THREE.MeshLambertMaterial({ color: '#ffc21f', emissive: '#c98200', emissiveIntensity: .7 });
export function makeGoldCow() { const g = makeCow(true); g.traverse(o => { if (o.isMesh) o.material = goldMat; }); g.scale.setScalar(.42); return g; }
export const GIANTS = { king: { name: 'King Wobble', colour: '#f0364f', slime: '#ff5a78' }, yeti: { name: 'The Snow Beast', colour: '#dff1ff', slime: '#ffffff' }, robot: { name: 'The Alien King', colour: '#6b3fd1', slime: '#9be300' }, ghost: { name: 'The Ghost King', colour: '#dfe6ff', slime: '#b9c6ff' }, chef: { name: 'Queen Custard', colour: '#ffc21f', slime: '#ffe07a' }, queen: { name: 'The Alien Queen', colour: '#e0349b', slime: '#ff8fd8' } };
export function makeGiant(k) {
  const g = group(), a = makeAlien(GIANTS[k].colour); a.g.scale.setScalar(4.6); a.g.position.y = .4; g.add(a.g); g.body = a;
  if (k !== 'yeti') a.head.add(merge([part(tube(.46, .4, .26, 12), '#ffcf1f', 0, .74, 0), ...[0, 1, 2, 3, 4].map(i => part(tube(.01, .13, .3, 6), '#ffcf1f', Math.sin(i * 1.257) * .4, 1, Math.cos(i * 1.257) * .4))]));
  a.torso.add(merge(k === 'robot' ? [part(cube(.8, .8, .6), '#8b98a8', 0, .3, 0), part(ball(.15), '#ff3f3f', 0, .36, .32), ...[-1, 1].map(s => part(cube(.3, .3, .4), '#5c6470', s * .5, .55, 0))] : [part(ball(.52).scale(1, .95, .9), GIANTS[k].colour, 0, .26, 0)]));
  if (k === 'queen') a.head.add(merge([...[-1, 1].flatMap(s => [part(ball(.09), '#35f0ff', s * .5, 0, .1), part(ball(.1).scale(1.5, .5, .5), '#8a1f63', s * .2, .42, .42)]), part(ball(.13).scale(1.4, .7, .5), '#ff1f5a', 0, -.08, .46)])); if (k === 'yeti') a.head.add(merge([...[-1, 1].map(s => part(tube(.02, .13, .5, 8), '#8fb8d8', s * .42, .72, .05, 0, 0, -s * .6)), part(cube(.5, .1, .1), '#fff', 0, .04, .46)])); return g;
}
export function makeEgg() { const g = group(); g.add(merge([part(ball(1, 18, 14).scale(1, 1.35, 1), '#b6ff3c', 0, 1.4, 0), ...[...Array(9)].map((_, i) => part(ball(.24), '#6b3fd1', Math.sin(i * 2.4) * .82, .7 + (i % 5) * .35, Math.cos(i * 2.4) * .82))])); return g; }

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
  cow: () => { const g = merge([part(cube(.5, .5, 1), '#f7f4ec', 0, 0, .3), part(cube(.52, .28, .3), '#23232b', 0, .1, .4), part(cube(.34, .34, .36), '#f7f4ec', 0, .26, .9), part(cube(.26, .16, .1), '#e9a5a0', 0, .18, 1.1), ...[-1, 1].flatMap(s => [part(cube(.12, .3, .12), '#f7f4ec', s * .17, -.34, .65), part(cube(.12, .3, .12), '#f7f4ec', s * .17, -.34, -.05), part(cube(.14, .07, .08), '#23232b', s * .22, .4, .8)])]); return g; },
};
export { VMAT };

// ---------- Safari animals: simple rounded shapes that match the rest of the toys ----------
const four = (c, x, z, h, r = .22) => [-1, 1].flatMap(s => [-1, 1].map(q => part(tube(r, r, h, 8), c, s * x, h / 2, q * z))), look = (y, z, w = .3, r = .1) => [-1, 1].map(s => part(ball(r), '#1b1d2e', s * w, y, z));
const beasts = {
  lion: () => [part(cap(.6, 1.3).rotateX(Math.PI / 2), '#f2b544', 0, 1.25, 0), ...four('#e0a030', .38, .75, .9), part(ball(.95).scale(1, 1, .6), '#b8621b', 0, 1.95, 1.05), part(ball(.6), '#f2b544', 0, 1.95, 1.35), part(ball(.28).scale(1.2, .8, 1), '#fff0d0', 0, 1.78, 1.85), part(ball(.1), '#5a2f1a', 0, 1.9, 2.1), ...look(2.12, 1.85, .22), part(tube(.05, .07, 1.2, 6), '#e0a030', 0, 1.5, -1.5, -.8, 0, 0), part(ball(.17), '#b8621b', 0, 1.95, -1.95)],
  giraffe: () => { const l = [part(cap(.62, 1.3).rotateX(Math.PI / 2), '#f5cf6a', 0, 2.7, 0), ...four('#f0c050', .38, .75, 2.4, .17), part(tube(.26, .4, 3.2, 10), '#f5cf6a', 0, 4.4, 1.15, .22, 0, 0), part(ball(.42).scale(.9, .8, 1.4), '#f5cf6a', 0, 6.1, 1.75), part(ball(.26), '#fff0d0', 0, 5.98, 2.25), ...look(6.25, 1.95, .32, .09), ...[-1, 1].flatMap(s => [part(tube(.05, .05, .4, 6), '#a5713f', s * .16, 6.6, 1.5), part(ball(.1), '#6b4a2e', s * .16, 6.82, 1.5)])]; for (let i = 0; i < 16; i++) l.push(part(ball(.17).scale(1, 1, .5), '#b8742b', Math.sin(i * 2.4) * .55, 2.7 + Math.cos(i * 2.4) * .5, -1 + (i % 8) * .28)); for (let i = 0; i < 7; i++) l.push(part(ball(.13), '#b8742b', (i % 2 ? 1 : -1) * .26, 3.3 + i * .38, 1 + i * .08)); return l; },
  elephant: () => [part(ball(1.5).scale(.95, .9, 1.25), '#9aa3b2', 0, 2.3, 0), ...four('#8a93a3', .8, 1.1, 1.6, .4), part(ball(.95), '#a5aebc', 0, 2.9, 1.9), ...[-1, 1].flatMap(s => [part(ball(.85).scale(.95, 1, .18), '#8a93a3', s * 1.25, 3, 1.6, 0, -s * .4, 0), part(tube(.04, .12, .9, 8), '#fffaf0', s * .42, 2.1, 2.75, 1, 0, 0)]), part(tube(.2, .34, 1.3, 10), '#a5aebc', 0, 2.1, 2.8, -.25, 0, 0), part(tube(.16, .2, .8, 10), '#a5aebc', 0, 1.2, 3.1, -.6, 0, 0), ...look(3.2, 2.62, .45, .11)],
  zebra: () => { const l = [part(cap(.55, 1.2).rotateX(Math.PI / 2), '#ffffff', 0, 1.6, 0), ...four('#f0f0f0', .34, .7, 1.3, .15), part(tube(.26, .36, 1.1, 10), '#ffffff', 0, 2.3, .95, .5, 0, 0), part(ball(.36).scale(.9, .9, 1.5), '#ffffff', 0, 2.8, 1.45), part(ball(.24), '#23262f', 0, 2.68, 1.9), ...look(2.95, 1.6, .28, .08), part(cube(.12, .9, .3), '#23262f', 0, 2.75, .75, .5, 0, 0)]; for (let i = 0; i < 7; i++) l.push(part(new THREE.TorusGeometry(.555, .06, 6, 18), '#23262f', 0, 1.6, -.8 + i * .27)); return l; },
  rhino: () => [part(ball(1.15).scale(.95, .9, 1.35), '#8d8f98', 0, 1.7, 0), ...four('#7c7e88', .6, .9, 1.1, .32), part(ball(.62).scale(.9, .85, 1.4), '#9a9ca6', 0, 1.65, 1.8), part(tube(.02, .2, .95, 8), '#efe6d0', 0, 2.3, 2.5, .3, 0, 0), part(tube(.02, .14, .45, 8), '#efe6d0', 0, 2.3, 2, .2, 0, 0), ...look(1.9, 2.15, .48, .09), ...[-1, 1].map(s => part(tube(.03, .15, .4, 6), '#7c7e88', s * .35, 2.3, 1.35))],
  monkey: () => [part(ball(.42).scale(1, 1.15, .9), '#8a5a35', 0, .85, 0), part(ball(.4), '#8a5a35', 0, 1.55, .05), part(ball(.3).scale(1.1, .9, .7), '#e8c39a', 0, 1.48, .28), ...look(1.6, .42, .13, .07), ...[-1, 1].flatMap(s => [part(ball(.16).scale(.6, 1, 1), '#e8c39a', s * .42, 1.58, 0), part(cap(.09, .6), '#8a5a35', s * .5, .95, .1, 0, 0, s * .5), part(cap(.11, .3), '#8a5a35', s * .2, .3, .05)]), part(tube(.05, .06, .9, 6), '#8a5a35', 0, .9, -.6, -.9, 0, 0)],
};
export function makeAnimal(k) { const g = group(); g.add(merge(beasts[k]())); return g; }
