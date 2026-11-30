// sovra · the hero: a dot-matrix world turning inside the hour. The ring is the real hour; every few seconds one nation
// strikes a neighbour across the globe (an illustration of the hourly war, not a live result).
(function(){
const G = window.SovGlobe = {};
G.mount = (cv, o) => {
  o = o || {}; const x = cv.getContext("2d"), RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const P = new Float32Array(4096); for (let i = 0; i < 4096; i++) P[i] = rnd();
  const hash = (a, b, c) => P[((Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) >>> 0) & 4095];
  function vn(px, py, pz){ const xi = Math.floor(px), yi = Math.floor(py), zi = Math.floor(pz), xf = px - xi, yf = py - yi, zf = pz - zi, f = t => t * t * (3 - 2 * t), u = f(xf), v = f(yf), w = f(zf), L = (a, b, t) => a + (b - a) * t, c = (i, j, k) => hash(xi + i, yi + j, zi + k);
    return L(L(L(c(0,0,0), c(1,0,0), u), L(c(0,1,0), c(1,1,0), u), v), L(L(c(0,0,1), c(1,0,1), u), L(c(0,1,1), c(1,1,1), u), v), w); }
  const fbm = (a, b, c) => vn(a, b, c) * .55 + vn(a * 2.03, b * 2.03, c * 2.03) * .28 + vn(a * 4.1, b * 4.1, c * 4.1) * .17;
  const N = o.n || 2600, pts = [], ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), th = ga * i, p = [Math.cos(th) * r, y, Math.sin(th) * r]; pts.push({ p, land: fbm(p[0] * 1.8 + 3, p[1] * 1.8 + 7, p[2] * 1.8 + 1) > .44, nat: -1 }); }
  const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const land = pts.filter(q => q.land), seeds = []; let t0 = 0; while (seeds.length < 16 && t0++ < 30000) { const c = land[(rnd() * land.length) | 0]; if (seeds.every(q => ang(q.p, c.p) > .36)) seeds.push(c); }
  const jit = (c, i) => 1 + (fbm(c.p[0] * 6 + i, c.p[1] * 6, c.p[2] * 6) - .5) * .5;
  land.forEach(c => { let b = 0, bd = 9, d2 = 9, n2 = -1; seeds.forEach((q, i) => { const d = ang(c.p, q.p) * jit(c, i); if (d < bd) { d2 = bd; n2 = b; bd = d; b = i; } else if (d < d2) { d2 = d; n2 = i; } }); c.nat = b; c.n2 = n2; c.edge = d2 - bd < .045; });
  const adj = seeds.map(() => new Set()); land.forEach(c => { if (c.edge && c.n2 >= 0) { adj[c.nat].add(c.n2); adj[c.n2].add(c.nat); } });
  const shade = [1, .78, .62, .9, .7, .84, .56, .95, .66, .8, .6, .74];
  let W = 0, H = 0, dpr = 1, yaw = 0, pitch = .35, last = performance.now(), run = true, mx = 0, my = 0;
  let war = null; // { A, B, t }
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr | 0; cv.height = H * dpr | 0; }; size(); addEventListener("resize", size);
  cv.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  const rot = p => { const cy = Math.cos(yaw), sy = Math.sin(yaw); const X = p[0] * cy + p[2] * sy, Z = -p[0] * sy + p[2] * cy, Y = p[1]; const pc = Math.cos(pitch + my * .3), ps = Math.sin(pitch + my * .3); return [X, Y * pc - Z * ps, Y * ps + Z * pc]; };
  function pickWar(){ const vis = seeds.map((q, i) => [i, rot(q.p)]).filter(([, n]) => n[2] > .5 && Math.abs(n[0]) < .6); if (!vis.length) return null; const [A] = vis[(Math.random() * vis.length) | 0];
    const opts = [...adj[A]].filter(b => rot(seeds[b].p)[2] > .2); if (!opts.length) return null; return { A, B: opts[(Math.random() * opts.length) | 0], t: 0 }; }
  G.strike = () => { war = pickWar(); };
  document.addEventListener("visibilitychange", () => { run = !document.hidden; if (run) { last = performance.now(); requestAnimationFrame(frame); } });
  function frame(now){ if (!run) return; const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; if (!RM) yaw += dt * .06 + mx * dt * .3;
    const R = Math.min(W, H) * (o.scale || .38), cx = W / 2, cy = H / 2;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    // glow
    const hg = x.createRadialGradient(cx, cy, R * .7, cx, cy, Math.min(W, H) * .5); hg.addColorStop(0, "rgba(255,61,90,.10)"); hg.addColorStop(1, "rgba(255,61,90,0)"); x.fillStyle = hg; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, R); g.addColorStop(0, "#14161f"); g.addColorStop(1, "#07080c"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 6.2832); x.fill();
    if (war) { war.t += dt / 2.6; if (war.t >= 1.6) war = null; } if (!war && !RM && Math.random() < dt / 3) war = pickWar();
    const A = war ? war.A : -1, B = war ? war.B : -1, hot = war ? Math.min(1, war.t) : 0, dotR = Math.max(1, R / 105);
    for (const q of pts) { const n = rot(q.p); if (n[2] <= 0) continue; const px = cx + n[0] * R, py = cy + n[1] * R, sz = dotR * (.55 + n[2] * .6), lit = Math.max(0, n[0] * -.5 + n[1] * -.55 + n[2] * .67);
      if (!q.land) { x.fillStyle = "rgba(210,215,235," + (.05 + n[2] * .08) + ")"; x.beginPath(); x.arc(px, py, sz * .5, 0, 6.2832); x.fill(); continue; }
      const front = war && q.edge && ((q.nat === A && q.n2 === B) || (q.nat === B && q.n2 === A));
      if (q.edge && !front) continue;
      if (q.nat === A || front) { x.fillStyle = front ? "rgba(255,150,165," + (.5 + hot * .5) + ")" : "rgba(255,61,90," + (.35 + hot * .65) + ")"; x.beginPath(); x.arc(px, py, sz * (front ? 1.25 : 1.05), 0, 6.2832); x.fill(); continue; }
      if (q.nat === B && war && war.t > 1) { const k = 1 - (war.t - 1) / .6; x.fillStyle = "rgba(255,61,90," + (.25 * k) + ")"; x.beginPath(); x.arc(px, py, sz * 1.3, 0, 6.2832); x.fill(); }
      const k = shade[q.nat % shade.length] * (.5 + lit * .7), c = Math.min(255, 245 * k) | 0; x.fillStyle = "rgb(" + c + "," + c + "," + Math.min(255, c + 8) + ")"; x.beginPath(); x.arc(px, py, sz, 0, 6.2832); x.fill(); }
    // the strike
    if (war) { const a = seeds[A].p, b = seeds[B].p, d = ang(a, b), sn = Math.sin(d) || 1, upto = Math.min(1, war.t * 1.4), pts2 = [];
      for (let i = 0; i <= 40 * upto; i++) { const t = i / 40, k1 = Math.sin((1 - t) * d) / sn, k2 = Math.sin(t * d) / sn, n = rot([a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2]), lift = 1 + Math.sin(t * Math.PI) * .3; pts2.push([cx + n[0] * R * lift, cy + n[1] * R * lift]); }
      if (pts2.length > 1) { x.save(); x.strokeStyle = "#ff3d5a"; x.lineWidth = 1.8; x.setLineDash([4, 4]); x.shadowColor = "#ff3d5a"; x.shadowBlur = 10; x.globalAlpha = war.t > 1 ? Math.max(0, 1 - (war.t - 1) / .6) : 1; x.beginPath(); pts2.forEach(([p, q], i) => i ? x.lineTo(p, q) : x.moveTo(p, q)); x.stroke(); x.restore(); }
      if (upto >= 1) { if (!war.boom) { war.boom = 1; window.SOV && SOV.drum && SOV.drum(1); } const e = pts2[pts2.length - 1], k = Math.max(0, 1 - (war.t - .72) / .9), g2 = x.createRadialGradient(e[0], e[1], 0, e[0], e[1], R * .32); g2.addColorStop(0, "rgba(255,170,180," + .85 * k + ")"); g2.addColorStop(.3, "rgba(255,61,90," + .35 * k + ")"); g2.addColorStop(1, "rgba(255,61,90,0)"); x.fillStyle = g2; x.fillRect(e[0] - R * .35, e[1] - R * .35, R * .7, R * .7); } }
    x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, R, 0, 6.2832); x.stroke();
    // the hour ring: the real hour, ticking
    const r0 = R + Math.max(8, R * .07), frac = (Date.now() % 3600e3) / 3600e3, tl = Math.max(4, R * .04);
    for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + i / 60 * 6.2832, l = i % 5 ? tl : tl * 2.1, on = i / 60 < frac; x.strokeStyle = on ? "rgba(255,61,90,.9)" : "rgba(255,255,255,.26)"; x.lineWidth = i % 5 ? 1.2 : 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * (r0 + l), cy + Math.sin(a) * (r0 + l)); x.stroke(); }
    const ha = -Math.PI / 2 + frac * 6.2832; x.fillStyle = "#ff3d5a"; x.shadowColor = "#ff3d5a"; x.shadowBlur = 14; x.beginPath(); x.arc(cx + Math.cos(ha) * (r0 + tl * .6), cy + Math.sin(ha) * (r0 + tl * .6), Math.max(2.5, R * .022), 0, 6.2832); x.fill(); x.shadowBlur = 0;
    requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  return G; };
})();
