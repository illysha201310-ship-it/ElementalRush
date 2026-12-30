// Прокачка стихий: ранги 0–5 за Искры (навсегда) + резонанс внутри забега (3 / 6 / 9 вложений в одну стихию). Новые этажи и боссы.
"use strict";
// ================================================================ новые этажи и враги
const _kinds = (s) => Object.fromEntries(s.split(" ").map((k) => [k, 1]));
DATA.biomes.push(
  { id: "storm", ru: "Грозовая станция", en: "Storm Station", ch_ru: "Глава VII", kinds: _kinds("hunter spiderling wisp charger shaman shieldbearer") },
  { id: "mirror", ru: "Зеркальный город", en: "Mirror City", ch_ru: "Глава VIII", kinds: _kinds("mimic shifter binder cultist summoner imp") },
  { id: "reactor", ru: "Затопленный реактор", en: "Drowned Reactor", ch_ru: "Глава IX", kinds: _kinds("spitter slime lasher sapling hunter brute bomber") },
  { id: "heart", ru: "Сердце Эларии", en: "Heart of Elaria", ch_ru: "Глава X", kinds: _kinds("guardian magmaw frostling yeti hunter mimic cinder shaman") });
Object.assign(DATA.bossOf, { storm: "spiderqueen", mirror: "lich", reactor: "kraken", heart: "ymir" });
Object.assign(DATA.enemies, {
  kraken: { ru: "Хафгуфа, пасть глубин", en: "Hafgufa, Maw of the Deep", r: 52, hp: 2400, speed: 44, dmg: 30, xp: 180 },
  ymir: { ru: "Имир, исток стихий", en: "Ymir, Source of the Elements", r: 56, hp: 3000, speed: 50, dmg: 32, xp: 220 },
});
Object.assign(DATA.enemies.hunter, { hp: 150, speed: 125, dmg: 18, xp: 7 });
Object.assign(DATA.enemies.mimic, { hp: 170, speed: 115, dmg: 18, xp: 8 });
const biomeAt = (fi) => DATA.biomes[fi % DATA.biomes.length];       // после финала этажи идут по кругу — «Бездна»

// ================================================================ ранги стихий
const EL_COST = [15, 30, 60, 100, 160], EL_MAX = 5;
// талант третьего ранга: свой у каждой стихии
const TALENTS = {
  F: ["Пожар", "Wildfire", "горящий враг при смерти поджигает соседей", "burning enemies ignite neighbours on death"],
  W: ["Течение", "Undertow", "+15% урона по замедленным", "+15% damage to slowed enemies"],
  E: ["Раскол", "Fracture", "+25% урона по оглушённым", "+25% damage to stunned enemies"],
  A: ["Второй порыв", "Second Gust", "12% шанс ударить ещё раз вполсилы", "12% chance to hit again for half"],
  L: ["Разряд", "Discharge", "10% шанс молнии в соседнего врага", "10% chance to arc to another enemy"],
  S: ["Контузия", "Concussion", "8% шанс оглушить на 0.5 с", "8% chance to stun for 0.5 s"],
  O: ["Сияние", "Radiance", "убийства лечат на 1", "kills heal 1"],
  G: ["Притяжение", "Attraction", "удары тянут врагов к герою", "hits pull enemies toward the hero"],
  D: ["Сглаз", "Hex", "12% шанс проклясть: +30% урона по цели", "12% chance to curse: target takes +30%"],
  C: ["Грань", "Facet", "+10% шанс крита", "+10% critical chance"],
  K: ["Жажда", "Thirst", "1% урона возвращается здоровьем", "1% of damage returns as health"],
  N: ["Росток", "Sprout", "убийства с шансом 3% роняют сердце", "kills have a 3% chance to drop a heart"],
  V: ["Магма", "Magma", "удары поджигают", "hits set enemies on fire"],
  Y: ["Зыбь", "Quicksand", "удары замедляют на 25%", "hits slow by 25%"],
  M: ["Бронебой", "Armor Piercer", "+20% урона по стражам и чемпионам", "+20% damage to guardians and champions"],
  P: ["Токсин", "Toxin", "удары отравляют", "hits poison"],
  I: ["Мороз", "Deep Freeze", "8% шанс заморозить на 0.7 с", "8% chance to freeze for 0.7 s"],
  Q: ["Первый толчок", "First Shock", "+25% урона по целым врагам (выше 70%)", "+25% damage to enemies above 70% health"],
  H: ["Пелена", "Shroud", "10% шанс избежать удара", "10% chance to dodge a hit"],
  T: ["Ускорение", "Haste", "8% шанс сократить перезарядки на 0.15 с", "8% chance to cut cooldowns by 0.15 s"],
  X: ["Распад", "Decay", "добивает обычных врагов ниже 10%", "executes regular enemies below 10%"],
  U: ["Хранитель", "Guardian Spirit", "убийства дают 1.5 щита", "kills grant 1.5 shield"],
};
const ELM = {
  all() { return SAVE.get("elm", {}); },
  rank(e) { return Math.min(EL_MAX, this.all()[e] || 0); },
  cost(e) { return EL_COST[this.rank(e)] ?? null; },
  harmony() { return Object.values(this.all()).reduce((s, q) => s + Math.min(EL_MAX, q), 0); },   // каждый ранг любой стихии: +1 к здоровью
  known(e) { return ["F", "W", "E", "A", "L", "S"].includes(e) || SAVE.get("elSeen", []).includes(e); },
  see(e) { const s = SAVE.get("elSeen", []); if (!s.includes(e)) { s.push(e); SAVE.set("elSeen", s); } },
  buy(e) {
    const c = this.cost(e), have = META.sparks();
    if (c === null || have < c || !this.known(e)) return false;
    const a = Object.assign({}, this.all()); a[e] = (a[e] || 0) + 1;
    SAVE.set("elm", a); SAVE.set("sparks", have - c); AUDIO.play("level"); return true;
  },
};
const elRank = (e) => (GS.elm && GS.elm[e]) || 0;                    // снимок рангов на забег
const hasTalent = (a, e) => a && a.els && a.els.includes(e) && elRank(e) >= 3;
// резонанс забега: 0–3
const resTier = (n) => (n >= 9 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0);
const RES_DMG = [0, 0.1, 0.2, 0.35];
// сводный бонус способности: доля стихии в рецепте × ранг и резонанс
function elemBonus(r) {
  const es = [...recElems(r)], c = (GS.player && GS.player.counts) || {}, o = { dmg: 1, cd: 1, rad: 1, lvl: 0 };
  for (const e of new Set(es)) {
    const k = es.filter((x) => x === e).length / es.length, q = elRank(e);
    o.dmg += k * ((q >= 1 ? 0.15 : 0) + (q >= 4 ? 0.15 : 0) + RES_DMG[resTier(c[e] || 0)]);
    o.cd -= k * (q >= 2 ? 0.08 : 0); o.rad += k * (q >= 4 ? 0.1 : 0);
    if (q >= 5 && k >= 0.5) o.lvl = 1;
  }
  return o;
}
function checkResonance(before) {
  const c = GS.player.counts;
  for (const e in c) { const t = resTier(c[e]); if (t > resTier(before[e] || 0)) {
    GS.banner = { title: L("Резонанс: ", "Resonance: ") + nm(DATA.elements[e]) + " " + ["", "I", "II", "III"][t], sub: "+" + Math.round(RES_DMG[t] * 100) + L("% урона заклинаниям этой стихии", "% damage to this element's spells"), t: 2.4 };
    ring(GS.player.x, GS.player.y - 20, 170, hexRGB(DATA.elements[e].color), 0.7);
  } }
}
// таланты: до удара (множитель) и после
function talentMul(e, o) {
  const a = o.src; let m = 1; if (!a) return m;
  if (e.slowT > 0 && hasTalent(a, "W")) m += 0.15;
  if (e.stun > 0 && hasTalent(a, "E")) m += 0.25;
  if ((e.boss || e.champ) && hasTalent(a, "M")) m += 0.2;
  if (e.hp > e.maxhp * 0.7 && hasTalent(a, "Q")) m += 0.25;
  return m;
}
function talentHit(e, dmg, o) {
  const a = o.src, p = GS.player, R = Math.random; if (!a || o.proc) return;
  if (hasTalent(a, "V")) { e.burnDps = Math.max(e.burnT > 0 ? e.burnDps : 0, 4 * p.dmgMult); e.burnT = Math.max(e.burnT, 2); }
  if (hasTalent(a, "P")) { e.burnDps = Math.max(e.burnT > 0 ? e.burnDps : 0, 3 * p.dmgMult); e.burnT = Math.max(e.burnT, 4); }
  if (hasTalent(a, "Y")) { e.slow = Math.min(e.slowT > 0 ? e.slow : 1, 0.75); e.slowT = Math.max(e.slowT, 1); }
  if (hasTalent(a, "S") && R() < 0.08) e.stun = Math.max(e.stun, e.boss ? 0.1 : 0.5);
  if (hasTalent(a, "I") && R() < 0.08) e.stun = Math.max(e.stun, e.boss ? 0.12 : 0.7);
  if (hasTalent(a, "D") && R() < 0.12) e.curseUntil = GS.time + 3;
  if (hasTalent(a, "K")) leech(dmg * 0.01);
  if (hasTalent(a, "G") && !e.boss) { const d = Math.hypot(p.x - e.x, p.y - e.y) || 1; if (d > 90) { e.kx = (p.x - e.x) / d * 110; e.ky = (p.y - e.y) / d * 110; } }
  if (hasTalent(a, "T") && R() < 0.08) for (const b of GS.abilities) b.cd -= 0.15;
  if (hasTalent(a, "X") && !e.boss && e.hp > 0 && e.hp < e.maxhp * 0.1) e.hp = 0;
  if (hasTalent(a, "A") && R() < 0.12) later(0.08, () => !e.dead && hitEnemy(e, dmg * 0.5, { src: a, proc: true }));
  if (hasTalent(a, "L") && R() < 0.1) { const n = GS.enemies.find((q) => q !== e && !q.dead && (q.x - e.x) ** 2 + (q.y - e.y) ** 2 < 200 * 200); if (n) { GS.beams.push({ x1: e.x, y1: e.y - 20, x2: n.x, y2: n.y - 20, col: [255, 236, 110], life: 0.25 }); later(0.03, () => !n.dead && hitEnemy(n, dmg * 0.6, { src: a, proc: true })); } }
}
function talentKill(e, o) {
  const a = o && o.src, p = GS.player; if (!a) return;
  if (hasTalent(a, "F") && e.burnT > 0) for (const n of GS.enemies) if (n !== e && !n.dead && (n.x - e.x) ** 2 + (n.y - e.y) ** 2 < 110 * 110) { n.burnDps = Math.max(n.burnDps, e.burnDps); n.burnT = Math.max(n.burnT, 2); }
  if (hasTalent(a, "O")) leech(1);
  if (hasTalent(a, "U")) p.shield = Math.min(60, (p.shield || 0) + 1.5);
  if (hasTalent(a, "N") && Math.random() < 0.03) GS.gems.push({ x: e.x, y: e.y, heart: true, t: 0 });
}
const later = (t, f) => GS.later.push({ t, f });                      // отложенное действие по игровому времени (пауза его тоже ставит на паузу)
function laterTick(dt) { if (!GS.later.length) return; const run = []; GS.later = GS.later.filter((q) => { q.t -= dt; if (q.t <= 0) { run.push(q.f); return false; } return true; }); for (const f of run) f(); }

// ================================================================ приёмы боссов: у каждого свой набор
const BOSS_SET = {
  treant: ["ring", "roots", "summon", "fan"], colossus: ["rain", "charge", "ring", "quake"], sporequeen: ["spiral", "pools", "summon", "fan"], reaper: ["charge", "fan", "cross", "spiral"],
  ashphoenix: ["pools", "charge", "rain", "ring"], frostwyrm: ["spiral", "roots", "rain", "ring"], spiderqueen: ["charge", "fan", "summon", "charge"], lich: ["blink", "spiral", "summon", "fan"],
  kraken: ["quake", "pools", "spiral", "roots"], ymir: ["ring", "cross", "rain", "charge", "pools", "spiral", "summon"],
};
function bossPattern(e, name, rage, dx, dy, d) {
  const p = GS.player, col = mixc(e.col, [255, 90, 120], 0.35), a0 = Math.atan2(dy, dx), dm = e.dmg * 0.6, B = (ang, speed, size = 9, life = 5) => shoot(e.x, e.y - e.r * 0.6, ang, { dmg: dm, speed, size: size + 1, col, friendly: false, life, bs: "boss" });
  const hitAt = (x, y, r, delay) => GS.strikes.push({ x, y, r, delay, t: 0, dmg: e.dmg, col: bossFx(e.kind).c, kind: bossFx(e.kind).strike, enemy: true });
  if (name === "ring") { const n = rage ? 20 : 14, off = rnd(0, 1); for (let i = 0; i < n; i++) B((i + off) / n * 6.283, 215); }
  else if (name === "fan") for (let i = -3; i <= 3; i++) B(a0 + i * 0.17, 310, 8, 4);
  else if (name === "rain") for (let i = 0; i < (rage ? 7 : 5); i++) hitAt(p.x + (i ? rnd(-170, 170) : 0), p.y + (i ? rnd(-130, 130) : 0), 76, 0.95 + i * 0.05);
  else if (name === "summon") { const ks = Object.keys(biomeAt(GS.biome).kinds); for (let i = 0; i < (rage ? 4 : 3); i++) { const x = e.x + rnd(-110, 110), y = e.y + rnd(-110, 110); if (GS.enemies.filter((q) => !q.sleep).length < 16 && walkable(x, y, 10)) GS.spawnFx.push({ x, y, t: 0.6, kind: pick(ks) }); } }
  else if (name === "spiral") { const n = rage ? 26 : 18, dir = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) later(i * 0.055, () => { if (!e.dead) { B(a0 + dir * i * 0.42, 230); B(a0 + dir * i * 0.42 + 3.1416, 230); } }); }
  else if (name === "roots") for (let k = rage ? -1 : 0; k <= (rage ? 1 : 0); k++) for (let i = 1; i <= 8; i++) hitAt(e.x + Math.cos(a0 + k * 0.45) * (e.r + i * 62), e.y + Math.sin(a0 + k * 0.45) * (e.r + i * 62), 42, 0.55 + i * 0.07);
  else if (name === "quake") for (let j = 0; j < (rage ? 2 : 1); j++) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + j * 0.31, R = e.r + 95 + j * 120; hitAt(e.x + Math.cos(a) * R, e.y + Math.sin(a) * R, 56, 0.8 + j * 0.35); }
  else if (name === "cross") { const a = rnd(0, 1.57); for (let k = 0; k < 4; k++) for (let i = 1; i <= 7; i++) hitAt(e.x + Math.cos(a + k * 1.5708) * (e.r + i * 68), e.y + Math.sin(a + k * 1.5708) * (e.r + i * 68), 40, 0.75); if (rage) later(0.7, () => { for (let i = 0; i < 8; i++) B(i / 8 * 6.283, 240); }); }
  else if (name === "pools") for (let i = 0; i < (rage ? 4 : 3); i++) { const x = p.x + (i ? rnd(-200, 200) : 0), y = p.y + (i ? rnd(-150, 150) : 0); hitAt(x, y, 66, 0.9); later(0.95, () => !e.dead && GS.zones.push({ x, y, r: 66, dur: 4.5, t: 0, dps: e.dmg * 0.5, col: [255, 80, 80], kind: "pool", tick: 0, enemy: true })); }
  else if (name === "blink") { const m = roomAt(e.x, e.y); burst(e.x, e.y - e.r, e.col, 30, 260); if (m) { const [x, y] = randomInRoom(m, p, 240); if (walkable(x, y, e.r * 0.6)) { e.x = x; e.y = y; } } burst(e.x, e.y - e.r, e.col, 30, 260); const n = rage ? 16 : 11; for (let i = 0; i < n; i++) B(i / n * 6.283, 200); }
  else if (name === "charge") { e.tele = { t: 0.6, a: a0 }; }
}
// рывок босса: сначала линия-предупреждение, потом бросок
function bossCharge(e, dt) {
  if (e.tele) { e.tele.t -= dt; if (e.tele.t <= 0) { e.kx = Math.cos(e.tele.a) * 1500; e.ky = Math.sin(e.tele.a) * 1500; e.tele = null; GS.shake = 6; AUDIO.play("dash"); } return true; }
  return false;
}

// ================================================================ экран «Стихии»
function drawElements() {
  drawMenuBg();
  const cx = V.W / 2, portrait = V.H > V.W, ids = Object.keys(DATA.elements).filter((e) => TALENTS[e]), have = META.sparks(), a = ELM.all();
  if (!ids.includes(MENU.el)) MENU.el = "F";
  txt(L("Прокачка стихий", "Element Mastery"), cx, 46, 38, "#7df0ff", "center", TITLE);
  txt(L("Искры: ", "Sparks: ") + have + " ✦", cx, 84, 20, "#d6f4ff", "center");
  const cols = portrait ? 6 : 6, cell = portrait ? Math.min(140, (V.W - 60) / 6) : Math.min(92, (V.W - 60) * 0.46 / 6), pw = Math.min(520, V.W - 64 - cols * cell), gx = portrait ? cx - cols * cell / 2 : cx - (cols * cell + 24 + pw) / 2, gy = 116;
  ids.forEach((e, i) => {
    const x = gx + (i % cols) * cell, y = gy + Math.floor(i / cols) * 112, ok = ELM.known(e), q = Math.min(EL_MAX, a[e] || 0), sel = MENU.el === e;
    panel(x + 4, y, cell - 8, 104, sel ? 0.95 : 0.7);
    if (sel) { cutRect(x + 4, y, cell - 8, 104); ctx.strokeStyle = "#ffd060"; ctx.lineWidth = 2.5; ctx.stroke(); }
    if (!ok) ctx.globalAlpha = 0.28;
    elemIcon(ctx, e, x + cell / 2, y + 38, 24); ctx.globalAlpha = 1;
    txt(ok ? nm(DATA.elements[e]) : "???", x + cell / 2, y + 75, 12, ok ? "#eaf6ff" : "#7f8dab", "center");
    for (let k = 0; k < EL_MAX; k++) { ctx.fillStyle = k < q ? rgb(elemCol(e)) : "rgba(255,255,255,0.16)"; ctx.fillRect(x + cell / 2 - 32 + k * 13, y + 90, 10, 4); }
    BUTTONS.push([x + 4, y, cell - 8, 104, () => { MENU.el = e; }, "click"]);
  });
  const e = MENU.el, E = DATA.elements[e], T = TALENTS[e], q = ELM.rank(e), ok = ELM.known(e), cost = ELM.cost(e);
  const w = portrait ? V.W - 60 : pw, x = portrait ? 30 : gx + cols * cell + 24, y = portrait ? gy + 4 * 112 + 16 : gy, h = 440;
  panel(x, y, w, h, 0.9); if (!ok) ctx.globalAlpha = 0.3; elemIcon(ctx, e, x + 58, y + 56, 38); ctx.globalAlpha = 1;
  txt(ok ? nm(E) : "???", x + 112, y + 40, 28, "#f4fbff", "left", TITLE);
  if (!ok) txt(L("Откроется, когда выберешь эту стихию у стража", "Unlocks when you pick it from a guardian"), x + 112, y + 72, 14, "#ffd060", "left"); else txt(L(E.passive_ru, E.passive_en), x + 112, y + 72, 13, "#9db2cf", "left");
  const rows = [[L("Сила", "Power"), L("+15% урона заклинаний стихии", "+15% damage of its spells")], [L("Поток", "Flow"), L("−8% перезарядки", "−8% cooldown")], [L(T[0], T[1]), L(T[2], T[3])], [L("Размах", "Reach"), L("+15% урона и +10% области", "+15% damage and +10% area")], [L("Исток", "Source"), L("+1 уровень её заклинаниям", "+1 level to its spells")]];
  rows.forEach(([n, d], i) => {
    const yy = y + 112 + i * 46, on = i < q, next = i === q;
    ctx.fillStyle = on ? rgb(elemCol(e), 0.26) : next ? "rgba(125,240,255,0.1)" : "rgba(255,255,255,0.03)"; ctx.fillRect(x + 16, yy, w - 32, 40);
    ctx.fillStyle = on ? rgb(elemCol(e)) : next ? "#7df0ff" : "#34415f"; ctx.fillRect(x + 16, yy, 4, 40);
    txt(String(i + 1), x + 38, yy + 20, 18, on ? "#fff" : "#8496b4", "center"); txt(n, x + 58, yy + 20, 15, on ? "#fff" : i === 2 ? "#ffd060" : "#c4d6ee", "left"); txt(d, x + (w < 500 ? 142 : 178), yy + 20, 12, on ? "#eaf6ff" : "#9db2cf", "left");
  });
  if (cost === null) txt(L("МАКСИМУМ", "MAXED"), x + w / 2, y + h - 50, 22, "#9fe0a0", "center");
  else if (ok) button(x + w / 2 - 140, y + h - 76, 280, 54, L("Ранг ", "Rank ") + (q + 1) + "  ·  " + cost + " ✦", () => ELM.buy(e), { size: 20, col: have >= cost ? [0, 128, 176] : [36, 44, 66], tc: have >= cost ? "#f4fbff" : "#7f8dab" });
  const hy = portrait ? y + h + 34 : V.H - 112;
  txt(L("Гармония: каждый ранг любой стихии даёт +1 к здоровью, сейчас +", "Harmony: every rank of any element gives +1 health, now +") + ELM.harmony(), cx, hy, 14, "#9fe0a0", "center");
  txt(L("В забеге 3 / 6 / 9 вложений в одну стихию дают резонанс: +10 / 20 / 35% урона", "In a run, 3 / 6 / 9 picks of one element give resonance: +10 / 20 / 35% damage"), cx, hy + 22, 14, "#ff9ad2", "center");
  button(30, V.H - 78, 160, 52, L("Назад", "Back"), () => { MENU.screen = "title"; }, { size: 18 });
  button(V.W - 270, V.H - 78, 240, 52, L("✦ Улучшения героя", "✦ Hero upgrades"), () => { MENU.screen = "meta"; }, { size: 17, col: [112, 44, 150] });
}
// значки резонанса в бою
function drawResonance() {
  const c = GS.player.counts || {}, es = Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 6), y0 = 112 + Math.ceil(GS.player.items.length / 9) * 28;
  es.forEach((e, i) => {
    const t = resTier(c[e]), nx = [3, 6, 9][Math.min(2, t)], x = 32, y = y0 + 14 + i * 32; elemIcon(ctx, e, x, y, 12);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = k < t ? rgb(elemCol(e)) : "rgba(255,255,255,0.18)"; ctx.fillRect(x + 20 + k * 12, y - 8, 10, 4); }
    txt(t >= 3 ? "MAX" : c[e] + "/" + nx, x + 20, y + 6, 11, "#bccde6", "left");
  });
}
