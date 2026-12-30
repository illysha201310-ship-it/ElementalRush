// Этаж как цельный мир: лагеря и логова, печати, бродячие стаи, туман, спуск. Генератор карты — worldgen.js.
"use strict";
const WALL = 28;
// [панель стены, тёмный кант, верхняя грань, неоновая полоса]
const WALLS_ART = {
  forest: [[26, 48, 54], [8, 16, 20], [58, 96, 98], [70, 255, 170]],
  caves: [[38, 34, 74], [12, 10, 28], [84, 76, 140], [160, 130, 255]],
  shroom: [[22, 50, 78], [8, 16, 30], [58, 104, 140], [255, 110, 225]],
  ruins: [[62, 56, 64], [22, 18, 24], [124, 112, 110], [255, 200, 100]],
  ash: [[60, 34, 38], [22, 10, 14], [116, 66, 58], [255, 100, 46]],
  ice: [[52, 78, 116], [16, 26, 48], [120, 160, 200], [150, 225, 255]],
  storm: [[52, 52, 78], [16, 16, 30], [116, 116, 150], [255, 232, 90]], mirror: [[34, 62, 66], [10, 20, 26], [110, 170, 170], [120, 255, 200]],
  reactor: [[18, 58, 66], [6, 18, 24], [60, 130, 136], [255, 150, 60]], heart: [[64, 48, 78], [20, 14, 30], [160, 130, 180], [255, 235, 200]],
};
const VOID_ART = { forest: [5, 12, 18], caves: [9, 7, 24], shroom: [5, 12, 26], ruins: [14, 11, 18], ash: [17, 7, 11], ice: [9, 16, 34], storm: [10, 9, 22], mirror: [6, 16, 18], reactor: [3, 14, 18], heart: [15, 8, 24] };

function moveIn(o, nx, ny, r) {
  if (walkable(nx, ny, r)) { o.x = nx; o.y = ny; return true; }
  // упёрлись в камень/яму — огибаем его по касательной
  const m = roomAt(o.x, o.y);
  if (m && m.obst) {
    const dx = nx - o.x, dy = ny - o.y, step = Math.hypot(dx, dy);
    for (const ob of m.obst) {
      if (ob.type === "spikes" || (nx - ob.x) ** 2 + (ny - ob.y) ** 2 >= (ob.r + r) ** 2) continue;
      let tx = -(o.y - ob.y), ty = o.x - ob.x;
      if (tx * dx + ty * dy < 0) { tx = -tx; ty = -ty; }
      const tl = Math.hypot(tx, ty) || 1, sx = o.x + tx / tl * step, sy = o.y + ty / tl * step;
      if (walkable(sx, sy, r)) { o.x = sx; o.y = sy; return false; }
    }
  }
  if (walkable(nx, o.y, r)) { o.x = nx; return false; }
  if (walkable(o.x, ny, r)) { o.y = ny; return false; }
  return false;
}
function randomInRoom(m, awayFrom, minD = 260) {
  for (let k = 0; k < 60; k++) {
    const x = rnd(m.x + 90, m.x + m.w - 90), y = rnd(m.y + 90, m.y + m.h - 90);
    if (field(GS.floor, x, y) < 0.3 && (!awayFrom || k > 45 || (x - awayFrom.x) ** 2 + (y - awayFrom.y) ** 2 > minD * minD)) return [x, y];
  }
  return [m.cx, m.cy];
}
// свободная точка рядом: враг не должен застрять в стене или яме
function freeNear(x, y, r = 14) { if (walkable(x, y, r)) return [x, y]; for (let R = 24; R < 420; R += 24) for (let k = 0, n = 8 + R / 16, o = rnd(0, 6); k < n; k++) { const a = o + k / n * 6.283, u = x + Math.cos(a) * R, v = y + Math.sin(a) * R; if (walkable(u, v, r)) return [u, v]; } return null; }

// ---------------------------------------------------------------- лагеря
function spawnCamp(c) {
  c.spawned = true; const F = GS.floor, w0 = GS.floorWave; GS.floorWave = c.w || 0;
  for (const s of c.list) { const e = spawnEnemy(s.kind, s.x, s.y, false, s.champ); e.camp = c; e.sleep = true; e.keeper = s.keeper; e.hx = e.x; e.hy = e.y; c.left++; if (s.champ) giveAffix(e, F.fi, s.keeper); }
  GS.floorWave = w0;
}
function wakeCamp(c) {
  if (c.awake) return; c.awake = true; const p = GS.player;
  for (const e of GS.enemies) if (e.camp === c) { e.sleep = false; e.atk = rnd(0.6, 2); if (Math.random() < 0.4) text(e.x, e.y - e.r * 3, "!", [255, 90, 110], true); }
  if (c.room && c.room.state === "idle") { c.room.state = "fight"; GS.roomDmg = 0; p.shieldUsed = false; AUDIO.play("boom"); GS.shake = Math.max(GS.shake, 4);
    if (c.room.lair) GS.banner = { title: L("Логово: ", "Lair: ") + nm(DATA.enemies[c.room.main]), sub: L("Хранитель держит печать", "The keeper holds a seal"), t: 2 }; }
}
function clearRoom(m) {
  const F = GS.floor; m.state = "clear"; AUDIO.play("level"); const up = HEAT.room(m.kind === "boss"), hot = up ? L("Слишком легко? Угроза растёт: ", "Too easy? Threat rises: ") + Math.floor(GS.heat) : "";
  const [gx, gy] = [m.cx, m.cy];
  for (let i = 0; i < 10; i++) GS.gems.push({ x: gx + rnd(-80, 80), y: gy + rnd(-60, 60), v: 2 + F.fi, t: 0 });
  if (m.kind === "boss") { F.portal = { x: m.cx, y: m.cy + 110, t: 0 }; m.pedestals = relicChoice().map((item, i) => ({ x: m.cx + (i - 1) * 130, y: m.cy - 80, item, grp: 1 })); if (!m.pedestals.length) m.pedestals = [{ x: m.cx - 130, y: m.cy - 60, item: null }]; GS.banner = { title: L("Страж пал", "The guardian has fallen"), sub: L("Выбери одну реликвию из трёх. Шахта открыта", "Choose one relic of three. The shaft is open"), t: 3 }; return; }
  if (Math.random() < 0.3) GS.gems.push({ x: gx, y: gy, heart: true, t: 0 });
  if (m.reward === "seal") {
    F.seals++; const all = F.seals >= F.need; burst(gx, gy - 30, [255, 214, 120], 40, 320); ring(gx, gy - 20, 300, [255, 214, 120], 0.8);
    GS.banner = { title: all ? L("Врата стража открыты", "The guardian's gate is open") : L("Печать снята ", "Seal broken ") + F.seals + "/" + F.need, sub: hot || (all ? L("Иди по стрелке: он ждёт", "Follow the arrow: it awaits") : L("Чем меньше печатей, тем злее обитатели", "The fewer seals, the angrier the dwellers")), t: 2.8 };
    if (all) { F.boss.sealed = false; F.navT = 0; F.tgt = null; }
  } else { if (m.reward === "chest") m.chest = { open: false }; if (m.reward === "coins") for (let i = 0; i < 9; i++) m.props.push({ type: "coin", x: gx + rnd(-70, 70), y: gy + rnd(-50, 50), r: 10, hp: 0 }); if (m.reward === "gems") for (let i = 0; i < 12; i++) GS.gems.push({ x: gx + rnd(-90, 90), y: gy + rnd(-70, 70), v: 3 + F.fi, t: 0 });
    GS.banner = { title: L("Логово зачищено", "Den cleared"), sub: hot, t: 1.6 }; }
  if (GS.cardQueue.length) openCards();
}
// отряд охотников выходит из темноты и идёт по следу
function spawnHunters(n, dMin, dMax, kinds) {
  const F = GS.floor, D = F.flow; if (!D) return; const spots = []; for (let i = 0; i < D.length; i++) if (D[i] >= dMin && D[i] <= dMax && F.f[i] < 0.2) spots.push(i); if (!spots.length) return;
  const s = pick(spots), x = (s % F.gw + 0.5) * T, y = (Math.floor(s / F.gw) + 0.5) * T;
  for (let i = 0; i < n; i++) { const q = freeNear(x + rnd(-90, 90), y + rnd(-70, 70), 14); if (q) { const e = spawnEnemy(pick(kinds), q[0], q[1]); e.hunt = true; } }
}
function ambush(n) { const p = GS.player, pool = Object.keys(biomeAt(GS.floor.fi).kinds); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-0.2, 0.2), d = rnd(230, 340), q = freeNear(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.8, 14); if (q) GS.spawnFx.push({ x: q[0], y: q[1], t: 0.6 + i * 0.06, kind: pick(pool), champ: i === 0 && GS.floor.fi > 1 }); } }

// ---------------------------------------------------------------- шаг мира
function reveal(F, R) {
  const p = GS.player, D = F.flow, { gw, gh } = F, px = Math.floor(p.x / T), py = Math.floor(p.y / T);
  for (let y = Math.max(1, py - R); y <= Math.min(gh - 2, py + R); y++) for (let x = Math.max(1, px - R); x <= Math.min(gw - 2, px + R); x++) { const i = y * gw + x; if (D[i] < 0 || D[i] > R + 1 || (x - px) ** 2 + (y - py) ** 2 > R * R) continue; if (F.seenT[i] === 2) continue; F.seenT[i] = 2; F.fogDirty = true; for (const j of [i - 1, i + 1, i - gw, i + gw, i - gw - 1, i - gw + 1, i + gw - 1, i + gw + 1]) if (!F.seenT[j]) F.seenT[j] = 1; const r = F.rid[i]; if (r >= 0) F.rooms[r].seen = true; }
}
function roomTick(dt) {
  const p = GS.player, F = GS.floor, m = roomAt(p.x, p.y), B = F.boss;
  F.navT = (F.navT || 0) - dt; if (F.navT <= 0) { F.navT = 0.2; F.flow = flood(F, p.x, p.y, 34); reveal(F, 11); }
  F.tgtT = (F.tgtT || 0) - dt; const tg = nextTarget(); if (tg && (F.tgtT <= 0 || !F.tgt)) { F.tgtT = 1.2; F.tgt = tg; F.tflow = flood(F, tg.x, tg.y, 1e9); }
  for (const c of F.camps) if (!c.spawned) { const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2; if (d < 620 * 620 || (d < 920 * 920 && GS.enemies.length < 90)) spawnCamp(c); }
  // лагерь остался далеко позади: сворачиваем его, чтобы впереди хватало места новым
  F.foldT = (F.foldT || 0) - dt; if (F.foldT <= 0) { F.foldT = 1; for (const c of F.camps) if (c.spawned && c.left > 0 && (c.x - p.x) ** 2 + (c.y - p.y) ** 2 > 1300 * 1300) { const L0 = GS.enemies.filter((e) => e.camp === c && !e.dead); c.list = L0.map((e) => ({ kind: e.kind, x: e.hx, y: e.hy, champ: e.champ, keeper: e.keeper })); for (const e of L0) e.dead = true; c.spawned = c.awake = false; c.left = 0; if (c.room && c.room.state === "fight") c.room.state = "idle"; } }
  for (const c of F.camps) if (c.spawned && c.room && c.room.state !== "clear" && c.left <= 0) clearRoom(c.room);
  GS.cur = B.state === "fight" ? B : m && m.state === "fight" ? m : null;
  // вошёл к стражу: за спиной встаёт барьер
  if (B.state === "idle" && !B.sealed && m === B && roomAt(p.x, p.y, 150)) {
    B.state = "fight"; GS.cur = B; GS.roomDmg = 0; p.shieldUsed = false; GS.shake = 6; AUDIO.play("boom"); F.navT = 0;
    for (const e of GS.enemies) if (!e.boss && roomAt(e.x, e.y) !== B) { if (e.hunt || !e.camp) e.dead = true; else e.sleep = true, e.camp.awake = false; }
    const [x, y] = randomInRoom(B, p, 420); spawnEnemy(DATA.bossOf[F.bid] || "brute", x, y, true); startIntro(GS.boss);
  }
  if (B.state === "fight" && !GS.boss && !GS.enemies.some((e) => e.boss)) clearRoom(B);
  // бродячие стаи: стоять на месте нельзя
  if (B.state !== "fight") { GS.roamT = (GS.roamT ?? 40) - dt; if (GS.roamT <= 0) { GS.roamT = Math.max(20, 46 - F.fi * 2.6) / HEAT.pace(); if (GS.enemies.filter((e) => !e.sleep).length < 40) spawnHunters(Math.min(16, 4 + Math.round(F.fi * 0.9 + (GS.heat || 0) * 0.4)), 13, 20, [pick(Object.keys(biomeAt(F.fi).kinds)), pick(Object.keys(biomeAt(F.fi).kinds))]); } }
  // сундуки
  for (const r of F.rooms) if (r.chest && !r.chest.open && (p.x - r.cx) ** 2 + (p.y - r.cy) ** 2 < 60 * 60) { r.chest.open = true; burst(r.cx, r.cy - 20, [255, 214, 120], 30, 260); AUDIO.play("level"); GS.cardQueue.push("chest"); openCards(); }
  if (F.portal) F.portal.t += dt;
  nearTick(dt);
  for (const s of GS.spawnFx) { s.t -= dt; if (s.t <= 0) { const e = spawnEnemy(s.kind, s.x, s.y, false, s.champ); if (s.on) s.on(e); if (s.champ) giveAffix(e, F.fi); if (s.starter) { e.starter = true; e.hp = e.maxhp = e.hp * 0.6; e.speed *= 0.8; } burst(s.x, s.y - 10, [255, 120, 160], 10, 180); } }
  GS.spawnFx = GS.spawnFx.filter((s) => s.t > 0);
}
// то, с чем можно взаимодействовать: оружие на земле, алтарь, родник, шахта, запись
function nearTick(dt) {
  const p = GS.player, F = GS.floor, dd = (o) => (o.x - p.x) ** 2 + (o.y - p.y) ** 2; GS.near = null;
  for (const l of F.loot) { l.t += dt; if (l.t < 0.5 || dd(l) > 62 * 62) continue; const same = p.weps.find((w) => w.k === l.k); if (same || p.weps.length < 2) { takeWeapon(l); break; } GS.near = { wep: l, label: L("Взять вместо «", "Swap for “") + wepName(p.weps[p.wi]) + L("»", "”"), fn: () => takeWeapon(l) }; }
  F.loot = F.loot.filter((l) => !l.dead);
  for (const m of F.rooms) {
    if (m.kind === "altar" && !m.used && dd({ x: m.cx, y: m.cy }) < 86 * 86) GS.near = { label: L("Разбудить алтарь: дар и засада", "Wake the altar: a gift and an ambush"), fn: () => { m.used = true; GS.shake = 9; AUDIO.play("boom"); ring(m.cx, m.cy, 260, [190, 130, 255], 0.8); ambush(Math.min(24, 9 + Math.round(F.fi * 1.4 + (GS.heat || 0) * 0.5))); GS.cardQueue.push("chest"); openCards(); } };
    if (m.kind === "well" && !m.used && dd({ x: m.cx, y: m.cy }) < 86 * 86) GS.near = { label: L("Испить из родника: +60% здоровья", "Drink from the spring: +60% health"), fn: () => { m.used = true; p.hp = Math.min(p.maxhp, p.hp + p.maxhp * (hasItem("bloodpact") ? 0.3 : 0.6)); AUDIO.play("level"); burst(m.cx, m.cy - 20, [120, 255, 200], 40, 280); text(p.x, p.y - 70, "+♥", [140, 255, 190], true); } };
    if (m.log && !m.log.read && dd(m.log) < 60 * 60) { m.log.read = true; readLog(F); }
  }
  if (F.portal && F.portal.t > 1 && dd(F.portal) < 90 * 90) GS.near = { label: F.fi === DATA.biomes.length - 1 && !GS.endless ? L("Коснуться Сердца", "Touch the Heart") : L("Спуститься глубже", "Descend deeper"), fn: () => { if (GS.adLock) return; if (F.fi === DATA.biomes.length - 1 && !GS.endless) { startDescent(F.fi, true); return; } GS.adLock = true; Ads.interstitial("next_floor").then(() => { GS.adLock = false; if (GS.floor === F) startDescent(F.fi + 1); }); } };
}
function interact() { if (GS.mode === "play" && GS.near) { const f = GS.near.fn; GS.near = null; f(); } }
// куда ведёт стрелка: ближайшая печать, потом страж, потом шахта
function nextTarget() {
  const F = GS.floor, p = GS.player; if (F.portal) return F.portal; if (!F.boss.sealed) return { x: F.boss.cx, y: F.boss.cy };
  const c = GS.floor.rooms.filter((m) => m.lair && m.state !== "clear"); if (!c.length) return null; if (F.aim && F.aim.state !== "clear") return { x: F.aim.cx, y: F.aim.cy };
  const m = c.sort((a, b) => a.far - b.far)[0]; F.aim = m; return { x: m.cx, y: m.cy };
}
function setFloor(fi) {
  const bid = biomeAt(fi).id;
  GS.bid = bid; GS.biome = fi; GS.later = []; GS.floorWave = 0; GS.haz = []; GS.intro = null; GS.near = null; GS.roamT = 45;
  GS.floor = makeFloor(fi, bid); const s = GS.floor.rooms[0], p = GS.player;
  p.x = s.cx; p.y = s.cy; p.slx = p.sly = 0;
  GS.enemies = []; GS.projs = []; GS.zones = []; GS.strikes = []; GS.spawnFx = []; GS.summons = []; GS.gems = []; GS.decals = []; GS.cur = null; GS.boss = null;
  p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.4);
  GS.cam = { x: s.cx - V.W / 2, y: s.cy - V.H / 2 };
  GS.banner = { title: nm(biomeAt(fi)), sub: L("Этаж ", "Floor ") + (fi + 1) + " · " + L(...HAZ_NOTE[bid]), t: 3.6 };
  if (fi === 0) queueStarters(s); else saveRun();
}
function queueStarters(m) {
  const kinds = ["imp", "ghoul", "imp", "ghoul", "imp", "ghoul"].filter((k) => DATA.enemies[k]);
  kinds.forEach((kind, i) => {
    const a = (i / kinds.length) * Math.PI * 2 + rnd(-0.3, 0.3), d = rnd(250, 330);
    const x = clamp(m.cx + Math.cos(a) * d, m.x + 90, m.x + m.w - 90), y = clamp(m.cy + Math.sin(a) * d * 0.75, m.y + 90, m.y + m.h - 90);
    GS.spawnFx.push({ x, y, t: 0.7 + i * 0.25, kind, starter: true });
  });
}
