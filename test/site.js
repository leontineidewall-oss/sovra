// end to end in a real browser on the mock chain, with a fake wallet
const { chromium } = require("playwright"); const { srv, M } = require("./server"); const path = require("path");
let ok = 0, bad = 0; const t = (c, n) => { c ? ok++ : (bad++, console.log("FAIL", n)); };
const U = "http://localhost:4441";
srv.listen(4441, async () => {
  const b = await chromium.launch(), errs = [];
  const page = async (url, o) => { o = o || {}; const p = await (await b.newContext({ viewport: o.vp || { width: 1440, height: 900 } })).newPage();
    p.on("pageerror", e => errs.push(url + " " + e.message)); p.on("console", m => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) errs.push(url + " console " + m.text()); });
    await p.addInitScript(w => { window.phantom = { solana: { async connect(){ return { publicKey: { toString: () => w } }; }, async disconnect(){} } }; }, M.coins[0].id);
    await p.goto(U + url); await p.waitForTimeout(o.wait || 1800); return p; };
  const txt = (p, s) => p.textContent(s);
  // the gate
  let p = await page("/", { wait: 2600 });
  t(/24 nations/.test(await txt(p, "#gline")) && /next war \d\d:\d\d/.test(await txt(p, "#gline")), "gate: live line");
  const gd = await p.evaluate(() => { const c = document.querySelector("#gate"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 40) if (d[i] > 0) n++; return n; }); t(gd > 500, "gate: the name in dots draws");
  await p.mouse.move(700, 420); await p.mouse.click(300, 800); await p.keyboard.type("sovra"); await p.waitForTimeout(400);
  await p.click("#enter"); await p.waitForTimeout(2200); t(p.url().endsWith("/home"), "gate: enter dives to home");
  p = await page("/home");
  t((await txt(p, "#s1")) === "24" && +(await txt(p, "#s2")) >= 8, "home: live strip");
  t(/^\d\d:\d\d$/.test(await txt(p, "#s3")), "home: the bell counts down");
  t((await p.$$("#board .br")).length === +(await txt(p, "#s2")), "home: the board lists this hour's wars"); await p.waitForTimeout(1200);
  t(/\$C\d+/.test((await txt(p, "#board")).replace(/\s/g, "")), "home: the board flaps to tickers");
  t(/\$C\d+.*army/.test(await txt(p, "#tape")), "home: the tape");
  await p.evaluate(() => document.querySelector("#odds").scrollIntoView()); await p.click("#mroll"); await p.waitForTimeout(2000); t(/wins/.test(await txt(p, "#mv")) && /practice roll/.test(await txt(p, "#mr")), "home: the odds machine rolls");
  await p.$eval("#ra", e => { e.value = 1000; e.dispatchEvent(new Event("input")); }); await p.$eval("#rb", e => { e.value = 1; e.dispatchEvent(new Event("input")); }); t(/100%/.test(await txt(p, "#mo")), "home: odds follow the armies");
  await p.evaluate(() => document.querySelector("#api").scrollIntoView()); await p.waitForTimeout(1500); t(/"nations"/.test(await txt(p, "#cout")) && /200/.test(await txt(p, "#cout")), "home: the console runs world");
  await p.click('#ctabs [data-c="config"]'); await p.waitForTimeout(800); t(/"spoils"/.test(await txt(p, "#cout")), "home: the console runs config");
  t((await p.$$("#rail a")).length >= 8, "home: the section rail");
  t(/live · 24 nations/.test(await txt(p, "#ltxt")), "home: live pill");
  t(/no war on the record yet/.test(await txt(p, "#lastwar")), "home: honest empty record");
  const px = await p.evaluate(() => { const c = document.querySelector("#minimap"), x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 50) if (d[i] > 0) n++; return n; }); t(px > 200, "home: the minimap draws");
  const gp = await p.evaluate(() => { const c = document.querySelector("#globe"), x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 50) if (d[i] > 0) n++; return n; }); t(gp > 200, "home: the globe draws");
  // terminal
  await p.keyboard.press("/"); await p.waitForTimeout(300); const run = async c => { await p.fill("#termpop input", c); await p.press("#termpop input", "Enter"); await p.waitForTimeout(800); return txt(p, "#termpop .tb"); };
  t(/war/.test(await run("help")), "terminal: help"); t(/\$C\d+.*army/.test(await run("world")), "terminal: world"); t(/vs/.test(await run("war")), "terminal: war"); t(/nation.*\$C29/.test(await run("nation $C29")), "terminal: nation"); t(/no nation called/.test(await run("nation $ZZZ")), "terminal: unknown nation");
  // an hour passes: the record fills
  await (await b.newPage()).goto(U + "/__hour"); p = await page("/home", { wait: 2500 }); t(/winner/.test(await txt(p, "#lastwar")) && /block/.test(await txt(p, "#lastwar")), "home: the last war on record after the hour");
  // the map
  p = await page("/map", { wait: 2500 }); t((await p.$$("#list .kv")).length === 24, "map: 24 nations listed");
  t((await p.$$("#log a")).length > 0, "map: the record");
  await p.click("#list .kv"); await p.waitForTimeout(900); t(/army · last hour/.test(await txt(p, "#nat")) && /rank 1/.test(await txt(p, "#nat")), "map: a nation's file");
  t(p.url().includes("/map?n="), "map: selection in the url");
  const nb = await p.$("#nat [data-n]"); if (nb) { await nb.click(); await p.waitForTimeout(900); } t(nb && /army/.test(await txt(p, "#nat")), "map: jump to a neighbour");
  // click on the canvas selects a nation
  const box = await (await p.$("#map")).boundingBox(); let hitOk = false; for (const [fx, fy] of [[.5, .5], [.4, .5], [.6, .45], [.5, .6]]) { await p.mouse.click(box.x + box.width * fx, box.y + box.height * fy); await p.waitForTimeout(500); if (/rank \d+/.test(await txt(p, "#nat"))) { hitOk = true; break; } } t(hitOk, "map: click the map to select");
  p = await page("/map?n=" + M.coins[29].id, { wait: 2500 }); t(/\$C29/.test(await txt(p, "#nat")), "map: deep link to a nation");
  // launch
  p = await page("/launch"); t(/opens soon/.test(await txt(p, "#pst")), "launch: honest pad status");
  await p.click("#go"); t(/add an image/.test(await txt(p, "#st")), "launch: needs an image");
  await p.setInputFiles("#img", path.join(__dirname, "../favicon.png")); await p.waitForTimeout(300); await p.click("#go"); t(/give your nation a name/.test(await txt(p, "#st")), "launch: needs a name");
  await p.fill("#name", "Test Nation"); await p.fill("#ticker", "tn$1"); await p.waitForTimeout(100); t((await p.inputValue("#ticker")) === "TN1" && (await txt(p, "#psym")) === "$TN1", "launch: ticker cleaned, preview live");
  await p.fill("#xurl", "nope"); await p.click("#go"); t(/doesn't look like/.test(await txt(p, "#st")), "launch: checks the x link"); await p.fill("#xurl", "https://x.com/sovra");
  await p.click("#go"); await p.waitForTimeout(300); await p.click("#wmodal button[data-i]"); await p.waitForTimeout(800); t(/opens soon\. nothing was signed/.test(await txt(p, "#st")), "launch: stops honestly before the wallet signs");
  // docs, 404
  p = await page("/docs"); t(/sha256/.test(await txt(p, "body")) && /verify/.test(await txt(p, "body")), "docs");
  p = await page("/nowhere"); t(/off the map/.test(await txt(p, "body")), "404");
  // verify a real war through the api
  p = await page("/map", { wait: 2000 }); const v = await p.evaluate(async () => { const w = await (await fetch("/api/sovra?a=world")).json(); const x = w.wars[0]; const r = await (await fetch("/api/sovra?a=verify&h=" + x.h + "&x=" + x.a + "&y=" + x.b)).json(); return Math.abs(r.r - x.r) < 1e-6; }); t(v, "verify matches the record");
  for (const u of ["/", "/home", "/map", "/launch", "/docs"]) { const q = await page(u, { vp: { width: 390, height: 844 }, wait: 2200 }); const w = await q.evaluate(() => document.documentElement.scrollWidth); t(w <= 390, "mobile width " + u + " " + w); }
  t(errs.length === 0, "no page errors:\n" + errs.join("\n"));
  console.log(ok + " pass, " + bad + " fail"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
