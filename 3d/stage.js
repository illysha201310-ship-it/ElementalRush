// Сцена: свет и тени, фигуры и движения, твёрдая земля, эффекты из нулей и единиц. Правил боя здесь нет
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone as skClone } from './vendor/SkeletonUtils.js';
import { initLook, fetchZ, loadPack, loadStone, dress, prop, chunkMesh, scatter, flames, envOf, lampPool, lights, uEye, PHONE, SIZE } from './look.js';
import { mesh, CH, P, EDGE, WATER, gridY, raster } from './world.js';
import { slab } from './dungeon.js';
import { snd } from './sound.js';

export const { sin, cos, hypot, atan2, max, min, abs, PI, random, sqrt, floor } = Math;
export const $ = (s) => document.querySelector(s), clamp = (v, a, b) => max(a, min(b, v)), rnd = (a, b) => a + random() * (b - a), pick = (a) => a[random() * a.length | 0], wrap = (a) => atan2(sin(a), cos(a)), V3 = (x, y, z) => new THREE.Vector3(x, y, z), hex = (c) => '#' + c.toString(16).padStart(6, '0');
export const G = (window.G = { mode: 'load', foes: [], npc: [], allies: [], shots: [], fx: [], obs: [], spin: [], lit: [], t: 0, slow: 0, stop: 0, shake: 0, gap: 0, h: null, F: null, doors: [] });

// ---------------------------------------------------------------- свет
export const R = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: !PHONE, powerPreference: 'high-performance' }); R.setPixelRatio(min(devicePixelRatio, PHONE ? 1.4 : 1.5)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.25; R.shadowMap.enabled = !PHONE; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .08, 210), hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 1), sun = new THREE.DirectionalLight(0xffffff, 2), glow = new THREE.PointLight(0xffc890, 0, 9, 1.6); scene.fog = new THREE.FogExp2(0, .016); scene.add(hemi, sun, sun.target, glow); lampPool(scene);
sun.castShadow = !PHONE; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 110 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
export function size() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
// тень идёт за героем шагами в пиксель своей карты, иначе её край дрожит
export function light(x, y, z) { const s = 60 / 2048 * 4, X = Math.round(x / s) * s, Z = Math.round(z / s) * s; sun.position.set(X + 22, y + 42, Z + 26); sun.target.position.set(X, y, Z); G.fr = (G.fr || 0) + 1; if (G.fr % 2) R.shadowMap.needsUpdate = true; }

// ---------------------------------------------------------------- материалы и картинки
export const add = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
export const tex = (f, n = 64) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export const softT = tex((g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.3, '#fffa'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const starT = tex((g) => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 5 : 31, a = i * PI / 4; g.lineTo(32 + cos(a) * r, 32 + sin(a) * r); } g.fill(); });
const mono = (n, k) => `900 ${n * k | 0}px Consolas, Menlo, monospace`;
const GLY = tex((g, n) => { g.fillStyle = '#fff'; g.font = mono(n, .8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0', n / 4, n * .54); g.fillText('1', n * .75, n * .54); }, 128), ONE = ['0', '1'].map((c) => tex((g, n) => { g.fillStyle = '#fff'; g.font = mono(n, .95); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, n / 2, n * .54); }, 64));
export const digT = tex((g, n) => { const k = 12, s = n / k; g.fillStyle = '#fff2'; g.fillRect(0, 0, n, n); g.fillStyle = '#fff'; g.font = mono(s, 1.05); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { g.globalAlpha = .35 + .65 * random(); g.fillText(random() < .5 ? '0' : '1', (i + .5) * s, (j + .5) * s); } }, 512);
export const runeT = tex((g, n) => { g.strokeStyle = g.fillStyle = '#fff'; g.translate(n / 2, n / 2); for (const [q, w] of [[.48, 4], [.38, 2], [.2, 2]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, n * q, 0, 7); g.stroke(); } g.lineWidth = 2; for (let t = 0; t < 2; t++) { g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + t * 1.0472; g.lineTo(cos(a) * n * .38, sin(a) * n * .38); } g.closePath(); g.stroke(); } g.font = `bold ${n * .085 | 0}px Consolas, Menlo, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 24; i++) { g.fillText(random() < .5 ? '0' : '1', 0, -n * .43); g.rotate(PI / 12); } }, 512);
const digR = {}; export const dig = (c, o = 1, r = 1) => { if (!digR[r]) { const t = (digR[r] = digT.clone()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r, r); t.needsUpdate = true; } return new THREE.MeshBasicMaterial({ color: c, map: digR[r], transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false }); };
// фигура: обычный материал плюс холодная кайма, вспышка от удара и рост снизу вверх (cut)
function skin(m, rim, cut, o = {}) {
  const t = new THREE.MeshStandardMaterial({ map: m.map || null, normalMap: m.normalMap || null, color: m.color?.clone() || 0xffffff, vertexColors: !!m.vertexColors, roughness: o.rough ?? max(.55, m.roughness ?? .8), metalness: o.metal ?? min(.5, m.metalness ?? 0), transparent: !!o.ghost, opacity: o.ghost || 1, side: m.side, emissive: 0, envMapIntensity: .8 }), uR = { value: new THREE.Color(rim) };
  t.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uR, uC: cut, uY: cut.y }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n  vW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uR; uniform float uC, uY; varying vec3 vW;').replace('#include <opaque_fragment>', `float cy = uC + uY - vW.y; if (cy < 0.) discard; float fr = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += uR * smoothstep(.35, .0, cy) * 2. + mix(uR, vec3(.5, .6, .8), .55) * fr * .16;\n#include <opaque_fragment>`); }; t.customProgramCacheKey = () => 'skin'; t.uR = uR; return t;
}
// предмет из света: умения, добыча, шары
export const lined = (geo, c) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .9, roughness: .4, transparent: true }));
export const fade = (g, k) => g.traverse((q) => { if (q.material) { q.material.userData.o ??= q.material.opacity; q.material.opacity = q.material.userData.o * k; } });

// ---------------------------------------------------------------- модели и движения
export const M = {}; const CL = {}, ld = new GLTFLoader(); let hipU = 1;
// оружие: файл, длина в метрах, как лежит в ладони
const WPN = { sword: ['m/w_estoc', 1.35, 'x'], great: ['sword2handed', 1.75], rust: ['skeletonBlade', 1.05], axe: ['axe2handed', 1.5], axe1: ['skeletonAxe', 1], hammer: ['m/w_hammer', 1.5], club: ['m/w_mace', 1.7], mace: ['m/w_mace', .95], bow: ['bowAWithString', 1.5, 'b'], sbow: ['bowAWithString', 1.1, 'b'], lbow: ['bowBWithString', 1.6, 'b'], staff: ['staffB', 1.9], bone: ['skeletonStaff', 1.75], rod: ['staffA', 1.75], shieldk: ['m/w_shieldk', 1.05, 's'] };
const BODY = ['human', 'elf', 'drow', 'orc', 'god', 'undead', 'dknight', 'barb', 'goblin', 'scav', 'plague', 'shield', 'boar', 'golem', 'vamp', 'lich', 'ogre', 'knight', 'skel'];
export async function load(on) {
  const F = { anims: 'anims', dragon: 'dragon', key: 'key', chest: 'm/w_chest', wolf: 'm/w_wolf', spider: 'm/w_spider' }; for (const k of BODY) F[k] = 'm/' + k; for (const k in WPN) F['w_' + k] = WPN[k][0]; const seen = {}, L = Object.entries(F); let n = 0;
  const get = (f) => (seen[f] ??= fetchZ('a/' + f + '.glb').catch(() => fetchZ('a/' + f + '.glb?r')).then((b) => ld.parseAsync(b, 'a/')).then((g) => { on(++n / (new Set(Object.values(F)).size + 2)); return g; }));
  await Promise.all([loadPack('a/world.bin').then(() => on(++n / 50)), loadStone().then(() => on(++n / 50)), ...L.map(async ([k, f]) => { const g = await get(f); M[k] = g.scene; if (k === 'anims') { const q = g.scene.getObjectByName('hips'); g.scene.updateMatrixWorld(true); hipU = q.getWorldScale(V3()).y; } if (['anims', 'dragon', 'wolf', 'spider'].includes(k)) for (const c of g.animations) CL[(k === 'anims' ? '' : k + '_') + c.name] = c; })]);
  for (const k in CL) if (!k.includes('_') || CL[k] && !/^(dragon|wolf|spider)_/.test(k)) CL[k].tracks = CL[k].tracks.filter((t) => /quaternion$/.test(t.name) || t.name === 'hips.position').map((t) => { if (t.name === 'hips.position') t.values = t.values.map((v) => v * hipU); return t; }); // кости у всех разной длины: берём только повороты и ход таза
  for (const k of [...BODY, 'dragon', 'wolf', 'spider']) { let H = 0, k0 = 1; M[k].traverse((q) => { if (q.userData.k) k0 = q.userData.k; if (q.isMesh) { q.geometry.computeBoundingBox(); H = max(H, q.geometry.boundingBox.max.y); } }); M[k].userData.hh = H; M[k].userData.hold = 0; M[k].traverse((q) => { if (q.userData.hold) M[k].userData.hold = 1; }); }
  { const b = new THREE.Box3().setFromObject(M.dragon); M.dragon.userData.hh = b.max.y - b.min.y; } initLook();
}
export const partOf = (k) => { let q; M[k].traverse((e) => { if (e.isMesh) q = e; }); return q; };
// оружие отдельным предметом: рукоять в нуле, клинок вверх
export function weapon(k, rim = 0, cut = { value: 99, y: { value: 0 } }, mats = [], one) {
  const [, len, how] = WPN[k], g = new THREE.Group(), w = M['w_' + k].clone(true); w.traverse((q) => { if (!q.isMesh) return; q.material = skin(q.material, rim, cut, { metal: how === 'b' ? 0 : .55, rough: how === 'b' ? .8 : .42 }); if (!/^m\//.test(WPN[k][0])) q.material.color.multiplyScalar(.5); q.castShadow = true; mats.push(q.material); }); w.position.set(0, 0, 0); if (how === 'x') w.rotation.set(-PI / 2, 0, 0), w.children[0] && w.children.forEach((c) => { c.position.set(0, 0, 0); c.quaternion.identity(); }), w.rotation.set(PI / 2, 0, 0); else w.children.forEach((c) => c.position.set(0, how === 's' ? 0 : c.position.y * .6, how === 's' ? .05 : 0));
  const b = new THREE.Box3().setFromObject(w), s = b.getSize(V3()); g.add(w); w.scale.multiplyScalar(len / max(s.x, s.y, s.z) / (one || 1)); g.userData.len = len; return g;
}
export function actor(model, w, hh, { rim = 0x8090b0, w2, ghost, tint } = {}) {
  const o = skClone(M[model]), U = M[model].userData, mats = [], cut = { value: 99, y: { value: 0 } }, W = [], own = ['dragon', 'wolf', 'spider'].includes(model), s = hh / U.hh; o.scale.setScalar(s); const L = []; o.traverse((q) => { if (q.isMesh) L.push(q); });
  for (const q of L) { q.frustumCulled = false; q.castShadow = true; q.receiveShadow = true; q.material = skin(q.material, rim, cut, { ghost }); if (tint) q.material.color.setHex(tint); mats.push(q.material); }
  const arm = (k, side) => { const slot = o.getObjectByName('handslot' + side) || o.getObjectByName('handslot.' + side); if (!slot) return; const g = weapon(k, rim, cut, mats, s / (hh > 2.3 ? hh / 1.95 : hh < 1.5 ? .85 : 1)); slot.add(g); if (ghost) g.traverse((q) => { if (q.isMesh) { q.material.transparent = true; q.material.opacity = ghost; } }); if (/shield/.test(k)) g.rotation.set(0, PI, 0); W.push([g, slot, k]); };
  if (w && !U.hold) arm(w, /bow/.test(w) ? 'l' : 'r'); if (w2) arm(w2, 'l'); o.userData.W = W;
  if (PHONE) { const sh = new THREE.Mesh(new THREE.CircleGeometry(.5 * hh / 1.9, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .4, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = .06 / s; sh.scale.setScalar(1 / s); o.add(sh); }
  const B = []; o.traverse((q) => q.isBone && B.push({ b: q, q: q.quaternion.clone(), p: q.position.clone(), rq: q.quaternion.clone(), rp: q.position.clone() })); const r = new THREE.Group(); r.add(o); r.userData.W = W; scene.add(r); return { B, o: r, body: o, mats, cut, mix: new THREE.AnimationMixer(o), cur: null, name: '', rig: own ? model : '', hh };
}
// у зверей и дракона свой скелет и мало движений: прыжок и удар достраивает pose
const own = { dragon: (n) => (/Run/.test(n) ? 'Run' : /Walk/.test(n) ? 'Walk' : /Attack|Magic|Taunt|Awaken|Throw/.test(n) ? 'FireBreath' : 'Idle'), wolf: (n) => (/Run|leap|Dodge/.test(n) ? 'Run' : /Walk/.test(n) ? 'Walk' : 'Idle') }; own.spider = own.wolf;
const MAP = { leap: 'Melee_1H_Attack_Jump_Chop', charge: 'Running_A' };
// имя с «^» — только верх тела, с «_» — только ноги: можно целиться и прикрываться на ходу
const UP = /^(spine|chest|head|upperarm|lowerarm|wrist|hand)/, half = (c, up) => (CL[c.name + (up ? '^' : '_')] ??= new THREE.AnimationClip(c.name + (up ? '^' : '_'), c.duration, c.tracks.filter((t) => UP.test(t.name) === up)));
export function clip(e, n) { const m = /[\^_]$/.exec(n)?.[0], k = m ? n.slice(0, -1) : n; if (e.rig) return CL[e.rig + '_' + own[e.rig](k)]; const c = CL[MAP[k] || k] || CL.Idle_A; return m ? half(c, m === '^') : c; }
// смена движения без рывка: новое идёт сразу, а разница со старой позой плавно гаснет. Кости хранят и чистую позу: смеситель three не переписывает то, что не менялось
function shift(e, T) { if (!e.bl?.n) for (const s of e.B) { s.q.copy(s.b.quaternion); s.p.copy(s.b.position); if (e.bl) { s.b.quaternion.copy(s.rq); s.b.position.copy(s.rp); } } e.bl = { n: 1, t: 0, T }; }
const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion();
export function anim(e, dt) {
  const L = e.bl; if (L && !L.n) for (const s of e.B) { s.b.quaternion.copy(s.rq); s.b.position.copy(s.rp); } e.mix.update(dt); if (!L) return; L.t += dt; const x = min(1, L.t / L.T), k = (1 - x) * (1 - x) * (1 + 2 * x);
  for (const s of e.B) { const { b } = s; if (L.n) { s.q.multiply(Q1.copy(b.quaternion).invert()); s.p.sub(b.position); } if (k > 0) { s.rq.copy(b.quaternion); s.rp.copy(b.position); b.quaternion.premultiply(Q0.identity().slerp(s.q, k)); b.position.addScaledVector(s.p, k); } } L.n = 0; if (k <= 0) e.bl = null;
}
export function legs(e, n, sp = 1) { if (e.rig || e.ln === n) { if (e.lg) e.lg.timeScale = sp; return; } shift(e, .22); e.lg?.stop(); const a = n ? e.mix.clipAction(clip(e, n + '_')) : null; if (a) { a.reset(); a.timeScale = sp; a.play(); } e.lg = a; e.ln = n; }
const STEP = /^(Walking_A|Running_A)$/; // шаг и бег меняются, не сбивая ногу
export function play(e, name, sp = 1, once = false, fd = .14, at = 0) {
  if (e.lg && !/\^$/.test(name)) legs(e, null); if (!once && e.name === name) { e.cur.timeScale = sp; e.cur.paused = false; return; } shift(e, .1 + fd); const a = e.mix.clipAction(clip(e, name)), o = e.cur; if (STEP.test(name) && STEP.test(e.name) && o && !at) at = o.time / o.getClip().duration * a.getClip().duration; if (o && o !== a) o.stop(); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = true; a.timeScale = sp; a.time = at; a.play(); e.cur = a; e.name = name;
}
// движение, подогнанное под момент удара: к моменту hit проходит доля f клипа
export const swing = (e, name, hit, f = .42, fd = .08) => play(e, name, clip(e, name).duration * f / max(.05, hit), true, fd);
// звери: замах, прыжок, падение — наклоном тела поверх бега
export function pose(e) { const S = e.st, f = S === 'wind' ? min(1, e.t / (e.A.w * e.q)) : 0, L = f > .72 ? sin((f - .72) / .28 * PI) : 0, b = e.body; let rx = 0, y = 0, rz = 0; if (S === 'wind') { rx = f < .72 ? .22 * f / .72 : -.35 * L; y = (f < .72 ? -.12 * f : .75 * L) * e.hh; } if (S === 'stag') rx = .25 * sin(min(1, e.t / .2) * PI); if (S === 'open') { rx = .25; y = -.12 * e.hh; } if (S === 'dead') rz = min(1.5, e.t * 6); if (e.rig === 'dragon') { rx *= .4; y *= .25; rz = 0; } const k = .35; b.rotation.x += (rx - b.rotation.x) * k; b.rotation.z += (rz - b.rotation.z) * k; b.position.y += (y - b.position.y) * k; }
export const flash = (e, c, v, t = .12) => { for (const m of e.mats) { m.emissive?.setHex(c); m.emissiveIntensity = v; } e.fl = t; };
export function junk(o) { o.removeFromParent(); o.traverse((q) => { if (q.isInstancedMesh) q.dispose(); if (q.geometry && !q.geometry.userData.keep) q.geometry.dispose(); q.skeleton?.dispose(); q.material?.dispose?.(); }); } // видеокарта сама память не отдаёт

// ---------------------------------------------------------------- земля: куски 24×24 вокруг героя; высота, твёрдое, луч
const CK = new Map(), RV = PHONE ? 3 : 4, kk = (i, j) => i * 4096 + j, N3 = CH + 3; let world = null, K = null; const OFF = []; for (let i = -RV; i <= RV; i++) for (let j = -RV; j <= RV; j++) if (hypot(i, j) < RV + .6) OFF.push([i, j]); OFF.sort((a, b) => hypot(...a) - hypot(...b));
const at = (x, z) => CK.get(kk(floor(x / CH), floor(z / CH)));
export const earth = (x, z) => { const c = at(x, z); return c ? gridY(c.Y, N3, x - c.ci * CH + 1, z - c.cj * CH + 1) : G.F && !G.F.dun ? G.F.col(x, z).y : 0; };
const cell = (c, x, z) => min(CH * 2 - 1, (x - c.ci * CH) * 2 | 0) * CH * 2 + min(CH * 2 - 1, (z - c.cj * CH) * 2 | 0);
// опора под ногами для того, кто стоит на высоте y: земля или верх постройки, на который можно шагнуть
export function ground(x, z, y = 99, up = .6) { const c = at(x, z), t = earth(x, z); if (!c) return t; const h = c.hi[cell(c, x, z)]; return h > t && h <= y + up ? h : t; }
export const wall = (x, z, y, up = .6, H = 1.6) => { const c = at(x, z); if (!c) return !!G.F?.dun; const k = cell(c, x, z); return c.hi[k] > y + up && c.lo[k] < y + H; };
export const solid = (x, y, z) => { const c = at(x, z); if (!c) return false; const k = cell(c, x, z); return (y < c.hi[k] && y > c.lo[k]) || y < earth(x, z) || (G.F.dun && y > G.F.ceil(x, z)); };
export function los(a, b, ya = 1.5, yb = 1.2) { const y0 = a.y + ya, y1 = b.y + yb, d = hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .6); for (let i = 1; i < n; i++) { const k = i / n; if (solid(a.x + (b.x - a.x) * k, y0 + (y1 - y0) * k, a.z + (b.z - a.z) * k)) return false; } return true; }
export const gy = (x, z) => { const q = G.h; return max(ground(x, z, q && hypot(q.x - x, q.z - z) < 40 ? q.y + 1.2 : 99, .6), G.F?.dun ? -99 : WATER); }; // где лежат эффекты
export function build(F) { // новый мир: прежний уходит целиком
  for (const q of G.obs) junk(q.o); Object.assign(G, { obs: [], spin: [], lit: [], doors: [], F }); if (world) junk(world); world = new THREE.Group(); scene.add(world); CK.clear(); const B = F.B, hc = B.dark ? B.hemiC : B.hor, far = PHONE ? 1.35 : 1;
  G.c = B.c; scene.background = new THREE.Color(B.hor); scene.fog.color.setHex(B.hor); scene.fog.density = B.fog * (B.dark ? 1 : far); hemi.color.setHex(hc).lerp(new THREE.Color(0xcfdcf0), B.dark ? .1 : .35); hemi.groundColor.setHex(B.bot).lerp(new THREE.Color(hc), .35); hemi.intensity = B.dark ? 1.5 : B.hemI * 2.2; sun.color.setHex(B.sun); sun.intensity = B.dark ? 0 : B.sunI * 1.5; sun.castShadow = !PHONE && !B.dark; glow.intensity = B.dark ? 9 : 3.4; glow.distance = B.dark ? 13 : 9;
  G.env?.dispose(); G.env = envOf(R, B); scene.environment = G.env.texture; scene.environmentIntensity = B.dark ? .35 : .55; K = { at: null, D: dress(world, B), S: scatter(world) }; G.sky = K.D.sky;
}
export const ob3 = (o) => { world.add(o); return o; };
// двери подземелья закрыты плитой в сетке твёрдого; открыть — вернуть сетку и положить остальные
export function seal() { for (const c of CK.values()) { if (!c.lo0) continue; c.lo.set(c.lo0); c.hi.set(c.hi0); for (const l of G.doors) raster(slab(l), c.ci, c.cj, c.lo, c.hi); } }
export function stream(px, pz, n = 1) { // достраивает куски по одному за кадр
  const ci = floor(px / CH), cj = floor(pz / CH), F = G.F; for (const [a, b] of OFF) { const i = ci + a, j = cj + b; if (CK.has(kk(i, j)) || (F.dun ? i < 0 || j < 0 || i * CH >= F.N || j * CH >= F.N : hypot(i * CH, j * CH) > P * (EDGE + 2))) continue; const c = F.chunk(i, j); c.m = chunkMesh(mesh(c)); world.add(c.m); if (F.dun) { c.lo0 = c.lo.slice(); c.hi0 = c.hi.slice(); } CK.set(kk(i, j), c); if (F.dun && G.doors.length) seal(); c.C0 = c.C; c.L = c.C = c.quads = null; if (hypot(a, b) < 3.5) K.at = null; if (!--n) break; }
  const key = ci + ',' + cj; if (K.at !== key) { K.at = key; K.S.clear(); G.lit = []; for (const [k, c] of CK) { const d = hypot(c.ci - ci, c.cj - cj); if (d > RV + 1.8) { c.m.removeFromParent(); c.m.geometry.dispose(); CK.delete(k); continue; } if (d < 3) G.lit.push(...c.lamps); if (d < (PHONE ? 2.3 : 3.6)) { for (const [q, x, y, z, s, ry] of c.inst) K.S.put(q, x, y, z, s, ry); for (const [q, x, y, z, hh, ry] of c.props) K.S.put(q, x, y - .04, z, hh / SIZE0(q), ry, 1); } } K.S.done(); }
  if (!F.dun && hypot(px - (K.gx ?? 1e9), pz - (K.gz ?? 1e9)) > 1.6) { K.gx = px; K.gz = pz; const B = F.B; K.S.lawn(px, pz, (x, z, u) => { const c = at(x, z); if (!c) return; const i = floor(x) - c.ci * CH + 1, j = floor(z) - c.cj * CH + 1, k = i * N3 + j, W = c.W; if (W[k * 4 + 2] > 110 || W[k * 4 + 3] > 90 || (B.ground[0] !== 'grass' && u > .22) || (u > .8 - W[k * 4 + 1] / 700)) return; const y = c.Y[k]; if (y < 1 || max(abs(c.Y[k + N3] - y), abs(c.Y[k + 1] - y), abs(c.Y[k + N3 + 1] - y)) > .5) return; return [gridY(c.Y, N3, x - c.ci * CH + 1, z - c.cj * CH + 1), B.ground[0] === 'grass' ? c.C0[k] : 0x6a6058]; }); }
}
const SIZE0 = (k) => SIZE[k][1];
// свет, пламя и небо вслед за взглядом
const FL = []; export function glide(v, dt) { uEye.set(v.x, v.y + 1.2, v.z); G.sky.forEach((q, i) => { q.position.x = cam.position.x; q.position.z = cam.position.z; if (!i) q.position.y = cam.position.y; }); pts.material.uniforms.H.value = K.D.fl.material.uniforms.H.value = K.D.ms.material.uniforms.H.value = innerHeight * R.getPixelRatio() * .96; FL.length = 0; for (const l of G.lit) FL.push(l); for (const q of G.obs) if (q.fire) FL.push([q.x, q.g + (q.fy ?? .9), q.z, q.fire, q.lc]); lights(FL, v.x, v.z, G.F.B.lamp); if ((K.ft = (K.ft || 0) - dt) < 0) { K.ft = .25; flames(K.D, FL.filter((l) => !l[4] && hypot(l[0] - v.x, l[2] - v.z) < 70).sort((a, b) => hypot(b[0] - v.x, b[2] - v.z) - hypot(a[0] - v.x, a[2] - v.z)).slice(-140)); } }

// ---------------------------------------------------------------- ход: герой и враги. up — на какую ступень шагает
const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [.7, -.7], [-.7, .7], [-.7, -.7]];
export const room = (x, z, r, y, up) => { const L = G.lock; if (!G.F.inside(x, z) || (L && hypot(x - L.x, z - L.z) > L.s - r)) return false; for (const [a, b] of DIR8) if (wall(x + a * r, z + b * r, y, up)) return false; return true; };
export const base = (x, z) => ground(x, z, earth(x, z) + .7); // пол в точке, а не крыша над ней
export const free = (x, z, r) => { const g = base(x, z); return (G.F.dun ? g > (G.F.room(x, z)?.y ?? 99) - 1 : g > WATER) && room(x, z, r, g, .6); };
// крутой склон: герой упирается и лезет, враг карабкается медленно
export function move(e, dx, dz, side) {
  const d = hypot(dx, dz); if (!d) return; const r = min(.85, .2 * e.hh), me = e === G.h, up = me ? .6 : 1.7, y = e.y, x0 = e.x, z0 = e.z, jam = !room(x0, z0, r, y, up), slope = (x, z) => { const a = x - e.x, b = z - e.z, l = hypot(a, b) || 1; return ground(e.x + a / l * .4, e.z + b / l * .4, y) - y; }; let k = 1; if (!me) { const s = slope(x0 + dx, z0 + dz); if (s > .45) k = .4; }
  const ok = (x, z) => (jam ? !wall(x, z, y, up) && G.F.inside(x, z) : room(x, z, r, y, up)) && (!me || e.air || slope(x, z) < .44); if (dx && ok(e.x + dx * k, e.z)) e.x += dx * k; if (dz && ok(e.x, e.z + dz * k)) e.z += dz * k;
  if (!side && hypot(e.x - x0, e.z - z0) < d * .25) for (const a of [1, -1]) { const X = (dx * .4 - dz * .85 * a) * k, Z = (dz * .4 + dx * .85 * a) * k; if (ok(e.x + X, e.z + Z)) { e.x += X; e.z += Z; break; } } // столб или дерево обтекаются
}
// никто не остаётся внутри камня, что бы его туда ни занесло: рывок, лазание, толчок или шаг сквозь тень
export function unstick(e) {
  const up = e === G.h ? .6 : 1.7, ok = (x, z) => G.F.inside(x, z) && !wall(x, z, e.y, up); if (ok(e.x, e.z)) { e.ox = e.x; e.oz = e.z; return; } if (e.ox != null && hypot(e.x - e.ox, e.z - e.oz) < 2 && ok(e.ox, e.oz)) { e.x = e.ox; e.z = e.oz; return; }
  for (let r = .5; r < 6; r += .5) for (const [a, b] of DIR8) { const x = e.x + a * r, z = e.z + b * r; if (free(x, z, .35)) { e.x = e.ox = x; e.z = e.oz = z; e.y = base(x, z); return; } }
}
// земля под ногами и падение
export function land(e, dt) { const g = ground(e.x, e.z, e.y, e === G.h ? .6 : 1.7); if (e.lift) return; if (e.y == null) e.y = g; if (e.y > g + .35) { e.air = 1; e.vy = (e.vy || 0) - 24 * dt; e.y = max(g, e.y + e.vy * dt); } else { if (e.air) { e.air = 0; e.vy = 0; } e.y += (g - e.y) * min(1, 18 * dt); } }

// ---------------------------------------------------------------- цифры: искры, взрывы, смерть
const PN = PHONE ? 700 : 1800, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN * 3).fill(-999), pc = new Float32Array(PN * 4), ps = new Float32Array(PN * 2), pv = Array.from({ length: PN }, () => ({ l: 0 })), TC = new THREE.Color(), TP = V3(); let pi = 0;
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('col', new THREE.BufferAttribute(pc, 4)); pg.setAttribute('sz', new THREE.BufferAttribute(ps, 2));
const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { m: { value: GLY }, H: { value: 900 } }, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 col; attribute vec2 sz; uniform float H; varying vec4 c; varying float g; void main() { c = col; g = sz.y; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = sz.x * H / -p.z; }', fragmentShader: 'uniform sampler2D m; varying vec4 c; varying float g; void main() { float x = gl_PointCoord.x * 2. - .5; if (x < 0. || x > 1.) discard; float a = texture2D(m, vec2((x + g) * .5, 1. - gl_PointCoord.y)).a * c.a; if (a < .05) discard; gl_FragColor = vec4(c.rgb, a); }' })); pts.frustumCulled = false; scene.add(pts);
export function emit(x, y, z, c, vx, vy, vz, l, s, f, w = 0) { const k = (pi = (pi + 1) % PN); TC.setHex(c, THREE.LinearSRGBColorSpace); pp[k * 3] = x; pp[k * 3 + 1] = y; pp[k * 3 + 2] = z; pc[k * 4] = TC.r; pc[k * 4 + 1] = TC.g; pc[k * 4 + 2] = TC.b; pc[k * 4 + 3] = 1; ps[k * 2] = s; ps[k * 2 + 1] = random() < .5 ? 0 : 1; const p = pv[k]; p.l = p.L = l; p.x = vx; p.y = vy; p.z = vz; p.f = f; p.w = w; }
// y здесь и во всех эффектах — высота от земли; puff — то же в точке мира
export const puff = (x, y, z, c, n = 14, v = 7, f = y - 2) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), s = rnd(.3, 1) * v; emit(x, y, z, random() < .14 ? 0xffffff : c, cos(a) * s, rnd(-.2, 1) * v * .7, sin(a) * s, rnd(.3, .8), rnd(.12, .25), f); } };
export const burst = (x, y, z, c, n, v) => { const f = gy(x, z); puff(x, y + f, z, c, n, v, f); };
// тело становится цифрами: они висят его силуэтом и разлетаются от удара
export function shatter(e, c, n = 170, from = G.h, sz = 1) { const L = []; let big = null; e.o.updateMatrixWorld(true); e.o.traverse((q) => { const k = q.isMesh && q.geometry.attributes.position.count; if (k > 40) { L.push(q); if (!big || k > big.geometry.attributes.position.count) big = q; } }); if (!big) return; const f = e.y, C = (PHONE ? .5 : 1) * n; for (let i = 0; i < C; i++) { const q = random() < .8 ? big : pick(L); q.getVertexPosition(random() * q.geometry.attributes.position.count | 0, TP); q.localToWorld(TP); const dx = TP.x - from.x, dz = TP.z - from.z, d = hypot(dx, dz) || 1, v = rnd(1, 7), a = rnd(0, 6.3); emit(TP.x, TP.y, TP.z, random() < .2 ? 0xffffff : c, dx / d * v + cos(a) * 2.5, rnd(1, 7), dz / d * v + sin(a) * 2.5, rnd(.7, 1.7), rnd(.13, .27) * sz, f, rnd(.02, .16)); } }
export function fx(mesh, t, f, y = gy(mesh.position.x, mesh.position.z)) { const g = new THREE.Group(); g.position.y = y; g.add(mesh); scene.add(g); G.fx.push({ m: g, t: 0, T: t, f }); return mesh; }
export function ringFx(x, z, r, c, t = .45) { const m = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 40), dig(c, 1, r > 5 ? 2 : 1)); m.rotation.x = -PI / 2; m.position.set(x, .15, z); fx(m, t, (k) => { m.scale.setScalar(.2 + r * k); m.material.opacity = .8 * (1 - k * k); }); }
// след клинка: дуга на высоте груди
export function slashFx(e, r, c, big, tilt = rnd(-.6, .6)) { const g = new THREE.Group(), q = new THREE.Group(), L = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(r * (i ? big ? .5 : .66 : .97), r, 32, 1, -1.2 + i * .12, 2.4 - i * .3), i ? dig(c, .7, 1) : add(0xffffff, .8)); m.rotation.x = -PI / 2; m.rotation.z = -PI / 2; L.push(m); q.add(m); } g.add(q); g.position.set(e.x, .62 * e.hh, e.z); g.rotation.y = e.yaw; q.rotation.z = tilt; fx(g, .22, (k) => { for (const m of L) m.material.opacity = (1 - k) * .8; q.rotation.y = .6 - k * 1.2; }, e.y); }
export function shape(geo, x, y, z, c, t, f) { const m = new THREE.Mesh(geo, dig(c, 1, .5)); m.position.set(x, y, z); return fx(m, t, (k) => { f(m, k); fade(m, min(1, (1 - k) * 2.5)); }); }
export function spikeFx(x, z, c, H = 2.6, n = 5) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(0, 1), d = i ? rnd(.5, 1.1) : 0, q = H * (i ? rnd(.4, .75) : 1); shape(new THREE.ConeGeometry(.16 * q, q, 5), x + cos(a) * d, 0, z + sin(a) * d, c, 1, (m, k) => { m.position.y = q / 2 - q * max(0, 1 - k * 9); m.rotation.set(sin(a) * d * .35, a, -cos(a) * d * .35); }); } burst(x, .3, z, c, 3, 5); }
// молния между точками мира
export function boltFx(a, b, c, t = .28) { for (const [w, q, o] of [[.02, 0xffffff, 1], [.08, c, .8]]) { const P3 = []; for (let i = 0; i <= 9; i++) { const k = i / 9, j = i && i < 9 ? .3 : 0; P3.push(V3(a.x + (b.x - a.x) * k + rnd(-j, j), a.y + (b.y - a.y) * k + rnd(-j, j), a.z + (b.z - a.z) * k + rnd(-j, j))); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P3, false, 'catmullrom', 0), 27, w, 4), add(q, o)); fx(m, t, (k) => { m.material.opacity = o * (1 - k) * (random() < .25 ? .3 : 1); }, 0); if (w > .05) for (const p of P3) emit(p.x, p.y, p.z, c, rnd(-1, 1), rnd(0, 2), rnd(-1, 1), rnd(.3, .6), .2, -99); } }
export function runeFx(x, z, r, c, t = .7) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add(c, 1)); m.material.map = runeT; m.rotation.x = -PI / 2; m.position.set(x, .12, z); fx(m, t, (k) => { m.scale.setScalar(r * min(1, .3 + k * 4)); m.rotation.z = k * 2.5; m.material.opacity = .5 * min(1, (1 - k) * 3); }); }
export function spark(x, y, z, c, s = 1.6) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, color: c, blending: THREE.AdditiveBlending, depthTest: false, transparent: true, fog: false })); m.position.set(x, y, z); fx(m, .26, (k) => { m.scale.setScalar(s * (1 - k)); m.material.rotation = k * 1.5; }, 0); }
export function pillarFx(x, z, c, w = .5, t = .35, H = 9) { const m = new THREE.Mesh(new THREE.CylinderGeometry(H < 9 ? .05 : w, w * 1.3, H, H < 9 ? 5 : 8, 1, true), dig(c, 1, .5)); m.position.set(x, H / 2, z); m.rotation.y = rnd(0, 3); fx(m, t, (k) => { fade(m, 1 - k); m.scale.set(1 - k * .7, 1, 1 - k * .7); }); const f = gy(x, z); for (let i = 0; i < 6; i++) emit(x + rnd(-w, w), f + rnd(0, H * .7), z + rnd(-w, w), c, 0, rnd(3, 9), 0, rnd(.3, .7), .24, -99); }
// круг опасности на земле: заполняется к моменту удара
export function disc(x, z, r, t, arc, yaw) { const g = new THREE.Group(), geo = (q) => (arc ? new THREE.CircleGeometry(q, 24, yaw - PI / 2 - arc, arc * 2) : new THREE.CircleGeometry(q, 36)), mk = (q, o) => { const m = new THREE.Mesh(geo(q), new THREE.MeshBasicMaterial({ color: 0xff2818, transparent: true, opacity: o, depthWrite: false, depthTest: false, toneMapped: false })); m.rotation.x = -PI / 2; m.renderOrder = 2; g.add(m); return m; }; mk(r, .13); const f = mk(r, .3); g.position.set(x, .12, z); return fx(g, t, (k) => f.scale.setScalar(max(.02, k))); }
export const tailT = { arrow: (c) => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .85, 5).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: .9 })), t = new THREE.Mesh(new THREE.ConeGeometry(.035, .13, 5).rotateX(PI / 2).translate(0, 0, .46), new THREE.MeshStandardMaterial({ color: 0xaab0b8, metalness: .8, roughness: .35 })); g.add(s, t); if (c) { const e = new THREE.Sprite(new THREE.SpriteMaterial({ map: softT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5, fog: false })); e.scale.setScalar(.7); e.position.z = .4; g.add(e); } return g; },
  orb: (c, s = 1) => { const g = new THREE.Group(), a = new THREE.Sprite(new THREE.SpriteMaterial({ map: pick(ONE), color: 0xffffff, transparent: true, depthWrite: false, fog: false, toneMapped: false })), e = new THREE.Sprite(new THREE.SpriteMaterial({ map: softT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .95, fog: false })); a.scale.setScalar(.34 * s); e.scale.setScalar(1.25 * s); g.add(e, a); return g; },
  rock: () => prop('rubbleLarge', .9, -.45) };
export function fxTick(dt) {
  for (const f of G.fx) { f.t += dt; const k = min(1, f.t / f.T); f.f(k); if (k >= 1) junk(f.m); } G.fx = G.fx.filter((f) => f.t < f.T);
  for (let i = 0; i < PN; i++) { const p = pv[i]; if (p.l <= 0) continue; if (p.w > 0) { p.w -= dt; continue; } if ((p.l -= dt) <= 0) { pp[i * 3 + 1] = -999; continue; } pp[i * 3] += p.x * dt; pp[i * 3 + 2] += p.z * dt; if ((pp[i * 3 + 1] += p.y * dt) < p.f + .08) { pp[i * 3 + 1] = p.f + .08; p.y *= -.45; p.x *= .6; p.z *= .6; } p.y -= 15 * dt; pc[i * 4 + 3] = min(1, p.l * 3); if (random() < dt * 5) ps[i * 2 + 1] = 1 - ps[i * 2 + 1]; } for (const k of ['position', 'col', 'sz']) pg.attributes[k].needsUpdate = true;
}
export { THREE, snd, PHONE, CK, prop, CL };
