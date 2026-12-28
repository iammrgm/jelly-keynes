// Unpacks the free models in kits.js
import * as THREE from 'three';
import { mergeGeometries } from './utils/BufferGeometryUtils.js';
import { KITS, TEX } from './kits.js';
const mats = {}, geos = {}, loader = new THREE.TextureLoader();
export const kitMat = k => { if (!mats[k]) { const t = loader.load('data:image/png;base64,' + TEX[k]); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mats[k] = new THREE.MeshLambertMaterial({ map: t }); } return mats[k]; };
export function kitGeo(name) {
  if (geos[name]) return geos[name]; const [n, ni, s, data] = KITS[name], b = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(b, 0, n * 3), v => v / 32767 * s), 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(new Uint16Array(b, n * 6, n * 2), v => v / 65535), 2)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(b, n * 10 + ni * 2, n * 3), v => v / 127), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, n * 10, ni), 1));
  g.computeBoundingBox(); g.computeBoundingSphere(); return geos[name] = g;
}
const O = new THREE.Object3D(), at = (x, y, z, r, s) => { O.position.set(x, y, z); O.rotation.set(0, r, 0); O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
// many copies of one model
export function kitMany(name, list) { const m = new THREE.InstancedMesh(kitGeo(name), kitMat(name.split('/')[0]), list.length); list.forEach((l, i) => m.setMatrixAt(i, at(l.x, l.y || 0, l.z, l.r || 0, l.s || 1))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); return m; }
// a few different models joined into one group, for rooms: [name, x, y, z, turn, size]
export function kitGroup(list) { const g = new THREE.Group(), by = {}; for (const [name, x, y, z, r = 0, s = 1] of list) (by[name.split('/')[0]] ||= []).push(kitGeo(name).clone().applyMatrix4(at(x, y, z, r, s))); for (const k in by) { const m = new THREE.Mesh(mergeGeometries(by[k]), kitMat(k)); m.castShadow = m.receiveShadow = true; g.add(m); by[k].forEach(q => q.dispose()); } return g; }
export const kitSize = name => { const b = kitGeo(name).boundingBox; return [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; };
