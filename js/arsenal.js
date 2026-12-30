// Семьи стихий, слабости, реакции, лужи и бочки, стихийный выброс, трофейное оружие, свойства чемпионов.
"use strict";
// ================================================================ семьи стихий
const FAM = { F: "fire", V: "fire", W: "water", I: "cold", E: "earth", Q: "earth", Y: "earth", M: "earth", C: "earth", A: "wind", S: "wind", H: "wind", L: "volt", O: "light", U: "light", D: "dark", X: "dark", K: "dark", G: "dark", T: "dark", N: "life", P: "life" };
const FAM_LET = { fire: "F", water: "W", cold: "I", earth: "E", wind: "A", volt: "L", light: "O", dark: "D", life: "N" };
const FAM_COL = { fire: [255, 120, 44], water: [70, 160, 255], cold: [150, 230, 255], earth: [226, 170, 90], wind: [176, 244, 226], volt: [255, 232, 90], light: [255, 240, 170], dark: [170, 90, 240], life: [120, 230, 90] };
const MOB_FAM = { ghoul: "dark", imp: "fire", slime: "life", slimelet: "life", cultist: "dark", bomber: "fire", brute: "earth", shaman: "water", charger: "earth", sporeling: "life", spitter: "life", wisp: "volt", shieldbearer: "earth", summoner: "dark", binder: "dark", shifter: "wind", hunter: "wind", guardian: "light", lasher: "life", sapling: "life", mimic: "light", spiderling: "wind", cinder: "fire", magmaw: "fire", frostling: "cold", yeti: "cold", treant: "life", colossus: "earth", sporequeen: "dark", reaper: "dark", ashphoenix: "fire", frostwyrm: "cold", spiderqueen: "volt", lich: "dark", kraken: "water", ymir: "light" };
const WEAK = { fire: ["water"], water: ["volt"], cold: ["fire"], earth: ["wind"], wind: ["cold", "earth"], volt: ["earth"], light: ["dark", "volt"], dark: ["light", "volt"], life: ["fire", "cold"] };
const mobFam = (k) => MOB_FAM[k] || "earth";
const weakOf = (k) => { const w = WEAK[mobFam(k)], open = new Set((GS.player ? elemsAvail() : ORDER).map((e) => FAM[e])); return w.find((f) => open.has(f)) || w[0]; };
const famIcon = (f, x, y, r) => elemIcon(ctx, FAM_LET[f], x, y, r);
const hitFam = (o) => (o.el ? FAM[o.el] : o.src && o.src.fam) || (GS.dashEl ? FAM[GS.dashEl] : null);
function famMul(e, o) { const f = hitFam(o); if (!f || o.rx) return 1; const m = mobFam(e.kind); return WEAK[m].includes(f) ? 1.35 : f === m ? 0.7 : 1; }

// ================================================================ реакции: две разные стихии на одном враге
const RX = {
  "fire+water": ["Пар", "Steam", (e, d) => { addZone({ x: e.x, y: e.y, r: 95, dur: 2.2, dps: d * 0.7, col: [225, 238, 255], slow: [0.55, 0.6], kind: "steam", rx: true }); }],
  "cold+fire": ["Таяние", "Melt", (e, d) => rxHit(e, d * 2.4)],
  "fire+wind": ["Пожар", "Blaze", (e, d) => rxArea(e, 165, d * 0.8, { burn: [8, 3] }, "fire")],
  "fire+volt": ["Перегрузка", "Overload", (e, d) => rxArea(e, 140, d * 1.5, { knock: 260 }, "fire")],
  "earth+fire": ["Магма", "Magma", (e, d) => { addZone({ x: e.x, y: e.y, r: 82, dur: 3.4, dps: d * 1.1, col: [255, 110, 40], burn: [6, 2], kind: "lava", rx: true }); }],
  "fire+life": ["Возгорание", "Wildburn", (e, d) => rxArea(e, 120, d * 0.6, { burn: [12, 4] }, "fire")],
  "dark+fire": ["Чёрное пламя", "Black Flame", (e, d) => { e.curseUntil = GS.time + 5; rxHit(e, d, { burn: [12, 4] }); }],
  "fire+light": ["Вспышка", "Solar Flare", (e, d) => { rxArea(e, 130, d * 1.3, { stun: 0.4 }, "light"); leech(2); }],
  "volt+water": ["Электролиз", "Electrolysis", (e, d) => rxChain(e, 6, d * 0.9, { stun: 0.7 })],
  "cold+water": ["Заморозка", "Freeze", (e, d) => { e.frozen = GS.time + (e.boss ? 0.25 : 1.7); e.stun = Math.max(e.stun, e.boss ? 0.25 : 1.7); rxHit(e, d * 0.6); }],
  "earth+water": ["Трясина", "Quagmire", (e, d) => addZone({ x: e.x, y: e.y, r: 110, dur: 4, dps: d * 0.45, col: [150, 120, 70], slow: [0.35, 0.6], kind: "mire", rx: true })],
  "life+water": ["Цветение", "Bloom", (e, d) => { rxArea(e, 110, d * 0.7, { stun: 0.8 }, "life"); leech(3); }],
  "water+wind": ["Шквал", "Squall", (e, d) => rxPull(e, 210, d * 0.9, "water")],
  "cold+volt": ["Сверхпроводник", "Superconduct", (e, d) => { for (const q of near(e, 150)) q.curseUntil = GS.time + 5; rxArea(e, 150, d, {}, "cold"); }],
  "cold+wind": ["Метель", "Blizzard", (e, d) => addZone({ x: e.x, y: e.y, r: 125, dur: 3, dps: d * 0.6, col: [170, 230, 255], slow: [0.45, 0.8], pulse: [1.1, 0.6], kind: "frost", rx: true })],
  "cold+earth": ["Осколки", "Shatter", (e, d) => { for (let i = 0; i < 9; i++) shoot(e.x, e.y - e.r, i / 9 * 6.283, { dmg: d * 0.7, speed: 620, size: 6, col: FAM_COL.cold, shape: "shard", pierce: 2, life: 0.55, rx: true }); }],
  "earth+wind": ["Песчаная буря", "Sandstorm", (e, d) => addZone({ x: e.x, y: e.y, r: 90, dur: 3, dps: d * 0.8, col: [226, 190, 120], slow: [0.6, 0.5], pull: 130, kind: "tornado", rx: true })],
  "volt+wind": ["Гроза", "Thunderstorm", (e, d) => { for (let i = 0; i < 4; i++) GS.strikes.push({ x: e.x + rnd(-70, 70), y: e.y + rnd(-50, 50), r: 58, delay: 0.12 + i * 0.12, t: 0, dmg: d * 0.9, col: FAM_COL.volt, kind: "lightning", rx: true }); }],
  "earth+volt": ["Магнетизм", "Magnetism", (e, d) => rxPull(e, 240, d * 1.1, "volt")],
  "dark+light": ["Аннигиляция", "Annihilation", (e, d) => rxArea(e, 170, d * 2.6, {}, "dark")],
  "dark+life": ["Гниль", "Rot", (e, d) => { addZone({ x: e.x, y: e.y, r: 90, dur: 4, dps: d * 0.8, col: [150, 200, 60], burn: [5, 2], kind: "spores", rx: true }); leech(1.5); }],
  "light+volt": ["Сияющая дуга", "Radiant Arc", (e, d) => rxChain(e, 4, d * 1.2, {})],
  "dark+volt": ["Разряд бездны", "Abyssal Arc", (e, d) => { rxChain(e, 4, d, { curse: 4 }); }],
};
const RX_ANY = ["Сплав", "Fusion", (e, d, f) => rxArea(e, 105, d, {}, f)];
const near = (e, R) => GS.enemies.filter((q) => !q.dead && (q.x - e.x) ** 2 + (q.y - e.y) ** 2 < (R + q.r) ** 2);
const rxHit = (e, d, o = {}) => !e.dead && hitEnemy(e, d, Object.assign({ proc: true, rx: true, kxx: e.x, ky: e.y }, o));
function rxArea(e, R, d, o, f) { nova(e.x, e.y, R, f, 0, { vis: true, t: 0.32 }); decal(e.x, e.y, R * 0.6, f); const x = e.x, y = e.y; later(0.05, () => { for (const q of near({ x, y }, R)) rxHit(q, d, Object.assign({ kxx: x, ky: y }, o)); }); }
function rxChain(e, n, d, o) { let c = e; const seen = new Set([e]); later(0.04, () => rxHit(e, d, o)); for (let i = 0; i < n; i++) { let b = null, bd = 230 * 230; for (const q of GS.enemies) if (!seen.has(q) && !q.dead) { const k = dist2(q, c); if (k < bd) { bd = k; b = q; } } if (!b) break; seen.add(b); GS.beams.push({ x1: c.x, y1: c.y - c.r, x2: b.x, y2: b.y - b.r, col: FAM_COL.volt, life: 0.34, fam: "volt" }); const q = b; later(0.05 + i * 0.03, () => rxHit(q, d, o)); c = b; } }
function rxPull(e, R, d, f) { nova(e.x, e.y, R, f, 0, { vis: true, t: 0.4, inward: true }); const x = e.x, y = e.y; for (const q of near(e, R)) if (!q.boss && q !== e) { const l = Math.hypot(x - q.x, y - q.y) || 1; q.kx = (x - q.x) / l * Math.min(520, l * 3.4); q.ky = (y - q.y) / l * Math.min(520, l * 3.4); } later(0.22, () => { for (const q of near({ x, y }, 110)) rxHit(q, d, { stun: 0.4 }); }); }
function react(e, dmg, o) {
  const f = hitFam(o); if (!f || o.rx || o.proc) return; const p = GS.player;
  touchPatch(e.x, e.y, f);
  if (e.mk && e.mk.f !== f && e.mk.t > GS.time && GS.time > (e.rxT || 0) && (GS.rxAt = (GS.rxAt || []).filter((t) => t > GS.time - 1)).length < 12) {
    const k = [e.mk.f, f].sort().join("+"), R = RX[k] || RX_ANY, d = (13 + p.lvl) * p.dmgMult; e.mk = null; e.rxT = GS.time + (e.boss ? 0.8 : 1.3); GS.rxAt.push(GS.time); GS.rxCount = (GS.rxCount || 0) + 1;
    const said = (GS.rxSay = GS.rxSay || {}); if (!(said[k] > GS.time)) { said[k] = GS.time + 0.9; text(e.x, e.y - e.r * 2.6, L(R[0], R[1]), mixc(FAM_COL[f], [255, 255, 255], 0.35), true); } glowHit(e.x, e.y - e.r, f, 2); addUlt(1.6);
    const seen = SAVE_RX(); if (!seen[k]) { seen[k] = 1; SAVE.set("rxSeen", seen); GS.toast = { t: 3.4, a: k.split("+"), title: L("Новая реакция: ", "New reaction: ") + L(R[0], R[1]) }; }
    R[2](e, d, f); return;
  }
  e.mk = { f, t: GS.time + 4 };
}
let _rxs = null; const SAVE_RX = () => _rxs || (_rxs = SAVE.get("rxSeen", {}));

// ================================================================ стихийные лужи и бочки
const PATCH_RX = {
  grass: { fire: (q, d) => { addZone({ x: q.x, y: q.y, r: q.r * 1.15, dur: 4.5, dps: d * 1.3, col: FAM_COL.fire, burn: [6, 2], kind: "fire", rx: true }); q.dead = true; } },
  water: { volt: (q, d) => { q.cd = 3; nova(q.x, q.y, q.r * 1.2, "volt", 0, { vis: true }); for (const e of near(q, q.r * 1.1)) rxHit(e, d * 1.6, { stun: 0.8 }); }, cold: (q, d) => { q.cd = 5; q.ice = GS.time + 5; for (const e of near(q, q.r)) { rxHit(e, d * 0.6); if (!e.boss) { e.frozen = GS.time + 1.5; e.stun = Math.max(e.stun, 1.5); } } } },
  oil: { fire: (q, d) => { q.dead = true; blast(q.x, q.y, q.r * 1.5, d * 3, "fire"); addZone({ x: q.x, y: q.y, r: q.r, dur: 3, dps: d, col: FAM_COL.fire, burn: [6, 2], kind: "fire", rx: true }); }, volt: (q, d) => PATCH_RX.oil.fire(q, d) },
  crystal: { earth: (q, d) => { q.cd = 4; for (let i = 0; i < 12; i++) shoot(q.x, q.y - 14, i / 12 * 6.283 + q.s, { dmg: d, speed: 560, size: 6, col: [255, 160, 230], shape: "shard", pierce: 2, life: 0.6, rx: true }); }, volt: (q, d) => PATCH_RX.crystal.earth(q, d), light: (q, d) => PATCH_RX.crystal.earth(q, d) },
};
function touchPatch(x, y, f) { const F = GS.floor; if (!F.patches) return; for (const q of F.patches) { if (q.dead || q.cd > GS.time || (q.x - x) ** 2 + (q.y - y) ** 2 > q.r * q.r) continue; const R = PATCH_RX[q.ty][f]; if (!R) continue; const p = GS.player, cd = q.cd; R(q, (13 + p.lvl * 1.5) * p.dmgMult); if (q.cd !== cd) q.cd += GS.time; AUDIO.play("zap"); addUlt(1); if (q.dead) F.patches = F.patches.filter((z) => z !== q); return; } }
// взрыв, опасный всем: и врагам, и герою
function blast(x, y, R, d, f) { nova(x, y, R, f, 0, { vis: true, t: 0.4 }); decal(x, y, R * 0.7, f); burst(x, y - 10, FAM_COL[f], 26, 380); GS.shake = Math.max(GS.shake, 7); AUDIO.play("boom"); later(0.02, () => { for (const e of near({ x, y }, R)) rxHit(e, d, { knock: 220, kxx: x, ky: y }); }); }
function popBarrel(o) { const f = { ash: "fire", reactor: "volt", storm: "volt", ice: "cold", shroom: "life", forest: "life" }[GS.bid] || "fire", x = o.x, y = o.y; GS.strikes.push({ x, y, r: 118, delay: 0.5, t: 0, dmg: hazDmg() * 1.2, col: FAM_COL[f], kind: "geyser", enemy: true, small: true }); later(0.5, () => { const p = GS.player; blast(x, y, 150, (34 + p.lvl * 4) * p.dmgMult, f); if (f === "cold") for (const e of near({ x, y }, 150)) if (!e.boss) { e.frozen = GS.time + 1.5; e.stun = Math.max(e.stun, 1.5); } if (f === "life") addZone({ x, y, r: 110, dur: 4, dps: (10 + p.lvl) * p.dmgMult, col: FAM_COL.life, kind: "spores", rx: true }); for (const m of [roomAt(x, y), GS.floor.out]) if (m && m.props) for (const q of m.props) if (q.type === "barrel" && !q.dead && q !== o && (q.x - x) ** 2 + (q.y - y) ** 2 < 170 * 170) { q.dead = true; popBarrel(q); } }); }

// ================================================================ расходящиеся волны героя
function nova(x, y, R, fam, dmg, o = {}) { (GS.novas = GS.novas || []).push(Object.assign({ x, y, R, fam: fam || "light", dmg, t0: 0, t: 0.45, hit: new Set() }, o)); if (GS.novas.length > 26) GS.novas.shift(); }
function novaTick(dt) {
  if (GS.novas && GS.novas.length) { for (const n of GS.novas) { n.t0 += dt; if (n.follow) { n.x = GS.player.x; n.y = GS.player.y; } if (n.vis) continue; const r = n.R * Math.min(1, n.t0 / n.t); for (const e of GS.enemies) if (!n.hit.has(e) && !e.dead && (e.x - n.x) ** 2 + (e.y - n.y) ** 2 < (r + e.r) ** 2) { n.hit.add(e); hitEnemy(e, n.dmg, { knock: n.knock, stun: n.stun, slow: n.slow, burn: n.burn, curse: n.curse, el: FAM_LET[n.fam], proc: true, kxx: n.x, ky: n.y }); if (n.freeze && !e.boss) e.frozen = GS.time + n.stun; } } GS.novas = GS.novas.filter((n) => n.t0 < n.t); }
  if (GS.toast) { GS.toast.t -= dt; if (GS.toast.t <= 0) GS.toast = null; } if (GS.ultFx) { GS.ultFx.t += dt; if (GS.ultFx.t > 1.4) GS.ultFx = null; }
  if (GS.decals) { for (const d of GS.decals) d.t += dt; if (GS.decals.length && GS.decals[0].t > 9) GS.decals.shift(); }
  if (GS.hits) { for (const h of GS.hits) h.t += dt; GS.hits = GS.hits.filter((h) => h.t < 0.2); } if (GS.sigils) { for (const s of GS.sigils) s.t += dt; GS.sigils = GS.sigils.filter((s) => s.t < 0.45); }
}
function decal(x, y, r, fam) { const D = (GS.decals = GS.decals || []); if (field(GS.floor, x, y) > 0.35) return; D.push({ x, y, r, fam, t: 0, s: rnd(0, 6) }); if (D.length > 34) D.shift(); }
function glowHit(x, y, fam, s = 1) { const H = (GS.hits = GS.hits || []); const l = H[H.length - 1]; if (H.length < 16 && !(l && l.t < 0.05 && Math.abs(l.x - x) + Math.abs(l.y - y) < 30)) H.push({ x, y, fam, s, t: 0, a: rnd(0, 3) }); }

// ================================================================ стихийный выброс: копится от убийств и реакций
const ULTS = {
  fire: ["Конец света", "Doomfire", (p, d) => { for (let i = 0; i < 20; i++) later(i * 0.11, () => { const e = pick(GS.enemies.filter((q) => dist2(q, p) < 640 * 640)), x = e ? e.x + rnd(-40, 40) : p.x + rnd(-360, 360), y = e ? e.y + rnd(-30, 30) : p.y + rnd(-260, 260); GS.strikes.push({ x, y, r: 100, delay: 0.5, t: 0, dmg: d, col: FAM_COL.fire, kind: "meteor", burn: [10, 3], src: { fam: "fire" }, zone: i % 3 ? null : { radius: 70, dur: 3, dps: d * 0.3, visual: "lava" } }); }); }],
  water: ["Великий прилив", "Great Tide", (p, d) => { for (let i = 0; i < 3; i++) later(i * 0.55, () => { nova(p.x, p.y, 560, "water", d * 1.1, { t: 0.8, knock: 520, slow: [0.45, 3] }); GS.shake = 9; AUDIO.play("boom"); }); }],
  cold: ["Вечная зима", "Endless Winter", (p, d) => { nova(p.x, p.y, 640, "cold", d * 1.7, { t: 0.7, stun: 3, freeze: true }); addZone({ x: p.x, y: p.y, r: 300, dur: 5, dps: d * 0.35, col: FAM_COL.cold, slow: [0.35, 0.6], kind: "frost", follow: true, src: { fam: "cold" } }); }],
  earth: ["Раскол тверди", "Worldsplitter", (p, d) => { for (let r = 1; r <= 6; r++) later(r * 0.16, () => { GS.shake = 9; for (let i = 0, n = 5 + r * 4; i < n; i++) { const a = i / n * 6.283 + r, x = p.x + Math.cos(a) * r * 88, y = p.y + Math.sin(a) * r * 74; if (walkable(x, y, 0, true)) GS.strikes.push({ x, y, r: 62, delay: 0.1, t: 0, dmg: d * 1.1, col: FAM_COL.earth, kind: "spike", stun: 1.4, small: true, src: { fam: "earth" } }); } }); }],
  wind: ["Око урагана", "Eye of the Hurricane", (p, d) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; addZone({ x: p.x + Math.cos(a) * 90, y: p.y + Math.sin(a) * 70, r: 92, dur: 6, dps: d * 0.95, col: FAM_COL.wind, pull: 230, move: 170, seek: true, ang: a, kind: "tornado", src: { fam: "wind" } }); } nova(p.x, p.y, 380, "wind", d * 0.7, { knock: 420 }); }],
  volt: ["Гнев небес", "Wrath of Heaven", (p, d) => { for (let i = 0; i < 34; i++) later(i * 0.075, () => { const e = pick(GS.enemies.filter((q) => dist2(q, p) < 680 * 680)); if (e) GS.strikes.push({ x: e.x, y: e.y, r: 66, delay: 0.07, t: 0, dmg: d * 0.85, col: FAM_COL.volt, kind: "lightning", stun: 0.5, src: { fam: "volt" } }); }); }],
  light: ["Рассвет", "Daybreak", (p, d) => { p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.25); for (let i = 0; i < 2; i++) later(i * 0.7, () => nova(p.x, p.y, 560, "light", d * 1.5, { t: 0.6, stun: 1 })); }],
  dark: ["Чёрная дыра", "Black Hole", (p, d) => { const e = clusterTarget(560) || p, x = e.x, y = e.y; addZone({ x, y, r: 250, dur: 3.6, dps: d * 0.75, col: FAM_COL.dark, pull: 330, kind: "void", src: { fam: "dark" } }); later(3.6, () => { nova(x, y, 330, "dark", d * 2.3, { t: 0.35, curse: 6 }); GS.shake = 14; GS.flash = 0.4; AUDIO.play("boom"); }); }],
  life: ["Древо мира", "World Tree", (p, d) => { p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.35); nova(p.x, p.y, 520, "life", d * 1.3, { t: 0.7, stun: 2.4 }); addZone({ x: p.x, y: p.y, r: 210, dur: 6, dps: d * 0.6, col: FAM_COL.life, slow: [0.4, 0.6], kind: "spores", src: { fam: "life" } }); }],
};
const ultFam = () => FAM[dashKind()] || "fire";
function addUlt(v) { const p = GS.player; if (!p) return; const was = p.ult || 0; p.ult = Math.min(100, was + v); if (was < 100 && p.ult >= 100) { AUDIO.play("level"); ring(p.x, p.y - 20, 130, FAM_COL[ultFam()], 0.7); } }
function doUlt() {
  const p = GS.player; if (GS.mode !== "play" || GS.intro || !p || (p.ult || 0) < 100) return; const f = ultFam(), U = ULTS[f]; p.ult = 0; p.inv = Math.max(p.inv, 1.1); GS.flash = 0.35; GS.shake = 13; GS.ultFx = { fam: f, t: 0 }; GS.banner = { title: L(U[0], U[1]), sub: "", t: 1.3 }; AUDIO.play("boom"); AUDIO.play("level"); U[2](p, (46 + p.lvl * 6) * p.dmgMult);
}

// ================================================================ трофейное оружие: у каждого вида своё
// form: arc — взмах, thrust — выпад, slam — удар по земле, spin — круг, bolt — снаряды, chain — цепь, beam — луч, zone — облако. ev/sp — каждый N-й удар особый
const _w = (ru, en, el, form, dmg, cd, o, d_ru, d_en, g) => Object.assign({ ru, en, el, form, dmg, cd, d_ru, d_en, g }, o);
const WEAPONS = {
  ghoul: _w("Когти упыря", "Ghoul Claws", "D", "arc", 13, 0.32, { R: 88, arc: 2.3, hits: 2, leech: 0.4, ev: 6, sp: "frenzy" }, "Рвут дважды и лечат. Каждый 6-й удар — вихрь когтей", "Rend twice and heal. Every 6th hit is a claw frenzy", "a slash 0 0 8.6;w slash 1.4 0 5"),
  imp: _w("Кинжалы беса", "Imp Daggers", "F", "bolt", 11, 0.28, { n: 2, spread: 0.1, speed: 860, size: 6, shape: "shard", life: 0.7, burn: [3, 2], ev: 8, sp: "fan" }, "Горящие кинжалы. Каждый 8-й бросок — веер", "Burning daggers. Every 8th throw is a fan", "a shard -3.4 0 8 -18;b shard 3.4 0 8 18"),
  slime: _w("Слизнемёт", "Slime Launcher", "P", "bolt", 17, 0.62, { n: 1, speed: 480, size: 12, shape: "bubble", explode: 74, slow: [0.5, 1.5], pool: "mire", ev: 5, sp: "split" }, "Липкие шары оставляют лужи. Каждый 5-й делится", "Sticky globs leave puddles. Every 5th one splits", "a drop 0 1 7.6;b disc -2 3 2.4;w disc 2.4 0 1.6"),
  cultist: _w("Гримуар культа", "Cult Grimoire", "D", "bolt", 16, 0.52, { n: 2, spread: 0.5, speed: 460, size: 8, shape: "orb", homing: 5, life: 1.6, ev: 5, sp: "curse" }, "Сгустки тьмы сами ищут цель. Каждый 5-й залп проклинает всех рядом", "Homing dark orbs. Every 5th volley curses everyone nearby", "a box 0 0 7.4;k eye 0 0 5;w disc 0 0 1.8"),
  bomber: _w("Бомбарда", "Bombard", "F", "bolt", 34, 0.95, { n: 1, speed: 520, size: 13, shape: "bomb", explode: 112, knock: 180, life: 0.95, ev: 4, sp: "cluster" }, "Бомбы с большим взрывом. Каждая 4-я — кассетная", "Bombs with a wide blast. Every 4th one is a cluster bomb", "a bomb 0 0 8.6;w star4 6 -6 3.6"),
  brute: _w("Молот громилы", "Brute Hammer", "E", "slam", 54, 0.95, { R: 112, dist: 78, stun: 0.5, ev: 4, sp: "quake" }, "Удар по земле оглушает. Каждый 4-й — землетрясение", "Ground slam that stuns. Every 4th one is an earthquake", "a box 0 -4.6 6;w box 0 -4.6 3;b box 0 5 1.6"),
  shaman: _w("Посох шамана", "Shaman Staff", "W", "chain", 17, 0.52, { range: 460, jumps: 3, slow: [0.6, 1], ev: 6, sp: "heal" }, "Струя прыгает по врагам. Каждый 6-й удар лечит", "A stream that jumps between foes. Every 6th hit heals", "a spear 0 0 9;b drop 0 -5 3.6"),
  charger: _w("Копьё-клык", "Tusk Spear", "E", "thrust", 31, 0.5, { len: 200, wid: 38, knock: 220, ev: 5, sp: "pierce" }, "Длинный выпад сквозь строй. Каждый 5-й — тройной", "A long thrust through the ranks. Every 5th is triple", "a spear 0 0 9.6 25;b fang -4 4 3.4"),
  sporeling: _w("Споровый посох", "Spore Staff", "N", "zone", 26, 0.72, { r: 82, dur: 2.6, slow: [0.7, 0.6], kind: "spores", ev: 6, sp: "bloom" }, "Растит облака спор. Каждое 6-е расцветает и лечит", "Grows spore clouds. Every 6th one blooms and heals", "a oval 0 -3 8;a tri 0 4 4;w disc -3 -4 1.4;w disc 3 -3 1.4"),
  spitter: _w("Кислотный самострел", "Acid Crossbow", "P", "bolt", 12, 0.48, { n: 3, spread: 0.36, speed: 760, size: 6, shape: "bubble", burn: [5, 3], life: 0.8, ev: 6, sp: "pools" }, "Три струи кислоты. Каждый 6-й залп разливает лужи", "Three acid jets. Every 6th volley spills pools", "a drop -4.4 2 4.4;a drop 4.4 2 4.4;b drop 0 -3 5"),
  wisp: _w("Фонарь огонька", "Wisp Lantern", "L", "bolt", 12, 0.58, { n: 3, spread: 1.4, speed: 380, size: 7, shape: "orb", homing: 7, life: 2, ev: 6, sp: "ring" }, "Огоньки сами летят к врагам. Каждый 6-й раз — кольцо молний", "Wisps fly to foes. Every 6th time a lightning ring", "a ring 0 0 8;w flame 0 0 5"),
  shieldbearer: _w("Щит-бумеранг", "Boomerang Shield", "M", "bolt", 25, 0.72, { n: 1, speed: 640, size: 15, shape: "shield", returning: true, pierce: 99, life: 1.5, knock: 90, ev: 5, sp: "guard" }, "Возвращается сквозь толпу. Каждый 5-й бросок даёт щит", "Returns through the crowd. Every 5th throw grants a shield", "a shield 0 0 8.8;w star4 0 0 4"),
  summoner: _w("Рог призыва", "Summoning Horn", "K", "bolt", 18, 0.55, { n: 1, speed: 600, size: 9, shape: "comet", explode: 50, ev: 7, sp: "summon" }, "Каждый 7-й выстрел призывает духа-бойца", "Every 7th shot summons a fighting spirit", "a horn 0 0 8.8;w star4 -4 -5 3"),
  binder: _w("Цепи ведьмы", "Witch Chains", "D", "arc", 24, 0.5, { R: 168, arc: 1.2, hits: 1, knock: -260, ev: 5, sp: "bind" }, "Подтягивают врагов. Каждый 5-й удар сковывает", "Pull foes in. Every 5th hit binds them", "a chain 0 0 9;w kite 6 -6 2.6"),
  shifter: _w("Клинок-хамелеон", "Chameleon Blade", "S", "arc", 24, 0.42, { R: 106, arc: 1.9, hits: 1, shift: true, ev: 7, sp: "spin" }, "Каждый удар новой стихии: реакции почти постоянно", "Each hit is a new element: constant reactions", "a blade 0 0 9;b blade -3 0 6"),
  guardian: _w("Луч стража", "Guardian Beam", "O", "beam", 32, 0.74, { len: 560, wid: 26, ev: 4, sp: "cross" }, "Луч сквозь всех. Каждый 4-й бьёт крестом", "A beam through everyone. Every 4th fires a cross", "a sun 0 0 8.6;w lines 0 0 4"),
  lasher: _w("Лозовый хлыст", "Vine Whip", "N", "thrust", 20, 0.38, { len: 240, wid: 34, slow: [0.6, 1], ev: 5, sp: "roots" }, "Хлещет издалека. Каждый 5-й удар пускает корни", "Lashes from afar. Every 5th hit sprouts roots", "a vine 0 0 9.4;w leaf 5 -5 3 40"),
  sapling: _w("Булава-росток", "Sprout Mace", "N", "slam", 36, 0.7, { R: 90, dist: 66, slow: [0.7, 1], ev: 6, sp: "bloom" }, "Каждый 6-й удар распускает целебный цветок", "Every 6th hit opens a healing flower", "b box 0 5 1.6;a star6 0 -3 6.6;w disc 0 -3 2.4"),
  hunter: _w("Арбалет охотника", "Hunter's Crossbow", "A", "bolt", 47, 0.82, { n: 1, speed: 1250, size: 8, shape: "arrow", pierce: 6, life: 0.8, hunt: true, ev: 4, sp: "volley" }, "Болт пробивает шестерых и сильнее бьёт целых врагов", "A bolt that pierces six and hits healthy foes harder", "a arrow 0 0 9.4 45;b arc 0 0 7 45"),
  mimic: _w("Монетная пушка", "Coin Cannon", "M", "bolt", 19, 0.34, { n: 1, spread: 0.1, speed: 780, size: 8, shape: "coin", pierce: 2, coins: true, ev: 10, sp: "jackpot" }, "Убийства чаще роняют монеты. Каждый 10-й выстрел — джекпот", "Kills drop more coins. Every 10th shot is a jackpot", "a disc 0 0 8.4;k disc 0 0 5.6;a star5 0 0 4.4"),
  spiderling: _w("Паутинные диски", "Web Discs", "H", "bolt", 14, 0.46, { n: 2, spread: 0.6, speed: 620, size: 10, shape: "disc", returning: true, pierce: 99, slow: [0.45, 1.5], life: 1.4, ev: 6, sp: "web" }, "Диски возвращаются и опутывают. Каждый 6-й раз — паутина", "Discs return and ensnare. Every 6th time a web", "a snow 0 0 8.8;b ring 0 0 5;b ring 0 0 8"),
  cinder: _w("Угольные перчатки", "Cinder Gauntlets", "F", "arc", 11, 0.19, { R: 80, arc: 2, hits: 1, burn: [4, 2], ev: 10, sp: "erupt" }, "Очень быстрые удары. Каждый 10-й взрывается", "Very fast punches. Every 10th one erupts", "a rock 0 0 8;b flame 0 -1 5.4"),
  magmaw: _w("Пасть магмы", "Magma Maw", "V", "bolt", 30, 0.88, { n: 1, speed: 460, size: 14, shape: "hotrock", explode: 86, burn: [6, 2], pool: "lava", ev: 4, sp: "cluster" }, "Плюётся лавой, лужи горят. Каждый 4-й камень раскалывается", "Spits lava that keeps burning. Every 4th rock splits", "a mount 0 1 9;b flame 0 -3 5"),
  frostling: _w("Ледяной жезл", "Frost Rod", "I", "bolt", 12, 0.42, { n: 3, spread: 0.24, speed: 780, size: 6, shape: "shard", slow: [0.55, 1.4], life: 0.9, ev: 6, sp: "freeze" }, "Осколки замедляют. Каждый 6-й залп замораживает рядом", "Shards that slow. Every 6th volley freezes nearby foes", "a snow 0 0 9;w kite 0 0 3.4"),
  yeti: _w("Булава тролля", "Troll Maul", "I", "slam", 62, 1.02, { R: 128, dist: 84, slow: [0.45, 1.6], ev: 4, sp: "freeze" }, "Тяжёлый ледяной удар. Каждый 4-й замораживает", "A heavy frozen blow. Every 4th one freezes", "a rock 0 -3 7;w snow 0 -3 4.4;b box 0 6 1.8"),
  treant: _w("Корень мира", "World Root", "N", "thrust", 46, 0.48, { len: 290, wid: 52, slow: [0.5, 1], boss: true, ev: 3, sp: "roots" }, "Выпад во весь экран. Каждый 3-й поднимает корни", "A huge thrust. Every 3rd raises roots", "a tree 0 0 9.2;w lines 0 5 2.6"),
  colossus: _w("Кулак Хрунгнира", "Hrungnir's Fist", "Q", "slam", 84, 0.9, { R: 160, dist: 92, stun: 0.7, boss: true, ev: 3, sp: "quake" }, "Каждый 3-й удар раскалывает землю", "Every 3rd blow splits the earth", "a rock 0 0 9.4;w quake 0 0 6"),
  sporequeen: _w("Серп Хель", "Hel's Sickle", "D", "arc", 44, 0.46, { R: 146, arc: 2.6, hits: 1, leech: 1.1, boss: true, ev: 5, sp: "curse" }, "Пьёт жизнь. Каждый 5-й взмах проклинает", "Drinks life. Every 5th swing curses", "a scythe 0 0 9.4;w disc 4 -5 1.6"),
  reaper: _w("Коса валькирии", "Valkyrie Scythe", "X", "spin", 40, 0.56, { R: 150, boss: true, ev: 4, sp: "fan" }, "Бьёт по кругу. Каждый 4-й оборот выпускает лезвия", "Hits all around. Every 4th spin throws blades", "a scythe 0 0 9;b scythe 0 0 7 180"),
  ashphoenix: _w("Меч Сурта", "Surtr's Sword", "F", "arc", 52, 0.6, { R: 150, arc: 2.2, hits: 1, burn: [10, 3], wave: true, boss: true, ev: 4, sp: "erupt" }, "Взмах выпускает волну огня. Каждый 4-й — извержение", "Each swing sends a fire wave. Every 4th erupts", "a spear 0 0 9.8;b flame 0 -2 6"),
  frostwyrm: _w("Клык Ёрмунганда", "Jormungandr's Fang", "I", "bolt", 38, 0.56, { n: 3, spread: 0.34, speed: 720, size: 15, shape: "wave", pierce: 99, slow: [0.4, 1.6], life: 0.9, boss: true, ev: 5, sp: "freeze" }, "Ледяные волны сквозь всё. Каждый 5-й залп замораживает", "Ice waves through everything. Every 5th volley freezes", "a fang 0 0 9;w snow 0 1 4"),
  spiderqueen: _w("Цепь Глейпнир", "Gleipnir Chain", "L", "chain", 30, 0.42, { range: 560, jumps: 7, stunCh: 0.2, boss: true, ev: 5, sp: "ring" }, "Молния по восьми врагам. Каждый 5-й раз — кольцо", "Lightning through eight foes. Every 5th time a ring", "a chain 0 0 9.4;w bolt 0 0 5"),
  lich: _w("Маска Локи", "Mask of Loki", "T", "bolt", 24, 0.5, { n: 5, spread: 2.2, speed: 520, size: 9, shape: "orb", homing: 8, life: 1.7, shift: true, boss: true, ev: 6, sp: "summon" }, "Пять ложных огней разных стихий сами ищут цель", "Five false lights of shifting elements seek their prey", "a skull 0 0 8.6;w tri 0 3 2"),
  kraken: _w("Трезубец глубин", "Trident of the Deep", "W", "bolt", 42, 0.62, { n: 3, spread: 0.2, speed: 880, size: 10, shape: "arrow", pierce: 5, explode: 0, slow: [0.55, 1.4], boss: true, ev: 4, sp: "tide" }, "Три копья воды. Каждый 4-й бросок — прилив", "Three water spears. Every 4th throw brings a tide", "a spear 0 0 9.6;a spear -5 1 7 -10;a spear 5 1 7 10"),
  ymir: _w("Сердце Имира", "Heart of Ymir", "O", "beam", 66, 0.6, { len: 680, wid: 44, shift: true, boss: true, ev: 3, sp: "cross" }, "Луч всех стихий сразу. Каждый 3-й бьёт крестом", "A beam of every element. Every 3rd fires a cross", "a heart 0 0 9;w star4 0 0 5"),
};
WEAPONS.slimelet = WEAPONS.slime;
const ARSENAL = { all: () => SAVE.get("arsenal", []), has(k) { return (this._c = this._c || new Set(this.all())).has(k); }, add(k) { if (this.has(k)) return false; this._c.add(k); SAVE.set("arsenal", [...this._c]); return true; }, total: Object.keys(WEAPONS).length - 1 };
const CLASS_WEP = { warrior: ["Меч рыцаря", "Knight's Sword"], duelist: ["Парные клинки", "Twin Blades"], archer: ["Лук", "Bow"], mage: ["Посох", "Staff"] };
const wepName = (w) => (w && w.k ? nm(WEAPONS[w.k]) + (w.star ? " +" + w.star : "") : L(...(CLASS_WEP[GS.player.cls] || CLASS_WEP.warrior)));
const curWep = () => { const p = GS.player, w = p && p.weps && p.weps[p.wi]; return w && w.k ? w : null; };
const wepPow = (w) => 1.12 * (1 + 0.22 * w.star) * (1 + 0.09 * w.lv);
function dropWeapon(kind, x, y, star = 0) { if (kind === "slimelet") kind = "slime"; if (!WEAPONS[kind]) return; const q = freeNear(x, y, 18) || [x, y]; GS.floor.loot.push({ x: q[0], y: q[1], k: kind, star, lv: GS.floor.fi, t: 0 }); const c = hexOr(WEAPONS[kind].el); ring(x, y - 10, 120, c, 0.7); burst(x, y - 20, c, 24, 260); }
const hexOr = (e) => elemCol(e);
function rollDrop(e) {
  if (e.boss) return dropWeapon(e.kind, e.x, e.y + 60, 1); if (e.keeper) return dropWeapon(e.kind, e.x, e.y); if (e.starter) return; const p = GS.player, own = p.weps.some((w) => w.k === e.kind);
  if (Math.random() < (e.champ ? 0.35 : own ? 0.008 : ARSENAL.has(e.kind) ? 0.014 : 0.024)) dropWeapon(e.kind, e.x, e.y);
}
function takeWeapon(l) {
  const p = GS.player, W = WEAPONS[l.k], same = p.weps.findIndex((w) => w.k === l.k); l.dead = true; AUDIO.play("level"); let sub = L(W.d_ru, W.d_en), title;
  if (same >= 0) { const w = p.weps[same]; if (w.star < 5) w.star++; w.lv = Math.max(w.lv, l.lv); title = wepName(w); sub = L("Усилено: +22% урона", "Upgraded: +22% damage"); }
  else { const w = { k: l.k, star: l.star, lv: l.lv, n: 0 }; if (p.weps.length < 2) { p.weps.push(w); p.wi = p.weps.length - 1; } else { const old = p.weps[p.wi]; if (old.k) GS.floor.loot.push({ x: p.x, y: p.y + 40, k: old.k, star: old.star, lv: old.lv, t: -2 }); p.weps[p.wi] = w; } title = wepName(w); }
  const fresh = ARSENAL.add(l.k); if (fresh) SAVE.set("sparks", META.sparks() + 3); GS.wepCard = { k: l.k, title, sub, fresh, t: 4.2 }; p.basic.cd = 0; burst(p.x, p.y - 30, hexOr(W.el), 26, 260);
}
function swapWeapon() { const p = GS.player; if (GS.mode !== "play" || !p || p.weps.length < 2) return; p.wi = 1 - p.wi; p.basic.cd = Math.max(p.basic.cd, 0.15); AUDIO.play("card"); text(p.x, p.y - 78, wepName(p.weps[p.wi]), [255, 224, 150], true); }
const wepIcon = (c2, k, x, y, r, frame = "item") => { const W = WEAPONS[k]; if (W) neonIcon(c2, "w" + k + frame, W.g, elemCol(W.el), mixc(elemCol(W.el), [255, 255, 255], 0.55), frame, x, y, r); };
const melee = (f) => f === "arc" || f === "spin" || f === "slam" || f === "thrust";
function wepRange(W) { return W.form === "arc" || W.form === "spin" ? W.R + 45 : W.form === "slam" ? W.dist + W.R * 0.8 : W.form === "thrust" || W.form === "beam" ? W.len * 0.95 : W.form === "chain" ? W.range : 640; }

// удар трофейным оружием
const SHIFT = ["F", "W", "I", "E", "A", "L"];
function fireWeapon(w, ang, tgt) {
  const p = GS.player, B = p.basic, W = WEAPONS[w.k], el = W.shift ? SHIFT[(w.n || 0) % 6] : W.el, col = elemCol(el), f = FAM[el], add = B.count || 0, d = W.dmg * p.dmgMult * Math.pow(1.25, B.dmg) * wepPow(w);
  w.n = (w.n || 0) + 1; const sp = w.n % W.ev === 0, x = p.x, y = p.y, fx = { basic: true, el, burn: W.burn, slow: W.slow, stun: W.stun || (W.stunCh && Math.random() < W.stunCh ? 0.5 : 0), knock: W.knock }, big = melee(W.form) || W.form === "beam" || W.form === "zone" ? 1 + add * 0.14 : 1;
  const area = (cx, cy, R, dm, o = {}) => { for (const e of near({ x: cx, y: cy }, R)) hitEnemy(e, dm, Object.assign({}, fx, o)); };
  const line = (a, len, wid, dm) => { for (const e of GS.enemies) { const u = (e.x - x) * Math.cos(a) + (e.y - y) * Math.sin(a), v = Math.abs(-(e.x - x) * Math.sin(a) + (e.y - y) * Math.cos(a)); if (u > -10 && u < len + e.r && v < wid / 2 + e.r) hitEnemy(e, dm, fx); } };
  const bolt = (a, dm, o = {}) => shoot(x, y - 22, a, Object.assign({ dmg: dm, speed: W.speed || 600, size: W.size || 8, col, shape: W.shape || "orb", pierce: W.pierce || 1, explode: W.explode, burn: W.burn, slow: W.slow, homing: W.homing, returning: W.returning, knock: W.knock > 0 ? W.knock : 0, life: W.life || 1.1, basic: true, el, zone: W.pool ? { radius: 58, dur: 2.4, dps: d * 0.4, visual: W.pool, slow: W.pool === "mire" ? [0.6, 0.5] : null } : null }, o));
  if (W.form === "arc") for (let h = 0; h < W.hits; h++) later(h * 0.09, () => { const R = W.R * big; (GS.slashes = GS.slashes || []).push({ a: ang, R, arc: W.arc, col, t: 0, d: (w.n + h) % 2 ? 1 : -1, fam: f }); hitProps(p.x + Math.cos(ang) * R * 0.6, p.y + Math.sin(ang) * R * 0.6, R * 0.55); for (const e of GS.enemies) { const D = Math.hypot(e.x - p.x, e.y - p.y); if (D > R + e.r) continue; let q = Math.atan2(e.y - p.y, e.x - p.x) - ang; q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); if (q < W.arc / 2 + 0.3) { hitEnemy(e, d, Object.assign({}, fx, { knock: W.knock > 0 ? W.knock : 0 })); if (W.knock < 0 && !e.boss) { e.kx = (p.x - e.x) / (D || 1) * -W.knock; e.ky = (p.y - e.y) / (D || 1) * -W.knock; } if (W.leech) leech(W.leech); } } if (W.wave) shoot(p.x, p.y - 18, ang, { dmg: d * 0.55, speed: 620, size: 20, col, shape: "wave", pierce: 99, life: 0.55, basic: true, el }); });
  else if (W.form === "spin") { const R = W.R * big; (GS.slashes = GS.slashes || []).push({ a: ang, R, arc: 6.2, col, t: 0, d: 1, fam: f }); hitProps(x, y, R * 0.8); area(x, y, R, d); }
  else if (W.form === "slam") { const R = W.R * big, sx = x + Math.cos(ang) * W.dist, sy = y + Math.sin(ang) * W.dist; later(0.1, () => { nova(sx, sy, R, f, 0, { vis: true, t: 0.28 }); decal(sx, sy, R * 0.6, f); GS.shake = Math.max(GS.shake, 3.5); hitProps(sx, sy, R * 0.8); area(sx, sy, R, d); AUDIO.play("boom"); }); }
  else if (W.form === "thrust") { const len = W.len * big; (GS.slashes = GS.slashes || []).push({ a: ang, R: len, w: W.wid, thrust: true, col, t: 0, d: 1, fam: f }); hitProps(x + Math.cos(ang) * 60, y + Math.sin(ang) * 60, 40); line(ang, len, W.wid, d); }
  else if (W.form === "beam") { const cast = (a) => { let len = 0; while (len < W.len && field(GS.floor, x + Math.cos(a) * len, y + Math.sin(a) * len) < 0.5) len += 24; GS.beams.push({ x1: x + Math.cos(a) * 24, y1: y - 22, x2: x + Math.cos(a) * len, y2: y - 18 + Math.sin(a) * len, col, life: 0.26, wide: true, straight: W.wid * big, fam: f }); line(a, len, W.wid * big, d); }; cast(ang); if (sp) for (let k = 1; k < 4; k++) cast(ang + k * 1.5708); GS.shake = Math.max(GS.shake, 1.5); }
  else if (W.form === "chain") { let c = { x, y: y - 24 }; const seen = new Set(); for (let j = 0; j <= W.jumps + add; j++) { let n = null, bd = (j ? 230 : W.range) ** 2; for (const e of GS.enemies) if (!seen.has(e) && !e.hid) { const q = dist2(e, c); if (q < bd) { bd = q; n = e; } } if (!n) break; seen.add(n); GS.beams.push({ x1: c.x, y1: c.y, x2: n.x, y2: n.y - n.r, col, life: 0.26, fam: f }); hitEnemy(n, d * Math.pow(0.9, j), fx); c = { x: n.x, y: n.y - n.r }; } }
  else if (W.form === "zone") addZone({ x: tgt.x, y: tgt.y, r: W.r * big, dur: W.dur, dps: d, col, slow: W.slow, kind: W.kind, src: { fam: f, els: [el] } });
  else { const n = W.n + add; for (let i = 0; i < n; i++) bolt(ang + (n > 1 ? (i / (n - 1) - 0.5) * (W.spread || 0.12 * n) : 0), d); }
  if (sp) wepSpecial(W, { p, x, y, ang, tgt, d, col, el, f, area, bolt, line });
  p.basic.cd = W.cd * 0.85 / (1 + 0.15 * (B.rate || 0)); AUDIO.play(W.form === "chain" || W.form === "beam" ? "zap" : "shot");
}
function wepSpecial(W, c) {
  const { p, x, y, ang, tgt, d, col, el, f, area, bolt } = c, s = W.sp, ringOfBolts = (n, dm, o) => { for (let i = 0; i < n; i++) bolt(ang + i / n * 6.283, dm, o); };
  if (s === "frenzy") for (let i = 0; i < 4; i++) later(0.08 + i * 0.07, () => { (GS.slashes = GS.slashes || []).push({ a: ang + i * 1.57, R: W.R * 1.35, arc: 2.4, col, t: 0, d: i % 2 ? 1 : -1, fam: f }); area(p.x, p.y, W.R * 1.35, d * 0.6); });
  else if (s === "fan") for (let i = -4; i <= 4; i++) shoot(x, y - 20, ang + i * 0.17, { dmg: d * 0.8, speed: 800, size: 9, col, shape: W.shape || "blade", pierce: 3, life: 0.7, basic: true, el });
  else if (s === "split" || s === "cluster") ringOfBolts(6, d * 0.5, { speed: 340, life: 0.55, size: 8, zone: null });
  else if (s === "curse") { nova(x, y, 260, f, d * 0.6, { curse: 5 }); }
  else if (s === "quake") { for (let r = 1; r <= 3; r++) later(r * 0.13, () => { for (let i = 0; i < 4 + r * 3; i++) { const a = i / (4 + r * 3) * 6.283 + r; GS.strikes.push({ x: x + Math.cos(a) * r * 82, y: y + Math.sin(a) * r * 70, r: 54, delay: 0.08, t: 0, dmg: d * 0.55, col, kind: "spike", stun: 0.6, small: true, src: { fam: f } }); } GS.shake = 6; }); }
  else if (s === "heal") { p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.025); ring(x, y - 20, 70, [140, 255, 200], 0.4); }
  else if (s === "bloom") { p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.02); nova(tgt.x, tgt.y, 130, "life", d * 0.9, { slow: [0.5, 1.5] }); }
  else if (s === "pierce") for (const k of [-0.35, 0.35]) { (GS.slashes = GS.slashes || []).push({ a: ang + k, R: W.len, w: W.wid, thrust: true, col, t: 0, d: 1, fam: f }); c.line(ang + k, W.len, W.wid, d * 0.8); }
  else if (s === "pools") for (let i = 0; i < 3; i++) addZone({ x: tgt.x + rnd(-80, 80), y: tgt.y + rnd(-60, 60), r: 62, dur: 3, dps: d * 0.9, col, kind: "mire", src: { fam: f } });
  else if (s === "ring") nova(x, y, 240, f, d * 1.2, { stun: 0.6 });
  else if (s === "guard") { p.shield = Math.min(40 + p.lvl * 2, (p.shield || 0) + 10 + p.lvl); ring(x, y - 20, 60, [170, 210, 255], 0.4); }
  else if (s === "summon") { if (GS.summons.length < 6) GS.summons.push({ x: x + rnd(-50, 50), y, hp: 1, t: 9, dmg: d * 0.9, rate: 0.6, area: 52, col, cd: 0, r: 18, rec: RECIPE_BY_ID.golem, src: { fam: f } }); }
  else if (s === "bind") for (const e of near({ x: x + Math.cos(ang) * 90, y: y + Math.sin(ang) * 90 }, 120)) { if (!e.boss) e.stun = Math.max(e.stun, 1.3); }
  else if (s === "spin") { (GS.slashes = GS.slashes || []).push({ a: ang, R: 170, arc: 6.2, col, t: 0, d: 1, fam: f }); area(x, y, 170, d * 1.2); }
  else if (s === "roots") for (let i = 1; i <= 7; i++) GS.strikes.push({ x: x + Math.cos(ang) * i * 54, y: y + Math.sin(ang) * i * 54, r: 46, delay: 0.06 * i, t: 0, dmg: d * 0.8, col, kind: "spike", stun: 0.9, small: true, src: { fam: f } });
  else if (s === "volley") for (const k of [-0.22, 0.22]) bolt(ang + k, d * 0.8);
  else if (s === "jackpot") ringOfBolts(14, d * 0.8, {});
  else if (s === "web") addZone({ x: tgt.x, y: tgt.y, r: 120, dur: 3.5, dps: d * 0.4, col, slow: [0.25, 0.6], kind: "web", src: { fam: f } });
  else if (s === "erupt") { nova(tgt.x, tgt.y, 135, "fire", d * (W.boss ? 1.6 : 3.2), { burn: [8, 3], knock: 160 }); decal(tgt.x, tgt.y, 90, "fire"); }
  else if (s === "freeze") nova(x, y, 200, "cold", d * 0.7, { stun: 1.2, freeze: true });
  else if (s === "tide") nova(x, y, 300, "water", d * 1.1, { knock: 420, slow: [0.5, 2], t: 0.6 });
}

// ================================================================ чемпионы: чем глубже, тем больше свойств
const AFFIX = { swift: ["Быстрый", "Swift", [120, 255, 230]], armored: ["Бронированный", "Armored", [180, 200, 235]], volatile: ["Взрывной", "Volatile", [255, 150, 60]], splitter: ["Делящийся", "Splitting", [140, 255, 120]], stormy: ["Грозовой", "Stormy", [255, 236, 110]], leecher: ["Целитель", "Mender", [255, 120, 200]] };
function giveAffix(e, fi, keeper) { const n = Math.min(3, (keeper ? 1 : 0) + (fi >= 2 ? 1 : 0) + (fi >= 6 ? 1 : 0)); e.aff = Object.keys(AFFIX).sort(() => Math.random() - 0.5).slice(0, n); if (e.aff.includes("swift")) e.speed *= 1.35; if (keeper) { e.hp = e.maxhp = e.hp * 1.5; e.r *= 1.12; } }
function affixTick(e, dt, d) {
  if (!e.aff || !e.aff.length || d > 640) return; e.aft = (e.aft ?? 2) - dt; if (e.aft > 0) return; e.aft = 3.2 / HEAT.pace(); const p = GS.player;
  if (e.aff.includes("stormy")) for (let i = 0; i < 3; i++) warnAt(p.x + p.dirx * 80 * i + rnd(-30, 30), p.y + p.diry * 80 * i + rnd(-30, 30), 50, 0.85 + i * 0.16, "lightning", [255, 236, 110], e.dmg * 0.8);
  if (e.aff.includes("leecher")) { ring(e.x, e.y - 10, 210, [255, 120, 200], 0.5); for (const q of near(e, 210)) if (!q.boss) q.hp = Math.min(q.maxhp, q.hp + q.maxhp * 0.14); }
}
function affixDeath(e) { if (!e.aff) return; const x = e.x, y = e.y; if (e.aff.includes("volatile")) { warnAt(x, y, 130, 0.85, "geyser", [255, 130, 50], e.dmg * 1.1); for (let i = 0; i < 6; i++) warnAt(x + Math.cos(i * 1.047) * 150, y + Math.sin(i * 1.047) * 120, 60, 1.1, "geyser", [255, 130, 50], e.dmg * 0.8); } if (e.aff.includes("splitter")) for (let i = 0; i < 4; i++) { const q = freeNear(x + rnd(-40, 40), y + rnd(-40, 40), 12); if (q) { const s = spawnEnemy(e.kind, q[0], q[1]); s.hp = s.maxhp = s.hp * 0.7; s.hunt = true; } } }
