// Playing together. Phones talk straight to each other. The first phone is the "host": it runs the aliens and the story,
// and the others follow it. A free public service (PeerJS) only introduces the phones to each other, using the game code.
export const net = { on: false, host: false, guest: false, id: 0, code: '' };
const LETTERS = 'BCDFGHJKMNPQRTVWXZ', PRE = 'jelly-keynes-', MAX = 3;
let peer = null, hear = () => {}, links = new Map(), nextId = 1;
const lib = () => globalThis.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('./lib/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.append(s); });
const make = id => new Promise((ok, no) => { const p = id ? new Peer(id, globalThis.PEER_SERVER) : new Peer(globalThis.PEER_SERVER); const t = setTimeout(() => { p.destroy(); no(new Error('slow')); }, 12000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(e); }); });
export const cleanCode = s => String(s).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

// Messages are lists: [who it is from, what it is, ...details]
export function tell(what, ...a) { if (!net.on) return; const m = [net.id, what, ...a]; for (const c of links.values()) if (c.open) c.send(m); }
export function tellOne(id, what, ...a) { const c = links.get(id); if (c?.open) c.send([net.id, what, ...a]); }
const RELAY = new Set(['me', 'shot', 'fling', 'pop', 'took', 'act', 'gotme', 'bop']);                 // the host passes these on to the other guests

export function kick(id) { const c = links.get(id); if (c) c.close(); }
export function revive() { if (net.host && peer?.disconnected && !peer.destroyed) try { peer.reconnect(); } catch {} }     // after the phone has been asleep
export async function hostGame(onMessage, keep, slow = () => {}) {
  await lib(); hear = onMessage; const p0 = peer; p0?.destroy();
  for (let go = 0; ; go++) { const code = keep && go < 9 ? keep : Array.from(crypto.getRandomValues(new Uint32Array(5)), n => LETTERS[n % LETTERS.length]).join(''); try { peer = await make(PRE + code); net.code = code; break; } catch (e) { if (e.type !== 'unavailable-id' || go > 12) throw e; if (keep && go < 9) { slow(); await new Promise(r => setTimeout(r, 2500)); } } }
  Object.assign(net, { on: true, host: true, guest: false, id: 0 }); links = new Map(); nextId = 1;
  peer.on('connection', c => {
    let id = 0; c.on('open', () => { if (links.size >= MAX) { c.send([0, 'full']); setTimeout(() => c.close(), 600); return; } id = nextId++; links.set(id, c); c.send([0, 'hello', id]); hear(id, 'join', []); });
    c.on('data', m => { if (!id || !Array.isArray(m) || typeof m[1] !== 'string') return; m[0] = id; if (RELAY.has(m[1])) for (const [i, o] of links) if (i !== id && o.open) o.send(m); hear(id, m[1], m.slice(2)); });
    const bye = () => { if (links.delete(id)) { for (const o of links.values()) if (o.open) o.send([0, 'left', id]); hear(id, 'left', [id]); } }; c.on('close', bye); c.on('error', bye);
  });
  peer.on('disconnected', () => { if (net.host) try { peer.reconnect(); } catch {} });     // keeps the code working for late joiners
  return net.code;
}
export async function joinGame(code, onMessage) {
  await lib(); hear = onMessage; peer?.destroy(); peer = await make();
  return new Promise((ok, no) => {
    const c = peer.connect(PRE + cleanCode(code), { reliable: true, serialization: 'json' }), fail = why => { clearTimeout(t); if (!net.on) { peer?.destroy(); peer = null; } no(new Error(why)); }, t = setTimeout(() => fail('slow'), 15000);
    peer.on('error', e => fail(e.type === 'peer-unavailable' ? 'nogame' : 'slow'));
    c.on('data', m => { if (!Array.isArray(m)) return; if (m[1] === 'full') return fail('full'); if (m[1] === 'bye') { stop(); return hear(0, 'ended', ['bye']); } if (m[1] === 'hello') { clearTimeout(t); Object.assign(net, { on: true, host: false, guest: true, id: m[2], code: cleanCode(code) }); links = new Map([[0, c]]); return ok(m[2]); } if (net.on) hear(m[0], m[1], m.slice(2)); });
    c.on('close', () => { if (net.guest) { stop(); hear(0, 'ended', []); } });
  });
}
export function stop() { Object.assign(net, { on: false, host: false, guest: false, id: 0, code: '' }); const p = peer; peer = null; links = new Map(); p?.destroy(); }
