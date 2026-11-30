// sovra · the gate. No words: the name in dots, the world as its O, turning inside the real hour.
// The dots lift under your pointer, a tap starts a war, typing s-o-v-r-a starts a world war, enter dives into the world.
(function(){
const S = SOV, $ = S.$; S.boot("gate");
const cv = $("#gate"), x = cv.getContext("2d"), gcv = $("#gglobe"), RM = S.RM;
let W = 0, H = 0, dpr = 1, dots = [], cache = null, mx = -999, my = -999, t0 = performance.now(), intro = true;
try { if (sessionStorage.getItem("sovra:gate") === "1" || RM) intro = false; sessionStorage.setItem("sovra:gate", "1"); } catch (e) {}
let globe = null;
function layout(){
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr | 0; cv.height = H * dpr | 0;
  const FS = Math.min(W * .21, H * .34), capH = FS * .71, ow = capH * 1.22, gap = FS * .1, base = H * .47 + capH / 2;
  const o = document.createElement("canvas"); o.width = W; o.height = H; const ox = o.getContext("2d"); ox.font = "800 " + FS + "px MS, Montserrat, sans-serif"; ox.fillStyle = "#fff";
  const parts = ["S", null, "V", "R", "A"], ws = parts.map(p => p ? ox.measureText(p).width : ow), total = ws.reduce((a, b) => a + b, 0) + gap * 4; let px = W / 2 - total / 2, slot = 0;
  parts.forEach((p, i) => { if (p) ox.fillText(p, px, base); else slot = px; px += ws[i] + gap; });
  const img = ox.getImageData(0, 0, W, H).data, ST = Math.max(4, FS / 46), r = ST * .38; dots = [];
  for (let yy = 0; yy < H; yy += ST) for (let xx = 0; xx < W; xx += ST) { if (img[((yy | 0) * W + (xx | 0)) * 4 + 3] > 140) dots.push({ x: xx, y: yy, r, sx: Math.random() * W, sy: Math.random() * H }); }
  // the O: the world goes here
  const cx = slot + ow / 2, cy = base - capH / 2, size = capH * 1.5;
  Object.assign(gcv.style, { left: (cx - size / 2) + "px", top: (cy - size / 2) + "px", width: size + "px", height: size + "px" });
  if (!globe) globe = SovGlobe.mount(gcv, { scale: .38, n: W < 700 ? 1600 : 2600 }); else dispatchEvent(new Event("resize-globe"));
  // the still part, drawn once: a dot floor and the letters' depth
  cache = document.createElement("canvas"); cache.width = cv.width; cache.height = cv.height; const c = cache.getContext("2d"); c.scale(dpr, dpr);
  const hz = base + FS * .1; for (let rr = 0; rr < 26; rr++) { const k = rr / 25, y = hz + Math.pow(k, 1.7) * (H - hz), sp = 8 + k * 22, a = .035 + k * .09; for (let xx = -((rr * 7) % sp); xx < W; xx += sp) { const dx = (xx - W / 2) / (W / 2); c.fillStyle = "rgba(200,205,225," + a * (1 - Math.abs(dx) * .6) + ")"; c.fillRect(xx, y, .8 + k * 1.4, .8 + k * 1.4); } }
  const pool = c.createRadialGradient(cx, hz, 0, cx, hz, FS * 1.3); pool.addColorStop(0, "rgba(255,61,90,.12)"); pool.addColorStop(1, "rgba(255,61,90,0)"); c.fillStyle = pool; c.fillRect(0, 0, W, H);
  for (let k = 10; k >= 1; k--) { c.fillStyle = "rgb(" + (14 + k * 1.3 | 0) + "," + (15 + k * 1.3 | 0) + "," + (20 + k * 1.6 | 0) + ")"; dots.forEach(d => { c.beginPath(); c.arc(d.x + k * r * .26, d.y + k * r * .36, r, 0, 6.2832); c.fill(); }); }
  dots.forEach(d => { const ry = 2 * base + 6 - d.y, f = 1 - (ry - base) / (capH * .5); if (f > 0) { c.fillStyle = "rgba(220,222,232," + f * f * .13 + ")"; c.beginPath(); c.arc(d.x, ry, r * .9, 0, 6.2832); c.fill(); } });
  cache.cx = cx; cache.cy = cy; cache.capH = capH; cache.base = base;
}
document.fonts.load("800 100px MS").then(() => { layout(); requestAnimationFrame(frame); });
addEventListener("resize", () => { layout(); });
addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; }, { passive: true });
function frame(now){
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
  const k = intro ? Math.min(1, (now - t0) / 1600) : 1, e = 1 - Math.pow(1 - k, 3);
  if (k >= 1) x.drawImage(cache, 0, 0); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const lens = 110;
  for (const d of dots) { const px = d.sx + (d.x - d.sx) * e, py = d.sy + (d.y - d.sy) * e, dd = Math.hypot(px - mx, py - my);
    const t = (py - (cache.base - cache.capH)) / cache.capH, v = Math.round(250 - t * 55); let rr = d.r, col = "rgb(" + v + "," + v + "," + Math.min(255, v + 6) + ")";
    if (dd < lens) { const q = 1 - dd / lens; rr = d.r * (1 + q * .9); col = "rgb(255," + Math.round(v - q * 170) + "," + Math.round(v - q * 140) + ")"; }
    x.fillStyle = col; x.beginPath(); x.arc(px, py - (dd < lens ? (1 - dd / lens) * 3 : 0), rr, 0, 6.2832); x.fill(); }
  if (k < 1) gcv.style.opacity = e; else if (!document.body.classList.contains("dive")) gcv.style.opacity = 1;
  requestAnimationFrame(frame); }
// live line under the name
async function line(){ const w = await S.api("world"); const g = $("#gline"); if (w.error) { g.textContent = "the world is quiet right now"; return; }
  const f = () => { g.innerHTML = w.nations.length + " nations <b>·</b> " + w.pairs.length + " wars this hour <b>·</b> next war " + S.mmss(S.nextWar() - Date.now()); }; f(); clearInterval(line.t); line.t = setInterval(f, 1000); }
line(); setInterval(() => { if (!document.hidden) line(); }, 60000);
// touch the world
addEventListener("pointerdown", e => { if (e.target.closest("a,button")) return; SovGlobe.strike(); });
let typed = ""; addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); dive(); return; } typed = (typed + e.key.toLowerCase()).slice(-5);
  if (typed === "sovra") { for (let i = 0; i < 5; i++) setTimeout(() => { SovGlobe.strike(); S.drum(1 + i * .15); }, i * 420); typed = ""; } });
function dive(){ if (document.body.classList.contains("dive")) return; S.drum(.8); document.body.classList.add("dive"); setTimeout(() => { location.href = "/home"; }, RM ? 0 : 900); }
$("#enter").addEventListener("click", e => { e.preventDefault(); dive(); });
// hovering enter brings a war
$("#enter").addEventListener("pointerenter", () => SovGlobe.strike());
})();
