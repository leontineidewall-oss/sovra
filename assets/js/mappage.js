// sovra · the map page: the world, a nation's file, this hour's wars, the record
(function(){
const S = SOV, $ = S.$; S.boot("map");
let W = null; const tip = $("#tip");
const sym = m => { const n = W && W.nations.find(x => x.mint === m); return n ? "$" + S.esc(n.sym) : S.short(m, 4); };
const map = SovMap.mount($("#map"), { onSelect: m => { history.replaceState(null, "", "/map?n=" + m); nat(m); },
  onHover: (m, e) => { if (!m || !W || !e) { tip.classList.remove("on"); return; } const n = W.nations.find(x => x.mint === m); tip.innerHTML = "<b>$" + S.esc(n.sym) + "</b> · army " + S.usd(n.army) + " · land " + S.num(n.land, 1); tip.style.left = (e.clientX + 14) + "px"; tip.style.top = (e.clientY + 14) + "px"; tip.classList.add("on"); } });
async function nat(m){ const el = $("#nat"); if (!m) return; el.innerHTML = '<div class="k">a nation</div><div class="empty">reading…</div>';
  const j = await S.api("nation", "m=" + encodeURIComponent(m)); if (j.error) { el.innerHTML = '<div class="k">a nation</div><div class="empty">' + S.esc(j.error) + "</div>"; return; }
  const n = j.nation, f = j.fight, foe = f ? (f.a === m ? f.b : f.a) : null, odds = f ? (f.a === m ? f.p : 1 - f.p) : null;
  el.innerHTML = '<div class="k">nation · rank ' + j.rank + " by army</div>" + '<div class="big" style="margin:6px 0 2px">$' + S.esc(n.sym) + '</div><div class="dim" style="font-size:13px">' + S.esc(n.name) + "</div>" +
    '<div style="margin-top:12px"><div class="kv"><span>army · last hour</span><span>' + S.usd(n.army) + '</span></div><div class="kv"><span>land</span><span>' + S.num(n.land, 2) + '</span></div><div class="kv"><span>tiles on the map</span><span>' + j.tiles + '</span></div><div class="kv"><span>record</span><span>' + j.wins + " won · " + j.losses + ' lost</span></div><div class="kv"><span>market cap</span><span>' + S.usd(n.mcap) + '</span></div><div class="kv"><span>this hour</span><span>' + (foe ? "fights " + sym(foe) + " · " + S.pct(odds) + " to win" : "rests") + "</span></div></div>" +
    '<div class="k" style="margin-top:14px">neighbours</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">' + (j.neighbours.length ? j.neighbours.map(x => '<button class="btn sm" data-n="' + x.mint + '">$' + S.esc(x.sym) + "</button>").join("") : '<span class="dim">—</span>') + "</div>" +
    '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><a class="btn sm" href="https://jup.ag/tokens/' + n.mint + '" target="_blank" rel="noopener">chart ↗</a><a class="btn sm" href="' + S.solscan("token", n.mint) + '" target="_blank" rel="noopener">solscan ↗</a><button class="btn sm" data-copy="' + n.mint + '">copy address</button></div>'; }
document.addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (b) { e.preventDefault(); map.select(b.dataset.n); } });
function fightRow(p){ const A = W.nations.find(n => n.mint === p.a) || {}, B = W.nations.find(n => n.mint === p.b) || {}; return '<a class="fight" href="#" data-n="' + p.a + '"><div class="s">' + sym(p.a) + "<small>" + S.usd(A.army) + '</small></div><div><div class="odds"><i style="width:' + (p.p * 100).toFixed(1) + '%"></i></div><div><span>' + S.pct(p.p) + "</span><span>" + S.pct(1 - p.p) + '</span></div></div><div class="s r">' + sym(p.b) + "<small>" + S.usd(B.army) + "</small></div></a>"; }
async function read(){ const w = await S.api("world");
  if (w.error) { $("#ldot").className = "dot red"; $("#ltxt").textContent = "can't read the world right now"; if (!W) $("#fights").innerHTML = '<div class="empty">' + S.esc(w.error) + "</div>"; return; }
  W = w; map.set(w); $("#ldot").className = "dot"; $("#ltxt").textContent = "live · " + w.nations.length + " nations · read " + new Date(w.t).toLocaleTimeString();
  $("#fights").innerHTML = w.pairs.length ? w.pairs.map(fightRow).join("") : '<div class="empty">no neighbours can fight this hour.</div>';
  $("#log").innerHTML = w.wars.length ? w.wars.slice(0, 24).map(x => '<a href="/docs#verify" title="roll ' + x.r.toFixed(6) + " · block " + x.slot + '"><span class="dim">' + new Date(x.h * 3600e3).toISOString().slice(11, 13) + ':00</span><span><span class="w">$' + S.esc(x.win === x.a ? x.sa : x.sb) + "</span> beat $" + S.esc(x.win === x.a ? x.sb : x.sa) + '</span><span class="dim">' + S.pct(x.win === x.a ? x.p : 1 - x.p) + "</span></a>").join("") : '<div class="empty">no war on the record yet.</div>';
  $("#list").innerHTML = w.nations.slice().sort((a, b) => b.army - a.army).map((n, i) => '<div class="kv" style="cursor:pointer" data-n="' + n.mint + '"><span>' + String(i + 1).padStart(2, "0") + " $" + S.esc(n.sym) + "</span><span>" + S.usd(n.army) + " · " + S.num(n.land, 1) + " land</span></div>").join("");
  const q = new URLSearchParams(location.search).get("n"); if (q && !map.sel && w.nations.some(n => n.mint === q)) map.select(q); else if (map.sel) nat(map.sel); }
read(); setInterval(() => { if (!document.hidden) read(); }, 30000);
let lastH = Math.floor(Date.now() / 3600e3); setInterval(() => { const h = Math.floor(Date.now() / 3600e3); if (h !== lastH) { lastH = h; S.drum(1); setTimeout(read, 20000); } }, 1000);
})();
