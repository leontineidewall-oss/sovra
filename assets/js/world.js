// SOVRA world: the same map on the server and in the browser. A fixed hex continent; every nation gets a capital
// from its mint, and land is shared out by each nation's land score. Pure and deterministic: same input, same map.
(function(root){
const COLS = 46, ROWS = 26;
// a tiny seeded noise for the coastline, fixed forever
function mulberry(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R0 = mulberry(1907), G = []; for (let i = 0; i < 64 * 64; i++) G.push(R0());
const gv = (x, y) => G[((y & 63) << 6) | (x & 63)];
function vn(x, y){ const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = gv(xi, yi), b = gv(xi + 1, yi), c = gv(xi, yi + 1), d = gv(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 5, y * 2.1) * .3 + vn(x * 4.3, y * 4.3 + 9) * .15;
// odd-r offset hexes
const toCube = (c, r) => { const x = c - (r - (r & 1)) / 2, z = r; return [x, -x - z, z]; };
const hdist = (a, b) => { const p = toCube(a.c, a.r), q = toCube(b.c, b.r); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); };
const NB = r => (r & 1) ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
let LAND = null;
function land(){
  if (LAND) return LAND; const t = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const nx = (c + (r & 1) * .5) / COLS - .5, ny = r / ROWS - .5, e = Math.sqrt(nx * nx * 1.1 + ny * ny * 2.6);
    const v = fbm(c / 7.5, r / 6) + .62 - e * 1.12; if (v > .5) t.push({ c, r, i: t.length });
  }
  // keep only the main continent: stray islands make lonely capitals
  const key = x => x.c + "," + x.r; let at = new Map(t.map(x => [key(x), x])); const nbs = x => NB(x.r).map(([dc, dr]) => at.get((x.c + dc) + "," + (x.r + dr))).filter(Boolean);
  const seen = new Set(); let best = []; t.forEach(x => { if (seen.has(key(x))) return; const comp = [], q = [x]; seen.add(key(x)); while (q.length) { const y = q.pop(); comp.push(y); nbs(y).forEach(z => { if (!seen.has(key(z))) { seen.add(key(z)); q.push(z); } }); } if (comp.length > best.length) best = comp; });
  const keep = new Set(best.map(key)), u = t.filter(x => keep.has(key(x))).map((x, i) => ({ c: x.c, r: x.r, i }));
  at = new Map(u.map(x => [key(x), x])); u.forEach(x => { x.nb = nbs(x).map(y => y.i); });
  return (LAND = u);
}
function h32(s){ let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// build the world for a set of nations: [{ mint, land }]
function build(nations){
  const L = land(), list = nations.slice().sort((a, b) => a.mint < b.mint ? -1 : 1), caps = [];
  let D = 5; for (const n of list) { let k = h32(n.mint) % L.length, tries = 0, spot = null;
    while (tries < L.length * 3) { const t = L[(k + tries * 7919) % L.length]; if (caps.every(c => hdist(c.t, t) >= D)) { spot = t; break; } tries++; if (tries % L.length === 0) D = Math.max(1, D - 1); }
    caps.push({ mint: n.mint, t: spot || L[k], w: Math.sqrt(Math.max(1, n.land || 100) / 100) }); }
  // weighted growth: a tile belongs to the capital with the smallest distance / weight. Ties go to the lower mint
  const owner = L.map(t => { let best = -1, bd = 1e9; caps.forEach((c, i) => { const d = (hdist(c.t, t) + .01) / c.w; if (d < bd - 1e-9) { bd = d; best = i; } }); return best; });
  const tiles = L.map((t, i) => ({ c: t.c, r: t.r, o: caps[owner[i]] ? caps[owner[i]].mint : null }));
  const adj = {}; list.forEach(n => { adj[n.mint] = new Set(); });
  L.forEach((t, i) => t.nb.forEach(j => { const a = tiles[i].o, b = tiles[j].o; if (a && b && a !== b) { adj[a].add(b); adj[b].add(a); } }));
  const count = {}; tiles.forEach(t => { if (t.o) count[t.o] = (count[t.o] || 0) + 1; });
  return { cols: COLS, rows: ROWS, tiles, caps: caps.map(c => ({ mint: c.mint, c: c.t.c, r: c.t.r })), adj: Object.fromEntries(Object.entries(adj).map(([k, v]) => [k, [...v].sort()])), count };
}
// the hour's fights: strongest first, each picks its strongest free neighbour
function pair(nations, adj){
  const by = Object.fromEntries(nations.map(n => [n.mint, n])), order = nations.slice().sort((a, b) => b.army - a.army || (a.mint < b.mint ? -1 : 1)), used = new Set(), out = [];
  for (const n of order) { if (used.has(n.mint)) continue; const opts = (adj[n.mint] || []).filter(m => by[m] && !used.has(m)).sort((a, b) => by[b].army - by[a].army || (a < b ? -1 : 1));
    if (!opts.length) continue; const m = opts[0]; used.add(n.mint); used.add(m); out.push({ a: n.mint, b: m }); }
  return out;
}
const odds = (a, b) => (a + b) > 0 ? a / (a + b) : .5;
const api = { build, pair, odds, land, hdist, COLS, ROWS };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SovWorld = api;
})(typeof window !== "undefined" ? window : globalThis);
