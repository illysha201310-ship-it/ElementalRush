// Мир из кубиков: один кубик — метр. Всё считается из числа, поэтому карта одна и та же при каждом входе. Картинки здесь нет, проверка: node tools/check.mjs
import { H } from './deep.js';
const { abs, sign, hypot, sin, cos, floor, round, max, min, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// biomes — области мира: g трава, leaf листва, tree порода, dens густота, fl цветы. near — мелочь из библиотеки: [модель, высота]
// lv — уровень врагов у начала мира, boss и blv — кто держит врата и какого он уровня
export const WORLDS = [
  { n: 'Зелёный край', c: 0x3dffb0, a: 0xffd76a, top: 0x0e2a66, hor: 0x5a8ab0, bot: 0x1c4258, g: 0x4f9a3c, s: 0x8a8f98, sun: 0xffe0b0, fire: 0xffa04a, sky: [1, .6, 0, 1], ridge: 1, air: [.25, .5, .16], rock: 0x8a9098, snow: 0xf2f8ff, dirt: 0x8a5f3c, road: 0xb89a68, sand: 0xe6d49a, brick: 0x8d9399, sea: 0x2f8fd8, lv: 1, blv: 6, boss: 'warlord', keys: [0], races: ['human', 'orc', 'elf'], lamp: 0xffc45a, hut: 0x9a6a3c,
    mobs: ['orcw', 'kobmage', 'bandit', 'owl', 'cube', 'golem'], sw: ['slime', 'kobold', 'thief', 'kobold', 'spider'],
    biomes: [{ n: 'луг', g: 0x62b546, leaf: [0x3f9a3a, 0x58b048], tree: 'oak', dens: .2, fl: [0xffe14a, 0xffffff, 0xff6a8a] }, { n: 'вишнёвая роща', g: 0x7cc25a, leaf: [0xff9ac8, 0xffc0dc], tree: 'cherry', dens: .42, fl: [0xff8ac0, 0xffffff] }, { n: 'рыжий лес', g: 0xa89a3c, leaf: [0xe0762a, 0xd2442a, 0xf0a83a], tree: 'pine', dens: .55, fl: [0xff7a2a, 0xffc23a] }],
    near: [['rock3J', 1.3], ['bush1F', 1.1], ['mushroom', .9], ['bush1E', 1], ['rock3H', 1.1]] },
  { n: 'Земли тьмы', c: 0xb07bff, a: 0x7dffb8, top: 0x140a38, hor: 0x6a4a9c, bot: 0x2a1850, g: 0x3c3456, s: 0x5a5070, sun: 0xd8c8ff, fire: 0x8affb0, sky: [1, .5, .8, 1], ridge: 3, storm: 1, air: [.9, .5, .16], rock: 0x4a4460, snow: 0x8a7ab0, dirt: 0x3a2c40, road: 0x6c6486, sand: 0x5c4c6a, brick: 0x56506c, sea: 0xff5a1f, lava: 1, lv: 7, blv: 15, boss: 'dragon', keys: [1, 2], races: ['drow', 'undead', 'god'], lamp: 0x8affb0, hut: 0x3c3050,
    mobs: ['drowm', 'drowb', 'wraith', 'lich', 'mino', 'warrior', 'mage', 'eye'], sw: ['minion', 'spider', 'rogue', 'minion'],
    biomes: [{ n: 'сумрак', g: 0x4a4478, leaf: [0x6a3ab0, 0x8a4ad0], tree: 'shroom', dens: .34, fl: [0x7dffb8, 0xc86bff] }, { n: 'костяная пустошь', g: 0x7a7488, leaf: [0xe0d8c8, 0xc8c0b0], tree: 'dead', dens: .22, fl: [0xff5a7a] }, { n: 'кристальный бор', g: 0x2c4a66, leaf: [0x5ad8ff, 0x8a9aff], tree: 'crystal', dens: .36, fl: [0x5ad8ff, 0xffffff] }],
    near: [['skullAndBoneScatter', .5], ['rock3E', 1.5], ['graveA', 1.6], ['obsidianFangRock', 2.2], ['graveB', 1.6], ['boneWarningTotem', 2.4]] },
];
export const P = 48, EDGE = 5, CH = 24; // шаг мест, сколько мест до моря, сторона куска карты
const KINDS = [['den', .36], ['chest', .11], ['crystal', .09], ['shrine', .07], ['elite', .11], ['horde', .1], ['wild', .16]];

const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const vn = (x, y, s) => { const i = floor(x), j = floor(y); x -= i; y -= j; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * x + (c - a) * y + (a - b - c + d) * x * y; };

export function makeWorld(seed, fl) {
  const B = WORLDS[(fl - 1) % 2], loop = (fl - 1) >> 1, h = (...a) => H(seed, fl, ...a), s0 = h(1) * 1e6 | 0, memo = new Map(), sp = {}, id = (a, b) => a + ',' + b, far = loop ? loop * 14 : 0, lv0 = B.lv + far, blv = B.blv + far;
  // ---- места: врата далеко, залы ключей в другой стороне, у костров можно отдохнуть
  const spot = (k, t, d) => { for (let i = 0; i < 40; i++) { const q = t + (i % 2 ? 1 : -1) * (i >> 1) * .3, a = round(cos(q) * d), b = round(sin(q) * d); if (!sp[id(a, b)] && hypot(a, b) <= EDGE) { sp[id(a, b)] = k; return [a, b]; } } }, t0 = h(2) * 6.283; sp['0,0'] = 'start';
  const goal = spot(B.boss === 'dragon' ? 'end' : 'gate', t0, 4.4), halls = B.keys.map((k, i) => spot('key', t0 + 2.1 + i * 2.1, 3.4)), signs = loop ? [] : [0, 1, 2].map((i) => spot('sign', t0 + 1 + i * 2.09, 1.7)); spot('fire', t0, 3.1); for (const i of [0, 1, 2, 3]) spot('fire', t0 + .8 + i * 1.57, 2.8); for (const i of [0, 1, 2, 3, 4]) spot('camp', t0 + .3 + i * 1.26, i ? 2.2 + i % 3 : 1);
  const has = (a, b) => hypot(a, b) <= EDGE + .2, parent = (a, b) => { if (!a && !b) return null; if (!a) return [a, b - sign(b)]; if (!b) return [a - sign(a), b]; return h(a, b, 1) < .5 ? [a - sign(a), b] : [a, b - sign(b)]; }, is = (p, a, b) => p && p[0] === a && p[1] === b;
  const link = (a, b, c, d) => has(a, b) && has(c, d) && (is(parent(a, b), c, d) || is(parent(c, d), a, b) || h(a, b, c, d, 2) < .25);
  const base = (x, z) => { const e = vn(x / 46, z / 46, s0 + 1) * .62 + vn(x / 19, z / 19, s0 + 2) * .3 + vn(x / 7, z / 7, s0 + 3) * .08, r = abs(vn(x / 74, z / 74, s0 + 4) - .5); return e * 12 - 1.4 - sm(.055, 0, r) * 4.5; };
  function region(a, b) {
    const k = id(a, b); if (memo.has(k)) return memo.get(k); const d = hypot(a, b); let kind = sp[k], u = h(a, b, 5); if (!kind) for (const [q, w] of KINDS) { kind = q; if ((u -= w) < 0) break; } if (!has(a, b)) kind = 'sea';
    const top = ['gate', 'end', 'key'].includes(kind), x = a * P + (top ? 0 : round(h(a, b, 7) * 12 - 6)), z = b * P + (top ? 0 : round(h(a, b, 8) * 12 - 6)), n = h(a, b, 9);
    const R = { a, b, id: k, kind, top, x, z, s: top ? 19 : kind === 'camp' ? 13 : 9 + h(a, b, 6) * 4, lv: max(1, lv0 + round(d * 1.15 - .4)), race: B.races[n * B.races.length | 0], ph: h(a, b, 12) * 6.28, y: clamp(round(base(x, z)), 2, 7), ki: B.keys[halls.findIndex((q) => is(q, a, b))] }; if (kind === 'gate' || kind === 'end') R.lv = blv; memo.set(k, R); return R;
  }
  // ---- столбик карты: y высота, t порода (0 трава, 1 дорога, 2 песок, 3 камень, 4 снег, 5 кладка), c занятость местом или дорогой, b область
  const at = (x, z) => [floor(x / P + .5), floor(z / P + .5)], out = { y: 0, t: 0, c: 0, b: 0 };
  function col(i, j) {
    const x = i + .5, z = j + .5, [a, b] = at(x, z); let y = base(x, z), m = sm(.6, .72, vn(x / 58, z / 58, s0 + 5)), wp = 0, py = 0, wr = 0, ry = 0, top = 0; m *= 9 + 15 * vn(x / 12, z / 12, s0 + 6);
    const X = x + (vn(x / 11, z / 11, s0 + 7) - .5) * 9, Z = z + (vn(x / 11, z / 11, s0 + 8) - .5) * 9;
    for (let p = a - 1; p < a + 2; p++) for (let q = b - 1; q < b + 2; q++) {
      const R = region(p, q); if (R.kind === 'sea') continue; const w = 1 - sm(R.s, R.s + 10, hypot(x - R.x, z - R.z)); if (w > wr) { wr = w; ry = R.y; top = R.top && w > .97 ? 1 : 0; }
      for (let k = 0; k < 2; k++) { const c = p + (k ? 0 : 1), d = q + k; if (!link(p, q, c, d)) continue; const S = region(c, d), ux = S.x - R.x, uz = S.z - R.z, t = clamp(((X - R.x) * ux + (Z - R.z) * uz) / (ux * ux + uz * uz), 0, 1), e = 1 - sm(2.4, 9, hypot(X - R.x - ux * t, Z - R.z - uz * t)); if (e > wp) { wp = e; py = R.y + (S.y - R.y) * sm(.25, .75, t); } }
    }
    y = y + m; y += (py - y) * wp; y += (ry - y) * wr; const ed = hypot(x, z) / P; if (ed > EDGE) y -= sm(EDGE, EDGE + .8, ed) * 16 * (1 - wr);
    const mt = m * (1 - wp) * (1 - wr), bi = vn(x / 84, z / 84, s0 + 9) + (hash(i, j, 3) - .5) * .05; out.y = max(-3, round(y)); out.c = max(wp, wr); out.b = bi < .43 ? 0 : bi < .58 ? 1 : 2; out.t = top && hash(i, j, 4) < .8 ? 5 : wp > .86 && hash(i, j, 5) < .88 ? 1 : mt > 3.5 ? (out.y > 17 ? 4 : 3) : out.y < 1 || (out.y < 2 && y < 1.4) ? 2 : 0; return out;
  }
  // ---- постройки мест: [x, низ, z, ширина, высота, глубина, цвет, светится, твёрдое]
  function build(R) {
    if (R.box) return R.box; const L = (R.box = []), y = R.y, q = (k) => h(R.a, R.b, 50 + k), br = B.brick, dk = shade(br, .8), put = (x, z, w, hh, d, c = br, g = 0, s = 1, y0 = 0) => L.push([R.x + x, y + y0, R.z + z, w, hh, d, c, g, s]);
    const lamp = (x, z, hh = 3) => { put(x, z, .5, hh, .5, B.hut); put(x, z, .9, .9, .9, B.lamp, 1, 0, hh); put(x, z, 1.2, .25, 1.2, B.hut, 0, 0, hh + .9); };
    if (R.top) { for (let i = 0; i < 44; i++) { const t = i / 44 * 2 * PI, k = (t / PI * 2 + .5) % 1; if (abs(k - .5) < .15) continue; const tw = abs(abs(k - .5) - .19) < .03, hh = tw ? 9 : 3 + floor(q(i) * 4); put(round(cos(t) * 21), round(sin(t) * 21), 3, hh, 3, i % 3 ? br : dk); if (tw) { put(round(cos(t) * 21), round(sin(t) * 21), 4, 1, 4, dk, 0, 0, hh); put(round(cos(t) * 21), round(sin(t) * 21), 1.2, 1.4, 1.2, R.ki != null ? B.a : B.lamp, 1, 0, hh + 1); } } for (const a of [-1, 1]) for (const b of [-1, 1]) { put(a * 12, b * 12, 2, 6, 2, dk); put(a * 12, b * 12, 3, 1, 3, br, 0, 0, 6); } }
    else if (R.kind === 'start' || R.kind === 'fire') for (const a of [-1, 1]) for (const b of [-1, 1]) lamp(a * 6, b * 6);
    else if (R.kind === 'chest') { const n = 5; for (let i = -n; i <= n; i++) for (const [x, z] of [[i, -n], [-n, i], [n, i]]) if (q(i * 3 + x + 40) < .8) put(x, z, 1, 1 + floor(q(i + x * 7 + z + 90) * 4), 1, i % 2 ? br : dk); }
    else if (R.kind === 'elite') for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283 + R.ph; put(round(cos(t) * 8), round(sin(t) * 8), 1.4, 5, 1.4, dk); put(round(cos(t) * 8), round(sin(t) * 8), .8, .8, .8, 0xff3050, 1, 0, 5); }
    else if (R.kind === 'horde') for (let i = 0; i < 16; i++) { const t = i / 16 * 6.283; if (i % 4 === 0) continue; put(cos(t) * 10, sin(t) * 10, .8, 2 + q(i) * 2, .8, B.hut); }
    else if (R.kind === 'camp') { for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283, k = (t / PI * 2 + .5) % 1; if (abs(k - .5) < .2) continue; put(round(cos(t) * 13), round(sin(t) * 13), 1, 1 + i % 2 * .5, 1, B.hut); } lamp(5, 5); lamp(-5, -5); }
    else if (R.kind === 'den') { const n = 3 + floor(q(1) * 4); for (let i = 0; i < n; i++) { const t = q(i + 2) * 6.283, r = 6 + q(i + 20) * 3, w = 1 + floor(q(i + 30) * 3); put(round(cos(t) * r), round(sin(t) * r), w, 1 + floor(q(i + 40) * 3), 1, i % 2 ? br : dk); } }
    else if (R.kind === 'wild') { // то, что видно издалека
      const k = floor(q(1) * 4), lf = B.biomes[floor(q(2) * 3)].leaf; if (k === 0) { put(0, 0, 7, 16, 7, br); put(0, 0, 9, 1, 9, dk, 0, 0, 16); for (const a of [-1, 1]) for (const b of [-1, 1]) put(a * 4, b * 4, 1, 2, 1, br, 0, 0, 17); put(0, 0, 2, 3, 2, B.lamp, 1, 0, 17); for (const t of [5, 10]) put(0, 3.55, 1.2, 2, .2, B.lamp, 1, 0, t); }
      if (k === 1) { put(0, 0, 4, 15, 4, B.hut); for (const [x, z, w, y0] of [[0, 0, 17, 13], [0, 0, 13, 17], [0, 0, 8, 21], [6, 3, 8, 11], [-6, -3, 8, 12], [-3, 6, 7, 11]]) put(x, z, w, w > 9 ? 4 : 3, w, lf[(x + w) % lf.length | 0] ?? lf[0], 0, 0, y0); for (const [x, z] of [[3, 0], [-3, 1], [0, 3], [1, -3]]) put(x, z, 2, 2, 2, B.hut); }
      if (k === 2) { for (const a of [-1, 1]) put(a * 5, 0, 3, 11, 3, br); put(0, 0, 15, 3, 4, dk, 0, 0, 11); put(0, 0, 2, 2, 4.2, B.c, 1, 0, 11.5); }
      if (k === 3) for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283; put(round(cos(t) * 8), round(sin(t) * 8), 2, 4 + i % 3 * 2, 1.4, br); if (i % 3) put(round(cos(t) * 8), round(sin(t) * 8), .5, 1.6, 1.5, B.a, 1, 0, 2); } }
    return L;
  }
  function tree(L, x, y, z, b, r) {
    const T = B.biomes[b], lf = T.leaf[floor(r * 97) % T.leaf.length], l2 = shade(lf, .84), bk = B.lava ? 0x4a3a5c : T.tree === 'cherry' ? 0x6a4038 : 0x7a5230, o = (dx, dy, dz, w, hh, d, c, g = 0) => L.push([x + dx, y + dy, z + dz, w, hh, d, c, g, 0]), n = 4 + floor(r * 3.9);
    if (T.tree === 'oak') { o(0, 0, 0, 1, n, 1, bk); o(0, n - 2, 0, 5, 2, 5, l2); o(0, n, 0, 3, 1, 3, lf); o(0, n + 1, 0, 1, 1, 1, lf); o(1, n, 0, 3, 1, 1, lf); }
    if (T.tree === 'cherry') { o(0, 0, 0, 1, n, 1, bk); o(1, n - 1, 0, 2, 1, 1, bk); o(0, n, 0, 6, 1, 5, l2); o(.5, n + 1, .5, 5, 1, 6, lf); o(0, n + 2, 0, 3, 1, 3, lf); o(3, n - 1, 0, 2, 1, 2, lf); o(-3, n - 1, 1, 2, 1, 2, l2); }
    if (T.tree === 'pine') { o(0, 0, 0, 1, n + 3, 1, bk); for (let i = 0; i < 4; i++) o(0, 2 + i * 1.5, 0, 5.4 - i * 1.3, 1, 5.4 - i * 1.3, i % 2 ? lf : l2); o(0, 8, 0, .8, 1.4, .8, lf); }
    if (T.tree === 'shroom') { o(0, 0, 0, 1, n + 1, 1, 0xd8c8e8); o(0, n, 0, 5, 1, 5, l2); o(0, n + 1, 0, 3.4, 1, 3.4, lf); for (const [a, c] of [[1.6, 1], [-1, -1.7], [-1.5, 1.5]]) o(a, n + .55, c, .7, .5, .7, B.a, 1); }
    if (T.tree === 'dead') { o(0, 0, 0, 1, n + 2, 1, bk); o(1.5, n - 1, 0, 2, .7, .7, bk); o(2.3, n - 1, 0, .7, 2, .7, bk); o(-1.2, n, .4, 1.8, .6, .6, bk); o(-1.9, n, .4, .6, 1.8, .6, bk); }
    if (T.tree === 'crystal') { o(0, 0, 0, 1.6, n + 2, 1.6, lf, .55); o(1.2, 0, .6, 1, n - 1, 1, l2, .55); o(-1, 0, -.8, .9, n - 2, .9, l2, .55); }
  }
  // ---- кусок карты: высоты, что твёрдое, постройки, цвет для карты
  const tint = (o, i, j) => [B.biomes[o.b].g, B.road, B.sand, B.rock, B.snow, B.brick][o.t];
  function chunk(ci, cj) {
    const N = CH + 2, x0 = ci * CH, z0 = cj * CH, Y = new Int8Array(N * N), C = new Uint32Array(N * N), T = new Uint8Array(N * N), W = new Uint8Array(N * N), S = new Uint8Array(CH * CH), L = [], near = [], lamps = [], boxes = (L2, sol) => { for (const q of L2) { const [x, , z, w, , d] = q; if (floor(x / CH) === ci && floor(z / CH) === cj) { L.push(q); if (q[7] === 1 && q[6] === B.lamp) lamps.push([x, q[1] + .5, z, .4]); } if (q[8] && sol) for (let i = max(0, floor(x - w / 2 + .3) - x0); i <= min(CH - 1, floor(x + w / 2 - .3) - x0); i++) for (let j = max(0, floor(z - d / 2 + .3) - z0); j <= min(CH - 1, floor(z + d / 2 - .3) - z0); j++) S[i * CH + j] = 1; } };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const o = col(x0 + i - 1, z0 + j - 1), k = i * N + j; Y[k] = o.y; T[k] = o.t; W[k] = o.b * 50 + min(49, o.c * 49 | 0); C[k] = shade(tint(o), .93 + hash(x0 + i, z0 + j, 8) * .12); }
    const [a, b] = at(x0 + CH / 2, z0 + CH / 2); for (let p = a - 1; p < a + 2; p++) for (let q = b - 1; q < b + 2; q++) { const R = region(p, q); if (R.kind !== 'sea' && abs(R.x - x0 - CH / 2) < 40 && abs(R.z - z0 - CH / 2) < 40) boxes(build(R), 1); }
    for (let i = 0; i < CH; i++) for (let j = 0; j < CH; j++) {
      const k = (i + 1) * N + j + 1, x = x0 + i, z = z0 + j, y = Y[k], bi = W[k] / 50 | 0, c = W[k] % 50, r = hash(x, z, 11); if (T[k] || y < 1 || S[i * CH + j]) continue; const Q = B.biomes[bi];
      if (i % 5 === (hash(floor(x / 5), floor(z / 5), 12) * 5 | 0) && j % 5 === (hash(floor(x / 5), floor(z / 5), 13) * 5 | 0) && c < 4) { const u = hash(x, z, 14); if (u < Q.dens) { tree(L, x + .5, y, z + .5, bi, u / Q.dens); S[i * CH + j] = 1; continue; } if (u > .9) { const q = B.near[hash(x, z, 15) * B.near.length | 0]; near.push([q[0], x + .5, y, z + .5, q[1] * (.8 + r * .5), r * 6.3]); if (q[1] > 1.2) S[i * CH + j] = 1; continue; } }
      if (c < 46 && r < .1) L.push([x + .3 + r * 4, y, z + .5, .36, .25 + r * 3, .36, shade(Q.g, 1.18), 0, 0]); else if (c < 48 && r > .982) { L.push([x + .5, y, z + .5, .12, .5, .12, 0x3f8a3a, 0, 0], [x + .5, y + .5, z + .5, .36, .3, .36, Q.fl[hash(x, z, 16) * Q.fl.length | 0], B.lava ? 1 : 0, 0]); }
    }
    return { ci, cj, Y, C, T, S, L, near, lamps };
  }
  const tone = (i, j) => { const o = col(i, j), y = o.y, c = y < 1 ? B.sea : tint(o); return shade(c, .8 + min(14, y) * .025 + (y - col(i - 1, j - 1).y) * .09); }; // цвет точки для карты сверху
  return { fl, B, T: B.boss === 'dragon' ? 'end' : 'gate', goal, halls, signs, tone, region, link, at, has, h, col, chunk, blv, loop };
}
export const shade = (c, k) => (min(255, (c >> 16) * k) | 0) << 16 | (min(255, (c >> 8 & 255) * k) | 0) << 8 | (min(255, (c & 255) * k) | 0);

// Поверхность куска: верх каждого столбика, стенки там, где сосед ниже, и постройки. Вершина: место, нормаль, цвет, вид (0 земля, 1 бок травы, 2 светится, 3 постройка или дерево), верх стенки
export function mesh(q) {
  const N = CH + 2, { Y, C, T, L } = q, x0 = q.ci * CH, z0 = q.cj * CH, pos = [], nor = [], col = [], top = [], idx = [];
  const quad = (v, n, c, a, kind, ty) => { const o = pos.length / 3; for (let i = 0; i < 4; i++) { pos.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); nor.push(n[0] * 127, n[1] * 127, n[2] * 127, kind * 40); const k = a[i]; col.push((c >> 16) * k, (c >> 8 & 255) * k, (c & 255) * k, 255); top.push(ty); } a[0] + a[2] > a[1] + a[3] ? idx.push(o, o + 1, o + 2, o, o + 2, o + 3) : idx.push(o + 1, o + 2, o + 3, o + 1, o + 3, o); };
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 1; i <= CH; i++) for (let j = 1; j <= CH; j++) {
    const k = i * N + j, y = Y[k], c = C[k], x = x0 + i - 1, z = z0 + j - 1, up = (a, b) => (Y[(i + a) * N + j + b] > y ? 1 : 0), ao = (a, b) => { const s = up(a, 0) + up(0, b); return 1 - .16 * (s === 2 ? 3 : s + up(a, b)); };
    quad([x, y, z, x, y, z + 1, x + 1, y, z + 1, x + 1, y, z], [0, 1, 0], c, [ao(-1, -1), ao(-1, 1), ao(1, 1), ao(1, -1)], 0, y);
    for (const [a, b] of D) { const y1 = Y[(i + a) * N + j + b]; if (y1 >= y) continue; const g = y - y1 > 1 ? .72 : .84, v = a ? (a > 0 ? [x + 1, y1, z, x + 1, y, z, x + 1, y, z + 1, x + 1, y1, z + 1] : [x, y1, z + 1, x, y, z + 1, x, y, z, x, y1, z]) : b > 0 ? [x + 1, y1, z + 1, x + 1, y, z + 1, x, y, z + 1, x, y1, z + 1] : [x, y1, z, x, y, z, x + 1, y, z, x + 1, y1, z]; quad(v, [a, 0, b], c, [g, 1, 1, g], T[k] ? 0 : 1, y); }
  }
  for (const [cx, y, cz, w, h, d, c, g] of L) { const x = cx - w / 2, z = cz - d / 2, X = x + w, Z = z + d, Q = y + h, k = g ? 2 : 3, e = g ? 1 : .74; quad([x, Q, z, x, Q, Z, X, Q, Z, X, Q, z], [0, 1, 0], c, [1, 1, 1, 1], k, Q); quad([X, y, z, X, Q, z, X, Q, Z, X, y, Z], [1, 0, 0], c, [e, 1, 1, e], k, Q); quad([x, y, Z, x, Q, Z, x, Q, z, x, y, z], [-1, 0, 0], c, [e, 1, 1, e], k, Q); quad([X, y, Z, X, Q, Z, x, Q, Z, x, y, Z], [0, 0, 1], c, [e, 1, 1, e], k, Q); quad([x, y, z, x, Q, z, X, Q, z, X, y, z], [0, 0, -1], c, [e, 1, 1, e], k, Q); if (w > 1.5 && h < 5) quad([x, y, Z, x, y, z, X, y, z, X, y, Z], [0, -1, 0], c, [e, e, e, e], k, Q); }
  return { pos: new Float32Array(pos), nor: new Int8Array(nor), col: new Uint8Array(col), top: new Float32Array(top), idx: new Uint32Array(idx) };
}
