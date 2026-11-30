// sovra · the map: the real world, drawn as dots. one dot per tile, each nation a shade of white, this hour's fights in red
(function(){
const M = window.SovMap = {};
M.mount = (cv, opts) => {
  opts = opts || {}; const x = cv.getContext("2d"); let w = null, map = null, sel = null, hov = null, dpr = 1, Wd = 0, Ht = 0, geo = null, t = 0;
  const api = { set(world){ w = world; map = SovWorld.build(world.nations); const L = SovWorld.land(); map.tiles.forEach((tl, i) => { tl.edge = L[i].nb.some(j => map.tiles[j].o !== tl.o); }); layout(); }, select(m){ sel = m; if (opts.onSelect) opts.onSelect(m); }, get sel(){ return sel; }, get map(){ return map; } };
  function layout(){ dpr = Math.min(2, devicePixelRatio || 1); Wd = cv.clientWidth; Ht = cv.clientHeight; cv.width = Wd * dpr | 0; cv.height = Ht * dpr | 0; if (!map) return;
    // fit the land's bounding box
    let c0 = 1e9, c1 = -1e9, r0 = 1e9, r1 = -1e9; map.tiles.forEach(tl => { const cx = tl.c + (tl.r & 1) * .5; c0 = Math.min(c0, cx); c1 = Math.max(c1, cx); r0 = Math.min(r0, tl.r); r1 = Math.max(r1, tl.r); });
    const cw = c1 - c0 + 1.4, rh = (r1 - r0) * .866 + 1.4, s = Math.min(Wd / cw, Ht / rh); geo = { s, ox: (Wd - cw * s) / 2 - c0 * s + s * .7, oy: (Ht - rh * s) / 2 - r0 * .866 * s + s * .7 }; }
  const pos = tl => [geo.ox + (tl.c + (tl.r & 1) * .5) * geo.s, geo.oy + tl.r * .866 * geo.s];
  addEventListener("resize", layout);
  const hit = e => { if (!map) return null; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; let best = null, bd = 1e9; map.tiles.forEach(tl => { const [a, b] = pos(tl), d = (a - px) ** 2 + (b - py) ** 2; if (d < bd) { bd = d; best = tl; } }); return bd < (geo.s * .7) ** 2 ? best : null; };
  cv.addEventListener("pointermove", e => { const tl = hit(e); hov = tl ? tl.o : null; cv.style.cursor = hov ? "pointer" : ""; if (opts.onHover) opts.onHover(hov, e); });
  cv.addEventListener("pointerleave", () => { hov = null; if (opts.onHover) opts.onHover(null); });
  cv.addEventListener("click", e => { const tl = hit(e); if (tl && tl.o) { api.select(tl.o); window.SOV && SOV.tick(); } });
  function frame(){ t += 1 / 60; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, Wd, Ht);
    if (map && geo) {
      const rank = {}; w.nations.slice().sort((a, b) => b.army - a.army).forEach((n, i) => { rank[n.mint] = i; });
      const fight = {}; (w.pairs || []).forEach(p => { fight[p.a] = p.b; fight[p.b] = p.a; });
      const focus = sel || hov, foe = focus ? fight[focus] : null, rad = geo.s * .4;
      // sea: a faint grid of dots
      map.tiles.forEach(tl => { const [a, b] = pos(tl);
        const isF = tl.o === focus, isFoe = tl.o === foe, atWar = fight[tl.o] != null;
        let col; if (isF) col = "#ff3d5a"; else if (isFoe) col = "rgba(255,138,154," + (.75 + Math.sin(t * 4) * .2) + ")"; else { col = SOV.tone(rank[tl.o] || 0); }
        x.globalAlpha = focus && !isF && !isFoe ? .5 : 1; x.fillStyle = col; x.beginPath(); x.arc(a, b, rad * (tl.edge ? .62 : 1) * (isF || isFoe ? 1.06 : 1), 0, 6.2832); x.fill();
        if (!focus && atWar && opts.warRing !== false && geo.s >= 11) { x.globalAlpha = .9; x.strokeStyle = "rgba(255,61,90,.55)"; x.lineWidth = 1; x.beginPath(); x.arc(a, b, rad + 1.6, 0, 6.2832); x.stroke(); } });
      x.globalAlpha = 1;
      // the line between this hour's two capitals for the focused nation
      if (focus && foe) { const ca = map.caps.find(c => c.mint === focus), cb = map.caps.find(c => c.mint === foe); if (ca && cb) { const [a1, b1] = pos(ca), [a2, b2] = pos(cb); x.save(); x.strokeStyle = "#ff3d5a"; x.lineWidth = 2; x.setLineDash([5, 5]); x.lineDashOffset = -t * 20; x.shadowColor = "#ff3d5a"; x.shadowBlur = 10; x.beginPath(); x.moveTo(a1, b1); x.quadraticCurveTo((a1 + a2) / 2, Math.min(b1, b2) - geo.s * 3, a2, b2); x.stroke(); x.restore(); } }
      // capitals: the ticker
      if (opts.labels !== false) { x.font = "600 " + Math.max(9, Math.min(12, geo.s * .62)) + "px MO, ui-monospace, monospace"; x.textAlign = "center"; x.textBaseline = "middle";
        map.caps.forEach(c => { const n = w.nations.find(q => q.mint === c.mint); if (!n) return; if (geo.s < 12 && c.mint !== focus && c.mint !== foe) return; const [a, b] = pos(c), lab = "$" + n.sym, tw = x.measureText(lab).width + 10, hi = c.mint === focus || c.mint === foe;
          x.fillStyle = hi ? "#ff3d5a" : "rgba(8,8,11,.82)"; x.strokeStyle = hi ? "#ff3d5a" : "rgba(255,255,255,.22)"; x.lineWidth = 1; const bh = Math.max(15, geo.s * .9);
          x.beginPath(); x.roundRect ? x.roundRect(a - tw / 2, b - bh / 2, tw, bh, 4) : x.rect(a - tw / 2, b - bh / 2, tw, bh); x.fill(); x.stroke(); x.fillStyle = hi ? "#fff" : "#e9eaf0"; x.fillText(lab, a, b + .5); }); }
    }
    requestAnimationFrame(frame); }
  requestAnimationFrame(frame); layout();
  return api; };
})();
