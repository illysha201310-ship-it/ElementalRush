// Боссы 3.0: три фазы, меняющаяся арена, у каждого своё правило, своя слабость и своё окно для удара.
"use strict";
const PH_AT = [1, 0.67, 0.34];
const enraged = (e) => (e.ph || 0) >= 2;
const bossRoom = () => GS.floor.boss;
const inRoom = (m, k = 0.4) => { for (let i = 0; i < 20; i++) { const x = m.cx + rnd(-k, k) * m.w, y = m.cy + rnd(-k, k) * m.h; if (walkable(x, y, 24)) return [x, y]; } return [m.cx, m.cy]; };
// опора: неподвижная цель, которую надо разрушить
function totem(e, x, y, hpk, o = {}) {
  const q = freeNear(x, y, 22) || [x, y], t = spawnEnemy("totem", q[0], q[1]); t.hp = t.maxhp = Math.max(20, e.maxhp * hpk); Object.assign(t, { role: "totem", dmg: 0, speed: 0, r: 22, boss0: e, fam: "life", col: bossFx(e.kind).c }, o); burst(t.x, t.y - 20, t.col, 18, 240); return t;
}
const totems = (e, tag) => GS.enemies.filter((q) => !q.dead && q.boss0 === e && (!tag || q.tag === tag));
const areaHaz = (e, x, y, w, h, warm, dur, dmg, col, ail) => GS.haz.push({ type: "area", x, y, w, h, t: 0, warm, dur: warm + dur, dmg, col, src: e, ail });
const halfHaz = (e, m, side, warm, dur, dmg, col, ail, k = 0.5) => { const w = m.w * k, h = m.h * k; if (side === 0) areaHaz(e, m.x, m.y, w, m.h, warm, dur, dmg, col, ail); else if (side === 1) areaHaz(e, m.x + m.w - w, m.y, w, m.h, warm, dur, dmg, col, ail); else if (side === 2) areaHaz(e, m.x, m.y, m.w, h, warm, dur, dmg, col, ail); else areaHaz(e, m.x, m.y + m.h - h, m.w, h, warm, dur, dmg, col, ail); };
const ringHaz = (e, m, r, r2, dmg, col, dur = 1e6) => GS.haz.push({ type: "outside", x: m.cx, y: m.cy, r, r2, sp: 14, t: 0, warm: 2.2, dur, dmg, col, src: e });
const healBoss = (e, k) => { const top = PH_AT[e.ph || 0]; e.hp = Math.min(e.maxhp * top, e.hp + e.maxhp * k); };
const every = (e, k, dt, t, first) => { const T = (e.tm = e.tm || {}); T[k] = (T[k] ?? first ?? t) - dt; if (T[k] > 0) return false; T[k] = t / Math.min(1.3, HEAT.pace()); return true; };

// name — имена фаз, hint — как победить, sets — приёмы по фазам, enter — вход в фазу, tick — своё правило (true: занят)
const BOSSES = {
  // Корни кормят дерево: руби сердца корней, огнём быстрее
  treant: {
    name: [["Дремлющий корень", "Dormant Root"], ["Сердца корней", "Root Hearts"], ["Терновый круг", "Circle of Thorns"]], hint: ["Огонь жжёт сильнее, после коронного удара он открыт", "Fire burns harder; it is exposed after its big attack", "Сердца корней лечат его: разбей их", "Root hearts heal it: break them", "Терновник сжимается: держись середины", "The thorns close in: stay near the middle"],
    sets: [["fan", "roots"], ["ring", "roots", "summon"], ["roots", "ring", "fan", "summon"]],
    enter(e, m, ph) { BOSSES.treant.grow(e, m, ph === 1 ? 3 : 2); if (ph === 2) ringHaz(e, m, 470, 330, e.dmg * 0.5, [120, 255, 120]); },
    grow(e, m, n) { const a0 = rnd(0, 6); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; totem(e, m.cx + Math.cos(a) * 250, m.cy + Math.sin(a) * 190, 0.032, { tag: "root", fam: "life", glyph: "a heart 0 0 8.6;w vine 0 0 5" }); } },
    tick(e, dt, m, ph) { const n = totems(e, "root").length; if (n) healBoss(e, 0.0045 * n * dt); if (ph && every(e, "grow", dt, 20) && !n) BOSSES.treant.grow(e, m, 2); },
  },
  // Каменная броня: ломается тяжёлыми ударами или когда он сам влетит в колонну
  colossus: {
    name: [["Каменная броня", "Stone Armor"], ["Падающие столпы", "Falling Pillars"], ["Обвал", "Cave-in"]], hint: ["Броня держит удар: сбей её тяжёлыми атаками, оглушением или ветром", "Armor soaks hits: break it with heavy hits, stuns or wind", "Замани его бросок в колонну: броня расколется", "Lure its charge into a pillar to crack the armor", "Своды рушатся, броня растёт быстрее", "The vault collapses and armor regrows faster"],
    sets: [["charge", "ring"], ["charge", "rain", "quake"], ["charge", "quake", "rain", "ring"]],
    enter(e, m, ph) { if (ph === 1) for (const [a, b] of [[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]]) { const x = m.cx + a * m.w, y = m.cy + b * m.h; foeStrike(x, y, 60, 1.2, "rock", [190, 170, 255], e.dmg); later(1.25, () => { if (e.dead || dist2({ x, y }, GS.player) < 50 * 50 || dist2({ x, y }, e) < (e.r + 30) ** 2) return; m.obst = m.obst || []; m.obst.push({ type: "pillar", x, y, r: 28, boss: true }); GS.shake = 9; }); } },
    tick(e, dt, m, ph) {
      e.plate = e.plate ?? 1; if (e.plate <= 0) { e.regr = (e.regr ?? 9) - dt * (ph === 2 ? 1.35 : 1); if (e.regr <= 0) { e.plate = 1; e.regr = 9; text(e.x, e.y - e.r * 2, L("броня снова цела", "armor restored"), [190, 170, 255], true); } }
      if (Math.abs(e.kx) + Math.abs(e.ky) > 500) { const o = (m.obst || []).find((q) => q.type === "pillar" && dist2(q, { x: e.x + e.kx * 0.05, y: e.y + e.ky * 0.05 }) < (q.r + e.r * 0.9) ** 2); if (o) { m.obst = m.obst.filter((q) => q !== o); e.kx = e.ky = 0; burst(o.x, o.y - 20, [190, 170, 255], 40, 360); GS.shake = 14; AUDIO.play("shatter"); BOSSES.colossus.crack(e, 5); e.stun = 1.6; } }
      if (ph === 2 && every(e, "fall", dt, 4.6)) HAZ.caves(m, GS.player);
    },
    crack(e, t) { e.plate = 0; e.regr = 9; expose(e, t); AUDIO.play("shatter"); },
    onHit(e, dmg, o, f) { if (!(e.plate > 0)) return; e.plate -= dmg / (e.maxhp * 0.075) + (o.stun >= 0.4 || o.knock >= 160 ? 0.07 : 0) + (f === "wind" || o.rx ? 0.03 : 0); if (e.plate <= 0) BOSSES.colossus.crack(e, 3.4); },
    guard: (e) => (e.plate > 0 ? 0.6 : 1), bar: (e) => (e.plate > 0 ? [L("Броня", "Armor"), e.plate, [190, 170, 255]] : null),
  },
  // Души тянутся к Хель: перехвати их телом
  sporequeen: {
    name: [["Зов мёртвых", "Call of the Dead"], ["Полумёртвая", "Half-Dead"], ["Царство Хель", "Realm of Hel"]], hint: ["Лови голубые души: дошедшие до неё лечат, пойманные лечат тебя", "Catch the blue souls: they heal her if they arrive, you if caught", "Половина зала гниёт: переходи вовремя", "Half of the hall rots: cross in time", "Души идут потоком, гниль ходит кругом", "Souls stream in, rot circles the hall"],
    sets: [["fan", "pools"], ["spiral", "pools", "summon"], ["spiral", "fan", "summon", "pools"]],
    tick(e, dt, m, ph) {
      if (every(e, "soul", dt, ph === 2 ? 4.6 : 6.5, 3)) for (let i = 0; i < 3 + (ph === 2 ? 1 : 0); i++) { const a = rnd(0, 6.28); (e.souls = e.souls || []).push({ x: m.cx + Math.cos(a) * m.w * 0.42, y: m.cy + Math.sin(a) * m.h * 0.42, s: rnd(0, 6) }); }
      if (ph && every(e, "rot", dt, ph === 2 ? 7.5 : 9.5, 1.5)) { e.sd = ((e.sd ?? -1) + 1) % 4; halfHaz(e, m, ph === 2 ? [0, 2, 1, 3][e.sd] : e.sd % 2, 2.6, 2.6, e.dmg * 0.34, [200, 90, 230], "poison"); }
      const p = GS.player; for (const s of e.souls || []) { const [ux, uy, d] = heading(s, e.x, e.y); s.x += ux * (78 + ph * 14) * dt; s.y += uy * (78 + ph * 14) * dt + Math.sin(GS.t * 4 + s.s) * 0.4; if (dist2(s, p) < 34 * 34) { s.dead = true; leech(3); p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.015); addUlt(5); AUDIO.play("gem"); burst(s.x, s.y - 10, [150, 230, 255], 10, 180); } else if (d < e.r + 8) { s.dead = true; healBoss(e, 0.012); burst(e.x, e.y - 30, [230, 120, 255], 12, 200); } } if (e.souls) e.souls = e.souls.filter((s) => !s.dead);
    },
  },
  // Дуэль: в стойке она отражает удары, после стойки открыта
  reaper: {
    name: [["Вызов", "The Challenge"], ["Танец клинков", "Dance of Blades"], ["Круг дуэли", "Duel Circle"]], hint: ["Синяя стойка отражает удары: остановись, потом бей", "The blue stance reflects blows: hold, then strike", "Клинки кружат по залу: иди вместе с ними", "Blades circle the hall: move with them", "Круг сжимается, стойка короче, окно тоже", "The circle closes in; stance and opening get shorter"],
    sets: [["charge", "fan"], ["charge", "cross", "fan"], ["charge", "spiral", "cross", "fan"]],
    enter(e, m, ph) { if (ph === 2) ringHaz(e, m, 460, 310, e.dmg * 0.55, [220, 160, 255]); },
    tick(e, dt, m, ph) {
      if (ph === 1 && every(e, "blades", dt, 13, 2)) GS.haz.push({ type: "rot", x: m.cx, y: m.cy, src0: e, a: rnd(0, 6), w: Math.random() < 0.5 ? 0.5 : -0.5, n: 2, len: 420, r0: 60, t: 0, warm: 1.4, dur: 7, dmg: e.dmg * 0.45, col: [220, 160, 255] });
      if (e.stance > 0) { e.stance -= dt; if (e.stance <= 0) expose(e, ph === 2 ? 2 : 2.8); return true; }
      if (every(e, "st", dt, ph === 2 ? 8 : 10, 6)) { e.stance = ph === 2 ? 1.4 : 1.9; AUDIO.play("tele"); text(e.x, e.y - e.r * 2.2, L("Стойка!", "Stance!"), [120, 190, 255], true); return true; }
    },
    guard: (e) => (e.stance > 0 ? 0.1 : 1),
    onHit(e, dmg, o) { if (!(e.stance > 0) || o.zone || o.rx || e.ct > GS.time) return; e.ct = GS.time + 0.4; const p = GS.player; foeShot(e.x, e.y - e.r * 0.6, Math.atan2(p.y - e.y, p.x - e.x) + rnd(-0.2, 0.2), { dmg: e.dmg * 0.5, speed: 380, size: 10, col: [150, 200, 255], bs: "boss" }); },
  },
  // Горящая земля расползается, он вдыхает её. Рывок сквозь огонь тушит
  ashphoenix: {
    name: [["Тлеющий великан", "Smouldering Giant"], ["Вдох пламени", "Breath of Flame"], ["Рагнарёк", "Ragnarok"]], hint: ["Рывок сквозь горящую лужу тушит её", "Dashing through a burning pool puts it out", "Перед вдохом туши огонь: он лечит великана. После вдоха бей", "Quench the fires before he inhales: they heal him. Strike after", "Края зала горят, огонь множится", "The rim burns and the fires multiply"],
    sets: [["pools", "ring"], ["pools", "charge", "rain"], ["pools", "rain", "charge", "ring"]],
    enter(e, m, ph) { if (ph === 2) ringHaz(e, m, 480, 370, e.dmg * 0.5, [255, 110, 40]); },
    fires: () => GS.zones.filter((z) => z.enemy && z.kind === "pool"),
    tick(e, dt, m, ph) {
      const p = GS.player, Z = BOSSES.ashphoenix.fires(); for (const z of Z) if (!z.fire) { z.fire = true; z.dur = Math.max(z.dur, 9); z.ail = "burn"; }
      if (p.dashT > 0) for (const z of Z) if (dist2(z, p) < (z.r + 14) ** 2) { z.t = z.dur; ring(z.x, z.y, z.r, [220, 240, 255], 0.4); burst(z.x, z.y, [220, 235, 250], 12, 160); addUlt(2); }
      if (Z.length && Z.length < 7 + ph * 2 && every(e, "spread", dt, 3.4 - ph * 0.5)) { const z = pick(Z), a = rnd(0, 6.28), x = z.x + Math.cos(a) * 104, y = z.y + Math.sin(a) * 92; if (roomAt(x, y) === m && dist2({ x, y }, p) > 70 * 70) { foeStrike(x, y, 58, 0.8, "geyser", [255, 130, 50], e.dmg * 0.7, "burn"); later(0.85, () => !e.dead && foePool(x, y, 60, 8, e.dmg * 0.45, [255, 100, 40], "burn")); } }
      if (ph && !e.chan && every(e, "inh", dt, ph === 2 ? 12 : 14, 8)) startChan(e, L("Вдох пламени", "Breath of Flame"), 2.6, 3, () => { const F = BOSSES.ashphoenix.fires(); healBoss(e, 0.012 * F.length); for (const z of F) { z.t = z.dur; GS.beams.push({ x1: z.x, y1: z.y, x2: e.x, y2: e.y - 30, col: [255, 130, 50], life: 0.4, fam: "fire" }); } if (F.length >= 3) shockwave(e.x, e.y, [255, 130, 50], e.dmg * 0.7, 270); expose(e, 3); });
    },
  },
  // Абсолютный ноль: спрячься у ледяной глыбы или сорви чтение реакциями и огнём
  frostwyrm: {
    name: [["Иней", "Hoarfrost"], ["Ледяные валы", "Ice Ramparts"], ["Вечная зима", "Endless Winter"]], hint: ["Огонь по нему больнее всего", "Fire hurts it the most", "«Абсолютный ноль»: встань вплотную к ледяной глыбе или сорви реакциями", "“Absolute Zero”: hug an ice rampart or break it with reactions", "Пол промерзает по частям, глыб меньше", "The floor freezes in parts and ramparts are fewer"],
    sets: [["roots", "ring"], ["spiral", "roots", "rain"], ["spiral", "rain", "roots", "ring"]],
    wall(e, m, n) { const a0 = rnd(0, 6); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; totem(e, m.cx + Math.cos(a) * 230, m.cy + Math.sin(a) * 175, 0.05, { tag: "ice", fam: "cold", r: 30, glyph: "a gem 0 0 9;w snow 0 0 4" }); } },
    enter(e, m, ph) { BOSSES.frostwyrm.wall(e, m, 3); e.tm = e.tm || {}; e.tm.zero = 7; },
    tick(e, dt, m, ph) {
      if (ph === 2 && every(e, "floor", dt, 8.5, 3)) { e.sd = ((e.sd ?? -1) + 1) % 4; halfHaz(e, m, [0, 3, 1, 2][e.sd], 1.6, 3.4, e.dmg * 0.4, [150, 220, 255], "slow"); }
      if (ph && !e.chan && every(e, "zero", dt, ph === 2 ? 14 : 16)) { if (!totems(e, "ice").length) BOSSES.frostwyrm.wall(e, m, ph === 2 ? 2 : 3); startChan(e, L("Абсолютный ноль", "Absolute Zero"), 3.4, 4, () => { const p = GS.player, safe = totems(e, "ice").some((q) => dist2(q, p) < 98 * 98); nova(m.cx, m.cy, 620, "cold", 0, { vis: true, t: 0.7 }); GS.flash = 0.4; GS.shake = 12; AUDIO.play("rxcold"); if (!safe) { hurtPlayer(e.dmg * 1.3, e, "haz"); afflict("slow", 2.4); } else text(p.x, p.y - 80, L("укрыт льдом", "sheltered"), [170, 230, 255], true); for (const q of totems(e, "ice")) { q.hp = 0; killEnemy(q); } expose(e, 2.4); }, { zero: true, el: "fire" }); }
    },
  },
  // Волк на цепи: сперва якоря, потом заставь его врезаться
  spiderqueen: {
    name: [["На цепи", "Chained"], ["Цепь порвана", "Unchained"], ["Гроза", "Thunderstorm"]], hint: ["Якоря цепи питают его щит: сломай их. Дальше цепи он не достанет", "The chain anchors feed his shield: break them. He cannot reach past his chain", "Уйди с линии броска у края: врежется и откроется", "Sidestep his charge near the edge: he crashes and opens up", "Молнии бьют по следу: не стой и не беги прямо", "Lightning follows your trail: keep turning"],
    sets: [["fan", "ring"], ["charge", "fan", "charge"], ["charge", "charge", "summon", "fan"]],
    start(e, m) { for (let i = 0; i < 3; i++) { const a = -1.57 + i * 2.094; totem(e, m.cx + Math.cos(a) * 250, m.cy + Math.sin(a) * 190, 0.035, { tag: "anchor", fam: "volt", glyph: "a chain 0 0 9;w bolt 0 0 4" }); } },
    enter(e, m, ph) { for (const t of totems(e, "anchor")) { t.hp = 0; killEnemy(t); } },
    tick(e, dt, m, ph) {
      if (ph === 0) { const d = Math.hypot(e.x - m.cx, e.y - m.cy); if (d > 250) { e.x = m.cx + (e.x - m.cx) / d * 250; e.y = m.cy + (e.y - m.cy) / d * 250; } }
      const v = Math.hypot(e.kx, e.ky); if (v > 520) e.rush = 0.3; else if (e.rush > 0) e.rush -= dt; if (ph && v > 420 && !walkable(e.x + e.kx * 0.05, e.y + e.ky * 0.05, e.r * 0.6)) { e.kx = e.ky = 0; e.stun = 1.3; GS.shake = 12; AUDIO.play("boom"); expose(e, 3); }
      if (ph === 2 && every(e, "storm", dt, 2.6, 1.5)) { const p = GS.player; for (let i = 0; i < 3; i++) foeStrike(p.x + p.dirx * 95 * i, p.y + p.diry * 95 * i, 52, 0.85 + i * 0.16, "lightning", [255, 236, 110], e.dmg * 0.7); }
    },
    guard: (e) => (totems(e, "anchor").length ? 0.5 : 1), bar: (e) => { const n = totems(e, "anchor").length; return n ? [L("Якоря цепи", "Chain anchors"), n / 3, [255, 236, 120]] : null; },
  },
  // Обманщик: копии взрываются, настоящий отбрасывает тень
  lich: {
    name: [["Маски", "Masks"], ["Зал отражений", "Hall of Reflections"], ["Вор стихий", "Thief of Elements"]], hint: ["Он меняется местами: следи за вспышкой", "He swaps places: watch for the flash", "Настоящий отбрасывает тень и носит корону. Копии взрываются", "The real one casts a shadow and wears a crown. Copies explode", "Он украл твою главную стихию: бей другой", "He stole your main element: use another"],
    sets: [["blink", "fan"], ["blink", "spiral", "fan"], ["blink", "spiral", "summon", "fan"]],
    split(e, m) { const spots = [0, 1, 2].map(() => inRoom(m, 0.34)); bossPattern(e, "blink", false, 0, 0, 0); for (const [x, y] of spots) { const t = totem(e, x, y, 0.012, { tag: "copy", fam: "dark", r: e.r, copy: true, kind0: "lich" }); t.onDie = () => acting(e, () => { for (let i = 0; i < 8; i++) foeShot(t.x, t.y - 20, i * 0.785, { dmg: e.dmg * 0.5, speed: 220, size: 9, col: [120, 255, 200], bs: "boss" }); }); } },
    enter(e, m, ph) { BOSSES.lich.split(e, m); if (ph === 2) BOSSES.lich.steal(e); },
    steal(e) { const c = {}; for (const a of GS.abilities) c[a.fam] = (c[a.fam] || 0) + a.lvl; const w = curWep(); if (w) c[FAM[WEAPONS[w.k].el]] = (c[FAM[WEAPONS[w.k].el]] || 0) + 2; const f = Object.keys(c).sort((a, b) => c[b] - c[a]); const n = f.find((q) => q !== e.stole) || f[0]; if (!n || f.length < 2) return; e.stole = n; text(e.x, e.y - e.r * 2.4, L("Украдена стихия", "Element stolen"), FAM_COL[n], true); },
    tick(e, dt, m, ph) { const n = totems(e, "copy").length; if (ph && !n && every(e, "split", dt, 13)) BOSSES.lich.split(e, m); if (ph === 2 && every(e, "steal", dt, 14)) BOSSES.lich.steal(e); if (n) for (const t of totems(e, "copy")) if (every(t, "s", dt, 3.4, rnd(1, 3))) { const p = GS.player; foeShot(t.x, t.y - 20, Math.atan2(p.y - t.y, p.x - t.x), { dmg: e.dmg * 0.45, speed: 260, size: 9, col: [120, 255, 200], bs: "boss" }); } },
    guard: (e, f) => (totems(e, "copy").length ? 0.6 : 1) * (e.stole && f === e.stole ? 0.55 : 1), bar: (e) => (e.stole ? [L("Украдена стихия", "Stolen element"), 1, FAM_COL[e.stole], e.stole] : null),
  },
  // Прилив заливает часть зала, потом ядро раскрывается
  kraken: {
    name: [["Прилив", "The Tide"], ["Щупальца", "Tentacles"], ["Бездонная пасть", "Bottomless Maw"]], hint: ["Вода заливает часть зала. После отлива ядро открыто", "Water floods part of the hall. The core opens when it ebbs", "Щупальца бьют по площади: руби их", "Tentacles slam the ground: cut them down", "Сухой остаётся только полоса", "Only a strip stays dry"],
    sets: [["fan", "roots"], ["spiral", "roots", "quake"], ["spiral", "quake", "pools", "roots"]],
    enter(e, m, ph) { BOSSES.kraken.arms(e, m, 3); },
    arms(e, m, n) { for (let i = 0; i < n; i++) { const [x, y] = inRoom(m, 0.36); const t = totem(e, x, y, 0.03, { tag: "arm", fam: "water", glyph: "a vine 0 0 9.4;w disc 0 -4 2" }); t.tt = (dt) => { if (every(t, "slam", dt, 3.6, rnd(1, 3))) { const p = GS.player; if (dist2(t, p) < 340 * 340) foeStrike(p.x + rnd(-20, 20), p.y + rnd(-20, 20), 74, 1, "geyser", [70, 240, 230], e.dmg * 0.8, "slow"); } }; } },
    tick(e, dt, m, ph) {
      if (every(e, "tide", dt, ph === 2 ? 9.5 : 10.5, 5)) { e.sd = ((e.sd ?? rndi(0, 3)) + 1) % 4; const D = e.dmg * 0.5, c = [60, 200, 240]; if (ph === 2) { const ax = e.sd % 2 ? 2 : 0, g = rnd(0.18, 0.5); if (ax === 0) { areaHaz(e, m.x, m.y, m.w * g, m.h, 1.9, 3.4, D, c, "slow"); areaHaz(e, m.x + m.w * (g + 0.3), m.y, m.w * (0.7 - g), m.h, 1.9, 3.4, D, c, "slow"); } else { areaHaz(e, m.x, m.y, m.w, m.h * g, 1.9, 3.4, D, c, "slow"); areaHaz(e, m.x, m.y + m.h * (g + 0.34), m.w, m.h * (0.66 - g), 1.9, 3.4, D, c, "slow"); } } else halfHaz(e, m, e.sd, 1.8, 3, D, c, "slow", 0.55); later(5.2, () => expose(e, 3.6)); }
      if (ph && !totems(e, "arm").length && every(e, "arms", dt, 13)) BOSSES.kraken.arms(e, m, ph === 2 ? 3 : 2);
    },
    guard: (e) => (e.expT > GS.time ? 1 : 0.8),
  },
  // Имир меняет облик стихий: бей тем, что против нынешнего
  ymir: {
    name: [["Четыре облика", "Four Aspects"], ["Столпы мира", "Pillars of the World"], ["Сердце стихий", "Heart of the Elements"]], hint: ["Смотри на его цвет: свою стихию он терпит, противоположной боится", "Watch his color: he shrugs off his own element and fears its opposite", "Каждый разбитый столп раскрывает его", "Every broken pillar exposes him", "Все правила разом: круг, облики и ритуал", "Every rule at once: the circle, the aspects and the ritual"],
    sets: [["ring", "fan", "roots"], ["cross", "rain", "charge", "pools"], ["spiral", "cross", "rain", "charge", "summon"]],
    start(e) { e.asp = "fire"; },
    enter(e, m, ph) { if (ph === 1) ["fire", "water", "earth", "wind"].forEach((f, i) => { const a = 0.78 + i * 1.571, t = totem(e, m.cx + Math.cos(a) * 270, m.cy + Math.sin(a) * 200, 0.034, { tag: "pil", fam: f, col: FAM_COL[f], fi: f }); t.onDie = () => expose(e, 2.6); }); else ringHaz(e, m, 500, 360, e.dmg * 0.55, [255, 226, 180]); },
    tick(e, dt, m, ph) {
      if (every(e, "asp", dt, ph === 2 ? 7 : 9)) { const A = ["fire", "cold", "earth", "volt", "water", "wind"]; e.asp = A[(A.indexOf(e.asp) + 1) % A.length]; ring(e.x, e.y - 30, 170, FAM_COL[e.asp], 0.6); AUDIO.play("tele"); }
      if (ph === 2 && !e.chan && every(e, "rit", dt, 17, 8)) startChan(e, L("Крик мира", "Scream of the World"), 3.6, 5, () => { for (let k = 0; k < 3; k++) later(k * 0.8, () => !e.dead && shockwave(e.x, e.y, FAM_COL[e.asp], e.dmg * 0.7, 290)); expose(e, 3); });
    },
    guard: (e, f) => (f && f === e.asp ? 0.45 : 1), weak: (e, f) => (f && WEAK[e.asp || "fire"].includes(f) ? 1.55 : 1), bar: (e) => [L("Облик", "Aspect"), 1, FAM_COL[e.asp || "fire"], e.asp || "fire"],
  },
};
const bossKit = (e) => BOSSES[e.kind] || BOSSES.treant;
function bossGuard(e, f, o) { const B = bossKit(e); return (B.guard ? B.guard(e, f, o) : 1) * (B.weak ? B.weak(e, f) : 1); }
// удар по боссу: его правило, срыв ритуала, порог фазы
function bossHit(e, dmg, o) {
  const f = hitFam(o), B = bossKit(e); if (B.onHit) acting(e, () => B.onHit(e, dmg, o, f)); if (e.chan) chanHit(e, dmg / (e.maxhp * 0.03) * (e.chan.el && f === e.chan.el ? 2 : 1)); bossGate(e);
}
function bossGate(e) {
  const ph = e.ph || 0; if (ph >= 2 || e.hp > e.maxhp * PH_AT[ph + 1]) return; e.hp = e.maxhp * PH_AT[ph + 1]; e.ph = ph + 1; e.shiftT = 1.6; e.chan = null; e.tele = null; e.stance = 0; e.stun = 0; e.expT = 0; e.kx = e.ky = 0; e.atk = 1.2; e.pattern = -1; e.tm = {}; e.casts = 0;
  GS.projs = GS.projs.filter((q) => q.friendly); GS.strikes = GS.strikes.filter((s) => !s.enemy); GS.haz = GS.haz.filter((h) => h.type === "outside"); GS.zones = GS.zones.filter((z) => !z.enemy); for (const t of totems(e)) if (t.tag === "copy") t.dead = true;
  const B = bossKit(e), n = B.name[e.ph], c = bossFx(e.kind).c; GS.shake = 15; GS.flash = 0.45; GS.hitstop = 0.16; AUDIO.play("phase"); burst(e.x, e.y - 30, c, 60, 460); ring(e.x, e.y - 20, 300, c, 0.8); GS.banner = { title: L("Фаза ", "Phase ") + (e.ph + 1) + " · " + L(n[0], n[1]), sub: L(B.hint[e.ph * 2], B.hint[e.ph * 2 + 1]), t: 3.4 };
  GS.gems.push({ x: e.x + rnd(-60, 60), y: e.y + 50, heart: true, t: 0 }); GS.phLog = (GS.phLog || []).concat([[GS.floor.fi, e.ph, Math.round(GS.time)]]); acting(e, () => B.enter && B.enter(e, bossRoom(), e.ph));
}
function bossTick(e, dt, dx, dy, d) {
  const B = bossKit(e), m = bossRoom(), ph = e.ph || 0; if (!e.begun) { e.begun = true; if (B.start) B.start(e, m); const n = B.name[0]; GS.banner = { title: L(n[0], n[1]), sub: L(B.hint[0], B.hint[1]), t: 3.2 }; }
  if (e.shiftT > 0) { e.shiftT -= dt; if (d < 190 && GS.player.dashT <= 0) moveIn(GS.player, GS.player.x + dx / d * 260 * dt, GS.player.y + dy / d * 260 * dt, GS.player.r); return; }
  if (B.tick(e, dt, m, ph, dx, dy, d)) return; if (e.chan) { chanTick(e, dt); return; } if (e.stun > 0 || bossCharge(e, dt)) return;
  const sp = e.speed * e.slow * (e.expT > GS.time ? 0.35 : 1); if (d > e.r * 0.8) moveIn(e, e.x + dx / d * sp * 0.75 * dt, e.y + dy / d * sp * 0.75 * dt, e.r * 0.6);
  e.atk -= dt; if (e.expT > GS.time) e.atk = Math.max(e.atk, 0.35);
  if (e.atk <= 0) {
    const S = B.sets[ph], pace = 1 + (HEAT.pace() - 1) * Math.min(1, GS.floor.fi / 5); e.casts = (e.casts || 0) + 1; e.atk = [2.7, 2.35, 2.1][ph] / pace;
    if (e.casts % 4 === 0) { bossUlt(e, ph === 2); e.atk += 1.5; later(1.3, () => expose(e, 1.8)); }
    else { e.pattern = (e.pattern + 1) % S.length; bossPattern(e, S[e.pattern], ph === 2, dx, dy, d); if (ph === 2 && e.casts % 2 === 0) { const s2 = S[(e.pattern + 2) % S.length]; if (s2 !== "charge" && s2 !== "blink") later(0.8, () => { if (!e.dead && !(e.shiftT > 0)) { const p = GS.player; bossPattern(e, s2, false, p.x - e.x, p.y - e.y, 1); } }); } }
  }
  if (d < e.r * 0.85 + GS.player.r) hurtPlayer(e.dmg * 0.8, e, "touch");
}
// новые виды опасностей арены: залитый участок и сжимающийся круг. true — герой внутри
function arenaHaz(h, dt, p) {
  if (h.type === "area") return p.x > h.x && p.x < h.x + h.w && p.y > h.y && p.y < h.y + h.h;
  if (h.r > h.r2) h.r -= h.sp * dt; return Math.hypot(p.x - h.x, (p.y - h.y) * 1.22) > h.r;
}

// ================================================================ отрисовка
function drawArenaHaz(h) {
  const live = h.t >= h.warm, k = live ? 1 : 0.35 + 0.25 * Math.sin(h.t * 16), m = bossRoom(), c = h.col; ctx.save(); ctx.beginPath(); ctx.rect(m.x, m.y, m.w, m.h); ctx.clip(); ctx.beginPath();
  if (h.type === "area") ctx.rect(h.x, h.y, h.w, h.h); else { ctx.rect(m.x, m.y, m.w, m.h); ctx.moveTo(h.x + h.r, h.y); ctx.ellipse(h.x, h.y, h.r, h.r / 1.22, 0, 0, Math.PI * 2); }
  ctx.fillStyle = rgb(c, live ? 0.3 : 0.12 * k + 0.05); ctx.fill("evenodd"); ctx.clip("evenodd"); ctx.strokeStyle = rgb(mixc(c, [255, 255, 255], 0.3), live ? 0.4 : 0.22); ctx.lineWidth = 3; ctx.beginPath(); const s = (GS.t * (live ? 46 : 12)) % 46; for (let y = m.y - 40 + s; y < m.y + m.h + 40; y += 46) { ctx.moveTo(m.x, y); for (let x = m.x; x <= m.x + m.w; x += 60) ctx.lineTo(x, y + Math.sin(x * 0.02 + GS.t * 3) * 9); } ctx.stroke(); ctx.restore();
  ctx.strokeStyle = rgb(live ? [255, 90, 110] : [255, 220, 120], live ? 0.9 : k + 0.2); ctx.lineWidth = 4; ctx.setLineDash(live ? [] : [16, 12]); ctx.beginPath(); if (h.type === "area") ctx.rect(h.x, h.y, h.w, h.h); else ctx.ellipse(h.x, h.y, h.r, h.r / 1.22, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
}
function drawBossGround() {
  const e = GS.boss; if (!e || e.dead) return; const m = bossRoom();
  for (const s of e.souls || []) { glow(ctx, s.x, s.y - 12, 26, [140, 220, 255], 0.9); ctx.fillStyle = "#e8fbff"; ctx.beginPath(); ctx.arc(s.x, s.y - 14 + Math.sin(GS.t * 5 + s.s) * 3, 7, 0, 6.283); ctx.fill(); ctx.strokeStyle = "rgba(140,220,255,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x, s.y - 8); ctx.quadraticCurveTo(s.x + Math.sin(GS.t * 7 + s.s) * 8, s.y + 4, s.x, s.y + 14); ctx.stroke(); }
  for (const t of totems(e)) if (t.tag === "root" || t.tag === "anchor") lineGlow(t.x, t.y - 16, e.x, e.y - e.r * 0.6, t.col, t.tag === "root" ? 3 : 2.4, 0.4 + 0.25 * Math.sin(GS.t * 6 + t.x)); if (e.kind === "spiderqueen" && !(e.ph > 0)) { ctx.strokeStyle = "rgba(255,236,120,.35)"; ctx.lineWidth = 2; ctx.setLineDash([6, 10]); ctx.beginPath(); ctx.arc(m.cx, m.cy, 250 + e.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
  if (e.chan && e.chan.zero) for (const t of totems(e, "ice")) { ctx.strokeStyle = `rgba(150,255,200,${0.6 + 0.3 * Math.sin(GS.t * 9)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(t.x, t.y, 98, 0, 6.283); ctx.stroke(); }
  if (e.kind === "lich" && totems(e, "copy").length) { ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.beginPath(); ctx.ellipse(e.x, e.y + 6, e.r * 1.5, e.r * 0.55, 0, 0, 6.283); ctx.fill(); }
}
function drawTotem(e) {
  shadowAt(ctx, e.x, e.y + 3, e.r * 1.1); const c = e.col, b = Math.sin(GS.t * 3 + e.x) * 3;
  if (e.copy) { const s = enemySprite("lich", Math.round(e.r * 1.3), Math.floor(e.t * 10) % MOB_FRAMES, e.flash > 0.05, false), n = s.size; ctx.globalAlpha = 0.86; ctx.drawImage(s, e.x - n / 2, e.y - n * 0.66, n, n); ctx.globalAlpha = 1; return; }
  glow(ctx, e.x, e.y - e.r, e.r * 2.4, c, 0.5 + 0.2 * Math.sin(GS.t * 5)); ctx.fillStyle = "#141c36"; ctx.strokeStyle = rgb(c); ctx.lineWidth = 3; ctx.beginPath(); for (const [a, q] of [[-0.8, 0.2], [-0.95, -0.9], [-0.4, -1.9], [0.4, -1.9], [0.95, -0.9], [0.8, 0.2]]) ctx.lineTo(e.x + a * e.r, e.y + q * e.r); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (e.fi) famIcon(e.fi, e.x, e.y - e.r * 0.85 + b * 0.4, e.r * 0.62); else drawGlyphAt(e.glyph || "a star6 0 0 8", c, e.x, e.y - e.r * 0.85 + b * 0.4, e.r * 0.06); if (e.flash > 0.03) glow(ctx, e.x, e.y - e.r, e.r * 1.6, [255, 255, 255], 0.7);
  const w = 46, y = e.y - e.r * 2.4; ctx.fillStyle = "rgba(4,8,20,.85)"; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 7); ctx.fillStyle = rgb(c); ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxhp), 5);
}
const drawGlyphAt = (g, c, x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawGlyph(ctx, g, c, mixc(c, [255, 255, 255], 0.5)); ctx.restore(); };
function drawBossMarks(e) {
  if (e.stance > 0) { for (const [w, a] of [[14, 0.2], [6, 0.6], [2, 1]]) { ctx.strokeStyle = rgb(w < 3 ? [255, 255, 255] : [110, 180, 255], a); ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(e.x, e.y - e.r * 0.8, e.r * 1.6, e.r * 1.8, 0, 0, 6.283); ctx.stroke(); } }
  if (e.shiftT > 0) { const k = e.shiftT / 1.6; sigil(e.x, e.y, e.r * (2 + 2 * k), bossFx(e.kind).c, 0.9, GS.t * 3); }
  if (e.kind === "colossus" && e.plate > 0) for (let i = 0; i < 6; i++) { const a = i * 1.047 + GS.t * 0.5; if (i / 6 > e.plate) continue; const x = e.x + Math.cos(a) * e.r * 1.35, y = e.y - e.r * 0.8 + Math.sin(a) * e.r * 1.2; ctx.fillStyle = "#4b4580"; ctx.strokeStyle = "#beaaff"; ctx.lineWidth = 2; ctx.beginPath(); for (let j = 0; j < 5; j++) ctx.lineTo(x + Math.cos(j * 1.257 + a) * 15, y + Math.sin(j * 1.257 + a) * 15); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (e.kind === "ymir") famIcon(e.asp || "fire", e.x, e.y - e.r * 2.5, 17); if (e.kind === "lich" && totems(e, "copy").length) drawGlyphAt("a crown 0 0 8.6", [255, 214, 90], e.x, e.y - e.r * 2.3, 1.6);
}
// полоса босса: три фазы, правило, ритуал
function drawBossBar(e) {
  const w = 520, x = V.W / 2 - w / 2; panel(x, 64, w, 40); bossIcon(ctx, e.kind, x - 12, 84, 24); const ph = e.ph || 0, B = bossKit(e), exp = e.expT > GS.time; txt(e.name, V.W / 2, 75, 14, "#ffd9e0", "center"); txt(["I", "II", "III"][ph], x + w - 22, 76, 15, "#ffd060", "center", TITLE);
  ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(x + 20, 86, 480, 9); ctx.fillStyle = exp ? "#ffd84a" : ["#ff5a7a", "#ff7a4a", "#ff3a4a"][ph]; ctx.fillRect(x + 20, 86, 480 * Math.max(0, e.hp / e.maxhp), 9); for (const q of [0.34, 0.67]) { ctx.fillStyle = "#fff"; ctx.fillRect(x + 20 + 480 * q - 1, 83, 3, 15); }
  const R = B.bar && B.bar(e), c = e.chan; if (c) { panel(V.W / 2 - 150, 108, 300, 30, 0.9); ctx.fillStyle = rgb(bossFx(e.kind).c, 0.5); ctx.fillRect(V.W / 2 - 146, 112, 292 * c.t / c.max, 22); ctx.fillStyle = "#96ffc8"; ctx.fillRect(V.W / 2 - 146, 131, 292 * Math.min(1, c.got / c.need), 4); txt(c.name + L(" · сорви ударами и реакциями", " · break it with hits and reactions"), V.W / 2, 121, 12, "#fff", "center"); }
  else if (exp) txt(L("Уязвим", "Exposed"), V.W / 2, 114, 15, "#ffe27a", "center"); else if (R) { if (R[3]) famIcon(R[3], V.W / 2 - 70, 115, 9); txt(R[0], V.W / 2 + (R[3] ? 6 : -44), 115, 13, rgb(R[2]), "center"); if (!R[3]) { ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(V.W / 2 + 10, 111, 100, 7); ctx.fillStyle = rgb(R[2]); ctx.fillRect(V.W / 2 + 10, 111, 100 * R[1], 7); } }
}
