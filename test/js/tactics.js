// Тактика врагов: роли, строй, прерываемые ритуалы, щиты, свойства элиты, недуги героя, причина гибели.
"use strict";
// ================================================================ роли
const ROLES = {
  aggr: ["Штурмовик", "Aggressor"], hunt: ["Охотник", "Hunter"], art: ["Стрелок", "Artillery"], guard: ["Страж", "Guardian"],
  ctrl: ["Ловчий", "Controller"], summ: ["Призыватель", "Summoner"], supp: ["Лекарь", "Mender"], totem: ["Опора", "Anchor"],
};
const ROLE_OF = { wisp: "hunt", spiderling: "hunt", hunter: "hunt", mimic: "hunt", shifter: "hunt", cultist: "art", spitter: "art", frostling: "art", magmaw: "art", shieldbearer: "guard", guardian: "guard", binder: "ctrl", sporeling: "ctrl", lasher: "ctrl", summoner: "summ", shaman: "supp", totem: "totem" };
const roleOf = (kind) => ROLE_OF[kind] || "aggr";
const BACK = new Set(["art", "ctrl", "summ", "supp"]);               // задний ряд: их прикрывают щитоносцы
DATA.enemies.totem = { ru: "Опора", en: "Anchor", r: 19, hp: 60, speed: 0, dmg: 0, xp: 2 };
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const turnTo = (cur, to, max) => { const d = Math.atan2(Math.sin(to - cur), Math.cos(to - cur)); return cur + clamp(d, -max, max); };

// Кто это сделал: чтобы на экране гибели было понятно, от чего умер герой.
function tagWho(w) { for (const A of [GS.strikes, GS.zones, GS.haz, GS.projs]) for (let i = A.length - 1; i >= 0 && A[i].who === undefined; i--) A[i].who = w; }
function acting(e, f) { const w = GS.who; GS.who = e; tagWho(null); f(); tagWho(e); GS.who = w; }
const HOW = { touch: ["вблизи", "up close"], shot: ["снаряд", "a projectile"], strike: ["удар по площади", "an area strike"], zone: ["лужа под ногами", "a pool underfoot"], haz: ["волна или луч", "a wave or beam"] };
const DEATH_TIP = {
  touch: ["Замах виден заранее: рывок вбок, а не назад", "The wind-up is visible: dash sideways, not back"], shot: ["Линия прицела гаснет перед выстрелом: шагни вбок в этот миг", "The aim line flashes before the shot: sidestep then"],
  strike: ["Красный круг заполняется: выйди, пока он не полон", "The red circle fills up: leave before it is full"], zone: ["Красная рамка на полу ранит, пока стоишь в ней", "Red-framed ground hurts while you stand in it"], haz: ["Ищи разрыв или пройди рывком: в рывке ты неуязвим", "Look for the gap or dash through: dashing makes you invulnerable"],
};
function logHurt(dmg, who, how) { const L0 = (GS.hurtLog = GS.hurtLog || []); const n = who ? (who.boss ? who.name : nm(DATA.enemies[who.kind] || DATA.enemies.ghoul)) : L("Ловушка этажа", "Floor hazard"); L0.push({ n, how, dmg: Math.round(dmg), k: who ? who.kind : "haz", aff: who && who.aff ? who.aff.slice() : null }); if (L0.length > 4) L0.shift(); GS.dmgBy = GS.dmgBy || {}; const k = (who ? who.kind : "haz") + "/" + how; GS.dmgBy[k] = (GS.dmgBy[k] || 0) + dmg; }

// ================================================================ недуги героя: рывок снимает
function afflict(k, t) { const p = GS.player; if (!k || p.dashT > 0) return; if (hasPerk("steady")) t *= 0.5; p.ail = p.ail || {}; if (!(p.ail[k] > 0)) text(p.x, p.y - 84, { slow: L("замедлен", "slowed"), burn: L("горишь", "burning"), poison: L("отравлен", "poisoned") }[k], { slow: [170, 220, 255], burn: [255, 150, 70], poison: [160, 230, 80] }[k], true); p.ail[k] = Math.max(p.ail[k] || 0, t); }
function ailTick(dt) {
  const p = GS.player, a = p.ail; if (!a) return; if (p.dashT > 0) { p.ail = {}; return; }
  for (const k in a) if (a[k] > 0) a[k] -= dt;
  if (a.burn > 0 || a.poison > 0) { p.ailT = (p.ailT || 0) - dt; if (p.ailT <= 0) { p.ailT = 0.5; const v = p.maxhp * ((a.burn > 0 ? 0.014 : 0) + (a.poison > 0 ? 0.01 : 0)) * curMode().dmg; p.hp = Math.max(1, p.hp - v); GS.parts.push({ x: p.x + rnd(-8, 8), y: p.y - 30, vx: 0, vy: -50, life: 0.5, max: 0.5, col: a.burn > 0 ? [255, 140, 60] : [150, 230, 70], size: 4, g: true }); } }
}
const ailSpeed = () => (GS.player.ail && GS.player.ail.slow > 0 ? 0.62 : 1);
const foeShot = (x, y, a, o, ail) => { shoot(x, y, a, Object.assign({ friendly: false, life: 3 }, o)); if (ail) GS.projs[GS.projs.length - 1].ail = ail; };
const foeStrike = (x, y, r, delay, kind, col, dmg, ail, x2) => { if (!walkable(x, y, 0, true)) return; GS.strikes.push(Object.assign({ x, y, r, delay, t: 0, dmg, col, kind, enemy: true, ail }, x2)); };
const foePool = (x, y, r, dur, dps, col, ail, o) => { if (GS.zones.filter((z) => z.enemy).length < 26 && walkable(x, y, 0, true)) GS.zones.push(Object.assign({ x, y, r, dur, t: 0, dps, col, kind: "pool", tick: 0, enemy: true, ail }, o)); };

// ================================================================ общие расчёты раз в кадр
function tacticsFrame() {
  const fi = GS.floor.fi, F = (GS.tac = { winds: 0, aims: 0, guards: [], maxWind: 2 + Math.floor(fi / 3) + Math.floor((GS.heat || 0) / 5), maxAim: 2 + Math.floor(fi / 2) });
  for (const e of GS.enemies) { if (e.dead || e.sleep) continue; if (e.wind > 0) F.winds++; if (e.aim > 0) F.aims++; if (e.role === "guard") F.guards.push(e); }
}
const shieldUp = (e) => e.role === "guard" && e.kind === "shieldbearer" && !(e.openT > 0) && e.stun <= 0 && !e.sleep;
// снаряд врезался в поднятый щит
function shieldBlocks(q) {
  for (const e of GS.tac ? GS.tac.guards : []) {
    if (e.dead || !shieldUp(e) || q.hit.has(e)) continue; const dx = q.x - e.x, dy = q.y - (e.y - e.r * 0.5), R = e.r + 26; if (dx * dx + dy * dy > R * R || angDiff(Math.atan2(dy, dx), e.fa || 0) > 1.15) continue;
    q.hit.add(e); q.pierce -= 3; e.flash = 0.06; if (!(e.blT > GS.time)) { e.blT = GS.time + 0.7; text(e.x, e.y - e.r * 2.4, L("блок", "blocked"), [170, 200, 240]); AUDIO.play("guard"); } burst(q.x, q.y, [190, 215, 255], 5, 170); if (q.pierce <= 0) { q.life = 0; return true; }
  }
  return false;
}
// Множитель защиты врага. 0 — удар проходит насквозь.
function defendMul(e, dmg, o) {
  const p = GS.player, f = hitFam(o); let m = 1, up = 1; if (e.shiftT > 0) return 0; if (e.ghost > 0) { if (!(e.gsT > GS.time)) { e.gsT = GS.time + 0.8; text(e.x, e.y - e.r * 2.2, L("сквозь", "phased"), [190, 200, 235]); } return 0; }
  const front = angDiff(Math.atan2(p.y - e.y, p.x - e.x), e.fa || 0) < 1.15;
  if (shieldUp(e) && o.basic && front) m *= 0.3;
  if (e.ward > GS.time) m *= 0.55; if (e.boss) m *= bossGuard(e, f, o);
  if (e.aff && e.aff.length) {
    if (e.aff.includes("armored")) { if (front) m *= 0.4; else up *= 1.35; }
    if (e.aff.includes("elemental") && f) { if (f === e.elf) m *= 0.35; else if (WEAK[e.elf].includes(f)) up *= 1.6; }
    if (e.aff.includes("adaptive") && f) { const A = (e.ad = e.ad || { f, n: 0, t: 0 }); if (A.f !== f) { if (A.n > 1) { up *= 1.5; text(e.x, e.y - e.r * 2.6, L("сломлена адаптация", "adaptation broken"), [150, 255, 220], true); } e.ad = { f, n: 0, t: 0 }; } else { if (GS.time > A.t) { A.t = GS.time + 0.35; A.n = Math.min(5, A.n + 1); } m *= 1 - 0.13 * A.n; } }
    if (e.aff.includes("berserker") && e.hp < e.maxhp * 0.5) up *= 1.25;
  }
  if (e.expT > GS.time) up *= 1.6; if (e.chan) up *= e.boss ? 1.15 : 1.5; if (e.openT > 0) up *= 1.35;
  return (1 - (1 - m) * (1 - Math.min(0.9, (p.pen || 0) + (hasMod(o.src, "drill") || hasMod(o.src, "keen") ? 0.5 : 0)))) * up;
}
function expose(e, t) { if (e.dead) return; if (!(e.expT > GS.time)) { text(e.x, e.y - e.r * 2.2, L("Уязвим!", "Exposed!"), [255, 224, 110], true); ring(e.x, e.y - e.r * 0.6, e.r * 2.4, [255, 224, 110], 0.5); AUDIO.play("open"); } e.expT = Math.max(e.expT || 0, GS.time + t); }

// ================================================================ прерываемые ритуалы: призыватели и боссы
function startChan(e, name, max, need, done, o = {}) { e.chan = Object.assign({ name, t: 0, max, need, got: 0, done }, o); AUDIO.play("tele"); }
function chanHit(e, v) { const c = e.chan; if (c) c.got += v; }
function chanTick(e, dt) {
  const c = e.chan; if (!c) return false; c.t += dt; if (c.tick) c.tick(dt);
  if (c.got >= c.need) { e.chan = null; text(e.x, e.y - e.r * 2.6, L("Прервано!", "Interrupted!"), [150, 255, 200], true); ring(e.x, e.y - 20, 150, [150, 255, 200], 0.5); AUDIO.play("shatter"); GS.shake = Math.max(GS.shake, 7); addUlt(6); if (c.fail) c.fail(); expose(e, e.boss ? 3.6 : 2); if (!e.boss) e.stun = Math.max(e.stun, 1.6); return true; }
  if (c.t >= c.max) { e.chan = null; c.done(); }
  return true;
}

// ================================================================ движение и удары по ролям
// C: dx dy d — к герою, ux uy — путь (в обход стен), sp — скорость
const stepFoe = (e, ux, uy, sp, dt) => { if (sp && !moveIn(e, e.x + ux * sp * dt, e.y + uy * sp * dt, e.r * 0.6)) { e.blk = 0.6; return false; } return true; };
function heading(e, tx, ty) { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d, d]; }
function keepRange(e, C, dt, lo, hi) {
  const { d } = C; let sp = C.sp; if (!e.los || e.blk > 0) return stepFoe(e, C.ux, C.uy, sp, dt); if (d > hi) return stepFoe(e, C.ux, C.uy, sp, dt);
  e.side = e.side || (Math.random() < 0.5 ? -1 : 1); if (d < lo) return stepFoe(e, -C.ux * 0.8 + -C.uy * e.side * 0.6, -C.uy * 0.8 + C.ux * e.side * 0.6, sp, dt);
  if (!stepFoe(e, -C.uy * e.side, C.ux * e.side, sp * 0.4, dt)) { e.side = -e.side; e.blk = 0; }
}
const lead = (e, t) => { const p = GS.player; return [p.x + p.dirx * p.speed * t, p.y + p.diry * p.speed * t]; };
const TACTIC = {
  // штурмовики окружают: каждый заходит под своим углом; стая смелее одиночки
  aggr(e, dt, C) {
    const p = GS.player, { d } = C; if (e.slot === undefined) e.slot = rnd(-1.5, 1.5);
    if (e.kind === "bomber") { if (e.fuse > 0) { e.fuse -= dt; if (e.fuse <= 0) { for (const q of near(e, 100)) if (q !== e && !q.boss) hitEnemy(q, e.dmg * 1.6, { proc: true, rx: true, knock: 200, kxx: e.x, ky: e.y }); killEnemy(e); } return; } if (d < 86 && e.los) { e.fuse = 0.6; foeStrike(e.x, e.y, 108, 0.6, "geyser", [255, 140, 60], e.dmg * 1.1); AUDIO.play("tele"); return; } }
    e.pk = (e.pk || 0) - dt; if (e.pk <= 0) { e.pk = 0.7; e.pack = Math.min(5, GS.enemies.filter((q) => q !== e && q.role === "aggr" && !q.sleep && dist2(q, e) < 190 * 190).length); }
    const sp = C.sp * (1 + (e.pack || 0) * 0.035);
    if (e.kind === "brute" || e.kind === "yeti") { if (e.rootT > 0) { e.rootT -= dt; if (e.rootT <= 0) e.openT = 1.1; return; } e.sm = (e.sm ?? rnd(1, 2.5)) - dt; if (e.sm <= 0 && d < 165 && e.los) { e.sm = rnd(3.2, 4.4) / HEAT.pace(); e.rootT = 0.8; const a = Math.atan2(C.dy, C.dx); foeStrike(e.x + Math.cos(a) * 78, e.y + Math.sin(a) * 78, 88, 0.75, e.kind === "yeti" ? "crystal" : "rock", e.kind === "yeti" ? [170, 230, 255] : [220, 180, 120], e.dmg * 1.15, e.kind === "yeti" ? "slow" : null); return; } }
    if (e.los && lunge(e, dt, C.dx, C.dy, d)) return;
    if (!e.los || e.blk > 0 || d < 95) return stepFoe(e, C.ux, C.uy, sp, dt);
    const a = Math.atan2(-C.dy, -C.dx) + e.slot * Math.min(1, d / 260), R = Math.min(130, d * 0.55), [ux, uy] = heading(e, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R); stepFoe(e, ux, uy, sp, dt);
  },
  // охотники бьют туда, где герой будет, заходят сбоку и отступают зализать раны
  hunt(e, dt, C) {
    const p = GS.player, { d } = C; if (e.slot === undefined) e.slot = Math.random() < 0.5 ? -1 : 1;
    if (e.flee > 0) { e.flee -= dt; e.hp = Math.min(e.maxhp * 0.6, e.hp + e.maxhp * 0.07 * dt); if (d < 520) stepFoe(e, -C.dx / d + C.dy / d * e.slot * 0.5, -C.dy / d - C.dx / d * e.slot * 0.5, C.sp * 1.15, dt); if (e.flee <= 0) { text(e.x, e.y - e.r * 2.4, "!", [255, 90, 110], true); e.lt = 0.6; } return; }
    if (!e.fled && !e.boss && e.hp < e.maxhp * 0.3 && e.kind !== "wisp") { e.fled = true; e.flee = 3; e.wind = 0; text(e.x, e.y - e.r * 2.4, L("отступает", "retreats"), [190, 220, 255]); return; }
    if (e.los && lunge(e, dt, C.dx, C.dy, d)) return; if (!e.los || e.blk > 0 || d < 110) return stepFoe(e, C.ux, C.uy, C.sp, dt);
    const [lx, ly] = lead(e, 0.55), n = Math.min(190, d * 0.5) * e.slot, [ux, uy] = heading(e, lx - C.dy / d * n, ly + C.dx / d * n); stepFoe(e, ux, uy, C.sp * 1.06, dt);
  },
  // стрелки держат дистанцию, предупреждают линией и бьют залпом вместе
  art(e, dt, C) {
    const p = GS.player, { d } = C;
    if (e.aim > 0) { e.aim -= dt; const lob = e.kind === "spitter" || e.kind === "magmaw"; if (!lob && e.aim > 0.22) { const [lx, ly] = lead(e, d / 620); e.aa = turnTo(e.aa, Math.atan2(ly - e.y, lx - e.x), 2.4 * dt); } if (e.aim <= 0) artFire(e, C); return; }
    keepRange(e, C, dt, 230, 380); e.atk -= dt; if (e.atk > 0 || d > 600 || !e.los || p.invis > 0 || GS.tac.aims >= GS.tac.maxAim) return;
    let i = 0; for (const q of GS.enemies) { if (q.dead || q.sleep || q.role !== "art" || q.aim > 0 || !q.los || (q !== e && (q.atk > 1.3 || dist2(q, e) > 460 * 460)) || GS.tac.aims >= GS.tac.maxAim) continue; q.aimMax = q.aim = 0.75 + i * 0.16; q.aa = Math.atan2(p.y - q.y, p.x - q.x); q.atk = 99; GS.tac.aims++; i++; } if (i) AUDIO.play("tele");
  },
  // щитоносец встаёт между героем и стрелком; каменный страж делит урон с соседями. Оба открыты после своей атаки
  guard(e, dt, C) {
    const p = GS.player, { d } = C, ta = Math.atan2(C.dy, C.dx); if (e.fa === undefined) e.fa = ta; if (e.openT > 0) { e.openT -= dt; return; }
    if (e.rootT > 0) { e.rootT -= dt; if (e.rootT <= 0) { e.openT = 1.7; if (e.kind === "shieldbearer") text(e.x, e.y - e.r * 2.4, L("щит опущен", "guard down"), [255, 224, 110]); } return; }
    e.fa = turnTo(e.fa, ta, (e.kind === "guardian" ? 1.6 : 2.1) * dt); e.sm = (e.sm ?? rnd(1.5, 3)) - dt;
    if (e.kind === "guardian") {
      e.lk = (e.lk || 0) - dt; if (e.lk <= 0) { e.lk = 0.4; e.links = GS.enemies.filter((q) => q !== e && !q.dead && !q.boss && q.role !== "guard" && q.role !== "totem" && !q.sleep && dist2(q, e) < 210 * 210).slice(0, 4); for (const q of e.links) q.ward = GS.time + 0.6; }
      if (e.sm <= 0 && d < 520 && e.los) { e.sm = rnd(4.2, 5.4) / HEAT.pace(); e.rootT = 1; e.links = null; for (let i = 1; i <= 9; i++) foeStrike(e.x + Math.cos(ta) * i * 60, e.y + Math.sin(ta) * i * 60, 40, 0.95, "light", [255, 226, 130], e.dmg); AUDIO.play("tele"); return; }
    } else if (e.sm <= 0 && d < 120) { e.sm = rnd(3.2, 4.4) / HEAT.pace(); e.rootT = 0.62; foeStrike(e.x + Math.cos(e.fa) * 58, e.y + Math.sin(e.fa) * 58, 76, 0.6, "rock", [190, 210, 255], e.dmg * 1.1); return; }
    e.gt2 = (e.gt2 || 0) - dt; if (e.gt2 <= 0 || (e.pro && e.pro.dead)) { e.gt2 = 0.8; let b = null, bd = 420 * 420; for (const q of GS.enemies) if (!q.dead && !q.sleep && BACK.has(q.role)) { const k = dist2(q, e); if (k < bd) { bd = k; b = q; } } e.pro = b; }
    if (e.pro && e.los && d > 140) { const l = heading(e.pro, p.x, p.y), [ux, uy, q] = heading(e, e.pro.x + l[0] * 78, e.pro.y + l[1] * 78); if (q > 10) stepFoe(e, ux, uy, C.sp, dt); } else if (d > e.r + 34) stepFoe(e, C.ux, C.uy, C.sp * 0.85, dt);
  },
  // ловчие делят комнату на опасные участки
  ctrl(e, dt, C) {
    const p = GS.player, { d } = C; e.sm = (e.sm ?? rnd(1.2, 3)) - dt;
    if (e.kind === "lasher") { if (d > 330 || !e.los) stepFoe(e, C.ux, C.uy, C.sp, dt); if (e.sm <= 0 && d < 420 && e.los) { e.sm = rnd(3, 4) / HEAT.pace(); const a = Math.atan2(C.dy, C.dx); for (let i = 1; i <= 7; i++) foeStrike(e.x + Math.cos(a) * i * 58, e.y + Math.sin(a) * i * 58, 36, 0.7 + i * 0.03, "spike", [120, 255, 150], e.dmg * 0.9, "slow", { pull: e }); } return; }
    if (e.kind === "sporeling") { keepRange(e, C, dt, 90, 210); if (e.sm <= 0 && d < 330 && e.los) { e.sm = rnd(4, 5.4) / HEAT.pace(); const [x, y] = lead(e, 0.5), dm = e.dmg * 0.7; foeStrike(x, y, 74, 0.9, "spore", [200, 255, 90], e.dmg * 0.7, "poison"); later(0.95, () => foePool(x, y, 72, 4, dm, [170, 220, 60], "poison")); } return; }
    keepRange(e, C, dt, 230, 370);
    if (e.sm <= 0 && d < 520 && e.los) { e.sm = rnd(3.6, 4.8) / HEAT.pace(); const [x, y] = lead(e, 0.6), a0 = rnd(0, 6.28); foeStrike(x, y, 62, 0.95, "darkspike", [200, 120, 255], e.dmg, "slow"); for (let i = 0; i < 3; i++) foeStrike(x + Math.cos(a0 + i * 2.094) * 118, y + Math.sin(a0 + i * 2.094) * 100, 46, 1.15, "darkspike", [200, 120, 255], e.dmg * 0.8, "slow"); AUDIO.play("tele"); }
  },
  // призыватель: ритуал виден и срывается уроном, оглушением или реакцией. Без хозяина призванные слабеют
  summ(e, dt, C) {
    if (e.chan) { chanTick(e, dt); return; } keepRange(e, C, dt, 300, 430); e.sm = (e.sm ?? rnd(1, 2.4)) - dt; e.kids = (e.kids || []).filter((q) => !q.dead);
    if (e.sm > 0 || C.d > 640 || !e.los || GS.enemies.length > 90) return; e.sm = rnd(5, 6.4) / HEAT.pace(); if (e.kids.length >= 4) return;
    const late = e.hp < e.maxhp * 0.5 && !e.called2; startChan(e, late ? L("Зов стража", "Call of the Guard") : L("Призыв", "Summoning"), 1.8, 1, () => {
      if (late) e.called2 = true; const ks = late ? ["shieldbearer", "imp"] : GS.floor.fi >= 6 ? ["cinder", "imp", "imp"] : ["imp", "imp", "imp"]; ks.forEach((kind, i) => { const a = i * 2.1 + rnd(0, 1), q = freeNear(e.x + Math.cos(a) * 62, e.y + Math.sin(a) * 50, 12); if (q) GS.spawnFx.push({ x: q[0], y: q[1], t: 0.35, kind, on: (s) => { s.owner = e; s.hunt = true; s.xp0 = true; e.kids.push(s); } }); });
    });
  },
  // лекарь прячется позади и лечит самого побитого; проклятие и смерть связь рвут
  supp(e, dt, C) {
    keepRange(e, C, dt, 280, 400); e.sm = (e.sm ?? 1.5) - dt; if (e.heal && (e.heal.dead || dist2(e.heal, e) > 320 * 320 || e.curseUntil > GS.time)) e.heal = null;
    if (e.heal) { e.heal.hp = Math.min(e.heal.maxhp, e.heal.hp + e.heal.maxhp * 0.09 * dt); if (e.heal.hp >= e.heal.maxhp) e.heal = null; } else if (e.sm <= 0) { e.sm = 1; let b = null, bk = 0.8; for (const q of GS.enemies) if (q !== e && !q.dead && !q.sleep && !q.boss && q.role !== "totem" && dist2(q, e) < 280 * 280 && q.hp / q.maxhp < bk) { bk = q.hp / q.maxhp; b = q; } e.heal = b; }
    e.atk -= dt; if (e.atk <= 0 && C.d < 520 && e.los) { e.atk = rnd(2.8, 3.8) / HEAT.pace(); foeShot(e.x, e.y - e.r, Math.atan2(C.dy, C.dx), { dmg: e.dmg, speed: 260, size: 8, col: [120, 200, 255] }, "slow"); }
  },
  totem(e, dt) { if (e.tt) e.tt(dt); },
};
function artFire(e, C) {
  const v = 330 * DIFF.speed(GS.floor.fi), two = e.champ || GS.floor.fi >= 6; e.atk = rnd(2.3, 3.4) / HEAT.pace(); e.aim = 0; const p = GS.player, S = (a, o, ail) => foeShot(e.x, e.y - e.r * 0.8, a, Object.assign({ dmg: e.dmg, speed: v, size: 8, col: [255, 120, 170] }, o), ail);
  if (e.kind === "spitter" || e.kind === "magmaw") { const lava = e.kind === "magmaw", n = lava ? 1 : two ? 3 : 2, [lx, ly] = lead(e, 0.7), dm = e.dmg * 0.6; for (let i = 0; i < n; i++) { const x = lx + (i ? rnd(-130, 130) : 0), y = ly + (i ? rnd(-100, 100) : 0), r = lava ? 82 : 56, col = lava ? [255, 120, 40] : [170, 230, 70]; foeStrike(x, y, r, 0.9 + i * 0.12, lava ? "meteor" : "spore", col, e.dmg, lava ? "burn" : "poison"); later(0.95 + i * 0.12, () => foePool(x, y, r * 0.85, 3, dm, col, lava ? "burn" : "poison")); } return; }
  if (e.kind === "frostling") { for (let i = -1; i <= 1; i++) S(e.aa + i * 0.16, { bs: "shard", col: [170, 230, 255] }, "slow"); return; }
  for (let i = 0; i < (two ? 3 : 2); i++) later(i * 0.13, () => !e.dead && S(e.aa, { speed: v * 1.25 }));
}

// ================================================================ состав логова: роли дополняют друг друга, чем глубже, тем хитрее
const FORMS = [["guard", "art", "hunt"], ["aggr", "ctrl", "aggr"], ["summ", "guard", "aggr"], ["supp", "aggr", "guard"], ["hunt", "hunt", "ctrl"], ["art", "art", "guard"], ["guard", "summ", "supp"]];
const ROLE_FROM = { guard: 0, hunt: 1, art: 2, ctrl: 3, supp: 3, summ: 4 };      // с какого этажа роль может прийти в гости из чужого мира
function formation(fi, pool, main) {
  const mix = [main, main, main]; if (fi === 0) return mix.concat(pick(pool), pick(pool)); const by = (r) => pool.filter((k) => roleOf(k) === r), F = pick(FORMS);
  for (const r of F) { let c = by(r); if (!c.length && fi >= (ROLE_FROM[r] ?? 0) && Math.random() < 0.35 + fi * 0.05) c = Object.keys(ROLE_OF).filter((k) => ROLE_OF[k] === r && r !== "totem"); mix.push(c.length ? pick(c) : pick(pool)); }
  return mix;
}
// больше трёх щитов или лекарей рядом превращают бой в тягомотину, поэтому у каждой роли свой предел
const ROLE_CAP = { guard: 0.18, supp: 0.08, summ: 0.08, ctrl: 0.25, art: 0.34 };
function trimRoles(list, main) { const n = {}; for (const s of list) { if (s.champ) continue; const r = roleOf(s.kind), cap = ROLE_CAP[r]; n[r] = (n[r] || 0) + 1; if (cap && n[r] > Math.max(1, Math.ceil(list.length * cap))) s.kind = roleOf(main) === "aggr" ? main : pick(["ghoul", "imp", "slime"]); } return list; }

// ================================================================ элита: у каждого свойства есть ответ
const AFFIX = {
  swift: ["Быстрый", "Swift", [120, 255, 230]], armored: ["Панцирный: бей в спину", "Armored: hit its back", [180, 200, 235]], volatile: ["Взрывной: отойди от трупа", "Volatile: leave the corpse", [255, 150, 60]], splitter: ["Делящийся", "Splitting", [140, 255, 120]],
  stormy: ["Грозовой", "Stormy", [255, 236, 110]], leecher: ["Целитель", "Mender", [255, 120, 200]], berserker: ["Берсерк", "Berserker", [255, 70, 70]], vampiric: ["Вампир: не давай касаться", "Vampiric: avoid its touch", [220, 40, 90]],
  elemental: ["Стихийный", "Elemental", [255, 255, 255]], phantom: ["Призрак: жди тело", "Phantom: wait for its body", [190, 200, 255]], commander: ["Командир: убей первым", "Commander: kill it first", [255, 208, 96]], adaptive: ["Приспособленец: меняй стихии", "Adaptive: switch elements", [150, 255, 220]],
};
const AFFIX_FROM = { swift: 0, volatile: 0, splitter: 0, armored: 1, leecher: 1, berserker: 1, vampiric: 2, stormy: 3, commander: 3, elemental: 3, phantom: 4, adaptive: 5 };
const AFFIX_BAD = ["swift+berserker", "swift+phantom", "armored+phantom", "armored+adaptive", "adaptive+elemental", "vampiric+leecher", "vampiric+swift", "armored+elemental", "volatile+splitter", "phantom+commander"];
const affixOk = (a, b) => !AFFIX_BAD.includes(a + "+" + b) && !AFFIX_BAD.includes(b + "+" + a);
function giveAffix(e, fi, keeper) {
  const n = Math.min(3, 1 + (keeper && fi >= 1 ? 1 : 0) + (fi >= 6 ? 1 : 0)); e.aff = [];
  for (const a of Object.keys(AFFIX).filter((k) => fi >= AFFIX_FROM[k]).sort(() => Math.random() - 0.5)) if (e.aff.length < n && e.aff.every((b) => affixOk(a, b))) e.aff.push(a);
  if (e.aff.includes("swift")) e.speed *= 1.35; if (e.aff.includes("elemental")) e.elf = pick(["fire", "water", "cold", "earth", "wind", "volt"]); if (keeper) { e.hp = e.maxhp = e.hp * 1.4; e.r *= 1.12; } e.fa = rnd(0, 6.28);
}
function affixTick(e, dt, d) {
  if (e.cmd > GS.time) e.lt = (e.lt || 0) - dt * 0.6; if (!e.aff || !e.aff.length) return; const p = GS.player, A = e.aff;
  if (A.includes("armored")) e.fa = turnTo(e.fa || 0, Math.atan2(p.y - e.y, p.x - e.x), 1.7 * dt);
  if (A.includes("phantom")) { e.gh = ((e.gh ?? rnd(0, 2)) + dt) % 4.4; e.ghost = e.gh > 3.1 ? 1 : 0; }
  if (A.includes("commander")) { e.cmT = (e.cmT || 0) - dt; if (e.cmT <= 0) { e.cmT = 0.4; for (const q of near(e, 240)) if (q !== e && !q.boss && !q.sleep) q.cmd = GS.time + 0.6; } }
  if (d > 640) return; e.aft = (e.aft ?? 2) - dt; if (e.aft > 0) return; e.aft = 3.2 / HEAT.pace();
  if (A.includes("stormy")) for (let i = 0; i < 3; i++) warnAt(p.x + p.dirx * 80 * i + rnd(-30, 30), p.y + p.diry * 80 * i + rnd(-30, 30), 50, 0.85 + i * 0.16, "lightning", [255, 236, 110], e.dmg * 0.8);
  if (A.includes("leecher")) { ring(e.x, e.y - 10, 210, [255, 120, 200], 0.5); for (const q of near(e, 210)) if (!q.boss && q !== e) q.hp = Math.min(q.maxhp, q.hp + q.maxhp * 0.14); }
  if (A.includes("elemental")) { const c = FAM_COL[e.elf], a0 = rnd(0, 6.28); for (let i = 0; i < 6; i++) foeShot(e.x, e.y - e.r, a0 + i * 1.047, { dmg: e.dmg * 0.7, speed: 210, size: 9, col: c }, { fire: "burn", cold: "slow", water: "slow" }[e.elf]); }
}
const affixSpeed = (e) => (e.cmd > GS.time ? 1.2 : 1) * (e.aff && e.aff.includes("berserker") && e.hp < e.maxhp * 0.5 ? 1.38 : 1);
function affixDeath(e) {
  if (e.kids) for (const q of e.kids) if (!q.dead) { q.hp = Math.min(q.hp, q.maxhp * 0.4); q.stun = Math.max(q.stun, 1); burst(q.x, q.y - 10, [200, 120, 255], 8, 160); }
  if (!e.aff) return; const x = e.x, y = e.y;
  if (e.aff.includes("commander")) { ring(x, y - 10, 260, [255, 208, 96], 0.7); for (const q of near(e, 280)) if (q !== e && !q.boss) { q.stun = Math.max(q.stun, 1.6); q.cmd = 0; } text(x, y - 60, L("Строй сломлен!", "The ranks break!"), [255, 208, 96], true); }
  if (e.aff.includes("volatile")) acting(e, () => { warnAt(x, y, 130, 0.95, "geyser", [255, 130, 50], e.dmg * 1.1); });
  if (e.aff.includes("splitter")) for (let i = 0; i < 3; i++) { const q = freeNear(x + rnd(-40, 40), y + rnd(-40, 40), 12); if (q) { const s = spawnEnemy(e.kind, q[0], q[1]); s.hp = s.maxhp = s.hp * 0.6; s.hunt = true; } }
}
// добыча с элиты: чем больше свойств, тем вероятнее артефакт
function eliteLoot(e) { if (!e.champ || !e.aff) return; const m = roomAt(e.x, e.y), n = e.aff.length; if (m && m.kind !== "boss" && n >= 2 && Math.random() < 0.07 * n) { const q = freeNear(e.x, e.y + 20, 26) || [e.x, e.y]; (m.pedestals = m.pedestals || []).push({ x: q[0], y: q[1], item: null }); } }

// ================================================================ отрисовка тактики
function drawTactics() {                                             // слой пола
  for (const e of GS.enemies) {
    if (e.dead || e.sleep || !inView(e.x, e.y, 620)) continue;
    if (e.aim > 0 && e.kind !== "spitter" && e.kind !== "magmaw") { const k = 1 - e.aim / e.aimMax, lock = e.aim < 0.22, X = Math.cos(e.aa), Y = Math.sin(e.aa), n = e.kind === "frostling" ? 1 : 0; for (let i = -n; i <= n; i++) { const x = Math.cos(e.aa + i * 0.16), y = Math.sin(e.aa + i * 0.16); ctx.strokeStyle = lock ? "rgba(255,245,245,.95)" : `rgba(255,80,110,${0.3 + 0.5 * k})`; ctx.lineWidth = lock ? 4 : 2; ctx.setLineDash(lock ? [] : [10, 8]); ctx.beginPath(); ctx.moveTo(e.x + x * e.r, e.y - e.r * 0.8 + y * e.r); ctx.lineTo(e.x + x * 620, e.y - e.r * 0.8 + y * 620); ctx.stroke(); } ctx.setLineDash([]); glow(ctx, e.x + X * e.r, e.y - e.r * 0.8 + Y * e.r, 26 * k + 8, [255, 90, 120], 0.8); }
    if (e.links) for (const q of e.links) if (!q.dead) lineGlow(e.x, e.y - e.r, q.x, q.y - q.r * 0.6, [255, 226, 130], 2.2, 0.55);
    if (e.heal) lineGlow(e.x, e.y - e.r, e.heal.x, e.heal.y - e.heal.r * 0.6, [120, 255, 190], 2.6, 0.6 + 0.3 * Math.sin(GS.t * 9));
    if (e.aff && e.aff.includes("commander")) { ctx.strokeStyle = `rgba(255,208,96,${0.35 + 0.15 * Math.sin(GS.t * 4)})`; ctx.lineWidth = 2; ctx.setLineDash([18, 12]); ctx.lineDashOffset = -GS.t * 30; ctx.beginPath(); ctx.ellipse(e.x, e.y, 240, 200, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
    if (e.chan) { const c = e.chan, k = c.t / c.max, R = e.r * (e.boss ? 2 : 2.6), col = e.boss ? bossFx(e.kind).c : [200, 120, 255]; sigil(e.x, e.y, R, col, 0.8, GS.t * 1.6); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(e.x, e.y, R * 1.12, R * 0.88, 0, -1.57, -1.57 + 6.283 * k); ctx.stroke(); }
  }
  drawBossGround();
}
function shieldArc(e, R, col, a) { ctx.save(); ctx.translate(e.x, e.y - e.r * 0.5); ctx.rotate(e.fa || 0); for (const [w, al] of [[12, 0.18], [6, 0.5], [2.5, 0.95]]) { ctx.strokeStyle = rgb(w < 3 ? [255, 255, 255] : col, al * a); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, R, -1.05, 1.05); ctx.stroke(); } ctx.restore(); }
const AFF_ICON = { berserker: "slash 0 0 8.5", vampiric: "fang 0 0 7.5", armored: "shield 0 0 8.5", volatile: "bomb 0 0 8", commander: "crown 0 0 8.5", phantom: "moon 0 0 8", adaptive: "loop 0 0 8", swift: "boot 0 0 7.5", splitter: "star4 0 0 8", stormy: "bolt 0 0 8.5", leecher: "heart 0 0 8", elemental: "star6 0 0 8.5" };
function drawRoleMarks(e) {
  if (shieldUp(e)) shieldArc(e, e.r + 22, [150, 190, 255], 1); else if (e.aff && e.aff.includes("armored")) shieldArc(e, e.r + 12, [180, 200, 235], 0.85);
  if (e.ward > GS.time) { ctx.strokeStyle = "rgba(255,226,130,.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y - e.r * 0.7, e.r * 1.25, e.r * 1.5, 0, 0, 6.283); ctx.stroke(); }
  if (e.expT > GS.time || e.openT > 0) { const q = 0.5 + 0.5 * Math.sin(GS.t * 12); glow(ctx, e.x, e.y - e.r * 0.8, e.r * 1.9, [255, 224, 110], 0.35 + 0.3 * q); if (!e.boss) txt("◎", e.x, e.y - e.r * 0.8, e.r * 1.1, `rgba(255,236,150,${0.5 + 0.4 * q})`, "center"); }
  if (e.aff && e.aff.length) e.aff.forEach((a, i) => { const x = e.x + (i - (e.aff.length - 1) / 2) * 24, y = e.y - e.r * 2.9 - 14, col = a === "elemental" ? FAM_COL[e.elf] : AFFIX[a][2]; if (a === "elemental") famIcon(e.elf, x, y, 10); else neonIcon(ctx, "aff" + a, "a " + AFF_ICON[a], col, [255, 255, 255], "item", x, y, 10); if (a === "adaptive" && e.ad && e.ad.n > 1) famIcon(e.ad.f, x, y - 20, 7); });
  if (e.chan && !e.boss) { const w = 54, x = e.x - w / 2, y = e.y - e.r * 3.6; ctx.fillStyle = "rgba(4,8,20,.85)"; ctx.fillRect(x - 1, y - 1, w + 2, 7); ctx.fillStyle = "#c88aff"; ctx.fillRect(x, y, w * e.chan.t / e.chan.max, 5); txt(e.chan.name, e.x, y - 9, 12, "#e8d0ff", "center"); }
  else if (e.role === "summ" && !e.sleep) txt("▼", e.x, e.y - e.r * 3.1 + Math.sin(GS.t * 5) * 3, 15, "#d79aff", "center");
  if (e.fuse > 0) glow(ctx, e.x, e.y - e.r, e.r * 2.4, [255, 90, 40], 0.5 + 0.5 * Math.sin(GS.t * 40));
}
// недуги рядом с героем
function drawAil() { const p = GS.player, a = p.ail; if (!a) return; let i = 0; for (const [k, f] of [["slow", "cold"], ["burn", "fire"], ["poison", "life"]]) if (a[k] > 0) { famIcon(f, p.x - 30, p.y - 60 + i * 20, 8); i++; } if (i && !GS.ailHint && GS.time > 3) { GS.ailHint = 1; GS.banner = GS.banner || { title: "", sub: L("Рывок снимает огонь, яд и замедление", "Dashing removes fire, poison and slow"), t: 2.6 }; } }
