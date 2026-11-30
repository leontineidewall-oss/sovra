const { chromium } = require("playwright"); const { srv, M } = require("./server"); const OUT = process.argv[2] || "/tmp";
srv.listen(4442, async () => { const b = await chromium.launch(); await (await b.newPage()).goto("http://localhost:4442/__hour");
  const shot = async (url, name, o) => { o = o || {}; const p = await b.newPage({ viewport: o.vp || { width: 1440, height: 900 } }); await p.goto("http://localhost:4442" + url); await p.waitForTimeout(o.wait || 3000); if (o.act) await o.act(p); await p.screenshot({ path: OUT + "/" + name + ".png", fullPage: !!o.full }); await p.close(); };
  await shot("/", "home"); await shot("/", "home-full", { full: true, act: async p => { for (let y = 0; y < 8000; y += 600) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(120); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500); } });
  await shot("/map?n=" + M.coins[29].id, "map"); await shot("/launch", "launch"); await shot("/", "m-home", { vp: { width: 390, height: 844 } }); await shot("/map", "m-map", { vp: { width: 390, height: 844 } });
  await b.close(); srv.close(); });
