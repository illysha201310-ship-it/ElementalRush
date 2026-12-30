// Вид способностей: облака и лужи, снаряды со шлейфами, расходящиеся волны, взмахи, следы на полу, знаки под героем.
"use strict";
const WHITE = [255, 255, 255];
const inView = (x, y, r) => { const Z = zoom(); return x > GS.cam.x - r && x < GS.cam.x + V.W / Z + r && y > GS.cam.y - r && y < GS.cam.y + V.H / Z + r; };
const zoneFam = (z) => (z.src && z.src.fam) || "light";
// ---------------------------------------------------------------- области на земле
function goo(z, k, n, amp, sp) { ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.283, r = z.r * k * (1 + amp * Math.sin(a * 3 + z.ang + GS.t * sp) + amp * 0.7 * Math.sin(a * 5 - GS.t * sp * 1.3 + z.ang)); ctx.lineTo(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r * 0.78); } ctx.closePath(); }
const ZONE_FX = {
  lava(z, k, c) {
    ctx.globalAlpha = k; goo(z, 1, 26, 0.05, 1.2); ctx.fillStyle = rgb(shade(c, 0.32), 0.92); ctx.fill(); goo(z, 0.86, 24, 0.06, 1.6); ctx.fillStyle = rgb(c, 0.9); ctx.fill(); goo(z, 0.55, 20, 0.12, 2.2); ctx.fillStyle = rgb(mixc(c, [255, 236, 130], 0.62), 0.95); ctx.fill();
    ctx.fillStyle = rgb(shade(c, 0.28), 0.75); for (let i = 0; i < 6; i++) { const a = i * 1.05 + z.ang + GS.t * 0.2, d = z.r * (0.3 + 0.45 * ((i * 0.37) % 1)); ctx.beginPath(); ctx.ellipse(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d * 0.75, z.r * 0.13, z.r * 0.07, a, 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1; flames(z, k, 5, c); glow(ctx, z.x, z.y, z.r * 1.5, c, 0.42 * k);
  },
  fire(z, k, c) { goo(z, 0.95, 20, 0.08, 2); ctx.fillStyle = rgb(shade(c, 0.3), 0.5 * k); ctx.fill(); flames(z, k, Math.min(16, 6 + z.r / 14), c); glow(ctx, z.x, z.y, z.r * 1.5, c, 0.5 * k); },
  mire(z, k, c) {
    ctx.globalAlpha = k; goo(z, 1, 26, 0.06, 0.8); ctx.fillStyle = rgb(shade(c, 0.38), 0.85); ctx.fill(); ctx.strokeStyle = rgb(mixc(c, WHITE, 0.25), 0.7); ctx.lineWidth = 2.4; ctx.stroke(); goo(z, 0.72, 22, 0.1, 1.1); ctx.fillStyle = rgb(c, 0.4); ctx.fill();
    for (let i = 0; i < 7; i++) { const q = (GS.t * 0.6 + i * 0.37) % 1, a = i * 2.4 + z.ang, d = z.r * 0.72 * ((i * 0.31) % 1), r = 3 + q * z.r * 0.09; ctx.strokeStyle = rgb(mixc(c, WHITE, 0.55), 0.9 * (1 - q)); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d * 0.75 - q * 9, r, 0, 6.283); ctx.stroke(); } ctx.globalAlpha = 1;
  },
  spores(z, k, c) { ZONE_FX.mire(z, k * 0.6, c); glow(ctx, z.x, z.y - 10, z.r * 1.4, c, 0.3 * k); for (let i = 0; i < 12; i++) { const a = i * 2.4 + GS.t * 0.5, d = z.r * 0.85 * ((i * 0.41 + 0.15) % 1), h = ((GS.t * 26 + i * 23) % 62); glow(ctx, z.x + Math.cos(a) * d, z.y + Math.sin(a) * d * 0.75 - h, 12, mixc(c, WHITE, 0.25), 0.8 * k * (1 - h / 62)); } },
  tornado(z, k, c) {
    const f = zoneFam(z) === "fire" || z.kind === "firetornado"; ctx.fillStyle = "rgba(0,0,10,.3)"; ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r * 0.75, z.r * 0.36, 0, 0, 6.283); ctx.fill(); glow(ctx, z.x, z.y - z.r * 0.8, z.r * 1.7, c, 0.42 * k); ctx.lineCap = "round";
    for (let i = 0; i < 11; i++) { const q = i / 10, y = z.y - q * z.r * 1.95, w = z.r * (0.2 + 0.76 * q), x = z.x + Math.sin(GS.t * 3.4 + q * 3.4) * z.r * 0.16 * q, a = GS.t * (11 - q * 5) + i * 1.3; for (let j = 0; j < 2; j++) { ctx.strokeStyle = rgb(j ? mixc(c, WHITE, 0.7) : f ? mixc(c, [255, 220, 90], q) : c, (j ? 0.85 : 0.5) * k); ctx.lineWidth = j ? 2 : 7 - q * 2; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.32, 0, a + j * 2.6, a + j * 2.6 + 2.5); ctx.stroke(); } }
    for (let i = 0; i < 7; i++) { const q = (GS.t * 0.9 + i / 7) % 1, a = GS.t * 8 + i * 2; ctx.fillStyle = rgb(mixc(c, WHITE, 0.4), k * (1 - q)); ctx.fillRect(z.x + Math.cos(a) * z.r * (0.25 + q * 0.7), z.y - q * z.r * 1.8 + Math.sin(a) * z.r * 0.2, 4, 4); } if (f) flames(z, k, 6, c);
  },
  frost(z, k, c) {
    goo(z, 1, 12, 0.03, 0); ctx.fillStyle = rgb(shade(c, 0.5), 0.36 * k); ctx.fill(); ctx.strokeStyle = rgb(mixc(c, WHITE, 0.5), 0.85 * k); ctx.lineWidth = 2; ctx.stroke(); ctx.save(); ctx.translate(z.x, z.y); ctx.scale(z.r * 0.92, z.r * 0.7); ctx.rotate(z.ang); ctx.beginPath(); CURVE.snow(ctx); ctx.restore(); ctx.strokeStyle = rgb(mixc(c, WHITE, 0.6), 0.75 * k); ctx.lineWidth = 2.6; ctx.stroke();
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + z.ang, x = z.x + Math.cos(a) * z.r * 0.92, y = z.y + Math.sin(a) * z.r * 0.72, h = (12 + (i % 3) * 8) * k; ctx.fillStyle = rgb(shade(c, 0.6), 0.9 * k); ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 1, y - h); ctx.lineTo(x + 6, y); ctx.fill(); ctx.fillStyle = rgb(mixc(c, WHITE, 0.75), 0.9 * k); ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 1, y - h); ctx.lineTo(x, y); ctx.fill(); }
    for (let i = 0; i < 12; i++) { const q = (GS.t * 0.8 + i * 0.29) % 1, a = i * 2.4 + GS.t * 0.6; ctx.fillStyle = rgb(WHITE, k * (1 - q) * 0.9); ctx.fillRect(z.x + Math.cos(a) * z.r * 0.8 * ((i * 0.37) % 1), z.y + Math.sin(a) * z.r * 0.55 - 60 * (1 - q), 3, 3); }
  },
  void(z, k, c) {
    const R = z.r; glow(ctx, z.x, z.y, R * 1.5, c, 0.55 * k); ctx.save(); ctx.translate(z.x, z.y); ctx.scale(1, 0.74); ctx.lineCap = "round";
    for (let j = 0; j < 5; j++) { ctx.beginPath(); for (let i = 0; i <= 20; i++) { const q = i / 20, a = j * 1.2566 - GS.t * 3.6 + q * 3.6; ctx.lineTo(Math.cos(a) * R * q, Math.sin(a) * R * q); } ctx.strokeStyle = rgb(j % 2 ? mixc(c, WHITE, 0.45) : c, 0.7 * k); ctx.lineWidth = 4.5; ctx.stroke(); }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.5); g.addColorStop(0, `rgba(2,0,8,${k})`); g.addColorStop(0.7, `rgba(4,0,14,${0.92 * k})`); g.addColorStop(1, "rgba(4,0,14,0)"); ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2); ctx.strokeStyle = rgb(mixc(c, WHITE, 0.6), 0.9 * k); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, R * 0.3 * (1 + 0.06 * Math.sin(GS.t * 12)), 0, 6.283); ctx.stroke();
    for (let i = 0; i < 14; i++) { const q = 1 - (GS.t * 0.8 + i / 14) % 1, a = i * 2.4 - GS.t * 3 + (1 - q) * 4; ctx.fillStyle = rgb(mixc(c, WHITE, 0.5), k * 0.9); ctx.fillRect(Math.cos(a) * R * q - 2, Math.sin(a) * R * q - 2, 4, 4); } ctx.restore();
  },
  steam(z, k, c) { for (let i = 0; i < 9; i++) { const a = i * 0.698 + z.ang + GS.t * 0.35, d = z.r * (0.2 + 0.55 * ((i * 0.43) % 1)), r = z.r * (0.34 + 0.12 * Math.sin(GS.t * 2 + i)); glow(ctx, z.x + Math.cos(a) * d, z.y + Math.sin(a) * d * 0.7 - 12 - (GS.t * 18 + i * 9) % 22, r * 1.5, c, 0.3 * k); } ctx.strokeStyle = rgb(c, 0.4 * k); ctx.lineWidth = 2; goo(z, 0.96, 24, 0.05, 1); ctx.stroke(); },
  web(z, k, c) { ctx.save(); ctx.translate(z.x, z.y); ctx.scale(1, 0.78); ctx.strokeStyle = rgb(mixc(c, WHITE, 0.6), 0.8 * k); ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * 0.698; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * z.r, Math.sin(a) * z.r); } for (const q of [0.3, 0.55, 0.8, 1]) for (let i = 0; i <= 9; i++) { const a = i * 0.698, f = i ? "quadraticCurveTo" : "moveTo"; if (i) ctx[f](Math.cos(a - 0.35) * z.r * q * 0.84, Math.sin(a - 0.35) * z.r * q * 0.84, Math.cos(a) * z.r * q, Math.sin(a) * z.r * q); else ctx[f](z.r * q, 0); } ctx.stroke(); ctx.restore(); },
  rune(z, k, c) {                                                    // магический круг: всё, у чего нет своей картинки
    const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r); g.addColorStop(0, rgb(c, 0.32 * k)); g.addColorStop(0.8, rgb(c, 0.16 * k)); g.addColorStop(1, rgb(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.78, 0, 0, 6.283); ctx.fill(); sigil(z.x, z.y, z.r, c, k * 0.9, GS.t * 0.9 + z.ang);
    for (let i = 0; i < 8; i++) { const q = (GS.t * 0.9 + i / 8) % 1, a = i * 2.4; glow(ctx, z.x + Math.cos(a) * z.r * 0.75, z.y + Math.sin(a) * z.r * 0.58 - q * 44, 11, c, k * (1 - q)); }
  },
};
Object.assign(ZONE_FX, { voidfire: ZONE_FX.lava, firetornado: ZONE_FX.tornado, maelstrom: ZONE_FX.void, dust: ZONE_FX.tornado, smoke: ZONE_FX.steam, hail: ZONE_FX.rune, echo: ZONE_FX.rune });
function flames(z, k, n, c) { for (let i = 0; i < n; i++) { const a = i * 2.4 + z.ang, d = z.r * 0.78 * ((i * 0.618) % 1), x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d * 0.75, h = (18 + z.r * 0.2) * (0.65 + 0.35 * Math.sin(GS.t * 13 + i * 2)) * k, sw = Math.sin(GS.t * 9 + i) * 5; for (const [w, hh, col] of [[8, 1, c], [4.6, 0.64, [255, 226, 120]]]) { ctx.fillStyle = rgb(col, 0.85 * k); ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w, y - h * hh * 0.5, x + sw, y - h * hh); ctx.quadraticCurveTo(x + w, y - h * hh * 0.4, x + w, y); ctx.quadraticCurveTo(x, y + 4, x - w, y); ctx.fill(); } } }
function sigil(x, y, R, c, a, rot) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.78); ctx.strokeStyle = rgb(mixc(c, WHITE, 0.35), a); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.moveTo(R * 0.84, 0); ctx.arc(0, 0, R * 0.84, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1.6; for (const d of [1, -1]) { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const q = i * 2.094 + rot * d; ctx.lineTo(Math.cos(q) * R * 0.84, Math.sin(q) * R * 0.84); } ctx.stroke(); }
  for (let i = 0; i < 12; i++) { const q = i * 0.5236 - rot * 0.7; ctx.beginPath(); ctx.moveTo(Math.cos(q) * R * 0.88, Math.sin(q) * R * 0.88); ctx.lineTo(Math.cos(q) * R * 0.97, Math.sin(q) * R * 0.97); ctx.stroke(); } ctx.restore();
}
function drawZone(z) {
  if (z.ang === undefined) z.ang = z.x % 6; if (!inView(z.x, z.y, z.r * 2)) return; const k = Math.min(1, z.t * 5) * Math.min(1, (z.dur - z.t) * 2.5);
  if (z.enemy) {                                                     // вражеские лужи всегда красные с рамкой: их нельзя спутать со своими
    goo(z, 1, 24, 0.04, 1.4); ctx.fillStyle = rgb(mixc(z.col, [120, 0, 30], 0.45), 0.5 * k); ctx.fill(); ctx.strokeStyle = `rgba(255,90,110,${0.95 * k})`; ctx.lineWidth = 3; ctx.setLineDash([12, 7]); ctx.lineDashOffset = -GS.t * 40; ctx.stroke(); ctx.setLineDash([]); for (let i = 0; i < 5; i++) { const q = (GS.t * 0.8 + i * 0.21) % 1, a = i * 2.4; ctx.fillStyle = rgb(mixc(z.col, WHITE, 0.4), k * (1 - q)); ctx.beginPath(); ctx.arc(z.x + Math.cos(a) * z.r * 0.6, z.y + Math.sin(a) * z.r * 0.45 - q * 20, 3 + q * 4, 0, 6.283); ctx.fill(); } return;
  }
  const f = zoneFam(z); (ZONE_FX[z.kind] || { fire: ZONE_FX.fire, earth: ZONE_FX.rune, water: ZONE_FX.mire, cold: ZONE_FX.frost, wind: ZONE_FX.rune, dark: ZONE_FX.void, life: ZONE_FX.spores }[f] || ZONE_FX.rune)(z, k, z.col);
}
// ---------------------------------------------------------------- снаряды
function drawProj(q) {
  if (!inView(q.x, q.y, 90)) return; const ang = Math.atan2(q.vy, q.vx), r = q.r, sp = Math.hypot(q.vx, q.vy), L0 = Math.min(sp * 0.09, 70) * Math.min(1, q.t * 9), hot = rgb(mixc(q.col, WHITE, 0.65)), t = GS.t;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang); glow(ctx, 0, 0, r * 3.4, q.col, q.friendly ? 0.75 : 0.95);
  const tail = (w, col, a, l = 1) => { ctx.fillStyle = rgb(col, a); ctx.beginPath(); ctx.moveTo(-L0 * l - r, Math.sin(t * 22 + q.x * 0.02) * 3); ctx.quadraticCurveTo(-r, -w, r * 0.3, -w); ctx.lineTo(r * 0.3, w); ctx.quadraticCurveTo(-r, w, -L0 * l - r, Math.sin(t * 22 + q.x * 0.02) * 3); ctx.fill(); };
  const poly = (p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i] * r, p[i + 1] * r); ctx.closePath(); };
  if (q.bs === "shard" || (!q.friendly && q.bs === "boss")) { tail(r * 0.9, q.col, 0.4); ctx.fillStyle = "#ff3f66"; ctx.beginPath(); ctx.arc(0, 0, r * 1.05, 0, 6.283); ctx.fill(); ctx.strokeStyle = rgb(q.col); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, t * 9, t * 9 + 4.4); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, 6.283); ctx.fill(); }
  else if (!q.friendly) { tail(r * 0.7, [255, 60, 110], 0.4); ctx.rotate(t * 6); ctx.fillStyle = rgb(shade(q.col, 0.6)); ctx.fillRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8); ctx.strokeStyle = hot; ctx.lineWidth = 2; ctx.strokeRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, 6.283); ctx.fill(); }
  else if (q.shape === "arrow") { tail(2.6, q.col, 0.6, 1.5); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(8, 0); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(3, -6); ctx.lineTo(7, 0); ctx.lineTo(3, 6); ctx.fill(); }
  else if (q.shape === "blade") { for (let i = 3; i >= 0; i--) { ctx.fillStyle = rgb(q.col, i ? 0.2 : 0.75); ctx.save(); ctx.translate(-i * r * 0.8, 0); poly([-0.7, -1.7, 1.4, 0, -0.7, 1.7, 0.3, 0]); ctx.fill(); ctx.restore(); } ctx.strokeStyle = hot; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 1.7); ctx.quadraticCurveTo(r * 1.7, 0, -r * 0.7, r * 1.7); ctx.stroke(); }
  else if (q.shape === "wave") { const h = r * 1.7; for (let i = 3; i >= 0; i--) { ctx.fillStyle = rgb(i ? q.col : mixc(q.col, WHITE, 0.35), i ? 0.2 : 0.75); ctx.beginPath(); ctx.moveTo(-r * 0.4 - i * r * 0.8, -h); ctx.quadraticCurveTo(r * 1.4 - i * r * 0.8, 0, -r * 0.4 - i * r * 0.8, h); ctx.quadraticCurveTo(r * 0.3 - i * r * 0.8, 0, -r * 0.4 - i * r * 0.8, -h); ctx.fill(); } ctx.fillStyle = "rgba(255,255,255,.9)"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(r * 0.5 + Math.sin(t * 9 + i * 2) * 3, (i - 1.5) * h * 0.42, 2.4, 0, 6.283); ctx.fill(); } }
  else if (q.shape === "shard") { tail(r * 0.6, q.col, 0.35); ctx.fillStyle = rgb(shade(q.col, 0.7)); poly([2.3, 0, 0, -0.85, -1.6, 0, 0, 0.85]); ctx.fill(); ctx.fillStyle = "#fff"; poly([2.3, 0, 0, -0.85, -0.7, 0]); ctx.fill(); }
  else if (q.shape === "bubble") { ctx.fillStyle = rgb(q.col, 0.42); ctx.beginPath(); ctx.ellipse(0, 0, r * (1.12 + 0.12 * Math.sin(t * 16)), r * (1 - 0.1 * Math.sin(t * 16)), 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = hot; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.35, r * 0.24, 0, 6.283); ctx.fill(); for (let i = 1; i < 4; i++) { ctx.fillStyle = rgb(q.col, 0.5 - i * 0.1); ctx.beginPath(); ctx.arc(-r * (0.9 + i * 0.8), Math.sin(t * 12 + i * 2) * r * 0.4, r * (0.5 - i * 0.1), 0, 6.283); ctx.fill(); } }
  else if (q.shape === "rock" || q.shape === "hotrock" || q.shape === "bomb") { const hr = q.shape !== "rock"; if (hr) { tail(r * 0.95, q.col, 0.5); tail(r * 0.5, [255, 230, 120], 0.6, 0.7); } ctx.rotate(t * 8); ctx.fillStyle = rgb(q.shape === "bomb" ? [30, 36, 60] : shade(q.col, hr ? 0.4 : 0.65)); poly([1.1, 0.1, 0.6, 0.95, -0.4, 1, -1.1, 0.3, -0.8, -0.8, 0.2, -1.1, 0.95, -0.6]); ctx.fill(); ctx.strokeStyle = rgb(hr ? [255, 200, 90] : mixc(q.col, WHITE, 0.4)); ctx.lineWidth = 2; ctx.stroke(); if (hr) { ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.3); ctx.lineTo(0, 0); ctx.lineTo(r * 0.5, -r * 0.4); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.1, r * 0.7); ctx.stroke(); } }
  else if (q.shape === "coin") { ctx.fillStyle = "#ffcf4a"; ctx.beginPath(); ctx.ellipse(0, 0, r * (0.3 + 0.7 * Math.abs(Math.cos(t * 14 + q.t * 9))), r, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = "#fff2b8"; ctx.lineWidth = 2; ctx.stroke(); }
  else if (q.shape === "shield" || q.shape === "disc") { tail(r * 0.8, q.col, 0.28); ctx.rotate(t * 15); ctx.fillStyle = rgb(shade(q.col, 0.5)); ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = hot; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 1.8; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.5708; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25); } ctx.stroke(); }
  else { const big = q.shape === "comet"; tail(r * (big ? 1.15 : 0.95), q.col, 0.4, big ? 1.5 : 1); tail(r * 0.6, mixc(q.col, WHITE, 0.45), 0.55, big ? 1.1 : 0.7); ctx.fillStyle = rgb(q.col); ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(r * 0.18, 0, r * 0.58, 0, 6.283); ctx.fill(); if (big) { ctx.strokeStyle = hot; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 0, r * 1.45, -1.1 + Math.sin(t * 20) * 0.2, 1.1); ctx.stroke(); } }
  ctx.restore();
}
// ---------------------------------------------------------------- волны, взмахи, вспышки
function drawNovas() {
  const crowd = Math.min(1, 7 / Math.max(1, (GS.novas || []).length)) * 0.45 + 0.55;
  for (const n of GS.novas || []) {
    if (!inView(n.x, n.y, n.R + 60)) continue; ctx.globalAlpha = n.vis ? crowd * 0.9 : 1; let q = Math.min(1, n.t0 / n.t); if (n.inward) q = 1 - q; const R = n.R * (0.12 + 0.88 * q), a = n.inward ? q : 1 - q * q, c = FAM_COL[n.fam] || WHITE, hi = mixc(c, WHITE, 0.6), N = Math.round(clamp(R / 13, 9, 30));
    ctx.save(); ctx.translate(n.x, n.y); ctx.scale(1, 0.8); const g = ctx.createRadialGradient(0, 0, R * 0.45, 0, 0, R); g.addColorStop(0, rgb(c, 0)); g.addColorStop(0.85, rgb(c, 0.34 * a)); g.addColorStop(1, rgb(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill();
    ctx.strokeStyle = rgb(c, 0.8 * a); ctx.lineWidth = 7 * a + 1; ctx.beginPath(); ctx.arc(0, 0, R * 0.95, 0, 6.283); ctx.stroke(); ctx.strokeStyle = rgb(hi, a); ctx.lineWidth = 2; ctx.stroke();
    if (n.fam === "volt") { for (const w of [5, 1.8]) { ctx.strokeStyle = rgb(w > 2 ? c : WHITE, a * (w > 2 ? 0.5 : 0.95)); ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i <= N * 2; i++) { const an = i / N * 3.1416, r = R * (0.95 + rnd(-0.07, 0.07)); ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.stroke(); } }
    else for (let i = 0; i < N; i++) {
      const an = i / N * 6.283 + n.x * 0.01; ctx.save(); ctx.rotate(an); ctx.translate(R * 0.92, 0); const s = (10 + n.R * 0.045) * (0.5 + a * 0.6) * (i % 2 ? 1 : 0.7); ctx.beginPath();
      if (n.fam === "fire") { ctx.moveTo(-s * 0.7, -s * 0.7); ctx.quadraticCurveTo(s * 0.6, -s * 0.5, s * 2, Math.sin(GS.t * 20 + i) * 4); ctx.quadraticCurveTo(s * 0.6, s * 0.5, -s * 0.7, s * 0.7); ctx.fillStyle = rgb(i % 2 ? c : [255, 216, 100], 0.85 * a); }
      else if (n.fam === "cold" || n.fam === "earth") { ctx.moveTo(-s * 0.4, -s * 0.5); ctx.lineTo(s * 1.9, 0); ctx.lineTo(-s * 0.4, s * 0.5); ctx.fillStyle = rgb(i % 2 ? hi : n.fam === "earth" ? shade(c, 0.7) : c, 0.9 * a); }
      else if (n.fam === "life") { ctx.moveTo(-s * 0.5, 0); ctx.quadraticCurveTo(s * 0.5, -s * 0.9, s * 1.6, 0); ctx.quadraticCurveTo(s * 0.5, s * 0.9, -s * 0.5, 0); ctx.fillStyle = rgb(i % 3 ? c : [255, 190, 230], 0.85 * a); }
      else if (n.fam === "light") { ctx.moveTo(-s * 1.4, -s * 0.16); ctx.lineTo(s * 2.4, 0); ctx.lineTo(-s * 1.4, s * 0.16); ctx.fillStyle = rgb(hi, 0.9 * a); }
      else if (n.fam === "dark") { ctx.moveTo(s, -s * 0.5); ctx.lineTo(-s * 1.8, 0); ctx.lineTo(s, s * 0.5); ctx.fillStyle = rgb(i % 2 ? [40, 8, 70] : c, 0.9 * a); }
      else { ctx.moveTo(-s * 0.5, -s); ctx.quadraticCurveTo(s * 1.1, 0, -s * 0.5, s); ctx.quadraticCurveTo(s * 0.2, 0, -s * 0.5, -s); ctx.fillStyle = rgb(i % 2 ? hi : c, 0.75 * a); }
      ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function drawSlashes(dt) {
  const p = GS.player, S = GS.slashes; if (!S || !S.length) return;
  for (const s of S) {
    s.t += dt; const k = Math.min(1, s.t / 0.2), a = 1 - k, hi = mixc(s.col, WHITE, 0.7); ctx.save(); ctx.translate(p.x, p.y - 18); ctx.rotate(s.a);
    if (s.thrust) { const L1 = s.R * Math.min(1, 0.4 + k * 1.6), L0 = s.R * Math.max(0, k * 1.5 - 0.6); for (const [w, c, al] of [[s.w, s.col, 0.35], [s.w * 0.5, s.col, 0.7], [s.w * 0.16, WHITE, 1]]) { ctx.fillStyle = rgb(c, al * a); ctx.beginPath(); ctx.moveTo(L0, -w * 0.12); ctx.lineTo(L1 * 0.8, -w / 2); ctx.lineTo(L1 + 18, 0); ctx.lineTo(L1 * 0.8, w / 2); ctx.lineTo(L0, w * 0.12); ctx.fill(); } }
    else { const full = s.arc > 5, sw = s.arc * Math.min(1, k * 1.9), a0 = s.d > 0 ? -s.arc / 2 : s.arc / 2, a1 = a0 + s.d * sw, tail = a0 + s.d * Math.max(0, sw - s.arc * (full ? 0.7 : 0.95)); for (const [r, w, c, al] of [[0.8, 0.42, s.col, 0.35], [0.88, 0.22, s.col, 0.8], [0.95, 0.07, WHITE, 1]]) { const n = 16; ctx.fillStyle = rgb(c, al * a); ctx.beginPath(); for (let i = 0; i <= n; i++) { const q = lerp(tail, a1, i / n); ctx.lineTo(Math.cos(q) * s.R * (r + w * 0.5 * (i / n)), Math.sin(q) * s.R * (r + w * 0.5 * (i / n))); } for (let i = n; i >= 0; i--) { const q = lerp(tail, a1, i / n); ctx.lineTo(Math.cos(q) * s.R * (r - w * 0.5 * (i / n)), Math.sin(q) * s.R * (r - w * 0.5 * (i / n))); } ctx.fill(); } ctx.fillStyle = rgb(hi, a); for (let i = 0; i < 5; i++) { const q = lerp(tail, a1, i / 5); ctx.fillRect(Math.cos(q) * s.R * (1 + k * 0.25), Math.sin(q) * s.R * (1 + k * 0.25), 3.4, 3.4); } }
    ctx.restore();
  }
  GS.slashes = S.filter((s) => s.t < 0.2).slice(-14);
}
function drawHits() {
  for (const h of GS.hits || []) { if (!inView(h.x, h.y, 60)) continue; const k = h.t / 0.2, c = FAM_COL[h.fam] || WHITE, R = (13 + 15 * k) * h.s, a = 1 - k; glow(ctx, h.x, h.y, 20 * h.s, c, 0.4 * a); ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.a); ctx.fillStyle = rgb(mixc(c, WHITE, 0.45), a * 0.85); ctx.beginPath(); for (let i = 0; i < 8; i++) { const q = i * 0.7854, r = i % 2 ? R * 0.16 : R * (i % 4 ? 0.6 : 1); ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r); } ctx.fill(); ctx.restore(); }
  for (const s of GS.sigils || []) { const k = s.t / 0.45; sigil(GS.player.x, GS.player.y + 2, 30 + 26 * k, s.col, 0.8 * (1 - k), s.t * 7 + s.a); }
}
function castFx(a) { const S = (GS.sigils = GS.sigils || []); if (S.length < 3 && (a.p.cd || 0) > 0.8) S.push({ t: 0, col: a.color, a: rnd(0, 3) }); }
// ---------------------------------------------------------------- следы на полу
function drawDecals(vis) {
  for (const d of GS.decals || []) {
    if (!vis(d.x, d.y, d.r)) continue; const a = Math.min(1, (9 - d.t) / 3), c = FAM_COL[d.fam] || WHITE, hot = Math.max(0, 1 - d.t / 2.2); ctx.save(); ctx.translate(d.x, d.y); ctx.scale(1, 0.76); ctx.rotate(d.s);
    ctx.fillStyle = d.fam === "cold" || d.fam === "water" ? rgb(c, 0.13 * a) : `rgba(3,3,10,${0.42 * a})`; ctx.beginPath(); for (let i = 0; i < 18; i++) { const r = d.r * (0.72 + 0.28 * Math.abs(Math.sin(i * 2.7 + d.s))); ctx.lineTo(Math.cos(i * 0.349) * r, Math.sin(i * 0.349) * r); } ctx.fill();
    ctx.strokeStyle = rgb(mixc(c, [20, 20, 40], 0.5 * (1 - hot)), (0.25 + 0.65 * hot) * a); ctx.lineWidth = 1.5 + hot * 2; ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = i * 1.047 + d.s; ctx.moveTo(Math.cos(q) * d.r * 0.1, Math.sin(q) * d.r * 0.1); ctx.lineTo(Math.cos(q + 0.2) * d.r * 0.5, Math.sin(q + 0.2) * d.r * 0.5); ctx.lineTo(Math.cos(q) * d.r * 0.92, Math.sin(q) * d.r * 0.92); } ctx.stroke(); ctx.restore();
  }
}
// ---------------------------------------------------------------- лужи, трава, масло, кристаллы
function drawPatch(q) {
  const { x, y, r, s } = q, t = GS.t, z = { x, y, r, ang: s };
  if (q.ty === "water") { const ice = q.ice > GS.time, c = ice ? FAM_COL.cold : [60, 130, 220]; goo(z, 1, 24, 0.07, ice ? 0 : 0.7); ctx.fillStyle = rgb(shade(c, 0.45), 0.75); ctx.fill(); ctx.strokeStyle = rgb(mixc(c, WHITE, 0.4), 0.55); ctx.lineWidth = 2; ctx.stroke(); for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgb(mixc(c, WHITE, 0.6), 0.4); ctx.beginPath(); const a = s + i * 2.1; if (ice) { ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.6); } else ctx.ellipse(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.25, r * 0.22, r * 0.06, 0, t + i, t + i + 2.6); ctx.stroke(); } }
  else if (q.ty === "oil") { goo(z, 1, 24, 0.08, 0.3); ctx.fillStyle = "rgba(10,6,16,.86)"; ctx.fill(); for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgb([[255, 90, 200], [90, 220, 255], [255, 210, 90]][i], 0.4); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x - r * 0.1, y - r * 0.08, r * (0.62 - i * 0.14), r * (0.4 - i * 0.09), 0.3, t * 0.4 + i, t * 0.4 + i + 3); ctx.stroke(); } }
  else if (q.ty === "grass") { const A = BIOME_ART[GS.bid] || BIOME_ART.forest; goo(z, 1, 20, 0.08, 0); ctx.fillStyle = rgb(shade(A.line, 0.25), 0.55); ctx.fill(); ctx.lineCap = "round"; for (const [w, c, o] of [[3.4, shade(A.line, 0.5), 0], [1.8, mixc(A.light, WHITE, 0.2), 3]]) { ctx.strokeStyle = rgb(c, 0.95); ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 2.4 + s, d = r * 0.92 * Math.sqrt((i + 0.5) / 26), X = x + Math.cos(a) * d + o, Y = y + Math.sin(a) * d * 0.75, h = 18 + (i % 4) * 5, b = Math.sin(t * 1.7 + X * 0.02) * 6; ctx.moveTo(X, Y); ctx.quadraticCurveTo(X, Y - h * 0.6, X + b, Y - h); } ctx.stroke(); } }
  else { glow(ctx, x, y - 12, r * 0.9, [255, 150, 230], 0.45); for (let i = 0; i < 7; i++) { const a = i * 0.9 + s, d = r * 0.4 * ((i * 0.6) % 1), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.7 + 8, h = 24 + (i % 3) * 14, le = Math.cos(a) * 12; ctx.fillStyle = "#6a2a72"; ctx.beginPath(); ctx.moveTo(X - 8, Y); ctx.lineTo(X + le, Y - h); ctx.lineTo(X + 8, Y); ctx.fill(); ctx.fillStyle = q.cd > GS.time ? "#a86aa8" : "#ffc4f0"; ctx.beginPath(); ctx.moveTo(X - 8, Y); ctx.lineTo(X + le, Y - h); ctx.lineTo(X, Y); ctx.fill(); } }
}
function drawBarrel(o) { const t = GS.t, c = { ash: [255, 120, 44], reactor: [255, 232, 90], storm: [255, 232, 90], ice: [150, 230, 255], shroom: [120, 230, 90], forest: [120, 230, 90] }[GS.bid] || [255, 120, 44]; shadowAt(ctx, o.x, o.y + 4, 20); glow(ctx, o.x, o.y - 18, 36, c, 0.45 + 0.2 * Math.sin(t * 4 + o.x)); ctx.fillStyle = "#1c2140"; ctx.beginPath(); ctx.roundRect(o.x - 15, o.y - 38, 30, 41, 7); ctx.fill(); ctx.strokeStyle = rgb(c); ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = rgb(c, 0.9); ctx.fillRect(o.x - 14, o.y - 29, 28, 4); ctx.fillRect(o.x - 14, o.y - 10, 28, 4); ctx.fillStyle = rgb(mixc(c, WHITE, 0.4)); ctx.beginPath(); ctx.moveTo(o.x, o.y - 24); ctx.lineTo(o.x + 6, o.y - 13); ctx.lineTo(o.x - 6, o.y - 13); ctx.fill(); }
function drawLoot(l) {
  const W = WEAPONS[l.k], c = elemCol(W.el), b = Math.sin(GS.t * 3 + l.x) * 5, g = ctx.createLinearGradient(0, l.y - 190, 0, l.y); g.addColorStop(0, rgb(c, 0)); g.addColorStop(1, rgb(c, 0.55)); ctx.fillStyle = g; ctx.fillRect(l.x - 13, l.y - 190, 26, 190); ctx.fillStyle = rgb(WHITE, 0.35); ctx.fillRect(l.x - 3, l.y - 170, 6, 170); shadowAt(ctx, l.x, l.y + 4, 24); sigil(l.x, l.y, 34, c, 0.7, GS.t); glow(ctx, l.x, l.y - 34 + b, 52, c, 0.7); wepIcon(ctx, l.k, l.x, l.y - 34 + b, 24);
  const D = (q) => (GS.player.x - q.x) ** 2 + (GS.player.y - q.y) ** 2, d = D(l); if (d < 190 * 190 && !GS.floor.loot.some((q) => q !== l && (D(q) < d || (D(q) === d && q.k < l.k)))) { txt(nm(W) + (l.star ? " +" + l.star : ""), l.x, l.y - 86, 17, rgb(mixc(c, WHITE, 0.45)), "center", TITLE); txt(L(W.d_ru, W.d_en), l.x, l.y - 68, 11, "#dbe9fa", "center"); }
}
// оружие в руке героя: знак оружия, вытянутый вдоль руки
let HERO_WEP = null;
function drawHeld(c2, k, t) { const W = WEAPONS[k], c = elemCol(W.el), long = W.form === "thrust" || W.form === "chain", s = W.boss ? 2 : 1.65; glow(c2, 0, -20, 30, c, 0.55); c2.save(); c2.strokeStyle = "#8fa2cc"; c2.lineWidth = 3; c2.beginPath(); c2.moveTo(0, 10); c2.lineTo(0, long ? -26 : -12); c2.stroke(); c2.translate(0, long ? -30 : -24); c2.scale(s, s); drawGlyph(c2, W.g, c, mixc(c, WHITE, 0.55), 1); c2.restore(); }
// большой круг стихии под выбросом
function drawUltFx() { const U = GS.ultFx; if (!U) return; const p = GS.player, k = U.t / 1.4, c = FAM_COL[U.fam], a = Math.min(1, U.t * 8) * (1 - k); glow(ctx, p.x, p.y, 330, c, 0.55 * a); for (const [r, d] of [[250, 1], [175, -1.4], [105, 2]]) sigil(p.x, p.y, r * (0.7 + 0.4 * Math.min(1, U.t * 3)), c, a, U.t * 2 * d); const h = 560, g = ctx.createLinearGradient(0, p.y - h, 0, p.y); g.addColorStop(0, rgb(c, 0)); g.addColorStop(1, rgb(mixc(c, WHITE, 0.4), 0.7 * a)); ctx.fillStyle = g; const w = 70 * (1 - k); ctx.fillRect(p.x - w, p.y - h, w * 2, h); }
function drawBeams() {
  for (const b of GS.beams) {
    const k = Math.min(1, b.life / 0.26);
    if (b.straight) { for (const [w, c, a] of [[b.straight * 1.5, b.col, 0.25], [b.straight * 0.8, b.col, 0.7], [b.straight * 0.3, WHITE, 1]]) { ctx.strokeStyle = rgb(c, a * k); ctx.lineWidth = w * (0.4 + 0.6 * k); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); } glow(ctx, b.x1, b.y1, 44, b.col, k); glow(ctx, b.x2, b.y2, 54, b.col, k); }
    else if (b.fam === "volt" || (b.col[0] > 235 && b.col[1] > 200 && b.col[2] < 150)) { zigzag(b.x1, b.y1, b.x2, b.y2, b.col, b.wide ? 4 : 2.8, k, 8, 15); zigzag(b.x1, b.y1, b.x2, b.y2, b.col, 1.2, k * 0.7, 6, 26); glow(ctx, b.x2, b.y2, 30, b.col, k); }
    else { const n = 12, dx = b.x2 - b.x1, dy = b.y2 - b.y1, l = Math.hypot(dx, dy) || 1; for (const [w, c, a, ph] of [[b.wide ? 13 : 9, b.col, 0.4, 0], [4, mixc(b.col, WHITE, 0.4), 0.8, 2], [1.8, WHITE, 1, 4]]) { ctx.strokeStyle = rgb(c, a * k); ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n, s = Math.sin(q * 9 + GS.t * 22 + ph) * 9 * Math.sin(q * 3.1416); ctx.lineTo(b.x1 + dx * q - dy / l * s, b.y1 + dy * q + dx / l * s); } ctx.stroke(); } glow(ctx, b.x2, b.y2, 30, b.col, k); }
  }
}
// значки на враге: метка стихии, лёд, слабость, свойства чемпиона
function drawEnemyMarks(e) {
  if (e.frozen > GS.time) { ctx.fillStyle = "rgba(170,232,255,.5)"; ctx.strokeStyle = "rgba(240,252,255,.95)"; ctx.lineWidth = 2; ctx.beginPath(); const r = e.r * 1.35; for (const [a, b] of [[-0.9, 0.25], [-1.05, -0.9], [-0.4, -2], [0.5, -2.15], [1.05, -1], [0.85, 0.25]]) ctx.lineTo(e.x + a * r, e.y + b * r); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (e.sleep) { const q = (GS.t * 0.6 + e.x) % 1; txt("z", e.x + e.r + q * 8, e.y - e.r * 2 - q * 14, 12 + q * 5, `rgba(190,215,255,${0.8 * (1 - q)})`, "center"); return; }
  const hy = e.y - e.r * 2.9 - (e.boss ? 10 : 0); if (e.mk && e.mk.t > GS.time) famIcon(e.mk.f, e.x + (e.boss ? 0 : 27), hy + 2, e.boss ? 11 : 7.5);
  drawRoleMarks(e); if (e.boss) drawBossMarks(e); if (e.aff && e.aff.length && dist2(e, GS.player) < 300 * 300) e.aff.forEach((a, i) => txt(L(...AFFIX[a]) + (a === "elemental" ? ": " + L("бей ", "use ") + WEAK[e.elf].map((f) => nm(DATA.elements[FAM_LET[f]])).join("/") : ""), e.x, hy - 32 - i * 15, 12, rgb(a === "elemental" ? FAM_COL[e.elf] : AFFIX[a][2]), "center"));
}
function drawToast() {
  if (GS.toast) { const q = GS.toast, a = Math.min(1, q.t * 2, (3.4 - q.t) * 5), w = 380, x = V.W / 2 - w / 2, y = V.H * 0.2; ctx.globalAlpha = a; panel(x, y, w, 58, 0.9); famIcon(q.a[0], x + 34, y + 29, 16); txt("+", x + 60, y + 29, 18, "#fff", "center"); famIcon(q.a[1], x + 86, y + 29, 16); txt(q.title, x + 116, y + 30, 17, "#ffe6a8", "left"); ctx.globalAlpha = 1; }
  const C = GS.wepCard; if (C) { const W = WEAPONS[C.k], a = Math.min(1, C.t, (4.2 - C.t) * 6), w = Math.min(560, V.W - 40), x = V.W / 2 - w / 2, y = V.H * 0.5; ctx.globalAlpha = a; panel(x, y, w, 84, 0.92); wepIcon(ctx, C.k, x + 46, y + 42, 28); txt(C.title, x + 92, y + 26, 22, rgb(mixc(elemCol(W.el), WHITE, 0.45)), "left", TITLE); if (C.fresh) txt(L("новое в арсенале +3 ✦", "new in arsenal +3 ✦"), x + w - 16, y + 18, 12, "#ffd060", "right"); wrapText(C.sub, x + 92, y + 52, w - 110, 14, "#dbe9fa"); ctx.globalAlpha = 1; }
}
// ---------------------------------------------------------------- кнопки боя: оружие, выброс, взаимодействие
function drawActions(dx, dy, phone) {
  const p = GS.player, slot = (x, y, r, col, label, fn) => { glow(ctx, x, y, r * 1.5, col, 0.35); ctx.fillStyle = "rgba(8,13,30,.88)"; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = rgb(col); ctx.lineWidth = 2.5; ctx.stroke(); if (label) txt(label, x, y + r + 12, phone ? 13 : 11, "#d6f4ff", "center"); BUTTONS.push([x - r, y - r, r * 2, r * 2, fn, phone ? "touch" : "click"]); };
  // выброс стихии
  const f = ultFam(), k = (p.ult || 0) / 100, uc = FAM_COL[f], ux = phone ? dx - 152 : dx + 210, uy = phone ? dy + 14 : dy, ur = phone ? 52 : 29, on = k >= 1;
  slot(ux, uy, ur, on ? uc : [70, 84, 120], on ? L(...ULTS[f]) + (phone ? "" : " [Q]") : L("Выброс ", "Surge ") + Math.floor(k * 100) + "%", doUlt); if (on) glow(ctx, ux, uy, ur * (2 + 0.3 * Math.sin(GS.t * 7)), uc, 0.7);
  ctx.globalAlpha = on ? 1 : 0.45; famIcon(f, ux, uy, ur * 0.62); ctx.globalAlpha = 1; ctx.strokeStyle = rgb(uc); ctx.lineWidth = phone ? 7 : 5; ctx.beginPath(); ctx.arc(ux, uy, ur - 1, -1.571, -1.571 + 6.283 * k); ctx.stroke();
  // оружие
  const w = curWep(), wx = phone ? dx + 24 : dx + 105, wy = phone ? dy - 128 : dy, wr = phone ? 40 : 29, wc = w ? elemCol(WEAPONS[w.k].el) : [170, 190, 230];
  slot(wx, wy, wr, wc, phone ? "" : p.weps.length > 1 ? L("Сменить [F]", "Swap [F]") : L("Оружие", "Weapon"), swapWeapon);
  const ic = (q, x, y, r) => (q && q.k ? wepIcon(ctx, q.k, x, y, r) : txt("⚔", x, y, r * 1.3, "#dbe9fa", "center")); ic(p.weps[p.wi], wx, wy, wr * 0.6); if (p.weps.length > 1) { const x = wx + wr * 0.8, y = wy - wr * 0.8; ctx.fillStyle = "rgba(8,13,30,.95)"; ctx.beginPath(); ctx.arc(x, y, wr * 0.42, 0, 6.283); ctx.fill(); ic(p.weps[1 - p.wi], x, y, wr * 0.3); }
  if (w) for (let i = 0; i < w.star; i++) { ctx.fillStyle = "#ffd060"; ctx.fillRect(wx - w.star * 4 + i * 8, wy + wr - 10, 6, 4); }
  bigUI(() => drawPrompt(phone)); if (GS.near && phone) { slot(dx - 118, dy - 108, 42, [125, 240, 255], "", interact); txt("✋", dx - 118, dy - 108, 30, "#eaf6ff", "center"); }
}
// ---------------------------------------------------------------- арсенал в меню
function drawArsenal() {
  drawMenuBg(); const por = V.H > V.W, ks = Object.keys(WEAPONS).filter((k) => k !== "slimelet"), cols = por ? 6 : 8, cx = V.W / 2, cell = por ? Math.min(140, (V.W - 60) / 6) : Math.min(88, (V.W - 444) / 8), pw = por ? V.W - 60 : Math.min(420, V.W - 84 - cols * cell), gx = por ? 30 : cx - (cols * cell + 24 + pw) / 2, gy = 104, ch = por ? 112 : 104;
  if (!WEAPONS[MENU.wep]) MENU.wep = ks[0]; txt(L("Арсенал", "Arsenal"), cx, 42, 38, "#7df0ff", "center", TITLE); txt(L("Найдено ", "Found ") + ARSENAL.all().length + "/" + ARSENAL.total + L(" · каждый вид врага роняет своё оружие", " · every kind of enemy drops its own weapon"), cx, 80, 16, "#dbe9fa", "center");
  ks.forEach((k, i) => { const x = gx + (i % cols) * cell, y = gy + Math.floor(i / cols) * ch, got = ARSENAL.has(k), s = MENU.wep === k; panel(x + 3, y, cell - 6, ch - 8, s ? 0.95 : 0.7); if (s) { cutRect(x + 3, y, cell - 6, ch - 8); ctx.strokeStyle = "#ffd060"; ctx.lineWidth = 2.5; ctx.stroke(); } ctx.globalAlpha = got ? 1 : 0.22; wepIcon(ctx, k, x + cell / 2, y + 36, 25); ctx.globalAlpha = 1; const e = enemySprite(k, k === "ymir" || DATA.enemies[k].r > 30 ? 40 : 18, 0), n = 42; ctx.drawImage(e, x + cell / 2 - n / 2, y + 60, n, n); BUTTONS.push([x + 3, y, cell - 6, ch - 8, () => { MENU.wep = k; }, "click"]); });
  const k = MENU.wep, W = WEAPONS[k], got = ARSENAL.has(k), x = por ? 30 : gx + cols * cell + 24, y = por ? gy + Math.ceil(ks.length / cols) * ch + 14 : gy, c = elemCol(W.el); panel(x, y, pw, 300, 0.92); ctx.globalAlpha = got ? 1 : 0.3; wepIcon(ctx, k, x + 54, y + 56, 36); ctx.globalAlpha = 1;
  txt(got ? nm(W) : "???", x + 104, y + 42, nm(W).length > 16 ? 18 : 23, rgb(mixc(c, WHITE, 0.45)), "left", TITLE); txt(L("Выпадает: ", "Drops from: ") + nm(DATA.enemies[k]), x + 104, y + 72, 14, "#9db2cf", "left");
  const yy = wrapText(got ? L(W.d_ru, W.d_en) : L("Победи хранителя логова или чемпиона этого вида, либо охоться на рядовых.", "Defeat a lair keeper or champion of this kind, or hunt the regular ones."), x + 24, y + 126, pw - 48, 16, "#dbe9fa");
  txt(L("Слаб к стихии:", "Weak to:"), x + 24, yy + 22, 15, "#9db2cf", "left"); WEAK[mobFam(k)].forEach((f, i) => { famIcon(f, x + 176 + i * 40, yy + 22, 13); });
  if (got) txt(L("Повторная находка даёт звезду: +22% урона", "Finding it again adds a star: +22% damage"), x + 24, y + 270, 13, "#ffd060", "left"); button(30, V.H - 78, 160, 52, L("Назад", "Back"), () => { MENU.screen = "title"; }, { size: 18 });
}
// вертикальный телефон: экран рисуется крупнее, кнопки пересчитываются обратно в общие координаты
function bigUI(fn) {
  const s = V.H > V.W * 1.2 ? 1.6 : 1; if (s === 1) return fn(); const W = V.W, H = V.H, n = BUTTONS.length, mx = IN.mx, my = IN.my;
  V.W = W / s; V.H = H / s; IN.mx = mx / s; IN.my = my / s; ctx.save(); ctx.scale(s, s);
  try { fn(); } finally { ctx.restore(); V.W = W; V.H = H; IN.mx = mx; IN.my = my; for (let i = Math.min(n, BUTTONS.length); i < BUTTONS.length; i++) for (let j = 0; j < 4; j++) BUTTONS[i][j] *= s; }
}
function drawPrompt(phone) {
  if (GS.near) {
    const s = GS.near.label + (phone ? "" : "  [E]"); ctx.font = `bold 18px ${FONT}`; const W = Math.min(V.W - 40, ctx.measureText(s).width * (phone ? 1.35 : 1) + 60), y = V.H - (phone ? 250 : 158), x = V.W / 2 - W / 2; button(x, y, W, 46, s, interact, { size: phone ? 21 : 18, col: [0, 118, 150], touch: phone });
  }
}
// героя облепили: метка над ним, чтобы не терять себя в толпе
function drawHeroMark() { const p = GS.player; let n = 0; for (const e of GS.enemies) if (!e.dead && Math.abs(e.x - p.x) < 80 && Math.abs(e.y - p.y) < 80) n++; if (n < 3) return; const y = p.y - 92 + Math.sin(GS.t * 8) * 4; glow(ctx, p.x, y, 26, [125, 240, 255], 0.8); ctx.fillStyle = "#eaffff"; ctx.strokeStyle = "#06101e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x - 13, y - 9); ctx.lineTo(p.x + 13, y - 9); ctx.lineTo(p.x, y + 10); ctx.closePath(); ctx.stroke(); ctx.fill(); }
