// the api against the mock chain, across hours
const M = require("./mock")(); const L = require("../api/_lib"), H = require("../api/sovra"), W = require("../assets/js/world.js"), crypto = require("crypto");
let ok = 0, bad = 0; const t = (c, n) => { c ? ok++ : (bad++, console.log("FAIL", n)); };
const call = qs => new Promise(res => { const out = {}; H({ url: "/api/sovra?" + qs, method: "GET" }, { set statusCode(v){ out.c = v; }, get statusCode(){ return out.c; }, setHeader(){}, end(b){ res({ code: out.c, body: JSON.parse(b) }); } }); });
const fresh = () => { L.memo.clear(); };
(async () => {
  let r = await call("a=config"); t(r.code === 200 && r.body.spoils === .2 && r.body.store === false, "config");
  r = await call("a=world"); const w = r.body;
  t(r.code === 200 && w.nations.length === 24, "24 nations");
  t(!w.nations.some(n => /NVDAx|TINY|USDC/.test(n.sym)), "stocks, tiny pools and stables are left out");
  t(w.nations.every((n, i, a) => !i || a[i - 1].army >= n.army) && w.nations[0].army === 20000 + 29 * 3000 + 18000 + 29 * 2500, "sorted by army = last-hour volume");
  t(w.nations.every(n => n.land === 100), "every nation starts with 100 land");
  t(w.pairs.length >= 8 && w.pairs.every(p => p.p > 0 && p.p < 1), "pairs with odds");
  const map = W.build(w.nations); t(w.pairs.every(p => map.adj[p.a].includes(p.b)), "only neighbours fight");
  t(new Set(w.pairs.flatMap(p => [p.a, p.b])).size === w.pairs.length * 2, "nobody fights twice in an hour");
  t(w.next === (Math.floor(M.now / 3600e3) + 1) * 3600e3 && w.wars.length === 0, "next war time, no wars yet");
  // the pairs are frozen for the hour even if the armies change
  M.coins[29].stats1h.buyVolume = 9e6; fresh(); r = await call("a=world"); t(JSON.stringify(r.body.pairs.map(p => [p.a, p.b])) === JSON.stringify(w.pairs.map(p => [p.a, p.b])), "pairs frozen for the hour");
  // the hour ends: the first world read settles it
  const h = Math.floor(M.now / 3600e3); M.now = (h + 1) * 3600e3 + 90e3; fresh(); r = await call("a=world");
  const wars = r.body.wars; t(wars.length === w.pairs.length && wars.every(x => x.h === h), "the hour settled: one result per pair");
  const sl = M.firstSlotAt((h + 1) * 3600); t(wars.every(x => x.slot === sl && x.hash === M.hashOf(sl)), "rolled on the first block of the next hour");
  const x0 = wars[0], r0 = crypto.createHash("sha256").update(x0.hash + ":" + h + ":" + x0.a + ":" + x0.b).digest().readUIntBE(0, 6) / 2 ** 48;
  t(Math.abs(r0 - x0.r) < 1e-6 && x0.win === (r0 < x0.p ? x0.a : x0.b), "the roll is sha256(hash:hour:a:b) and the winner follows the odds");
  const landNow = Object.fromEntries(r.body.nations.map(n => [n.mint, n.land])); t(Math.abs(landNow[x0.win] - 120) < .01 && Math.abs(landNow[x0.win === x0.a ? x0.b : x0.a] - 80) < .01, "winner takes 20% of the loser's land");
  t(Math.abs(r.body.nations.reduce((s, n) => s + n.land, 0) - 2400) < .05, "land is never made or lost, only taken");
  // settling twice does nothing
  fresh(); r = await call("a=world"); t(r.body.wars.length === wars.length, "an hour settles once");
  // verify recomputes the roll
  r = await call("a=verify&h=" + h + "&x=" + x0.a + "&y=" + x0.b); t(r.code === 200 && Math.abs(r.body.r - x0.r) < 1e-6 && r.body.slot === sl, "verify recomputes the roll " + JSON.stringify(r).slice(0,200));
  r = await call("a=verify&h=" + (h + 5) + "&x=" + x0.a + "&y=" + x0.b); t(r.code === 400, "verify refuses an hour that hasn't ended");
  // a nation page
  r = await call("a=nation&m=" + x0.win); t(r.code === 200 && r.body.wins === 1 && r.body.losses === 0 && r.body.tiles > 0 && r.body.neighbours.length > 0 && r.body.rank > 0, "nation: record, tiles, neighbours, rank");
  r = await call("a=nation&m=nope"); t(r.code === 400, "nation: bad address"); r = await call("a=nation&m=" + M.coins[90 - 60].id); t(r.code === 404, "nation: not on the map");
  // a quiet hour with no pairs moves on
  M.now += 3 * 3600e3; fresh(); r = await call("a=world"); t(r.code === 200 && r.body.wars.length >= wars.length, "skipped hours don't break anything");
  const lastW = r.body; r = await call("a=nope"); t(r.code === 400, "unknown action"); r = { body: lastW };
  // land shifts the map
  const big = W.build(r.body.nations.map(n => Object.assign({}, n, { land: n.mint === x0.win ? 400 : 100 }))), small = W.build(r.body.nations.map(n => Object.assign({}, n, { land: 100 })));
  t(big.count[x0.win] > small.count[x0.win], "more land, more tiles");
  t(JSON.stringify(W.build(r.body.nations).tiles) === JSON.stringify(W.build(r.body.nations.slice().reverse()).tiles), "the map is the same whatever the order");
  // jupiter down: a clear error, not a crash
  require("./mock")({ jupDown: 1 }); L.memo.clear(); r = await call("a=world"); t(r.code === 502 && /nations/.test(r.body.error), "jupiter down: honest error");
  console.log(ok + " pass, " + bad + " fail"); process.exit(bad ? 1 : 0);
})();
