// Отрисовка этажа: плавные стены, заросли и постройки по краям, туман, врата, миникарта и большая карта.
"use strict";
const CH = 640;                                                      // сторона куска карты
// контур пола: «марширующие квадраты» по тому же полю, по которому считаются столкновения
function buildPath(F) {
  const { gw, gh, f } = F, nx = new Map(), P = new Map(), W = (i) => f[i] >= 0.5;
  const pt = (i, j, a, b) => { const k = (0.5 - f[a]) / ((f[b] - f[a]) || 1); return [((a % gw) + 0.5 + (b === a + 1 ? k : 0)) * T, (Math.floor(a / gw) + 0.5 + (b === a + 1 ? 0 : k)) * T]; };
  for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
    const a = j * gw + i, b = a + 1, d = a + gw, c = d + 1, m = (W(a) ? 0 : 1) + (W(b) ? 0 : 2) + (W(c) ? 0 : 4) + (W(d) ? 0 : 8); if (!m || m === 15) continue;
    const e = { T: a * 2, L: a * 2 + 1, B: d * 2, R: b * 2 + 1 }, co = { T: [a, b], L: [a, d], B: [d, c], R: [b, c] };
    for (const [u, v] of { 1: ["TL"], 2: ["RT"], 4: ["BR"], 8: ["LB"], 3: ["RL"], 6: ["BT"], 12: ["LR"], 9: ["TB"], 7: ["BL"], 14: ["LT"], 13: ["TR"], 11: ["RB"], 5: ["TL", "BR"], 10: ["RT", "LB"] }[m]) { nx.set(e[u], e[v]); if (!P.has(e[u])) P.set(e[u], pt(i, j, ...co[u])); }
  }
  const path = new Path2D(), lamps = []; const done = new Set();
  for (const s of nx.keys()) {
    if (done.has(s)) continue; const l = []; let k = s; while (k !== undefined && !done.has(k)) { done.add(k); l.push(P.get(k)); k = nx.get(k); }
    if (l.length < 3) continue; const n = l.length, mid = (i) => [(l[i % n][0] + l[(i + 1) % n][0]) / 2, (l[i % n][1] + l[(i + 1) % n][1]) / 2];
    path.moveTo(...mid(0)); for (let i = 1; i <= n; i++) { path.quadraticCurveTo(l[i % n][0], l[i % n][1], ...mid(i)); if (i % 7 === 3) lamps.push(mid(i)); } path.closePath();
  }
  F.path = path; F.lamps = lamps; F.chunks = new Map();
  if (!F.scen) {                                                     // что растёт за стеной
    const S = [], floorAt = (i) => f[i] < 0.5;
    for (let j = 2; j < gh - 2; j++) for (let i = 2; i < gw - 2; i++) { const a = j * gw + i; if (floorAt(a)) continue; let near = 9; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (floorAt(a + y * gw + x)) near = Math.min(near, Math.max(Math.abs(x), Math.abs(y))); if (near > 2 || Math.random() > (near === 1 ? 0.42 : 0.6)) continue; const low = floorAt(a - gw) || floorAt(a - 2 * gw); S.push({ x: (i + rnd(0.2, 0.8)) * T, y: (j + (low ? 0.95 : rnd(0.4, 0.9))) * T, h: low ? rnd(20, 34) : rnd(46, 98), s: Math.random(), v: rndi(0, 2) }); }
    F.scen = S.sort((a, b) => a.y - b.y);
  }
}
// ---------------------------------------------------------------- заросли и постройки
function drawScen(c, kind, o, A) {
  const { x, y, h, s, v } = o, L1 = s < 0.7 ? A.light : A.alt, dk = mixc(A.wash[1], [4, 6, 14], 0.45), md = mixc(L1, dk, 0.72), W = [255, 255, 255];
  const poly = (p, col) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(x + p[i], y + p[i + 1]); c.closePath(); c.fillStyle = rgb(col); c.fill(); };
  const edge = (p, a = 0.8, w = 1.5) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(x + p[i], y + p[i + 1]); c.strokeStyle = rgb(L1, a); c.lineWidth = w; c.stroke(); };
  c.fillStyle = "rgba(0,0,8,.35)"; c.beginPath(); c.ellipse(x, y, h * 0.42 + 8, h * 0.14 + 4, 0, 0, 6.283); c.fill();
  if (kind === "tree") {
    poly([-4, 0, -2, -h * 0.6, 2, -h * 0.6, 4, 0], [20, 34, 40]); glow(c, x, y - h * 0.75, h * 0.8, L1, 0.2);
    for (const [u, w, r] of [[-0.24, 0.56, 0.3], [0.26, 0.6, 0.28], [0, 0.86, 0.36]]) { c.fillStyle = rgb(mixc(md, dk, 0.35)); c.beginPath(); c.arc(x + u * h, y - w * h, r * h, 0, 6.283); c.fill(); c.fillStyle = rgb(md); c.beginPath(); c.arc(x + u * h - r * h * 0.16, y - w * h - r * h * 0.2, r * h * 0.74, 0, 6.283); c.fill(); c.strokeStyle = rgb(L1, 0.55); c.lineWidth = 1.4; c.beginPath(); c.arc(x + u * h, y - w * h, r * h, 3.5, 5.6); c.stroke(); }
    c.fillStyle = rgb(mixc(L1, W, 0.4), 0.9); for (let i = 0; i < 5; i++) c.fillRect(x + Math.sin(i * 2.4 + s * 9) * h * 0.38, y - h * (0.55 + 0.4 * Math.abs(Math.cos(i * 1.7 + s * 5))), 2.2, 2.2);
  } else if (kind === "crystal" || kind === "spire") {
    glow(c, x, y - h * 0.4, h * 0.8, L1, 0.34); const n = kind === "crystal" ? 4 : 3;
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * h * 0.2, le = u * 0.55, hh = h * (1 - Math.abs(i - (n - 1) / 2) * 0.24), w = h * 0.11; poly([u - w, 0, u + le, -hh, u + w, 0], shade(L1, 0.4)); poly([u - w, 0, u + le, -hh, u - w * 0.1, 0], mixc(L1, dk, 0.32)); edge([u - w, 0, u + le, -hh, u + w, 0], 0.7, 1.2); }
  } else if (kind === "shroom") {
    c.strokeStyle = rgb(mixc(L1, W, 0.5), 0.8); c.lineWidth = h * 0.12; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (s - 0.5) * 18, y - h * 0.4, x, y - h * 0.68); c.stroke(); glow(c, x, y - h * 0.7, h * 0.9, L1, 0.4);
    c.fillStyle = rgb(mixc(L1, dk, 0.35)); c.beginPath(); c.ellipse(x, y - h * 0.66, h * 0.46, h * 0.36, 0, 3.1416, 0); c.quadraticCurveTo(x, y - h * 0.5, x - h * 0.46, y - h * 0.66); c.fill(); c.strokeStyle = rgb(mixc(L1, W, 0.35), 0.9); c.lineWidth = 1.6; c.stroke();
    c.fillStyle = rgb(mixc(A.alt, W, 0.5), 0.9); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + (i - 1.5) * h * 0.2, y - h * (0.78 + 0.1 * Math.sin(i * 2.2 + s * 6)), h * 0.04 + 1, 0, 6.283); c.fill(); }
  } else if (kind === "rock") {
    const p = [-h * 0.4, 0, -h * 0.34, -h * 0.4, -h * 0.05, -h * 0.72, h * 0.26, -h * 0.5, h * 0.42, 0]; poly(p, mixc(dk, [70, 40, 40], 0.4)); poly([-h * 0.34, -h * 0.4, -h * 0.05, -h * 0.72, h * 0.02, -h * 0.3, -h * 0.2, -h * 0.1], mixc(dk, [120, 70, 60], 0.5));
    glow(c, x, y - h * 0.2, h * 0.5, L1, 0.35); edge([-h * 0.05, -h * 0.72, h * 0.03, -h * 0.4, -h * 0.08, -h * 0.22, h * 0.06, 0], 0.95, 2.4);
  } else if (kind === "tank") {
    const w = h * 0.3; c.fillStyle = rgb(dk); c.beginPath(); c.roundRect(x - w, y - h, w * 2, h, w * 0.6); c.fill(); const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, rgb(L1, 0.2)); g.addColorStop(0.35, rgb(L1, 0.75)); g.addColorStop(1, rgb(L1, 0.1)); c.fillStyle = g; c.fillRect(x - w * 0.72, y - h * 0.8, w * 1.44, h * 0.6); glow(c, x, y - h * 0.5, h * 0.6, L1, 0.3); c.strokeStyle = rgb(L1, 0.8); c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - w, y - h, w * 2, h, w * 0.6); c.stroke();
  } else {                                                           // block, mast, tower: постройки
    const w = kind === "mast" ? h * 0.13 : h * 0.3, t = kind === "tower" ? h * 0.12 : 6; poly([-w, 0, -w, -h, w, -h, w, 0], dk); poly([-w, -h, -w + t, -h - t, w + t, -h - t, w, -h], md); poly([w, -h, w + t, -h - t, w + t, -t, w, 0], shade(dk, 0.6)); edge([-w, 0, -w, -h, w, -h, w, 0], 0.55, 1.2);
    c.fillStyle = rgb(L1, 0.8); if (kind === "mast") { edge([-h * 0.3, -h * 0.8, h * 0.3, -h * 0.8], 0.8, 2); glow(c, x, y - h - 4, 26, L1, 0.9); c.beginPath(); c.arc(x, y - h - 4, 3.4, 0, 6.283); c.fill(); } else for (let i = 0; i < 6; i++) if ((i * 7 + v + Math.floor(s * 9)) % 3) c.fillRect(x - w * 0.6 + (i % 2) * w * 0.8, y - h * 0.85 + Math.floor(i / 2) * h * 0.27, w * 0.42, h * 0.1);
  }
}
let _pat = {};
function groundPattern(bid) {                                         // зеркальная плитка: швов не видно
  if (_pat.bid === bid) return _pat.p; const s = 760, g = makeGround(bid, s, s), t = document.createElement("canvas"); t.width = t.height = s * 2; const c = t.getContext("2d");
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.setTransform(a, 0, 0, b, a < 0 ? s * 2 : 0, b < 0 ? s * 2 : 0); c.drawImage(g, 0, 0); }
  _pat = { bid, p: ctx.createPattern(t, "repeat") }; return _pat.p;
}
function chunk(F, i, j) {
  const k = j * 1000 + i; let s = F.chunks.get(k); if (s) { F.chunks.delete(k); F.chunks.set(k, s); return s; }
  const cap = CFG.device === "phone" ? 22 : 34; if (F.chunks.size >= cap) { const [k0, v] = F.chunks.entries().next().value; F.chunks.delete(k0); s = v; }
  s = s || document.createElement("canvas"); s.width = s.height = CH; const c = s.getContext("2d"), ox = i * CH, oy = j * CH, A = BIOME_ART[F.bid] || BIOME_ART.forest, [stone, dark, lite, neon] = WALLS_ART[F.bid] || WALLS_ART.forest, P = F.path;
  c.translate(-ox, -oy); c.lineJoin = c.lineCap = "round";
  const st = (w, col) => { c.lineWidth = w; c.strokeStyle = col; c.stroke(P); };
  st(250, rgb(mixc(A.wash[0], [3, 5, 12], 0.62))); st(170, rgb(mixc(A.wash[1], [4, 6, 14], 0.5)));
  const kind = (STYLE[F.bid] || STYLE.forest).scen; for (const o of F.scen) if (o.x > ox - 90 && o.x < ox + CH + 90 && o.y > oy - 30 && o.y < oy + CH + 140) drawScen(c, kind, o, A);
  st(60, rgb(dark)); c.save(); c.translate(0, -18); st(50, rgb(dark)); st(42, rgb(stone)); c.translate(0, -5); st(30, rgb(mixc(stone, lite, 0.3))); c.restore();
  c.save(); c.clip(P); c.fillStyle = groundPattern(F.bid); c.fillRect(ox, oy, CH, CH);
  for (const m of F.rooms) if (m.x < ox + CH && m.x + m.w > ox && m.y < oy + CH && m.y + m.h > oy) drawPlaza(c, m, A, neon);
  c.save(); c.translate(0, 16); st(64, "rgba(0,0,8,.2)"); st(34, "rgba(0,0,8,.3)"); c.restore();
  st(26, rgb(neon, 0.1)); st(11, rgb(neon, 0.24)); c.restore(); st(3, rgb(mixc(neon, [255, 255, 255], 0.35), 0.92));
  for (const [x, y] of F.lamps) if (x > ox - 40 && x < ox + CH + 40 && y > oy - 40 && y < oy + CH + 40) { glow(c, x, y - 10, 30, neon, 0.6); c.fillStyle = rgb(dark); c.fillRect(x - 5, y - 14, 10, 17); c.fillStyle = rgb(mixc(neon, [255, 255, 255], 0.6)); c.fillRect(x - 2, y - 12, 4, 10); }
  F.chunks.set(k, s); return s;
}
// рисунок на полу: по нему видно, что это за место
function drawPlaza(c, m, A, neon) {
  const R = Math.min(m.w, m.h) * 0.4, col = m.lair ? [255, 90, 110] : { altar: [190, 130, 255], well: [110, 255, 200], treasure: [255, 210, 110], shop: [125, 240, 255], boss: [255, 120, 140], start: A.light }[m.kind] || neon;
  c.save(); c.translate(m.cx, m.cy); c.scale(1, 0.8); const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.3); g.addColorStop(0, rgb(col, 0.16)); g.addColorStop(1, rgb(col, 0)); c.fillStyle = g; c.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
  if (m.den) { c.restore(); return; }
  c.strokeStyle = rgb(col, 0.34); for (const [k, w, n] of [[1, 3, 8], [0.88, 1.5, 24], [0.55, 2, 3]]) { c.lineWidth = w; for (let i = 0; i < n; i++) { const a = i / n * 6.283; c.beginPath(); c.arc(0, 0, R * k, a, a + 5 / n); c.stroke(); } }
  if (m.lair) { c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 3; i++) { const a = i * 2.094 - 1.57; c.lineTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88); } c.stroke(); } c.restore();
}
// ---------------------------------------------------------------- кадр
function drawFloor(cx, cy, vw, vh) {
  const F = GS.floor; if (!F.path) buildPath(F);
  const i0 = Math.floor((cx - 10) / CH), i1 = Math.floor((cx + vw + 10) / CH), j0 = Math.floor((cy - 10) / CH), j1 = Math.floor((cy + vh + 10) / CH);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) ctx.drawImage(chunk(F, i, j), i * CH, j * CH);
  // один кусок впрок по ходу движения, чтобы кадр не дёргался
  const px = Math.sign(GS.player.dirx || 0), py = Math.sign(GS.player.diry || 0); if (px || py) { const pi = px > 0 ? i1 + 1 : px < 0 ? i0 - 1 : i0, pj = py > 0 ? j1 + 1 : py < 0 ? j0 - 1 : j0; const list = []; if (px) for (let j = j0; j <= j1; j++) list.push([pi, j]); if (py) for (let i = i0; i <= i1; i++) list.push([i, pj]); const q = list.find(([a, b]) => !F.chunks.has(b * 1000 + a)); if (q && F.chunks.size < 30) chunk(F, q[0], q[1]); }
  const vis = (x, y, r) => x > cx - r && x < cx + vw + r && y > cy - r && y < cy + vh + r;
  for (const q of F.patches) if (vis(q.x, q.y, q.r)) drawPatch(q);
  drawDecals(vis); drawCracks();
  for (const m of F.rooms) if (vis(m.cx, m.cy, m.w / 2 + 80)) { drawRoomExtras(m); drawLandmark(m); }
  drawRoomExtras(F.out); drawGate(F, vis);
  for (const l of F.loot) if (vis(l.x, l.y, 80)) drawLoot(l);
  if (F.portal) drawShaft(F.portal);
  for (const s of GS.spawnFx) { const k = 1 - Math.min(1, s.t / 0.6); ctx.strokeStyle = `rgba(255,120,160,${0.8 * k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.x, s.y, 26 * k + 6, 12 * k + 3, 0, 0, 6.283); ctx.stroke(); glow(ctx, s.x, s.y - 10, 30, [255, 100, 150], 0.4 * k); }
}
function drawFog(cx, cy, vw, vh) {
  const F = GS.floor, { gw, gh } = F; if (!F.fogCv) { F.fogCv = document.createElement("canvas"); F.fogCv.width = gw; F.fogCv.height = gh; F.fogIm = F.fogCv.getContext("2d").createImageData(gw, gh); F.fogDirty = true; }
  if (F.fogDirty && GS.t - (F.fogAt || 0) > 0.04 || F.fogAt > GS.t) {
    const dt = clamp(GS.t - (F.fogAt || 0), 0.02, 0.1); F.fogAt = GS.t; const v = VOID_ART[GS.bid] || [6, 8, 18], d = F.fogIm.data; let move = false;
    for (let i = 0; i < F.fog.length; i++) { const to = F.seenT[i] ? 0 : 1; if (F.fog[i] > to) { F.fog[i] = Math.max(to, F.fog[i] - dt * 2.6); move = true; } const o = i * 4; d[o] = v[0] * 0.7; d[o + 1] = v[1] * 0.7; d[o + 2] = v[2] * 0.8; d[o + 3] = F.fog[i] * 252; }
    F.fogCv.getContext("2d").putImageData(F.fogIm, 0, 0); F.fogDirty = move;
  }
  ctx.imageSmoothingEnabled = true; const x0 = clamp(Math.floor(cx / T) - 1, 0, gw), y0 = clamp(Math.floor(cy / T) - 1, 0, gh), x1 = clamp(Math.ceil((cx + vw) / T) + 1, 0, gw), y1 = clamp(Math.ceil((cy + vh) / T) + 1, 0, gh);
  if (x1 > x0 && y1 > y0) ctx.drawImage(F.fogCv, x0, y0, x1 - x0, y1 - y0, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
}
// врата стража и барьер во время боя
function drawGate(F, vis) {
  const B = F.boss; if (!barred(B) || !vis(B.cx, B.cy, B.w / 2 + 200)) return; const c = B.sealed ? [255, 205, 100] : [255, 90, 120], t = GS.t;
  if (!B.gates) { B.gates = []; const run = (x0, y0, dx, dy, n) => { let s = null; for (let i = 0; i <= n; i++) { const x = x0 + dx * i, y = y0 + dy * i, o = i < n && field(F, x, y) < 0.5; if (o && !s) s = [x, y]; if (!o && s) { B.gates.push([s[0], s[1], x, y]); s = null; } } }; run(B.x, B.y, 16, 0, B.w / 16); run(B.x, B.y + B.h, 16, 0, B.w / 16); run(B.x, B.y, 0, 16, B.h / 16); run(B.x + B.w, B.y, 0, 16, B.h / 16); }
  for (const [x1, y1, x2, y2] of B.gates) {
    ctx.save(); ctx.globalCompositeOperation = "lighter"; for (let k = 0; k < 3; k++) { ctx.strokeStyle = rgb(c, 0.5 + 0.25 * Math.sin(t * 5 + k * 2)); ctx.lineWidth = 9 - k * 3; ctx.beginPath(); ctx.moveTo(x1, y1 - k * 16); ctx.lineTo(x2, y2 - k * 16); ctx.stroke(); } ctx.restore();
    if (B.sealed) { const x = (x1 + x2) / 2, y = (y1 + y2) / 2 - 30; glow(ctx, x, y, 90, c, 0.6); bossIcon(ctx, DATA.bossOf[F.bid], x, y, 30); for (let i = 0; i < F.need; i++) { ctx.fillStyle = i < F.seals ? "#7dffb0" : "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(x - (F.need - 1) * 13 + i * 26, y + 50, 8, 0, 6.283); ctx.fill(); ctx.strokeStyle = "#0a1024"; ctx.lineWidth = 2; ctx.stroke(); } if ((GS.player.x - x) ** 2 + (GS.player.y - y) ** 2 < 260 * 260) txt(L("Сними печати в логовах", "Break the seals in the lairs"), x, y - 52, 16, "#ffe6a8", "center"); }
  }
}
function drawLandmark(m) {
  const x = m.cx, y = m.cy, t = GS.t;
  if (m.chest) { shadowAt(ctx, x, y + 4, 26); if (!m.chest.open) glow(ctx, x, y - 14, 50, [255, 200, 110], 0.5 + 0.2 * Math.sin(t * 3)); ctx.fillStyle = m.chest.open ? "#141c34" : "#243660"; ctx.beginPath(); ctx.roundRect(x - 24, y - 26, 48, 30, 5); ctx.fill(); ctx.strokeStyle = m.chest.open ? "#3d5078" : "#ffd060"; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = m.chest.open ? "#3d5078" : "#ffe6a0"; ctx.fillRect(x - 24, y - 15, 48, 2.5); ctx.fillRect(x - 5, y - 20, 10, 11); }
  if (m.kind === "altar") {
    shadowAt(ctx, x, y + 6, 46); ctx.fillStyle = "#1a1838"; ctx.beginPath(); ctx.moveTo(x - 44, y + 8); ctx.lineTo(x - 30, y - 24); ctx.lineTo(x + 30, y - 24); ctx.lineTo(x + 44, y + 8); ctx.fill(); ctx.strokeStyle = m.used ? "#46406e" : "#c79cff"; ctx.lineWidth = 2.4; ctx.stroke();
    if (!m.used) { glow(ctx, x, y - 70, 95, [176, 124, 255], 0.55); ["F", "W", "E", "A", "L", "S"].forEach((e, i) => { const a = t * 0.9 + i * 1.047; elemIcon(ctx, e, x + Math.cos(a) * 44, y - 74 + Math.sin(a) * 18, 11); }); ctx.fillStyle = "#f0e2ff"; ctx.beginPath(); const h = 24 + Math.sin(t * 2) * 3; ctx.moveTo(x, y - 74 - h); ctx.lineTo(x + 11, y - 74); ctx.lineTo(x, y - 74 + h); ctx.lineTo(x - 11, y - 74); ctx.fill(); }
  }
  if (m.kind === "well") { shadowAt(ctx, x, y + 8, 50); ctx.fillStyle = "#16303a"; ctx.beginPath(); ctx.ellipse(x, y, 48, 26, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = m.used ? "#2c5a60" : "#8dffd8"; ctx.lineWidth = 4; ctx.stroke(); if (!m.used) { glow(ctx, x, y - 8, 90, [110, 255, 200], 0.55); for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; ctx.strokeStyle = rgb([190, 255, 235], 0.8 * (1 - k)); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 40 * k, 21 * k, 0, 0, 6.283); ctx.stroke(); } txt("♥", x, y - 34 + Math.sin(t * 2.4) * 4, 24, "#c8ffe8", "center"); } }
  if (m.log && !m.log.read) { const l = m.log; glow(ctx, l.x, l.y - 18, 44, [125, 240, 255], 0.6); ctx.fillStyle = "#0d1a30"; ctx.beginPath(); ctx.roundRect(l.x - 13, l.y - 32 + Math.sin(t * 3) * 3, 26, 34, 5); ctx.fill(); ctx.strokeStyle = "#7df0ff"; ctx.lineWidth = 2; ctx.stroke(); for (let i = 0; i < 3; i++) { ctx.fillStyle = "#7df0ff"; ctx.fillRect(l.x - 7, l.y - 24 + i * 7 + Math.sin(t * 3) * 3, 14 - i * 3, 2); } }
}
function drawShaft(P) {
  const k = Math.min(1, P.t), t = GS.t, x = P.x, y = P.y, R = 74 * k, c = [150, 130, 255]; glow(ctx, x, y, 170 * k, c, 0.5); ctx.fillStyle = "#02030a"; ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.62, 0, 0, 6.283); ctx.fill();
  for (let i = 0; i < 5; i++) { const q = ((t * 0.35 + i / 5) % 1), r = R * (1 - q * 0.86); ctx.strokeStyle = rgb(mixc(c, [125, 240, 255], i / 5), 0.85 * (1 - q)); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + q * 22, r, r * 0.62, 0, 0, 6.283); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 0.3; ctx.fillStyle = "#a8b8ff"; ctx.beginPath(); ctx.arc(x + Math.cos(a) * R * 1.12, y + Math.sin(a) * R * 0.7, 4, 0, 6.283); ctx.fill(); }
}
// ---------------------------------------------------------------- карты
function mapCanvas(F) {
  const k = F.seenT.reduce ? F.mmAt : 0; if (F.mm && GS.t - k < 0.4 && GS.t >= k) return F.mm; F.mmAt = GS.t; F.mm = F.mm || document.createElement("canvas"); const q = 3, { gw, gh, f } = F; F.mm.width = gw * q; F.mm.height = gh * q; const c = F.mm.getContext("2d"), n = (WALLS_ART[F.bid] || WALLS_ART.forest)[3];
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x; if (F.seenT[i] !== 2) continue; const r = F.rid[i], m = r >= 0 ? F.rooms[r] : null; c.fillStyle = m ? (m.state === "fight" ? "rgb(150,40,64)" : m.state === "idle" ? rgb(mixc(m.lair ? [255, 90, 110] : n, [16, 24, 46], 0.6)) : rgb(mixc(n, [16, 26, 48], 0.62))) : rgb(mixc(n, [18, 26, 48], 0.76)); c.fillRect(x * q, y * q, q, q); if (f[i - 1] >= 0.5 || f[i + 1] >= 0.5 || f[i - gw] >= 0.5 || f[i + gw] >= 0.5) { c.fillStyle = rgb(n, 0.8); if (f[i - 1] >= 0.5) c.fillRect(x * q, y * q, 1, q); if (f[i + 1] >= 0.5) c.fillRect(x * q + q - 1, y * q, 1, q); if (f[i - gw] >= 0.5) c.fillRect(x * q, y * q, q, 1); if (f[i + gw] >= 0.5) c.fillRect(x * q, y * q + q - 1, q, 1); } }
  return F.mm;
}
const PLACE = { lair: ["Логово с печатью", "Lair with a seal", "#ff7a8c"], den: ["Логово", "Den", "#c4d6ee"], altar: ["Алтарь стихий", "Element altar", "#c79cff"], well: ["Родник", "Spring", "#8dffd8"], treasure: ["Артефакт", "Artifact", "#ffd060"], shop: ["Лавка", "Shop", "#7df0ff"], secret: ["Тайник", "Secret", "#ffb0e0"], boss: ["Страж", "Guardian", "#ff5a7a"] };
function mapMarks(F, X, Y, k, s, clip) {
  const put = (x, y, f) => { const u = X + x * k, v = Y + y * k; if (!clip || (u > clip[0] + s && u < clip[0] + clip[2] - s && v > clip[1] + s && v < clip[1] + clip[3] - s)) f(u, v); };
  for (const m of F.rooms) {
    const know = m.seen || hasItem("compass"), t = m.kind === "fight" ? (m.lair ? "lair" : "den") : m.kind; if ((!know && t !== "boss") || t === "start" || (t === "secret" && !m.seen) || !PLACE[t]) continue;
    put(m.cx, m.cy, (u, v) => { if (t === "boss") return bossIcon(ctx, DATA.bossOf[F.bid], u, v, s * 1.1); const done = t === "altar" || t === "well" ? m.used : t === "treasure" || t === "secret" ? m.pedestals && m.pedestals[0].taken : m.state === "clear"; if (t === "den" && done && !(m.chest && !m.chest.open)) return; const g = m.chest && !m.chest.open ? "★" : { lair: "◆", den: "•", altar: "✦", well: "♥", treasure: "★", shop: "●", secret: "?" }[t]; txt(g, u, v, s * 1.5, done && t !== "shop" && !m.chest ? "rgba(160,180,210,.45)" : PLACE[t][2], "center", FONT); });
  }
  for (const l of F.loot) put(l.x, l.y, (u, v) => txt("†", u, v, s * 1.5, "#ffd060", "center"));
  if (F.portal) put(F.portal.x, F.portal.y, (u, v) => { ctx.strokeStyle = "#b8a8ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(u, v, s * 0.8, 0, 6.283); ctx.stroke(); });
  const p = GS.player; put(p.x, p.y, (u, v) => { glow(ctx, u, v, s * 1.6, [255, 255, 255], 0.6); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(u, v, s * 0.42, 0, 6.283); ctx.fill(); });
}
function drawMinimap() {
  const F = GS.floor, p = GS.player, W = 206, H = 146, X = V.W - W - 14, Y = 66, M = mapCanvas(F), k = 0.066, mk = k * T / 3;
  ctx.save(); cutRect(X, Y, W, H, 12); ctx.fillStyle = "rgba(6,10,24,.82)"; ctx.fill(); ctx.clip(); ctx.imageSmoothingEnabled = false;
  const ox = X + W / 2 - p.x * k, oy = Y + H / 2 - p.y * k; ctx.drawImage(M, ox, oy, M.width * mk, M.height * mk); ctx.imageSmoothingEnabled = true; mapMarks(F, ox, oy, k, 9, [X, Y, W, H]); ctx.restore();
  cutRect(X, Y, W, H, 12); ctx.strokeStyle = "rgba(125,240,255,.5)"; ctx.lineWidth = 1.4; ctx.stroke(); txt(CFG.device === "phone" ? L("карта", "map") : L("карта [M]", "map [M]"), X + W - 10, Y + H - 11, 11, "#9db2cf", "right");
  BUTTONS.push([X, Y, W, H, openMap, CFG.device === "phone" ? "touch" : "click"]);
}
function openMap() { if (GS.mode === "play") { GS.mode = "map"; GS.mapT = GS.t; AUDIO.play("card"); } else if (GS.mode === "map") GS.mode = "play"; }
// большая карта: этаж слева, справа обитатели, их слабость и трофейное оружие
function drawMapScreen() {
  const F = GS.floor, por = V.H > V.W, M = mapCanvas(F); ctx.fillStyle = "rgba(3,5,16,.9)"; ctx.fillRect(0, 0, V.W, V.H);
  txt(nm(biomeAt(F.fi)) + L(" · этаж ", " · floor ") + (F.fi + 1), 36, 42, 30, "#7df0ff", "left", TITLE); txt(L("Печати ", "Seals ") + F.seals + "/" + F.need, 36, 72, 16, "#ffd060", "left");
  const bw = por ? V.W - 40 : V.W - 430, bh = por ? V.H * 0.44 : V.H - 170, k = Math.min(bw / F.w, bh / F.h), w = F.w * k, h = F.h * k, X = 20 + (bw - w) / 2, Y = 92 + (bh - h) / 2;
  panel(X - 6, Y - 6, w + 12, h + 12, 0.7); ctx.imageSmoothingEnabled = false; ctx.drawImage(M, X, Y, w, h); ctx.imageSmoothingEnabled = true; mapMarks(F, X, Y, k, 13);
  const x = por ? 20 : V.W - 390, y = por ? 92 + bh + 24 : 92, W = por ? V.W - 40 : 370, ks = Object.keys(biomeAt(F.fi).kinds), rh = Math.min(50, (por ? V.H - y - 150 : V.H - 230) / Math.max(1, Math.ceil(ks.length / (por ? 2 : 1)))); txt(L("Обитатели: слабость и трофей", "Dwellers: weakness and trophy"), x, y - 4, 16, "#eaf6ff", "left", TITLE);
  ks.forEach((q, i) => { const cw = por ? W / 2 : W, xx = x + (por ? (i % 2) * cw : 0), yy = y + 16 + (por ? Math.floor(i / 2) : i) * rh, wk = WEAPONS[q], got = ARSENAL.has(q), s = enemySprite(q, 17, 0); panel(xx, yy, cw - 8, rh - 6, 0.7); ctx.drawImage(s, xx + 2, yy + rh / 2 - 34, 46, 46); txt(nm(DATA.enemies[q]), xx + 50, yy + rh * 0.28, 14, "#eaf6ff", "left"); famIcon(weakOf(q), xx + 60, yy + rh * 0.66, 9); if (wk) txt("† " + nm(wk), xx + 78, yy + rh * 0.66, 12, got ? "#ffd060" : "#8496b4", "left"); });
  if (!por) txt("◆ " + L("печать", "seal") + "   ✦ " + L("алтарь", "altar") + "   ♥ " + L("родник", "spring") + "   ★ " + L("находка", "treasure") + "   ● " + L("лавка", "shop") + "   † " + L("оружие", "weapon"), 36, V.H - 40, 15, "#bccde6", "left");
  button(V.W - 230, V.H - 72, 200, 52, L("Закрыть", "Close"), openMap, { size: 20, col: [0, 128, 176] });
}
// стрелка вокруг героя: идёт по тропам, а не сквозь стены
function drawCompass() {
  const F = GS.floor, p = GS.player; if (GS.cur || !F.tflow || !F.tgt || (F.tgt.x - p.x) ** 2 + (F.tgt.y - p.y) ** 2 < 260 * 260) return; let x = p.x, y = p.y; for (let i = 0; i < 6; i++) { const d = flowDir(F, F.tflow, x, y); if (!d) break; x += d[0] * T * 0.9; y += d[1] * T * 0.9; } if (x === p.x && y === p.y) return;
  const a = Math.atan2(y - p.y, x - p.x), to = F.cmp === undefined ? a : F.cmp + Math.atan2(Math.sin(a - F.cmp), Math.cos(a - F.cmp)) * 0.15; F.cmp = to; const R = 74 + Math.sin(GS.t * 5) * 5, X = p.x + Math.cos(to) * R, Y = p.y - 14 + Math.sin(to) * R * 0.85;
  glow(ctx, X, Y, 26, [255, 214, 120], 0.55); ctx.save(); ctx.translate(X, Y); ctx.rotate(to); ctx.fillStyle = "#ffe6a0"; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.fill(); ctx.restore();
}
