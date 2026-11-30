// sovra · home: the globe, the live strip, the minimap, this hour's wars, the last roll
(function(){
const S = SOV, $ = S.$; S.boot("home");
SovGlobe.mount($("#globe"), { scale: .38 });
const tip = $("#tip"); let W = null;
const mini = SovMap.mount($("#minimap"), { onHover: (m, e) => { if (!m || !W || !e) { tip.classList.remove("on"); return; } const n = W.nations.find(x => x.mint === m), p = W.pairs.find(x => x.a === m || x.b === m), foe = p ? W.nations.find(x => x.mint === (p.a === m ? p.b : p.a)) : null;
  tip.innerHTML = "<b>$" + S.esc(n.sym) + "</b> · army " + S.usd(n.army) + " · land " + S.num(n.land, 1) + (foe ? "<br>fights $" + S.esc(foe.sym) + " · " + S.pct(p.a === m ? p.p : 1 - p.p) + " to win" : "<br>no fight this hour"); tip.style.left = (e.clientX + 14) + "px"; tip.style.top = (e.clientY + 14) + "px"; tip.classList.add("on"); },
  onSelect: m => { location.href = "/map?n=" + m; } });
const sym = m => { const n = W && W.nations.find(x => x.mint === m); return n ? "$" + S.esc(n.sym) : S.short(m, 4); };
function fightRow(p){ return '<a class="fight" href="/map?n=' + p.a + '"><div class="s">' + sym(p.a) + "<small>" + S.usd((W.nations.find(n => n.mint === p.a) || {}).army) + '</small></div><div><div class="odds"><i style="width:' + (p.p * 100).toFixed(1) + '%"></i></div><div><span>' + S.pct(p.p) + "</span><span>" + S.pct(1 - p.p) + '</span></div></div><div class="s r">' + sym(p.b) + "<small>" + S.usd((W.nations.find(n => n.mint === p.b) || {}).army) + "</small></div></a>"; }
let first = true;
async function read(){
  const w = await S.api("world");
  if (w.error) { $("#ldot").className = "dot red"; $("#ltxt").textContent = "can't read the world right now · trying again"; if (first) { $("#fights").innerHTML = '<div class="empty">' + S.esc(w.error) + "</div>"; } return; }
  W = w; mini.set(w); $("#ldot").className = "dot"; $("#ltxt").textContent = "live · " + w.nations.length + " nations · " + w.pairs.length + " wars this hour";
  if (first) { S.countTo($("#s1"), w.nations.length, v => Math.round(v)); S.countTo($("#s2"), w.pairs.length, v => Math.round(v)); } else { $("#s1").textContent = w.nations.length; $("#s2").textContent = w.pairs.length; }
  const top = w.nations.slice().sort((a, b) => b.army - a.army)[0]; $("#s4").textContent = top ? "$" + top.sym : "—"; $("#s4s").textContent = top ? S.usd(top.army) + " last hour" : "—";
  $("#s5").textContent = w.wars.length ? (w.wars.length >= 48 ? "48+" : w.wars.length) : "—";
  $("#fights").innerHTML = w.pairs.length ? w.pairs.map(fightRow).join("") : '<div class="empty">no neighbours can fight this hour.</div>';
  const lw = w.wars[0]; $("#lastwar").innerHTML = lw ? '<div class="kv"><span>hour</span><span>' + new Date(lw.h * 3600e3).toISOString().slice(0, 13).replace("T", " ") + ':00 utc</span></div><div class="kv"><span>fight</span><span>$' + S.esc(lw.sa || "?") + " vs $" + S.esc(lw.sb || "?") + '</span></div><div class="kv"><span>odds for $' + S.esc(lw.sa || "?") + "</span><span>" + S.pct(lw.p) + '</span></div><div class="kv"><span>roll</span><span>' + lw.r.toFixed(6) + '</span></div><div class="kv"><span>winner</span><span class="v">$' + S.esc(lw.win === lw.a ? lw.sa : lw.sb) + '</span></div><div class="kv"><span>block</span><span><a href="' + S.solscan("block", lw.slot) + '" target="_blank" rel="noopener">' + S.num(lw.slot, 0) + ' ↗</a></span></div>' : '<div class="empty">no war on the record yet. the first one settles at the top of the hour.</div>';
  $("#padst").textContent = w.pad && w.pad.live ? "the pad is open" : "the pad opens soon";
  first = false;
}
read(); setInterval(() => { if (!document.hidden) read(); }, 30000);
// the bell: at the top of the hour, read again and strike
let lastH = Math.floor(Date.now() / 3600e3); setInterval(() => { const h = Math.floor(Date.now() / 3600e3); if (h !== lastH) { lastH = h; S.drum(1); setTimeout(read, 20000); SovGlobe.strike(); } }, 1000);
})();
