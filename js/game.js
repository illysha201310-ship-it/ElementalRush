// Логика боя: герой, атаки, способности из рецептов, рывок по стихии, враги, боссы, волны, карточки.
"use strict";
const ARENA = { w: 2400, h: 1600 };
const GS = { mode: "menu", t: 0 };
const ORDER = DATA.order, MAXLVL = DATA.maxLvl;
const RECIPE_BY_ID = {}; DATA.recipes.forEach((r) => (RECIPE_BY_ID[r.id] = r));
const recElems = (r) => r.seq || r.combo;

// ---------------------------------------------------------------- рецепты (перенос evolution.py)
const _cnt = (s) => { const c = {}; for (const ch of s) c[ch] = (c[ch] || 0) + 1; return c; };
const _subseq = (sm, big) => { let i = 0; for (const ch of big) if (ch === sm[i]) i++; return i === sm.length; };
function _fits(r, seq) {
  if (r.seq) return _subseq(r.seq, seq);
  const have = _cnt(seq), need = _cnt(r.combo);
  return Object.keys(need).every((e) => (have[e] || 0) >= need[e]);
}
const _rawC = new Map();
function resolveRaw(seq) {
  if (_rawC.has(seq)) return _rawC.get(seq);
  let res = null;
  for (const r of DATA.recipes) if (r.seq === seq) { res = [r, 1]; break; }
  if (!res) {
    const key = [...seq].sort().join("");
    for (const r of DATA.recipes) if (r.combo && [...r.combo].sort().join("") === key) { res = [r, 1]; break; }
  }
  if (!res) {
    let best = null;
    for (const r of DATA.recipes) {
      if (r.exact || !_fits(r, seq)) continue;
      const sc = (recElems(r).includes(seq[seq.length - 1]) ? 100 : 0) + recElems(r).length;
      if (!best || sc > best[0]) best = [sc, r];
    }
    const r = best ? best[1] : DATA.recipes[0];
    res = [r, 1 + seq.length - recElems(r).length];
  }
  _rawC.set(seq, res);
  return res;
}
function resolve(seq) {
  if (!seq) return [null, 0];
  let cur = null, lvl = 0;
  for (let i = 1; i <= seq.length; i++) {
    const [r, l] = resolveRaw(seq.slice(0, i));
    if (!cur || recElems(r).length > recElems(cur).length) { cur = r; lvl = l; } else lvl += 1;
  }
  return [cur, Math.min(MAXLVL, lvl)];
}
function recColor(r) {
  const es = recElems(r); let c = [0, 0, 0];
  for (const e of es) { const k = hexRGB(DATA.elements[e].color); c = [c[0] + k[0], c[1] + k[1], c[2] + k[2]]; }
  return [c[0] / es.length, c[1] / es.length, c[2] / es.length];
}

// ---------------------------------------------------------------- новая игра
function newGame(cls, fromMenu = false, resume = false) {
  const runsBefore = SAVE.get("runs", 0); SAVE.set("runs", runsBefore + 1); if (!resume) clearRun();
  GS.firstRun = runsBefore === 0; GS.newBest = false;
  const H = HEROES[cls];
  GS.player = { dirx: 0, diry: 0, x: 0, y: 0, r: 16, cls, face: 1, t: 0, atk: 0, hp: H.hp, maxhp: H.hp, baseSpeed: H.speed, inv: 0,
    dashCd: 0, charges: 2, dashT: 0, dvx: 0, dvy: 0, lvl: 1, xp: 0, counts: {}, perks: {}, basic: { cd: 0, count: 0, dmg: 0, rate: 0 },
    curseUntil: 0, invis: 0, hurtFlash: 0, items: [], coins: 0, weps: [{ k: null, star: 0, lv: 0, n: 0 }], wi: 0, ult: 0 };
  GS.novas = []; GS.slashes = []; GS.hits = []; GS.sigils = []; GS.decals = []; GS.toast = null; GS.wepCard = null; GS.ultFx = null; GS.log = null; GS.desc = null; GS.near = null; GS.rxAt = []; GS.rxSay = {}; GS.rxCount = 0;
  // мета-прогресс: снимок постоянных улучшений на этот забег
  GS.elm = Object.assign({}, ELM.all()); GS.later = []; GS.ghosts = []; GS.endless = false; GS.haz = []; GS.intro = null; GS.flash = 0; GS.diff = MODES[modeId()]; HEAT.start();
  GS.meta = META.bonus(); GS.meta.hp += ELM.harmony(); GS.player.rerolls = GS.meta.rerolls;
  GS.bossKills = 0; GS.runSparks = 0; GS.sparksBase = 0; GS.sparksDoubled = false;
  GS.branches = []; GS.abilities = []; GS.extra = [];
  GS.enemies = []; GS.projs = []; GS.zones = []; GS.strikes = []; GS.parts = []; GS.texts = []; GS.gems = []; GS.beams = []; GS.rings = []; GS.summons = [];
  GS.wave = 0; GS.biome = 0; GS.spawnLeft = 0; GS.spawnT = 0; GS.waveDelay = 2.5; GS.kills = 0; GS.time = 0; GS.banner = null; GS.shake = 0;
  GS.cardQueue = []; GS.cards = null; GS.boss = null; GS.combo = 0; GS.comboT = 0; GS.hitstop = 0; GS.spawnFx = [];
  setFloor(0);
  GS.cardQueue = [];
  recalc();
  GS.cardQueue.push("start");   // первая карточка — первая стихия
  GS.drone = null;
  // Первый забег — сразу в бой; пролог показываем позже, когда игрок сам начинает забег из меню (уже «зацепился»).
  if (!SAVE.get("storySeen", false) && runsBefore > 0 && fromMenu) { SAVE.set("storySeen", true); GS.mode = "story"; GS.storyI = 0; GS.storyT = 0; }
  else { GS.mode = "play"; openCards(); }
}
function elemsAvail() { return ORDER.concat(GS.extra); }

// ---------------------------------------------------------------- характеристики героя
function recalc() {
  const p = GS.player, c = p.counts, pk = p.perks, H = HEROES[p.cls];
  const n = (e) => c[e] || 0;
  const old = p.maxhp;
  const mb = GS.meta || META.bonus({});
  p.maxhp = Math.round(H.hp + mb.hp + 12 * n("E") + 10 * n("N") + 25 * (pk.hp || 0));
  p.hp = Math.min(p.maxhp, p.hp + Math.max(0, p.maxhp - old));
  p.dmgMult = (1 + 0.06 * n("F") + 0.03 * n("D") + 0.03 * n("L")) * (1 + 0.15 * (pk.dmg || 0)) * (p.cls === "mage" ? 1.1 : 1) * mb.dmg;
  p.speed = p.baseSpeed * 1.06 * (1 + 0.04 * n("A") + 0.1 * (pk.speed || 0)) * mb.speed;
  p.cdr = Math.max(0.4, (1 - 0.03 * n("A")) * Math.pow(0.9, pk.cdr || 0));
  p.regen = 0.25 * n("W") + 0.5 * n("N") + 0.5 * (pk.regen || 0);
  p.crit = Math.min(0.5, 0.04 * n("C") + (p.cls === "archer" ? 0.12 : 0));
  p.lifesteal = 0.012 * n("D") + 0.01 * n("K");
  p.stunChance = Math.min(0.3, 0.05 * n("L"));
  p.magnet = 110 * (1 + 0.5 * (pk.magnet || 0));
  p.dashMax = 2 + (pk.dash || 0) + (dashKind() === "A" ? 1 : 0);
  p.armor = Math.min(0.5, 0.02 * n("E") + 0.06 * (pk.armor || 0) + (p.cls === "warrior" ? 0.18 : p.cls === "duelist" ? 0.08 : 0));
  const it = (k) => (p.items || []).includes(k);
  if (it("lens")) p.dmgMult *= 1.2;
  if (it("boots")) p.speed *= 1.15;
  if (it("hourglass")) p.cdr *= 0.85;
  if (it("cat")) p.crit += 0.1;
  if (it("horn")) p.dashMax += 1;
  if (it("heart")) p.maxhp += 30;
  if (it("star")) p.maxhp += 20;
  if (it("magnet")) p.magnet *= 2.5;
  if (it("fang")) p.lifesteal += 0.04;
  for (const a of GS.abilities) refreshAbility(a);
}

// ---------------------------------------------------------------- способности
function makeAbility(seq) {
  const [r, lvl] = resolve(seq);
  const a = { seq, rec: r, lvl, id: r.id, b: r.id === "avatar" ? "avatar" : r.b, cd: rnd(0.2, 0.6), p: {}, orbA: rnd(0, 6), orbHit: new Map(),
    color: recColor(r), casts: 0 };
  refreshAbility(a);
  return a;
}
function refreshAbility(a) {
  const [r, lvl0] = resolve(a.seq), bn = elemBonus(r), lvl = Math.min(MAXLVL + 1, lvl0 + bn.lvl);
  { const c = _cnt(recElems(r)); a.fam = FAM[Object.keys(c).sort((x, y) => c[y] - c[x])[0]]; }
  a.els = [...new Set(recElems(r))];
  if (r.id !== a.id) { a.rec = r; a.id = r.id; a.b = r.id === "avatar" ? "avatar" : r.b; a.color = recColor(r); }
  a.lvl = lvl;
  const p = JSON.parse(JSON.stringify(r.p));
  for (const k in r.lvl) p[k] = (p[k] || 0) + r.lvl[k] * (lvl - 1);
  const pw = (1 + 0.15 * (lvl - 1)) * GS.player.dmgMult * bn.dmg * (BAL[r.id] || 1);
  if (p.zone) p.zone.dps = (p.zone.dps || 0) * pw;
  if (p.strikes) p.strikes[1] *= pw;
  if (p.radius) p.radius *= bn.rad; if (p.explode) p.explode *= bn.rad;
  for (const k of ["dmg", "dps", "aura_dps"]) if (p[k]) p[k] *= pw;
  if (p.cd) p.cd *= GS.player.cdr * bn.cd;
  if (p.radius > 280) p.radius = 280;
  for (const k of ["count", "jumps", "ring_bolts", "pierce", "burst"]) if (p[k]) p[k] = Math.floor(p[k]);
  a.p = p;
}
function rebuildAbilities() {
  const old = new Map(GS.abilities.map((a) => [a.seq.slice(0, 1) + GS.abilities.indexOf(a), a]));
  GS.abilities = GS.branches.map((seq, i) => {
    const prev = GS.abilities[i];
    if (prev) { prev.seq = seq; refreshAbility(prev); return prev; }
    return makeAbility(seq);
  });
  const c = {};
  for (const s of GS.branches) for (const ch of s) c[ch] = (c[ch] || 0) + 1;
  GS.player.counts = c;
  recalc();
}

// ---------------------------------------------------------------- поиск целей
function nearestEnemy(x, y, maxR = 1e9) {
  let best = null, bd = maxR * maxR;
  for (const e of GS.enemies) { if (e.hid || e.dead) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
function aimPoint() {
  const p = GS.player;
  if (CFG.device === "pc") return [IN.mx / zoom() + GS.cam.x, IN.my / zoom() + GS.cam.y];
  const e = nearestEnemy(p.x, p.y, 700);
  return e ? [e.x, e.y] : [p.x + p.face * 100, p.y];
}
function clusterTarget(range) {
  const p = GS.player; let best = null, bs = -1;
  for (const e of GS.enemies) {
    if (e.hid || (e.x - p.x) ** 2 + (e.y - p.y) ** 2 > range * range) continue;
    let s = 0; for (const o of GS.enemies) if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 120 * 120) s++;
    if (s > bs) { bs = s; best = e; }
  }
  return best;
}

// ---------------------------------------------------------------- урон
// Лечение от ударов ограничено запасом: 2 + 1.5% здоровья в секунду, иначе вампиризм делает героя бессмертным.
function leech(v) { const p = GS.player, k = Math.min(v, p.leech ?? 0); p.leech = (p.leech ?? 0) - k; p.hp = Math.min(p.maxhp, p.hp + k); }
function hitEnemy(e, dmg, o = {}) {
  if (e.dead) return 0;
  const p = GS.player;
  if (e.sleep && e.camp) wakeCamp(e.camp);
  const fk = famMul(e, o); dmg *= talentMul(e, o) * fk; if (e.aff && e.aff.includes("armored")) dmg *= 0.6;
  if (o.basic) { const w = curWep(); if (w && w.k === "hunter" && e.hp > e.maxhp * 0.7) dmg *= 1.5; }
  if (e.kind === "shieldbearer" && !o.proc && e.stun <= 0 && (p.x < e.x) === (e.face !== 1) && Math.random() < 0.5) dmg *= 0.5;      // щит гасит часть ударов спереди
  let crit = Math.random() < p.crit + (hasTalent(o.src, "C") ? 0.1 : 0);
  if (crit) { dmg *= 2; GS.hitstop = Math.max(GS.hitstop, 0.025); }
  if (e.curseUntil > GS.time) dmg *= 1.3;
  dmg *= 1 + Math.min(0.3, GS.combo * 0.006);
  e.hp -= dmg; if (!o.zone) if (!(e.flash > -0.28)) e.flash = 0.1;
  const hf = hitFam(o); if (!o.zone && !o.rx) glowHit(e.x, e.y - e.r * 0.8, hf || "light", crit ? 1.5 : 0.9);
  if (GS.parts.length < 300 && !o.zone) for (let i = 0; i < 2; i++) { const a = rnd(0, 6.283); GS.parts.push({ x: e.x, y: e.y - e.r * 0.6, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, life: 0.18, max: 0.18, col: [255, 250, 220], size: 2.2, g: true }); }
  if (o.burn) { e.burnDps = Math.max(e.burnT > 0 ? e.burnDps : 0, o.burn[0] * p.dmgMult); e.burnT = Math.max(e.burnT, o.burn[1]); }
  if (o.slow) { e.slow = Math.min(e.slowT > 0 ? e.slow : 1, o.slow[0]); e.slowT = Math.max(e.slowT, o.slow[1]); }
  if (o.stun || Math.random() < p.stunChance * (o.basic ? 0.5 : 1)) { const s = (o.stun || 0.4) * (e.boss ? 0.15 : e.champ ? 0.5 : 1); if (!e.boss || GS.time - (e.stunAt || -9) > 1.5) { if (e.boss) e.stunAt = GS.time; e.stun = Math.max(e.stun, s); } }
  if (o.knock && !e.boss) { const a = Math.atan2(e.y - (o.kx ?? p.y) , e.x - (o.kxx ?? p.x)); e.kx = Math.cos(a) * o.knock; e.ky = Math.sin(a) * o.knock; }
  if (o.curse) e.curseUntil = GS.time + o.curse;
  if (p.lifesteal) leech(dmg * p.lifesteal * 0.3);
  if (o.basic && p.items) {
    if (hasItem("fireheart")) { e.burnDps = Math.max(e.burnDps, 5 * p.dmgMult); e.burnT = Math.max(e.burnT, 2); }
    if (hasItem("icesoul")) { e.slow = Math.min(e.slowT > 0 ? e.slow : 1, 0.6); e.slowT = Math.max(e.slowT, 1.2); }
    if (hasItem("stormstone") && Math.random() < 0.2) { const n = nearestEnemy(e.x + 1, e.y + 1, 220); if (n && n !== e) { GS.beams.push({ x1: e.x, y1: e.y - 20, x2: n.x, y2: n.y - 20, col: [255, 236, 110], life: 0.25 }); setTimeout(() => !n.dead && hitEnemy(n, dmg * 0.5), 0); } }
    if (hasItem("mirror") && Math.random() < 0.12) setTimeout(() => !e.dead && hitEnemy(e, dmg * 0.5), 120);
  }
  if (o.basic && p.cls === "warrior") leech(0.6);
  if (o.basic && p.cls === "duelist") leech(0.5);
  {                                                                   // цифры урона по одному врагу складываются, а не сыплются кучей
    const dn = e.dn, big = crit || fk > 1.1, col = crit ? [255, 214, 90] : hf && fk > 1.1 ? mixc(FAM_COL[hf], WHITE, 0.25) : fk < 0.9 ? [150, 160, 185] : [255, 248, 230];
    if (dn && dn.life > 0.45) { dn.v += dmg; dn.s = String(Math.round(dn.v)); if (big && !dn.big) { dn.big = true; dn.col = col; } } else { text(e.x + rnd(-12, 12), e.y - e.r * 1.6 - 14, Math.round(dmg), col, big); e.dn = GS.texts[GS.texts.length - 1]; e.dn.v = dmg; }
  }
  talentHit(e, dmg, o); react(e, dmg, o);
  if (e.hp <= 0) killEnemy(e, o);
  return dmg;
}
function killEnemy(e, o) {
  if (e.dead) return;
  e.dead = true; GS.kills++; talentKill(e, o); if (e.camp) e.camp.left--; rollDrop(e); affixDeath(e); addUlt(e.boss ? 60 : e.champ ? 9 : 1.5); GS.ghosts = (GS.ghosts || []).slice(-20); GS.ghosts.push({ x: e.x, y: e.y, kind: e.kind, r: Math.round(e.r * 1.3), t: e.boss ? 0.7 : 0.22, max: e.boss ? 0.7 : 0.22 });
  if (e.champ) { for (let i = 0; i < 4; i++) { const m = roomAt(e.x, e.y) || GS.floor.out; if (m.props) m.props.push({ type: "coin", x: e.x + rnd(-30, 30), y: e.y + rnd(-30, 30), r: 10, hp: 0 }); } if (Math.random() < 0.35) GS.gems.push({ x: e.x, y: e.y, heart: true, t: 0 }); }
  GS.combo++; GS.comboT = 2.5;
  if (e.boss || GS.combo % 25 === 0) GS.hitstop = e.boss ? 0.25 : 0.06;
  burst(e.x, e.y - e.r * 0.5, e.col, e.boss ? 60 : 18, e.boss ? 380 : 230);
  ring(e.x, e.y - e.r * 0.5, e.r * 2.2, [255, 245, 225], 0.22);
  GS.shake = Math.max(GS.shake, e.boss ? 16 : 1.6);
  const xp = Math.round(((DATA.enemies[e.kind] || {}).xp || 1) * (e.champ ? 4 : 1));
  for (let i = 0; i < Math.min(8, xp); i++) GS.gems.push({ x: e.x + rnd(-14, 14), y: e.y + rnd(-14, 14), v: Math.max(1, Math.round(xp / Math.min(8, xp))), t: 0 });
  if (Math.random() < (e.boss ? 1 : 0.015)) GS.gems.push({ x: e.x, y: e.y, heart: true, t: 0 });
  if (e.kind === "slime") for (let i = 0; i < 2; i++) spawnEnemy("slimelet", e.x + rnd(-20, 20), e.y + rnd(-20, 20));
  const rm = roomAt(e.x, e.y) || GS.floor.out, cw = curWep();
  if (rm && rm.props && Math.random() < (hasItem("clover") ? 0.2 : 0.1) + (cw && cw.k === "mimic" ? 0.2 : 0)) rm.props.push({ type: "coin", x: e.x, y: e.y, r: 10, hp: 0 });
  if (rm && rm.props && e.boss) for (let i = 0; i < 10; i++) rm.props.push({ type: "coin", x: e.x + rnd(-60, 60), y: e.y + rnd(-60, 60), r: 10, hp: 0 });
  if (hasItem("bomb") && !e.boss) { ring(e.x, e.y, 70, [255, 150, 70], 0.3); for (const o of GS.enemies) if (o !== e && !o.dead && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 70 * 70) setTimeout(() => !o.dead && hitEnemy(o, 12 * GS.player.dmgMult), 0); }
  if (e.boss) {
    bossDeath(e); GS.boss = null; GS.shake = 14; AUDIO.play("boom"); GS.bossKills = (GS.bossKills || 0) + 1;
    if (GS.extra.length < DATA.extra.length) GS.cardQueue.push("unlock");
    GS.bossDown = true;
  } else AUDIO.play("hit");
}
function hurtPlayer(dmg) {
  const p = GS.player;
  if (p.inv > 0 || p.dashT > 0 || GS.mode !== "play") return;
  if (hasItem("arkshield") && !p.shieldUsed) { p.shieldUsed = true; p.inv = 0.6; ring(p.x, p.y - 20, 50, [150, 210, 255], 0.4); text(p.x, p.y - 60, L("щит!", "shield!"), [170, 220, 255], true); return; }
  if (GS.abilities.some((a) => hasTalent(a, "H")) && Math.random() < 0.1) { p.inv = 0.3; text(p.x, p.y - 60, L("мимо", "miss"), [200, 210, 230]); return; }
  dmg *= (1 - p.armor) * curMode().dmg * HEAT.dmg(); dmg = Math.min(dmg, p.maxhp * 0.6); // с полного здоровья одним ударом не убить
  if (p.shield > 0) { const s = Math.min(p.shield, dmg); p.shield -= s; dmg -= s; text(p.x, p.y - 74, "-" + Math.round(s), [150, 210, 255]); if (dmg < 0.5) { p.inv = 0.4; ring(p.x, p.y - 20, 44, [150, 210, 255], 0.3); return; } }
  GS.roomDmg = (GS.roomDmg || 0) + dmg; p.hp -= dmg; p.inv = 0.55; p.hurtFlash = 0.25; GS.shake = Math.max(GS.shake, 5);
  text(p.x, p.y - 60, "-" + Math.round(dmg), [255, 90, 90], true);
  AUDIO.play("hurt");
  if (p.hp <= 0 && hasItem("phoenix") && !p.revived) { p.revived = true; p.hp = p.maxhp * 0.5; p.inv = 2; burst(p.x, p.y - 20, [255, 170, 80], 50, 320); GS.banner = { title: L("Феникс!", "Phoenix!"), sub: L("Ты восстал из пепла", "You rose from the ashes"), t: 2 }; return; }
  if (p.hp <= 0) { p.hp = 0; GS.mode = "dead"; GS.deadT = 0; HEAT.dead(); saveBest(); clearRun(); }
}
function saveBest() { const f = (GS.floor ? GS.floor.fi : 0) + 1, b = SAVE.get("bestFloor", 0); if (f > b) { SAVE.set("bestFloor", f); if (b > 0) GS.newBest = true; } GS.bestFloor = Math.max(f, b); awardSparks(); }

// ---------------------------------------------------------------- эффекты
function burst(x, y, col, n, sp) {
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * sp; GS.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: rnd(0.3, 0.8), max: 0.8, col, size: rnd(2, 5), g: true }); }
}
function text(x, y, s, col, big) { GS.texts.push({ x, y, s: String(s), col, big, life: 0.9 }); if (GS.texts.length > 70) GS.texts.shift(); }
function ring(x, y, r, col, life = 0.35) { GS.rings.push({ x, y, r, col, life, max: life }); }

// ---------------------------------------------------------------- снаряды
function shoot(x, y, ang, o) {
  const sp = o.speed || 600;
  GS.projs.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: o.size || 7, dmg: o.dmg || 10, life: o.life || 1.4,
    pierce: o.pierce || 1, hit: new Set(), col: o.col || [255, 200, 120], shape: o.shape || "orb", friendly: o.friendly !== false,
    bs: o.bs, explode: o.explode || 0, burn: o.burn, slow: o.slow, stun: o.stun, homing: o.homing || 0, split: o.split || 0, returning: o.returning,
    knock: o.knock || 0, basic: o.basic, t: 0, curse: o.curse, src: o.src, zone: o.zone, el: o.el, rx: o.rx });
}

// ---------------------------------------------------------------- рывок, который меняется от стихии
const DASHES = {
  "": ["Рывок", "Dash"], F: ["Огненный след", "Flame Trail"], W: ["Волна прилива", "Tidal Wave"], E: ["Таран", "Ram"],
  A: ["Порыв ветра", "Gale Step"], L: ["Молния", "Lightning Blink"], D: ["Теневой шаг", "Shadow Step"], C: ["Кристальный путь", "Crystal Path"],
  K: ["Кровавый рывок", "Blood Rush"], N: ["Цепкие корни", "Root Dash"],
  S: ["Звуковой барьер", "Sound Barrier"], O: ["Вспышка", "Flash Step"], G: ["Гравитационный удар", "Gravity Slam"],
  V: ["Лавовый след", "Lava Trail"], Y: ["Песчаный вихрь", "Sand Swirl"], M: ["Стальной шквал", "Steel Flurry"],
  P: ["Ядовитый след", "Venom Trail"], I: ["Ледяной шаг", "Frost Step"], Q: ["Сейсмоудар", "Quake Slam"],
  H: ["Дымовой шаг", "Smoke Step"], T: ["Замедление времени", "Time Warp"], X: ["Шаг пустоты", "Void Step"], U: ["Дух-хранитель", "Guardian Spirit"],
};
function dashKind() {
  const c = GS.player ? GS.player.counts : {}; let best = "", bn = 0;
  for (const e of ORDER.concat(DATA.extra)) if ((c[e] || 0) > bn) { bn = c[e]; best = e; }
  return best;
}
function doDash() {
  const p = GS.player;
  if (p.charges <= 0 || p.dashT > 0) return;
  let [mx, my] = moveVector();
  if (!mx && !my) { const [ax, ay] = aimPoint(); const a = Math.atan2(ay - p.y, ax - p.x); mx = Math.cos(a); my = Math.sin(a); }
  const k = dashKind(), col = k ? hexRGB(DATA.elements[k].color) : [230, 230, 255];
  p.charges--; p.dashCd = 1.6;
  AUDIO.play("dash");
  if (k === "L") {                      // мгновенная молния: телепорт и цепь разрядов
    const sx = p.x, sy = p.y;
    for (let d = 270; d > 0; d -= 30) { if (walkable(sx + mx * d, sy + my * d, p.r)) { p.x = sx + mx * d; p.y = sy + my * d; break; } }
    GS.beams.push({ x1: sx, y1: sy - 20, x2: p.x, y2: p.y - 20, col, life: 0.25 });
    let cur = { x: p.x, y: p.y }; const hit = new Set();
    for (let j = 0; j < 4; j++) {
      let n = null, bd = 260 * 260;
      for (const e of GS.enemies) if (!hit.has(e)) { const d = (e.x - cur.x) ** 2 + (e.y - cur.y) ** 2; if (d < bd) { bd = d; n = e; } }
      if (!n) break; hit.add(n); GS.beams.push({ x1: cur.x, y1: cur.y - 20, x2: n.x, y2: n.y - 20, col, life: 0.3 });
      hitEnemy(n, 22 * p.dmgMult, { stun: 0.5 }); cur = n;
    }
    p.inv = 0.4; AUDIO.play("zap"); return;
  }
  p.dashT = k === "A" ? 0.26 : 0.18; p.dvx = mx * (k === "A" ? 1250 : 1050); p.dvy = my * (k === "A" ? 1250 : 1050);
  p.dashKind = k; p.dashHit = new Set(); p.dashTrail = 0;
  p.inv = Math.max(p.inv, p.dashT + 0.1);
  if (k === "D") { p.invis = 1.2; p.inv = 1.2; }
  if (k === "H") { p.invis = 0.9; GS.zones.push({ x: p.x, y: p.y, r: 120, dur: 3, t: 0, dps: 8 * p.dmgMult, col: [170, 170, 185], slow: [0.5, 0.6], tick: 0, friendly: true, src: { fam: FAM[k] } }); }
  if (k === "O") { ring(p.x, p.y, 150, col, 0.4); for (const e of GS.enemies) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 150 * 150) hitEnemy(e, 12 * p.dmgMult, { stun: 0.7 }); p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.04); }
  if (k === "T") { ring(p.x, p.y, 260, col, 0.6); for (const e of GS.enemies) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 260 * 260) { e.slow = 0.3; e.slowT = 2.5; } }
  if (k === "U") { p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.06); ring(p.x, p.y, 70, col, 0.5); }
}
function dashTick(dt) {
  const p = GS.player, k = p.dashKind, col = k ? hexRGB(DATA.elements[k].color) : [230, 230, 255];
  moveIn(p, p.x + p.dvx * dt, p.y + p.dvy * dt, p.r);
  for (let i = 0; i < 3; i++) GS.parts.push({ x: p.x + rnd(-8, 8), y: p.y - rnd(5, 40), vx: -p.dvx * 0.05, vy: -p.dvy * 0.05, life: 0.4, max: 0.4, col, size: rnd(3, 6), g: true });
  p.dashTrail -= dt;
  if ((k === "V" || k === "P") && p.dashTrail <= 0) { p.dashTrail = 0.05; GS.zones.push({ x: p.x, y: p.y, r: 44, dur: 2.6, t: 0, dps: (k === "V" ? 24 : 18) * p.dmgMult, col, burn: k === "V" ? [6, 2] : [5, 3], tick: 0, friendly: true, src: { fam: FAM[k] } }); }
  if (k === "F" && p.dashTrail <= 0) { p.dashTrail = 0.045; GS.zones.push({ x: p.x, y: p.y, r: 46, dur: 2.2, t: 0, dps: 18 * p.dmgMult, col: [255, 120, 50], kind: "fire", tick: 0, friendly: true, src: { fam: FAM[k] } }); }
  if (k === "C" && p.dashTrail <= 0) { p.dashTrail = 0.06; GS.strikes.push({ x: p.x, y: p.y, r: 60, delay: 0.55, t: 0, dmg: 26 * p.dmgMult, col: [220, 150, 255], kind: "crystal", src: { fam: "earth" } }); }
  for (const e of GS.enemies) {
    if (p.dashHit.has(e) || (e.x - p.x) ** 2 + (e.y - p.y) ** 2 > (e.r + 40) ** 2) continue;
    p.dashHit.add(e);
    const base = 10 * p.dmgMult;
    if (k === "W") hitEnemy(e, base, { slow: [0.5, 2], knock: 260 });
    else if (k === "E") hitEnemy(e, base * 2, { stun: 1.0 });
    else if (k === "K") { hitEnemy(e, base * 1.5); p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.03); }
    else if (k === "N") hitEnemy(e, base, { stun: 1.5 });
    else if (k === "I") hitEnemy(e, base, { stun: 1.1, slow: [0.5, 2] });
    else if (k === "X") { if (e.hp < e.maxhp * 0.18 && !e.boss) hitEnemy(e, e.hp + 1); else hitEnemy(e, base * 2); }
    else if (k === "D") hitEnemy(e, base, { curse: 4 });
    else if (k) hitEnemy(e, base);
  }
  p.dashT -= dt;
  if (p.dashT <= 0) {                   // финал рывка
    if (k === "E") { ring(p.x, p.y, 150, col, 0.4); GS.shake = 6; for (const e of GS.enemies) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 150 * 150) hitEnemy(e, 20 * p.dmgMult, { stun: 0.8 }); AUDIO.play("boom"); }
    if (k === "A") for (let i = 0; i < 10; i++) shoot(p.x, p.y - 20, i / 10 * 6.283, { dmg: 9 * p.dmgMult, speed: 700, size: 6, col: [190, 245, 230], shape: "blade", pierce: 2, life: 0.6 });
    if (k === "W") ring(p.x, p.y, 120, col, 0.4);
    if (k === "S" || k === "Q") { const R = k === "Q" ? 190 : 160; ring(p.x, p.y, R, col, 0.45); GS.shake = 7; for (const e of GS.enemies) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < R * R) hitEnemy(e, (k === "Q" ? 26 : 14) * p.dmgMult, { stun: k === "S" ? 1.0 : 0.6, knock: 180 }); AUDIO.play("boom"); }
    if (k === "G") { ring(p.x, p.y, 240, col, 0.5); GS.shake = 8; for (const e of GS.enemies) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 260 * 260 && !e.boss) { moveIn(e, p.x + (e.x - p.x) * 0.25, p.y + (e.y - p.y) * 0.25, e.r * 0.6); hitEnemy(e, 22 * p.dmgMult, { stun: 0.5 }); } AUDIO.play("boom"); }
    if (k === "Y") { GS.zones.push({ x: p.x, y: p.y, r: 140, dur: 2.5, t: 0, dps: 14 * p.dmgMult, col, slow: [0.45, 0.8], tick: 0, friendly: true, src: { fam: FAM[k] }, move: 60, ang: 0 }); }
    if (k === "M") for (let i = 0; i < 8; i++) shoot(p.x, p.y - 20, i / 8 * 6.283, { dmg: 14 * p.dmgMult, speed: 820, size: 7, col: [220, 228, 240], shape: "blade", pierce: 3, life: 0.6 });
  }
}

// ---------------------------------------------------------------- основная атака
function basicAttack(dt) {
  const p = GS.player, B = p.basic;
  B.cd -= dt;
  if (B.cd > 0) return;
  const [ax, ay] = aimPoint(), wp = curWep(), W = wp && WEAPONS[wp.k], bk = dashKind(), bel = bk || undefined, bcol = (c) => (bk ? mixc(elemCol(bk), c, 0.35) : c);
  const range = W ? wepRange(W) : p.cls === "archer" || p.cls === "mage" ? 650 : 150;
  let near = nearestEnemy(p.x, p.y, range), ang = Math.atan2(ay - (p.y - 20), ax - p.x);
  if (!near) {   // врагов нет — герой сам бьёт ящики и горшки рядом
    near = nearestProp(p.x, p.y, Math.min(420, range));
    if (!near) return;
    ang = Math.atan2(near.y - 10 - (p.y - 20), near.x - p.x);
  }
  const rate = 0.85 / (1 + 0.15 * B.rate), dm = p.dmgMult * Math.pow(1.25, B.dmg);
  p.face = Math.cos(ang) >= 0 ? 1 : -1; p.atk = 1;
  if (W) { fireWeapon(wp, W.form === "bolt" || W.form === "beam" ? ang : Math.atan2(near.y - p.y, near.x - p.x), near); return; }
  if (p.cls === "warrior" || p.cls === "duelist") {
    const R = p.cls === "warrior" ? 105 : 82, arc = p.cls === "warrior" ? 1.9 : 2.4, dmg = (p.cls === "warrior" ? 30 : 13) * dm;
    const hits = p.cls === "duelist" ? 2 : 1;
    const a0 = Math.atan2(near.y - p.y, near.x - p.x);
    hitProps(p.x + Math.cos(a0) * R * 0.6, p.y + Math.sin(a0) * R * 0.6, R * 0.6);
    for (let h = 0; h < hits; h++) setTimeout(() => {
      if (GS.mode !== "play") return;
      GS.slashes.push({ a: a0, R, arc, col: bcol(p.cls === "warrior" ? [255, 240, 220] : [255, 170, 210]), t: 0, d: h ? -1 : 1, fam: "light" });
      for (const e of GS.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d > R + e.r) continue;
        let da = Math.atan2(e.y - p.y, e.x - p.x) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < arc / 2 + 0.3) hitEnemy(e, dmg, { knock: p.cls === "warrior" ? 160 : 60, basic: true, el: bel });
      }
    }, h * 110);
    for (let i = 0; i < B.count; i++) shoot(p.x, p.y - 20, a0 + (i - (B.count - 1) / 2) * 0.25, { dmg: dmg * 0.6, speed: 650, size: 9, col: bcol([255, 240, 210]), shape: "blade", pierce: 3, life: 0.5, basic: true, el: bel });
    B.cd = (p.cls === "warrior" ? 0.78 : 0.34) * rate;
    AUDIO.play("shot");
  } else if (p.cls === "archer") {
    const n = 1 + B.count;
    for (let i = 0; i < n; i++) shoot(p.x, p.y - 22, ang + (i - (n - 1) / 2) * 0.12, { dmg: 17 * dm, speed: 880, size: 6, col: bcol([240, 230, 190]), shape: "arrow", pierce: 2, life: 1.0, basic: true, el: bel });
    B.cd = 0.42 * rate; AUDIO.play("shot");
  } else {
    const n = 1 + B.count;
    for (let i = 0; i < n; i++) shoot(p.x, p.y - 30, ang + (i - (n - 1) / 2) * 0.16, { dmg: 19 * dm, speed: 560, size: 9, col: bcol([255, 170, 80]), shape: "comet", explode: 55, burn: [4, 2], life: 1.3, basic: true, el: bel || "F" });
    B.cd = 0.7 * rate; AUDIO.play("shot");
  }
}

// ---------------------------------------------------------------- способности (поведения рецептов)
function addZone(o) { if (GS.zones.length > 45) GS.zones.splice(GS.zones.findIndex((z) => z.friendly), 1); GS.zones.push(Object.assign({ t: 0, tick: 0, friendly: true, move: 0, ang: rnd(0, 6) }, o)); }
function leaveZone(Z, x, y, col, src) { if (Z) addZone({ x, y, r: Z.radius, dur: Z.dur, dps: Z.dps, col, slow: Z.slow, burn: Z.burn, kind: Z.visual, src }); }
function abilityTick(a, dt) {
  const p = GS.player, P = a.p;
  if (a.b === "orbit") return orbitTick(a, dt);
  if (a.b === "avatar") return avatarTick(a, dt);
  a.cd -= dt;
  if (a.cd > 0) return;
  const rng = P.range || 560;
  const tgt = nearestEnemy(p.x, p.y, rng);
  if (!tgt && !["shield", "summon"].includes(a.b)) { a.cd = 0.15; return; }
  const col = a.color, src = a, wide = P.target === "cluster" ? clusterTarget(rng) || tgt : tgt;
  const fx = { burn: P.burn, slow: P.slow, stun: P.stun, knock: P.knock, src };
  if (P.heal) p.hp = Math.min(p.maxhp, p.hp + P.heal * 0.6);
  if (a.b === "bolt") {
    const [ax, ay] = CFG.device === "pc" && !P.lob ? aimPoint() : [wide.x, wide.y];
    const ang = Math.atan2(ay - (p.y - 20), ax - p.x), n = P.count || 1, spr = (n > 1 ? P.spread || 12 * (n - 1) : 0) * Math.PI / 180;
    const o = { dmg: P.dmg, speed: P.speed || 600, size: P.size || 7, col, shape: P.shape, pierce: P.pierce || 1, explode: P.explode, burn: P.burn, slow: P.slow, stun: P.stun,
      homing: P.homing ? 4 : 0, split: P.split, returning: P.returning, knock: P.knock, life: P.life || 1.4, src, zone: P.zone };
    const volley = () => { for (let i = 0; i < n; i++) shoot(p.x, p.y - 22, (n > 1 ? ang - spr / 2 + spr * i / (n - 1) : ang) + (P.burst ? rnd(-0.04, 0.04) : 0), o); };
    volley(); for (let k = 1; k < (P.burst || 1); k++) later(k * (P.burst_gap || 0.06), volley);
  } else if (a.b === "nova") {
    const R = P.radius || 140;
    nova(p.x, p.y - 6, R, a.fam, 0, { vis: true }); burst(p.x, p.y - 10, col, 12, 300); decal(p.x, p.y, R * 0.55, a.fam); GS.shake = Math.max(GS.shake, 2.5);
    for (const e of GS.enemies) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (R + e.r) ** 2) hitEnemy(e, P.dmg || 20, Object.assign({}, fx, { knock: P.knock || 120 }));
    const rb = P.ring_bolts || 0;
    for (let i = 0; i < rb; i++) shoot(p.x, p.y - 20, i / rb * 6.283, { dmg: (P.dmg || 20) * 0.35, speed: 520, size: 6, col, life: 0.8, src });
  } else if (a.b === "zone") {
    const n = Math.floor(P.count || 1);
    for (let i = 0; i < n; i++) { const t = i ? pick(GS.enemies.filter((e) => !e.hid)) || tgt : (P.target === "nearest" ? tgt : clusterTarget(rng) || tgt);
      addZone({ x: t.x, y: t.y, r: P.radius || 90, dur: P.dur || 3, dps: P.dps || 0, col, slow: P.slow, pull: P.pull, burn: P.burn, strikes: P.strikes, pulse: P.pulse, kind: P.visual || "magic", move: P.move ? Math.min(150, P.speed || 90) : 0, seek: P.move === "seek", src }); }
  } else if (a.b === "strike") {
    const n = P.count || 1, near = GS.enemies.filter((e) => !e.hid && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < rng * rng), line = P.pattern === "line", la = Math.atan2(tgt.y - p.y, tgt.x - p.x);
    for (let i = 0; i < n; i++) {
      const t = i === 0 ? wide : (pick(near) || tgt), x = line ? p.x + Math.cos(la) * (50 + i * (P.spacing || 46)) : t.x + rnd(-20, 20), y = line ? p.y + Math.sin(la) * (50 + i * (P.spacing || 46)) : t.y + rnd(-20, 20);
      if (line && !walkable(x, y, 0, true)) break;
      GS.strikes.push({ x, y, r: P.radius || 70, delay: (P.delay || 0.45) + i * (P.stagger || 0.08), t: 0, dmg: P.dmg || 30, col, stun: P.stun, burn: P.burn, slow: P.slow, kind: P.visual || "meteor", src, zone: P.zone });
    }
  } else if (a.b === "chain") {
    let cur = { x: p.x, y: p.y - 20 }; const hit = new Set();
    for (let j = 0; j < (P.jumps || 3) + 1; j++) {
      let n = null, bd = (j === 0 ? rng : (P.jump_range || 200)) ** 2;
      for (const e of GS.enemies) if (!hit.has(e) && !e.hid) { const d = (e.x - cur.x) ** 2 + (e.y - cur.y) ** 2; if (d < bd) { bd = d; n = e; } }
      if (!n) break; hit.add(n);
      GS.beams.push({ x1: cur.x, y1: cur.y, x2: n.x, y2: n.y - n.r * 0.6, col, life: 0.26, fam: a.fam });
      hitEnemy(n, (P.dmg || 20) * Math.pow(0.9, j), fx); cur = { x: n.x, y: n.y - n.r * 0.6 };
    }
    AUDIO.play("zap");
  } else if (a.b === "wave") {
    const ang = Math.atan2(wide.y - p.y, wide.x - p.x), sz = clamp((P.width || 160) / 11, 13, 26);
    for (let i = -2; i <= 2; i++) shoot(p.x, p.y - 16, ang + i * 0.12, { dmg: P.dmg || 20, speed: P.speed || 520, size: sz, col, shape: "wave", pierce: 99, slow: P.slow, stun: P.stun, knock: P.knock || 140, life: P.life || 0.9, src });
  } else if (a.b === "summon") {
    if (GS.summons.filter((s) => s.src === a).length < 1 + Math.floor(a.lvl / 4)) GS.summons.push({ x: p.x + rnd(-50, 50), y: p.y + rnd(-20, 20), hp: 1, t: P.time || P.life || 12, dmg: P.dmg || 15, rate: P.rate || 0.6, area: P.radius || 46, still: P.kind === "volcano", col, cd: 0, r: 18, rec: a.rec, src });
    else { a.cd = 0.5; return; }
  } else if (a.b === "shield") {
    p.shield = Math.max(p.shield || 0, (P.amount || 30) * (1 + 0.1 * (a.lvl - 1)));
    ring(p.x, p.y - 20, 50, col, 0.5);
    if (P.aura_dps) addZone({ x: p.x, y: p.y, r: P.aura_r || 110, dur: P.dur || 5, dps: P.aura_dps, col, kind: "aura", follow: true, src });
  }
  a.cd = P.cd || 1.5; a.casts++; castFx(a);
  if (a.b === "bolt") AUDIO.play("shot");
  if (GS.cardQueue.length && GS.mode === "play") openCards();
}
function orbitTick(a, dt) {
  const p = GS.player, P = a.p, n = P.count || 3, R = P.radius || 80;
  a.orbA += dt * Math.max(3.6, P.speed ? P.speed / 100 : 0);
  for (let i = 0; i < n; i++) {
    const ang = a.orbA + i / n * 6.283, x = p.x + Math.cos(ang) * R, y = p.y - 20 + Math.sin(ang) * R * 0.8;
    for (const e of GS.enemies) {
      if ((e.x - x) ** 2 + (e.y - e.r * 0.5 - y) ** 2 > (e.r + (P.size || 10)) ** 2) continue;
      const last = a.orbHit.get(e) || 0;
      if (GS.time - last < (P.hit_cd || 0.5)) continue;
      a.orbHit.set(e, GS.time); hitEnemy(e, P.dmg || 12, { knock: P.knock || 60, burn: P.burn, slow: P.slow, stun: P.stun, src: a });
    }
  }
}
// ---- «Аватар стихий»: четыре духа на мандале, лучи в врагов и раз в три залпа — схождение стихий
function avatarTick(a, dt) {
  const p = GS.player, P = a.p;
  a.orbA += dt * 3.2;
  a.cd -= dt;
  if (a.cd > 0) return;
  const tgts = GS.enemies.filter((e) => !e.hid && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 520 * 520).sort((u, v) => dist2(u, p) - dist2(v, p)).slice(0, 4);
  if (!tgts.length) { a.cd = 0.2; return; }
  a.casts++;
  const els = ["F", "W", "E", "A"], dmg = (P.dmg || 40) * 1.2;
  els.forEach((el, i) => {
    const ang = a.orbA + i * Math.PI / 2, sx = p.x + Math.cos(ang) * 64, sy = p.y - 30 + Math.sin(ang) * 40;
    const t = tgts[i % tgts.length], col = hexRGB(DATA.elements[el].color);
    GS.beams.push({ x1: sx, y1: sy, x2: t.x, y2: t.y - t.r * 0.6, col, life: 0.35, wide: true });
    hitEnemy(t, dmg, { burn: el === "F" ? [8, 2] : null, slow: el === "W" ? [0.6, 1.5] : null, stun: el === "E" ? 0.4 : 0, knock: el === "A" ? 120 : 0, src: a, el });
    burst(t.x, t.y - t.r * 0.6, col, 6, 160);
  });
  if (a.casts % 3 === 0) {               // схождение стихий
    GS.avatarBloom = { x: p.x, y: p.y - 20, t: 0 };
    GS.shake = 8; AUDIO.play("boom");
    for (const e of GS.enemies) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 260 * 260) hitEnemy(e, dmg * 2.2, { stun: 0.6, knock: 200, src: a });
  } else AUDIO.play("zap");
  a.cd = Math.max(0.6, (P.cd || 2.2) * 0.9);
}

// ---------------------------------------------------------------- враги
const RANGED = new Set(["shaman", "spitter", "cultist", "summoner", "frostling", "lich"]);
// Сила врагов растёт с этажом и чуть-чуть с волной внутри этажа.
const DIFF = { hp: (f, w) => Math.pow(1 + f * 0.6, 2 + Math.max(0, f - 4) * 0.03) * (1 + w * 0.03), dmg: (f) => 1.5 + f * 0.57, bossDmg: (f) => 1.15 + f * 0.37, speed: (f) => 1 + Math.min(0.35, f * 0.03), bossHp: 4.6 };
function spawnEnemy(kind, x, y, boss = false, champ = false) {
  const D = DATA.enemies[kind] || DATA.enemies.ghoul, f = GS.floor ? GS.floor.fi : 0, k = DIFF.hp(f, GS.floorWave || 0);
  const e = { kind, x, y, r: boss ? Math.max(46, D.r * 1.5) : D.r * 1.15 * (champ ? 1.35 : 1), hp: (boss ? 520 * DIFF.bossHp * k * (D.hp / 2000) ** 0.3 : D.hp * k * (champ ? 4 : 1)), dmg: (boss ? 26 * DIFF.bossDmg(f) : D.dmg * DIFF.dmg(f)) * (champ ? 1.25 : 1),
    speed: (boss ? D.speed * 1.1 + 14 : D.speed * 0.85 + 62) * DIFF.speed(f) * HEAT.speed(), boss, champ, flash: 0, stun: 0, slow: 1, slowT: 0, burnT: 0, burnDps: 0, kx: 0, ky: 0, t: rnd(0, 6), atk: rnd(1, 3), sp: rnd(2, 5),
    col: mobColor(kind), curseUntil: 0, ranged: RANGED.has(kind), pattern: -1 };
  e.hp *= curMode().hp * HEAT.hp(); e.maxhp = e.hp;
  unstick(e);
  GS.enemies.push(e);
  if (boss) { GS.boss = e; e.name = nm(D); }
  return e;
}
// особые умения рядовых: шаман лечит, призыватель зовёт бесов, хамелеон телепортируется
function mobSkill(e, dt, d) {
  e.sp -= dt; if (e.sp > 0 || d > 620) return;
  if (e.kind === "shaman") { e.sp = 4; ring(e.x, e.y - 10, 130, e.col, 0.5); for (const q of GS.enemies) if (q !== e && !q.boss && (q.x - e.x) ** 2 + (q.y - e.y) ** 2 < 130 * 130) q.hp = Math.min(q.maxhp, q.hp + q.maxhp * 0.12); }
  else if (e.kind === "summoner") { e.sp = 6; if (GS.enemies.length < 70 && (e.called = (e.called || 0) + 1) <= 3) for (let i = 0; i < 2; i++) GS.spawnFx.push({ x: e.x + (i ? 40 : -40), y: e.y + 10, t: 0.6, kind: "imp" }); }
  else if (e.kind === "shifter") { e.sp = 4.5; const a = rnd(0, 6.28), x = GS.player.x + Math.cos(a) * 170, y = GS.player.y + Math.sin(a) * 130; if (walkable(x, y, e.r)) { burst(e.x, e.y - 10, e.col, 12, 180); e.x = x; e.y = y; e.stun = 0.35; burst(x, y - 10, e.col, 12, 180); } }
  else e.sp = 99;
}
// враг не должен застрять в яме, камне или стене — иначе комнату не зачистить
function unstick(e) {
  if (!GS.floor || walkable(e.x, e.y, e.r * 0.6)) return;
  const q = freeNear(e.x, e.y, e.r * 0.6), m = roomAt(e.x, e.y) || GS.cur || GS.floor.rooms[0]; if (q) { e.x = q[0]; e.y = q[1]; } else { e.x = m.cx; e.y = m.cy; }
}
function enemyTick(e, dt) {
  const p = GS.player, F = GS.floor;
  e.t += dt; e.flash -= dt; const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
  if (d > 1500 && !e.boss) { if (!e.camp) e.dead = true; return; }
  e.lo = (e.lo ?? rnd(0, 0.25)) - dt; if (e.lo <= 0) { e.lo = 0.2 + Math.random() * 0.1; e.los = e.boss || (d < 900 && sees(e.x, e.y, p.x, p.y)); e.hid = !e.los; }
  if (e.sleep) { if (e.los && d < 330 && p.invis <= 0 && e.camp) wakeCamp(e.camp); return; }
  if (!walkable(e.x, e.y, e.r * 0.6)) { e.stuckT = (e.stuckT || 0) + dt; if (e.stuckT > 0.8) { e.stuckT = 0; unstick(e); } } else e.stuckT = 0;
  if (e.burnT > 0) { e.burnT -= dt; e.hp -= e.burnDps * dt; if (Math.random() < 0.3) GS.parts.push({ x: e.x + rnd(-6, 6), y: e.y - e.r, vx: 0, vy: -50, life: 0.4, max: 0.4, col: [255, 140, 60], size: 3, g: true }); if (e.hp <= 0) return killEnemy(e); }
  if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slow = 1; }
  if (e.kx || e.ky) moveIn(e, e.x + e.kx * dt, e.y + e.ky * dt, e.r * 0.6); e.kx *= Math.pow(0.02, dt); e.ky *= Math.pow(0.02, dt);
  if (e.stun > 0) { e.stun -= dt; return; }
  let sp = e.speed * e.slow * (p.invis > 0 ? 0.3 : 1);
  if (e.boss) return bossTick(e, dt, dx, dy, d);
  mobSkill(e, dt, d); affixTick(e, dt, d); e.face = dx > 0 ? 1 : -1; e.blk = (e.blk || 0) - dt;
  let ux = dx / d, uy = dy / d; if (!e.los || e.blk > 0) { const q = flowDir(F, F.flow, e.x, e.y); if (q) { ux = q[0]; uy = q[1]; } }
  if (e.ranged) {
    const want = !e.los || d > 300 ? 1 : d < 220 ? -1 : 0;
    if (want && !moveIn(e, e.x + ux * sp * want * dt, e.y + uy * sp * want * dt, e.r * 0.6) && want > 0) e.blk = 0.6;
    e.atk -= dt;
    if (e.atk <= 0 && d < 560 && p.invis <= 0 && e.los) { e.atk = rnd(2, 3) / HEAT.pace(); const n = (e.kind === "spitter" || e.champ ? 3 : 1) + (F.fi >= 6 ? 1 : 0); for (let i = 0; i < n; i++) shoot(e.x, e.y - e.r, Math.atan2(dy, dx) + (i - (n - 1) / 2) * 0.22, { dmg: e.dmg, speed: 250 * DIFF.speed(GS.floor ? GS.floor.fi : 0), size: 7, col: [255, 120, 170], friendly: false, life: 3 }); }
  } else {
    if (!(e.los && lunge(e, dt, dx, dy, d)) && !moveIn(e, e.x + ux * sp * dt, e.y + uy * sp * dt, e.r * 0.6)) e.blk = 0.6;
  }
  if (d < e.r + p.r) {
    if (e.kind === "bomber") { ring(e.x, e.y, 90, [255, 140, 60], 0.4); hurtPlayer(e.dmg * 1.1); killEnemy(e); return; }
    hurtPlayer(e.dmg);
  }
}
function bossTick(e, dt, dx, dy, d) {
  if (bossCharge(e, dt)) return;
  const sp = e.speed * e.slow, rage = e.hp < e.maxhp * 0.5;
  if (rage && !e.raged) { e.raged = true; GS.shake = 14; GS.flash = 0.45; GS.hitstop = 0.18; e.atk = 0.9; burst(e.x, e.y - 30, [255, 70, 90], 60, 460); shockwave(e.x, e.y, [255, 70, 90], e.dmg * 0.6, 280); ring(e.x, e.y - 20, 260, [255, 60, 80], 0.6); GS.banner = { title: L("Ярость!", "Enraged!"), sub: e.name, t: 1.4 }; }
  if (d > e.r * 0.8) moveIn(e, e.x + dx / d * sp * 0.75 * dt, e.y + dy / d * sp * 0.75 * dt, e.r * 0.6);
  e.atk -= dt;
  if (e.atk <= 0) { const S = BOSS_SET[e.kind] || BOSS_SET.treant; e.casts = (e.casts || 0) + 1; e.atk = (rage ? 1.9 : 2.6) / (1 + (HEAT.pace() - 1) * Math.min(1, GS.floor.fi / 5)); if (e.casts % 3 === 0) { bossUlt(e, rage); e.atk += 0.9; } else { e.pattern = (e.pattern + 1) % S.length; bossPattern(e, S[e.pattern], rage, dx, dy, d); } }
  if (d < e.r * 0.85 + GS.player.r) hurtPlayer(e.dmg * 0.8);
}

// ---------------------------------------------------------------- опыт и уровни
function xpNext(l) { return Math.round(6 + l * 5 + l * l * 0.95); }
function gainXp(v) {
  const p = GS.player;
  p.xp += v * (GS.meta ? GS.meta.xp : 1);
  while (p.xp >= xpNext(p.lvl)) { p.xp -= xpNext(p.lvl); p.lvl++; GS.cardQueue.push("level"); AUDIO.play("level"); ring(p.x, p.y - 20, 120, [255, 230, 150], 0.6); }
  if (GS.cardQueue.length && GS.mode === "play") openCards();
}

// ---------------------------------------------------------------- карточки
const PERKS = {
  dmg: ["Сила стихий", "Elemental Power", "+15% урона всему", "+15% damage to everything", 5],
  hp: ["Крепость", "Fortitude", "+25 к здоровью и лечение", "+25 health and a heal", 6],
  speed: ["Лёгкие ноги", "Light Feet", "+10% скорости бега", "+10% move speed", 4],
  cdr: ["Сосредоточенность", "Focus", "перезарядка способностей −10%", "ability cooldowns −10%", 5],
  regen: ["Живая вода", "Living Water", "+0.5 здоровья в секунду", "+0.5 health per second", 4],
  magnet: ["Магнит", "Magnet", "опыт притягивается на 50% дальше", "experience is pulled 50% farther", 3],
  dash: ["Ещё рывок", "Extra Dash", "+1 заряд рывка", "+1 dash charge", 2],
  armor: ["Каменная кожа", "Stone Skin", "+6% брони", "+6% armor", 4],
};
const BASIC_UPS = {
  count: ["+1 снаряд к атаке", "+1 attack projectile", 3], dmg: ["+25% урона атаки", "+25% attack damage", 6], rate: ["+15% скорости атаки", "+15% attack speed", 5],
};
function elementCard(e) {
  const br = GS.branches;
  let best = null;
  for (let i = 0; i <= br.length && i < 4; i++) {
    const old = br[i] || "", [or] = resolve(old), [nr, nl] = resolve(old + e);
    const kind = !or ? "new" : nr.id !== or.id ? "evolve" : "level";
    if (kind === "level" && nl >= MAXLVL && old) continue;
    if (br.some((s2, j) => j !== i && resolve(s2)[0].id === nr.id)) continue;
    const sc = { evolve: 3, new: i < 4 && br.length < 4 ? 2 : -1, level: 1 }[kind] + Math.random() * 0.9;
    if (kind === "new" && i !== br.length) continue;
    if (!best || sc > best.sc) best = { sc, row: i, kind, rec: nr, lvl: nl, e };
  }
  if (!best) return null;
  const k = best.kind, r = best.rec;
  return { type: "elem", e, row: best.row, rec: r, lvl: best.lvl, rar: k === "evolve" ? 2 : k === "new" ? 1 : 0,
    title: nm(r) + (k === "level" ? " " + best.lvl : ""), tag: { evolve: L("ЭВОЛЮЦИЯ", "EVOLUTION"), new: L("НОВЫЙ НАВЫК", "NEW SKILL"), level: L("УРОВЕНЬ", "LEVEL UP") }[k],
    desc: L(r.d_ru, r.d_en) };
}
function rollCards(kind) {
  const p = GS.player;
  if (kind === "start") return ORDER.slice().sort(() => Math.random() - 0.5).slice(0, 4).map((e) => elementCard(e)).filter(Boolean);
  if (kind === "chest") {
    const all = elemsAvail().map((e) => elementCard(e)).filter(Boolean).sort((a, b) => b.rar - a.rar + Math.random() - 0.5).slice(0, 3);
    all.forEach((c) => (c.rar = Math.max(c.rar, 2)));
    return all;
  }
  if (kind === "unlock") {
    const left = DATA.extra.filter((e) => !GS.extra.includes(e));
    return left.sort(() => Math.random() - 0.5).slice(0, 3).map((e) => ({ type: "unlock", e, rar: 3, title: nm(DATA.elements[e]),
      tag: L("НОВАЯ СТИХИЯ", "NEW ELEMENT"), desc: L(DATA.elements[e].passive_ru, DATA.elements[e].passive_en) }));
  }
  const pool = [];
  const els = elemsAvail().slice().sort(() => Math.random() - 0.5);
  for (const e of els) { const c = elementCard(e); if (c) pool.push(c); }
  pool.sort((a, b) => b.rar - a.rar + Math.random() - 0.5);
  const out = pool.slice(0, 2);
  const extras = [];
  for (const k in PERKS) if ((p.perks[k] || 0) < PERKS[k][4]) extras.push({ type: "perk", k, rar: 0, title: L(PERKS[k][0], PERKS[k][1]), tag: L("ГЕРОЙ", "HERO"), desc: L(PERKS[k][2], PERKS[k][3]) });
  for (const k in BASIC_UPS) if ((p.basic[k] || 0) < BASIC_UPS[k][2]) extras.push({ type: "basic", k, rar: 0, title: L(BASIC_UPS[k][0], BASIC_UPS[k][1]), tag: L("АТАКА", "ATTACK"), desc: L("Улучшает основную атаку героя.", "Improves the hero's basic attack.") });
  if (!extras.length) extras.push({ type: "perk", k: "heal", rar: 0, title: L("Передышка", "Breather"), tag: L("ГЕРОЙ", "HERO"), desc: L("Восстанавливает 40% здоровья", "Restores 40% health") });
  out.push(pick(extras));
  if (hasItem("crown") && pool[3]) out.push(pool[3]);
  if (Math.random() < 0.5 && pool[2]) out.push(pool[2]); else if (extras.length > 1) out.push(pick(extras.filter((x) => !out.includes(x))));
  return out.filter(Boolean).slice(0, hasItem("crown") ? 4 : 3);
}
function openCards() {
  if (!GS.cardQueue.length) return;
  const kind = GS.cardQueue.shift();
  const cards = rollCards(kind);
  if (!cards.length) { if (GS.cardQueue.length) openCards(); return; }
  GS.cards = cards; GS.cardKind = kind; GS.cardT = 0; GS.mode = "cards";
}
// Переброс карточек (постоянное улучшение «Второй взгляд»)
function rerollCards() {
  const p = GS.player;
  if (GS.mode !== "cards" || !p || !(p.rerolls > 0) || GS.cardT < 0.4) return;
  const cards = rollCards(GS.cardKind); if (!cards.length) return;
  p.rerolls--; GS.cards = cards; GS.cardT = 0; AUDIO.play("card");
}
function chooseCard(i) {
  const c = GS.cards[i]; if (!c) return;
  const p = GS.player;
  AUDIO.play("card");
  if (c.type === "elem") {
    if (c.row >= GS.branches.length) GS.branches.push(c.e); else GS.branches[c.row] += c.e;
    // «Дар стихий»: после первой стихии — ещё одно простое заклинание другой стихии
    if (GS.cardKind === "start" && GS.meta && GS.meta.spell && GS.branches.length === 1) GS.branches.push(pick(ORDER.filter((e) => e !== c.e)));
    const before = Object.assign({}, p.counts); rebuildAbilities(); checkResonance(before);
    text(p.x, p.y - 80, c.title, recColor(c.rec), true);
  } else if (c.type === "unlock") { GS.extra.push(c.e); ELM.see(c.e); GS.cardQueue.unshift("level"); }
  else if (c.type === "perk") { if (c.k === "heal") p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.4); else p.perks[c.k] = (p.perks[c.k] || 0) + 1; if (c.k === "hp") p.hp = Math.min(p.maxhp + 25, p.hp + 40); recalc(); }
  else if (c.type === "basic") { p.basic[c.k] = (p.basic[c.k] || 0) + 1; }
  recalc();
  GS.cards = null;
  if (GS.cardQueue.length) { openCards(); return; }
  GS.mode = "play";
}

// ---------------------------------------------------------------- шаг симуляции
function update(dt) {
  GS.t += dt;
  if (GS.hitstop > 0 && GS.mode === "play") { GS.hitstop -= dt; return; }
  if (GS.mode !== "play") { if (GS.mode === "story") GS.storyT += dt; if (GS.mode === "cards") GS.cardT += dt; if (GS.mode === "dead") GS.deadT += dt; if (GS.mode === "descent") descentTick(dt); return; }
  if (introTick(dt)) return;
  GS.time += dt; GS.flash = Math.max(0, (GS.flash || 0) - dt * 1.4);
  const p = GS.player;
  p.t += dt; p.inv -= dt; p.invis -= dt; p.atk = Math.max(0, p.atk - dt * 4); p.hurtFlash -= dt;
  p.hp = Math.min(p.maxhp, p.hp + p.regen * dt);
  { const cap = 2 + p.maxhp * 0.015; p.leech = Math.min(cap, (p.leech ?? cap) + cap * dt); }
  p.dashCd -= dt;
  if (p.dashCd <= 0 && p.charges < p.dashMax) { p.charges++; p.dashCd = 1.6; }
  GS.dashEl = null; if (IN.dash) { IN.dash = false; GS.dashEl = dashKind(); doDash(); GS.dashEl = null; }
  if (p.dashT > 0) { GS.dashEl = p.dashKind; dashTick(dt); GS.dashEl = null; }
  else {
    let [mx, my] = moveVector();
    if (GS.bid === "ice") { const k = Math.min(1, dt * 4.2); p.slx = (p.slx || 0) + (mx - (p.slx || 0)) * k; p.sly = (p.sly || 0) + (my - (p.sly || 0)) * k; mx = Math.abs(p.slx) < 0.03 ? 0 : p.slx; my = Math.abs(p.sly) < 0.03 ? 0 : p.sly; }   // лёд: разгон и занос
    p.dirx = mx; p.diry = my;
    moveIn(p, p.x + mx * p.speed * dt, p.y + my * p.speed * dt, p.r);
    if (mx) p.face = mx > 0 ? 1 : -1;
    p.moving = !!(mx || my);
  }
  basicAttack(dt);
  for (const a of GS.abilities) abilityTick(a, dt);
  for (const e of GS.enemies) if (!e.dead) enemyTick(e, dt);
  // раздвигаем врагов, чтобы не слипались
  for (let i = 0; i < GS.enemies.length; i++) {
    const a = GS.enemies[i];
    for (let j = i + 1; j < Math.min(GS.enemies.length, i + 14); j++) {
      const b = GS.enemies[j], dx = a.x - b.x, dy = a.y - b.y, rr = (a.r + b.r) * 0.9, d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < rr * rr) { const d = Math.sqrt(d2), k = (rr - d) * 0.3 / d; a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k; }
    }
  }
  GS.enemies = GS.enemies.filter((e) => !e.dead);
  laterTick(dt); novaTick(dt); if (GS.log && (GS.log.t -= dt) <= 0) GS.log = null; if (GS.wepCard && (GS.wepCard.t -= dt) <= 0) GS.wepCard = null;
  if (GS.mode === "descent") return;
  if (GS.ghosts) GS.ghosts = GS.ghosts.filter((q) => (q.t -= dt) > 0);
  projTick(dt); zoneTick(dt); strikeTick(dt); summonTick(dt); hazTick(dt);
  for (const g of GS.gems) {
    g.t += dt;
    const d = Math.hypot(p.x - g.x, p.y - g.y);
    if (d < p.magnet || g.pull) { g.pull = true; g.x += (p.x - g.x) / d * 520 * dt; g.y += (p.y - g.y) / d * 520 * dt; }
    if (d < 24) { g.dead = true; if (g.heart) { p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.2); text(p.x, p.y - 60, "+♥", [255, 120, 140], true); } else { gainXp(g.v); AUDIO.play("gem"); } }
  }
  GS.gems = GS.gems.filter((g) => !g.dead);
  for (const q of GS.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 120 * dt; q.life -= dt; }
  GS.parts = GS.parts.filter((q) => q.life > 0); if (GS.parts.length > 700) GS.parts.splice(0, GS.parts.length - 700);
  for (const t of GS.texts) { t.y -= 40 * dt; t.life -= dt; }
  GS.texts = GS.texts.filter((t) => t.life > 0);
  for (const b of GS.beams) b.life -= dt; GS.beams = GS.beams.filter((b) => b.life > 0);
  for (const r of GS.rings) r.life -= dt; GS.rings = GS.rings.filter((r) => r.life > 0);
  if (GS.avatarBloom) { GS.avatarBloom.t += dt; if (GS.avatarBloom.t > 0.9) GS.avatarBloom = null; }
  if (GS.banner) { GS.banner.t -= dt; if (GS.banner.t <= 0) GS.banner = null; }
  GS.shake = Math.max(0, GS.shake - 30 * dt);
  roomTick(dt);
  isaacTick(dt);
  if (GS.comboT > 0) { GS.comboT -= dt; if (GS.comboT <= 0) GS.combo = 0; }
  // камера
  const Z = zoom(), vw = V.W / Z, vh = V.H / Z;
  const [lmx, lmy] = moveVector();
  GS.look = GS.look || { x: 0, y: 0 };
  GS.look.x += (lmx * 90 - GS.look.x) * Math.min(1, dt * 3); GS.look.y += (lmy * 60 - GS.look.y) * Math.min(1, dt * 3);
  const tx = p.x + GS.look.x - vw / 2, ty = p.y - 30 + GS.look.y - vh / 2;
  GS.cam.x += (tx - GS.cam.x) * Math.min(1, dt * 7); GS.cam.y += (ty - GS.cam.y) * Math.min(1, dt * 7);
  GS.cam.x = clamp(GS.cam.x, -200, GS.floor.w - vw + 200); GS.cam.y = clamp(GS.cam.y, -200, GS.floor.h - vh + 200);
}
function projTick(dt) {
  const p = GS.player;
  for (const q of GS.projs) {
    q.t += dt; q.life -= dt;
    if (q.homing && q.friendly) { const e = nearestEnemy(q.x, q.y, 300); if (e) { const a = Math.atan2(e.y - e.r * 0.5 - q.y, e.x - q.x), sp = Math.hypot(q.vx, q.vy), cur = Math.atan2(q.vy, q.vx); let da = Math.atan2(Math.sin(a - cur), Math.cos(a - cur)); const na = cur + clamp(da, -q.homing * dt, q.homing * dt); q.vx = Math.cos(na) * sp; q.vy = Math.sin(na) * sp; } }
    if (q.returning && q.t > 0.45 && !q.back) { q.back = true; }
    if (q.back) { const a = Math.atan2(p.y - 20 - q.y, p.x - q.x), sp = Math.hypot(q.vx, q.vy); q.vx = Math.cos(a) * sp; q.vy = Math.sin(a) * sp; if (Math.hypot(p.x - q.x, p.y - q.y) < 30) q.life = 0; }
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.friendly) {
      for (const e of GS.enemies) {
        if (q.hit.has(e) || (e.x - q.x) ** 2 + (e.y - e.r * 0.5 - q.y) ** 2 > (e.r + q.r) ** 2) continue;
        q.hit.add(e);
        if (!q.explode) hitEnemy(e, q.dmg, { burn: q.burn, slow: q.slow, stun: q.stun, knock: q.knock, basic: q.basic, curse: q.curse, src: q.src, el: q.el, rx: q.rx });
        q.pierce--;
        if (q.pierce <= 0) { q.life = 0; break; }
      }
      if (q.life <= 0) {
        if (q.explode) { const f = hitFam(q) || "fire"; nova(q.x, q.y, q.explode, f, 0, { vis: true, t: 0.28 }); decal(q.x, q.y + 12, q.explode * 0.5, f); if (!q.rx) touchPatch(q.x, q.y, f); burst(q.x, q.y, q.col, 7, 220); for (const e of GS.enemies) if ((e.x - q.x) ** 2 + (e.y - q.y) ** 2 < (q.explode + e.r) ** 2) hitEnemy(e, q.dmg, { burn: q.burn, slow: q.slow, stun: q.stun, basic: q.basic, src: q.src, el: q.el, rx: q.rx }); }
        if (q.zone) leaveZone(q.zone, q.x, q.y + 16, q.col, q.src);
        if (q.split) for (let i = 0; i < q.split; i++) shoot(q.x, q.y, rnd(0, 6.28), { dmg: q.dmg * 0.4, speed: 450, size: Math.max(3, q.r * 0.6), col: q.col, life: 0.5, src: q.src });
      }
    } else if ((p.x - q.x) ** 2 + (p.y - 20 - q.y) ** 2 < (p.r + q.r) ** 2) { hurtPlayer(q.dmg); q.life = 0; }
    if (q.friendly && hitProps(q.x, q.y, q.r)) { q.pierce--; if (q.pierce <= 0) q.life = 0; }
    if (!walkable(q.x, q.y, 0, true)) { if (q.life > 0 && q.explode && q.friendly) q.life = 0.0001; else q.life = 0; }
  }
  GS.projs = GS.projs.filter((q) => q.life > 0);
}
function zoneTick(dt) {
  const p = GS.player;
  for (const z of GS.zones) {
    z.t += dt; z.tick -= dt;
    if (z.enemy) { if (z.tick <= 0 && (p.x - z.x) ** 2 + (p.y - z.y) ** 2 < (z.r + p.r * 0.4) ** 2) { z.tick = 0.5; hurtPlayer(z.dps); } continue; }
    if (z.follow) { z.x = p.x; z.y = p.y; }
    if (z.move) {
      const n = z.seek ? nearestEnemy(z.x, z.y, 600) : null; if (n) z.ang = Math.atan2(n.y - z.y, n.x - z.x); else z.ang += rnd(-3, 3) * dt;
      const x = z.x + Math.cos(z.ang) * z.move * dt, y = z.y + Math.sin(z.ang) * z.move * dt; if (walkable(x, y, 0, true)) { z.x = x; z.y = y; } else z.ang += 2.2;
    }
    if (z.pull) for (const e of GS.enemies) { const d = Math.hypot(z.x - e.x, z.y - e.y); if (d < z.r * 1.4 && d > 8 && !e.boss) moveIn(e, e.x + (z.x - e.x) / d * z.pull * dt, e.y + (z.y - e.y) / d * z.pull * dt, e.r * 0.6); }
    if (z.pulse) { z.pt = (z.pt ?? z.pulse[0]) - dt; if (z.pt <= 0) { z.pt = z.pulse[0]; for (const e of GS.enemies) if (!e.boss && (e.x - z.x) ** 2 + (e.y - z.y) ** 2 < z.r * z.r) e.stun = Math.max(e.stun, z.pulse[1] * 0.6); ring(z.x, z.y, z.r, z.col, 0.3); } }
    if (z.strikes) { z.st = (z.st || 0) - dt; if (z.st <= 0) { z.st = z.strikes[0]; const a = rnd(0, 6.28), rr = z.r * Math.sqrt(Math.random()); GS.strikes.push({ x: z.x + Math.cos(a) * rr, y: z.y + Math.sin(a) * rr, r: z.strikes[2] || 40, delay: 0.25, t: 0, dmg: z.strikes[1] || 15, col: z.col, kind: "bolt", src: z.src, small: true }); } }
    if (z.tick <= 0) { z.tick = 0.25; if (z.src && z.src.fam && !z.rx) touchPatch(z.x, z.y, z.src.fam); if (z.dps || z.slow || z.burn) for (const e of GS.enemies) if ((e.x - z.x) ** 2 + (e.y - z.y) ** 2 < (z.r + e.r) ** 2) hitEnemy(e, z.dps * 0.25, { slow: z.slow, burn: z.burn, src: z.src, zone: true, rx: z.rx }); }
  }
  GS.zones = GS.zones.filter((z) => z.t < z.dur);
}
function strikeTick(dt) {
  const p = GS.player;
  for (const s of GS.strikes) {
    s.t += dt;
    if (!s.done && s.t >= s.delay) {
      s.done = true;
      burst(s.x, s.y, s.col, s.small ? 5 : 9, 240); { const f = (s.src && s.src.fam) || (s.enemy ? null : "light"); if (f && !s.small) { nova(s.x, s.y, s.r * 1.15, f, 0, { vis: true, t: 0.3 }); if (!s.rx) touchPatch(s.x, s.y, f); } else ring(s.x, s.y, s.r, s.col, 0.3); if (!s.small || Math.random() < 0.3) decal(s.x, s.y, s.r * 0.75, f || "fire"); }
      if (s.enemy) { if ((p.x - s.x) ** 2 + (p.y - s.y) ** 2 < (s.r + p.r) ** 2) hurtPlayer(s.dmg); }
      else for (const e of GS.enemies) if ((e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (s.r + e.r) ** 2) hitEnemy(e, s.dmg, { stun: s.stun, burn: s.burn, slow: s.slow, src: s.src, rx: s.rx });
      if (s.zone) leaveZone(s.zone, s.x, s.y, s.col, s.src);
      if (!s.small) GS.shake = Math.max(GS.shake, 3);
    }
  }
  GS.strikes = GS.strikes.filter((s) => s.t < s.delay + 0.3);
}
function summonTick(dt) {
  const p = GS.player;
  for (const s of GS.summons) {
    s.t -= dt; s.cd -= dt;
    const e = nearestEnemy(s.x, s.y, 500);
    const tx = e ? e.x : p.x + 50, ty = e ? e.y : p.y;
    const d = Math.hypot(tx - s.x, ty - s.y) || 1;
    if (!s.still && d > (e ? 30 : 60)) { moveIn(s, s.x + (tx - s.x) / d * 230 * dt, s.y + (ty - s.y) / d * 230 * dt, 6); if (Math.hypot(p.x - s.x, p.y - s.y) > 620) { s.x = p.x; s.y = p.y; } }
    if (e && s.cd <= 0) {
      if (s.still) { s.cd = s.rate; GS.strikes.push({ x: e.x, y: e.y, r: s.area, delay: 0.3, t: 0, dmg: s.dmg, col: s.col, kind: "meteor", src: s.src, burn: [4, 2] }); }
      else if (d < 50 + e.r) { s.cd = s.rate; ring(s.x, s.y, s.area + 14, s.col, 0.2); for (const q of GS.enemies) if ((q.x - s.x) ** 2 + (q.y - s.y) ** 2 < (s.area + q.r) ** 2) hitEnemy(q, s.dmg, { knock: 80, src: s.src }); }
    }
  }
  GS.summons = GS.summons.filter((s) => s.t > 0);
}
