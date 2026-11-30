// SOVRA core: the nations (the busiest memecoins on Solana, from Jupiter), the hourly war, the roll from a Solana
// block hash, and a small store (Upstash Redis over REST if it's set, otherwise this instance's memory).
const crypto = require("crypto");
const W = require("../assets/js/world.js");
const N_NATIONS = 24, LAND0 = 100, SPOILS = .2, HOUR = 3600e3;
const JUP = "https://lite-api.jup.ag/tokens/v2/";
const NOT_MEME = ["stocks", "rwa", "xstocks", "equities", "prestocks", "pre-ipo", "stablecoin", "lst"];
const SKIP = new Set(["So11111111111111111111111111111111111111112", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij"]);

function cfg(){ const e = process.env; return {
  rpcs: e.RPC_URL ? [e.RPC_URL] : ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"],
  store: (e.UPSTASH_REDIS_REST_URL || e.KV_REST_API_URL) && (e.UPSTASH_REDIS_REST_TOKEN || e.KV_REST_API_TOKEN) ? { url: e.UPSTASH_REDIS_REST_URL || e.KV_REST_API_URL, token: e.UPSTASH_REDIS_REST_TOKEN || e.KV_REST_API_TOKEN } : null,
  pad: e.SOVRA_PAD || null }; }
async function get(url, ms){ const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms || 8000);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { accept: "application/json" } }); if (!r.ok) throw new Error("http " + r.status); return await r.json(); } finally { clearTimeout(to); } }
let rid = 0; const refused = (st, m) => st === 401 || st === 403 || /blocked|personal token|forbidden/i.test(m || "");
async function rpc(method, params){ let last;
  for (const url of cfg().rpcs) for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++rid, method, params }) }); const j = await r.json().catch(() => ({}));
      if (refused(r.status, j.error && j.error.message)) { last = new Error("refused"); break; } if (r.status === 429 || r.status >= 500) throw new Error("the rpc is busy");
      if (j.error) { const e = new Error(j.error.message || "rpc error"); e.rpc = 1; e.code = j.error.code; throw e; } return j.result;
    } catch (e) { last = e; if (e.rpc) throw e; await new Promise(r => setTimeout(r, 250 * (i + 1))); } }
  throw last; }
const memo = new Map();
async function cached(k, ms, fn){ const m = memo.get(k); if (m && Date.now() - m.t < ms) return m.v; const v = await fn(); memo.set(k, { t: Date.now(), v }); return v; }

// ---------------------------------------------------------------- the store
const mem = new Map();
async function cmd(args){ const s = cfg().store; if (!s) { const [c, k, v, ...o] = args; if (c === "GET") return mem.has(k) ? mem.get(k) : null; if (c === "SET") { if (o.includes("NX") && mem.has(k)) return null; mem.set(k, v); return "OK"; } if (c === "DEL") { mem.delete(k); return 1; } return null; }
  const r = await fetch(s.url, { method: "POST", headers: { authorization: "Bearer " + s.token, "content-type": "application/json" }, body: JSON.stringify(args) }); const j = await r.json(); if (j.error) throw new Error("store: " + j.error); return j.result; }
const sget = async (k, d) => { const v = await cmd(["GET", k]); if (v == null) return d; try { return JSON.parse(v); } catch (e) { return d; } };
const sset = (k, v) => cmd(["SET", k, JSON.stringify(v)]);

// ---------------------------------------------------------------- the nations: the busiest memecoins on Solana right now
async function sol(){ return cached("sol", 30e3, async () => { try { const j = await get("https://lite-api.jup.ag/price/v3?ids=So11111111111111111111111111111111111111112", 5000); return +j.So11111111111111111111111111111111111111112.usdPrice || null; } catch (e) { return null; } }); }
// memecoins: tagged meme by Jupiter, or born on a launchpad (pump.fun, bonk.fun mints end in pump / bonk). Majors, defi, stocks and stables stay off the map
function isMeme(t){ const tags = t.tags || []; if (SKIP.has(t.id) || tags.some(x => NOT_MEME.includes(x))) return false; return tags.includes("meme") || (tags.includes("launchpad") && !tags.includes("defi")) || /(pump|bonk)$/.test(t.id); }
async function nations(){ return cached("nations", 60e3, async () => {
  const lists = await Promise.all(["toptraded/1h", "toptrending/1h", "toporganicscore/1h", "toptraded/24h"].map(p => get(JUP + p + "?limit=100", 8000).catch(() => [])));
  const by = new Map(); lists.flat().forEach(t => { if (t && t.id && !by.has(t.id)) by.set(t.id, t); });
  const vol = s => s ? (s.buyVolume || 0) + (s.sellVolume || 0) : 0;
  const out = [...by.values()].filter(t => isMeme(t) && (t.liquidity || 0) >= 40000 && (t.mcap || 0) >= 300000)
    .map(t => ({ mint: t.id, sym: String(t.symbol || "?").replace(/^\$+/, "").slice(0, 12) || "?", name: String(t.name || "").slice(0, 40), army: Math.round(vol(t.stats1h)), vol24: Math.round(vol(t.stats24h)), liq: Math.round(t.liquidity || 0), mcap: Math.round(t.mcap || 0), price: t.usdPrice || null, ch1h: t.stats1h ? t.stats1h.priceChange : null, holders: t.holderCount || null, organic: t.organicScore != null ? Math.round(t.organicScore) : null }))
    .sort((a, b) => b.army - a.army).slice(0, N_NATIONS);
  if (!out.length) throw new Error("can't read the nations right now");
  return out; }); }

// ---------------------------------------------------------------- the roll: the first block of the hour, hashed with the two nations
async function blockAt(sec){
  let hi = await rpc("getSlot", [{ commitment: "finalized" }]), thi = await rpc("getBlockTime", [hi]);
  if (thi < sec) return null; // the hour isn't in a finalized block yet
  let lo = Math.max(0, hi - Math.ceil((thi - sec) * 2.8) - 400), tlo = null;
  for (let k = 0; k < 6; k++) { try { tlo = await rpc("getBlockTime", [lo]); } catch (e) { lo += 1; continue; } if (tlo < sec) break; lo = Math.max(0, lo - 9000); }
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); let t; try { t = await rpc("getBlockTime", [mid]); } catch (e) { const b = await rpc("getBlocks", [mid, Math.min(hi, mid + 50)]); if (!b.length) { hi = mid; continue; } t = await rpc("getBlockTime", [b[0]]); if (t >= sec) { hi = b[0]; continue; } lo = b[0]; continue; } if (t >= sec) hi = mid; else lo = mid; }
  const b = await rpc("getBlock", [hi, { encoding: "json", transactionDetails: "none", rewards: false, maxSupportedTransactionVersion: 1 }]);
  return { slot: hi, hash: b.blockhash, time: b.blockTime };
}
function roll(hash, hour, a, b){ const h = crypto.createHash("sha256").update(hash + ":" + hour + ":" + a + ":" + b).digest(); return h.readUIntBE(0, 6) / 2 ** 48; }

// ---------------------------------------------------------------- the war: pairs are frozen the first time an hour is seen, then settled after it ends
const hourOf = t => Math.floor(t / HOUR);
async function lands(ns){ const L = await sget("sovra:land", {}); return ns.map(n => Object.assign({}, n, { land: L[n.mint] != null ? L[n.mint] : LAND0 })); }
async function pairsFor(h, ns){ const k = "sovra:pairs:" + h; let p = await sget(k, null); if (p) return p;
  const w = W.build(ns); p = W.pair(ns, w.adj).map(x => ({ a: x.a, b: x.b })); await cmd(["SET", k, JSON.stringify(p), "NX"]); return (await sget(k, p)); }
async function settle(now){
  const h = hourOf(now) - 1; const done = await sget("sovra:done", -1); if (done >= h) return null;
  const lock = await cmd(["SET", "sovra:lock:" + h, "1", "NX", "EX", 300]); if (lock !== "OK") return null;
  try {
    const pairs = await sget("sovra:pairs:" + h, null); if (!pairs || !pairs.length) { await sset("sovra:done", h); return null; }
    const blk = await blockAt((h + 1) * 3600); if (!blk) { await cmd(["DEL", "sovra:lock:" + h]); return null; }
    const ns = await nations(), by = Object.fromEntries(ns.map(n => [n.mint, n])), L = await sget("sovra:land", {}), log = await sget("sovra:wars", []), names = await sget("sovra:names", {});
    const res = pairs.map(({ a, b }) => { const A = by[a], B = by[b]; const ax = A ? A.army : 0, bx = B ? B.army : 0, p = W.odds(ax, bx), r = roll(blk.hash, h, a, b), win = r < p ? a : b, lose = win === a ? b : a;
      const la = L[lose] != null ? L[lose] : LAND0, take = Math.round(la * SPOILS * 100) / 100; L[lose] = Math.round((la - take) * 100) / 100; L[win] = Math.round(((L[win] != null ? L[win] : LAND0) + take) * 100) / 100;
      [A, B].forEach(n => { if (n) names[n.mint] = n.sym; });
      return { h, a, b, sa: A ? A.sym : names[a] || null, sb: B ? B.sym : names[b] || null, armyA: ax, armyB: bx, p: Math.round(p * 1e4) / 1e4, r: Math.round(r * 1e6) / 1e6, win, take, slot: blk.slot, hash: blk.hash }; });
    await sset("sovra:land", L); await sset("sovra:names", names); await sset("sovra:wars", res.concat(log).slice(0, 240)); await sset("sovra:done", h);
    return res;
  } catch (e) { await cmd(["DEL", "sovra:lock:" + h]).catch(() => {}); throw e; }
}
async function world(){ const now = Date.now(); await settle(now).catch(() => null);
  const ns = await lands(await nations()), h = hourOf(now), pairs = await pairsFor(h, ns), by = Object.fromEntries(ns.map(n => [n.mint, n]));
  const live = pairs.filter(p => by[p.a] && by[p.b]).map(p => ({ a: p.a, b: p.b, p: Math.round(W.odds(by[p.a].army, by[p.b].army) * 1e4) / 1e4 }));
  const wars = (await sget("sovra:wars", [])).slice(0, 48);
  return { t: now, hour: h, next: (h + 1) * HOUR, store: !!cfg().store, nations: ns, pairs: live, wars, sol: await sol(), spoils: SPOILS, land0: LAND0, pad: { live: !!cfg().pad } }; }
async function nation(mint){ const w = await world(), n = w.nations.find(x => x.mint === mint); if (!n) return null;
  const map = W.build(w.nations), fight = w.pairs.find(p => p.a === mint || p.b === mint) || null, rec = (await sget("sovra:wars", [])).filter(x => x.a === mint || x.b === mint);
  return { nation: n, tiles: map.count[mint] || 0, neighbours: (map.adj[mint] || []).map(m => w.nations.find(x => x.mint === m)).filter(Boolean).map(x => ({ mint: x.mint, sym: x.sym, army: x.army, land: x.land })),
    fight, wins: rec.filter(x => x.win === mint).length, losses: rec.filter(x => x.win !== mint).length, record: rec.slice(0, 24), next: w.next, rank: w.nations.slice().sort((a, b) => b.army - a.army).findIndex(x => x.mint === mint) + 1 }; }
async function verify(h, a, b){ const blk = await blockAt((h + 1) * 3600); if (!blk) return null; return { h, a, b, slot: blk.slot, hash: blk.hash, r: roll(blk.hash, h, a, b), input: blk.hash + ":" + h + ":" + a + ":" + b }; }
module.exports = { cfg, get, rpc, nations, world, nation, verify, roll, settle, blockAt, hourOf, cmd, sget, sset, mem, memo, isMeme, SPOILS, LAND0, HOUR };
