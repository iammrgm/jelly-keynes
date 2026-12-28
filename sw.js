// Keeps a copy of the game on the phone so it opens without internet. Online, you always get the newest version.
const NAME = 'jelly-keynes';
const FILES = ['./', 'index.html', 'game.js', 'net.js', 'extras.js', 'kit.js', 'kits.js', 'outer.js', 'rooms.js', 'life.js', 'vr.js', 'games.js', 'world.js', 'actors.js', 'settings.js', 'models.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'lib/three.module.js', 'lib/three.core.js', 'lib/GLTFLoader.js', 'lib/peerjs.min.js', 'utils/BufferGeometryUtils.js', 'utils/SkeletonUtils.js', 'models/City-Builder/Textures/colormap.png', 'models/3D-Platformer/Textures/colormap.png', 'models/Racing/Textures/colormap.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /fonts\.(googleapis|gstatic)\.com$/.test(u.host);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  e.respondWith(caches.open(NAME).then(async c => {
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r; throw err; }
  }));
});
