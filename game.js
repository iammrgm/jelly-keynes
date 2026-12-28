// How the game plays. To change names, colours, weapons, vehicles or hats, edit settings.js instead.
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { GAME_NAME, COLOURS, SHIRTS, SKINS, HATS, WEAPONS, VEHICLES, ALIENS, PLACES } from './settings.js';
import { MODELS } from './models.js';
import { net, tell, tellOne, hostGame, joinGame, stop, cleanCode } from './net.js';
import { buildWorld, part, merge, POS, ROADS, LAKE, EDGE, CANAL, solids, groundAt, pushOut, inLake, trafficLoops } from './world.js';
import { makePerson, makeAlien, makeCow, makeVehicle, makeWeapon, makeSaucer, makeDrone, makeMother, wobble, jellyMat, dispose, Spring } from './actors.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), R = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- Saved on this device ----------
const KEY = 'jelly-keynes-2', START_ARMS = ['jelly', 'glove'];
const S = { skin: 0, shirt: 0, hat: 'cap', hats: ['none', 'cap'], coins: 0, fight: true, sound: true, weapon: 'jelly', arms: [...START_ARMS], mission: 0, best: 0, seen: [], ufo: false, count: 0 };
try { const old = JSON.parse(localStorage.getItem('jelly-keynes') || '{}'); for (const k of ['skin', 'shirt', 'hat', 'hats', 'coins', 'fight', 'sound']) if (k in old) S[k] = old[k]; Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}'), { count: 0 }); } catch {}
if (!S.arms.includes(S.weapon)) S.weapon = 'jelly';
let own = null;                                              // your own progress, kept safe while you are in someone else's game
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(own ? { ...S, ...own } : S)); } catch {} };

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
let ratio = Math.min(devicePixelRatio || 1, 2);
const scene = new THREE.Scene(); scene.background = new THREE.Color(COLOURS.sky); scene.fog = new THREE.Fog(COLOURS.sky, 130, 430);
const cam = new THREE.PerspectiveCamera(60, 1, .5, 900);
scene.add(new THREE.HemisphereLight('#ffffff', '#8aa07c', 1.6)); const sun = new THREE.DirectionalLight('#ffedc8', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.001; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 }); scene.add(sun, sun.target);
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 72 : 56; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); scene.add(o); return o; };

// ---------- Little bits that fly about ----------
const BITS = 420, bits = Array.from({ length: BITS }, () => ({ t: 0 })), bitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.2, 6, 5), new THREE.MeshLambertMaterial(), BITS), O = new THREE.Object3D(), K = new THREE.Color(); let bitAt = 0;
bitMesh.frustumCulled = false; for (let i = 0; i < BITS; i++) bitMesh.setColorAt(i, K.set('#fff')); scene.add(bitMesh);
function puff(x, y, z, colour, n = 12, sp = 7, size = 1, g = 14) { for (let i = 0; i < n; i++) { const b = bits[bitAt]; Object.assign(b, { x, y, z, vx: R(-sp, sp), vy: R(0, sp * 1.2), vz: R(-sp, sp), t: R(.4, .9), s: size * R(.6, 1.6), g }); bitMesh.setColorAt(bitAt, K.set(colour)); bitAt = (bitAt + 1) % BITS; } bitMesh.instanceColor.needsUpdate = true; }

// ---------- The cast ----------
let me; const people = [], aliens = [], foes = [], traffic = [], models = {};
const cows = [], cars = {}, shots = [], ballObj = { x: POS.stadium[0], y: 1, z: POS.stadium[1], vx: 0, vy: 0, vz: 0, r: 1 };
const thing = (x, z, o = {}) => ({ x, y: 0, z, vx: 0, vy: 0, vz: 0, h: 0, down: 0, sp: 0, ax: 0, az: 0, ...o });
function dress(q = me, [skin, shirt, hat] = [S.skin, S.shirt, S.hat]) {
  const old = q.p, p = makePerson({ skin: SKINS[skin], shirt: SHIRTS[shirt], hat }); if (old) { old.g.removeFromParent(); dispose(old.g); } q.p = p; q.held = {};
  for (const k in WEAPONS) { const w = makeWeapon[k](); w.position.set(.5, .72, .75); w.scale.setScalar(1.15); w.visible = false; p.torso.add(w); q.held[k] = w; } scene.add(p.g); seat(q);
}
function seat(q = me) { const v = q.car, g = q.p.g; if (v?.def.seat) { v.def.body.add(g); g.position.set(...v.def.seat); g.rotation.set(0, 0, 0); g.scale.setScalar(.92); g.visible = true; } else { scene.add(g); g.scale.setScalar(1); g.visible = !v; } }
function freeSpot(cx, cz, a, b) { for (let i = 0; i < 40; i++) { const t = R(0, 6.28), d = R(a, b), e = { x: cx + Math.sin(t) * d, y: 0, z: cz + Math.cos(t) * d }; if (e.x > EDGE.x0 + 5 && e.x < EDGE.x1 - 5 && e.z > EDGE.z0 + 5 && e.z < EDGE.z1 - 5 && !inLake(e.x, e.z) && !pushOut(e, 1.5)) return [e.x, e.z]; } return [cx, cz]; }
function cast() {
  me = thing(-128, -20, { h: -Math.PI / 2, me: true }); dress();
  const spots = [[-168, 6], [-150, 12], [5, -28], [-20, -28], [30, -26], [40, 14], [70, 88], [98, 22], [85, 122], [-70, 132], [-60, 134], [160, 20], [-110, 13], [-60, -14]];
  spots.forEach(([x, z], i) => { const p = makePerson({ skin: SKINS[i % 4], shirt: SHIRTS[(i * 5 + 2) % 6], legs: ['#36456b', '#6b3f56', '#3f5c46'][i % 3], hair: ['#2b2220', '#8a4b22', '#e0b050', '#c9c9d4'][(i * 3) % 4], hat: i % 5 === 0 ? 'cap' : 'none', small: i % 4 === 1 ? .72 : 1 }); scene.add(p.g); people.push(thing(x, z, { p, home: [x, z], to: [x, z], wait: R(0, 4) })); });
  for (let i = 0; i < ALIENS.howMany; i++) { const a = thing(0, 0, { p: makeAlien(), alien: true, on: false, out: -9, to: [0, 0], shot: 2 }); a.bag = mesh(new THREE.BoxGeometry(.7, .8, .4), new THREE.MeshLambertMaterial({ color: '#ff5a8a' })); a.p.torso.add(a.bag); a.bag.position.set(0, .1, -.4); a.p.g.visible = false; scene.add(a.p.g); aliens.push(a); }
  const [cx, cz] = POS.cows; [[-8, -8, .6], [3, -12, 1.3], [10, -4, 2], [-4, 3, .3, 1], [6, 6, 1, 1], [-12, 4, 2.4, 1]].forEach(([x, z, h, sm]) => { const g = makeCow(sm); scene.add(g); cows.push(thing(cx + x, cz + z, { g, h, tip: 0 })); });
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#1f2540'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(16 + i * 32 + (j % 2) * 16, 10 + j * 22, 7, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; ballObj.g = mesh(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshLambertMaterial({ map: t })); ballObj.g.castShadow = true;
  for (const [k, x, z, h] of [['bus', -146, 22, Math.PI / 2], ['cake', -116, -21, 0], ['rocket', -24, 16, Math.PI / 2], ['ufo', POS.cows[0], POS.cows[1], 0], ['jet', 333, 34, Math.PI / 2], ['jet2', 333, 12, Math.PI / 2], ['jet3', 333, -10, Math.PI / 2]]) { const def = makeVehicle[k](); scene.add(def.g); cars[k] = thing(x, z, { ...VEHICLES[k], k, def, h, v: 0, st: 0, roll: new Spring(60, 4), pitch: new Spring(60, 4) }); }
  const u = cars.ufo; Object.assign(u, { hp: 8, foe: true, r: 3.6, mid: 2, boss: !S.ufo }); if (S.ufo) [u.x, u.z] = [-150, -120]; else u.y = 13; { u.pilot = makeAlien(); u.pilot.g.position.set(0, 2.7, 0); u.pilot.g.scale.setScalar(.8); u.def.body.add(u.pilot.g); u.pilot.g.visible = u.boss; }
  trafficLoops().forEach((curve, i) => { const len = curve.getLength(); for (let k = 0; k < (i > 2 ? 2 : 1); k++) { const g = models[['vehicle-truck-red', 'vehicle-truck-purple', 'vehicle-truck-green', 'vehicle-truck-yellow'][(i + k * 2) % 4]].clone(); g.scale.setScalar(1.5); g.traverse(o => { o.castShadow = true; }); scene.add(g); traffic.push({ curve, len, u: k * .5 + .1, v: 0, g, x: 0, y: 0, z: 0, h: 0, stuck: 0 }); } });
}

// ---------- The story ----------
// Each mission: who talks and what they say, what counts towards it, where the arrow points, and the weapon you win.
const spotOf = ([x, z]) => ({ x, z }), inCar = k => me.car?.k === k, freeJets = () => { const l = [cars.jet, cars.jet2, cars.jet3], f = l.filter(c => !c.by); return f.length ? f : l; }, anyCar = k => inCar(k) || !!cars[k].by, inJet = () => !!me.car?.def.jet, near = l => l.reduce((b, o) => !b || dist(o, me) < dist(b, me) ? o : b, null), M = () => MISSIONS[S.mission], left = () => M().n - S.count;
const place = k => spotOf(POS[k]), cowSpot = place('cows'), RING = [[5, 14], [98, 12], [140, -50], [98, -100], [5, -100], [-45, -50], [-88, 0], [-130, 50], [-45, 100], [55, 100]];
const stopAt = { station: [-151, 0], xscape: [98, 8], centre: [5, -8], stadium: [85, 118], point: [-12, 8], bletchley: [-70, 118] }, TRIPS = [['station', 'centre'], ['xscape', 'stadium'], ['point', 'bletchley']], DROPS = ['xscape', 'stadium', 'bletchley'], LESSON = [[-118, -8], [-136, -14]];
const DRONES = [[-176, 6, 8], [-20, -30, 9], [-12, 24, 9], [98, 22, 10], [98, -20, 12], [140, 60, 8]], livingAlien = () => near(aliens.filter(a => a.on)), livingFoe = () => near(foes.filter(f => f.on && !f.locked));
const trip = { on: false, riders: [] }; let clock = 0, wait = 0, begun = false;
const MISSIONS = [
  { ch: ['Chapter 1', 'They came for the cows'], kind: 'learn', name: 'Warm up', n: 3, aliens: 0, say: ['Moo! I\'m Connie, a Concrete Cow. Something green is flying over my field, and I need a hero.', 'Let\'s get you moving first. Follow the yellow arrows on the ground.'], text: () => ['Push the left stick to walk to the light', 'Press JUMP', 'Press FIRE'][S.count], at: () => S.count ? null : spotOf(LESSON[0]), pad: () => S.count ? null : spotOf(LESSON[0]), step() { if (S.count === 0 && dist(me, spotOf(LESSON[0])) < 5) score('learn'); else if (S.count === 1 && keys.jump) score('learn'); else if (S.count === 2 && keys.fire) score('learn'); } },
  { kind: 'splat', name: 'Alien attack!', n: 6, aliens: 8, zone: { ...cowSpot, r: 24 }, say: ['They\'ve landed! Little green aliens are all over my field.', 'Hold FIRE to jelly them. Your aim locks on to whoever is in front of you.'], text: () => `Splat ${left()} more aliens at the Concrete Cows`, at: () => livingAlien() || cowSpot, win: 'fart' },
  { kind: 'ufo', name: 'Save the cows!', n: 1, aliens: 3, zone: { ...cowSpot, r: 24 }, say: ['Help! The UFO is beaming up my family!', 'Shoot it down with the jelly cannon. If you beat it, you can keep it.'], start() { const u = cars.ufo; if (me.car === u) getIn(); Object.assign(u, { boss: true, hp: 8 }); u.pilot.g.visible = true; }, text: () => 'Shoot down the UFO', at: () => cars.ufo, bar: () => ['UFO', cars.ufo.hp / 8], win: 'bubble' },
  { ch: ['Chapter 2', 'Trouble in town'], kind: 'bus', name: 'Bus driver', n: 3, aliens: 5, say: ['The aliens have scared everyone, and the bus driver has run away.', 'Take the blue bus. Stop in the yellow light to pick people up, then drop them off safely.'], start() { valet('bus'); trip.on = false; }, text: () => !inCar('bus') ? 'Get in the blue bus' : trip.on ? `Drop them at ${PLACES[TRIPS[S.count][1]].name}` : `Pick people up at ${PLACES[TRIPS[S.count][0]].name}`, at: () => inCar('bus') ? spotOf(stopAt[TRIPS[S.count][trip.on ? 1 : 0]]) : cars.bus, pad: () => inCar('bus') ? spotOf(stopAt[TRIPS[S.count][trip.on ? 1 : 0]]) : null, step: busStep, win: 'banana' },
  { kind: 'splat', name: 'Stop, thieves!', n: 6, aliens: 7, thieves: true, zone: { x: 5, z: -24, r: 30 }, say: ['Aliens are robbing centre:mk! They\'ve got shopping bags, and they run away.', 'Your new banana boomerang can hit lots of them in one throw.'], text: () => `Catch ${left()} more alien thieves`, at: () => livingAlien() || place('centre'), win: 'snow' },
  { kind: 'cake', name: 'Cake delivery', n: 3, aliens: 5, time: 95, say: ['Three birthday parties, one giant jelly cake, and not much time!', 'The clock starts when you get in. Drive through each yellow light.'], start() { valet('cake'); }, runs: () => anyCar('cake'), text: () => inCar('cake') ? `Take the cake to ${PLACES[DROPS[S.count]].name}` : 'Get in the jelly cake', at: () => inCar('cake') ? spotOf(stopAt[DROPS[S.count]]) : cars.cake, pad: () => inCar('cake') ? spotOf(stopAt[DROPS[S.count]]) : null, step() { if (inCar('cake') && dist(me, spotOf(stopAt[DROPS[S.count]])) < 8) { say('Cake delivered!', '', 1.5); party(me.x, 4, me.z); score('cake'); } }, win: 'duck' },
  { ch: ['Chapter 3', 'Fight back'], kind: 'splat', name: 'Snow day', n: 12, aliens: 10, zone: { x: 98, z: 18, r: 26 }, say: ['Now they want the snow from Xscape! A whole gang is at the doors.', 'Try the snowball blaster to freeze them, or let a homing duck do the work.'], text: () => `Defend Xscape: ${left()} aliens left`, at: () => livingAlien() || spotOf([98, 18]), win: 'plunger' },
  { kind: 'rings', name: 'Rocket run', n: RING.length, aliens: 5, time: 100, say: ['We need to warn the whole town, fast. Take the rocket racer!', 'Drive through all ten rings before the time runs out.'], start() { valet('rocket'); }, runs: () => anyCar('rocket') && S.count > 0, text: () => inCar('rocket') ? `Drive through the rings: ${left()} left` : 'Get in the red rocket racer', at: () => inCar('rocket') ? spotOf(RING[S.count]) : cars.rocket, step() { if (inCar('rocket') && dist(spotOf(RING[S.count]), me) < 7.5) { sfx('pick'); coins(2); puff(me.x, 3, me.z, '#ffd23f', 20, 9); score('rings'); } } },
  { kind: 'drones', name: 'Spy hunt', n: DRONES.length, aliens: 5, say: ['See those purple eyes in the sky? They\'re alien spies, watching our landmarks.', 'Shoot all six. The rocket\'s lasers are handy for this.'], start() { valet('rocket'); for (const [x, z, y] of DRONES) addFoe('drone', { x, y, z, hp: 2, r: 1.8, mid: 0 }); }, text: () => `Shoot down ${left()} more alien spies`, at: livingFoe, win: 'disco' },
  { ch: ['Chapter 4', 'Take to the skies'], kind: 'travel', name: 'Get to the airport', n: 1, aliens: 4, say: ['The spies called for backup. A whole alien fleet is on its way!', 'There are fighter jets at Cranfield Airport, over in the east. Drive there and climb in one.'], start() { if (dist(me, cars.jet) > 160) valet('rocket'); }, text: () => 'Get to Cranfield Airport and climb in a jet', at: () => near(freeJets()), step() { if (inJet()) score('travel'); } },
  { kind: 'dog', name: 'Dogfight', n: 8, aliens: 0, say: ['Push the stick forward to take off, and steer left and right. Hold UP to climb.', 'Hold MEGA LASER when a saucer is in front of you. It locks on by itself.'], start() { needJet(); for (let i = 0; i < 8; i++) addFoe('saucer', { hp: 5, r: 4, mid: 0, cx: 150 + (i % 4) * 40 - 60, cz: (i % 2 ? 1 : -1) * 45, rad: 34 + i * 6, a: i * .8, w: (i % 2 ? 1 : -1) * .28, alt: 28 + (i % 3) * 7, shot: R(4, 9) }); }, text: () => inJet() ? `Shoot down ${left()} more saucers` : 'Get in a fighter jet', at: () => inJet() ? livingFoe() : near(freeJets()) },
  { kind: 'mother', name: 'The mothership', n: 5, aliens: 0, say: ['MOO! That\'s the mothership, right above centre:mk, with the Alien King inside!', 'Destroy the four pink engines to switch off its shield. Then hit the golden core with everything you\'ve got.'], start() { needJet(); makeMum(); }, text: () => !inJet() ? 'Get in a fighter jet' : left() > 1 ? `Destroy the pink engines: ${left() - 1} left` : 'Shield down! Hit the golden core', at: () => inJet() ? livingFoe() : near(freeJets()), bar: () => ['Mothership', foes.reduce((t, f) => t + Math.max(0, f.hp), 0) / foes.reduce((t, f) => t + f.max, .001)] },
];
function addFoe(type, o) { const g = { saucer: makeSaucer, drone: makeDrone }[type]?.(); if (g) scene.add(g); const f = { foe: true, type, g, on: true, x: 0, y: 0, z: 0, max: o.hp, t: R(0, 6), ...o }; f.home = f.y; foes.push(f); return f; }
let mum = null; function clearFoes() { for (const f of foes.splice(0)) if (f.g) { scene.remove(f.g); dispose(f.g); } if (mum) { scene.remove(mum.g); dispose(mum.g); mum = null; } }
function makeMum() { mum = { ...makeMother(), x: 5, y: 62, z: -40, t: 0, out: 0 }; scene.add(mum.g); mum.pods.forEach(m => addFoe('pod', { m, hp: 16, r: 5, mid: 0 })); addFoe('core', { m: mum.core, hp: 46, r: 7, mid: 0, locked: true }); }
// brings a vehicle close if it was left on the other side of town
const nearRoad = () => { const c = [], ok = (x, z, h) => { const e = { x, y: 0, z }, d = dist(e, me); if (d > 8 && !pushOut(e, 3.6) && !Object.values(cars).some(q => dist(q, e) < 8)) c.push({ x, z, h, d }); };
  for (let k = -80; k <= 80; k += 8) { ROADS.h.forEach((z, i) => { const x = me.x + k; if (x > ROADS.x0 + 6 && x < ROADS.hx1[i] - 6) ok(x, z - 7.5, Math.PI / 2); }); ROADS.v.forEach(x => { const z = me.z + k; if (z > ROADS.z0 + 6 && z < ROADS.z1 - 6) ok(x - 7.5, z, 0); }); } return c.sort((a, b) => a.d - b.d)[0]; };
function valet(k, d = 45) { const c = cars[k]; if (net.guest || c.by || me.car === c || dist(c, me) < d) return; const s = nearRoad(); if (s) Object.assign(c, { x: s.x, z: s.z, h: s.h, y: 0, v: 0, vy: 0, st: 0 }); }
function needJet() { if (!inJet() && dist(me, cars.jet2) > 90 && !cars.jet.by) valet('jet', 90); }
let epoch = 0, sent = ''; function begin() {
  if (net.host) epoch++; sent = '';
  begun = true; S.count = 0; wait = 0; const m = M(); clearFoes(); clock = m?.time || 0; for (const s of shots) gone(s); shots.length = 0;
  for (const a of aliens) { a.on = false; a.out = -9; a.p.g.visible = false; } if (cars.ufo.boss && m?.kind !== 'ufo' && S.best > 2) { cars.ufo.boss = false; cars.ufo.pilot.g.visible = false; }
  if (!m) { goal(); return; } m.start?.(); foeStep(0); if (!net.guest) aliens.slice(0, m.aliens).forEach(a => arrive(a, !!m.zone)); goal(); save(); talk(m.say);
}
const ALL = ['splat', 'ufo', 'drones', 'dog', 'mother'];       // the host counts these itself
function score(kind, by = 1) { const m = M(); if (!m || m.kind !== kind || wait > 0) return; if (net.guest) { if (!ALL.includes(kind)) { sent = epoch + ':' + S.count; tell('score', kind, S.count, epoch); } return; } S.count += by; if (S.count >= m.n) missionDone(m); goal(); }
function missionDone(m) {
  S.count = m.n; wait = m.kind === 'mother' ? 7 : 3.4; coins(20); sfx('win'); let extra = '+20 coins'; if (m.win && !S.arms.includes(m.win)) { S.arms.push(m.win); S.weapon = m.win; extra = 'New weapon: ' + WEAPONS[m.win].name + '!'; } party(me.x, me.y + 5, me.z); say('Mission done!', extra, 3.2); if (net.host) tell('done'); S.best = Math.max(S.best, S.mission + 1); if (own) { if (m.win && !own.arms.includes(m.win)) own.arms.push(m.win); if (S.mission <= own.best) { own.best = Math.max(own.best, S.mission + 1); own.mission = own.best; } } save(); buttons();
}
function waitStep(dt) { if (net.guest) return; if (wait > 0 && (wait -= dt) <= 0) { S.mission++; S.count = 0; save(); if (M()) begin(); else { begin(); $('wonText').textContent = `The aliens have gone home, and the cows are safe. You have ${S.coins} coins to spend on hats. You can play any mission again from the Pause screen.`; mode = 'pause'; show('won'); } } }
function timeStep(dt) { const m = M(); if (net.guest || !m?.time || wait > 0 || !m.runs()) return; clock -= dt; if (clock <= 0) { S.count = 0; clock = m.time; late(); tell('late'); } }
const late = () => { say('Out of time!', 'The clock is reset. Have another go!', 3); sfx('honk'); };
const party = (x, y, z) => { for (const c of ['#ff5a8a', '#ffd23f', '#35c9f0', '#b6ff3c']) puff(x, y, z, c, 16, 11, 1.2, 9); };
function busStep() { if (!inCar('bus') || Math.abs(me.car.v) > 7 || wait > 0) return; const [from, to] = TRIPS[S.count], s = spotOf(stopAt[trip.on ? to : from]); if (dist(s, me) > 8) return; if (!trip.on) { trip.on = true; trip.riders = people.filter(p => p.p.g.visible).slice(0, 3); trip.riders.forEach(p => { p.p.g.visible = false; }); say('All aboard!', 'Next stop: ' + PLACES[to].name, 2.5); sfx('honk'); } else { letOut(s); coins(5); say('Lovely driving!', '', 1.6); score('bus'); } }
function letOut(s) { trip.on = false; trip.riders.splice(0).forEach(p => { const [x, z] = freeSpot(s.x, s.z, 4, 9); Object.assign(p, { x, z, y: .1, home: [x, z], to: [x, z] }); p.p.g.visible = true; }); }
function coins(n) { S.coins = Math.max(0, S.coins + n); $('coins').textContent = S.coins + ' coins'; save(); }
const helper = m => { const k = { bus: 'bus', cake: 'cake', rings: 'rocket' }[m.kind], c = cars[k]; return c?.by ? (me.ride === c ? 'Hold on tight, and splat anything green!' : `Your friend is driving the ${c.name.toLowerCase()}. Climb on top, or splat aliens`) : ''; };
function goal() { const m = M(); $('gt').textContent = m ? `${S.mission + 1}. ${m.name}` : 'Free play'; const t = !m ? 'Cause chaos, or replay a mission from Pause' : wait > 0 ? 'Done!' : (helper(m) || m.text()) + (m.time ? `. ${Math.ceil(clock)} seconds` : ''); if ($('gd').textContent !== t) $('gd').textContent = t; const b = wait > 0 ? null : m?.bar?.(); $('bar').hidden = !b; if (b) { $('bar').firstElementChild.style.width = clamp(b[1], 0, 1) * 100 + '%'; $('bar').lastElementChild.textContent = b[0]; } }
// Connie's speech
let lines = []; function talk(l) { const m = M(); lines = [...l]; release(); mode = 'talk'; show('talk'); $('chapter').hidden = !m.ch; if (m.ch) { $('chapter').firstElementChild.textContent = m.ch[1]; $('chapter').lastElementChild.textContent = m.ch[0]; } nextLine(); }
function nextLine() { audioOn(); if (!lines.length) { mode = 'play'; show(null); snap = true; buttons(); goal(); say(M().name, '', 2); return; } $('line').textContent = lines.shift(); $('next').textContent = lines.length ? 'Next' : 'Let\'s go!'; sfx('moo'); }
const arrow = merge([part(new THREE.ConeGeometry(.6, 1, 18).rotateX(Math.PI / 2), '#ffd23f', 0, 0, .7), part(new THREE.CylinderGeometry(.24, .24, 1.1, 12).rotateX(Math.PI / 2), '#ffb300', 0, 0, -.3)]), ring = mesh(new THREE.TorusGeometry(5.5, .5, 8, 30), new THREE.MeshBasicMaterial({ color: '#ffd23f' })), pad = mesh(new THREE.CylinderGeometry(6, 6, 9, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .4, side: THREE.DoubleSide, depthWrite: false }));
scene.add(arrow); arrow.castShadow = false;

// ---------- Yellow arrows on the ground, showing the way round the buildings ----------
const Q = 7, NX = Math.ceil((EDGE.x1 - EDGE.x0) / Q), NZ = Math.ceil((EDGE.z1 - EDGE.z0) / Q), far = new Float32Array(NX * NZ); const wide = {}; let cost = null, wayTo = null, wayT = 0;
const cellX = x => clamp(Math.floor((x - EDGE.x0) / Q), 0, NX - 1), cellZ = z => clamp(Math.floor((z - EDGE.z0) / Q), 0, NZ - 1), midX = i => EDGE.x0 + (i + .5) * Q, midZ = i => EDGE.z0 + (i + .5) * Q;
function costs(gap) { cost = wide[gap] = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = midX(i), z = midZ(j), road = ROADS.v.some(q => Math.abs(q - x) < 8) && z < ROADS.z1 + 4 || ROADS.h.some((q, k) => Math.abs(q - z) < 8 && x < ROADS.hx1[k] + 4); cost[j * NX + i] = solids.some(s => x > s.x0 - gap && x < s.x1 + gap && z > s.z0 - gap && z < s.z1 + gap) ? 60 : inLake(x, z) || (Math.abs(x - CANAL.x) < 5 && !road) ? 14 : road ? 1 : 1.7; } }
function findWay(t) { // spreads outwards from the target, so every square knows how far it has to go
  const gap = me.car ? me.car.def.r + 2.4 : 2.6; cost = wide[gap]; if (!cost) costs(gap); far.fill(1e9); const s = cellZ(t.z) * NX + cellX(t.x), heap = [[0, s]]; far[s] = 0;
  while (heap.length) { const [d, c] = heap[0], e = heap.pop(); if (heap.length) { let i = 0; heap[0] = e; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= heap[i][0]) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k; } } if (d > far[c] + .01) continue;
    const x = c % NX, z = (c - x) / NX; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const u = x + a, w = z + b; if ((!a && !b) || u < 0 || w < 0 || u >= NX || w >= NZ) continue; const n = w * NX + u, q = d + cost[n] * (a && b ? 1.414 : 1); if (q < far[n] - .001) { far[n] = q; heap.push([q, n]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } } } }
}
const CHEV = 12, chev = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape([[-1.1, -.5], [0, .5], [1.1, -.5], [1.1, .3], [0, 1.3], [-1.1, .3]].map(p => new THREE.Vector2(...p)))).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.DoubleSide, transparent: true, opacity: .9 }), CHEV); chev.frustumCulled = false; scene.add(chev);
function showWay(t, now, dt) {
  chev.visible = !!t && !(me.car?.def.jet || me.car?.k === 'ufo') && dist(t, me) > 14; if (!chev.visible) return; wayT -= dt; if (wayT <= 0 || !wayTo || dist(wayTo, t) > 10) { findWay(t); wayTo = { x: t.x, z: t.z }; wayT = 1.2; }
  let c = cellZ(me.z) * NX + cellX(me.x); const pts = [{ x: me.x, z: me.z }]; for (let k = 0; k < CHEV + 2; k++) { const x = c % NX, z = (c - x) / NX; let b = c; for (let a = -1; a <= 1; a++) for (let q = -1; q <= 1; q++) { const u = x + a, w = z + q; if (u >= 0 && w >= 0 && u < NX && w < NZ && far[w * NX + u] < far[b]) b = w * NX + u; } if (b === c) break; c = b; pts.push({ x: midX(c % NX), z: midZ(Math.floor(c / NX)) }); }
  const slide = now / 700 % 1; for (let i = 0; i < CHEV; i++) { const a = pts[i + 1], b = pts[i + 2]; if (a && b) { const x = a.x + (b.x - a.x) * slide, z = a.z + (b.z - a.z) * slide; O.position.set(x, groundAt(x, z, 1) + .24, z); O.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0); O.scale.setScalar(me.car ? 1.5 : 1); } else O.scale.setScalar(0); O.updateMatrix(); chev.setMatrixAt(i, O.matrix); } O.rotation.set(0, 0, 0); chev.instanceMatrix.needsUpdate = true;
}

// ---------- Falling over, being flung, bouncing ----------
function fling(e, dx, dz, up, time = 1.6) { if (net.on && !ghost && (e === ballObj || e.tip !== undefined)) queueMicrotask(() => { const t = performance.now(); if (t - (e.told || 0) > 90) { e.told = t; tell('fling', [...cows, ballObj].indexOf(e), ...tidy(e.x, e.y, e.z, e.vx, e.vy, e.vz)); } }); const d = Math.hypot(dx, dz) || 1; e.vx = dx / d * up * .9; e.vz = dz / d * up * .9; e.vy = Math.max(e.vy, up * .55); e.y += .05; e.down = time; }
function physics(e, dt, r = .5, bounce = .35) {
  const g = groundAt(e.x, e.z, e.y); e.vy -= 24 * dt; e.y += e.vy * dt; if (e.y <= g) { if (e.vy < -6 && e.down) e.vy *= -bounce; else e.vy = 0; e.y = g; }
  const air = e.y > g + .06; if (e.down > 0 || air || e.slide) { e.x += e.vx * dt; e.z += e.vz * dt; const f = Math.exp(-(air ? .4 : 3.2) * dt); e.vx *= f; e.vz *= f; } if (pushOut(e, r) && e.down) { e.vx *= -.4; e.vz *= -.4; } return air;
}
function walk(e, dx, dz, speed, dt, k = 9) {              // e.wx/wz is walking speed; the lag is what gives the wobble
  const f = Math.min(1, k * dt), ox = e.wx || 0, oz = e.wz || 0; e.wx = ox + (dx * speed - ox) * f; e.wz = oz + (dz * speed - oz) * f; e.x += e.wx * dt; e.z += e.wz * dt; e.sp = Math.hypot(e.wx, e.wz);
  const gx = (e.wx - ox) / dt, gz = (e.wz - oz) / dt, s = Math.sin(e.h), c = Math.cos(e.h); e.ax = gx * c - gz * s; e.az = gx * s + gz * c; if (e.sp > .4) e.h += wrap(Math.atan2(e.wx, e.wz) - e.h) * Math.min(1, 10 * dt);
}

// ---------- Aliens ----------
const fresh = a => { a.p.g.visible = true; a.bag.visible = !!M()?.thieves; a.p.jelly.visible = a.p.bubble.visible = false; a.p.g.rotation.z = 0; a.p.g.scale.setScalar(1); };
function arrive(a, first) {
  const q = M()?.zone, [x, z] = q ? freeSpot(q.x, q.z, 3, q.r) : (q => freeSpot(q.x, q.z, 34, 72))(pick([me, ...mates.values()]));
  Object.assign(a, { x, z, y: first ? 0 : 18, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, on: true, n: (a.n || 0) + 1, out: 0, down: 0, dance: 0, lift: false, shot: R(2, 5), to: [x, z], h: R(0, 6) }); a.p.g.visible = true; fresh(a); if (!first && dist(a, me) < 70) puff(x, 1, z, COLOURS.ufo, 8, 4);
}
const iceMat = jellyMat('#8fdcff'), redMat = jellyMat('#f0364f');
function beat(a, how, far) {                              // far: a friend did it
  if (!a.on || ghost) return; if (net.guest && !far) { a.mask = 1; tell('hit', aliens.indexOf(a), how, ...tidy(a.vx, a.vy, a.vz), a.n); } if (net.host) tell('beat', aliens.indexOf(a), how, ...tidy(a.vx, a.vy, a.vz), a.n);
  a.on = false; a.out = how === 'bubble' ? 3 : 1.7; a.how = how; a.p.jelly.visible = how === 'jelly' || how === 'snow'; a.p.jelly.material = how === 'snow' ? iceMat : redMat; a.p.bubble.visible = how === 'bubble'; sfx(how === 'bubble' ? 'pop' : 'squeal'); if (!far) { coins(ALIENS.coins); say(pick(how === 'jelly' ? ['Jellied!', 'Splat!', 'Wibble!'] : how === 'fart' ? ['Pheeew!', 'Stinky!'] : how === 'bubble' ? ['Bye bye!', 'Pop!'] : how === 'beam' ? ['Beamed!'] : how === 'snow' ? ['Frozen!', 'Brrr!'] : how === 'disco' ? ['Groovy!', 'What a mover!'] : how === 'plunger' ? ['Yoink!'] : how === 'duck' ? ['Quack!'] : how === 'laser' ? ['Zapped!'] : ['Boing!', 'Wallop!', 'Gotcha!']), '', .8); } if (!net.guest) score('splat');
}
function alienStep(a, dt) {
  if (net.guest && a.on) return alienFollow(a, dt);
  if (a.on) {
    const me = nearest(a);                                  // whichever player is closest
    if (a.dance > 0) { a.dance -= dt; a.h += dt * 6; wobble(a.p, dt, { speed: 5, air: Math.sin(a.dance * 9) > 0 }); a.y = groundAt(a.x, a.z, a.y) + Math.abs(Math.sin(a.dance * 9)) * .7; if (a.dance <= 0) { beat(a, 'disco'); party(a.x, a.y + 1, a.z); } }
    else if (a.lift) { a.lift = false; a.p.flop.rotation.y += dt * 5; wobble(a.p, dt, { down: true }); }
    else {
      const d = dist(a, me), air = physics(a, dt, .5), thief = M()?.thieves, chase = d < 26 && S.fight && !thief, zone = M()?.zone; let tx = a.to[0] - a.x, tz = a.to[1] - a.z;
      if (chase && d > 8) { tx = me.x - a.x; tz = me.z - a.z; } if (thief && d < 17) { tx = a.x - me.x; tz = a.z - me.z; } const l = Math.hypot(tx, tz) || 1; if (l < 1.5 || (a.lost = (a.lost || 0) + dt) > 8) { a.lost = 0; const h = zone || a; a.to = freeSpot(h.x, h.z, 3, zone?.r || 16); }
      if (a.down > 0) { a.down -= dt; a.sp = 0; } else { walk(a, l < 1 ? 0 : tx / l, l < 1 ? 0 : tz / l, ALIENS.speed * (thief && d < 17 ? 1.9 : chase ? 1.25 : 1), dt, 5); if (chase && (a.shot -= dt) < 0 && d < 20 && !(me.down > 0)) { a.shot = R(3, 5.5); const t = d / 15; shoot('slime', a.x, a.y + 1.4, a.z, (me.x - a.x) / t, 7 * t + (me.y - a.y) / t, (me.z - a.z) / t); sfx('spit'); } }
      wobble(a.p, dt, { speed: a.sp * 1.6, ax: a.ax, az: a.az, air, down: a.down > 0 }); if (!zone && d > 120) arrive(a); else if (zone && Math.hypot(a.x - zone.x, a.z - zone.z) > zone.r + 45) arrive(a);
    }
  } else if ((a.out -= dt) > 0) {
    if (a.how === 'bubble') { a.y += dt * 4.5; a.p.g.rotation.z = Math.sin(a.out * 5) * .2; wobble(a.p, dt, { air: true }); }
    else { physics(a, dt); const q = Math.sin(a.out * 26) * .13 * Math.min(1, a.out); a.p.jelly.scale.set(1 + q, 1 - q, 1 + q); if (a.how === 'snow') a.p.jelly.scale.setScalar(1); else wobble(a.p, dt, { down: a.how !== 'jelly' }); if (a.out < .3) a.p.g.scale.setScalar(Math.max(.01, a.out / .3)); }
    if (a.out < .1 && a.out + dt >= .1) puff(a.x, a.y + 1, a.z, a.how === 'bubble' ? '#aeefff' : COLOURS.alien, 12);
  } else { a.p.g.visible = false; a.p.g.rotation.z = 0; if (!net.guest && a.out < -2.5 && wait <= 0 && aliens.filter(q => q.on || q.out > -2.5).length < (M()?.aliens ?? ALIENS.howMany)) arrive(a); }
  a.p.g.position.set(a.x, a.y, a.z); a.p.g.rotation.y = a.h;
}

// ---------- Weapons ----------
const shotLook = {
  jelly: () => new THREE.Mesh(new THREE.BoxGeometry(.75, .75, .75), jellyMat(WEAPONS.jelly.colour)), cake: () => new THREE.Mesh(new THREE.CylinderGeometry(.8, .95, .9, 14), jellyMat(COLOURS.jellyCake)), bubble: () => new THREE.Mesh(new THREE.SphereGeometry(.75, 16, 12), new THREE.MeshLambertMaterial({ color: '#aeefff', transparent: true, opacity: .55 })),
  fart: () => makeWeapon.fart(), banana: () => makeWeapon.banana(), slime: () => new THREE.Mesh(new THREE.SphereGeometry(.34, 10, 8), new THREE.MeshLambertMaterial({ color: '#9be300' })), snow: () => new THREE.Mesh(new THREE.SphereGeometry(.4, 10, 8), new THREE.MeshLambertMaterial({ color: '#ffffff' })), duck: () => { const g = makeWeapon.duck(); g.scale.setScalar(1.7); return g; }, plunger: () => makeWeapon.plunger(), disco: () => makeWeapon.disco(), laser: () => new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 4, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#39ff6a' })),
};
const GRAV = { snow: 8, disco: 18, jelly: 16, cake: 16, fart: 18, slime: 14 };
function shoot(k, x, y, z, vx, vy, vz) { const g = shotLook[k](); scene.add(g); const s = { k, x, y, z, vx, vy, vz, t: 0, g, hits: new Set(), h: Math.atan2(vx, vz) }; shots.push(s); return s; }
function gone(s) { s.dead = true; scene.remove(s.g); dispose(s.g); }
// everything a weapon could hit: is it close enough?
const targets = () => { const l = aliens.filter(a => a.on && !(a.dance > 0)); if (cars.ufo.boss) l.push(cars.ufo); for (const f of foes) if (f.on && !f.locked) l.push(f); return l; };
const mid = o => o.foe ? o.y + o.mid : o.y + 1;
function aim(range, cone = 1.15) { let best = null, bs = 1e9; const h = me.car ? me.car.h : me.sp > 1 ? me.h : camYaw; for (const t of targets()) { const d = dist(t, me), a = Math.abs(wrap(Math.atan2(t.x - me.x, t.z - me.z) - h)); if (d < range && (a < cone || d < 6)) { const s = d * (1 + a) * (t.foe ? .4 : 1); if (s < bs) { bs = s; best = t; } } } return best; }
function hurtUfo(n = 1) { const u = cars.ufo; if (!u.boss) return; if (net.guest) tell('hurt', -1, n, epoch); else u.hp -= n; u.roll.v += R(-9, 9); u.pitch.v += R(-9, 9); puff(u.x, u.y + 2, u.z, COLOURS.ufo, 16, 9); sfx('hit'); if (net.guest) return; if (u.hp <= 0) { u.boss = false; score('ufo'); S.ufo = true; u.vy = 0; u.pilot.g.visible = false; const a = aliens.find(q => !q.on) || aliens[0]; Object.assign(a, { x: u.x, z: u.z, y: u.y + 3, on: true, n: (a.n || 0) + 1, out: 0, to: [u.x, u.z] }); a.p.g.rotation.z = 0; a.p.jelly.visible = a.p.bubble.visible = false; a.p.g.visible = true; a.p.g.scale.setScalar(1); a.dance = 0; fling(a, 1, 1, 14, 2.5); } save(); }
function hurt(f, n = 1) { if (ghost) return; if (f === cars.ufo) return hurtUfo(n); if (!f.on || f.locked) return; if (net.guest) tell('hurt', foes.indexOf(f), n, epoch); else f.hp -= n; puff(f.x, f.y, f.z, f.type === 'drone' ? '#6b3fd1' : f.m ? '#ff5a8a' : COLOURS.ufo, 5, 9, 1.4); sfx('hit'); if (f.hp > 0 || net.guest) return; downFoe(f); }
function downFoe(f) { f.on = false; coins(3); puff(f.x, f.y, f.z, '#ffb000', 34, 16, 2.4, 6); sfx('bang'); shake = .4; if (f.g) f.fall = 2; if (f.m) { f.m.visible = false; if (f.type === 'pod') { say('Engine down!', '', 1.3); if (foes.every(q => q.type !== 'pod' || !q.on)) { foes.find(q => q.type === 'core').locked = false; mum.shield.visible = false; say('Shield down!', 'Hit the golden core!', 3); } } else mum.out = 6.5; } score({ drone: 'drones', saucer: 'dog', pod: 'mother', core: 'mother' }[f.type]); }
let ghost = false;
function blast(x, y, z, r, power, how) {
  if (!ghost) for (const a of aliens) if (a.on && Math.hypot(a.x - x, a.z - z) < r + .7 && Math.abs(a.y + 1 - y) < r + 1.5) { if (how !== 'jelly') fling(a, a.x - x, a.z - z, power); beat(a, how); }
  for (const p of people) if (p.p.g.visible && Math.hypot(p.x - x, p.z - z) < r) { fling(p, p.x - x, p.z - z, power * .7, 2); sfx('boing'); }
  if (!ghost) for (const c of [...cows, ballObj]) if (Math.hypot(c.x - x, c.z - z) < r + 1.2 && Math.abs(c.y - y) < r + 3) { fling(c, c.x - x, c.z - z, power * (c === ballObj ? 1.3 : .75), 1); }
  if (!ghost) for (const f of targets()) if (f.foe && Math.hypot(f.x - x, f.z - z) < r + f.r && Math.abs(mid(f) - y) < r + 1.6) hurt(f, 1);
}
let cool = 0, punch = 0, fuse = 0;
function fire(dt) {
  cool -= dt; if (me.car) return carFire(dt); if (!keys.fire || cool > 0 || me.down > 0) return; const k = S.weapon, w = WEAPONS[k]; cool = w.wait; me.show = 1.2;
  const t = aim(k === 'glove' ? 9 : 48), h = t ? Math.atan2(t.x - me.x, t.z - me.z) : me.sp > 1 ? me.h : camYaw; me.h = h; const fx = Math.sin(h), fz = Math.cos(h), x = me.x + fx * 1.3, y = me.y + 1.5, z = me.z + fz * 1.3, d = t ? Math.max(3, dist(t, me) - 1) : 20, dy = t ? mid(t) - y : 0;
  if (k === 'glove') { punch = .3; sfx('boing'); blast(x + fx * 2.4, y, z + fz * 2.4, w.size * .55, w.power, 'glove'); me.p.tx.v += 7; }
  if (k === 'jelly') { const sp = 27, T = d / sp; shoot('jelly', x, y, z, fx * sp, dy / T + GRAV.jelly * T / 2, fz * sp); sfx('jelly'); me.p.tx.v -= 5; }
  if (k === 'bubble') { const T = d / 15; shoot('bubble', x, y, z, fx * 15, clamp(dy / T, -8, 12), fz * 15); sfx('bubble'); }
  if (k === 'banana') { const T = d / 27; shoot('banana', x, y, z, fx * 27, clamp(dy / T, -8, 22), fz * 27); sfx('swish'); }
  if (k === 'snow') { const sp = 36, T = d / sp; shoot('snow', x, y, z, fx * sp + R(-1, 1), clamp(dy / T, -14, 22) + GRAV.snow * T / 2, fz * sp + R(-1, 1)); sfx('swish'); }
  if (k === 'duck') { shoot('duck', x, y, z, fx * 14, 6, fz * 14); sfx('quack'); }
  if (k === 'plunger') { const T = d / 42; shoot('plunger', x, y, z, fx * 42, clamp(dy / T, -14, 34), fz * 42); sfx('pop'); me.p.tx.v -= 4; }
  if (k === 'fart' || k === 'disco') { const q = clamp(d, 6, 17), T = .95; shoot(k, x, y, z, fx * q / T, GRAV.fart * T / 2 - 1.4, fz * q / T); sfx('swish'); }
}
function carFire(dt) {
  const c = me.car, f = c.def, fx = Math.sin(c.h), fz = Math.cos(c.h);
  if (f.jet) return megaLaser(c, dt);
  if (c.k === 'ufo') { f.beam.visible = keys.fire; if (keys.fire) beamUp(c, dt); return; }
  if (!keys.fire || cool > 0) return;
  if (c.k === 'bus') { cool = .8; sfx('honk'); blast(c.x + fx * 8, c.y + 1, c.z + fz * 8, 6, 14, 'honk'); puff(c.x + fx * 5, 2, c.z + fz * 5, '#ffffff', 8, 9); return; }
  const t = aim(c.k === 'rocket' ? 80 : 50), h = t ? Math.atan2(t.x - c.x, t.z - c.z) : c.h, sx = Math.sin(h), sz = Math.cos(h), d = t ? Math.max(4, dist(t, c)) : 26, y = c.y + f.muzzle[1], dy = t ? mid(t) - y : -1;
  if (c.k === 'cake') { cool = .4; const sp = 26 + Math.max(0, c.v * .4), T = d / sp; shoot('cake', c.x + sx, y, c.z + sz, sx * sp, dy / T + GRAV.cake * T / 2, sz * sp); f.tiers.forEach(q => { q.q.v -= 4; }); sfx('jelly'); }
  if (c.k === 'rocket') { cool = .16; const sp = 110, T = d / sp; for (const s of [-1, 1]) shoot('laser', c.x - Math.cos(c.h) * 1.75 * s + fx * 3, y, c.z + Math.sin(c.h) * 1.75 * s + fz * 3, sx * sp, clamp(dy / T, -40, 60), sz * sp); sfx('laser'); }
}
function beamUp(c, dt) {
  const g = groundAt(c.x, c.z, c.y); c.def.beam.scale.y = Math.max(.5, c.y + 1.4 - g); if (Math.random() < .3) sfx('beam');
  for (const e of [...aliens.filter(a => a.on), ...people.filter(p => p.p.g.visible), ...cows, ballObj]) if (dist(e, c) < 5.5 && e.y < c.y + 1) { e.x += (c.x - e.x) * 4 * dt; e.z += (c.z - e.z) * 4 * dt; e.vy = 0; e.y = Math.min(c.y - (e.g ? 2.2 : 1.6), e.y + 9 * dt); e.lift = true; e.vx = e.vz = 0; if (e.alien && e.y > c.y - 1.9) beat(e, 'beam'); else if (!e.alien) e.down = .5; }
}
// ---------- The mega laser ----------
const mega = new THREE.Group(); for (const [q, c, o] of [[1.15, '#23d5ff', .35], [.6, '#8ff3ff', .6], [.26, '#ffffff', 1]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(q, q, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); mega.add(m); } mega.visible = false; scene.add(mega);
let aimAt = { x: 0, y: 0, z: 0 }, zap = 0; function megaLaser(c, dt) {
  mega.visible = keys.fire; if (!keys.fire) return; const t = aim(170, .75), fx = Math.sin(c.h), fz = Math.cos(c.h), a = { x: c.x + fx * 6.5, y: c.y + 1.5, z: c.z + fz * 6.5 }, g = groundAt(c.x, c.z, 0), reach = c.y > 6 ? 85 : 60, b = t ? { x: t.x, y: mid(t), z: t.z } : { x: c.x + fx * reach, y: c.y > 6 ? g : a.y, z: c.z + fz * reach };
  aimAt = b; mega.position.set(a.x, a.y, a.z); mega.lookAt(b.x, b.y, b.z); const w = 1 + Math.sin(performance.now() / 22) * .25; mega.scale.set(w, w, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); shake = Math.max(shake, .1); if ((zap -= dt) > 0) return; zap = .1; sfx('mega'); puff(b.x, b.y, b.z, Math.random() < .5 ? '#8ff3ff' : '#ffb000', 7, 10, 1.7);
  if (t?.foe) hurt(t, 1); else blast(b.x, b.y, b.z, t ? 3 : 5, 15, 'laser');
}
function shotStep(s, dt) { ghost = !!s.ghost; try { shotMove(s, dt); } finally { ghost = false; } }
function shotMove(s, dt) {
  const me = s.from || self();
  s.t += dt; const w = WEAPONS[s.k];
  if (s.k === 'fart' && s.sat) { s.g.scale.setScalar(1 + Math.sin(s.t * 30) * .12 + s.t * .25); if (s.t > .95) { blast(s.x, s.y, s.z, w.size, w.power, 'fart'); { const q = self(); if (!q.car && Math.hypot(q.x - s.x, q.z - s.z) < w.size * .8) flopMe(q.x - s.x, q.z - s.z, 15); } puff(s.x, s.y + .5, s.z, '#b9d94a', 46, 9, 2.6, 1); sfx('fart'); shake = .5; gone(s); } return; }
  if (s.k === 'disco' && s.sat) { s.g.rotation.y += 9 * dt; s.y += dt * .9; s.g.position.y = s.y; if (Math.random() < .5) puff(s.x, s.y, s.z, pick(['#ff4fd8', '#35f0ff', '#ffd23f', '#b6ff3c']), 2, 9, 1, 3); if (!s.beat && s.t > .3) { s.beat = true; sfx('disco'); if (!ghost) for (const a of aliens) if (a.on && !(a.dance > 0) && Math.hypot(a.x - s.x, a.z - s.z) < w.size) { a.dance = R(1.9, 2.5); a.down = 0; if (net.guest) tell('dance', aliens.indexOf(a), a.n); } for (const p of people) if (Math.hypot(p.x - s.x, p.z - s.z) < w.size) p.dance = 2.4; for (const f of targets()) if (f.foe && Math.hypot(f.x - s.x, f.z - s.z) < w.size) hurt(f, 2); } if (s.t > 2.6) gone(s); return; }
  if (s.k === 'duck') { let b = null; for (const t of targets()) { const d = Math.hypot(t.x - s.x, mid(t) - s.y, t.z - s.z); if (d < 60 && (!b || d < b.d)) b = { t, d }; } if (b) { const f = Math.min(1, 4.5 * dt), v = 25; s.vx += ((b.t.x - s.x) / b.d * v - s.vx) * f; s.vy += ((mid(b.t) - s.y) / b.d * v - s.vy) * f; s.vz += ((b.t.z - s.z) / b.d * v - s.vz) * f; } else s.vy -= 6 * dt; }
  s.vy -= (s.nog ? 0 : GRAV[s.k] || 0) * dt; if (s.k === 'banana' && s.t > .75) { const dx = me.x - s.x, dy = me.y + 1.3 - s.y, dz = me.z - s.z, d = Math.hypot(dx, dy, dz) || 1, f = Math.min(1, 7 * dt); s.vx += (dx / d * 30 - s.vx) * f; s.vy += (dy / d * 30 - s.vy) * f; s.vz += (dz / d * 30 - s.vz) * f; if (d < 1.8 || s.t > 4) return gone(s); }
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.g.position.set(s.x, s.y, s.z);
  if (s.k === 'banana') s.g.rotation.y += 22 * dt; else if (s.k === 'laser' || s.k === 'duck' || s.k === 'plunger') s.g.lookAt(s.x + s.vx, s.y + s.vy, s.z + s.vz); else if (s.k === 'bubble') s.g.scale.setScalar(1 + Math.sin(s.t * 14) * .1); else { s.g.rotation.x += 6 * dt; s.g.rotation.z += 4 * dt; }
  const floor = groundAt(s.x, s.z, s.y + .6), e = { x: s.x, y: s.y, z: s.z }, wall = pushOut(e, .1) > 0, low = s.y < floor + .3;
  if (s.k === 'slime') { if (Math.hypot(s.x - me.x, s.z - me.z) < (me.car ? me.car.def.r : 1) && s.y < me.y + (me.car ? 3.5 : 2.4)) { puff(s.x, s.y, s.z, '#9be300', 14); if (!me.car) { if (safe()) return gone(s); flopMe(s.vx, s.vz, 8); if (S.coins) coins(-1); say('Slimed!', '', .9); } else me.car.roll.v += 4; sfx('jelly'); return gone(s); } if (low || wall) { puff(s.x, s.y, s.z, '#9be300', 6, 4); gone(s); } return; }
  if (s.k === 'fart' || s.k === 'disco') { if (low || wall) { s.sat = true; s.t = 0; s.y = Math.max(floor + .1, s.y - (low ? 0 : 0)); if (!low) { s.sat = false; s.x = e.x; s.z = e.z; s.vx = s.vz = 0; } s.g.rotation.set(0, 0, 0); s.g.position.set(s.x, s.y, s.z); if (s.sat) sfx('pop'); } return; }
  let hit = null; for (const t of targets()) if (!s.hits.has(t) && Math.hypot(t.x - s.x, (mid(t) - s.y) * .8, t.z - s.z) < (t.foe ? t.r : 1.5) + (s.k === 'cake' || s.k === 'bubble' ? .6 : 0)) { hit = t; break; }
  if (hit) {
    s.hits.add(hit);
    if (s.k === 'jelly' || s.k === 'cake') splat(s);
    else if (s.k === 'duck') quack(s);
    else if (hit.foe) { hurt(hit, s.k === 'laser' ? .5 : s.k === 'snow' ? .35 : 1); if (s.k !== 'banana') gone(s); else s.t = Math.max(s.t, .75); }
    else { if (ghost) { if (s.k !== 'banana') gone(s); return; } if (s.k === 'plunger') { hit.vy = 24; hit.y += .1; hit.down = 2; } else if (s.k !== 'bubble' && s.k !== 'snow') fling(hit, s.vx, s.vz, s.k === 'laser' ? 11 : w.power); beat(hit, s.k); if (s.k !== 'banana') gone(s); }
  } else if (low || wall) { if (s.k === 'banana') s.t = Math.max(s.t, .75); else if (s.k === 'jelly' || s.k === 'cake') splat(s); else if (s.k === 'duck') quack(s); else { puff(s.x, s.y, s.z, s.k === 'laser' ? '#39ff6a' : s.k === 'snow' ? '#ffffff' : '#aeefff', 6, 4); gone(s); } }
  else { for (const p of people) if (!s.hits.has(p) && p.p.g.visible && Math.hypot(p.x - s.x, p.z - s.z) < 1.1 && Math.abs(p.y + 1 - s.y) < 1.5) { s.hits.add(p); fling(p, s.vx, s.vz, 8, 2); sfx('boing'); } for (const c of ghost ? [] : cows) if (!s.hits.has(c) && Math.hypot(c.x - s.x, c.z - s.z) < 1.4 && s.y < c.y + 2.8) { s.hits.add(c); fling(c, s.vx, s.vz, 8, 1); sfx('moo'); } }
  if (s.t > (s.k === 'bubble' ? 3.2 : s.k === 'laser' ? 1 : 5) && !s.dead) gone(s);
}
function quack(s) { blast(s.x, s.y, s.z, WEAPONS.duck.size, WEAPONS.duck.power, 'duck'); puff(s.x, s.y, s.z, '#ffcf1f', 22, 11, 1.6); puff(s.x, s.y, s.z, '#ff7a1a', 12, 9, 1.4); sfx('bang'); sfx('quack'); shake = .25; gone(s); }
const blobs = []; const blobGeo = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), blobMat = jellyMat(WEAPONS.jelly.colour);
function splat(s) { const big = s.k === 'cake' ? 1.6 : 1; blast(s.x, s.y, s.z, WEAPONS.jelly.size * big, WEAPONS.jelly.power, 'jelly'); puff(s.x, s.y, s.z, WEAPONS.jelly.colour, 16 * big, 7); sfx('splat'); const g = groundAt(s.x, s.z, s.y + .6); if (s.y < g + 1.5) { const b = mesh(blobGeo, blobMat); b.position.set(s.x, g + .17 + Math.random() * .03, s.z); b.scale.setScalar(1.5 * big); blobs.push(b); if (blobs.length > 26) scene.remove(blobs.shift()); } gone(s); }
const self = () => me, safe = () => mode !== 'play' || !!me.ride;
function flopMe(dx, dz, p) { if (me.down > 0 || safe()) return; fling(me, dx, dz, p, 1.5); me.wx = me.wz = 0; sfx('boing'); }

// ---------- You, on foot ----------
const keys = { x: 0, y: 0, fire: false, jump: false }; let camYaw = -Math.PI / 2, camPitch = .3, lookT = 0, shake = 0;
function walkMe(dt) {
  const m = Math.min(1, Math.hypot(keys.x, keys.y)), fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx, wet = inLake(me.x, me.z); let air;
  if (me.down > 0) { me.down -= dt; me.sp = 0; air = physics(me, dt); }
  else { walk(me, fx * keys.y + rx * keys.x, fz * keys.y + rz * keys.x, wet ? 5 : 9.5, dt); air = physics(me, dt); if (keys.jump && !air) { me.vy = wet ? 6 : 10.5; me.vx = me.vz = 0; sfx('boing'); me.p.sq.v += 6; } if (m > .2 && lookT <= 0 && keys.y > -.6) camYaw += wrap(me.h - camYaw) * Math.min(1, 1.5 * dt); }
  if (me.wasAir && !air) { me.p.sq.v -= 9; } me.wasAir = air; me.show = Math.max(0, (me.show || 0) - dt);
  for (const v of Object.values(cars)) if (!v.boss) { const d = dist(v, me), r = v.def.r + .5; if (d < r && me.y < v.y + v.def.h - .5 && v.y < me.y + 2) { me.x += (me.x - v.x) / (d || 1) * (r - d); me.z += (me.z - v.z) / (d || 1) * (r - d); } }
  wobble(me.p, dt, { speed: me.sp, ax: me.ax, az: me.az, air, down: me.down > 0, aim: true }); me.p.g.position.set(me.x, me.y, me.z); me.p.g.rotation.y = me.h;
  punch = Math.max(0, punch - dt); for (const k in me.held) me.held[k].visible = k === S.weapon && !(k === 'banana' && shots.some(s => s.k === 'banana' && !s.ghost)); me.held.glove.position.z = .75 + Math.sin(punch / .3 * Math.PI) * 3.6;
}

// ---------- Driving ----------
const closest = () => { if (me.car || me.down > 0) return null; const v = near(Object.values(cars).filter(c => !c.boss)); return v && !me.ride && dist(v, me) < v.def.r + 3 && Math.abs(v.y - me.y) < 3 ? v : null; };
function getIn() {
  if (me.ride) { const c = me.ride; me.ride = null; me.x = c.x - Math.cos(c.h) * (c.def.r + 1.2); me.z = c.z + Math.sin(c.h) * (c.def.r + 1.2); me.y = c.y; me.vy = 2; me.vx = me.vz = me.wx = me.wz = 0; pushOut(me, .5); sfx('pop'); buttons(); return; }
  if (me.car) { const c = me.car; if (c.k === 'ufo') c.def.beam.visible = false; mega.visible = false; if (c.k === 'bus' && trip.on) letOut(c); me.car = null; me.x = c.x - Math.cos(c.h) * (c.def.r + 1.2); me.z = c.z + Math.sin(c.h) * (c.def.r + 1.2); me.y = c.y; me.vy = 2; me.vx = me.vz = me.wx = me.wz = 0; me.down = 0; pushOut(me, .5); seat(); sfx('pop'); }
  else { const v = closest(); if (!v) return; if (v.by) { me.ride = v; sfx('boing'); say('All aboard the roof!', 'Your weapons still work up here', 2.4); buttons(); return; } me.car = v; seat(); for (const k in me.held) me.held[k].visible = false; camYaw = v.h; sfx(v.k === 'bus' ? 'honk' : 'pop'); say(v.name + '!', v.k === 'ufo' ? 'Hold UP to climb. Hold BEAM to lift things' : v.def.jet ? 'Push forward to take off. Let go of the stick to land' : '', 2.6); }
  keys.fire = false; buttons();
}
function carStep(c, dt) {
  if (c.by) return carFollow(c, dt);
  const mine = me.car === c, f = c.def, u = c.k === 'ufo'; let st = 0, th = 0;
  if (c.boss && net.guest) { const q = Math.min(1, 6 * dt); if (c.to) { c.x += (c.to[0] - c.x) * q; c.y += (c.to[1] - c.y) * q; c.z += (c.to[2] - c.z) * q; } c.h += dt * .5; f.beam.visible = false; wobble(c.pilot, dt, { speed: 4 }); }
  else if (c.boss) { const t = performance.now() / 1000; c.x += (POS.cows[0] + Math.sin(t * .5) * 15 - c.x) * dt; c.z += (POS.cows[1] + Math.cos(t * .37) * 13 - c.z) * dt; c.y += (12 + Math.sin(t) * 1.2 - c.y) * dt * 2; c.h += dt * .5; f.beam.visible = Math.sin(t * .8) > 0; f.beam.scale.y = c.y + 1.4; if (f.beam.visible) for (const w of cows) if (dist(w, c) < 5) { w.y = Math.min(5, w.y + 6 * dt); w.vy = 0; w.h += dt * 2; } wobble(c.pilot, dt, { speed: 4 }); }
  else if (f.jet) {
    const m = mine ? Math.min(1, Math.hypot(keys.x, keys.y)) : 0, back = keys.y < -.6 && Math.abs(keys.x) < .7, g = groundAt(c.x, c.z, c.y), high = c.y > g + 3; c.st += ((mine ? keys.x : 0) - c.st) * Math.min(1, 5 * dt); const want = m > .2 ? (back ? (high ? 12 : -8) : c.speed) : 0; c.v += clamp(want - c.v, -34 * dt, 26 * dt); c.h -= c.st * c.turn * dt * clamp(c.v / 14, -1, 1);
    const go = mine && keys.jump ? 17 : m > .2 && c.v > 24 ? (c.y < 28 ? clamp((30 - c.y) * .9, 0, 14) : 0) : c.v > 24 && c.y > 28 ? 0 : c.y > g + .1 ? -Math.max(3, Math.min(13, (c.y - g) * .9)) : 0; c.vy += (go - c.vy) * Math.min(1, 3 * dt); c.y = clamp(c.y + c.vy * dt, g, 78); c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
    if (pushOut(c, f.r) > .1 && Math.abs(c.v) > 10) { sfx('hit'); shake = .4; c.v *= -.3; } if (c.x <= EDGE.x0 + .1 || c.x >= EDGE.x1 - .1 || c.z <= EDGE.z0 + .1 || c.z >= EDGE.z1 - .1) { c.h += wrap(Math.atan2(80 - c.x, 30 - c.z) - c.h) * Math.min(1, 2.6 * dt); c.v = Math.max(Math.abs(c.v), 24); }
    f.body.rotation.z = c.roll.to(c.st * (high ? .75 : .06), dt); f.body.rotation.x = c.pitch.to(-c.vy * .022, dt); f.fire.visible = mine && m > .2; f.fire.scale.set(1, 1, R(.7, 1) * (.5 + c.v / 60)); f.g.position.set(c.x, c.y, c.z); f.g.rotation.y = c.h; if (mine) wobble(me.p, dt, { sit: true, ax: c.st * 6 }); return;
  }
  else if (u) {
    if (mine) { const fx = Math.sin(camYaw), fz = Math.cos(camYaw), k = Math.min(1, 2.4 * dt), m = Math.hypot(keys.x, keys.y); c.vx += ((fx * keys.y - fz * keys.x) * c.speed - c.vx) * k; c.vz += ((fz * keys.y + fx * keys.x) * c.speed - c.vz) * k; if (m > .2) { c.h += wrap(Math.atan2(c.vx, c.vz) - c.h) * Math.min(1, 4 * dt); if (lookT <= 0 && keys.y > -.6) camYaw += wrap(c.h - camYaw) * Math.min(1, 1.3 * dt); } const g = groundAt(c.x, c.z, c.y); c.vy += ((keys.jump ? 11 : c.y > g + 9 ? -3 : c.y < g + 6 ? 6 : 0) - c.vy) * Math.min(1, 3 * dt); c.y = clamp(c.y + c.vy * dt, g, 44); }
    else { c.vx *= 1 - Math.min(1, 2 * dt); c.vz *= 1 - Math.min(1, 2 * dt); const g = groundAt(c.x, c.z, c.y); c.vy = Math.max(-9, c.vy - 9 * dt); c.y = Math.max(g, c.y + c.vy * dt); if (c.y > g + 1 && S.ufo) if (Math.random() < .2) puff(c.x, c.y + 2, c.z, '#8f96a8', 1, 2, 2, 0); }
    c.x += c.vx * dt; c.z += c.vz * dt; if (pushOut(c, f.r) > .02) { c.vx *= .8; c.vz *= .8; } c.v = Math.hypot(c.vx, c.vz); const s = Math.sin(c.h), q = Math.cos(c.h); st = -(c.vx * q - c.vz * s) * .012; f.body.rotation.x = c.pitch.to((c.vx * s + c.vz * q) * .011, dt); f.body.rotation.z = c.roll.to(st, dt); f.g.position.set(c.x, c.y, c.z); f.g.rotation.y = c.h; if (mine) wobble(me.p, dt, { sit: true, ax: c.roll.v * 9, az: c.pitch.v * 9 }); return;
  }
  else {
    const wet = inLake(c.x, c.z), ov = c.v; if (mine) { const m = Math.min(1, Math.hypot(keys.x, keys.y)); st = keys.x; th = keys.y < -.5 && Math.abs(keys.x) < .75 ? -1 : m; }
    const top = c.speed * (wet ? .35 : 1) * (th < 0 ? .4 : 1), want = th * top; c.v += clamp(want - c.v, -(th ? 38 : 16) * dt, (c.k === 'rocket' ? 26 : 17) * dt); c.st += (st - c.st) * Math.min(1, 8 * dt); const air = c.y > groundAt(c.x, c.z, c.y) + .1; if (!air) c.h -= c.st * c.turn * clamp(c.v / 8, -1, 1) * dt * (c.v > 30 ? .8 : 1);
    c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; const py = c.y, g = groundAt(c.x, c.z, c.y); c.vy -= 24 * dt; c.y += c.vy * dt; if (c.y <= g) { if (c.vy < -7) { sfx('boing'); f.tiers?.forEach(t => { t.q.v -= 7; }); } c.vy = Math.max(0, g > py ? (g - py) / dt * .35 : 0); if (c.vy > 9) c.vy = 9; c.y = g; if (mine && keys.jump) { c.vy = 9.5; sfx('boing'); } }
    const hit = pushOut(c, f.r); if (hit > .12 && Math.abs(c.v) > 6) { sfx('hit'); shake = Math.min(.5, Math.abs(c.v) * .015); c.v *= -.35; c.roll.v += R(-5, 5); } else if (hit > .01) c.v *= 1 - 3 * dt;
    const roll = c.roll.to(c.st * c.v * .006, dt), pit = c.pitch.to(-(c.v - ov) / dt * .003 - c.vy * .01, dt); f.body.rotation.set(pit, 0, roll); c.def.wheels.forEach(w => { w.rotation.x += c.v * dt * 1.5; });
    f.tiers?.forEach((t, i) => { const w = t.s.to(roll * 3.2 + (i ? f.tiers[i - 1].s.x * .5 : 0), dt), q = t.q.to((c.v - ov) / dt * .004, dt); t.g.rotation.z = w * .55; t.g.position.x = -w * .35 * i; t.g.position.z = -.2 - q * i * .6; t.g.scale.set(1 + q * .3, 1 - q * .3, 1 + q * .3); });
    if (f.fire) { f.fire.visible = mine && th > 0; f.fire.scale.setScalar(R(.6, 1) * (.5 + c.v / 50)); }
    if (Math.abs(c.v) > 5) for (const e of [...aliens, ...people, ...cows, ballObj]) if (dist(e, c) < f.r + .7 && Math.abs(e.y - c.y) < 2.5 && !(e.down > .9) && (e.alien ? e.on : !e.p || e.p.g.visible)) { fling(e, Math.sin(c.h) * 2 + (e.x - c.x) * .4, Math.cos(c.h) * 2 + (e.z - c.z) * .4, 8 + Math.abs(c.v) * .28, 1.8); sfx('boing'); if (e.alien) beat(e, 'bump'); if (cows.includes(e)) sfx('moo'); }
  }
  f.g.position.set(c.x, c.y, c.z); f.g.rotation.y = c.h; if (mine && f.seat) wobble(me.p, dt, { sit: true, ax: c.roll.v * 9, az: c.pitch.v * 9 });
}

function bumpCars() { const l = Object.values(cars); for (const a of l) for (const b of l) if (a.k < b.k && !a.boss && !b.boss && Math.abs(a.y - b.y) < 3.5) { const d = dist(a, b) || .1, r = (a.def.r + b.def.r) * .95; if (d < r) { const fa = me.car === a ? .25 : me.car === b ? .75 : .5, x = (b.x - a.x) / d * (r - d), z = (b.z - a.z) / d * (r - d); a.x -= x * fa; a.z -= z * fa; b.x += x * (1 - fa); b.z += z * (1 - fa); pushOut(a, a.def.r); pushOut(b, b.def.r); for (const c of [a, b]) { if (Math.abs(c.v) > 8) { sfx('boing'); c.v *= .85; } c.roll.v += .4; } } } }

// ---------- Townspeople, cows, the football ----------
function personStep(p, dt) {
  if (!p.p.g.visible) return; const air = physics(p, dt); if (p.dance > 0) { p.dance -= dt; p.h += dt * 5; p.sp = 4; } else if (p.down > 0) { p.down -= dt; p.sp = 0; } else {
    const f = dist(p, me) < 9 && me.car && Math.abs(me.car.v) > 8; let tx = p.to[0] - p.x, tz = p.to[1] - p.z, l = Math.hypot(tx, tz) || 1; if (f) { tx = p.x - me.x; tz = p.z - me.z; l = Math.hypot(tx, tz) || 1; }
    if (l < 1 || (p.stuck = (p.stuck || 0) + dt) > 9) { p.stuck = 0; p.wait = R(1, 4); p.to = freeSpot(p.home[0], p.home[1], 1, 11); } p.wait -= dt; const go = f || p.wait < 0 ? 1 : 0; walk(p, tx / l * go, tz / l * go, f ? 6 : 2.6, dt, 6); }
  wobble(p.p, dt, { speed: p.sp * 1.4, ax: p.ax, az: p.az, air, down: p.down > 0 }); p.p.g.position.set(p.x, p.y, p.z); p.p.g.rotation.y = p.h;
}
function propStep(dt) {
  for (const c of cows) { if (c.lift) c.lift = false; else physics(c, dt, 1, .4); c.down = Math.max(0, c.down - dt); c.tip += ((c.down > 0 || c.y > .5 ? 1 : 0) - c.tip) * Math.min(1, 6 * dt); c.g.position.set(c.x, c.y, c.z); c.g.rotation.set(0, c.h, Math.sin(performance.now() / 150) * .35 * c.tip); if (!me.car && dist(c, me) < 1.6 && me.y < c.y + 2) { const d = dist(c, me) || 1; me.x += (me.x - c.x) / d * (1.6 - d); me.z += (me.z - c.z) / d * (1.6 - d); } }
  const b = ballObj; if (!b.lift) { const ox = b.x, oz = b.z; b.down = 1; b.slide = true; physics(b, dt, 1, .6); b.g.rotation.x += (b.z - oz); b.g.rotation.z -= (b.x - ox); } b.lift = false; b.g.position.set(b.x, b.y + 1, b.z); if (!me.car && dist(b, me) < 1.5 && Math.abs(b.y - me.y) < 2) fling(b, b.x - me.x, b.z - me.z, 7 + me.sp * 1.1, 1);
  const [sx, sz] = POS.stadium; if (Math.abs(b.x - sx) > 30.6 && Math.abs(b.x - sx) < 40 && Math.abs(b.z - sz) < 4.6 && b.y < 3) { say('GOAL!', '+10 coins', 2.5); coins(10); sfx('win'); puff(b.x, 3, b.z, '#ffd23f', 40, 12); Object.assign(b, { x: sx, z: sz, y: 6, vx: 0, vy: 0, vz: 0 }); } else if (Math.abs(b.x - sx) > 60 || Math.abs(b.z - sz) > 50) Object.assign(b, { x: sx, z: sz, y: 6, vx: 0, vz: 0 });
}
function missionStep(dt) {
  const m = M(); if (wait <= 0) if (mode === 'play' && sent !== epoch + ':' + S.count) m?.step?.(dt); timeStep(dt); waitStep(dt); if (mode !== 'play') return;
  for (const k in POS) if (!S.seen.includes(k) && me.y < 20 && Math.hypot(me.x - POS[k][0], me.z - POS[k][1]) < (k === 'pyramid' ? 24 : k === 'cows' ? 25 : 34) && msgT <= 0) { S.seen.push(k); say(PLACES[k].name, PLACES[k].fact, 4); coins(5); sfx('pick'); if (S.seen.length === Object.keys(PLACES).length) { coins(50); say('You found every landmark!', '+50 coins', 4); } }
}
function foeStep(dt) {
  for (const f of foes) {
    f.t += dt; if (!f.on) { if (f.fall > 0) { f.fall -= dt; f.vy = (f.vy || 0) - 20 * dt; f.y = Math.max(.5, f.y + f.vy * dt); f.g.rotation.z += 5 * dt; f.g.position.set(f.x, f.y, f.z); f.g.scale.setScalar(Math.max(.01, Math.min(1, f.fall))); if (Math.random() < .4) puff(f.x, f.y, f.z, '#8f96a8', 1, 2, 2, 0); if (f.fall <= 0) f.g.visible = false; } continue; }
    if (f.type === 'drone') { f.y = f.home + Math.sin(f.t * 1.6) * 1.1; f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = Math.atan2(me.x - f.x, me.z - f.z); }
    if (f.type === 'saucer') { f.a += f.w * dt; const x = clamp(f.cx + Math.sin(f.a) * f.rad, EDGE.x0 + 8, EDGE.x1 - 8), z = clamp(f.cz + Math.cos(f.a) * f.rad, EDGE.z0 + 8, EDGE.z1 - 8); f.x = x; f.z = z; f.y = f.alt + Math.sin(f.t) * 2; f.g.position.set(f.x, f.y, f.z); f.g.rotation.set(Math.sin(f.t * 2) * .12, f.t * 2, .14); const me = flyer(f); if (!net.guest && S.fight && me && (f.shot -= dt) < 0 && dist(f, me) < 75) { f.shot = R(4, 8); const T = dist(f, me) / 46, c = me.car, q = shoot('slime', f.x, f.y, f.z, (me.x + Math.sin(c.h) * c.v * T - f.x) / T, (me.y + 1.5 - f.y) / T, (me.z + Math.cos(c.h) * c.v * T - f.z) / T); q.nog = true; q.g.scale.setScalar(3); sfx('spit'); } }
  }
  if (mum) {
    mum.t += dt; mum.g.rotation.y += dt * .09; if (mum.out > 0) { mum.out -= dt; mum.y += dt * 5 * (6.5 - mum.out); mum.g.rotation.z = Math.sin(mum.out * 6) * .16; mum.g.scale.setScalar(clamp(mum.out / 3, .01, 1)); if (Math.random() < .5) party(mum.x + R(-24, 24), mum.y + R(-6, 8), mum.z + R(-24, 24)); if (Math.random() < .12) sfx('bang'); if (mum.out <= 0) mum.g.visible = false; } else mum.y = 60 + Math.sin(mum.t * .5) * 2;
    mum.g.position.set(mum.x, mum.y, mum.z); mum.g.updateMatrixWorld(true); wobble(mum.king, dt, { speed: 4, air: mum.out > 0 || Math.sin(mum.t) > .7 }); for (const f of foes) if (f.m) { f.m.getWorldPosition(want); f.x = want.x; f.y = want.y; f.z = want.z; f.m.scale.setScalar(1 + Math.sin(mum.t * 6) * .07); }
    const c = me.car; if (c && c.y > mum.y - 8 && c.y < mum.y + 9 && Math.hypot(c.x - mum.x, c.z - mum.z) < 27 && mum.out <= 0) c.y = Math.max(20, c.y - 40 * dt);
    const prey = flyer(mum); if (!net.guest && S.fight && prey && mum.out <= 0 && Math.random() < dt * .8 && dist(mum, prey) < 130) { const me = prey; const f = pick(foes.filter(q => q.on)); if (f) { const T = Math.max(.6, dist(f, me) / 48), c = me.car, q = shoot('slime', f.x, f.y - 4, f.z, (me.x + Math.sin(c.h) * c.v * T - f.x) / T, (me.y + 1.5 - f.y + 4) / T, (me.z + Math.cos(c.h) * c.v * T - f.z) / T); q.nog = true; q.g.scale.setScalar(3.5); sfx('spit'); } }
  }
}
// ---------- Traffic ----------
const pt = new THREE.Vector3(), tn = new THREE.Vector3();
function trafficStep(dt) {
  for (const t of traffic) {
    const sx = Math.sin(t.h), sz = Math.cos(t.h), blocked = o => { const x = o.x - t.x, z = o.z - t.z, f = x * sx + z * sz; return f > 0 && f < 11 && Math.abs(x * sz - z * sx) < 2.6 && Math.abs(o.y) < 3; }; t.pass = Math.max(0, (t.pass || 0) - dt);
    const stop = !t.pass && ((!me.car && blocked(me)) || Object.values(cars).some(blocked) || traffic.some(o => o !== t && blocked(o)) || people.some(p => p.p.g.visible && blocked(p))); if (stop) { if ((t.stuck += dt) > 4) { t.stuck = 0; t.pass = 3; if (dist(t, me) < 40) sfx('honk'); } } else t.stuck = 0;
    t.v += clamp((stop ? 0 : 9) - t.v, -30 * dt, 6 * dt); t.u = (t.u + t.v * dt / t.len) % 1; t.curve.getPointAt(t.u, pt); t.curve.getTangentAt(t.u, tn); t.x = pt.x; t.z = pt.z; t.h = Math.atan2(tn.x, tn.z); t.g.position.set(t.x, .14, t.z); t.g.rotation.y = t.h; t.g.visible = dist(t, me) < 260;
    const c = me.car, r = c ? c.def.r + 1.7 : 2, o = c || me, d = dist(t, o); if (d < r && o.y < 2.4) { o.x += (o.x - t.x) / (d || 1) * (r - d); o.z += (o.z - t.z) / (d || 1) * (r - d); if (c && Math.abs(c.v) > 8) { c.v *= -.3; c.roll.v += 3; sfx('hit'); sfx('honk'); shake = .2; } else if (!c && t.v > 5) flopMe(me.x - t.x, me.z - t.z, 9); }
  }
}

// ---------- Sound: made by the phone itself ----------
let ac, out, noiseBuf, eng, engG;
function audioOn() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; eng = ac.createOscillator(); eng.type = 'sawtooth'; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; engG = ac.createGain(); engG.gain.value = 0; eng.connect(f).connect(engG).connect(out); eng.start(); } if (ac.state !== 'running') ac.resume(); out.gain.value = S.sound ? 1 : 0; } catch {} }
function tone(a, b, len, type = 'square', vol = .08, wait = 0) { const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); return o; }
function hiss(a, b, len, vol = .2) { const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len); }
function fartNoise() { const len = R(.7, 1.3), t = ac.currentTime, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(R(85, 125), t); o.frequency.linearRampToValueAtTime(R(45, 70), t + len * .7); o.frequency.linearRampToValueAtTime(R(110, 170), t + len); l.frequency.setValueAtTime(R(24, 34), t); l.frequency.linearRampToValueAtTime(13, t + len); l.type = 'square'; lg.gain.value = 26; l.connect(lg).connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 5; g.gain.setValueAtTime(.34, t); g.gain.setValueAtTime(.3, t + len * .85); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(f).connect(g).connect(out); o.start(t); l.start(t); o.stop(t + len); l.stop(t + len); }
const SFX = { fart: fartNoise, jelly: () => tone(170, 420, .16, 'sine', .22), splat: () => { hiss(1500, 180, .28, .3); tone(240, 60, .22, 'sine', .2); }, boing: () => { tone(170, 520, .12, 'triangle', .14); tone(480, 210, .2, 'triangle', .1, .11); }, bubble: () => tone(400, 1100, .18, 'sine', .14), pop: () => tone(900, 300, .09, 'sine', .2), swish: () => hiss(900, 3500, .2, .1), hit: () => { hiss(700, 90, .25, .3); tone(130, 45, .2, 'square', .1); }, honk: () => { tone(294, 290, .4, 'sawtooth', .09); tone(370, 366, .4, 'sawtooth', .09); }, laser: () => tone(1500, 260, .13, 'sawtooth', .05), spit: () => tone(500, 200, .14, 'sine', .1), squeal: () => { tone(700, 1500, .12, 'triangle', .1); tone(1500, 400, .25, 'triangle', .1, .12); }, bang: () => { hiss(1100, 60, .55, .4); tone(120, 34, .45, 'sine', .3); }, mega: () => { tone(R(880, 960), 300, .13, 'sawtooth', .045); tone(110, 88, .13, 'square', .05); }, quack: () => { tone(620, 380, .09, 'sawtooth', .09); tone(560, 330, .1, 'sawtooth', .09, .13); }, disco: () => [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => { tone(110, 60, .1, 'sine', .25, i * .24); tone([440, 523, 659, 784][i % 4], [440, 523, 659, 784][i % 4], .1, 'square', .05, i * .24 + .12); }), moo: () => tone(190, 120, .7, 'sawtooth', .07), beam: () => tone(R(500, 700), R(800, 1000), .15, 'sine', .04), pick: () => { tone(660, 660, .08); tone(990, 990, .15, 'square', .08, .08); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 3 ? .5 : .14, 'square', .08, i * .13)) };
const played = {}; function sfx(k) { if (!ac || !S.sound || (played[k] || 0) > ac.currentTime - .06) return; played[k] = ac.currentTime; SFX[k]?.(); }

// ---------- Screen ----------
let mode = 'load', msgT = 0;
function say(a, b, t) { if (t < 1.2 && msgT > 1.2) return; $('msg').textContent = a; $('sub').textContent = b; msgT = t; }
function show(id) { for (const k of ['menu', 'paused', 'won', 'talk']) $(k).hidden = k !== id; $('chapter').hidden = $('arms').hidden = true; $('title').hidden = id !== 'menu'; $('hud').hidden = !!id; if (id) release(); }
function release() { Object.assign(keys, { x: 0, y: 0, fire: false, jump: false }); held.clear(); stick = look = null; knob(); document.querySelectorAll('.pb').forEach(b => b.classList.remove('down')); }
function buttons() { const v = closest(); $('bE').hidden = !v && !me.car && !me.ride; $('bE').textContent = me.car ? 'Get out' : me.ride ? 'Get down' : v?.by ? 'Climb on' : 'Get in'; $('bW').hidden = !!me.car; const w = WEAPONS[S.weapon]; $('bW').textContent = w.name; $('bW').style.background = w.colour; $('bF').textContent = me.car ? me.car.fire : 'FIRE'; $('bF').style.fontSize = me.car?.def.jet ? '19px' : ''; $('bF').style.background = me.car ? COLOURS.jellyCake : w.colour; $('bJ').textContent = me.car?.k === 'ufo' || me.car?.def.jet ? 'UP' : 'JUMP'; }
function drawMenu() {
  $('title').textContent = document.title = GAME_NAME; const sw = (id, list, k) => $(id).replaceChildren(...list.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.style.background = c; b.setAttribute('aria-label', `${k} ${i + 1}`); b.setAttribute('aria-pressed', S[k] === i); b.onclick = () => { S[k] = i; changed(); }; return b; })); sw('skins', SKINS, 'skin'); sw('shirts', SHIRTS, 'shirt');
  $('hats').replaceChildren(...HATS.map(h => { const b = document.createElement('button'), own = S.hats.includes(h.id); b.type = 'button'; b.className = 'hat'; b.textContent = own ? h.name : `${h.name}: ${h.cost} coins`; b.setAttribute('aria-pressed', S.hat === h.id); b.disabled = !own && S.coins < h.cost; if (b.disabled) b.style.opacity = .5; b.onclick = () => { if (!own) { S.hats.push(h.id); coins(-h.cost); } S.hat = h.id; changed(); }; return b; })); $('fight').checked = S.fight;
}
function changed() { save(); dress(); drawMenu(); audioOn(); sfx('boing'); me.p.tx.v = 6; me.p.tz.v = 5; }
const menu = () => { mode = 'menu'; drawMenu(); together(); show('menu'); }, play = () => { audioOn(); mode = 'play'; show(null); coins(0); goal(); buttons(); snap = true; if (net.guest && !guestIn) { mode = 'menu'; show('menu'); return; } if (!begun) { camYaw = me.h; begin(); } awake(); }, pause = () => { if (mode === 'play') { mode = 'pause'; replays(); show('paused'); } }, resume = () => { audioOn(); mode = 'play'; show(null); };
$('play').onclick = play; $('resume').onclick = $('carry').onclick = resume; $('pau').onclick = pause; $('quit').onclick = menu; $('leave').onclick = () => { leave(); menu(); }; $('next').onclick = nextLine; $('skip').onclick = () => { lines = []; nextLine(); };
function replays() { $('leave').hidden = !net.on; $('pcode').textContent = net.on ? `Game code: ${net.code}. Players: ${mates.size + 1}` : ''; if (net.guest) { $('replay').textContent = 'Only the person who started the game can pick a mission.'; return; } $('replay').replaceChildren(...MISSIONS.map((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${i + 1}. ${m.name}` + (i < S.best ? ' (done)' : i === S.best ? ' (next)' : ' (locked)'); b.disabled = i > S.best; b.onclick = () => { S.mission = i; begin(); }; return b; })); }
$('fight').onchange = e => { S.fight = e.target.checked; save(); };
const label = () => { $('snd').textContent = S.sound ? 'Sound on' : 'Sound off'; }; $('snd').onclick = () => { S.sound = !S.sound; save(); audioOn(); label(); }; label();
const nextWeapon = () => { S.weapon = S.arms[(S.arms.indexOf(S.weapon) + 1) % S.arms.length]; cool = .2; save(); buttons(); sfx('pop'); };
function openArms() { const a = $('arms'); if (!a.hidden) { a.hidden = true; return; } a.replaceChildren(...Object.entries(WEAPONS).map(([k, w]) => { const b = document.createElement('button'), own = S.arms.includes(k); b.type = 'button'; b.style.background = w.colour; b.textContent = own ? w.name : 'Win it in a mission'; b.disabled = !own; b.setAttribute('aria-pressed', k === S.weapon); b.addEventListener('pointerdown', e => { e.preventDefault(); S.weapon = k; cool = .25; a.hidden = true; save(); buttons(); sfx('pop'); }); return b; })); a.hidden = false; sfx('pop'); }
$('bE').addEventListener('pointerdown', e => { e.preventDefault(); getIn(); $('arms').hidden = true; }); $('bW').addEventListener('pointerdown', e => { e.preventDefault(); openArms(); });
for (const [id, k] of [['bF', 'fire'], ['bJ', 'jump']]) { const b = $(id), set = v => e => { e.preventDefault(); keys[k] = v; b.classList.toggle('down', v); if (v) { audioOn(); try { b.setPointerCapture(e.pointerId); } catch {} } }; b.addEventListener('pointerdown', set(true)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, set(false)); }
// left half of the screen moves you, right half looks around
let stick = null, look = null; const held = new Set(), cv = $('cv'), knob = () => { $('knob').style.transform = `translate(${keys.x * 42}px,${-keys.y * 42}px)`; };
cv.addEventListener('pointerdown', e => { if (mode !== 'play') return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {} if (e.clientX < innerWidth * .5 && !stick && e.pointerType !== 'mouse') { const r = $('stick').getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2, on = Math.hypot(e.clientX - cx, e.clientY - cy) < 90; stick = { id: e.pointerId, x: on ? cx : e.clientX, y: on ? cy : e.clientY }; moveStick(e); } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
function moveStick(e) { const dx = (e.clientX - stick.x) / 52, dy = (stick.y - e.clientY) / 52, m = Math.max(1, Math.hypot(dx, dy)), d = Math.hypot(dx, dy) < .15; keys.x = d ? 0 : dx / m; keys.y = d ? 0 : dy / m; knob(); }
cv.addEventListener('pointermove', e => { if (stick?.id === e.pointerId) moveStick(e); else if (look?.id === e.pointerId) { camYaw -= (e.clientX - look.x) * .007; camPitch = clamp(camPitch + (e.clientY - look.y) * .005, -.05, 1.1); look.x = e.clientX; look.y = e.clientY; lookT = 1.6; } });
const up = e => { if (stick?.id === e.pointerId) { stick = null; keys.x = keys.y = 0; knob(); } if (look?.id === e.pointerId) look = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const typed = () => { const h = c => held.has(c) ? 1 : 0; keys.x = clamp(h('KeyD') + h('ArrowRight') - h('KeyA') - h('ArrowLeft'), -1, 1); keys.y = clamp(h('KeyW') + h('ArrowUp') - h('KeyS') - h('ArrowDown'), -1, 1); keys.fire = !!h('KeyF'); keys.jump = !!h('Space'); knob(); };
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'KeyP' || e.code === 'Escape') return mode === 'play' ? pause() : mode === 'pause' ? resume() : 0; if (mode === 'talk' && /Space|Enter/.test(e.code)) { e.preventDefault(); return nextLine(); } if (mode !== 'play') return; if (e.code === 'KeyE') getIn(); else if (e.code === 'KeyQ') nextWeapon(); else { held.add(e.code); typed(); if (/Arrow|Space/.test(e.code)) e.preventDefault(); } }); addEventListener('keyup', e => { if (held.delete(e.code)) typed(); });
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend(); } });

// little map, north at the top
const mx = $('map').getContext('2d'), MS = Math.min(256 / (EDGE.x1 - EDGE.x0), 192 / (EDGE.z1 - EDGE.z0)), mp = (x, z) => [128 + (x - (EDGE.x0 + EDGE.x1) / 2) * MS, 96 + (z - (EDGE.z0 + EDGE.z1) / 2) * MS]; let mapBg;
function drawMap(t) {
  if (!mapBg) { mapBg = document.createElement('canvas'); mapBg.width = 256; mapBg.height = 192; const g = mapBg.getContext('2d'); g.fillStyle = COLOURS.grass; g.fillRect(0, 0, 256, 192); g.strokeStyle = COLOURS.road; g.lineWidth = 6; for (const x of ROADS.v) { g.beginPath(); g.moveTo(...mp(x, ROADS.z0)); g.lineTo(...mp(x, ROADS.z1)); g.stroke(); } for (const z of ROADS.h) { g.beginPath(); g.moveTo(...mp(ROADS.x0, z)); g.lineTo(...mp(ROADS.hx1[ROADS.h.indexOf(z)], z)); g.stroke(); } g.fillStyle = '#8b90a0'; g.fillRect(...mp(346, -115), 20 * MS, 230 * MS); g.strokeStyle = COLOURS.water; g.lineWidth = 3; g.beginPath(); g.moveTo(...mp(CANAL.x, EDGE.z0)); g.lineTo(...mp(CANAL.x, EDGE.z1)); g.stroke(); g.fillStyle = COLOURS.water; g.beginPath(); g.ellipse(...mp(LAKE.x, LAKE.z), LAKE.rx * MS, LAKE.rz * MS, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; for (const k in POS) { const [x, y] = mp(...POS[k]); g.fillRect(x - 7, y - 5, 14, 10); } }
  mx.drawImage(mapBg, 0, 0); const dot = (o, c, r) => { mx.beginPath(); mx.arc(...mp(o.x, o.z), r, 0, 7); mx.fillStyle = c; mx.fill(); }; for (const a of aliens) if (a.on) dot(a, '#0d6b12', 3.5); for (const [k, c] of [['bus', COLOURS.bus], ['cake', '#ff8fa0'], ['rocket', COLOURS.rocket], ['ufo', '#b6ff5c']]) dot(cars[k], c, 6); dot(cars.jet, '#e9eef5', 6); dot(cars.jet2, '#39405a', 6); dot(cars.jet3, '#ffc21f', 6); for (const q of mates.values()) dot(q, SHIRTS[q.look[1]], 8); for (const f of foes) if (f.on) dot(f, '#d92bff', 5);
  if (t) { mx.strokeStyle = '#ffd23f'; mx.lineWidth = 5; mx.beginPath(); mx.arc(...mp(t.x, t.z), 10, 0, 7); mx.stroke(); } const [x, y] = mp(me.x, me.z), h = me.car ? me.car.h : me.h; mx.save(); mx.translate(x, y); mx.rotate(-h + Math.PI); mx.beginPath(); mx.moveTo(0, -12); mx.lineTo(8, 9); mx.lineTo(-8, 9); mx.closePath(); mx.fillStyle = '#fff'; mx.strokeStyle = '#1f2540'; mx.lineWidth = 4; mx.stroke(); mx.fill(); mx.restore();
}

// ---------- Main loop ----------
let snap = true, orbit = 0, look3 = new THREE.Vector3(), want = new THREE.Vector3(), aim3 = new THREE.Vector3(), glow, sky, water, tuft;
function moveCam(dt) {
  const tall = innerWidth < innerHeight; if (mode === 'menu') { orbit += dt * .4; const a = me.h + Math.sin(orbit) * .6, d = 5.6; cam.position.set(me.x + Math.sin(a) * d, me.y + 2, me.z + Math.cos(a) * d); look3.set(me.x, me.y + (tall ? -.15 : 1.1), me.z); if (!tall) { look3.x += Math.cos(a) * 1.7; look3.z -= Math.sin(a) * 1.7; } cam.lookAt(look3); snap = true; return; }
  if (mode === 'talk') { const f = M()?.at() || me, big = f.type === 'pod' || f.type === 'core' || f.type === 'saucer', d = big ? 62 : 15; orbit += dt * .12; const e = { x: (mum && big ? mum.x : f.x) - Math.cos(orbit * .7) * d, y: (f.y || 0) + (big ? -6 : 7), z: (mum && big ? mum.z : f.z) + Math.sin(orbit * .7 + .8) * d }, q = { ...e, y: Math.max(0, e.y) }; if (pushOut(q, 1) > .01) e.y = 30; cam.position.set(e.x, Math.max(3, e.y), e.z); cam.lookAt(mum && big ? mum.x : f.x, (f.y || 0) + (tall ? -1.5 : -.5) + 1, mum && big ? mum.z : f.z); snap = true; return; }
  const c = me.car; if (c && c.k !== 'ufo' && lookT <= 0) camYaw += wrap(c.h - camYaw) * Math.min(1, 4 * dt); const d = (c ? { bus: 13, cake: 11.5, rocket: 14, ufo: 15, jet: 18, jet2: 18, jet3: 18 }[c.k] : 7.2) * (tall ? 1.12 : 1), p = camPitch + (c ? .06 : 0), hh = c ? 3 : 1.9, cp = Math.cos(p);
  aim3.set(me.x + Math.sin(camYaw) * 1.5, me.y + hh, me.z + Math.cos(camYaw) * 1.5); let k = 1; for (let i = 1; i <= 10; i++) { const q = i / 10, e = { x: me.x - Math.sin(camYaw) * cp * d * q, y: me.y + hh + Math.sin(p) * d * q + .6, z: me.z - Math.cos(camYaw) * cp * d * q }; if (pushOut(e, .5) > .05) { k = Math.max(.22, (i - 1) / 10); break; } }
  want.set(me.x - Math.sin(camYaw) * cp * d * k, me.y + hh + Math.sin(p) * d * k + (1 - k) * 1.5, me.z - Math.cos(camYaw) * cp * d * k); want.y = Math.max(want.y, groundAt(want.x, want.z, 3) + .7); const f = snap ? 1 : 1 - Math.exp(-13 * dt); snap = false; cam.position.lerp(want, f); look3.lerp(aim3, f); cam.lookAt(look3); if (shake > 0) { shake -= dt; cam.position.x += R(-1, 1) * shake * .7; cam.position.y += R(-1, 1) * shake * .7; }
}
function step(dt) {
  const world = net.on && begun; if (mode === 'menu' && !world) { wobble(me.p, dt, { speed: 0, ax: Math.sin(orbit * 7) * 9 }); me.p.g.position.set(me.x, me.y, me.z); me.p.g.rotation.y = me.h; for (const k in me.held) me.held[k].visible = false; for (const v of Object.values(cars)) if (!v.boss && v !== me.car) carStep(v, dt); for (const c of cows) c.g.position.set(c.x, c.y, c.z); return; }
  if (mode !== 'play' && !world) return; lookT -= dt; for (const q of mates.values()) mateStep(q, dt); if (me.ride && !me.ride.by) getIn(); for (const k in cars) carStep(cars[k], dt); bumpCars(); if (me.car) { me.x = me.car.x; me.y = me.car.y; me.z = me.car.z; me.sp = Math.abs(me.car.v); me.down = 0; } else if (me.ride) rideStep(dt); else walkMe(dt);
  fire(dt); for (const a of aliens) alienStep(a, dt); for (const p of people) personStep(p, dt); propStep(dt); foeStep(dt); trafficStep(dt); for (const s of [...shots]) shotStep(s, dt); for (let i = shots.length - 1; i >= 0; i--) if (shots[i].dead) shots.splice(i, 1); missionStep(dt); talkStep(dt);
}
function markers(t) {
  const m = M(), pz = wait > 0 ? null : m?.pad?.(), n = performance.now() / 1000, on = mode === 'play' && !!t; arrow.visible = on && dist(t, me) > 9; pad.visible = mode === 'play' && !!pz; if (pz) pad.position.set(pz.x, 4.5, pz.z); ring.visible = on && m?.kind === 'rings' && inCar('rocket'); if (!on) return;
  arrow.position.set(me.x, me.y + (me.car ? me.car.def.h + 1.8 : 3.6) + Math.sin(n * 5) * .2, me.z); arrow.rotation.order = 'YXZ'; arrow.rotation.set(-Math.atan2((t.foe ? mid(t) : 0) - me.y, Math.max(8, dist(t, me))) * (t.foe ? 1 : 0), Math.atan2(t.x - me.x, t.z - me.z), 0); arrow.scale.setScalar(me.car ? 1.6 : .8); if (ring.visible) { ring.position.set(t.x, 4.2, t.z); ring.rotation.y = n; }
}
let grassT = 0, last = 0, acc = 0, tick = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000 || 0, dt = Math.min(raw, .1); last = now; acc += dt; while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; }
  for (let i = 0; i < BITS; i++) { const b = bits[i]; if (b.t > 0) { b.t -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y = Math.max(.1, b.y + b.vy * dt); b.z += b.vz * dt; O.position.set(b.x, b.y, b.z); O.scale.setScalar(Math.max(0, b.s * Math.min(1, b.t * 3))); } else O.scale.setScalar(0); O.updateMatrix(); bitMesh.setMatrixAt(i, O.matrix); } bitMesh.instanceMatrix.needsUpdate = true;
  moveCam(dt); sun.position.set(me.x - 26, 52, me.z + 24); sun.target.position.set(me.x, 0, me.z); glow.material.opacity = .4 + Math.sin(now / 600) * .2; if (msgT > 0 && (msgT -= dt) <= 0) $('msg').textContent = $('sub').textContent = '';
  let t = wait > 0 ? null : M()?.at(); if (me.ride || (t && t.by && helper(M()) && dist(t, me) < 14)) t = null; markers(t); showWay(mode === 'play' ? t : null, now, dt); sky.position.copy(cam.position); water.offset.set(now / 60000, Math.sin(now / 4000) * .02); if (++grassT % 20 === 0) for (const g of tuft) g.visible = Math.hypot(g.boundingSphere.center.x - me.x, g.boundingSphere.center.z - me.z) < 125; if (mode === 'play' && ++tick % 6 === 0) { goal(); buttons(); drawMap(t); } for (const l of [people, aliens]) for (const p of l) p.p.torso.visible = p.p.legs[0].visible = p.p.legs[1].visible = dist(p, me) < 130;
  if (engG) { const c = me.car; engG.gain.setTargetAtTime(mode === 'play' && c ? .05 : 0, ac.currentTime, .1); if (c) eng.frequency.setTargetAtTime((c.k === 'ufo' ? 140 : c.def.jet ? 75 : 42) + Math.abs(c.v) * 3, ac.currentTime, .08); }
  renderer.render(scene, cam); if (mode === 'play' && raw < .25) { slow += raw; if (++frames === 90) { if (slow / 90 > .025 && ratio > 1) { ratio = Math.max(1, ratio - .5); resize(); } else if (slow / 90 > .028) sun.castShadow = false; slow = frames = 0; } }
}
(async () => {
  try {
    const L = new GLTFLoader(), load = async n => { const { kit, data } = MODELS[n], g = (await L.parseAsync(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, `./models/${kit}/`)).scene; g.traverse(o => { if (o.isMesh) o.material = new THREE.MeshLambertMaterial({ map: o.material.map, color: o.material.color }); }); models[n] = g; };
    await Promise.all([...Object.keys(MODELS).map(load), Promise.race([document.fonts?.load('40px "Lilita One"').catch(() => {}), new Promise(r => setTimeout(r, 2500))])]);
    ({ glow, sky, water, tuft } = buildWorld(scene, models)); cast(); menu(); $('load').hidden = true; requestAnimationFrame(frame);
  } catch (e) { $('load').textContent = 'The game could not load: ' + e.message + '. Try reloading.'; throw e; }
})();
// used by the automatic test only
// ---------- Playing together ----------
const mates = new Map(); let guestIn = false, sendT = 0, worldT = 0, slowT = 0, heard = 0;
const tidy = (...l) => l.map(v => Math.round((v || 0) * 100) / 100), num = v => typeof v === 'number' && isFinite(v) ? clamp(v, -2000, 2000) : 0, idx = (l, i) => Number.isInteger(i) ? l[i] : undefined;
const everyone = () => [me, ...[...mates.values()].filter(q => q.quiet < 4)], nearest = o => mates.size ? near2(everyone(), o) : me, near2 = (l, o) => l.reduce((b, q) => !b || dist(q, o) < dist(b, o) ? q : b, null), flyer = o => near2(everyone().filter(q => q.car?.def.jet), o);
function addMate(id) { if (mates.has(id)) return mates.get(id); const q = thing(me.x, me.z, { id, look: [0, 0, 'none'], quiet: 0, to: null, gun: 'jelly' }); dress(q, q.look); q.p.g.visible = false; mates.set(id, q); say('A friend has joined!', '', 2.5); sfx('win'); together(); return q; }
function dropMate(id) { const q = mates.get(id); if (!q) return; for (const c of Object.values(cars)) if (c.by === id) { c.by = null; still(c); } q.p.g.removeFromParent(); dispose(q.p.g); if (q.zap) scene.remove(q.zap); mates.delete(id); say('A friend has left', '', 2); together(); }
const still = c => { if (c.def.beam) c.def.beam.visible = false; if (c.def.fire) c.def.fire.visible = false; c.go = null; };
// what you send, about 14 times a second
function talkStep(dt) {
  if (!net.on) return; heard += dt; for (const s of shots) if (!s.sent) { s.sent = true; if (!s.ghost && (s.k !== 'slime' || net.host)) tell('shot', s.k, ...tidy(s.x, s.y, s.z, s.vx, s.vy, s.vz), s.nog ? 1 : 0, tidy(s.g.scale.x)[0]); }
  if (net.guest && heard > 5 && guestIn) say('Waiting for your friend\'s phone', 'They need to keep the game open', 1.5);
  if (net.guest && heard > 20) { stop(); hear(0, 'ended', []); return; }
  if ((sendT -= dt) > 0) return; sendT = .07; const c = me.car;
  tell('me', [S.skin, S.shirt, S.hat], ...tidy(me.x, me.y, me.z, me.h, me.sp, me.down), S.weapon, me.ride ? me.ride.k : '', c ? [c.k, ...tidy(c.x, c.y, c.z, c.h, c.v, c.st, c.vx, c.vy, c.vz), keys.fire ? 1 : 0, ...(mega.visible ? tidy(aimAt.x, aimAt.y, aimAt.z) : [])] : 0);
  if (!net.host || !begun) return; const m = M(), b = [epoch, S.mission, S.count, tidy(clock)[0], wait > 0 ? 1 : 0, aliens.map(a => [a.n || 0, a.on ? 1 : 0, ...tidy(a.x, a.y, a.z, a.h, a.sp, a.dance), a.down > 0 ? 1 : 0]), [cars.ufo.boss ? 1 : 0, ...tidy(cars.ufo.hp, cars.ufo.x, cars.ufo.y, cars.ufo.z)], foes.map(f => [f.on ? 1 : 0, f.locked ? 1 : 0, ...tidy(f.hp, f.x, f.y, f.z)]), mum ? tidy(mum.t, mum.g.rotation.y) : 0];
  tell('world', ...b); if (--slowT <= 0) { slowT = 14; tell('slow', Object.values(cars).filter(c => !c.by && c !== me.car && !c.boss).map(c => [c.k, ...tidy(c.x, c.y, c.z, c.h, c.v)]), traffic.map(t => Math.round(t.u * 1e4) / 1e4), S.arms, S.fight ? 1 : 0); }
}
// what you hear
function hear(id, what, a) {
  if (what === 'join') { addMate(id); if (begun) slowT = 0; return; } if (what === 'left') return dropMate(num(a[0])); if (what === 'ended') { home(); say('That game has finished', 'You are back in your own town', 4); return; }
  if (what === 'me') return mateSays(mates.get(id) || addMate(id), a);
  if (what === 'shot') { const [k, x, y, z, vx, vy, vz, nog, size] = a; if (!Object.hasOwn(shotLook, k) || shots.length > 90 || !begun) return; const q = shoot(k, num(x), num(y), num(z), num(vx), num(vy), num(vz)); Object.assign(q, { ghost: true, nog: !!nog, from: k === 'slime' ? null : mates.get(id) }); q.g.scale.setScalar(clamp(num(size) || 1, .3, 4)); return; }
  if (what === 'fling') { const o = [...cows, ballObj][a[0]]; if (o) { [o.x, o.y, o.z, o.vx, o.vy, o.vz] = a.slice(1, 7).map(num); o.down = 1; } return; }
  if (net.host) {                                           // a guest tells the host what they did
    const al = idx(aliens, a[0]);
    if (what === 'hit' && al?.on && al.n === a[5]) { [al.vx, al.vy, al.vz] = a.slice(2, 5).map(num); beat(al, String(a[1]), true); }
    if (what === 'dance' && al?.on && al.n === a[1]) al.dance = 2.2;
    if (what === 'hurt' && a[2] === epoch) { const f = a[0] === -1 ? cars.ufo : idx(foes, a[0]); if (f) hurt(f, clamp(num(a[1]), 0, 3)); }
    if (what === 'score' && a[2] === epoch && a[1] === S.count && !ALL.includes(a[0])) score(a[0]); return;
  }
  if (id !== 0) return; heard = 0;
  if (what === 'world') hearWorld(a);
  if (what === 'slow' && begun) { for (const [k, ...v] of a[0]) { const c = Object.hasOwn(cars, k) && cars[k]; if (!c || c.by || c === me.car) continue; const [x, y, z, h, sp] = v.map(num); if (Math.hypot(c.x - x, c.z - z) > 1.5 || Math.abs(c.y - y) > 3) Object.assign(c, { x, y, z, h, v: sp }); } traffic.forEach((t, i) => { const d = wrap((num(a[1][i]) - t.u) * 6.2832) / 6.2832; if (Math.abs(d) * t.len > 4) t.u = num(a[1][i]); }); S.arms = Object.keys(WEAPONS).filter(k => own.arms.includes(k) || a[2].includes(k)); S.fight = !!a[3]; }
  if (what === 'beat') { const q = idx(aliens, a[0]); if (q?.on && q.n === a[5]) { [q.vx, q.vy, q.vz] = a.slice(2, 5).map(num); q.mask = 1; beat(q, String(a[1]), true); } }
  if (what === 'done' && M()) missionDone(M()); if (what === 'late') late();
}
function hearWorld([e, m, count, time, waiting, al, u, fo, mo]) {
  if (!guestIn) { guestIn = true; begun = true; epoch = -1; if (me.car || me.ride) getIn(); const h = mates.get(0); if (h) [me.x, me.z] = freeSpot(h.x, h.z, 3, 8); me.y = groundAt(me.x, me.z, 50); awake(); }
  if (e !== epoch) { epoch = num(e); S.mission = clamp(num(m) | 0, 0, MISSIONS.length); if (S.mission >= MISSIONS.length) { begin(); mode = 'play'; show(null); buttons(); say('Hero of Milton Keynes!', 'The cows are safe. Now cause some chaos!', 5); } else begin(); }
  if (S.count !== count && !waiting) { S.count = num(count); sent = ''; } clock = num(time); wait = waiting ? 1 : 0;
  al.forEach((v, i) => { const a = aliens[i]; if (!a) return; const [n, on, x, y, z, h, sp, dance, down] = v.map(num); if (n !== a.n) { a.n = n; a.mask = 0; if (on) { Object.assign(a, { x, y, z, h, out: 0, down: 0 }); fresh(a); } a.on = !!on; } else if (a.on && !on && !(a.mask > 0)) { a.on = false; a.out = -1; a.p.g.visible = false; } a.go = [x, y, z, h, sp, dance, down]; });
  const c = cars.ufo; if (c.boss && !u[0]) { c.boss = false; c.vy = 0; c.pilot.g.visible = false; S.ufo = true; party(c.x, c.y, c.z); } if (!c.boss && u[0]) { c.boss = true; c.pilot.g.visible = true; if (me.car === c) getIn(); } if (c.boss) { c.hp = num(u[1]); c.to = u.slice(2).map(num); }
  fo.forEach((v, i) => { const f = foes[i]; if (!f) return; if (f.on && !v[0]) downFoe(f); f.locked = !!v[1]; f.hp = num(v[2]); if (f.type === 'saucer') { const p = Math.atan2(num(v[3]) - f.cx, num(v[5]) - f.cz); f.a += wrap(p - f.a) * .3; } }); if (mum && mo) { if (Math.abs(mum.t - mo[0]) > .4) mum.t = num(mo[0]); mum.g.rotation.y += wrap(num(mo[1]) - mum.g.rotation.y) * .2; }
}
function alienFollow(a, dt) {
  a.mask = Math.max(0, (a.mask || 0) - dt); if (!a.go) return; const [x, y, z, h, sp, dance, down] = a.go, q = Math.min(1, 9 * dt), far = Math.hypot(x - a.x, z - a.z) > 12; a.x += (x - a.x) * (far ? 1 : q); a.y += (y - a.y) * (far ? 1 : q); a.z += (z - a.z) * (far ? 1 : q); a.h = dance > 0 ? a.h + dt * 6 : a.h + wrap(h - a.h) * q; a.sp = sp; a.dance = dance;
  wobble(a.p, dt, { speed: dance > 0 ? 5 : sp * 1.6, air: y > groundAt(x, z, y) + .2, down: !!down }); a.p.g.position.set(a.x, a.y, a.z); a.p.g.rotation.y = a.h;
}
function mateSays(q, [look, x, y, z, h, sp, down, gun, ride, c]) {
  q.quiet = 0; const l = [clamp(num(look?.[0]) | 0, 0, SKINS.length - 1), clamp(num(look?.[1]) | 0, 0, SHIRTS.length - 1), HATS.some(t => t.id === look?.[2]) ? look[2] : 'none']; if (l.join() !== q.look.join()) { q.look = l; dress(q, l); }
  const first = !q.to; q.to = [x, y, z, h].map(num); if (first) [q.x, q.y, q.z, q.h] = q.to; q.sp = num(sp); q.down = num(down); q.gun = Object.hasOwn(WEAPONS, gun) ? gun : 'jelly'; q.ride = Object.hasOwn(cars, ride) ? cars[ride] : null;
  const v = Array.isArray(c) && Object.hasOwn(cars, c[0]) ? cars[c[0]] : null; if (v && me.car === v && q.id < net.id) getIn(); const mine = v && me.car === v;      // two people jumped in at once: the first player keeps it
  if (q.car && q.car !== v) { if (q.car.by === q.id) { q.car.by = null; still(q.car); } q.car = null; seat(q); } if (v && !mine) { if (q.car !== v) { q.car = v; v.by = q.id; v.go = null; seat(q); } v.by = q.id; const n = c.slice(1).map(num); if (!v.go) [v.x, v.y, v.z, v.h] = n; v.go = n; }
}
function carFollow(c, dt) {                                   // a vehicle that a friend is driving
  const f = c.def, g = c.go; if (g) { const jet = f.jet || c.k === 'ufo', k = Math.min(1, 9 * dt); g[3] -= g[5] * c.turn * dt * (c.k === 'ufo' ? 0 : clamp(g[4] / 14, -1, 1)); if (c.k === 'ufo') { g[0] += g[6] * dt; g[2] += g[8] * dt; } else { g[0] += Math.sin(g[3]) * g[4] * dt; g[2] += Math.cos(g[3]) * g[4] * dt; } if (jet) g[1] += g[7] * dt; c.x += (g[0] - c.x) * k; c.y += (g[1] - c.y) * k; c.z += (g[2] - c.z) * k; c.h += wrap(g[3] - c.h) * k; c.v = g[4]; c.st = g[5]; c.vx = g[6]; c.vz = g[8]; c.vy = g[7]; }
  const high = f.jet && c.y > 3; f.body.rotation.set(c.pitch.to(f.jet ? -c.vy * .022 : 0, dt), 0, c.roll.to(f.jet ? c.st * (high ? .75 : .06) : c.st * c.v * .006, dt)); f.wheels.forEach(w => { w.rotation.x += c.v * dt * 1.5; }); if (f.fire) { f.fire.visible = Math.abs(c.v) > 3; if (f.jet) f.fire.scale.set(1, 1, R(.7, 1) * (.5 + c.v / 60)); } f.tiers?.forEach((t, i) => { const w = t.s.to(c.st * c.v * .02, dt); t.g.rotation.z = w * .55; t.g.position.x = -w * .35 * i; });
  if (f.beam) { f.beam.visible = !!g?.[9]; f.beam.scale.y = Math.max(.5, c.y + 1.4 - groundAt(c.x, c.z, c.y)); } f.g.position.set(c.x, c.y, c.z); f.g.rotation.y = c.h;
  if (!me.car && !me.ride && Math.abs(c.v) > 9 && dist(c, me) < f.r + .6 && Math.abs(c.y - me.y) < 2) flopMe(me.x - c.x, me.z - c.z, 10);
}
function mateStep(q, dt) {
  q.quiet += dt; if (q.quiet > 6 && q.car) { q.car.by = null; still(q.car); q.car = null; seat(q); } const g = q.p.g; if (!q.to) return; const c = q.car; if (c) { q.x = c.x; q.y = c.y; q.z = c.z; } else { const k = Math.min(1, 11 * dt), far = Math.hypot(q.to[0] - q.x, q.to[2] - q.z) > 14; if (q.ride) { q.x = q.ride.x; q.z = q.ride.z; q.y = q.ride.y + q.ride.def.h; } else { q.x += (q.to[0] - q.x) * (far ? 1 : k); q.y += (q.to[1] - q.y) * (far ? 1 : k); q.z += (q.to[2] - q.z) * (far ? 1 : k); } q.h += wrap(q.to[3] - q.h) * k; g.position.set(q.x, q.y, q.z); g.rotation.y = q.h; }
  g.visible = q.quiet < 4 && (!c || !!c.def.seat); for (const k in q.held) q.held[k].visible = !c && k === q.gun; wobble(q.p, dt, c ? { sit: true, ax: (c.st || 0) * 5 } : { speed: q.sp, air: !q.ride && q.y > groundAt(q.x, q.z, q.y) + .3, down: q.down > 0, aim: true });
  const on = !!(c?.def.jet && c.go?.[9] && c.go.length > 10); if (on && !q.zap) { q.zap = mega.clone(); scene.add(q.zap); } if (q.zap) { q.zap.visible = on; if (on) { const x = c.x + Math.sin(c.h) * 6.5, y = c.y + 1.5, z = c.z + Math.cos(c.h) * 6.5, [bx, by, bz] = c.go.slice(10); q.zap.position.set(x, y, z); q.zap.lookAt(bx, by, bz); q.zap.scale.set(1, 1, Math.hypot(bx - x, by - y, bz - z)); if (Math.random() < .3) puff(bx, by, bz, '#8ff3ff', 3, 9, 1.5); } }
}
function rideStep(dt) { const c = me.ride; Object.assign(me, { x: c.x, z: c.z, y: c.y + c.def.h, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, down: 0, sp: 0 }); const m = Math.hypot(keys.x, keys.y); if (m > .2) camYaw -= keys.x * 1.8 * dt; me.h = camYaw; wobble(me.p, dt, { speed: 0, ax: (c.st || 0) * 9, aim: true }); me.p.g.position.set(me.x, me.y, me.z); me.p.g.rotation.y = me.h; punch = Math.max(0, punch - dt); for (const k in me.held) me.held[k].visible = k === S.weapon; if (keys.jump) { getIn(); me.vy = 9; } }
// starting, joining and leaving
function together(text) { if (/claude/.test(location.hostname)) { $('multi').hidden = true; return; } $('mcode').hidden = !net.on; $('mcode').textContent = net.on ? net.code.split('').join(' ') : ''; $('mhost').hidden = $('mjoin').hidden = net.on; if (net.on) $('multi').scrollIntoView({ block: 'end' }); $('mtext').textContent = text ?? (net.host ? `Tell your friends this code. Players: ${mates.size + 1}. Then press Play!` : net.guest ? (guestIn ? 'You are in the game. Press Play!' : 'You are in! Waiting for your friend to press Play.') : 'Up to four phones can play together.'); }
const WHY = { nogame: 'No game has that code. Check the letters and try again.', full: 'That game is full. Four players is the most.', offline: 'You need the internet to play together.' }, broke = e => { stop(); together(WHY[e.message] || 'The phones could not reach each other. Try both on the same wifi.'); };
$('mhost').onclick = async () => { audioOn(); together('Making a code'); try { await hostGame(hear); together(); } catch (e) { broke(e); } };
$('mjoin').onsubmit = async e => { e.preventDefault(); audioOn(); const code = cleanCode($('mletters').value); $('mletters').blur(); if (code.length < 5) return together('The code has five letters.'); together('Looking for the game'); own = { mission: S.mission, best: S.best, ufo: S.ufo, arms: [...S.arms], fight: S.fight }; guestIn = false; heard = 0; try { await joinGame(code, hear); together(); } catch (err) { Object.assign(S, own); own = null; broke(err); } };
function home() { for (const id of [...mates.keys()]) dropMate(id); if (own) { Object.assign(S, own, { count: 0 }); own = null; if (!S.arms.includes(S.weapon)) S.weapon = 'jelly'; if (guestIn) { guestIn = false; mode = 'menu'; for (const a of aliens) a.go = null; cars.ufo.boss = !S.ufo; begin(); if (!M()) { mode = 'play'; show(null); buttons(); } } else menu(); save(); } }
function leave() { stop(); home(); begun = !!begun; }
let lock = null; async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch {} } document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'play') awake(); });

export const test = { mates, net, get epoch() { return epoch; }, step, S, keys, cars, aliens, people, cows, shots, ballObj, cam, get me() { return me; }, get mode() { return mode; }, getIn, yaw: v => { camYaw = v; snap = true; }, pitch: v => { camPitch = v; }, info: () => renderer.info.render, MISSIONS, trip, TRIPS, DROPS, RING, stopAt, resume, freeSpot, foes, traffic, begin, nextLine, get mum() { return mum; }, far, findWay, aim };
