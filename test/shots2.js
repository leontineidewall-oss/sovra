const { chromium } = require("playwright"); const { srv, M } = require("./server"); const OUT = process.argv[2] || "/tmp";
srv.listen(4443, async () => { const b = await chromium.launch();
  const shot = async (url, name, o) => { o = o || {}; const p = await b.newPage({ viewport: o.vp || { width: 1440, height: 900 } }); await p.goto("http://localhost:4443" + url); await p.waitForTimeout(o.wait || 3000); if (o.act) await o.act(p); await p.screenshot({ path: OUT + "/" + name + ".png" }); await p.close(); };
  await shot("/", "gate", { wait: 3500, act: async p => { await p.mouse.move(520, 380); await p.waitForTimeout(300); } });
  await shot("/", "gate-m", { vp: { width: 390, height: 844 }, wait: 3500 });
  for (const s of ["war", "odds", "api"]) await shot("/home", "h-" + s, { act: async p => { await p.evaluate(i => document.querySelector("#" + i).scrollIntoView(), s); await p.waitForTimeout(2200); if (s === "odds") { await p.click("#mroll"); await p.waitForTimeout(2000); } } });
  await b.close(); srv.close(); });
