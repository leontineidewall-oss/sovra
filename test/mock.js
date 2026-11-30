// a fake Jupiter + Solana so SOVRA runs end to end offline. Time is movable: mock.now
module.exports = function(opts){
  opts = opts || {}; const S = require("../api/_sol"); const kp = s => S.keypair(S.sha(s)).pub;
  const M = { now: Date.UTC(2026, 11, 1, 10, 20, 0), calls: [] }; const realNow = Date.now; Date.now = () => M.now;
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const tok = (i, o) => Object.assign({ id: kp("coin" + i), symbol: "C" + i, name: "Coin " + i, tags: ["meme", "verified"], liquidity: 90000 + i * 1000, mcap: 2e6 + i * 1e5, usdPrice: .001 * (i + 1), holderCount: 1000 + i, organicScore: 50 + i,
    stats1h: { buyVolume: 20000 + i * 3000, sellVolume: 18000 + i * 2500, priceChange: i % 3 - 1 }, stats24h: { buyVolume: 4e5 + i * 1e4, sellVolume: 3.8e5 } }, o || {});
  M.coins = Array.from({ length: 30 }, (_, i) => tok(i));
  M.coins.push(tok(90, { tags: ["stocks", "rwa", "verified"], symbol: "NVDAx" })); M.coins.push(tok(91, { liquidity: 1000, symbol: "TINY" })); M.coins.push(tok(92, { id: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC" }));
  // the chain: one slot every 400 ms from a known start, a few skipped
  const T0 = Date.UTC(2026, 11, 1, 0, 0, 0) / 1000, S0 = 400000000; const slotTime = sl => T0 + (sl - S0) * .4, skipped = sl => sl % 97 === 13;
  M.hashOf = sl => S.b58e(S.sha("block" + sl));
  global.fetch = async (url, o) => { M.calls.push(String(url)); const ok = j => ({ ok: true, status: 200, json: async () => j });
    if (opts.jupDown && /lite-api\.jup\.ag\/tokens/.test(url)) return { ok: false, status: 503, json: async () => ({}) };
    if (/lite-api\.jup\.ag\/tokens\/v2\/toptraded/.test(url)) return ok(M.coins.slice(0, 20));
    if (/lite-api\.jup\.ag\/tokens\/v2\/toptrending/.test(url)) return ok(M.coins.slice(10));
    if (/lite-api\.jup\.ag\/tokens\/v2\//.test(url)) return ok([]);
    if (/price\/v3/.test(url)) return ok({ So11111111111111111111111111111111111111112: { usdPrice: 140.5 } });
    const b = JSON.parse(o.body), p = b.params; const now = Date.now() / 1000; const tip = S0 + Math.floor((now - 31 - T0) / .4);
    const err = m => ok({ error: { code: -32009, message: m } });
    switch (b.method) {
      case "getSlot": return ok({ result: tip });
      case "getBlockTime": if (p[0] > tip) return err("not available"); if (skipped(p[0])) return err("Slot " + p[0] + " was skipped"); return ok({ result: Math.floor(slotTime(p[0])) });
      case "getBlocks": { const out = []; for (let x = p[0]; x <= Math.min(p[1], tip); x++) if (!skipped(x)) out.push(x); return ok({ result: out }); }
      case "getBlock": if (skipped(p[0])) return err("skipped"); return ok({ result: { blockhash: M.hashOf(p[0]), blockTime: Math.floor(slotTime(p[0])) } });
    }
    return ok({ result: null }); };
  M.firstSlotAt = sec => { for (let sl = S0 + Math.floor((sec - T0) / .4) - 5; ; sl++) if (!skipped(sl) && Math.floor(slotTime(sl)) >= sec) return sl; };
  M.restore = () => { Date.now = realNow; };
  return M;
};
