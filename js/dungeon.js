// Подземелье: этаж из комнат, соединённых коридорами (как в старой версии). Двери запираются, пока идёт бой.
"use strict";
const WALL = 28, CORR_W = 200, CELL_W = 1560, CELL_H = 1140;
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

function makeFloor(fi, bid) {
  const kinds = fi < 2 ? ["start", "fight", "fight", "treasure", "fight", "boss"] : ["start", "fight", "fight", "treasure", "fight", "fight", "boss"];
  let best = null;
  for (let attempt = 0; attempt < 40 && !best; attempt++) {
    const cells = [[0, 0]], used = new Set(["0,0"]);
    let ok = true;
    for (let i = 1; i < kinds.length; i++) {
      const [c, r] = cells[i - 1];
      const opts = [[c + 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].filter(([a, b]) => !used.has(a + "," + b) && Math.abs(b) <= 2);
      if (!opts.length) { ok = false; break; }
      const n = pick(opts); cells.push(n); used.add(n[0] + "," + n[1]);
    }
    if (ok) best = cells;
  }
  const minR = Math.min(...best.map((c) => c[1]));
  const rooms = best.map(([c, r], i) => {
    const kind = kinds[i];
    const D = ROOM_DIM[bid] || ROOM_DIM.forest, w = kind === "boss" ? 1260 : kind === "fight" ? D[0] + rndi(-50, 50) : 760, h = kind === "boss" ? 860 : kind === "fight" ? D[1] + rndi(-30, 30) : 540;
    const cx = c * CELL_W + CELL_W / 2, cy = (r - minR) * CELL_H + CELL_H / 2;
    return { i, kind, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h, cx, cy, state: kind === "start" || kind === "treasure" ? "clear" : "idle",
      seen: i === 0, waves: 0, chest: null, ground: makeGround(bid, w, h) };
  });
  const corrs = [];
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1], b = rooms[i];
    let c;
    if (Math.abs(a.cy - b.cy) < 1) {                  // по горизонтали
      const L = a.cx < b.cx ? a : b, R = a.cx < b.cx ? b : a;
      c = { x: L.x + L.w - WALL, y: L.cy - CORR_W / 2, w: R.x - (L.x + L.w) + 2 * WALL, h: CORR_W, horiz: true };
    } else {
      const T = a.cy < b.cy ? a : b, B = a.cy < b.cy ? b : a;
      c = { x: T.cx - CORR_W / 2, y: T.y + T.h - WALL, w: CORR_W, h: B.y - (T.y + T.h) + 2 * WALL, horiz: false };
    }
    c.a = a; c.b = b;
    c.ground = makeGround(bid, Math.max(1, Math.round(c.w)), Math.max(1, Math.round(c.h)));
    corrs.push(c);
  }
  const maxX = Math.max(...rooms.map((r) => r.x + r.w)), maxY = Math.max(...rooms.map((r) => r.y + r.h));
  const F = { fi, bid, rooms, corrs, w: maxX + 200, h: maxY + 200, portal: null };
  addSideRooms(F, bid);
  for (const m of F.rooms) decorateRoom(m, fi);
  return F;
}

const corrOpen = (c) => !c.hidden && c.a.state !== "fight" && c.b.state !== "fight";
// точка (с радиусом r) внутри проходимой зоны: комнаты минус стены, открытые коридоры
function walkable(x, y, r = 0, proj = false) {
  const F = GS.floor;
  for (const m of F.rooms) if (x - r >= m.x + WALL && x + r <= m.x + m.w - WALL && y - r >= m.y + WALL && y + r <= m.y + m.h - WALL) return !obstacleBlocks(m, x, y, r, proj);
  for (const c of F.corrs) {
    if (!corrOpen(c)) continue;
    // коридор заходит в комнаты с запасом (r + 6), чтобы на стыке не было «невидимой стены»
    if (c.horiz) { if (x >= c.x - r - 6 && x <= c.x + c.w + r + 6 && y - r >= c.y && y + r <= c.y + c.h) return true; }
    else if (y >= c.y - r - 6 && y <= c.y + c.h + r + 6 && x - r >= c.x && x + r <= c.x + c.w) return true;
  }
  return false;
}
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
function roomAt(x, y, pad = 0) {
  for (const m of GS.floor.rooms) if (x >= m.x + pad && x <= m.x + m.w - pad && y >= m.y + pad && y <= m.y + m.h - pad) return m;
  return null;
}
function randomInRoom(m, awayFrom, minD = 260) {
  for (let k = 0; k < 30; k++) {
    const x = rnd(m.x + 90, m.x + m.w - 90), y = rnd(m.y + 90, m.y + m.h - 90);
    if (!awayFrom || (x - awayFrom.x) ** 2 + (y - awayFrom.y) ** 2 > minD * minD) return [x, y];
  }
  return [m.cx, m.cy];
}

// ---------------------------------------------------------------- логика комнат
function roomTick(dt) {
  const p = GS.player, F = GS.floor;
  const m = roomAt(p.x, p.y);
  if (m) m.seen = true;
  for (const c of F.corrs) if ((p.x - c.x - c.w / 2) ** 2 + (p.y - c.y - c.h / 2) ** 2 < 900 ** 2) { c.a.seen = true; c.b.seen = true; }
  // вошёл в боевую комнату — двери закрываются
  const inner = roomAt(p.x, p.y, 110);
  if (inner && inner.state === "idle" && (inner.kind === "fight" || inner.kind === "boss")) {
    clearStarters();
    inner.state = "fight"; GS.cur = inner; GS.roomDmg = 0; GS.shake = 6; AUDIO.play("boom"); p.shieldUsed = false;
    if (inner.kind === "boss") {
      const kind = DATA.bossOf[F.bid] || "brute";
      const [x, y] = randomInRoom(inner, p, 380);
      spawnEnemy(kind, x, y, true);
      startIntro(GS.boss);
      inner.waves = 0;
    } else {
      inner.waves = 2 + (F.fi >= 3 ? 1 : 0) + (F.fi >= 7 ? 1 : 0);
      GS.banner = { title: L("Двери заперты!", "Doors locked!"), sub: L("Перебей всех в комнате", "Clear the room"), t: 1.8 };
      queueWave(inner);
    }
  }
  const cur = GS.cur;
  if (cur && cur.state === "fight") {
    if (GS.enemies.length === 0 && GS.spawnFx.length === 0) {
      if (cur.kind === "fight" && cur.waves > 0) { GS.waveDelay -= dt; if (GS.waveDelay <= 0) { GS.waveDelay = 0.8; queueWave(cur); } }
      else if (cur.kind === "fight" || (cur.kind === "boss" && !GS.boss)) {
        cur.state = "clear"; GS.cur = null; AUDIO.play("level");
        const up = HEAT.room(cur.kind === "boss");
        GS.banner = { title: L("Комната зачищена!", "Room cleared!"), sub: up ? L("Слишком легко? Угроза растёт: ", "Too easy? Threat rises: ") + Math.floor(GS.heat) : "", t: up ? 2.2 : 1.6 };
        for (let i = 0; i < 10; i++) GS.gems.push({ x: cur.cx + rnd(-80, 80), y: cur.cy + rnd(-60, 60), v: 2 + F.fi, t: 0 });
        if (cur.kind === "boss") { F.portal = { x: cur.cx, y: cur.cy + 120, t: 0 }; cur.pedestals = [{ x: cur.cx, y: cur.cy - 60, item: null }]; }
        if (Math.random() < 0.35 && cur.kind === "fight") GS.gems.push({ x: cur.cx, y: cur.cy, heart: true, t: 0 });
        if (GS.cardQueue.length) openCards();
      }
    }
  }
  // сундук в сокровищнице
  for (const r of F.rooms) if (r.chest && !r.chest.open && (p.x - r.cx) ** 2 + (p.y - r.cy) ** 2 < 60 * 60) {
    r.chest.open = true; burst(r.cx, r.cy - 20, [255, 214, 120], 30, 260); AUDIO.play("level");
    GS.cardQueue.push("chest"); openCards();
  }
  // портал на следующий этаж
  if (F.portal) {
    F.portal.t += dt;
    if ((p.x - F.portal.x) ** 2 + (p.y - F.portal.y) ** 2 < 60 * 60 && F.portal.t > 1) {
      if (F.fi === DATA.biomes.length - 1 && !GS.endless) { GS.mode = "win"; saveBest(); return; }
      if (GS.adLock) return;
      GS.adLock = true;
      Ads.interstitial("next_floor").then(() => { GS.adLock = false; if (GS.floor === F) setFloor(F.fi + 1); });
      return;
    }
  }
  // появление врагов со вспышкой-предупреждением
  for (const s of GS.spawnFx) { s.t -= dt; if (s.t <= 0) { const e = spawnEnemy(s.kind, s.x, s.y, false, s.champ); if (s.starter) { e.starter = true; e.hp = e.maxhp = e.hp * 0.6; e.speed *= 0.8; } burst(s.x, s.y - 10, [255, 120, 160], 10, 180); } }
  GS.spawnFx = GS.spawnFx.filter((s) => s.t > 0);
}
function queueWave(m) {
  m.waves--; GS.wave++; GS.floorWave = (GS.floorWave || 0) + 1;
  const F = GS.floor, n = Math.min(30, 7 + Math.round(F.fi * 1.5) + rndi(0, 2) + HEAT.more()), pool = Object.keys(biomeAt(F.fi).kinds);
  if ((F.fi > 0 || GS.heat >= 3) && Math.random() < 0.25 + F.fi * 0.04 + GS.heat * 0.05) { const [x, y] = randomInRoom(m, GS.player, 280); GS.spawnFx.push({ x, y, t: 0.9, kind: pick(pool), champ: true }); }   // чемпион
  for (let i = 0; i < n; i++) {
    const [x, y] = randomInRoom(m, GS.player, 240);
    GS.spawnFx.push({ x, y, t: 0.55 + i * 0.07, kind: pick(pool) });
  }
}
function setFloor(fi) {
  const bid = biomeAt(fi).id;
  GS.bid = bid; GS.biome = fi; GS.later = []; GS.floorWave = 0; GS.haz = []; GS.intro = null;
  GS.floor = makeFloor(fi, bid);
  const s = GS.floor.rooms[0];
  GS.player.x = s.cx; GS.player.y = s.cy;
  GS.enemies = []; GS.projs = []; GS.zones = []; GS.strikes = []; GS.spawnFx = []; GS.cur = null; GS.boss = null;
  GS.player.hp = Math.min(GS.player.maxhp, GS.player.hp + GS.player.maxhp * 0.4);
  GS.cam = { x: s.cx - V.W / 2, y: s.cy - V.H / 2 };
  GS.banner = { title: nm(biomeAt(fi)), sub: L("Этаж ", "Floor ") + (fi + 1) + " · " + L(...HAZ_NOTE[bid]), t: 3.6 };
  if (fi > 0 && GS.extra.length < DATA.extra.length) GS.cardQueue.push("unlock");
  if (fi === 0) queueStarters(s);
}
// Первые секунды: в стартовой комнате сразу несколько слабых врагов, чтобы бой начинался мгновенно.
// Появляются после выбора первой стихии (spawnFx тикает только в режиме play); при входе в боевую комнату
// оставшиеся «стартовые» враги исчезают, чтобы не застрять за запертыми дверями.
function queueStarters(m) {
  const kinds = ["imp", "ghoul", "imp", "ghoul", "imp", "ghoul"].filter((k) => DATA.enemies[k]);
  kinds.forEach((kind, i) => {
    const a = (i / kinds.length) * Math.PI * 2 + rnd(-0.3, 0.3), d = rnd(250, 330);
    const x = clamp(m.cx + Math.cos(a) * d, m.x + 90, m.x + m.w - 90), y = clamp(m.cy + Math.sin(a) * d * 0.75, m.y + 90, m.y + m.h - 90);
    GS.spawnFx.push({ x, y, t: 0.7 + i * 0.25, kind, starter: true });
  });
}
function clearStarters() {
  for (const e of GS.enemies) if (e.starter && !e.dead) { e.dead = true; burst(e.x, e.y - 10, [255, 120, 160], 8, 140); }
  GS.spawnFx = GS.spawnFx.filter((s) => !s.starter);
}

// ---------------------------------------------------------------- отрисовка
function drawFloor(cx, cy, vw, vh) {
  const F = GS.floor, A = WALLS_ART[F.bid] || WALLS_ART.forest;
  const [stone, dark, lite, neon] = A;
  const vis = (x, y, w, h) => x + w > cx - 60 && x < cx + vw + 60 && y + h > cy - 80 && y < cy + vh + 60;
  // стены: каменные блоки вокруг комнат и коридоров
  ctx.fillStyle = rgb(dark);
  for (const m of F.rooms) if (vis(m.x, m.y, m.w, m.h)) { ctx.beginPath(); ctx.roundRect(m.x - 6, m.y - 26, m.w + 12, m.h + 32, 18); ctx.fill(); }
  for (const c of F.corrs) if (!c.hidden && vis(c.x, c.y, c.w, c.h)) {
    if (c.horiz) ctx.fillRect(c.x, c.y - WALL - 18, c.w, c.h + 2 * WALL + 18); else ctx.fillRect(c.x - WALL, c.y, c.w + 2 * WALL, c.h);
  }
  ctx.fillStyle = rgb(stone);
  for (const m of F.rooms) if (vis(m.x, m.y, m.w, m.h)) { ctx.beginPath(); ctx.roundRect(m.x, m.y - 18, m.w, m.h + 18, 14); ctx.fill(); }
  // пол
  for (const c of F.corrs) if (!c.hidden && vis(c.x, c.y, c.w, c.h)) ctx.drawImage(c.ground, c.horiz ? c.x : c.x, c.horiz ? c.y : c.y, c.w, c.h);
  for (const m of F.rooms) if (vis(m.x, m.y, m.w, m.h)) {
    ctx.drawImage(m.ground, WALL, WALL, m.w - 2 * WALL, m.h - 2 * WALL, m.x + WALL, m.y + WALL, m.w - 2 * WALL, m.h - 2 * WALL);
    // лицевая грань верхней стены и тень от неё
    const g = ctx.createLinearGradient(0, m.y + WALL, 0, m.y + WALL + 50);
    g.addColorStop(0, "rgba(0,0,0,0.32)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(m.x + WALL, m.y + WALL, m.w - 2 * WALL, 50);
    ctx.fillStyle = rgb(lite); ctx.fillRect(m.x + 4, m.y - 16, m.w - 8, 5);
    // стыки панелей и неоновые полосы по стенам
    ctx.fillStyle = rgb(dark, 0.7); for (let x = m.x + 70; x < m.x + m.w - 30; x += 70) ctx.fillRect(x, m.y - 10, 2, WALL + 10);
    const pulse = 0.75 + 0.25 * Math.sin(GS.t * 2 + m.i);
    ctx.strokeStyle = rgb(neon, 0.22 * pulse); ctx.lineWidth = 9; ctx.strokeRect(m.x + WALL - 3, m.y + WALL - 3, m.w - 2 * WALL + 6, m.h - 2 * WALL + 6);
    ctx.strokeStyle = rgb(mixc(neon, [255, 255, 255], 0.3), 0.9 * pulse); ctx.lineWidth = 2; ctx.strokeRect(m.x + WALL - 3, m.y + WALL - 3, m.w - 2 * WALL + 6, m.h - 2 * WALL + 6);
    for (const [qx, qy, sx, sy] of [[m.x + 9, m.y - 4, 1, 1], [m.x + m.w - 9, m.y - 4, -1, 1], [m.x + 9, m.y + m.h - 9, 1, -1], [m.x + m.w - 9, m.y + m.h - 9, -1, -1]]) { ctx.strokeStyle = rgb(neon, pulse); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(qx + 34 * sx, qy); ctx.lineTo(qx, qy); ctx.lineTo(qx, qy + 26 * sy); ctx.stroke(); }
  }
  // проходы открытых коридоров поверх неоновой полосы
  for (const c of F.corrs) if (corrOpen(c) && vis(c.x, c.y, c.w, c.h)) {
    ctx.drawImage(c.ground, c.x, c.y, c.w, c.h);
    ctx.strokeStyle = rgb(neon, 0.55); ctx.lineWidth = 2; ctx.beginPath();
    if (c.horiz) { ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + c.w, c.y); ctx.moveTo(c.x, c.y + c.h); ctx.lineTo(c.x + c.w, c.y + c.h); } else { ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y + c.h); ctx.moveTo(c.x + c.w, c.y); ctx.lineTo(c.x + c.w, c.y + c.h); } ctx.stroke();
  }
  drawCracks();
  for (const m of F.rooms) if (vis(m.x, m.y, m.w, m.h)) drawRoomExtras(m);
  // запертые двери — светящиеся барьеры
  for (const c of F.corrs) {
    if (corrOpen(c) || !vis(c.x, c.y, c.w, c.h)) continue;
    const t = GS.t;
    for (const m of [c.a, c.b]) {
      if (m.state !== "fight") continue;
      let x1, y1, x2, y2;
      if (c.horiz) { const xx = m.cx < c.x + c.w / 2 ? m.x + m.w - WALL : m.x + WALL; x1 = x2 = xx; y1 = c.y; y2 = c.y + c.h; }
      else { const yy = m.cy < c.y + c.h / 2 ? m.y + m.h - WALL : m.y + WALL; y1 = y2 = yy; x1 = c.x; x2 = c.x + c.w; }
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(255,110,140,${0.55 + 0.25 * Math.sin(t * 6)})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,230,240,0.9)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
  }
  // сундук и портал
  for (const m of F.rooms) if (m.chest && vis(m.x, m.y, m.w, m.h)) {
    shadowAt(ctx, m.cx, m.cy + 4, 26);
    if (!m.chest.open) glow(ctx, m.cx, m.cy - 14, 50, [255, 200, 110], 0.5 + 0.2 * Math.sin(GS.t * 3));
    ctx.fillStyle = m.chest.open ? "#141c34" : "#243660"; ctx.beginPath(); ctx.roundRect(m.cx - 24, m.cy - 26, 48, 30, 5); ctx.fill();
    ctx.strokeStyle = m.chest.open ? "#3d5078" : "#ffd060"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = m.chest.open ? "#3d5078" : "#ffe6a0"; ctx.fillRect(m.cx - 24, m.cy - 15, 48, 2.5); ctx.fillRect(m.cx - 5, m.cy - 20, 10, 11);
  }
  if (F.portal) {
    const P = F.portal, k = Math.min(1, P.t);
    glow(ctx, P.x, P.y - 20, 90 * k, [170, 120, 255], 0.8);
    ctx.save(); ctx.translate(P.x, P.y - 20);
    for (let i = 0; i < 3; i++) { ctx.rotate(GS.t * (1 + i * 0.4)); ctx.strokeStyle = `rgba(${200 - i * 30},${160 + i * 20},255,0.8)`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, Math.max(2, 46 * k - i * 8), Math.max(2, 30 * k - i * 5), 0, 0, 5); ctx.stroke(); }
    ctx.restore();
  }
  // предупреждения о появлении врагов
  for (const s of GS.spawnFx) { const k = 1 - Math.min(1, s.t / 0.6); ctx.strokeStyle = `rgba(255,120,160,${0.8 * k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.x, s.y, 26 * k + 6, 12 * k + 3, 0, 0, 6.283); ctx.stroke(); glow(ctx, s.x, s.y - 10, 30, [255, 100, 150], 0.4 * k); }
}
function drawMinimap() {
  const F = GS.floor, p = GS.player;
  const k = Math.min(200 / F.w, 120 / F.h), W = F.w * k + 16, H = F.h * k + 16, X = V.W - W - 14, Y = 64;
  ctx.fillStyle = "rgba(6,10,24,0.8)"; ctx.beginPath(); ctx.roundRect(X, Y, W, H, 10); ctx.fill();
  ctx.strokeStyle = "rgba(125,240,255,0.45)"; ctx.lineWidth = 1; ctx.stroke();
  for (const c of F.corrs) if ((c.a.seen || c.b.seen) && (!c.hidden || hasItem("compass"))) { ctx.fillStyle = "rgba(110,150,200,0.55)"; ctx.fillRect(X + 8 + c.x * k, Y + 8 + c.y * k, Math.max(2, c.w * k), Math.max(2, c.h * k)); }
  for (const m of F.rooms) {
    if (!m.seen) continue;
    ctx.fillStyle = m.state === "fight" ? "#ff6a7a" : m.state === "clear" ? "rgba(70,232,200,0.8)" : "rgba(130,160,210,0.6)";
    ctx.fillRect(X + 8 + m.x * k, Y + 8 + m.y * k, m.w * k, m.h * k);
    if (m.kind === "boss") bossIcon(ctx, DATA.bossOf[F.bid], X + 8 + m.cx * k, Y + 8 + m.cy * k, 9);
    if (m.kind === "shop") txt("●", X + 8 + m.cx * k, Y + 8 + m.cy * k, 11, "#7a5a10", "center", FONT, false);
    if (m.kind === "secret") txt("?", X + 8 + m.cx * k, Y + 8 + m.cy * k, 11, "#3a1a50", "center", FONT, false);
    if (m.chest && !m.chest.open) txt("★", X + 8 + m.cx * k, Y + 8 + m.cy * k, 11, "#7a4a10", "center", FONT, false);
  }
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(X + 8 + p.x * k, Y + 8 + p.y * k, 3, 0, 6.283); ctx.fill();
}
// стрелка к следующей непройденной комнате
function nextTarget() {
  const F = GS.floor;
  if (F.portal) return F.portal;
  const t = F.rooms.find((m) => m.state === "idle") || F.rooms.find((m) => m.kind === "treasure" && m.pedestals && !m.pedestals[0].taken);
  return t ? { x: t.cx, y: t.cy } : null;
}
