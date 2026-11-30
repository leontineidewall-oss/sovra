// sovra · home: the globe, the live strip and tape, the minimap, the board, the odds machine, the last roll, the console
(function(){
const S = SOV, $ = S.$, $$ = S.$$; S.boot("home");
SovGlobe.mount($("#globe"), { scale: .38 });
const tip = $("#tip"); let W = null;
const mini = SovMap.mount($("#minimap"), { onHover: (m, e) => { if (!m || !W || !e) { tip.classList.remove("on"); return; } const n = W.nations.find(x => x.mint === m), p = W.pairs.find(x => x.a === m || x.b === m), foe = p ? W.nations.find(x => x.mint === (p.a === m ? p.b : p.a)) : null;
  tip.innerHTML = "<b>$" + S.esc(n.sym) + "</b> · army " + S.usd(n.army) + " · land " + S.num(n.land, 1) + (foe ? "<br>fights $" + S.esc(foe.sym) + " · " + S.pct(p.a === m ? p.p : 1 - p.p) + " to win" : "<br>no fight this hour"); tip.style.left = (e.clientX + 14) + "px"; tip.style.top = (e.clientY + 14) + "px"; tip.classList.add("on"); },
  onSelect: m => { location.href = "/map?n=" + m; } });
const nat = m => W && W.nations.find(x => x.mint === m);
// ---------------------------------------------------------------- split-flap tiles: each spins through characters and lands on its letter
const CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$%:.";
function flap(el, text, cls){ text = String(text).toUpperCase(); let tiles = $$(".ft", el); if (tiles.length !== text.length) { el.innerHTML = text.split("").map(() => '<span class="ft"></span>').join(""); tiles = $$(".ft", el); }
  tiles.forEach((t, i) => { const target = text[i] === " " ? "" : text[i]; t.className = "ft" + (cls ? " " + cls : ""); if (t.textContent === target) return; if (S.RM) { t.textContent = target; return; }
    let n = 4 + ((i * 3) % 7); const spin = () => { if (n-- <= 0) { t.textContent = target; return; } t.textContent = CH[(Math.random() * CH.length) | 0]; setTimeout(spin, 45); }; setTimeout(spin, i * 18); }); }
function board(){ const el = $("#board"); if (!W.pairs.length) { el.innerHTML = '<div class="empty">no neighbours can fight this hour.</div>'; return; }
  if ($$(".br", el).length !== W.pairs.length) el.innerHTML = W.pairs.map(p => '<div class="br" data-m="' + p.a + '"><span class="flap"></span><span class="flap"></span><span class="flap"></span><span class="flap"></span><span class="flap"></span></div>').join("");
  const left = S.mmss(S.nextWar() - Date.now());
  $$(".br", el).forEach((r, i) => { const p = W.pairs[i], f = $$(".flap", r); r.dataset.m = p.a; const a = (nat(p.a) || {}).sym || "?", b = (nat(p.b) || {}).sym || "?";
    flap(f[0], ("$" + a).slice(0, 10).padEnd(10)); flap(f[1], "VS", "d"); flap(f[2], ("$" + b).slice(0, 10).padEnd(10)); flap(f[3], (Math.round(p.p * 100) + ":" + Math.round((1 - p.p) * 100)).padEnd(5), "r"); flap(f[4], ("IN " + left).padEnd(8), "d"); }); }
$("#board").addEventListener("click", e => { const r = e.target.closest(".br"); if (r) location.href = "/map?n=" + r.dataset.m; });
// ---------------------------------------------------------------- the tape
function tape(){ const items = W.nations.slice().sort((a, b) => b.army - a.army).map(n => "<span><b>$" + S.esc(n.sym) + "</b> army " + S.usd(n.army) + " · land " + S.num(n.land, 1) + "</span>")
    .concat(W.pairs.map(p => "<span><i>⚔</i> $" + S.esc((nat(p.a) || {}).sym) + " " + S.pct(p.p) + " vs $" + S.esc((nat(p.b) || {}).sym) + "</span>"));
  $("#tape").innerHTML = items.join("") + items.join(""); }
let first = true;
async function read(){
  const w = await S.api("world");
  if (w.error) { $("#ldot").className = "dot red"; $("#ltxt").textContent = "can't read the world right now · trying again"; if (first) { $("#board").innerHTML = '<div class="empty">' + S.esc(w.error) + "</div>"; } return; }
  W = w; mini.set(w); $("#ldot").className = "dot"; $("#ltxt").textContent = "live · " + w.nations.length + " nations · " + w.pairs.length + " wars this hour";
  if (first) { S.countTo($("#s1"), w.nations.length, v => Math.round(v)); S.countTo($("#s2"), w.pairs.length, v => Math.round(v)); } else { $("#s1").textContent = w.nations.length; $("#s2").textContent = w.pairs.length; }
  const top = w.nations.slice().sort((a, b) => b.army - a.army)[0]; $("#s4").textContent = top ? "$" + top.sym : "—"; $("#s4s").textContent = top ? S.usd(top.army) + " last hour" : "—";
  $("#s5").textContent = w.wars.length ? (w.wars.length >= 48 ? "48+" : w.wars.length) : "—";
  board(); tape();
  const lw = w.wars[0]; $("#lastwar").innerHTML = lw ? '<div class="kv"><span>hour</span><span>' + new Date(lw.h * 3600e3).toISOString().slice(0, 13).replace("T", " ") + ':00 utc</span></div><div class="kv"><span>fight</span><span>$' + S.esc(lw.sa || "?") + " vs $" + S.esc(lw.sb || "?") + '</span></div><div class="kv"><span>odds for $' + S.esc(lw.sa || "?") + "</span><span>" + S.pct(lw.p) + '</span></div><div class="kv"><span>roll</span><span>' + lw.r.toFixed(6) + '</span></div><div class="kv"><span>winner</span><span class="v">$' + S.esc(lw.win === lw.a ? lw.sa : lw.sb) + '</span></div><div class="kv"><span>block</span><span><a href="' + S.solscan("block", lw.slot) + '" target="_blank" rel="noopener">' + S.num(lw.slot, 0) + ' ↗</a></span></div>' : '<div class="empty">no war on the record yet. the first one settles at the top of the hour.</div>';
  $("#padst").textContent = w.pad && w.pad.live ? "the pad is open" : "the pad opens soon";
  if (first) { // the odds machine starts on this hour's first real fight
    const p = w.pairs[0]; if (p) { const a = nat(p.a), b = nat(p.b); const sc = Math.max(a.army, b.army) / 900; $("#ra").value = Math.max(1, Math.round(a.army / sc)); $("#rb").value = Math.max(1, Math.round(b.army / sc)); machine.k = sc; machine.names = ["$" + a.sym, "$" + b.sym]; machine(); } }
  first = false;
}
read(); setInterval(() => { if (!document.hidden) read(); }, 30000);
setInterval(() => { if (W && !document.hidden) $$("#board .br").forEach(r => { const f = $$(".flap", r)[4]; if (f) flap(f, ("IN " + S.mmss(S.nextWar() - Date.now())).padEnd(8), "d"); }); }, 1000);
// ---------------------------------------------------------------- the odds machine
function machine(){ const k = machine.k || 1000, a = +$("#ra").value * k, b = +$("#rb").value * k, p = a / (a + b), nm = machine.names || ["A", "B"];
  $("#ma").textContent = S.usd(a) + (machine.names ? " · " + nm[0] : ""); $("#mb").textContent = S.usd(b) + (machine.names ? " · " + nm[1] : ""); $("#mo").textContent = S.pct(p); $("#na").style.width = (p * 100) + "%"; machine.p = p; }
["ra", "rb"].forEach(id => $("#" + id).addEventListener("input", () => { machine(); $("#mv").innerHTML = "&nbsp;"; }));
machine();
$("#mroll").onclick = () => { const r = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32, nn = $("#nn"), nm = machine.names || ["A", "B"]; nn.style.transition = "none"; nn.style.left = "0%"; void nn.offsetWidth; nn.style.transition = ""; nn.style.left = (r * 100) + "%"; S.tick();
  $("#mv").innerHTML = "&nbsp;"; setTimeout(() => { const win = r < machine.p; $("#mv").innerHTML = (win ? nm[0] : nm[1]) + ' <span class="v">wins</span>'; $("#mr").textContent = "roll " + r.toFixed(6) + (win ? " < " : " ≥ ") + machine.p.toFixed(4) + " · practice roll"; S.drum(1); }, 1650); };
// ---------------------------------------------------------------- the console
function pretty(j){ return S.esc(JSON.stringify(j, null, 2)).replace(/&quot;([^&]+?)&quot;:/g, '<span class="jk">"$1"</span>:').replace(/: &quot;(.*?)&quot;/g, ': <span class="js">"$1"</span>').replace(/: (-?\d[\d.e+-]*)/g, ': <span class="jn">$1</span>'); }
async function call(c){ $$("#ctabs button").forEach(b => b.classList.toggle("on", b.dataset.c === c)); let q = "a=" + c;
  if (c === "nation") q += "&m=" + (W && W.nations[0] ? W.nations[0].mint : "");
  if (c === "verify") { const lw = W && W.wars[0]; if (!lw) { $("#curl").textContent = "/api/sovra?a=verify&h=…&x=…&y=…"; $("#cout").textContent = "// no war on the record yet to verify. the first one settles at the top of the hour."; return; } q += "&h=" + lw.h + "&x=" + lw.a + "&y=" + lw.b; }
  const url = "/api/sovra?" + q; $("#curl").textContent = url.length > 80 ? url.slice(0, 77) + "…" : url; $("#copen").href = url; $("#cout").textContent = "…";
  const t0 = performance.now(); let st = 0, j; try { const r = await fetch(url); st = r.status; j = await r.json(); } catch (e) { j = { error: "can't reach sovra right now" }; }
  const shown = c === "world" && j.nations ? Object.assign({}, j, { nations: j.nations.slice(0, 3).concat(j.nations.length > 3 ? ["… " + (j.nations.length - 3) + " more"] : []), wars: (j.wars || []).slice(0, 2) }) : j;
  $("#cout").innerHTML = "<span class='dim'>// " + st + " · " + Math.round(performance.now() - t0) + " ms</span>\n" + pretty(shown); }
$("#ctabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) call(b.dataset.c); });
let called = false; new IntersectionObserver(es => { if (es[0].isIntersecting && !called) { called = true; call("world"); } }).observe($("#api"));
// ---------------------------------------------------------------- the rail
const secs = $$("section.sec[id]"); $("#rail").innerHTML = secs.map(s => '<a href="#' + s.id + '"></a>').join("");
const ra = $$("#rail a"); const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const i = secs.indexOf(e.target); ra.forEach((a, j) => a.classList.toggle("on", i === j)); } }), { rootMargin: "-45% 0px -45% 0px" }); secs.forEach(s => io.observe(s));
// the bell
let lastH = Math.floor(Date.now() / 3600e3); setInterval(() => { const h = Math.floor(Date.now() / 3600e3); if (h !== lastH) { lastH = h; S.drum(1); setTimeout(read, 20000); SovGlobe.strike(); } }, 1000);
})();
