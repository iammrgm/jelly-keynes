// The mini-games. The first phone keeps the clock and the score board. Each phone counts its own points.
import * as THREE from 'three';
import { GAMES, COLOURS } from './settings.js';
import { POS, groundAt } from './world.js';
import { makePerson, repaint, wobble } from './actors.js';

// Both races follow a loop. Kart corners are rounded off so the computer drivers stay on the road.
const corners = [[55, 0], [55, -200], [-45, -200], [-45, 0]], street = []; { const n = corners.length; for (let i = 0; i < n; i++) { const p = corners[i], a = corners[(i + n - 1) % n], b = corners[(i + 1) % n], u = (m, k) => { const l = Math.hypot(k[0] - m[0], k[1] - m[1]); return [(k[0] - m[0]) / l, (k[1] - m[1]) / l, l]; }, e = u(a, p), f = u(p, b); for (let d = 40; d < e[2] - 30; d += 30) street.push([a[0] + e[0] * d, a[1] + e[1] * d]); street.push([p[0] - e[0] * 13, p[1] - e[1] * 13], [p[0] - e[0] * 3.5 + f[0] * 3.5, p[1] - e[1] * 3.5 + f[1] * 3.5], [p[0] + f[0] * 13, p[1] + f[1] * 13]); } }
const loop = pts => { const c = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); c.arcLengthDivisions = 1200; c.len = c.getLength(); return c; };
const COURSE = {
  kart: { curve: loop(street.map(([x, z]) => new THREE.Vector3(x, 0, z))), laps: 3, n: 18, near: 11, bot: 28.5 },
  sky: { curve: loop([[200, -5], [230, -110], [150, -215], [20, -235], [-110, -215], [-175, -130], [-165, 0], [-120, 95], [0, 130], [120, 105]].map(([x, z]) => new THREE.Vector3(x, 31, z))), laps: 2, n: 14, near: 17, bot: 52 },
};
const v3 = new THREE.Vector3(), t3 = new THREE.Vector3(), BOTS = ['Moo Bot', 'Jelly Bot', 'Quack Bot'], POPS = 36;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function games(G) {
  const { $, S, scene, net, mates, cars, aliens, keys, ballObj, tell, sfx, say, puff, party, coins, dist, R, clamp, wrap } = G;
  let game = null, count = 0, sendT = 0, back = null, last = null, shown = -1;
  const [px, pz] = POS.stadium, race = () => game && COURSE[game.k], myId = () => net.on ? net.id : 0, ids = () => [myId(), ...mates.keys()].sort((a, b) => a - b), nameOf = id => id === myId() ? S.name || 'You' : typeof id === 'string' ? id : mates.get(id)?.look[4] || 'Friend';
  const kartOf = i => game.k === 'kart' ? cars['kart' + (i + 1)] : cars[['jet', 'jet2', 'jet3', 'jet4'][i]], team = i => i % 2, TEAM = ['Red', 'Blue'];
  const check = i => { const c = race(); c.curve.getPointAt(i % c.n / c.n, v3); return { x: v3.x, y: v3.y, z: v3.z }; };
  const popMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10).scale(1, 1.2, 1), new THREE.MeshLambertMaterial({ emissive: '#222222' }), POPS), O = new THREE.Object3D(), K = new THREE.Color(); popMesh.frustumCulled = false; popMesh.visible = false; scene.add(popMesh);
  const mark = new THREE.Mesh(new THREE.ConeGeometry(.6, 1.2, 14).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ff2d55' })); mark.visible = false; scene.add(mark);

  // what the rest of the game sees while a mini-game is on: a mission with its own aliens and arrow
  const plan = { kart: {}, sky: {}, pop: {}, tag: {}, battle: { aliens: 8, zone: { x: px, z: pz, r: 17 } }, ball: { zone: { x: px, z: pz, r: 14 } } };
  const mission = k => ({ kind: 'game', name: GAMES[k].name, n: 1e9, aliens: 0, ...plan[k], text, say: [], at, rings: !!COURSE[k], big: k === 'sky' });
  function at() { if (!game) return null; if (race()) return game.fin || game.slot < 0 ? null : { ...check(game.n + 1), ...(game.k === 'sky' ? { foe: true, mid: 0 } : {}) }; if (game.k === 'ball') return ballObj; if (game.k === 'tag') return game.it === myId() ? null : mates.get(game.it) || null; return null; }
  const place = () => rank().findIndex(b => b.id === myId()) + 1, th = n => n + (['', 'st', 'nd', 'rd'][n] || 'th');
  function text() {
    const s = Math.max(0, Math.ceil(GAMES[game.k].time - game.t)), clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left`; if (game.t < 0) return 'Get ready!';
    if (race()) { const c = race(); return game.slot < 0 ? 'You can join the next race' : game.fin ? `Finished ${th(place())}!` : `Lap ${Math.min(c.laps, Math.floor(game.n / c.n) + 1)} of ${c.laps}. You are ${th(place())}`; }
    if (game.k === 'ball') return `You are ${TEAM[team(game.slot)]}. Score at the ${team(game.slot) ? 'west' : 'east'} end. ${clock}`; if (game.k === 'tag') return (game.it === myId() ? 'You are it! Catch someone. ' : `Run from ${nameOf(game.it)}! `) + clock; if (game.k === 'pop') return `Pop the balloons! ${clock}`; return `Splat everyone! ${clock}`;
  }

  // ---------- Starting ----------
  function want(k) { if (GAMES[k].friends && !mates.size) return; if (net.guest) { tell('want', k); G.resume(); return; } if (G.busy()) return; open({ id: ++count, k, seed: 1 + Math.floor(Math.random() * 1e6), slots: ids().slice(0, 4), t: -4 }); send(); }
  function open({ id, k, seed, slots, t }) {
    if (game) shut(true); const me = G.me; if (me.car || me.ride) G.getIn(true); G.clear(); back = { x: me.x, z: me.z }; const slot = slots.indexOf(myId());
    game = { id, k, seed, slots, slot, t, n: 0, fin: 0, others: {}, goals: [0, 0], it: slots[seed % slots.length], safe: 0, m: null }; game.m = mission(k); shown = 9; $('board').hidden = false; me.down = 0; me.vx = me.vy = me.vz = 0;
    if (race()) for (let i = 0; i < 4; i++) kartOf(i).off = false;      // friends' karts too, or they sit on the start line
    if (race() && slot >= 0) { const c = kartOf(slot); if (c.by) c.by = null; c.off = false; c.park ||= c.k.startsWith('kart') ? null : { x: c.x, z: c.z, h: c.h }; grid(c, slot); me.car = c; me.down = 0; G.seat(); G.paint(); }
    if (race()) for (let i = slots.length; i < 4; i++) { const c = kartOf(i); c.off = false; c.bot = true; c.park ||= c.k.startsWith('kart') ? null : { x: c.x, z: c.z, h: c.h }; if (!c.pal) { c.pal = makePerson({ skin: '#fff', shirt: ['#ff5a5f', '#ffd23f', '#2ec4b6', '#b15cff'][i], who: ['cow', 'robot', 'penguin', 'bear'][i] }); c.pal.g.scale.setScalar(.92); c.pal.g.position.set(...c.def.seat); c.def.body.add(c.pal.g); } c.pal.g.visible = true; repaint(c, ['', '#ffd23f', '#2ec4b6', '#b15cff'][i]); grid(c, i); }
    if (!race()) { const s = Math.max(0, slot), [x, z] = k === 'battle' ? [px + [-22, 22, 0, 0][s], pz + [0, 0, -14, 14][s]] : k === 'ball' ? [px + (s % 2 ? 14 : -14), pz + (s > 1 ? 6 : -6)] : k === 'pop' ? [5 + s * 3 - 4, -148] : [98 + [0, 14, -14, 0][s], -20 + [0, 0, 0, 8][s] - 1]; Object.assign(me, { x, z, y: groundAt(x, z, 99) }); if (k === 'ball') reset(); }
    if (k === 'pop') { const r = rng(seed); game.pops = Array.from({ length: POPS }, (_, i) => ({ x: 5 + (r() - .5) * 56, z: -150 + (r() - .5) * 64, y: 3 + r() * 9, f: r() * 6, gold: i % 9 === 0, off: 0, r: 1.5, foe: true, mid: 0 })); game.pops.forEach((p, i) => popMesh.setColorAt(i, K.set(p.gold ? '#ffc21f' : ['#ff5a8a', '#35c9f0', '#7ed957', '#b15cff'][i % 4]))); popMesh.instanceColor.needsUpdate = true; popMesh.visible = true; }
    game.bots = k === 'ball' ? [0, 1, 2, 3].slice(Math.max(1, slots.length)).map(i => team(i)) : []; game.m.aliens = k === 'ball' ? game.bots.length : game.m.aliens; if (!net.guest) aliens.slice(0, game.m.aliens).forEach(a => G.arrive(a, true));
    if (race()) for (let i = 0; i < 6; i++) { const c = COURSE[k]; if (k === 'kart') { c.curve.getPointAt((i + .5) / 6, v3); (game.boxes ||= []).push(G.X.addBox(v3.x + (i % 2 ? 2.4 : -2.4), v3.z, 'speed')); } }
    G.enter(); me.h = me.car ? me.car.h : k === 'ball' || k === 'battle' ? Math.atan2(px - me.x, pz - me.z) : 0; G.look(me.h); say(GAMES[k].name, GAMES[k].about, 2.6);
  }
  function grid(c, i) { const k = COURSE[game.k], u = (1 - (4 + i * (game.k === 'sky' ? 9 : 5)) / k.curve.len) % 1; k.curve.getPointAt(u, v3); k.curve.getTangentAt(u, t3); const h = Math.atan2(t3.x, t3.z), s = (i % 2 ? 1 : -1) * (game.k === 'sky' ? 9 : 2.4); Object.assign(c, { x: v3.x + Math.cos(h) * s, z: v3.z - Math.sin(h) * s, y: v3.y, h, v: game.k === 'sky' ? 45 : 0, vx: 0, vy: 0, vz: 0, st: 0, u0: u - 1, side: s }); c.def.g.position.set(c.x, c.y, c.z); c.def.g.rotation.y = h; c.def.g.visible = true; }
  const reset = () => Object.assign(ballObj, { x: px, z: pz, y: 5, vx: 0, vy: 0, vz: 0 });

  // ---------- Finishing ----------
  function shut(quiet) {
    if (!game) return; const g = game, me = G.me; if (race()) { if (me.car) { me.car = null; G.seat(); } for (let i = 0; i < 4; i++) { const c = kartOf(i); c.bot = false; if (c.pal) c.pal.g.visible = false; c.by = null; if (c.k.startsWith('kart')) { c.off = true; c.x = -900; c.z = -900 + i * 20; c.y = -50; c.def.g.visible = false; } else if (c.park) { Object.assign(c, c.park, { y: 0, v: 0, vy: 0, vx: 0, vz: 0 }); if (g.slots[i] === undefined) repaint(c, ''); } } }
    for (const b of g.boxes || []) { b.g.removeFromParent(); G.X.boxes.splice(G.X.boxes.indexOf(b), 1); } popMesh.visible = mark.visible = false; $('board').hidden = true; game = null; if (g.k === 'ball') reset(); if (!quiet && back) { Object.assign(me, { x: back.x, z: back.z, y: groundAt(back.x, back.z, 99), vx: 0, vy: 0, vz: 0, down: 0 }); G.look(me.h); }
  }
  function finish() { if (race()) game.over = true; const b = rank(), g = { k: game.k, goals: game.goals, team: game.slot % 2 }; tell('gameover', b.map(q => [q.id, q.n, q.fin]), game.goals); results(b, g); }
  function results(b, g) {
    const k = g.k, r = !!COURSE[k], win = k === 'ball' ? (g.goals[0] === g.goals[1] ? 'A draw!' : `${TEAM[g.goals[0] > g.goals[1] ? 0 : 1]} team wins!`) : b[0].id === myId() ? 'You win!' : `${nameOf(b[0].id)} wins!`, mineIs = k === 'ball' ? g.goals[g.team] > g.goals[1 - g.team] : b[0].id === myId(), me = b.find(q => q.id === myId()), v = r ? me?.fin : me?.n; let extra = '';
    if (k !== 'ball' && k !== 'tag' && v > 0 && (S.rec[k] === undefined || (r ? v < S.rec[k] : v > S.rec[k]))) { S.rec[k] = Math.round(v * 10) / 10; extra = ' Your best ever!'; }
    const n = mineIs ? 30 : 10; shut(); coins(n); G.stat('games'); $('resTitle').textContent = win; $('resText').textContent = `+${n} coins.${extra}`; $('resList').replaceChildren(...(k === 'ball' ? [`Red ${g.goals[0]}`, `Blue ${g.goals[1]}`] : b.map((q, i) => `${i + 1}. ${nameOf(q.id)}: ${r ? (q.fin ? q.fin.toFixed(1) + ' seconds' : 'did not finish') : Math.floor(q.n) + (k === 'tag' ? ' seconds free' : '')}`)).map(t => { const p = document.createElement('p'); p.textContent = t; return p; })); last = k; sfx(mineIs ? 'win' : 'pick'); G.after(); G.show('results');
  }
  // best first
  function rank() {
    const l = [...(game.slots.includes(myId()) || !race() ? [{ id: myId(), n: game.n, fin: game.fin }] : []), ...[...mates.keys()].filter(i => !race() || game.slots.includes(i)).map(i => ({ id: i, n: game.others[i]?.[0] || 0, fin: game.others[i]?.[1] || 0 }))]; const c = race();
    if (c) for (let i = game.slots.length; i < 4; i++) { const p = botAt(i), all = c.laps; l.push({ id: BOTS[i - 1], n: Math.max(0, Math.min(1, p / all)) * c.n * c.laps, fin: p >= all || game.over ? finishOf(i) : 0 }); }
    return l.sort((a, b) => (c && (a.fin || b.fin) ? (a.fin || 1e9) - (b.fin || 1e9) : 0) || b.n - a.n);
  }
  // computer racers: where they are only depends on the clock, so every phone sees the same thing
  const pace = i => COURSE[game.k].bot * (.93 + ((game.seed * (i + 3)) % 100) / 100 * .16), botAt = i => { const c = race(), k = kartOf(i); return k.u0 === undefined ? 0 : k.u0 + Math.max(0, game.t - .4) * pace(i) / c.curve.len + Math.sin(game.t * .5 + i * 2) * .004 * Math.min(1, Math.max(0, game.t) / 6); }, finishOf = i => (race().laps - kartOf(i).u0) * race().curve.len / pace(i) + .4;
  function botCar(c, dt) { const i = [0, 1, 2, 3].find(i => kartOf(i) === c), k = race(), u = botAt(i), w = ((u % 1) + 1) % 1; k.curve.getPointAt(w, v3); k.curve.getTangentAt(w, t3); const h = Math.atan2(t3.x, t3.z), s = c.side + Math.sin(game.t * .7 + i) * (game.k === 'sky' ? 4 : 1.2); c.x = v3.x + Math.cos(h) * s; c.z = v3.z - Math.sin(h) * s; c.y = v3.y; const turn = wrap(h - c.h) / dt; c.h = h; c.v = game.t > 0 ? pace(i) : 0; const f = c.def; f.g.visible = true; f.g.position.set(c.x, c.y, c.z); f.g.rotation.y = h; f.body.rotation.z = c.roll.to(clamp(-turn * (game.k === 'sky' ? .9 : .12), -.8, .8), dt); f.wheels.forEach(q => { q.rotation.x += c.v * dt * 2; }); if (f.fire) f.fire.visible = game.t > 0; wobble(c.pal, dt, { sit: true, ax: -turn * 6 }); }

  // ---------- Every step ----------
  function step(dt) {
    if (!game) return; const me = G.me; game.t += dt; game.safe -= dt; const t = game.t, n = Math.ceil(-t);
    if (t < 0 && n < shown && n <= 3) { shown = n; say(String(n), '', 1.3); sfx('beep'); } if (t >= 0 && shown > 0) { shown = 0; say('GO!', '', 1.3); sfx('go'); }
    if (t > 0) kinds[game.k]?.(dt); if ((sendT -= dt) < 0) { sendT = .22; board(); if (net.guest) tell('pts', game.id, Math.round(game.n * 10) / 10, game.fin); else send(); }
    if (!net.guest && t > 0) { const all = race() && rank().filter(b => typeof b.id === 'number').every(b => b.fin); if (all) game.done = (game.done || 0) + dt; if (t >= GAMES[game.k].time || game.done > 3 || (game.k === 'tag' && !mates.size)) finish(); }
  }
  const kinds = {
    kart: racing, sky: racing,
    pop(dt) { game.pops.forEach((p, i) => { if (p.off > 0) p.off -= dt; if (p.off > 0) return; const y = p.y + Math.sin(game.t * 1.3 + p.f) * .7; for (const s of G.shots) if (!s.ghost && !s.dead && s.k !== 'slime' && Math.hypot(s.x - p.x, s.y - y, s.z - p.z) < 1.9) { pop(i); tell('pop', game.id, i); game.n += p.gold ? 3 : 1; say(p.gold ? '+3!' : 'Pop!', '', .7); return; } if (G.punching() && dist(p, G.me) < 4.5 && y < G.me.y + 5) { pop(i); tell('pop', game.id, i); game.n += p.gold ? 3 : 1; } }); },
    tag(dt) { const it = game.it === myId(); if (!it) game.n += dt; else if (game.safe <= 0) for (const [id, q] of mates) if (q.quiet < 2 && dist(q, G.me) < 2.6 && Math.abs(q.y - G.me.y) < 3) { game.safe = 2; if (net.guest) tell('tagged', game.id, id); else tagged(id); break; } },
    ball() { if (net.guest) return; const b = ballObj; if (Math.abs(b.x - px) > 30.6 && Math.abs(b.x - px) < 42 && Math.abs(b.z - pz) < 4.6 && b.y < 3.2) { const s = b.x > px ? 0 : 1; goal(s); tell('goal', game.id, s); reset(); } },
  };
  function racing() { const c = race(), me = G.me; if (game.slot < 0 || game.fin || !me.car) return; const p = check(game.n + 1); if (Math.hypot(p.x - me.x, p.z - me.z) < c.near) { game.n++; sfx('pick'); if (game.n >= c.n * c.laps) { game.fin = Math.round(game.t * 100) / 100; say(`You finished ${th(place())}!`, game.fin.toFixed(1) + ' seconds', 3); party(me.x, me.y + 4, me.z); sfx('win'); } else if (game.n % c.n === 0) say(`Lap ${game.n / c.n + 1}`, '', 1.4); } }
  function goal(s) { game.goals[s]++; say('GOAL!', `Red ${game.goals[0]}, Blue ${game.goals[1]}`, 2.4); sfx('win'); party(ballObj.x, 4, ballObj.z); board(); }
  function pop(i) { const p = game?.pops?.[i]; if (!p || p.off > 0) return; p.off = 6; puff(p.x, p.y, p.z, p.gold ? '#ffc21f' : '#ff8fb1', 14, 8); sfx('pop'); }
  function tagged(id) { if (!game || (game.lock || 0) > game.t) return; game.lock = game.t + 1.8; game.it = id; shout(); send(); }
  const shout = () => { game.safe = 2; say(game.it === myId() ? 'You are it!' : `${nameOf(game.it)} is it!`, game.it === myId() ? 'Catch someone else' : 'Run!', 1.8); sfx('honk'); };
  function draw(now) { if (!game) return; if (game.pops) { game.pops.forEach((p, i) => { O.position.set(p.x, p.y + Math.sin(game.t * 1.3 + p.f) * .7, p.z); O.scale.setScalar(p.off > 0 ? 0 : p.gold ? 1.25 : 1); O.updateMatrix(); popMesh.setMatrixAt(i, O.matrix); }); popMesh.instanceMatrix.needsUpdate = true; } if (game.k === 'tag') { const q = game.it === myId() ? G.me : mates.get(game.it); mark.visible = !!q; if (q) mark.position.set(q.x, q.y + 4.2 + Math.sin(now / 150) * .25, q.z); } }
  function board() { if (!game) return; const l = game.k === 'ball' ? [`Red ${game.goals[0]}`, `Blue ${game.goals[1]}`] : rank().map((b, i) => race() ? `${i + 1}. ${nameOf(b.id)}` : `${nameOf(b.id)}: ${Math.floor(b.n)}`), t = l.join('\n'); if ($('board').textContent !== t) $('board').textContent = t; }

  // alien footballers: get behind the ball, then kick it at the goal
  function play(a, dt) { if (game?.k !== 'ball' || a.down > 0) return null; const i = aliens.indexOf(a), tm = game.bots[i]; if (tm === undefined || game.t < 0) return { x: 0, z: 0, v: 0 }; const b = ballObj, gx = px + (tm === 0 ? 31 : -31), own = px - (gx - px) * .85, keeper = game.bots.indexOf(tm) !== i, dx = gx - b.x, dz = pz - b.z, l = Math.hypot(dx, dz) || 1; a.kick = (a.kick || 0) - dt; if (dist(a, b) < 2 && a.kick < 0 && b.y < 2.5) { a.kick = R(.9, 1.6); G.fling(b, dx / l + R(-.3, .3), dz / l + R(-.35, .35), R(8, 13), 1); sfx('boing'); } let tx = b.x - dx / l * 1.2, tz = b.z - dz / l * 1.2; if (keeper && Math.abs(b.x - own) > 22) { tx = own; tz = pz + clamp(b.z - pz, -4, 4); } const x = tx - a.x, z = tz - a.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, v: d < .5 ? 0 : 6.4 }; }
  const bag = a => { if (game?.k !== 'ball') return; const tm = game.bots[aliens.indexOf(a)]; a.bag.visible = tm !== undefined; a.bag.material.color.set(tm ? '#3a86ff' : '#ff3b3b'); };

  // ---------- Talking to the other phones ----------
  function send() { if (net.host) tell('game', game ? game.id : 0, ...(game ? [game.k, game.seed, Math.round(game.t * 100) / 100, game.slots, [[myId(), game.n, game.fin], ...Object.entries(game.others).map(([i, v]) => [+i, ...v])], game.goals, game.it, game.k === 'ball' ? [ballObj.x, ballObj.y, ballObj.z, ballObj.vx, ballObj.vy, ballObj.vz].map(v => Math.round(v * 100) / 100) : 0] : [])); }
  function hear(id, what, a) {
    const n = G.num;
    if (what === 'pop' && game && a[0] === game.id) return pop(a[1]), true;
    if (net.host) { if (what === 'want' && Object.hasOwn(GAMES, a[0]) && !game) { want(a[0]); return true; } if (what === 'pts') { if (game && a[0] === game.id) game.others[id] = [n(a[1]), n(a[2])]; return true; } if (what === 'tagged') { if (game && a[0] === game.id && id === game.it && (a[1] === 0 || mates.has(a[1]))) tagged(a[1]); return true; } return false; }
    if (id !== 0) return false;
    if (what === 'game') { const [g, k, seed, t, slots, pts, goals, it, ball] = a; if (!g) { if (game) { shut(); G.after(); G.enter(); } return true; } if (!Object.hasOwn(GAMES, k) || !Array.isArray(slots) || !Array.isArray(pts)) return true; if (!game || game.id !== g) open({ id: g, k, seed: n(seed) | 0 || 1, slots: slots.slice(0, 4).map(n), t: n(t) }); if (Math.abs(game.t - n(t)) > .3) game.t = n(t); game.others = {}; for (const p of pts) if (p[0] !== myId()) game.others[n(p[0])] = [n(p[1]), n(p[2])]; if (Array.isArray(goals)) game.goals = goals.map(n); if (game.it !== it) { game.it = n(it); if (k === 'tag') shout(); }
      if (Array.isArray(ball) && performance.now() - (ballObj.told || 0) > 350) { const [x, y, z, ...v] = ball.map(n), f = Math.hypot(x - ballObj.x, z - ballObj.z) > 6 ? 1 : .35; ballObj.x += (x - ballObj.x) * f; ballObj.y += (y - ballObj.y) * f; ballObj.z += (z - ballObj.z) * f; [ballObj.vx, ballObj.vy, ballObj.vz] = v; } return true; }
    if (what === 'goal') { if (game && a[0] === game.id) { goal(a[1] ? 1 : 0); } return true; }
    if (what === 'gameover') { if (game && Array.isArray(a[0])) { const b = a[0].map(q => ({ id: typeof q[0] === 'string' ? BOTS.includes(q[0]) ? q[0] : 'Bot' : n(q[0]), n: n(q[1]), fin: n(q[2]) })); results(b, { k: game.k, goals: a[1].map(n), team: game.slot % 2 }); } return true; }
    return false;
  }
  const again = () => { if (last) want(last); }, stopGame = () => { if (!game) return; if (net.guest) return; shut(); if (net.host) tell('game', 0); G.after(); G.enter(); };
  function menu() { $('gameList').replaceChildren(...Object.entries(GAMES).map(([k, g]) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'), r = S.rec[k]; b.type = 'button'; n.textContent = g.name; s.textContent = g.about + (r ? ` Your best: ${r}${COURSE[k] ? ' seconds' : ''}.` : ''); b.append(n, s); b.disabled = !!g.friends && !mates.size; b.onclick = () => { G.audioOn(); want(k); }; return b; })); }
  return { step, draw, want, again, stopGame, shut, hear, menu, play, bag, botCar, send, rank, get game() { return game; }, get race() { return !!race(); }, get frozen() { return !!game && game.t < 0 && !!race(); }, get rivals() { return game?.k === 'battle' ? [...mates.values()].filter(q => q.quiet < 2 && !(q.down > 0)) : []; }, aims: () => game?.pops ? game.pops.filter(p => !(p.off > 0)) : [], score: n => { if (game) game.n += n; }, rescue() { const p = check(game.n), q = check(game.n + 1), c = G.me.car; if (c && game.n) Object.assign(c, { x: p.x, y: p.y, z: p.z, h: Math.atan2(q.x - p.x, q.z - p.z), v: 0, vy: 0 }); else if (c) grid(c, game.slot); G.look(c.h); }, COURSE, GAMES };
}
