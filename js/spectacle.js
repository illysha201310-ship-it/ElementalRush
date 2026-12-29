// Зрелище и опасности: свои ловушки каждого этажа, выход и гибель боссов, удары, дальний план, голографический пол.
"use strict";
// ================================================================ сложность
const MODES = [
  { ru: "Спокойная", en: "Calm", dmg: 0.6, hp: 0.85, sparks: 0.7, col: [30, 110, 90] },
  { ru: "Обычная", en: "Normal", dmg: 1, hp: 1, sparks: 1, col: [36, 60, 110] },
  { ru: "Кошмар", en: "Nightmare", dmg: 1.5, hp: 1.3, sparks: 1.5, col: [140, 24, 60] }];
const modeId = () => clamp(SAVE.get("diff", 1) | 0, 0, 2);
const curMode = () => GS.diff || MODES[1];

// ================================================================ угроза: сложность сама догоняет игрока
// Прошёл комнату почти без урона — враги сильнее; тяжело или погиб — слабее. Помнится между забегами.
const HEAT_MAX = [3, 12, 15];
const HEAT = {
  start() { const b = SAVE.get("bestFloor", 0), h = SAVE.get("heat", b >= 7 ? 4 : b >= 4 ? 2 : 0); GS.heat = clamp(Math.max(h, modeId() === 2 ? 3 : 0), 0, HEAT_MAX[modeId()]); GS.heatPeak = GS.heat; GS.roomDmg = 0; },
  set(v) { GS.heat = clamp(v, 0, HEAT_MAX[MODES.indexOf(curMode())] ?? 12); GS.heatPeak = Math.max(GS.heatPeak || 0, GS.heat); SAVE.set("heat", GS.heat); },
  room(boss) { const l = (GS.roomDmg || 0) / GS.player.maxhp, d = l < 0.15 ? 0.5 : l < 0.4 ? 0.3 : l > 0.8 ? -0.5 : 0, was = Math.floor(GS.heat); GS.roomDmg = 0; HEAT.set(GS.heat + d * (boss ? 1.3 : 1)); return Math.floor(GS.heat) > was; },
  dead() { HEAT.set(GS.heat - 1.5); },
  dmg: () => 1 + (GS.heat || 0) * 0.09, hp: () => 1 + (GS.heat || 0) * 0.06, speed: () => 1 + (GS.heat || 0) * 0.022, pace: () => 1 + (GS.heat || 0) * 0.07, more: () => Math.round((GS.heat || 0) * 0.6),
};
// свёрнутая игра на телефоне сама подхватывает новую версию, но только из меню, не посреди боя
let _verAt = 0;
function checkVersion() {
  if (Ads.platform !== "none" || !location.protocol.startsWith("http") || Date.now() - _verAt < 60000) return; _verAt = Date.now();
  const mine = (document.querySelector('script[src*="spectacle.js"]') || {}).src || "";
  fetch("index.html?t=" + Date.now(), { cache: "no-store" }).then((r) => (r.ok ? r.text() : "")).then((s) => { const m = s.match(/spectacle\.js\?v=([\w.]+)/); if (m && !mine.endsWith("?v=" + m[1])) GS.stale = m[1]; }).catch(() => {});
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkVersion(); });
function applyVersion() { if (!GS.stale || GS.mode !== "menu") return; let done = null; try { done = sessionStorage.getItem("upd"); sessionStorage.setItem("upd", GS.stale); } catch (e) { return; } const v = GS.stale; GS.stale = null; if (done !== v) location.replace(location.pathname + "?u=" + v); }

// ================================================================ планировки: у каждого этажа своя форма комнат
const ROOM_DIM = { forest: [1000, 660], caves: [1240, 540], shroom: [860, 720], ruins: [1080, 760], ash: [1020, 660], ice: [1240, 640], storm: [1040, 740], mirror: [920, 780], reactor: [1260, 600], heart: [1200, 800] };
const ringOf = (type, n, rx, ry, extra = []) => Array.from({ length: n }, (_, i) => [type, 0.5 + Math.cos(i / n * 6.283 + 0.4) * rx, 0.5 + Math.sin(i / n * 6.283 + 0.4) * ry, ...extra]);
const BIOME_LAY = {
  forest: [[["rock", .3, .3], ["rock", .34, .36], ["rock", .7, .66], ["rock", .66, .72], ["rock", .7, .3], ["rock", .3, .7]], [["spikes", .3, .5, .05, .16], ["spikes", .7, .5, .05, .16]]],
  caves: [[["pit", .3, .28, .11], ["pit", .7, .72, .11], ["pillar", .5, .5]], [["pit", .25, .7, .1], ["pit", .5, .28, .1], ["pit", .75, .7, .1]]],
  shroom: [ringOf("rock", 6, .3, .3), [["pit", .5, .5, .13], ["pillar", .22, .24], ["pillar", .78, .76]]],
  ruins: [ringOf("pillar", 6, .32, .32), [["pillar", .3, .3], ["pillar", .3, .7], ["pillar", .7, .3], ["pillar", .7, .7], ["spikes", .5, .22, .09, .05], ["spikes", .5, .78, .09, .05]]],
  ash: [[["pit", .28, .5, .1], ["pit", .72, .5, .1], ["spikes", .5, .25, .07, .06], ["spikes", .5, .75, .07, .06]], [["pit", .5, .3, .09], ["pit", .5, .7, .09], ["rock", .25, .5], ["rock", .75, .5]]],
  ice: [[["pillar", .25, .35], ["pillar", .5, .65], ["pillar", .75, .35]], [["spikes", .35, .3, .06, .07], ["spikes", .65, .7, .06, .07], ["rock", .65, .3], ["rock", .35, .7]]],
  storm: [ringOf("pillar", 4, .33, .3), [["pillar", .5, .25], ["pillar", .5, .75], ["pit", .25, .5, .08], ["pit", .75, .5, .08]]],
  mirror: [[["pillar", .3, .3], ["pillar", .5, .3], ["pillar", .7, .3], ["pillar", .3, .7], ["pillar", .5, .7], ["pillar", .7, .7]], ringOf("pillar", 5, .28, .28)],
  reactor: [[["pit", .22, .3, .12], ["pit", .5, .72, .12], ["pit", .78, .3, .12]], [["pit", .35, .5, .13], ["pit", .65, .5, .13], ["pillar", .5, .24], ["pillar", .5, .76]]],
  heart: [ringOf("pillar", 8, .34, .34), [["pit", .5, .5, .1], ...ringOf("spikes", 4, .3, .28, [.05, .05])]],
};
const layoutFor = (bid) => (BIOME_LAY[bid] && Math.random() < 0.75 ? pick(BIOME_LAY[bid]) : pick(LAYOUTS));

// ================================================================ опасности
const HAZ_NOTE = {
  forest: ["корни бьют из-под земли", "roots burst from below"], caves: ["берегись обвалов", "beware of falling rocks"], shroom: ["споры отравляют пол", "spores poison the floor"],
  ruins: ["лучи стражей вращаются", "guardian beams rotate"], ash: ["гейзеры лавы", "lava geysers"], ice: ["пол скользит, летят осколки", "slippery floor, flying shards"], storm: ["молнии бьют в пол", "lightning strikes the floor"],
  mirror: ["лазеры режут комнату", "lasers slice the room"], reactor: ["ищи проход в волне", "find the gap in the wave"], heart: ["здесь собрано всё", "everything at once"] };
const hazDmg = () => (13 + (GS.floor ? GS.floor.fi : 0) * 4.5);
const warnAt = (x, y, r, delay, kind, col, dmg) => { if (walkable(x, y, 0, true)) GS.strikes.push({ x, y, r, delay, t: 0, dmg: dmg || hazDmg(), col, kind, enemy: true }); };
const HAZ = {
  forest(m, p) { const a = rnd(0, 6.283); for (let i = -4; i <= 4; i++) warnAt(p.x + Math.cos(a) * i * 58, p.y + Math.sin(a) * i * 58, 38, 0.95 + Math.abs(i) * 0.06, "spike", [120, 255, 150]); },
  caves(m, p) { for (let i = 0; i < 7; i++) warnAt(p.x + (i ? rnd(-260, 260) : 0), p.y + (i ? rnd(-190, 190) : 0), 54, 0.95 + i * 0.09, "rock", [180, 150, 255]); },
  shroom(m, p) { for (let i = 0; i < 3; i++) { const x = p.x + (i ? rnd(-240, 240) : 0), y = p.y + (i ? rnd(-180, 180) : 0); if (!walkable(x, y, 0, true)) continue; warnAt(x, y, 70, 1, "spore", [255, 120, 230]); const d = hazDmg() * 0.7; later(1.02, () => GS.zones.push({ x, y, r: 70, dur: 5, t: 0, dps: d, col: [255, 90, 210], kind: "pool", tick: 0, enemy: true })); } },
  ruins(m) { GS.haz.push({ type: "rot", x: m.cx, y: m.cy, a: rnd(0, 6.28), w: (Math.random() < 0.5 ? -1 : 1) * 0.62, n: 2, len: 640, r0: 34, t: 0, warm: 1.3, dur: 7, dmg: hazDmg(), col: [255, 200, 90], room: m }); },
  ash(m, p) { for (let i = 0; i < 5; i++) { const x = p.x + (i ? rnd(-240, 240) : 0), y = p.y + (i ? rnd(-180, 180) : 0); warnAt(x, y, 58, 1 + i * 0.1, "geyser", [255, 130, 50]); if (i < 2) { const d = hazDmg() * 0.7; later(1.05 + i * 0.1, () => walkable(x, y, 0, true) && GS.zones.push({ x, y, r: 54, dur: 3.5, t: 0, dps: d, col: [255, 100, 40], kind: "pool", tick: 0, enemy: true })); } } },
  ice(m) { const s = Math.random() < 0.5 ? 1 : -1, n = 11, g = rndi(1, n - 3); for (let i = 0; i < n; i++) if (i < g || i > g + 2) shoot(s > 0 ? m.x + 50 : m.x + m.w - 50, m.y + 60 + (m.h - 120) * i / (n - 1), s > 0 ? 0 : 3.1416, { dmg: hazDmg(), speed: 250, size: 9, col: [170, 230, 255], friendly: false, life: 6, bs: "shard" }); },
  storm(m, p) { for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) warnAt(p.x + p.dirx * 90 * k + (i ? rnd(-210, 210) : 0), p.y + p.diry * 90 * k + (i ? rnd(-160, 160) : 0), 50, 0.8 + k * 0.35, "lightning", [255, 236, 110]); },
  mirror(m) { sweep(m, "x", 210); later(1.4, () => m.state === "fight" && sweep(m, "y", 170)); },
  reactor(m) { sweep(m, "x", 190, 190); },
  heart(m, p) { const k = Object.keys(HAZ).filter((q) => q !== "heart"); HAZ[pick(k)](m, p); if (Math.random() < 0.5) HAZ[pick(["forest", "caves", "storm"])](m, p); },
};
function sweep(m, ax, sp, gs = 170, col = null, dmg = 0) {
  const L = ax === "x" ? m.h : m.w, dir = Math.random() < 0.5 ? 1 : -1, a0 = (ax === "x" ? m.x : m.y) + WALL, a1 = (ax === "x" ? m.x + m.w : m.y + m.h) - WALL;
  GS.haz.push({ type: "sweep", ax, room: m, pos: dir > 0 ? a0 + 6 : a1 - 6, a0, a1, dir, sp, gap: (ax === "x" ? m.y : m.x) + WALL + gs / 2 + rnd(20, L - gs - 2 * WALL - 20), gs, t: 0, warm: 1, dur: 30, dmg: dmg || hazDmg(), col: col || (GS.bid === "reactor" ? [70, 240, 230] : [255, 110, 220]) });
}
const shockwave = (x, y, col, dmg, sp = 300, max = 620) => GS.haz.push({ type: "shock", x, y, r: 30, sp, max, t: 0, warm: 0, dur: 9, dmg, col });
function hazTick(dt) {
  const p = GS.player, m = GS.cur;
  if (m && m.kind === "fight" && m.state === "fight" && HAZ[GS.bid]) {
    m.hz = (m.hz ?? 3.5) - dt;
    if (m.hz <= 0) { const f = GS.floor.fi; m.hz = (Math.max(3.4, 6.2 - f * 0.25) + rnd(0, 1.2)) / HEAT.pace(); HAZ[GS.bid](m, p); if (f >= 10) HAZ.heart(m, p); }
  }
  for (const h of GS.haz) {
    h.t += dt; if (h.t < h.warm) continue;
    let hit = false;
    if (h.src && h.src.dead) { h.t = 1e9; continue; }
    if (h.type === "rot") { if (h.src) { h.x = h.src.x; h.y = h.src.y; } h.a += h.w * dt; const dx = p.x - h.x, dy = p.y - h.y; for (let i = 0; i < h.n; i++) { const a = h.a + i / h.n * 6.2832, u = dx * Math.cos(a) + dy * Math.sin(a), v = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (u > h.r0 && u < h.len && v < p.r * 0.7 + 7) hit = true; } }
    else if (h.type === "sweep") { h.pos += h.dir * h.sp * dt; if (h.pos < h.a0 || h.pos > h.a1) h.t = 1e9; const c = h.ax === "x" ? p.x : p.y, o = h.ax === "x" ? p.y : p.x; if (Math.abs(c - h.pos) < p.r * 0.7 + 7 && Math.abs(o - h.gap) > h.gs / 2) hit = true; }
    else if (h.type === "shock") { h.r += h.sp * dt; if (h.r > h.max) h.t = 1e9; if (Math.abs(Math.hypot(p.x - h.x, p.y - h.y) - h.r) < p.r * 0.6 + 8) hit = true; }
    if (hit) hurtPlayer(h.dmg);
    if (h.room && h.room.state !== "fight") h.t = 1e9;
  }
  GS.haz = GS.haz.filter((h) => h.t < h.dur);
}
// прыжок рядового врага: замах с предупреждением, потом бросок — просто убежать по прямой больше нельзя
function lunge(e, dt, dx, dy, d) {
  if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { const v = 640 + Math.min(260, (GS.floor ? GS.floor.fi : 0) * 28); e.kx = Math.cos(e.wa) * v; e.ky = Math.sin(e.wa) * v; e.lt = rnd(2.2, 3.6) / HEAT.pace(); } return true; }
  e.lt = (e.lt ?? rnd(0.8, 2.6)) - dt;
  if (e.lt <= 0 && d < 270 && d > e.r + 24 && !e.starter) { const p = GS.player, lead = 0.18; e.wind = 0.48; e.wa = Math.atan2(dy + p.diry * p.speed * lead, dx + p.dirx * p.speed * lead); return true; }
  return false;
}

// ================================================================ боссы
const BOSS_FX = {
  treant: { c: [120, 255, 150], shape: "leaf", n: 10, strike: "spike", title: ["Пожиратель корней", "Devourer of Roots"] }, colossus: { c: [190, 170, 255], shape: "rock", n: 7, strike: "rock", title: ["Каменное сердце", "Heart of Stone"] },
  sporequeen: { c: [255, 120, 220], shape: "orb", n: 9, strike: "spore", title: ["Владычица мёртвых", "Mistress of the Dead"] }, reaper: { c: [220, 160, 255], shape: "blade", n: 8, strike: "light", title: ["Клинок пустоты", "Blade of the Void"] },
  ashphoenix: { c: [255, 150, 60], shape: "flame", n: 12, strike: "geyser", title: ["Пламя конца мира", "Flame of World's End"] }, frostwyrm: { c: [170, 230, 255], shape: "shard", n: 10, strike: "crystal", title: ["Змей, обвивший мир", "The World Serpent"] },
  spiderqueen: { c: [255, 236, 120], shape: "arc", n: 6, strike: "lightning", title: ["Волк, рвущий цепи", "Breaker of Chains"] }, lich: { c: [120, 255, 200], shape: "mask", n: 5, strike: "light", title: ["Хозяин отражений", "Lord of Reflections"] },
  kraken: { c: [70, 240, 230], shape: "drop", n: 12, strike: "geyser", title: ["Пасть глубин", "Maw of the Deep"] }, ymir: { c: [255, 226, 180], shape: "four", n: 8, strike: "light", title: ["Исток всех стихий", "Source of All Elements"] },
};
const bossFx = (k) => BOSS_FX[k] || BOSS_FX.treant;
// коронные приёмы — у каждого босса свой, сверх общих
const BOSS_ULT = {
  treant(e, m, r) { for (let k = 0; k < (r ? 3 : 2); k++) later(k * 0.55, () => { if (e.dead) return; const p = GS.player, a = rnd(0, 3.14); for (let i = -5; i <= 5; i++) warnAt(p.x + Math.cos(a) * i * 56, p.y + Math.sin(a) * i * 56, 38, 0.8, "spike", bossFx("treant").c, e.dmg * 0.8); }); },
  colossus(e, m, r) { for (let k = 0; k < 2; k++) later(k * 1.15, () => { if (!e.dead) { shockwave(e.x, e.y, bossFx("colossus").c, e.dmg * (r ? 0.6 : 0.5)); GS.shake = 10; AUDIO.play("boom"); } }); },
  sporequeen(e, m, r) { const n = r ? 9 : 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = e.x + Math.cos(a) * 190, y = e.y + Math.sin(a) * 150; warnAt(x, y, 58, 0.9, "spore", bossFx("sporequeen").c, e.dmg * 0.7); later(0.95, () => !e.dead && walkable(x, y, 0, true) && GS.zones.push({ x, y, r: 56, dur: 4, t: 0, dps: e.dmg * 0.4, col: [255, 90, 210], kind: "pool", tick: 0, enemy: true })); } },
  reaper(e, m, r) { GS.haz.push({ type: "rot", x: e.x, y: e.y, src: e, a: rnd(0, 6), w: (Math.random() < 0.5 ? -1 : 1) * (r ? 0.95 : 0.7), n: r ? 3 : 2, len: 560, r0: e.r, t: 0, warm: 1, dur: 4.6, dmg: e.dmg * 0.7, col: bossFx("reaper").c }); },
  ashphoenix(e, m, r) { shockwave(e.x, e.y, bossFx("ashphoenix").c, e.dmg * 0.7, 260); for (let i = 0; i < (r ? 9 : 6); i++) warnAt(rnd(m.x + 90, m.x + m.w - 90), rnd(m.y + 90, m.y + m.h - 90), 66, 0.9 + i * 0.12, "geyser", bossFx("ashphoenix").c, e.dmg * 0.8); },
  frostwyrm(e, m, r) { HAZ.ice(m); later(1.3, () => !e.dead && HAZ.ice(m)); if (r) shockwave(e.x, e.y, bossFx("frostwyrm").c, e.dmg * 0.6, 230); },
  spiderqueen(e, m, r) { for (let k = 0; k < (r ? 3 : 2); k++) later(k * 1.15, () => { if (!e.dead) { const p = GS.player; e.tele = { t: 0.5, a: Math.atan2(p.y - e.y, p.x - e.x) }; warnAt(p.x, p.y, 70, 1, "lightning", bossFx("spiderqueen").c, e.dmg * 0.7); } }); },
  lich(e, m, r) { sweep(m, "x", 230, 180, bossFx("lich").c, e.dmg * 0.7); later(0.9, () => !e.dead && sweep(m, "y", 190, 190, [255, 214, 110], e.dmg * 0.7)); if (r) bossPattern(e, "blink", r, 0, 0, 0); },
  kraken(e, m, r) { sweep(m, "x", 230, 170, bossFx("kraken").c, e.dmg * 0.75); later(1.5, () => !e.dead && sweep(m, "x", 230, 170, bossFx("kraken").c, e.dmg * 0.75)); if (r) later(3, () => !e.dead && sweep(m, "y", 200, 190, bossFx("kraken").c, e.dmg * 0.75)); },
  ymir(e, m, r) { BOSS_ULT[pick(["colossus", "reaper", "ashphoenix", "kraken", "lich"])](e, m, false); if (r) later(1.6, () => !e.dead && BOSS_ULT[pick(["treant", "colossus", "frostwyrm"])](e, m, false)); },
};
function bossUlt(e, rage) { const m = GS.cur || roomAt(e.x, e.y); if (!m) return; ring(e.x, e.y - 20, e.r * 3, bossFx(e.kind).c, 0.6); GS.flash = Math.max(GS.flash || 0, 0.12); (BOSS_ULT[e.kind] || BOSS_ULT.treant)(e, m, rage); }
function startIntro(e) { GS.intro = { t: 0, max: 2.3, e }; e.atk = 1.4; }
// true — мир стоит, идёт выход босса; тап или рывок пропускает
function introTick(dt) {
  const I = GS.intro; if (!I) return false;
  I.t += dt; if (IN.dash || IN.clicks.length) { IN.dash = false; IN.clicks.length = 0; I.t = Math.max(I.t, I.max - 0.3); }
  const p = GS.player, back = I.t > I.max - 0.45, tx = (back ? p.x : I.e.x) - V.W / zoom() / 2, ty = (back ? p.y : I.e.y - 40) - V.H / zoom() / 2, k = 1 - Math.pow(0.004, dt);
  GS.cam.x += (tx - GS.cam.x) * k; GS.cam.y += (ty - GS.cam.y) * k;
  if (!I.hit && I.t > 0.75) { I.hit = true; GS.shake = 14; GS.flash = 0.5; AUDIO.play("boom"); ring(I.e.x, I.e.y, 340, bossFx(I.e.kind).c, 0.8); burst(I.e.x, I.e.y - 30, bossFx(I.e.kind).c, 50, 420); }
  for (const r of GS.rings) r.life -= dt; GS.rings = GS.rings.filter((r) => r.life > 0);
  for (const q of GS.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; } GS.parts = GS.parts.filter((q) => q.life > 0);
  GS.shake = Math.max(0, GS.shake - 30 * dt); GS.flash = Math.max(0, (GS.flash || 0) - dt * 1.4);
  if (I.t >= I.max) { GS.intro = null; p.inv = Math.max(p.inv, 0.5); }
  return true;
}
function bossDeath(e) {
  const c = bossFx(e.kind).c; GS.flash = 0.75; GS.haz = []; GS.projs = GS.projs.filter((q) => q.friendly); GS.strikes = GS.strikes.filter((s) => !s.enemy); GS.zones = GS.zones.filter((z) => !z.enemy);
  for (let i = 0; i < 9; i++) later(i * 0.11, () => { const x = e.x + rnd(-e.r, e.r) * 1.3, y = e.y - e.r * 0.7 + rnd(-e.r, e.r); burst(x, y, i % 2 ? c : [255, 240, 220], 22, 320); ring(x, y, 60 + i * 14, i % 2 ? c : [255, 255, 255], 0.4); GS.shake = Math.max(GS.shake, 7); if (i % 3 === 0) AUDIO.play("boom"); });
  later(1.05, () => { GS.flash = 0.5; for (let k = 0; k < 3; k++) ring(e.x, e.y - 20, 220 + k * 130, k % 2 ? [255, 255, 255] : c, 0.7 + k * 0.2); burst(e.x, e.y - 30, c, 80, 520); });
}

// ================================================================ отрисовка опасностей и ударов
const lineGlow = (x1, y1, x2, y2, col, w, a = 1) => { ctx.lineCap = "round"; for (const [k, al, white] of [[3.4, 0.16, 0], [1.7, 0.45, 0.1], [0.6, 0.95, 0.8]]) { ctx.strokeStyle = rgb(mixc(col, [255, 255, 255], white), al * a); ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); } };
function zigzag(x1, y1, x2, y2, col, w, a, seg = 7, amp = 16) {
  ctx.beginPath(); ctx.moveTo(x1, y1); for (let i = 1; i < seg; i++) { const k = i / seg; ctx.lineTo(x1 + (x2 - x1) * k + rnd(-amp, amp), y1 + (y2 - y1) * k + rnd(-amp, amp) * 0.6); } ctx.lineTo(x2, y2);
  ctx.strokeStyle = rgb(col, 0.4 * a); ctx.lineWidth = w * 3; ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${0.95 * a})`; ctx.lineWidth = w; ctx.stroke();
}
function drawHaz() {
  for (const h of GS.haz) {
    const live = h.t >= h.warm, k = live ? 1 : 0.25 + 0.2 * Math.sin(h.t * 22), fade = Math.min(1, (h.dur - h.t) * 3);
    if (h.type === "rot") {
      for (let i = 0; i < h.n; i++) { const a = h.a + i / h.n * 6.2832, X = Math.cos(a), Y = Math.sin(a); if (live) lineGlow(h.x + X * h.r0, h.y + Y * h.r0, h.x + X * h.len, h.y + Y * h.len, h.col, 10, fade); else { ctx.setLineDash([14, 12]); ctx.strokeStyle = rgb(h.col, k + 0.2); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h.x + X * h.r0, h.y + Y * h.r0); ctx.lineTo(h.x + X * h.len, h.y + Y * h.len); ctx.stroke(); ctx.setLineDash([]); } }
      if (!h.src) { glow(ctx, h.x, h.y, 60, h.col, 0.7); ctx.fillStyle = "#0a1024"; ctx.strokeStyle = rgb(h.col); ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(h.x + Math.cos(i * 1.047 + h.a) * 24, h.y + Math.sin(i * 1.047 + h.a) * 24); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(h.x, h.y, 7, 0, 6.283); ctx.fill(); }
    } else if (h.type === "sweep") {
      const m = h.room, X = h.ax === "x", b0 = (X ? m.y : m.x) + WALL, b1 = (X ? m.y + m.h : m.x + m.w) - WALL, g0 = h.gap - h.gs / 2, g1 = h.gap + h.gs / 2, L = (u, v) => (X ? [h.pos, u, h.pos, v] : [u, h.pos, v, h.pos]);
      for (const [u, v] of [[b0, g0], [g1, b1]]) if (v > u) { if (live) { lineGlow(...L(u, v), h.col, 10); const s = -h.dir * 46; ctx.fillStyle = rgb(h.col, 0.13); X ? ctx.fillRect(Math.min(h.pos, h.pos + s), u, 46, v - u) : ctx.fillRect(u, Math.min(h.pos, h.pos + s), v - u, 46); } else { ctx.setLineDash([14, 12]); ctx.strokeStyle = rgb(h.col, k + 0.2); ctx.lineWidth = 4; ctx.beginPath(); const q = L(u, v); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.stroke(); ctx.setLineDash([]); } }
      for (const g of [g0, g1]) { const [x, y] = X ? [h.pos, g] : [g, h.pos]; glow(ctx, x, y, 34, [140, 255, 190], 0.8); ctx.fillStyle = "#dfffea"; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.283); ctx.fill(); }
    } else { const a = Math.min(1, (h.max - h.r) / 160); for (const [w, al] of [[26, 0.14], [11, 0.5], [4, 0.95]]) { ctx.strokeStyle = rgb(w < 5 ? [255, 255, 255] : h.col, al * a); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 6.283); ctx.stroke(); } }
  }
}
function drawStrike(s) {
  const k = Math.min(1, s.t / s.delay), c = s.enemy ? mixc(s.col, [255, 60, 80], 0.55) : s.col, small = s.r < 45;
  if (!s.done) {
    ctx.fillStyle = rgb(c, (s.enemy ? 0.16 : 0.1) + 0.2 * k); ctx.beginPath(); ctx.arc(s.x, s.y, s.r * k, 0, 6.283); ctx.fill();
    ctx.strokeStyle = rgb(c, 0.85); ctx.lineWidth = s.enemy ? 2.5 : 1.6; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.stroke();
    if (!small || s.enemy) { ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + k * 1.57; ctx.moveTo(s.x + Math.cos(a) * s.r * 1.1, s.y + Math.sin(a) * s.r * 1.1); ctx.lineTo(s.x + Math.cos(a) * s.r * 0.78, s.y + Math.sin(a) * s.r * 0.78); } ctx.stroke(); }
    if ((s.kind === "meteor" || s.kind === "rock") && k > 0.45) { const q = (k - 0.45) / 0.55, y = s.y - 420 * (1 - q), x = s.x + (s.kind === "meteor" ? 170 * (1 - q) : 0), R = Math.min(26, s.r * 0.36); if (s.kind === "meteor") lineGlow(x + 60, y - 130, x, y, s.col, R * 0.6, 0.7); glow(ctx, x, y, R * 2.6, s.col, 0.8); ctx.fillStyle = rgb(mixc(s.col, s.kind === "rock" ? [40, 40, 70] : [255, 255, 255], 0.6)); ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i * 0.9 + s.t * 5, rr = R * (0.8 + (i % 3) * 0.14); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); }
    return;
  }
  const f = clamp(1 - (s.t - s.delay) / 0.3, 0, 1), r = s.r, W = [255, 255, 255];
  glow(ctx, s.x, s.y, r * 1.5, s.col, 0.8 * f);
  if (s.kind === "lightning" || s.kind === "bolt") { zigzag(s.x + rnd(-40, 40), s.y - 420, s.x, s.y, s.col, 3.4, f); if (!small) zigzag(s.x + 30, s.y - 210, s.x + r * 0.8, s.y - 40, s.col, 1.6, f, 4); }
  else if (["spike", "darkspike", "crystal"].includes(s.kind)) { const n = small ? 3 : 5; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * r * 1.3, h = r * (1.6 - Math.abs(i - (n - 1) / 2) * 0.35) * Math.sin(Math.min(1, (1 - f) * 3) * 1.57) * (f > 0.3 ? 1 : f / 0.3); ctx.fillStyle = rgb(shade(s.col, 0.5)); ctx.beginPath(); ctx.moveTo(s.x + u - 9, s.y + 6); ctx.lineTo(s.x + u * 1.25, s.y - h); ctx.lineTo(s.x + u + 9, s.y + 6); ctx.fill(); ctx.fillStyle = rgb(mixc(s.col, W, 0.5)); ctx.beginPath(); ctx.moveTo(s.x + u - 9, s.y + 6); ctx.lineTo(s.x + u * 1.25, s.y - h); ctx.lineTo(s.x + u, s.y + 6); ctx.fill(); } }
  else if (["geyser", "light", "steam", "echo"].includes(s.kind)) { const h = 260 * (0.6 + 0.4 * f), w = r * 0.62 * f, g = ctx.createLinearGradient(0, s.y - h, 0, s.y); g.addColorStop(0, rgb(s.col, 0)); g.addColorStop(1, rgb(mixc(s.col, W, 0.35), 0.8 * f)); ctx.fillStyle = g; ctx.fillRect(s.x - w, s.y - h, w * 2, h); ctx.fillStyle = `rgba(255,255,255,${0.7 * f})`; ctx.fillRect(s.x - w * 0.28, s.y - h, w * 0.56, h); }
  else if (s.kind === "spore") for (let i = 0; i < 8; i++) { const a = i * 0.785, d = r * (1 - f) * 0.9; ctx.fillStyle = rgb(mixc(s.col, W, 0.3), 0.6 * f); ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8, r * 0.26 * f + 2, 0, 6.283); ctx.fill(); }
  else { ctx.strokeStyle = rgb(mixc(s.col, W, 0.5), f); ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * 0.698 + s.x, d = r * (1.3 - f * 0.9); ctx.moveTo(s.x + Math.cos(a) * d * 0.5, s.y + Math.sin(a) * d * 0.5); ctx.lineTo(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d); } ctx.stroke(); }
}
// свита босса: частицы его стихии летают вокруг, в ярости быстрее и гуще
function drawBossAura(e, front) {
  const F = bossFx(e.kind), rage = e.hp < e.maxhp * 0.5, n = F.n + (rage ? 4 : 0), t = GS.t * (rage ? 1.7 : 1);
  for (let i = 0; i < n; i++) {
    const a = t * (0.7 + (i % 3) * 0.18) + i / n * 6.283, sn = Math.sin(a); if ((sn > 0) !== front) continue;
    const R = e.r * (1.5 + (i % 3) * 0.24), x = e.x + Math.cos(a) * R, y = e.y - e.r * 0.75 + sn * R * 0.4 + Math.sin(t * 2 + i) * 8, s = 7 + (i % 3) * 2.5;
    let c = F.c; if (F.shape === "four") c = [[255, 112, 50], [70, 170, 255], [190, 220, 90], [150, 255, 230]][i % 4]; if (rage && i % 3 === 0) c = [255, 80, 100];
    if (F.shape === "arc") { if (Math.sin(t * 9 + i * 2) > 0.2) zigzag(e.x + rnd(-10, 10), e.y - e.r * 0.8, x, y, c, 1.8, 0.9, 5, 10); continue; }
    glow(ctx, x, y, s * 2.4, c, 0.55); ctx.fillStyle = rgb(mixc(c, [255, 255, 255], 0.35)); ctx.save(); ctx.translate(x, y); ctx.beginPath();
    if (F.shape === "rock") { ctx.rotate(t + i); for (let j = 0; j < 6; j++) ctx.lineTo(Math.cos(j * 1.05) * s * (j % 2 ? 1 : 1.35), Math.sin(j * 1.05) * s); ctx.fillStyle = rgb(mixc(c, [60, 56, 96], 0.5)); }
    else if (F.shape === "flame") { ctx.moveTo(0, -s * 1.9); ctx.quadraticCurveTo(s, 0, 0, s); ctx.quadraticCurveTo(-s, 0, 0, -s * 1.9); }
    else if (F.shape === "mask") { ctx.moveTo(-s, -s); ctx.lineTo(s, -s); ctx.lineTo(s * 0.7, s * 0.5); ctx.lineTo(0, s * 1.3); ctx.lineTo(-s * 0.7, s * 0.5); }
    else if (F.shape === "leaf" || F.shape === "blade" || F.shape === "shard") { ctx.rotate(a + 1.57); const w = F.shape === "leaf" ? 0.6 : 0.34; ctx.moveTo(0, -s * 1.8); ctx.lineTo(s * w, 0); ctx.lineTo(0, s * 1.5); ctx.lineTo(-s * w, 0); }
    else ctx.arc(0, 0, s * 0.62, 0, 6.283);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
// ================================================================ дальний план и голографический пол
const _voids = {};
function voidTile(bid) {
  if (_voids[bid]) return _voids[bid];
  const A = BIOME_ART[bid] || BIOME_ART.forest, s = document.createElement("canvas"); s.width = 1200; s.height = 800; const c = s.getContext("2d"); let q = bid.length * 71 + bid.charCodeAt(0); const rn = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 150; i++) { c.fillStyle = rgb(rn() < 0.3 ? A.alt : [210, 230, 255], 0.15 + rn() * 0.5); const z = rn() < 0.1 ? 2.6 : 1.3; c.fillRect(rn() * 1200, rn() * 800, z, z); }
  for (let i = 0; i < 26; i++) {                         // крыши дальнего города, вид сверху
    const w = 50 + rn() * 110, h = 40 + rn() * 90, x = rn() * (1200 - w), y = rn() * (800 - h), col = rn() < 0.7 ? A.line : A.alt;
    c.fillStyle = rgb(mixc(col, [6, 9, 24], 0.88), 0.9); c.fillRect(x, y, w, h); c.strokeStyle = rgb(col, 0.24); c.lineWidth = 1.2; c.strokeRect(x, y, w, h); c.strokeRect(x + 8, y + 8, w - 16, h - 16);
    for (let k = 0; k < 7; k++) { c.fillStyle = rgb(rn() < 0.5 ? A.light : A.alt, 0.5 * rn() + 0.15); c.fillRect(x + 12 + Math.floor(rn() * (w - 26) / 9) * 9, y + 12 + Math.floor(rn() * (h - 26) / 9) * 9, 4, 4); }
  }
  c.strokeStyle = rgb(A.light, 0.16); c.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = 60 + i * 130; c.beginPath(); c.moveTo(0, y); c.lineTo(1200, y); c.stroke(); }
  return (_voids[bid] = s);
}
function drawVoid(cx, cy) {
  const s = voidTile(GS.bid), A = BIOME_ART[GS.bid] || BIOME_ART.forest, ox = -(((cx * 0.45) % 1200) + 1200) % 1200, oy = -(((cy * 0.45) % 800) + 800) % 800;
  for (let x = ox; x < V.W; x += 1200) for (let y = oy; y < V.H; y += 800) ctx.drawImage(s, x, y);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) {      // поток машин по трассам
    const dir = i % 2 ? 1 : -1, y = oy + 60 + i * 130 + (k ? 800 : 0); if (y > V.H) continue; const x = (((GS.t * (90 + i * 22) * dir + i * 333 - cx * 0.45) % (V.W + 200)) + V.W + 200) % (V.W + 200) - 100;
    ctx.fillStyle = rgb(i % 2 ? A.light : A.alt, 0.85); ctx.fillRect(x, y - 1.5, 16, 3); ctx.fillStyle = rgb(i % 2 ? A.light : A.alt, 0.25); ctx.fillRect(x - dir * 34, y - 1, 34, 2);
  }
}
function drawFloorHolo(cx, cy, vw, vh) {
  const A = BIOME_ART[GS.bid] || BIOME_ART.forest, t = GS.t;
  for (const m of GS.floor.rooms) {
    if (m.x > cx + vw || m.x + m.w < cx || m.y > cy + vh || m.y + m.h < cy) continue;
    const x = m.x + WALL, y = m.y + WALL, w = m.w - 2 * WALL, h = m.h - 2 * WALL, k = (t * 0.16 + m.i * 0.3) % 1.3, lx = x + w * k;
    if (k < 1) { const g = ctx.createLinearGradient(lx - 120, 0, lx, 0); g.addColorStop(0, rgb(A.light, 0)); g.addColorStop(1, rgb(A.light, 0.11)); ctx.fillStyle = g; ctx.fillRect(Math.max(x, lx - 120), y, Math.min(120, lx - x), h); ctx.fillStyle = rgb(A.light, 0.4); ctx.fillRect(lx - 1.5, y, 1.5, h); }
    ctx.setLineDash([46, 210]); ctx.lineDashOffset = -t * 260; ctx.strokeStyle = rgb(mixc(A.light, [255, 255, 255], 0.55), 0.95); ctx.lineWidth = 3.5; ctx.strokeRect(x - 3, y - 3, w + 6, h + 6); ctx.setLineDash([]);
    if (m.kind === "boss") {                              // печать стража: вспыхивает во время боя
      const e = GS.boss, on = m.state === "fight", rage = e && e.hp < e.maxhp * 0.5, c = rage ? [255, 70, 90] : bossFx(DATA.bossOf[GS.bid]).c, al = on ? 0.42 + 0.14 * Math.sin(t * (rage ? 9 : 4)) : 0.16, S = on ? (rage ? 1.2 : 0.5) : 0.12;
      ctx.save(); ctx.translate(m.cx, m.cy); if (on) glow(ctx, 0, 0, 380, c, 0.16);
      for (const [R, n, dir, w2] of [[330, 24, 1, 2], [286, 3, -1, 5], [200, 12, 1, 1.5], [150, 4, -1, 3]]) { ctx.strokeStyle = rgb(c, al); ctx.lineWidth = w2; for (let i = 0; i < n; i++) { const a = t * S * dir + i / n * 6.283; ctx.beginPath(); ctx.arc(0, 0, R, a, a + 4.6 / n); ctx.stroke(); } }
      ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * 2.513 + t * S * 0.6 - 1.57; ctx.lineTo(Math.cos(a) * 200, Math.sin(a) * 200); } ctx.strokeStyle = rgb(c, al * 0.7); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
  }
}
// ================================================================ поверх экрана
function drawOverlay() {
  const p = GS.player, edge = (c, a) => { const v = ctx.createRadialGradient(V.W / 2, V.H / 2, Math.min(V.W, V.H) * 0.42, V.W / 2, V.H / 2, Math.max(V.W, V.H) * 0.66); v.addColorStop(0, rgb(c, 0)); v.addColorStop(1, rgb(c, a)); ctx.fillStyle = v; ctx.fillRect(0, 0, V.W, V.H); };
  if (GS.boss) edge(GS.boss.hp < GS.boss.maxhp * 0.5 ? [255, 40, 70] : bossFx(GS.boss.kind).c, 0.15 + 0.05 * Math.sin(GS.t * 4));
  if (p.hp < p.maxhp * 0.3) edge([255, 20, 50], 0.35 + 0.2 * Math.sin(GS.t * 7));
  if (GS.flash > 0) { ctx.fillStyle = `rgba(235,245,255,${Math.min(0.6, GS.flash)})`; ctx.fillRect(0, 0, V.W, V.H); }
}
function drawIntro() {
  const I = GS.intro; if (!I) return;
  const k = Math.min(1, I.t * 4) * Math.min(1, (I.max - I.t) * 4), F = bossFx(I.e.kind), h = V.H * 0.13 * k, cy = V.H * 0.74, c = rgb(F.c);
  ctx.fillStyle = "#02030a"; ctx.fillRect(0, 0, V.W, h); ctx.fillRect(0, V.H - h, V.W, h); ctx.fillStyle = c; ctx.fillRect(0, h, V.W, 2); ctx.fillRect(0, V.H - h - 2, V.W, 2);
  if (I.t < 0.7) return;
  const q = Math.min(1, (I.t - 0.7) * 5), al = q * k, W = Math.min(V.W * 0.94, 860); ctx.globalAlpha = al;
  const g = ctx.createLinearGradient(V.W / 2 - W / 2, 0, V.W / 2 + W / 2, 0); g.addColorStop(0, "rgba(3,5,16,0)"); g.addColorStop(0.5, "rgba(3,5,16,0.88)"); g.addColorStop(1, "rgba(3,5,16,0)"); ctx.fillStyle = g; ctx.fillRect(V.W / 2 - W / 2, cy - 52, W, 104);
  const n = I.e.name.toUpperCase(), sz = Math.min(46, W / n.length * 1.45), j = Math.random() < 0.25 ? rnd(-9, 9) : 0;
  txt(n, V.W / 2 - 3 + j, cy - 10, sz, "rgba(255,60,120,0.75)", "center", TITLE, false); txt(n, V.W / 2 + 3 - j, cy - 10, sz, "rgba(60,220,255,0.75)", "center", TITLE, false); txt(n, V.W / 2, cy - 10, sz, "#fff", "center", TITLE, false);
  txt(L(F.title[0], F.title[1]), V.W / 2, cy + 30, 18, c, "center"); ctx.globalAlpha = 1;
}
