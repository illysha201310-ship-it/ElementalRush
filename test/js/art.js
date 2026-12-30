// Графика в стиле неонового киберфутуризма: герои, эмблема, полы биомов, атмосфера. Знаки — icons.js, монстры — mobs.js.
"use strict";
const OUTLINE = "rgba(6,9,22,0.9)";
const _glowCache = new Map();
function glowSprite(r, c) {
  r = Math.max(4, Math.round(r / 4) * 4);
  const key = r + "|" + c.join(",");
  let g = _glowCache.get(key);
  if (!g) {
    g = document.createElement("canvas"); g.width = g.height = r * 2;
    const x = g.getContext("2d"), gr = x.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, rgb(c, 0.9)); gr.addColorStop(0.35, rgb(c, 0.45)); gr.addColorStop(1, rgb(c, 0));
    x.fillStyle = gr; x.fillRect(0, 0, r * 2, r * 2);
    if (_glowCache.size > 600) _glowCache.clear();
    _glowCache.set(key, g);
  }
  return g;
}
function glow(c2, x, y, r, col, a = 1) {
  const g = glowSprite(r, col);
  const op = c2.globalCompositeOperation, ga = c2.globalAlpha;
  c2.globalCompositeOperation = "lighter"; c2.globalAlpha = a;
  c2.drawImage(g, x - g.width / 2, y - g.height / 2);
  c2.globalCompositeOperation = op; c2.globalAlpha = ga;
}
function blob(c2, x, y, rx, ry, col, light, outline = true) {
  const g = c2.createRadialGradient(x - rx * 0.35, y - ry * 0.4, 1, x, y, Math.max(rx, ry) * 1.1);
  g.addColorStop(0, rgb(light)); g.addColorStop(1, rgb(col));
  c2.fillStyle = g; c2.beginPath(); c2.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c2.fill();
  if (outline) { c2.strokeStyle = OUTLINE; c2.lineWidth = 2; c2.stroke(); }
}
function shadowAt(c2, x, y, w) {
  c2.fillStyle = "rgba(0,0,8,0.42)"; c2.beginPath(); c2.ellipse(x, y, w, w * 0.35, 0, 0, Math.PI * 2); c2.fill();
}

// ================================================================ герои: кибер-костюмы со светящимися швами
const HEROES = {
  warrior: { ru: "Страж леса", en: "Forest Warden", main: [52, 74, 104], trim: [255, 186, 72], cape: [255, 96, 60], eye: [255, 176, 70], weapon: "sword",
    d_ru: "Тяжёлая броня и плазменный меч. Медленно, но каждый удар сносит толпу и лечит.", d_en: "Heavy armor and a plasma sword. Slow, but every swing clears the crowd and heals.", hp: 160, speed: 240 },
  archer: { ru: "Следопытка", en: "Pathfinder", main: [38, 78, 84], trim: [110, 255, 180], cape: [40, 210, 150], eye: [110, 255, 180], weapon: "bow",
    d_ru: "Маскировочный плащ и световой лук: меткие пробивающие стрелы.", d_en: "A stealth cloak and a light bow: accurate piercing arrows.", hp: 120, speed: 262 },
  mage: { ru: "Ветровой маг", en: "Wind Mage", main: [44, 62, 128], trim: [110, 210, 255], cape: [70, 120, 255], eye: [130, 220, 255], weapon: "staff",
    d_ru: "Силовой плащ и посох с ядром: навыки стихий сильнее.", d_en: "A power coat and a core staff: stronger elemental skills.", hp: 128, speed: 250 },
  duelist: { ru: "Танцующий клинок", en: "Dancing Blade", main: [66, 44, 104], trim: [255, 100, 190], cape: [255, 60, 150], eye: [255, 120, 200], weapon: "twin",
    d_ru: "Лёгкий экзокостюм и два лазерных клинка: молниеносные серии.", d_en: "A light exosuit and two laser blades: lightning-fast combos.", hp: 128, speed: 270 },
};
// Броня растёт с уровнем забега: 12 — наплечные рёбра, 24 — энергокрылья, 34 — нимб
let HERO_TIER = 0;
function drawHero(c2, cls, x, y, t, face, atk, s = 1, glowCol = null) {
  const H = HEROES[cls], gc = glowCol || H.eye, W = [255, 255, 255], hot = rgb(mixc(H.trim, W, 0.35)), edge = rgb(mixc(H.main, [8, 12, 26], 0.72));
  s *= 1.15;
  c2.save(); c2.translate(x, y); c2.scale(face * s, s);
  c2.lineJoin = c2.lineCap = "round";
  const bob = Math.sin(t * 10) * 1.3, wind = Math.sin(t * 6) * 3.5, st = Math.sin(t * 13) * 4;
  const plate = (p, col, k = 0.55) => {                    // броня: свет сверху, тень снизу, тёмный кант
    let a = 1e9, b = -1e9; c2.beginPath();
    for (let i = 0; i < p.length; i += 2) { c2.lineTo(p[i], p[i + 1]); a = Math.min(a, p[i + 1]); b = Math.max(b, p[i + 1]); }
    c2.closePath(); const g = c2.createLinearGradient(-6, a, 6, b); g.addColorStop(0, rgb(mixc(col, W, 0.28))); g.addColorStop(0.5, rgb(col)); g.addColorStop(1, rgb(shade(col, k)));
    c2.fillStyle = g; c2.fill(); c2.strokeStyle = edge; c2.lineWidth = 1.5; c2.stroke();
  };
  const seam = (p, w = 1.3, col = hot) => { c2.beginPath(); for (let i = 0; i < p.length; i += 2) c2.lineTo(p[i], p[i + 1]); c2.strokeStyle = col; c2.lineWidth = w; c2.stroke(); };
  glow(c2, 0, -28 + bob, 40, H.trim, 0.22);
  if (HERO_TIER >= 2) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const an = -0.5 - i * 0.42 + Math.sin(t * 5) * 0.08, L = 34 - i * 6, X = Math.cos(an) * k, Y = Math.sin(an); c2.beginPath(); c2.moveTo(k * 5, -38 + bob); c2.quadraticCurveTo(k * 5 + X * L * 0.6, -38 + bob + Y * L * 0.3 - 5, k * 5 + X * L, -38 + bob + Y * L); c2.quadraticCurveTo(k * 5 + X * L * 0.6, -20 + bob + Y * L * 0.5, k * 5, -28 + bob); c2.fillStyle = rgb(gc, 0.34); c2.fill(); c2.strokeStyle = rgb(mixc(gc, W, 0.4), 0.85); c2.lineWidth = 1.1; c2.stroke(); }
  if (HERO_TIER >= 3) { c2.strokeStyle = rgb(mixc(gc, W, 0.5), 0.9); c2.lineWidth = 2; c2.beginPath(); c2.ellipse(0, -76 + bob, 12, 3.6, 0, t, t + 5); c2.stroke(); glow(c2, 0, -76 + bob, 20, gc, 0.5); }
  plate([-13, -43 + bob, -6, -45 + bob, -5, -27, -12, -28], shade(H.main, 0.7)); seam([-11, -38 + bob, -11, -31], 1.6, rgb(gc));      // ранец
  // энергоплащ: полупрозрачное поле с яркой кромкой
  const cg = c2.createLinearGradient(0, -44, -20, -4); cg.addColorStop(0, rgb(H.cape, 0.95)); cg.addColorStop(1, rgb(H.cape, 0.25));
  const cape = () => { c2.beginPath(); c2.moveTo(-5, -45 + bob); c2.quadraticCurveTo(-20 - wind, -32, -25 - wind * 1.5, -9); c2.lineTo(-17 - wind, -13); c2.lineTo(-12 - wind * 0.7, -4); c2.quadraticCurveTo(-7, -22, 4, -42 + bob); c2.closePath(); };
  cape(); c2.fillStyle = cg; c2.fill(); c2.strokeStyle = rgb(mixc(H.cape, W, 0.4), 0.8); c2.lineWidth = 1.1; c2.stroke();
  // ноги в экзоботинках
  for (const k of [-1, 1]) {
    const o = k * st * 0.8, up = Math.max(0, -o) * 0.4;
    plate([k * 4 - 3 + o * 0.2, -18, k * 4 + 3 + o * 0.2, -18, k * 4 + 3.4 + o * 0.5, -6 - up, k * 4 - 2.6 + o * 0.5, -6 - up], shade(H.main, 0.75));
    plate([k * 4 - 3.4 + o * 0.5, -7 - up, k * 4 + 3.6 + o * 0.5, -7 - up, k * 4 + 6.4 + o * 0.5, -1 - up, k * 4 + 6 + o * 0.5, 1 - up, k * 4 - 3.6 + o * 0.5, 1 - up], H.main);
    seam([k * 4 - 2.6 + o * 0.5, -0.4 - up, k * 4 + 5 + o * 0.5, -0.4 - up], 1.2);
  }
  // корпус
  const wide = cls === "warrior" ? 2.4 : 0;
  plate([-8 - wide, -45 + bob, 8 + wide, -45 + bob, 10 + wide, -35, 7, -26, 8, -15, -8, -15, -7, -26, -10 - wide, -35], H.main);
  plate([-7 - wide, -43 + bob, 7 + wide, -43 + bob, 6, -32, 0, -28, -6, -32], mixc(H.main, W, 0.14));
  seam([-6, -24, 0, -21, 6, -24]); seam([-7, -17, 7, -17], 1.6);
  glow(c2, 1, -36 + bob, 9, gc, 0.9); c2.fillStyle = rgb(mixc(gc, W, 0.75)); c2.beginPath(); c2.arc(1, -36 + bob, 2.5, 0, 6.283); c2.fill();        // реактор: цвет главной стихии
  if (cls === "warrior") for (const k of [-1, 1]) { plate([k * 7, -47 + bob, k * 15, -45 + bob, k * 16.5, -37 + bob, k * 9, -36 + bob], mixc(H.trim, H.main, 0.35)); seam([k * 9, -44 + bob, k * 14, -42.6 + bob], 1.2); }
  else if (cls === "archer") { plate([-10, -46 + bob, 10, -46 + bob, 8, -38 + bob, -11, -36 + bob], shade(H.cape, 0.55)); seam([-10, -37 + bob, 8, -39 + bob], 1.1); for (let i = 0; i < 3; i++) seam([-9 - i * 2, -48 + bob - i, -13 - i * 2, -56 + bob], 1.4); }
  else if (cls === "mage") { plate([-9, -26, 9, -26, 12, -8, 4, -11, 0, -6, -4, -11, -12, -8], shade(H.main, 0.85)); seam([-12, -8, -4, -11, 0, -6, 4, -11, 12, -8], 1.2); }
  else { seam([-6, -44 + bob, 5, -26], 1.6); plate([7, -46 + bob, 13, -43 + bob, 11, -37 + bob, 7, -38 + bob], H.main); }
  // пояс, наколенники, задняя рука с перчаткой, наплечники
  plate([-9, -20, 9, -20, 8.6, -16, -8.6, -16], shade(H.main, 0.6)); plate([-2.6, -20.6, 2.6, -20.6, 2, -15.4, -2, -15.4], H.trim);
  for (const k of [-1, 1]) { const o = k * st * 0.8; plate([k * 4 - 3 + o * 0.35, -13.5, k * 4 + 3.4 + o * 0.35, -13.5, k * 4 + 2.6 + o * 0.35, -9, k * 4 - 2 + o * 0.35, -9], mixc(H.main, H.trim, 0.3)); }
  c2.save(); c2.translate(-8, -38 + bob); c2.rotate(0.25 + Math.sin(t * 13) * 0.22); plate([-2.6, 0, 2.4, 0, 2, 9, -2.2, 9], shade(H.main, 0.85)); plate([-3, 8, 2.8, 8, 2.4, 15, -2.4, 15], mixc(H.main, H.trim, 0.25)); seam([-1.6, 10.5, 1.6, 10.5], 1.1); c2.restore();
  if (cls !== "warrior") for (const k of [-1, 1]) { plate([k * 5.5, -46 + bob, k * 12, -44 + bob, k * 12.6, -38 + bob, k * 7, -38.5 + bob], mixc(H.main, H.trim, 0.22)); seam([k * 7.5, -40.6 + bob, k * 11.6, -40 + bob], 1.1); }
  if (HERO_TIER >= 1) for (const k of [-1, 1]) for (let i = 0; i < 2; i++) plate([k * (10 + i * 3), -44 + bob, k * (15 + i * 4), -55 + bob + i * 4, k * (13 + i * 3), -42 + bob], mixc(gc, W, 0.25));
  // шлем
  const hy = -55 + bob;
  plate([-7, hy + 8, -9, hy, -6.5, hy - 8, 0, hy - 11, 6.5, hy - 9, 9.5, hy - 2, 8.5, hy + 5, 4, hy + 9], mixc(H.main, W, 0.1));
  c2.fillStyle = "#050812"; c2.beginPath(); c2.moveTo(0, hy - 4.5); c2.lineTo(9.6, hy - 3); c2.lineTo(9, hy + 4); c2.lineTo(2, hy + 4.6); c2.lineTo(-1.5, hy); c2.closePath(); c2.fill();
  glow(c2, 5.5, hy, 11, H.eye, 0.85); seam(cls === "warrior" ? [2, hy, 9, hy, 5.6, hy, 5.6, hy + 4] : cls === "mage" ? [2.4, hy - 1.6, 5.6, hy + 1.8, 9, hy - 1] : [1.6, hy + 0.2, 9.2, hy - 0.4], 2.2, rgb(mixc(H.eye, W, 0.6)));
  if (cls === "warrior") { plate([-3, hy - 9, 3, hy - 18, 6, hy - 9], H.trim); }
  else if (cls === "archer") for (const k of [-4, 3]) { plate([k - 2.4, hy - 8, k - 1.6, hy - 18, k + 2.6, hy - 9], shade(H.cape, 0.75)); }
  else if (cls === "mage") { c2.strokeStyle = rgb(H.trim, 0.9); c2.lineWidth = 1.4; c2.beginPath(); c2.ellipse(0, hy - 14, 9, 2.6, -0.12, 0, 6.283); c2.stroke(); glow(c2, 0, hy - 14, 12, H.trim, 0.45); }
  else { c2.beginPath(); c2.moveTo(-5, hy - 8); c2.quadraticCurveTo(-17 - wind, hy - 12, -21 - wind * 1.5, hy + 4); c2.quadraticCurveTo(-14 - wind, hy - 4, -7, hy - 2); c2.closePath(); c2.fillStyle = rgb(H.cape); c2.fill(); seam([-6, hy - 5, -14 - wind, hy - 6], 1, "#fff"); }
  // рука и оружие (взмах при атаке)
  c2.save(); c2.translate(8, -36 + bob); c2.rotate(atk > 0 ? -1.6 + (1 - atk) * 3 : 0.3);
  plate([-2.8, -3, 2.8, -3, 2.4, 9, -2.4, 9], H.main); c2.translate(0, 9);
  const beam = (x0, y0, x1, y1, w) => { c2.strokeStyle = rgb(gc, 0.35); c2.lineWidth = w * 2.6; c2.beginPath(); c2.moveTo(x0, y0); c2.lineTo(x1, y1); c2.stroke(); c2.strokeStyle = rgb(gc); c2.lineWidth = w * 1.4; c2.stroke(); c2.strokeStyle = "#fff"; c2.lineWidth = w * 0.6; c2.stroke(); };
  if (HERO_WEP) drawHeld(c2, HERO_WEP, t);
  else if (H.weapon === "sword") { glow(c2, 0, -24, 30, gc, 0.55); beam(0, -5, 0, -46, 4.4); plate([-9, -3, 9, -3, 7, 1, -7, 1], H.trim); plate([-1.8, 1, 1.8, 1, 1.8, 10, -1.8, 10], [60, 70, 96]); }
  else if (H.weapon === "bow") {
    glow(c2, 12, -6, 22, gc, 0.4); c2.lineWidth = 3.4; c2.strokeStyle = rgb([70, 100, 116]); c2.beginPath(); c2.arc(4, -6, 18, -1.35, 1.35); c2.stroke(); c2.lineWidth = 1.3; c2.strokeStyle = hot; c2.stroke();
    const sx = 4 + 18 * Math.cos(1.35), sy = 18 * Math.sin(1.35); c2.strokeStyle = rgb(mixc(gc, W, 0.6)); c2.lineWidth = 1.2; c2.beginPath(); c2.moveTo(sx, -6 - sy); c2.lineTo(sx, -6 + sy); c2.stroke();
  } else if (H.weapon === "staff") {
    c2.strokeStyle = "#7487b4"; c2.lineWidth = 3.4; c2.beginPath(); c2.moveTo(0, 12); c2.lineTo(0, -34); c2.stroke(); seam([0, 6, 0, -28], 1);
    glow(c2, 0, -44, 28, gc, 0.9); seam([-6, -34, -8, -44, -4, -53], 2.2, rgb(H.trim)); seam([6, -34, 8, -44, 4, -53], 2.2, rgb(H.trim));
    c2.fillStyle = rgb(mixc(gc, W, 0.6)); c2.beginPath(); c2.moveTo(0, -52); c2.lineTo(4.4, -44); c2.lineTo(0, -36); c2.lineTo(-4.4, -44); c2.closePath(); c2.fill();
    for (let i = 0; i < 3; i++) { const aa = t * 4 + i * 2.1; c2.fillStyle = rgb(mixc(gc, W, 0.4), 0.95); c2.beginPath(); c2.arc(Math.cos(aa) * 12, -44 + Math.sin(aa) * 5, 1.6, 0, 6.283); c2.fill(); }
  } else for (const k of [-1, 1]) { c2.save(); c2.rotate(k * 0.42); glow(c2, 0, -22, 18, gc, 0.4); beam(0, -4, 1, -38, 2.8); plate([-3.4, -3, 3.4, -3, 1.8, 8, -1.8, 8], H.trim); c2.restore(); }
  c2.restore(); c2.restore();
}

// эмблема игры: реактор из четырёх стихий в гранёном корпусе
function drawEmblem(c2, cx, cy, R, t = 0) {
  c2.save(); c2.translate(cx, cy);
  glow(c2, 0, 0, R * 1.7, [70, 190, 255], 0.5);
  const poly = (n, r, off) => { c2.beginPath(); for (let i = 0; i < n; i++) c2.lineTo(Math.cos(i / n * 6.2832 + off) * r, Math.sin(i / n * 6.2832 + off) * r); c2.closePath(); };
  const g = c2.createRadialGradient(0, -R * 0.3, R * 0.1, 0, 0, R); g.addColorStop(0, "#1d2c5c"); g.addColorStop(1, "#050713");
  poly(8, R, 0.3927); c2.fillStyle = g; c2.fill(); c2.lineWidth = R * 0.05; c2.strokeStyle = "#7df0ff"; c2.stroke();
  poly(8, R * 0.88, 0.3927); c2.lineWidth = R * 0.015; c2.strokeStyle = "rgba(125,240,255,0.5)"; c2.stroke();
  c2.lineWidth = R * 0.03; for (let i = 0; i < 3; i++) { c2.strokeStyle = ["#ff4aa8", "#7df0ff", "#ffd060"][i]; c2.beginPath(); c2.arc(0, 0, R * 0.76, t * 0.6 + i * 2.094, t * 0.6 + i * 2.094 + 1.2); c2.stroke(); }
  ["F", "W", "E", "A"].forEach((e, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 2 + t * 0.2, col = hexRGB(DATA.elements[e].color), P = (d, r) => [Math.cos(a + d) * R * r, Math.sin(a + d) * R * r];
    glow(c2, ...P(0, 0.5), R * 0.34, col, 0.8);
    for (const [k, m] of [[-1, 0.35], [1, -0.25]]) { c2.fillStyle = rgb(m > 0 ? mixc(col, [255, 255, 255], m) : shade(col, 0.7)); c2.beginPath(); c2.moveTo(...P(0, 0.14)); c2.lineTo(...P(k * 0.34, 0.4)); c2.lineTo(...P(0, 0.72)); c2.closePath(); c2.fill(); }
  });
  glow(c2, 0, 0, R * 0.42, [255, 255, 255], 0.8);
  c2.fillStyle = "#fff"; poly(4, R * 0.15, 0); c2.fill();
  c2.restore();
}

// ================================================================ пол станций: тёмные панели, сетка, дорожки света — у каждого биома свои
const BIOME_ART = {
  forest: { wash: [[14, 32, 34], [12, 40, 36], [18, 46, 40]], light: [80, 255, 170], line: [60, 220, 150], alt: [120, 255, 210], grid: "hex", grass: true, mote: [120, 255, 180], outdoor: true },
  caves: { wash: [[20, 18, 44], [28, 22, 60], [18, 26, 58]], light: [160, 130, 255], line: [130, 110, 255], alt: [110, 230, 255], grid: "tri", crystals: true, mote: [170, 150, 255], outdoor: false },
  shroom: { wash: [[10, 30, 48], [12, 40, 60], [22, 30, 62]], light: [90, 220, 255], line: [60, 180, 240], alt: [255, 120, 230], grid: "hex", spores: true, mote: [130, 230, 255], outdoor: false },
  ruins: { wash: [[36, 32, 38], [44, 38, 40], [34, 36, 50]], light: [255, 214, 130], line: [230, 180, 90], alt: [120, 220, 255], grid: "slab", runes: true, mote: [255, 220, 140], outdoor: true },
  ash: { wash: [[34, 20, 24], [44, 22, 24], [30, 20, 32]], light: [255, 130, 60], line: [255, 100, 50], alt: [255, 200, 90], grid: "slab", lava: true, embers: true, mote: [255, 150, 80], outdoor: true },
  ice: { wash: [[24, 40, 64], [30, 50, 78], [26, 38, 74]], light: [170, 230, 255], line: [130, 200, 255], alt: [230, 250, 255], grid: "tri", frost: true, snow: true, mote: [230, 246, 255], outdoor: true },
  storm: { wash: [[22, 22, 44], [30, 28, 58], [24, 30, 52]], light: [255, 236, 120], line: [230, 200, 80], alt: [150, 170, 255], grid: "slab", runes: true, mote: [255, 240, 150], outdoor: true },
  mirror: { wash: [[14, 32, 36], [18, 42, 44], [28, 30, 48]], light: [150, 255, 215], line: [100, 230, 190], alt: [255, 130, 220], grid: "tri", crystals: true, mote: [170, 255, 220], outdoor: false },
  reactor: { wash: [[6, 30, 38], [8, 40, 48], [10, 34, 54]], light: [80, 240, 230], line: [40, 190, 190], alt: [255, 160, 70], grid: "hex", spores: true, mote: [120, 240, 235], outdoor: false },
  heart: { wash: [[34, 20, 48], [44, 24, 58], [30, 24, 60]], light: [255, 225, 180], line: [230, 150, 220], alt: [120, 220, 255], grid: "hex", runes: true, lava: true, mote: [255, 225, 200], outdoor: true },
};
function makeGround(bid, w, h) {
  const A = BIOME_ART[bid] || BIOME_ART.forest;
  const g = document.createElement("canvas"); g.width = w; g.height = h;
  const c2 = g.getContext("2d"); c2.lineJoin = c2.lineCap = "round";
  c2.fillStyle = rgb(A.wash[0]); c2.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 30000 + 2; i++) {             // мягкие пятна света
    const x = rnd(0, w), y = rnd(0, h), r = rnd(90, 260), gr = c2.createRadialGradient(x, y, 0, x, y, r), c = Math.random() < 0.25 ? A.line : pick(A.wash);
    gr.addColorStop(0, rgb(c, c === A.line ? 0.1 : 0.55)); gr.addColorStop(1, rgb(c, 0)); c2.fillStyle = gr; c2.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // сетка панелей
  const lit = (path) => { if (Math.random() < 0.09) { path(); c2.fillStyle = rgb(Math.random() < 0.3 ? A.alt : A.line, rnd(0.04, 0.12)); c2.fill(); } };
  c2.lineWidth = 1.2;
  if (A.grid === "hex") {
    const R = 38, dx = R * 1.732, dy = R * 1.5;
    for (let j = 0, y = 0; y < h + R; y += dy, j++) for (let x = (j % 2) * dx / 2; x < w + dx; x += dx) {
      const p = () => { c2.beginPath(); for (let k = 0; k < 6; k++) c2.lineTo(x + Math.cos(k * 1.0472 + 0.5236) * R, y + Math.sin(k * 1.0472 + 0.5236) * R); c2.closePath(); };
      lit(p); p(); c2.strokeStyle = rgb(A.line, 0.12); c2.stroke();
    }
  } else if (A.grid === "tri") {
    const S = 92; c2.strokeStyle = rgb(A.line, 0.13); c2.beginPath();
    for (let y = 0; y < h + S; y += S * 0.866) { c2.moveTo(0, y); c2.lineTo(w, y); }
    for (let x = -h; x < w + h; x += S) { c2.moveTo(x, 0); c2.lineTo(x + h * 0.577, h); c2.moveTo(x, 0); c2.lineTo(x - h * 0.577, h); } c2.stroke();
    for (let i = 0; i < w * h / 60000; i++) { const x = rnd(0, w), y = rnd(0, h); c2.fillStyle = rgb(A.line, 0.07); c2.beginPath(); c2.moveTo(x, y); c2.lineTo(x + S, y); c2.lineTo(x + S / 2, y - S * 0.866); c2.fill(); }
  } else {
    const S = 84;
    for (let j = 0, y = 0; y < h; y += S, j++) for (let x = -(j % 2) * S * 0.75; x < w; x += S * 1.5) {
      const p = () => { c2.beginPath(); c2.roundRect(x + 3, y + 3, S * 1.5 - 6, S - 6, 6); };
      lit(p); p(); c2.strokeStyle = "rgba(0,0,0,0.38)"; c2.lineWidth = 3; c2.stroke(); c2.strokeStyle = rgb(A.line, 0.11); c2.lineWidth = 1.2; c2.stroke();
    }
  }
  // светящиеся дорожки с узлами
  const trace = (x, y, col, n, bend, w0) => {
    let a = Math.floor(rnd(0, 8)) * 0.7854; const pts = [[x, y]];
    for (let k = 0; k < n; k++) { const l = rnd(40, 130); x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); a += pick([-bend, bend]); }
    const line = () => { c2.beginPath(); pts.forEach(([px, py]) => c2.lineTo(px, py)); };
    line(); c2.strokeStyle = rgb(col, 0.1); c2.lineWidth = w0 * 5; c2.stroke(); c2.strokeStyle = rgb(col, 0.5); c2.lineWidth = w0; c2.stroke();
    return pts;
  };
  for (let i = 0; i < w * h / 110000; i++) for (const q of [trace(rnd(0, w), rnd(0, h), Math.random() < 0.3 ? A.alt : A.line, 3, 0.7854, 1.6)]) for (const [x, y] of [q[0], q[q.length - 1]]) { glow(c2, x, y, 16, A.light, 0.4); c2.fillStyle = rgb(A.light, 0.8); c2.beginPath(); c2.arc(x, y, 2.6, 0, 6.283); c2.fill(); }
  if (A.lava) for (let i = 0; i < w * h / 80000; i++) { const p = trace(rnd(0, w), rnd(0, h), A.light, 5, rnd(0.4, 1), 3.2); c2.beginPath(); p.forEach(([x, y]) => c2.lineTo(x, y)); c2.strokeStyle = "rgba(255,220,130,0.75)"; c2.lineWidth = 1.2; c2.stroke(); }
  if (A.frost) for (let i = 0; i < w * h / 60000; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(16, 40); c2.save(); c2.translate(x, y); c2.scale(r, r * 0.7); c2.beginPath(); CURVE.snow(c2); c2.restore(); c2.strokeStyle = rgb(A.alt, 0.22); c2.lineWidth = 1.6; c2.stroke(); }
  if (A.runes) for (let i = 0; i < w * h / 150000; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(26, 52), n = rndi(3, 6); c2.strokeStyle = rgb(A.light, 0.26); c2.lineWidth = 1.6; c2.beginPath(); c2.arc(x, y, r, 0, 6.283); c2.moveTo(x + r * 0.8, y); c2.arc(x, y, r * 0.8, 0, 6.283); c2.stroke(); c2.beginPath(); for (let k = 0; k <= n; k++) { const a = k * 2 / n * 6.283 + i; c2.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); } c2.stroke(); }
  if (A.crystals) for (let i = 0; i < w * h / 26000; i++) {
    const x = rnd(0, w), y = rnd(0, h), col = Math.random() < 0.5 ? A.light : A.alt; glow(c2, x, y - 8, 32, col, 0.32);
    for (let k = 0; k < rndi(2, 4); k++) { const hh = rnd(9, 22), dx = rnd(-9, 9), le = rnd(-0.4, 0.4); c2.fillStyle = rgb(shade(col, 0.55)); c2.beginPath(); c2.moveTo(x + dx - 3.4, y); c2.lineTo(x + dx + le * hh, y - hh); c2.lineTo(x + dx + 3.4, y); c2.fill(); c2.fillStyle = rgb(mixc(col, [255, 255, 255], 0.45)); c2.beginPath(); c2.moveTo(x + dx - 1, y - 1); c2.lineTo(x + dx + le * hh, y - hh); c2.lineTo(x + dx + 1.2, y - 2); c2.fill(); }
  }
  if (A.grass) for (let i = 0; i < w * h / 11000; i++) {   // оптоволоконная трава
    const x = rnd(0, w), y = rnd(0, h); for (let k = 0; k < rndi(3, 6); k++) { const hh = rnd(7, 17), x0 = x + rnd(-6, 6), x1 = x0 + rnd(-6, 6); c2.strokeStyle = rgb(shade(A.line, 0.55), 0.85); c2.lineWidth = 1.5; c2.beginPath(); c2.moveTo(x0, y); c2.quadraticCurveTo(x0, y - hh * 0.6, x1, y - hh); c2.stroke(); c2.fillStyle = rgb(A.alt, 0.85); c2.fillRect(x1 - 0.9, y - hh - 0.9, 1.8, 1.8); }
  }
  if (A.spores) for (let i = 0; i < w * h / 24000; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(4, 9), col = Math.random() < 0.4 ? A.alt : A.light; glow(c2, x, y - r, r * 4, col, 0.35); c2.strokeStyle = rgb(col, 0.5); c2.lineWidth = 1.6; c2.beginPath(); c2.moveTo(x, y); c2.lineTo(x, y - r); c2.stroke(); c2.fillStyle = rgb(shade(col, 0.75)); c2.beginPath(); c2.arc(x, y - r, r, 3.1416, 0); c2.fill(); c2.fillStyle = "rgba(255,255,255,0.7)"; c2.fillRect(x - r * 0.4, y - r * 1.6, 1.8, 1.8); }
  return g;
}

// ================================================================ атмосфера: лучи сканеров и виньетка
function drawAtmosphere(c2, camx, camy, t, bid) {
  const A = BIOME_ART[bid] || BIOME_ART.forest;
  if (A.outdoor) {
    c2.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i++) {
      const x = ((i * 497 + t * 12 - camx * 0.15) % (V.W + 400) + V.W + 400) % (V.W + 400) - 200, w = 60 + (i * 53) % 90;
      const gr = c2.createLinearGradient(0, 0, 0, V.H); gr.addColorStop(0, rgb(A.light, 0.07)); gr.addColorStop(1, rgb(A.light, 0));
      c2.fillStyle = gr; c2.beginPath(); c2.moveTo(x, 0); c2.lineTo(x + w, 0); c2.lineTo(x + w - V.H * 0.45, V.H); c2.lineTo(x - V.H * 0.45, V.H); c2.fill();
    }
  }
  c2.globalCompositeOperation = "source-over";
  const v = c2.createRadialGradient(V.W / 2, V.H / 2, V.H * 0.45, V.W / 2, V.H / 2, V.W * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(3,4,16,0.5)");
  c2.fillStyle = v; c2.fillRect(0, 0, V.W, V.H);
}
const MOTES = [];
function drawMotes(c2, camx, camy, t, dt, bid) {
  const A = BIOME_ART[bid] || BIOME_ART.forest;
  if (MOTES.length === 0) for (let i = 0; i < 55; i++) MOTES.push({ x: rnd(0, 1700), y: rnd(0, 1000), d: rnd(0.4, 1), p: rnd(0, 6) });
  const snow = A.snow, ember = A.embers;
  for (const m of MOTES) {
    m.x += ((snow ? -14 : ember ? 10 : 6) + Math.sin(t * 0.8 + m.p) * 8) * dt * m.d;
    m.y += (snow ? 34 : ember ? -26 : -10) * dt * m.d;
    const x = ((m.x - camx * 0.25 * m.d) % V.W + V.W) % V.W, y = ((m.y - camy * 0.25 * m.d) % V.H + V.H) % V.H;
    const tw = 0.6 + 0.4 * Math.sin(t * 2.3 + m.p * 3);
    if (!snow) glow(c2, x, y, 10 * m.d + 4, A.mote, 0.5 * tw);
    c2.fillStyle = rgb(A.mote, snow ? 0.9 : tw); c2.beginPath(); c2.arc(x, y, snow ? 2.2 * m.d + 0.6 : 1.6 * m.d + 0.4, 0, Math.PI * 2); c2.fill();
  }
}

