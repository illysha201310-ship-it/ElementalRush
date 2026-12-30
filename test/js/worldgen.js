// Генератор этажа: большая цельная карта из плиток. У каждого этажа свой рисунок, форма мест и ширина троп.
"use strict";
const T = 64;                                                        // размер плитки
// pos — как разбросаны места; shape — форма; cw — ширина троп (плитки); wind — извилистость; scen — что растёт на краях
const STYLE = {
  forest: { pos: "scatter", shape: ["blob", "blob", "ellipse"], cw: 3, wind: 5, scen: "tree" },
  caves: { pos: "line", shape: ["blob", "cave"], cw: 3, wind: 7, scen: "crystal" },
  shroom: { pos: "scatter", shape: ["circle"], cw: 3, wind: 4, scen: "shroom" },
  ruins: { pos: "grid", shape: ["rect", "cross"], cw: 3, wind: 0, scen: "block" },
  ash: { pos: "line", shape: ["blob", "ellipse"], cw: 5, wind: 3, scen: "rock" },
  ice: { pos: "scatter", shape: ["ellipse", "oct"], cw: 5, wind: 3, scen: "spire" },
  storm: { pos: "grid", shape: ["oct", "rect"], cw: 3, wind: 0, scen: "mast" },
  mirror: { pos: "mirror", shape: ["cross", "oct"], cw: 3, wind: 0, scen: "tower" },
  reactor: { pos: "ring", shape: ["circle", "oct"], cw: 4, wind: 2, scen: "tank" },
  heart: { pos: "ring", shape: ["circle", "blob", "cross"], cw: 4, wind: 4, scen: "spire" },
};
const ROOM_T = { start: [11, 9], boss: [24, 17], lair: [17, 13], den: [15, 11], treasure: [9, 8], shop: [11, 8], altar: [10, 9], well: [8, 7], secret: [8, 7] };
const isDen = (m) => m.kind === "fight";

function floorPlan(fi) {
  const o = ["start", "boss"], seals = fi === 0 ? 2 : 3;
  for (let i = 0; i < seals; i++) o.push("lair");
  for (let i = 0; i < Math.min(7, 3 + Math.floor(fi / 2)); i++) o.push("den");
  o.push("treasure", "shop", "altar", "well"); if (fi >= 4) o.push("altar");
  return o;
}
function makeFloor(fi, bid) {
  for (let k = 0; k < 60; k++) { const F = tryFloor(fi, bid, k); if (F) return F; }
  return tryFloor(fi, "forest", 99, true);
}
function tryFloor(fi, bid, attempt) {
  const S = STYLE[bid] || STYLE.forest, plan = floorPlan(fi), grow = Math.floor(attempt / 6) * 4;
  const gw = 88 + Math.min(10, fi) * 3 + grow, gh = 62 + Math.min(10, fi) * 2 + grow, sol = new Uint8Array(gw * gh).fill(1), nodes = [];
  const free = (x, y, w, h, pad = 3) => x >= 3 && y >= 3 && x + w <= gw - 3 && y + h <= gh - 3 && !nodes.some((n) => x < n.tx + n.tw + pad && x + w + pad > n.tx && y < n.ty + n.th + pad && y + h + pad > n.ty);
  const put = (kind, x, y, w, h) => { const n = { kind, tx: x, ty: y, tw: w, th: h, links: 0 }; nodes.push(n); return n; };
  const place = (kind) => {
    const [bw, bh] = ROOM_T[kind], w = kind === "boss" ? bw : bw + rndi(-1, 1), h = kind === "boss" ? bh : bh + rndi(-1, 1);
    for (let t = 0; t < 260; t++) {
      let x, y;
      if (S.pos === "ring") {
        if (kind === "boss") { x = (gw - w) / 2; y = (gh - h) / 2; }
        else { const a = rnd(0, 6.283), k = kind === "start" ? 0.82 : rnd(0.56, 0.86); x = gw / 2 + Math.cos(a) * gw / 2 * k - w / 2; y = gh / 2 + Math.sin(a) * gh / 2 * k - h / 2; }
      } else if (kind === "start" || kind === "boss") {
        const b = kind === "boss";
        if (S.pos === "line") { x = b ? gw - w - 4 : 4; y = rnd(4, gh - h - 4); }
        else if (S.pos === "mirror") { x = (gw - w) / 2; y = b ? 4 : gh - h - 4; }
        else { x = b ? gw - w - 4 - rnd(0, 6) : 4 + rnd(0, 6); y = b ? 4 + rnd(0, 6) : gh - h - 4 - rnd(0, 6); }
      } else if (S.pos === "grid") { x = Math.round(rnd(4, gw - w - 4) / 10) * 10 + 1; y = Math.round(rnd(4, gh - h - 4) / 8) * 8 + 1; }
      else { x = rnd(4, gw - w - 4); y = rnd(4, gh - h - 4); }
      x = Math.round(x); y = Math.round(y);
      if (free(x, y, w, h, t > 180 ? 2 : 3)) {
        const n = put(kind, x, y, w, h);
        // зеркальный город: соседнее место встаёт напротив, как отражение
        if (S.pos === "mirror" && kind !== "start" && kind !== "boss") { const mx = gw - x - w; if (todo.length && free(mx, y, ...ROOM_T[todo[0]], 2)) { const kk = todo.shift(); put(kk, mx, y, ...ROOM_T[kk]); } }
        return true;
      }
    }
    return false;
  };
  const order = { boss: 0, start: 1, lair: 2, den: 3 }, todo = plan.slice().sort((a, b) => (order[a] ?? 4) - (order[b] ?? 4));
  while (todo.length) if (!place(todo.shift())) return null;
  // ---- места
  const cut = (x, y) => { if (x > 0 && y > 0 && x < gw - 1 && y < gh - 1) sol[y * gw + x] = 0; };
  for (const n of nodes) {
    n.cx = n.tx + n.tw / 2; n.cy = n.ty + n.th / 2; n.shape = n.kind === "boss" ? "oct" : n.kind === "shop" || n.kind === "treasure" ? "rect" : pick(S.shape);
    const a = n.tw / 2 - 0.6, b = n.th / 2 - 0.6, p1 = rnd(0, 6), p2 = rnd(0, 6);
    for (let y = n.ty; y < n.ty + n.th; y++) for (let x = n.tx; x < n.tx + n.tw; x++) {
      const u = (x + 0.5 - n.cx) / a, v = (y + 0.5 - n.cy) / b, au = Math.abs(u), av = Math.abs(v), an = Math.atan2(v, u), d = Math.hypot(u, v); let ok;
      if (n.shape === "rect") ok = au <= 1 && av <= 1; else if (n.shape === "oct") ok = au <= 1 && av <= 1 && au + av < 1.62; else if (n.shape === "cross") ok = (au <= 1 && av < 0.62) || (av <= 1 && au < 0.62);
      else if (n.shape === "circle") ok = Math.hypot((x + 0.5 - n.cx) / Math.min(a * 1.1, b * 1.25), v) <= 1; else if (n.shape === "ellipse") ok = d <= 1;
      else ok = d <= 0.86 + 0.13 * Math.sin(an * 3 + p1) + 0.08 * Math.sin(an * 5 + p2) + (n.shape === "cave" ? rnd(-0.12, 0.1) : 0);
      if (ok) cut(x, y);
    }
  }
  // ---- тропы: дерево минимальной длины и несколько обходных
  const boss = nodes.find((n) => n.kind === "boss"), dist = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy), links = [];
  const rest = nodes.filter((n) => n !== boss), inn = [rest[0]], out = rest.slice(1);
  while (out.length) { let best = null; for (const a of inn) for (const b of out) { const d = dist(a, b) * (1 + a.links * 0.12); if (!best || d < best[0]) best = [d, a, b]; } links.push([best[1], best[2]]); best[1].links++; best[2].links++; inn.push(best[2]); out.splice(out.indexOf(best[2]), 1); }
  const linked = (a, b) => links.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
  const extra = []; for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) if (!linked(rest[i], rest[j])) extra.push([dist(rest[i], rest[j]) + rnd(0, 8), rest[i], rest[j]]);
  extra.sort((a, b) => a[0] - b[0]).slice(0, 3 + Math.floor(fi / 3)).forEach(([, a, b]) => links.push([a, b]));
  const gate = rest.filter((n) => n.kind !== "start").sort((a, b) => dist(a, boss) - dist(b, boss))[0]; links.push([gate, boss]);
  const inBoss = (x, y) => x > boss.tx - 2 && x < boss.tx + boss.tw + 1 && y > boss.ty - 2 && y < boss.ty + boss.th + 1;
  const brush = (x, y, r, toBoss) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if ((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 <= r * r + 0.3 && (toBoss || !inBoss(i, j))) cut(i, j); };
  for (const [a, b] of links) {
    const r = S.cw / 2 + 0.1, tb = b === boss; let pts;
    if (S.wind === 0) pts = Math.random() < 0.5 ? [[a.cx, a.cy], [b.cx, a.cy], [b.cx, b.cy]] : [[a.cx, a.cy], [a.cx, b.cy], [b.cx, b.cy]];
    else { const L = dist(a, b), nx = -(b.cy - a.cy) / L, ny = (b.cx - a.cx) / L, k1 = rnd(-S.wind, S.wind), k2 = rnd(-S.wind, S.wind); pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, w = Math.sin(t * 3.1416) * k1 + Math.sin(t * 6.283) * k2; pts.push([lerp(a.cx, b.cx, t) + nx * w, lerp(a.cy, b.cy, t) + ny * w]); } }
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1; for (let k = 0; k <= n; k++) brush(clamp(lerp(x0, x1, k / n), 3, gw - 3), clamp(lerp(y0, y1, k / n), 3, gh - 3), r, tb); }
  }
  // ---- сборка
  const F = { fi, bid, gw, gh, sol, w: gw * T, h: gh * T, portal: null, corrs: [], rooms: [], camps: [], loot: [], patches: [], seals: 0, need: plan.filter((k) => k === "lair").length };
  nodes.sort((a, b) => (a.kind === "start" ? -1 : b.kind === "start" ? 1 : 0));
  for (const n of nodes) addRoom(F, n);
  const st = F.rooms[0]; F.boss = F.rooms.find((m) => m.kind === "boss"); F.boss.sealed = true;
  F.out = { i: -1, kind: "out", x: -1e9, y: -1e9, w: 0, h: 0, cx: -1e9, cy: -1e9, state: "clear", seen: false, props: [], obst: [] };
  smoothField(F);
  // всё, кроме босса, должно быть достижимо при запечатанной двери, а босс — после снятия печатей
  let D = flood(F, st.cx, st.cy, 1e9); if (F.rooms.some((m) => m !== F.boss && flowAt(F, D, m.cx, m.cy) < 0)) return null;
  F.boss.sealed = false; const D2 = flood(F, st.cx, st.cy, 1e9); F.boss.sealed = true; if (flowAt(F, D2, F.boss.cx, F.boss.cy) < 0) return null;
  F.start = D; for (const m of F.rooms) m.far = Math.max(0, flowAt(F, m === F.boss ? D2 : D, m.cx, m.cy));
  addSecret(F); smoothField(F);
  F.fog = new Float32Array(gw * gh).fill(1); F.seenT = new Uint8Array(gw * gh);
  for (const m of F.rooms) { decorateRoom(m, fi); if (m.obst) m.obst = m.obst.filter((o) => (o.type === "spikes" || Math.hypot(o.x - m.cx, o.y - m.cy) > o.r + 76) && (o.type === "spikes" ? field(F, o.x + o.w / 2, o.y + o.h / 2) < 0.3 : [0, 1, 2, 3, 4, 5].every((k) => field(F, o.x + Math.cos(k * 1.05) * (o.r + 44), o.y + Math.sin(k * 1.05) * (o.r + 44)) < 0.4))); if (m.props) m.props = m.props.filter((o) => field(F, o.x, o.y) < 0.35); }
  // ямы и камни для поиска пути — тоже стены; если они перекрыли проход, убираем их
  const mask = () => { F.obs = new Uint8Array(gw * gh); for (const m of F.rooms) for (const o of m.obst || []) { if (o.type === "spikes") continue; const R = o.r + 16; for (let y = Math.floor((o.y - R) / T); y <= (o.y + R) / T; y++) for (let x = Math.floor((o.x - R) / T); x <= (o.x + R) / T; x++) if (((x + 0.5) * T - o.x) ** 2 + ((y + 0.5) * T - o.y) ** 2 < R * R) F.obs[y * gw + x] = 1; } };
  mask(); D = flood(F, st.cx, st.cy, 1e9); if (F.rooms.some((m) => m !== F.boss && m.kind !== "secret" && flowAt(F, D, m.cx, m.cy) < 0)) { for (const m of F.rooms) if (m.obst) m.obst = m.obst.filter((o) => o.type === "spikes"); mask(); D = flood(F, st.cx, st.cy, 1e9); } F.start = D;
  populate(F); return F;
}
function addRoom(F, n) {
  const kind = n.kind === "lair" || n.kind === "den" ? "fight" : n.kind, m = { i: F.rooms.length, kind, lair: n.kind === "lair", den: n.kind === "den", x: n.tx * T, y: n.ty * T, w: n.tw * T, h: n.th * T, cx: Math.round(n.cx * T), cy: Math.round(n.cy * T), state: kind === "fight" || kind === "boss" ? "idle" : "clear", seen: false, waves: 0, chest: null };
  F.rooms.push(m); F.rid = F.rid || new Int16Array(F.gw * F.gh).fill(-1);
  for (let y = n.ty; y < n.ty + n.th; y++) for (let x = n.tx; x < n.tx + n.tw; x++) F.rid[y * F.gw + x] = m.i;
  return m;
}
// тайная комната: за треснувшей стеной рядом с одним из мест
function addSecret(F) {
  const [w, h] = ROOM_T.secret, { gw, gh, sol } = F;
  for (let t = 0; t < 400; t++) {
    const b = pick(F.rooms.filter((m) => m.kind !== "boss" && m.kind !== "start")), dir = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const cx = Math.round(b.cx / T + dir[0] * (b.w / T / 2 + w / 2 + 2)), cy = Math.round(b.cy / T + dir[1] * (b.h / T / 2 + h / 2 + 2)), x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
    if (x0 < 3 || y0 < 3 || x0 + w > gw - 3 || y0 + h > gh - 3) continue;
    let ok = true; for (let y = y0 - 1; y <= y0 + h && ok; y++) for (let x = x0 - 1; x <= x0 + w; x++) if (!sol[y * gw + x] || F.rid[y * gw + x] >= 0) { ok = false; break; }
    if (!ok) continue;
    const tiles = []; let crack = null;
    for (let k = 0; k < 40; k++) { const x = b.cx / T + dir[0] * k * 0.5, y = b.cy / T + dir[1] * k * 0.5, i = Math.floor(y) * gw + Math.floor(x); if (sol[i]) { crack = crack || { x: x * T, y: y * T }; for (const o of [-1, 0, 1]) tiles.push(Math.floor(y + (dir[0] ? o : 0)) * gw + Math.floor(x + (dir[1] ? o : 0))); } if (Math.abs(x - cx) < 1 && Math.abs(y - cy) < 1) break; }
    if (!crack) continue;
    for (let y = y0 + 1; y < y0 + h - 1; y++) for (let x = x0 + 1; x < x0 + w - 1; x++) sol[y * gw + x] = 0;
    const m = addRoom(F, { kind: "secret", tx: x0, ty: y0, tw: w, th: h, cx: x0 + w / 2, cy: y0 + h / 2 });
    F.corrs.push({ hidden: true, a: b, b: m, crack, tiles, x: crack.x, y: crack.y, w: 1, h: 1 }); return;
  }
}
function openSecret(c) { const F = GS.floor; for (const i of c.tiles) F.sol[i] = 0; smoothField(F); F.path = null; F.chunks = null; F.navT = 0; c.hidden = false; c.b.seen = true; }

// ---------------------------------------------------------------- поле проходимости: сглаженное, поэтому стены плавные
function smoothField(F) {
  const { gw, gh, sol } = F, f = new Float32Array(gw * gh).fill(1);
  for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; f[i] = (sol[i] * 4 + (sol[i - 1] + sol[i + 1] + sol[i - gw] + sol[i + gw]) * 2 + sol[i - gw - 1] + sol[i - gw + 1] + sol[i + gw - 1] + sol[i + gw + 1]) / 16; }
  F.f = f;
}
function field(F, x, y) {
  const gx = x / T - 0.5, gy = y / T - 0.5, ix = Math.floor(gx), iy = Math.floor(gy); if (ix < 0 || iy < 0 || ix >= F.gw - 1 || iy >= F.gh - 1) return 1;
  const a = gx - ix, b = gy - iy, i = iy * F.gw + ix, f = F.f; return (f[i] * (1 - a) + f[i + 1] * a) * (1 - b) + (f[i + F.gw] * (1 - a) + f[i + F.gw + 1] * a) * b;
}
const _ring8 = Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.7854), Math.sin(i * 0.7854)]);
// закрытая комната: печать не пускает внутрь, бой с боссом не выпускает наружу
const barred = (m) => m.sealed || (m.kind === "boss" && m.state === "fight");
function inBar(m, x, y, r) { const k = 10 + r; if (x < m.x - k || x > m.x + m.w + k || y < m.y - k || y > m.y + m.h + k) return false; return m.sealed || x < m.x + k || x > m.x + m.w - k || y < m.y + k || y > m.y + m.h - k; }
function walkable(x, y, r = 0, proj = false) {
  const F = GS.floor; if (field(F, x, y) >= 0.5) return false;
  if (r > 0) for (const [a, b] of _ring8) if (field(F, x + a * r, y + b * r) >= 0.5) return false;
  if (barred(F.boss) && inBar(F.boss, x, y, r)) return false;
  const m = roomAt(x, y); return !m || !obstacleBlocks(m, x, y, r, proj);
}
function roomAt(x, y, pad = 0) {
  const F = GS.floor, ix = Math.floor(x / T), iy = Math.floor(y / T); if (ix < 0 || iy < 0 || ix >= F.gw || iy >= F.gh) return null;
  const k = F.rid[iy * F.gw + ix]; if (k < 0) return null; const m = F.rooms[k];
  return pad && (x < m.x + pad || x > m.x + m.w - pad || y < m.y + pad || y > m.y + m.h - pad) ? null : m;
}
// ---------------------------------------------------------------- поиск пути: волна по плиткам
function flood(F, x, y, max) {
  const { gw, gh, f } = F, D = new Int16Array(gw * gh).fill(-1), q = [], s = Math.floor(y / T) * gw + Math.floor(x / T), B = barred(F.boss) ? F.boss : null, inB = (i) => { const u = (i % gw + 0.5) * T, v = (Math.floor(i / gw) + 0.5) * T; return u > B.x && u < B.x + B.w && v > B.y && v < B.y + B.h; }, side = B && inB(s);
  if (!(s >= 0 && s < D.length)) return D; D[s] = 0; q.push(s);
  const O = F.obs, ok = (i) => f[i] < 0.5 && !(O && O[i]) && (!B || inB(i) === side);
  for (let h = 0; h < q.length; h++) {
    const i = q[h], d = D[i] + 1; if (d > max) break;
    const l = ok(i - 1), r = ok(i + 1), u = ok(i - gw), w = ok(i + gw), go = (j) => { if (D[j] < 0) { D[j] = d; q.push(j); } };
    if (l) go(i - 1); if (r) go(i + 1); if (u) go(i - gw); if (w) go(i + gw);
    if (l && u && ok(i - gw - 1)) go(i - gw - 1); if (r && u && ok(i - gw + 1)) go(i - gw + 1); if (l && w && ok(i + gw - 1)) go(i + gw - 1); if (r && w && ok(i + gw + 1)) go(i + gw + 1);
  }
  return D;
}
function flowAt(F, D, x, y) { const ix = Math.floor(x / T), iy = Math.floor(y / T); return ix < 0 || iy < 0 || ix >= F.gw || iy >= F.gh ? -1 : D[iy * F.gw + ix]; }
// направление к источнику волны из точки: [dx, dy] единичный или null
function flowDir(F, D, x, y) {
  const ix = Math.floor(x / T), iy = Math.floor(y / T); let best = null, bd = 1e9; const here = flowAt(F, D, x, y);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const xx = (ix + i + 0.5) * T, yy = (iy + j + 0.5) * T, d = flowAt(F, D, xx, yy); if (d < 0 || (here >= 0 && d >= here)) continue; if (i && j && (flowAt(F, D, xx, (iy + 0.5) * T) < 0 || flowAt(F, D, (ix + 0.5) * T, yy) < 0)) continue; const c = d + Math.hypot(xx - x, yy - y) / T * 0.6; if (c < bd) { bd = c; best = [xx - x, yy - y]; } }
  if (!best) return null; const l = Math.hypot(best[0], best[1]) || 1; return [best[0] / l, best[1] / l];
}
function sees(x0, y0, x1, y1) { const F = GS.floor, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 40); for (let i = 1; i < n; i++) if (field(F, lerp(x0, x1, i / n), lerp(y0, y1, i / n)) >= 0.5) return false; return true; }

// ---------------------------------------------------------------- население этажа
function campAt(F, x, y, R, kinds, n, o = {}) {
  const list = []; for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) { const a = rnd(0, 6.283), d = Math.sqrt(Math.random()) * R, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.75; if (field(F, px, py) < 0.25 && !(o.room && obstacleBlocks(o.room, px, py, 26))) { list.push({ kind: pick(kinds), x: px, y: py }); break; } }
  const c = Object.assign({ x, y, list, left: 0, spawned: false, awake: false }, o); F.camps.push(c); return c;
}
function populate(F) {
  const fi = F.fi, B = DATA.biomes[fi % DATA.biomes.length], pool = Object.keys(B.kinds), maxFar = Math.max(...F.rooms.map((m) => m.far || 0)), HT = GS.heat || 0;
  // у каждого логова своя порода: сначала раздаём всех обитателей этажа по одному, чтобы встретить каждого
  const bag = pool.slice().sort(() => Math.random() - 0.5); let bi = 0; const next = () => bag[bi++ % bag.length];
  for (const m of F.rooms) {
    if (!isDen(m)) continue; const k = (m.far || 0) / Math.max(1, maxFar), main = next(), mix = formation(fi, pool, main);
    const n = Math.round((m.lair ? 13 : 10) + fi * 1.15 + k * 4 + HT * 0.6), c = campAt(F, m.cx, m.cy, Math.min(m.w, m.h) * 0.42, mix, Math.min(m.lair ? 30 : 26, n), { room: m, w: Math.round(k * 8) });
    trimRoles(c.list, main); m.camp = c; m.main = main; if (m.lair) c.list.push({ kind: main, x: m.cx, y: m.cy, champ: true, keeper: true });
    else if ((fi > 0 || HT >= 3) && Math.random() < 0.35 + fi * 0.06) c.list.push({ kind: pick(pool), x: m.cx, y: m.cy, champ: true });
    m.reward = m.lair ? "seal" : pick(["chest", "chest", "gems", "coins"]);
  }
  // стаи на тропах
  const spots = []; for (let t = 0; t < 900 && spots.length < 6 + Math.min(12, fi * 1.2); t++) { const i = rndi(0, F.sol.length - 1); if (F.f[i] > 0.2 || F.rid[i] >= 0 || F.start[i] < 13) continue; const x = (i % F.gw + 0.5) * T, y = (Math.floor(i / F.gw) + 0.5) * T; if (spots.some((s) => Math.hypot(s[0] - x, s[1] - y) < 620)) continue; spots.push([x, y]); const k1 = next(); trimRoles(campAt(F, x, y, 150, [k1, k1, pick(pool)], Math.min(14, 4 + Math.round(fi * 0.9 + HT * 0.25) + rndi(0, 2)), { w: 3 }).list, k1); }
  // стихийные лужи и бочки: их можно поджечь, заморозить, пустить по ним ток
  const PT = { forest: ["grass", "water"], caves: ["crystal", "water"], shroom: ["grass", "water"], ruins: ["oil", "grass"], ash: ["oil"], ice: ["water", "crystal"], storm: ["water", "oil"], mirror: ["crystal", "water"], reactor: ["water", "oil"], heart: ["grass", "oil", "crystal", "water"] }[F.bid];
  for (let t = 0, n = 0; t < 500 && n < 22 + fi; t++) { const i = rndi(0, F.sol.length - 1); if (F.f[i] > 0.05) continue; const x = (i % F.gw + 0.5) * T, y = (Math.floor(i / F.gw) + 0.5) * T, r = rnd(70, 118); if (Math.hypot(x - F.rooms[0].cx, y - F.rooms[0].cy) < 300 || F.patches.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + r + 60)) continue; const m = F.rid[i] >= 0 ? F.rooms[F.rid[i]] : null; if (m && (m.kind === "boss" || m.kind === "shop" || m.kind === "secret" || (m.obst || []).some((o) => o.type === "pit" && Math.hypot(o.x - x, o.y - y) < o.r + r))) continue; F.patches.push({ x, y, r, ty: pick(PT), cd: 0, s: rnd(0, 6) }); n++; }
  for (let t = 0, n = 0; t < 500 && n < 14 + fi; t++) { const i = rndi(0, F.sol.length - 1); if (F.f[i] > 0.25 || F.start[i] < 6) continue; const m = F.rid[i] >= 0 ? F.rooms[F.rid[i]] : F.out; if (m.kind === "boss" || m.kind === "shop" || m.kind === "secret") continue; const x = (i % F.gw + 0.5) * T, y = (Math.floor(i / F.gw) + 0.5) * T; if (obstacleBlocks(m, x, y, 20)) continue; m.props.push({ type: Math.random() < 0.62 ? "barrel" : "crate", x, y, r: 17, hp: 1 }); n++; }
  // запись первого отряда — в самом дальнем обычном месте
  const far = F.rooms.filter((m) => m.den || m.kind === "altar").sort((a, b) => b.far - a.far)[0]; if (far) far.log = { x: far.cx + 60, y: far.cy + 40, read: false };
}
