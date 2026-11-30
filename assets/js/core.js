// sovra · shared: helpers, the api, the hour clock, wallets (connect and sign, nothing else), the sound, the nav, the terminal
(function(){
const S = window.SOV = {};
const $ = S.$ = (s, r) => (r || document).querySelector(s), $$ = S.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
S.esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
S.short = (a, n) => a ? a.slice(0, n || 4) + "…" + a.slice(-(n || 4)) : "—";
S.num = (v, d) => v == null || isNaN(v) ? "—" : Number(v).toLocaleString("en-US", { maximumFractionDigits: d == null ? 2 : d });
S.big = v => v == null || isNaN(v) ? "—" : v >= 1e9 ? (v / 1e9).toFixed(2) + "B" : v >= 1e6 ? (v / 1e6).toFixed(2) + "M" : v >= 1e3 ? (v / 1e3).toFixed(1) + "K" : S.num(v, v < 1 ? 4 : 0);
S.usd = v => v == null || isNaN(v) ? "—" : "$" + (v >= 1000 ? S.big(v) : v >= 1 ? S.num(v, 2) : Number(v).toPrecision(2));
S.pct = v => v == null || isNaN(v) ? "—" : Math.round(v * 100) + "%";
S.isAddr = s => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s || "");
S.solscan = (k, v) => "https://solscan.io/" + k + "/" + v;
S.RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
S.api = async (a, qs) => { try { const r = await fetch("/api/sovra?a=" + a + (qs ? "&" + qs : ""), { headers: { accept: "application/json" } }); const j = await r.json().catch(() => ({ error: "the server sent something unreadable" })); if (!r.ok && !j.error) j.error = "unavailable right now"; return j; } catch (e) { return { error: "can't reach sovra right now" }; } };
S.toast = m => { let t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); } t.textContent = m; t.classList.add("on"); clearTimeout(S._t); S._t = setTimeout(() => t.classList.remove("on"), 2600); };
S.copy = (txt, el) => { try { navigator.clipboard.writeText(txt); } catch (e) {} S.toast("copied " + (txt.length > 20 ? S.short(txt, 6) : txt)); };
S.store = { get: k => { try { return localStorage.getItem("sovra:" + k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem("sovra:" + k, v); } catch (e) {} } };
// the mark: the world inside the hour
S.MARK = '<svg class="mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="22" fill="none" stroke="#f1f2f6" stroke-width="3.2" stroke-dasharray="1.6 3.6"/><path d="M32 4a28 28 0 0 1 24.2 42" fill="none" stroke="#ff3d5a" stroke-width="4" stroke-linecap="round"/><path d="M24 22l9-3 7 6-2 9-9 3-6-6z" fill="#ff3d5a"/><circle cx="56.2" cy="46" r="3.2" fill="#ff3d5a"/></svg>';
// the hour: everything on the site counts down to the top of the next one
S.mmss = ms => { ms = Math.max(0, ms); const m = Math.floor(ms / 60e3), s = Math.floor(ms / 1e3) % 60; return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0"); };
S.hourFrac = () => (Date.now() % 3600e3) / 3600e3;
S.nextWar = () => (Math.floor(Date.now() / 3600e3) + 1) * 3600e3;
// a calm palette for nations: shades of white, by rank
S.tone = i => { const v = [244, 150, 205, 120, 228, 172, 136, 214, 160, 236, 128, 190][i % 12]; return "rgb(" + v + "," + v + "," + Math.min(255, v + 8) + ")"; };

// ---------------------------------------------------------------- wallets
const PROV = [["Phantom", () => window.phantom && window.phantom.solana, "https://phantom.com/download"], ["Solflare", () => window.solflare && window.solflare.isSolflare ? window.solflare : null, "https://solflare.com/download"], ["Backpack", () => (window.backpack && window.backpack.solana) || null, "https://backpack.app/download"]];
S.wallet = null; S.provider = null;
S.pickWallet = () => new Promise((ok, no) => { let m = $("#wmodal"); if (!m) { m = document.createElement("div"); m.id = "wmodal"; m.className = "modal"; document.body.appendChild(m); }
  m.innerHTML = '<div class="box"><h3>Connect a wallet</h3><p>SOVRA only asks your wallet to connect. Every launch is signed by you, in your wallet.</p><div class="wl">' + PROV.map(([n, f, url], i) => f() ? '<button data-i="' + i + '">' + n + "<small>detected</small></button>" : '<a href="' + url + '" target="_blank" rel="noopener">' + n + "<small>install ↗</small></a>").join("") + '</div><button class="btn sm" style="margin-top:14px;width:100%" data-x>cancel</button></div>';
  m.classList.add("on"); const close = () => m.classList.remove("on");
  m.onclick = async e => { if (e.target === m || e.target.closest("[data-x]")) { close(); return no(new Error("cancelled")); } const b = e.target.closest("button[data-i]"); if (!b) return;
    const [, f] = PROV[+b.dataset.i], p = f(); try { const r = await p.connect(); const pk = (r && r.publicKey) || p.publicKey; S.provider = p; S.wallet = pk.toString(); close(); document.dispatchEvent(new CustomEvent("sovra:wallet")); ok(S.wallet); } catch (err) { close(); no(new Error("you cancelled it in your wallet. nothing happened.")); } }; });
S.connect = async () => S.wallet || S.pickWallet();
S.disconnect = () => { try { S.provider && S.provider.disconnect && S.provider.disconnect(); } catch (e) {} S.wallet = null; S.provider = null; document.dispatchEvent(new CustomEvent("sovra:wallet")); };

// ---------------------------------------------------------------- sound: a low drone, and a drum for every war. written in code
S.sound = { on: S.store.get("sound") !== "off", ctx: null };
S.audio = () => { const A = S.sound; if (!A.on) return null; if (!A.ctx) { try { A.ctx = new (window.AudioContext || window.webkitAudioContext)(); A.out = A.ctx.createGain(); A.out.gain.value = .5; A.out.connect(A.ctx.destination); } catch (e) { return null; } } if (A.ctx.state === "suspended") A.ctx.resume(); return A.ctx; };
S.drone = on => { const a = S.audio(), A = S.sound; if (!a) return; if (on && !A.dr) { const g = a.createGain(); g.gain.value = 0; g.connect(A.out); const o1 = a.createOscillator(), o2 = a.createOscillator(), lp = a.createBiquadFilter(); o1.type = "sawtooth"; o2.type = "sawtooth"; o1.frequency.value = 55; o2.frequency.value = 55.4; lp.type = "lowpass"; lp.frequency.value = 180; o1.connect(lp); o2.connect(lp); lp.connect(g); o1.start(); o2.start(); g.gain.linearRampToValueAtTime(.08, a.currentTime + 3); A.dr = { g, n: [o1, o2] }; }
  else if (!on && A.dr) { const d = A.dr; d.g.gain.linearRampToValueAtTime(0, a.currentTime + .4); setTimeout(() => d.n.forEach(x => { try { x.stop(); } catch (e) {} }), 600); A.dr = null; } };
S.drum = (k) => { const a = S.audio(); if (!a || !S.sound.dr) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.setValueAtTime(120 * (k || 1), t); o.frequency.exponentialRampToValueAtTime(42, t + .25); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g); g.connect(S.sound.out); o.start(t); o.stop(t + .55); };
S.tick = () => { const a = S.audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = "square"; o.frequency.value = 2400; g.gain.setValueAtTime(.012, t); g.gain.exponentialRampToValueAtTime(.0001, t + .03); o.connect(g); g.connect(S.sound.out); o.start(t); o.stop(t + .04); };
S.setSound = v => { S.sound.on = v; S.store.set("sound", v ? "on" : "off"); $$("[data-sound]").forEach(b => b.classList.toggle("off", !v)); if (v) { S.audio(); S.drone(true); } else S.drone(false); };

// ---------------------------------------------------------------- the terminal
S.cmds = {}; S.def = (n, h, f) => { S.cmds[n] = { help: h, fn: f }; };
S.term = root => { const tb = $(".tb", root), inp = $("input", root), hist = []; let hi = 0;
  const T = { print(h, cls){ const d = document.createElement("div"); d.className = "tl " + (cls || ""); d.innerHTML = h; tb.appendChild(d); tb.scrollTop = tb.scrollHeight; return d; }, clear(){ tb.innerHTML = ""; },
    async run(line){ line = String(line || "").trim(); if (!line) return; T.print('<span class="v">sovra:~$</span> ' + S.esc(line)); hist.push(line); hi = hist.length; const [c, ...a] = line.split(/\s+/), k = S.cmds[c.toLowerCase()];
      if (!k) return T.print("not a command: " + S.esc(c) + '. try <u data-run="help">help</u>', "dim"); try { await k.fn(a, T); } catch (e) { T.print(S.esc(e.message || "failed"), "err"); } } };
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { const v = inp.value; inp.value = ""; T.run(v); } else if (e.key === "ArrowUp") { hi = Math.max(0, hi - 1); inp.value = hist[hi] || ""; e.preventDefault(); } else if (e.key === "ArrowDown") { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ""; e.preventDefault(); }
    else if (e.key === "Tab") { e.preventDefault(); const v = inp.value.toLowerCase(), m = Object.keys(S.cmds).filter(k => k.startsWith(v)); if (m.length === 1) inp.value = m[0] + " "; else if (m.length) T.print(m.join("  "), "dim"); } else if (e.key === "Escape") S.termOpen(false); });
  tb.addEventListener("click", e => { const u = e.target.closest("[data-run]"); if (u) T.run(u.dataset.run); else if (!getSelection().toString()) inp.focus(); }); root.T = T; return T; };
const kv = (k, v) => '<span class="k2">' + k.padEnd(14, ".") + "</span> " + v;
let W0 = null; const world = async () => { const w = await S.api("world"); if (w.error) throw new Error(w.error); W0 = w; return w; };
const find = (w, q) => { q = (q || "").replace(/^\$/, "").toLowerCase(); return w.nations.find(n => n.mint.toLowerCase() === q || n.sym.toLowerCase() === q); };
S.def("help", "this list", (a, T) => T.print(Object.entries(S.cmds).map(([k, v]) => '<u data-run="' + k + '">' + k.padEnd(9) + "</u> " + S.esc(v.help)).join("\n"), "pre"));
S.def("clear", "clear the screen", (a, T) => T.clear());
S.def("world", "the nations, strongest army first", async (a, T) => { const w = await world(); T.print(w.nations.slice(0, 12).map((n, i) => String(i + 1).padStart(2) + "  " + ("$" + S.esc(n.sym)).padEnd(13) + S.usd(n.army).padStart(8) + " army  " + S.num(n.land, 1).padStart(6) + " land").join("\n") + (w.nations.length > 12 ? "\n… " + (w.nations.length - 12) + ' more on the <u data-run="open map">map</u>' : ""), "pre"); });
S.def("war", "this hour's fights and the odds", async (a, T) => { const w = await world(); const s = m => "$" + (w.nations.find(n => n.mint === m) || {}).sym; T.print(w.pairs.length ? w.pairs.map(p => s(p.a).padEnd(13) + S.pct(p.p).padStart(4) + "  vs  " + S.pct(1 - p.p).padStart(4) + "  " + s(p.b)).join("\n") + "\n" + kv("rolls in", S.mmss(w.next - Date.now())) : "no fights this hour", "pre"); });
S.def("nation", "nation <$ticker or mint>", async (a, T) => { const w = W0 || await world(); const n = find(w, a[0]); if (!n) throw new Error("no nation called " + (a[0] || "that") + " on the map right now"); T.print([kv("nation", "$" + S.esc(n.sym) + " · " + S.esc(n.name)), kv("army", S.usd(n.army) + " traded, last hour"), kv("land", S.num(n.land, 2)), kv("market cap", S.usd(n.mcap)), '<u data-run="open map ' + n.mint + '">open it on the map</u>'].join("\n"), "pre"); });
S.def("next", "time until the next war", (a, T) => T.print(kv("next war", S.mmss(S.nextWar() - Date.now())), "pre"));
S.def("open", "open home|map|launch|docs", a => { const p = (a[0] || "").toLowerCase(), m = { home: "/", map: "/map", launch: "/launch", docs: "/docs" }; if (!m[p]) throw new Error("open home, map, launch or docs"); location.href = m[p] + (p === "map" && a[1] ? "?n=" + encodeURIComponent(a[1]) : ""); });
S.def("connect", "connect a wallet", async (a, T) => T.print("connected " + S.short(await S.connect(), 6), "ok"));
S.def("sound", "sound on|off", (a, T) => { const v = a[0] ? a[0] !== "off" : !S.sound.on; S.setSound(v); T.print("sound " + (v ? "on" : "off"), "dim"); });
S.def("about", "what sovra is", (a, T) => T.print("SOVRA: every coin is a nation. its army is its trading. every hour, neighbours fight, and the winner takes 20% of the loser's land. the roll is a solana block hash, so anyone can check it."));
S.def("date", "the time, in utc", (a, T) => T.print(new Date().toUTCString()));
S.termOpen = v => { const p = $("#termpop"); if (!p) return; p.classList.toggle("on", v); if (v) setTimeout(() => $("input", p).focus(), 60); };

// ---------------------------------------------------------------- page chrome
S.boot = page => {
  document.body.dataset.page = page; $$("[data-mark]").forEach(el => { el.innerHTML = S.MARK; });
  $$("[data-sound]").forEach(b => { b.classList.toggle("off", !S.sound.on); b.addEventListener("click", () => S.setSound(!S.sound.on)); });
  const wake = () => { removeEventListener("pointerdown", wake); removeEventListener("keydown", wake); if (S.sound.on) { S.audio(); S.drone(true); } }; addEventListener("pointerdown", wake); addEventListener("keydown", wake);
  const top = $(".top"); if (top) { const sc = () => { top.classList.toggle("solid", scrollY > 30); const h = document.documentElement.scrollHeight - innerHeight; top.style.setProperty("--p", (h > 0 ? scrollY / h * 100 : 0) + "%"); }; addEventListener("scroll", sc, { passive: true }); sc();
    $$(".top .links a").forEach(a => { if (a.getAttribute("href") === location.pathname) a.classList.add("on"); }); }
  // the nav clock: the next war, always
  $$("[data-clock]").forEach(el => { const f = () => { el.textContent = S.mmss(S.nextWar() - Date.now()); }; f(); setInterval(f, 1000); });
  $$("[data-wallet]").forEach(b => { const paint = () => { b.textContent = S.wallet ? S.short(S.wallet, 4) : "connect"; }; paint(); document.addEventListener("sovra:wallet", paint);
    b.addEventListener("click", async () => { if (S.wallet) { if (b._arm) { S.disconnect(); S.toast("disconnected"); } else { b._arm = 1; S.toast("tap again to disconnect"); setTimeout(() => { b._arm = 0; }, 3000); } return; } try { await S.connect(); } catch (e) { if (e.message !== "cancelled") S.toast(e.message); } }); });
  if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }); $$(".rv").forEach(el => io.observe(el)); } else $$(".rv").forEach(el => el.classList.add("in"));
  const fab = document.createElement("button"); fab.id = "termfab"; fab.setAttribute("aria-label", "terminal"); fab.textContent = ">_"; const pop = document.createElement("div"); pop.id = "termpop";
  pop.innerHTML = '<div class="term"><div class="bar"><i></i><i></i><i></i><span>sovra@world:~</span><button class="x" aria-label="close">✕</button></div><div class="tb"></div><label class="ln"><span>sovra:~$</span><input spellcheck="false" autocomplete="off" aria-label="terminal"></label></div>'; document.body.append(fab, pop);
  const T = S.term(pop); T.print('every coin is a nation. try <u data-run="war">war</u>, <u data-run="world">world</u> or <u data-run="help">help</u>', "dim");
  fab.onclick = () => S.termOpen(!pop.classList.contains("on")); $(".x", pop).onclick = () => S.termOpen(false);
  addEventListener("keydown", e => { if (e.key === "/" && !e.target.closest("input,textarea,select")) { e.preventDefault(); S.termOpen(true); } });
  document.addEventListener("click", e => { const c = e.target.closest("[data-copy]"); if (c) { e.preventDefault(); S.copy(c.dataset.copy, c); } });
  S.countTo = (el, to, fmt, ms) => { if (to == null || isNaN(to)) { el.textContent = "—"; return; } if (S.RM) { el.textContent = fmt(to); return; } const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / (ms || 1100)), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
};
})();
