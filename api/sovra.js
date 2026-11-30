// one endpoint: /api/sovra?a=world|nation|verify|config
const L = require("./_lib"), S = require("./_sol");
function send(res, code, body, age){ res.statusCode = code; res.setHeader("content-type", "application/json; charset=utf-8"); res.setHeader("cache-control", age ? "public, s-maxage=" + age + ", stale-while-revalidate=" + age * 2 : "no-store"); res.end(JSON.stringify(body)); }
const q = (req, k) => (new URL(req.url, "http://x").searchParams.get(k) || "").trim();
const A = {
  async config(){ const c = L.cfg(); return [200, { spoils: L.SPOILS, land0: L.LAND0, hourMs: L.HOUR, store: !!c.store, pad: { live: !!c.pad }, nations: 24 }, 300]; },
  async world(){ return [200, await L.world(), 15]; },
  async nation(req){ const m = q(req, "m"); if (!S.isAddr(m)) return [400, { error: "that isn't a coin address" }]; const n = await L.nation(m); return n ? [200, n, 15] : [404, { error: "that coin isn't a nation on the map right now" }]; },
  async verify(req){ const h = parseInt(q(req, "h"), 10), a = q(req, "x"), b = q(req, "y"); if (!(h > 0) || !S.isAddr(a) || !S.isAddr(b)) return [400, { error: "verify needs h, x and y" }];
    if ((h + 1) * L.HOUR > Date.now()) return [400, { error: "that hour hasn't ended yet" }]; const v = await L.verify(h, a, b); return v ? [200, v, 3600] : [503, { error: "that block isn't final yet" }]; },
};
module.exports = async (req, res) => { const a = A[q(req, "a")]; if (!a) return send(res, 400, { error: "unknown action" });
  try { const [code, b, age] = await a(req); send(res, code, b, code === 200 ? age : 0); } catch (e) { send(res, 502, { error: (e && e.message) || "unavailable right now" }); } };
