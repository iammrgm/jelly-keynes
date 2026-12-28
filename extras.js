// Power ups, pets, golden cows, waving and dancing, name tags, day and night, rain and snow, and your own recorded sounds.
import * as THREE from 'three';
import { POWERS, PETS, WEAPONS, SOUNDS, DAY, COLOURS } from './settings.js';
import { LAMPS, SNOW, GMAT, groundAt } from './world.js';
import { makePet, makeGoldCow, jellyMat, dispose } from './actors.js';

export const GOLD = [[-206, -72], [-205, -236], [-104, -168], [30, -178], [122, -182], [222, -160], [182, 30], [28, 80], [-98, 53], [-52, 186], [142, 186], [374, 190]];   // where the golden cows hide
const BOXES = [[-150, -9.5], [-88, 9.5], [-20, 9.5], [30, -9.5], [98, 9.5], [98, -9.5], [-88, -90.5], [5, -90.5], [98, -109.5], [-20, -109.5], [-120.5, -150], [-54.5, -150], [45.5, -150], [130.5, -150], [-120.5, 50], [-54.5, 50], [64.5, 50], [130.5, 50], [5, 109.5], [-88, 109.5], [200, 109.5], [280, 90.5], [-190, -200], [5, -190.5], [98, -130], [70, 160], [100, 170], [340, 30]];
export const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 10);

export function extras(G) {
  const { $, S, keys, scene, mates, aliens, tell, sfx, say, puff, coins, dist, R, clamp } = G, O = new THREE.Object3D();
  // ---------- Power ups ----------
  const list = Object.keys(POWERS), boxGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5), on = {};
  const face = p => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = p.colour; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(3, 3, 58, 58); g.fillStyle = '#fff'; g.font = '44px "Lilita One",Impact,sans-serif'; g.textAlign = 'center'; g.fillText('?', 32, 48); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t, emissive: p.colour, emissiveIntensity: .25 }); };
  const mats = Object.fromEntries(list.map(k => [k, face(POWERS[k])])), boxes = [];
  const addBox = (x, z, k, y = groundAt(x, z, 0)) => { const g = new THREE.Mesh(boxGeo, mats[k]); g.castShadow = true; scene.add(g); const b = { x, y, z, k, g, off: 0 }; boxes.push(b); return b; };
  BOXES.forEach(([x, z], i) => addBox(x, z, list[i % list.length]));
  const has = k => (on[k] || 0) > 0;
  function give(k) { on[k] = POWERS[k].time; sfx('power'); say(POWERS[k].name + '!', '', 1.3); if (k === 'giant') G.me.p.sq.v += 14; }
  function taken(i) { const b = boxes[i]; if (b && !(b.off > 0)) { b.off = 14; if (b.g.visible) puff(b.x, b.y + 1.5, b.z, POWERS[b.k].colour, 14, 8); } }
  function boxStep(dt) {
    const me = G.me, r = me.car ? me.car.def.r + 1.4 : has('giant') ? 3.4 : 1.8;
    boxes.forEach((b, i) => { if (b.off > 0) b.off -= dt; b.g.visible = !(b.off > 0) && dist(b, me) < 150; if (!b.g.visible) return; b.g.rotation.y += dt * 2; b.g.position.set(b.x, b.y + 1.5 + Math.sin(b.g.rotation.y * 1.5) * .2, b.z); if (G.mode === 'play' && dist(b, me) < r && Math.abs(me.y - b.y) < 4) { taken(i); tell('took', i); give(me.car?.k.startsWith('kart') ? 'speed' : b.k); } });
    let best = ''; for (const k of list) if (on[k] > 0) { on[k] -= dt; if (!best || on[k] < on[best]) best = k; if (on[k] <= 0 && k === 'giant') sfx('pop'); } const t = best ? `${POWERS[best].name} ${Math.ceil(on[best])}` : ''; if ($('pow').textContent !== t) { $('pow').textContent = t; $('pow').hidden = !t; if (best) $('pow').style.background = POWERS[best].colour; }
  }
  const bubble = q => { if (!q.bub) { q.bub = new THREE.Mesh(new THREE.SphereGeometry(1.7, 20, 14), new THREE.MeshLambertMaterial({ color: '#8fe6ff', transparent: true, opacity: .32, depthWrite: false })); scene.add(q.bub); } return q.bub; };
  function looks(q, giant, shield, dt) { q.big = (q.big || 1) + ((giant ? 2.3 : 1) - (q.big || 1)) * Math.min(1, 6 * dt); if (!q.car) q.p.g.scale.setScalar(q.big); if (shield || q.bub) { const b = bubble(q), s = q.car ? q.car.def.r * .95 : q.big; b.visible = shield && q.p.g.visible !== false; b.position.set(q.x, q.y + (q.car ? 1.6 : 1.1 * q.big), q.z); b.scale.setScalar(s); } }

  // ---------- Pets ----------
  let petShot = 3;
  function petStep(q, k, dt) {
    if (q.petK !== k) { if (q.pet) { scene.remove(q.pet.g); dispose(q.pet.g); q.pet = null; } q.petK = k; const g = makePet(k); if (g) { scene.add(g); q.pet = { g, x: q.x - 2, y: q.y, z: q.z, h: 0, t: 0, v: 0 }; } }
    const p = q.pet; if (!p) return; const hide = !!q.car || !!q.ride || q.y > 25; p.g.visible = !hide; if (hide) { p.x = q.x; p.z = q.z; return; }
    const a = (q.h || 0) + 2.5, tx = q.x + Math.sin(a) * 1.9, tz = q.z + Math.cos(a) * 1.9, d = Math.hypot(tx - p.x, tz - p.z); if (d > 25) { p.x = tx; p.z = tz; } const f = Math.min(1, 4 * dt), dx = (tx - p.x) * f, dz = (tz - p.z) * f; p.x += dx; p.z += dz; p.v = Math.hypot(dx, dz) / dt; if (p.v > .6) p.h += Math.atan2(Math.sin(Math.atan2(dx, dz) - p.h), Math.cos(Math.atan2(dx, dz) - p.h)) * Math.min(1, 9 * dt);
    p.t += dt * (4 + p.v * 1.4); p.y = groundAt(p.x, p.z, q.y + 1); const hop = Math.abs(Math.sin(p.t)) * Math.min(.5, .05 + p.v * .05); p.g.position.set(p.x, p.y + hop, p.z); p.g.rotation.set(0, p.h, Math.sin(p.t) * .06); p.g.scale.set(1 - hop * .15, 1 + hop * .3, 1 - hop * .15);
    if (q !== G.me || G.mode !== 'play' || (petShot -= dt) > 0) return; const near = aliens.filter(a => a.on && dist(a, p) < 15).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (!near) return; petShot = 4; const T = Math.max(.25, dist(near, p) / 24); p.h = Math.atan2(near.x - p.x, near.z - p.z); const s = G.shoot('jelly', p.x, p.y + 1, p.z, (near.x - p.x) / T, (near.y + 1 - p.y - 1) / T + 8 * T, (near.z - p.z) / T); s.g.scale.setScalar(.6); sfx('jelly');
  }

  // ---------- Golden cows ----------
  const golds = GOLD.map(([x, z]) => { const g = makeGoldCow(); scene.add(g); return { x, z, y: groundAt(x, z, 0), g }; });
  function goldStep(dt) { golds.forEach((c, i) => { const got = S.gold.includes(i); c.g.visible = !got && dist(c, G.me) < 130; if (!c.g.visible) return; c.g.rotation.y += dt * 1.5; c.g.position.set(c.x, c.y + .3 + Math.abs(Math.sin(performance.now() / 300)) * .5, c.z); if (G.mode === 'play' && dist(c, G.me) < (G.me.car ? 5 : 2.6) && Math.abs(G.me.y - c.y) < 5) { S.gold.push(i); coins(10); sfx('win'); sfx('moo'); puff(c.x, c.y + 1, c.z, '#ffc21f', 40, 11, 1.5); say(`Golden cow ${S.gold.length} of ${GOLD.length}!`, 'Look on the Dress up page for new hats and paint', 4); } }); }

  // ---------- Waving, dancing and laughing ----------
  function act(q, k) { q.act = { k, t: k === 'dance' ? 5 : 2.6 }; if (q === G.me) { tell('act', k); } if (dist(q, G.me) < 40) sfx(k === 'laugh' ? 'giggle' : k === 'dance' ? 'disco' : 'pop'); }
  function pose(q, dt) { const a = q.act, p = q.p; if (!a) return; a.t -= dt; const s = Math.sin(a.t * 11); if (a.t <= 0 || q.car) { q.act = null; p.flop.rotation.y = 0; return; } if (a.k === 'wave') { p.arms[1].rotation.set(0, 0, -2.7 + s * .45); } if (a.k === 'dance') { p.flop.rotation.y = Math.sin(a.t * 3) * 2.4; p.arms[0].rotation.set(0, 0, 1.8 + s * .8); p.arms[1].rotation.set(0, 0, -1.8 + s * .8); p.torso.rotation.z = s * .2; p.legs[0].rotation.x = s * .7; p.legs[1].rotation.x = -s * .7; } if (a.k === 'laugh') { p.torso.rotation.x = -.25 + s * .1; p.head.rotation.x = -.35 + Math.sin(a.t * 24) * .12; p.arms[0].rotation.set(-.9, 0, -.3); p.arms[1].rotation.set(-.9, 0, .3); } }

  // ---------- Name tags ----------
  function tag(q, name) {
    if (q.tagName !== name) { if (q.tag) { scene.remove(q.tag); q.tag.material.map.dispose(); q.tag.material.dispose(); q.tag = null; } q.tagName = name; if (name) { const c = document.createElement('canvas'); c.width = 320; c.height = 72; const g = c.getContext('2d'); g.font = '46px "Lilita One",Impact,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#1f2540'; g.strokeText(name, 160, 52); g.fillStyle = '#fff'; g.fillText(name, 160, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; q.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false })); q.tag.renderOrder = 5; scene.add(q.tag); } }
    if (q.tag) { const eye = G.cam.getWorldPosition(new THREE.Vector3()), d = Math.hypot(q.x - eye.x, q.z - eye.z), s = clamp(d / 11, 1, 9); q.tag.visible = q.quiet < 4 && (q.x > 2000 ? G.me.x > 2000 && Math.abs(q.x - G.me.x) < 80 : G.me.x < 2000); q.tag.scale.set(3.6 * s, .81 * s, 1); q.tag.position.set(q.x, q.y + (q.car ? q.car.def.h + 1 : 2.9 * (q.big || 1)) + s * .4, q.z); }
  }
  function gone(q) { for (const m of [q.tag, q.bub, q.pet?.g]) if (m) scene.remove(m); }

  // ---------- Day and night, rain and snow ----------
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), poolMat = new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending }), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 8, 6), lampMat, LAMPS.length), pools = new THREE.InstancedMesh(new THREE.CircleGeometry(5.5, 20).rotateX(-Math.PI / 2), poolMat, LAMPS.length);
  LAMPS.forEach(([x, z], i) => { O.position.set(x, 6, z); O.updateMatrix(); bulbs.setMatrixAt(i, O.matrix); O.position.y = .2; O.updateMatrix(); pools.setMatrixAt(i, O.matrix); }); bulbs.visible = pools.visible = false; scene.add(bulbs, pools);
  const DROPS = 260, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, 1.1, .035), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: .55 }), DROPS), snow = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 5, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }), DROPS), wet = Array.from({ length: DROPS }, () => [R(-16, 16), R(0, 18), R(-16, 16), R(0, 6)]); rain.frustumCulled = snow.frustumCulled = false; rain.visible = snow.visible = false; scene.add(rain, snow);
  const at = new THREE.Vector3(), c1 = new THREE.Color(), day = { a: new THREE.Color('#3f9fe8'), b: new THREE.Color(COLOURS.sky) }, night = { a: new THREE.Color('#0b1238'), b: new THREE.Color('#2b3a78') }, grey = new THREE.Color('#8fa6b8'); let time = DAY * .08, dark = 0, damp = 0;
  function sky(dt, force) {
    time += dt; const q = time / DAY % 1, wantDark = force ? 1 : clamp(Math.min((q - .6) / .05, (.97 - q) / .05), 0, 1), wantRain = !force && Math.floor(time / 75) % 5 === 3 ? 1 : 0; dark += clamp(wantDark - dark, -dt * .4, dt * .4); damp += clamp(wantRain - damp, -dt * .3, dt * .3);
    const { sun, hemi, dome, cloud } = G.light; sun.intensity = (3.1 - 2.55 * dark) * (1 - damp * .45); sun.color.set('#ffedc8').lerp(c1.set('#9db4ff'), dark); hemi.intensity = 1.6 - .85 * dark; GMAT.emissiveIntensity = dark * .85; bulbs.visible = pools.visible = dark > .25; poolMat.opacity = dark * .3; const u = dome.material.uniforms; u.a.value.copy(day.a).lerp(grey, damp * .7).lerp(night.a, dark); u.b.value.copy(day.b).lerp(grey, damp * .6).lerp(night.b, dark); scene.fog.color.copy(u.b.value); scene.background.copy(u.b.value); cloud.emissive.set('#a9bccb').lerp(c1.set('#1c2756'), Math.max(dark, damp * .4));
    const cam = G.cam.getWorldPosition(at), snowy = Math.hypot(cam.x - SNOW.x, cam.z - SNOW.z) < SNOW.r + 8; rain.visible = damp > .1 && !snowy; snow.visible = snowy; for (const [m, v, w] of [[rain, 24, 0], [snow, 2.6, 1]]) if (m.visible) { wet.forEach((p, i) => { p[1] -= v * dt; if (p[1] < 0) p[1] += 18; O.position.set(cam.x + p[0] + (w ? Math.sin(time * 1.3 + p[3]) * .8 : 0), Math.max(0, cam.y - 8) + p[1], cam.z + p[2]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; }
  }

  // ---------- Your own sounds. They stay on this phone and are never sent anywhere ----------
  const mine = {}, raw = {}; const db = () => new Promise((ok, no) => { const q = indexedDB.open('jelly-sounds', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const store = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('s', mode), q = f(t.objectStore('s')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = () => no(t.error); }); };
  let loaded = false; async function loadSounds() { if (loaded || !G.ac) return; loaded = true; for (const k in SOUNDS) try { const b = await store('readonly', s => s.get(k)); if (b) { raw[k] = b; mine[k] = await G.ac.decodeAudioData(b.slice(0)); } } catch {} drawSounds(); }
  let rec = null; async function record(k, b) {
    if (rec) return rec.stop(); G.audioOn(); const say2 = t => { $('sndText').textContent = t; };
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return say2('The game needs the microphone to record. Allow it, then try again.'); }
    const bits = [], r = new MediaRecorder(st); rec = r; b.textContent = 'Recording. Tap to stop'; b.classList.add('rec'); r.ondataavailable = e => bits.push(e.data); const t = setTimeout(() => r.state !== 'inactive' && r.stop(), 2500);
    r.onstop = async () => { clearTimeout(t); rec = null; st.getTracks().forEach(q => q.stop()); try { const buf = await new Blob(bits, { type: r.mimeType }).arrayBuffer(), keep = buf.slice(0); mine[k] = await G.ac.decodeAudioData(buf); raw[k] = keep; await store('readwrite', s => s.put(keep, k)); say2('Saved! It will play in the game.'); setTimeout(() => sfx(k), 200); } catch { say2('That did not record. Try again, a bit longer.'); } drawSounds(); }; r.start();
  }
  function drawSounds() { $('sndList').replaceChildren(...Object.entries(SOUNDS).map(([k, name]) => { const d = document.createElement('div'), mk = (t, f, c = 'hat') => { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = t; b.onclick = () => f(b); d.append(b); }; d.className = 'snd'; const s = document.createElement('b'); s.textContent = name; d.append(s); mk('Play', () => { G.audioOn(); sfx(k); }); mk(mine[k] ? 'Record again' : 'Record', b => record(k, b)); if (mine[k]) mk('Undo', async () => { delete mine[k]; await store('readwrite', s => s.delete(k)).catch(() => {}); drawSounds(); }); return d; })); }
  const playMine = k => { const b = mine[k]; if (!b || !G.ac) return false; const s = G.ac.createBufferSource(), g = G.ac.createGain(); g.gain.value = 1.3; s.buffer = b; s.connect(g).connect(G.out); s.start(); return true; };

  function step(dt) { boxStep(dt); goldStep(dt); const me = G.me; looks(me, has('giant'), has('shield'), dt); petStep(me, S.pet, dt); pose(me, dt); for (const q of mates.values()) if (q.to) { looks(q, q.pow?.includes('g'), q.pow?.includes('s'), dt); petStep(q, q.look[5], dt); pose(q, dt); tag(q, q.look[4]); } }
  return { dry() { rain.visible = snow.visible = bulbs.visible = pools.visible = false; }, step, sky, has, give, taken, boxes, addBox, act, gone, on, playMine, loadSounds, drawSounds, golds, flags: () => (has('giant') ? 'g' : '') + (has('shield') ? 's' : ''), get time() { return time; }, set time(v) { if (Math.abs(v - time) > 1.5) time = v; }, get dark() { return dark; } };
}
