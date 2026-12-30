// Неоновые эмблемы: у каждой стихии, способности, артефакта, перка и босса свой знак. Всё рисуется кодом и кэшируется.
"use strict";
const NEON = { cyan: [70, 232, 255], pink: [255, 74, 168], gold: [255, 208, 96], ink: [7, 10, 22], text: "#eaf6ff", dim: "#8fa6c4", head: "#7df0ff" };

// ---------------------------------------------------------------- примитивы (единичный размер: от -1 до 1, «вверх» = -y)
const POLY = {
  bolt: [.3, -1, -.55, .15, -.05, .15, -.3, 1, .55, -.22, .05, -.22], rock: [-.2, -.9, .55, -.75, .95, 0, .6, .8, -.35, .9, -.95, .2],
  shard: [0, -1, .34, -.35, .22, .6, 0, 1, -.22, .6, -.34, -.35], gem: [0, -1, .7, -.4, .7, .35, 0, 1, -.7, .35, -.7, -.4],
  tri: [0, -.9, .95, .75, -.95, .75], mount: [-1, .8, -.35, -.55, -.05, 0, .3, -.85, 1, .8], spear: [0, -1, .26, -.45, .09, -.4, .09, 1, -.09, 1, -.09, -.4, -.26, -.45],
  arrow: [0, -1, .65, -.2, .22, -.2, .22, 1, -.22, 1, -.22, -.2, -.65, -.2], chev: [0, -.6, 1, .3, 1, .75, 0, -.12, -1, .75, -1, .3],
  spike: [-.36, 1, 0, -1, .36, 1], coffin: [-.4, -1, .4, -1, .72, -.45, .4, 1, -.4, 1, -.72, -.45], crown: [-.95, -.55, -.45, .02, 0, -.85, .45, .02, .95, -.55, .72, .7, -.72, .7],
  hex: [0, -1, .87, -.5, .87, .5, 0, 1, -.87, .5, -.87, -.5], box: [-.8, -.8, .8, -.8, .8, .8, -.8, .8], kite: [0, -1, .6, 0, 0, 1, -.6, 0],
  crack: [-.15, -1, .3, -.45, 0, -.1, .4, .35, .1, 1, -.12, .4, -.35, .05, -.05, -.4], hour: [-.7, -1, .7, -1, .7, -.75, .1, 0, .7, .75, .7, 1, -.7, 1, -.7, .75, -.1, 0, -.7, -.75],
  wolf: [-.75, -1, -.3, -.5, .3, -.5, .75, -1, .8, -.1, .35, .45, .15, 1, -.15, 1, -.35, .45, -.8, -.1], cat: [-.8, -.9, -.35, -.5, .35, -.5, .8, -.9, .8, .3, .35, .8, -.35, .8, -.8, .3],
  fang: [-.75, -.8, -.25, -.8, -.4, .7, .4, -.8, .75, -.8, .5, .3, .35, .9, .05, -.35, -.35, .9, -.6, .2], boot: [-.5, -1, .15, -1, .15, .1, .9, .45, .9, .85, -.5, .85],
  cube: [0, -1, .87, -.5, .87, .5, 0, 1, -.87, .5, -.87, -.5, 0, 0, .87, -.5, 0, 0, 0, 1, 0, 0, -.87, -.5], wing: [0, .5, .35, -.3, 1, -.9, .85, -.25, .95, 0, .65, .15, .7, .45, .35, .5],
  axe: [0, -.9, .85, -.6, .85, .3, 0, -.05, 0, 1, -.16, 1, -.16, -.9],
};
const starP = (n, k, off = 0) => { const o = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832 - 1.5708 + off, r = i % 2 ? k : 1; o.push(Math.cos(a) * r, Math.sin(a) * r); } return o; };
POLY.star4 = starP(4, .28); POLY.star5 = starP(5, .42); POLY.star6 = starP(6, .5); POLY.burst = starP(10, .55); POLY.sun = starP(12, .7); POLY.gear = starP(8, .74);
const CURVE = {
  flame: (c) => { c.moveTo(.05, -1); c.bezierCurveTo(.2, -.45, .8, -.2, .68, .4); c.bezierCurveTo(.6, .85, .25, 1, 0, 1); c.bezierCurveTo(-.4, 1, -.75, .75, -.68, .2); c.bezierCurveTo(-.62, -.1, -.4, -.2, -.36, -.5); c.bezierCurveTo(-.15, -.35, -.1, -.2, -.1, -.05); c.bezierCurveTo(.12, -.3, .15, -.6, .05, -1); },
  drop: (c) => { c.moveTo(0, -1); c.bezierCurveTo(.3, -.45, .7, -.05, .7, .35); c.bezierCurveTo(.7, .75, .38, 1, 0, 1); c.bezierCurveTo(-.38, 1, -.7, .75, -.7, .35); c.bezierCurveTo(-.7, -.05, -.3, -.45, 0, -1); },
  leaf: (c) => { c.moveTo(0, -1); c.quadraticCurveTo(.95, -.1, 0, 1); c.quadraticCurveTo(-.95, -.1, 0, -1); },
  blade: (c) => { c.moveTo(-.55, -1); c.quadraticCurveTo(1.15, 0, -.55, 1); c.quadraticCurveTo(.3, 0, -.55, -1); },
  moon: (c) => { c.arc(0, 0, 1, .75, 5.53, false); c.arc(.5, 0, .72, 5.0, 1.28, true); c.closePath(); },
  heart: (c) => { c.moveTo(0, .95); c.bezierCurveTo(-1.35, 0, -.85, -1.05, 0, -.4); c.bezierCurveTo(.85, -1.05, 1.35, 0, 0, .95); },
  disc: (c) => c.arc(0, 0, 1, 0, 6.2832), oval: (c) => c.ellipse(0, 0, 1, .38, 0, 0, 6.2832),
  eye: (c) => { c.moveTo(-1, 0); c.quadraticCurveTo(0, -.95, 1, 0); c.quadraticCurveTo(0, .95, -1, 0); },
  skull: (c) => { c.moveTo(-.4, .95); c.lineTo(-.4, .5); c.bezierCurveTo(-1.15, .3, -.95, -1, 0, -1); c.bezierCurveTo(.95, -1, 1.15, .3, .4, .5); c.lineTo(.4, .95); c.closePath(); },
  shield: (c) => { c.moveTo(0, -1); c.lineTo(.82, -.68); c.bezierCurveTo(.85, .2, .5, .7, 0, 1); c.bezierCurveTo(-.5, .7, -.85, .2, -.82, -.68); c.closePath(); },
  cloud: (c) => { c.moveTo(-.65, .5); c.bezierCurveTo(-1.2, .4, -1, -.3, -.5, -.2); c.bezierCurveTo(-.4, -.85, .4, -.8, .45, -.25); c.bezierCurveTo(1.1, -.3, 1.15, .5, .6, .5); c.closePath(); },
  bell: (c) => { c.moveTo(-.85, .6); c.bezierCurveTo(-.4, .3, -.65, -.9, 0, -.9); c.bezierCurveTo(.65, -.9, .4, .3, .85, .6); c.closePath(); c.moveTo(.2, .8); c.arc(0, .8, .2, 0, 6.2832); },
  tsun: (c) => { c.moveTo(-1, .8); c.bezierCurveTo(-.8, -.5, 0, -1.1, .75, -.6); c.bezierCurveTo(.3, -.65, .05, -.3, .25, 0); c.bezierCurveTo(.4, .25, .8, .2, 1, .05); c.lineTo(1, .8); c.closePath(); },
  tree: (c) => { c.moveTo(-.14, 1); c.lineTo(-.14, .3); c.bezierCurveTo(-1.1, .5, -1.05, -.45, -.5, -.4); c.bezierCurveTo(-.5, -1.15, .5, -1.15, .5, -.4); c.bezierCurveTo(1.05, -.45, 1.1, .5, .14, .3); c.lineTo(.14, 1); c.closePath(); },
  note: (c) => { c.moveTo(-.1, .55); c.lineTo(-.1, -.95); c.lineTo(.75, -.65); c.lineTo(.75, -.2); c.lineTo(.12, -.45); c.lineTo(.12, .6); c.ellipse(-.24, .62, .38, .3, -.3, 0, 6.2832); },
  bomb: (c) => { c.arc(-.1, .2, .75, 0, 6.2832); c.moveTo(.25, -.45); c.lineTo(.5, -.7); c.lineTo(.68, -.5); c.lineTo(.45, -.28); },
  scythe: (c) => { c.moveTo(-.95, -.35); c.bezierCurveTo(-.4, -1.15, .6, -1, .95, -.55); c.bezierCurveTo(.4, -.75, -.2, -.65, -.95, -.35); c.moveTo(.8, -.8); c.lineTo(.98, -.7); c.lineTo(-.1, 1); c.lineTo(-.3, .9); c.closePath(); },
  feather: (c) => { c.moveTo(.8, -1); c.bezierCurveTo(1, 0, .3, .55, -.35, .6); c.lineTo(-.75, 1); c.lineTo(-.85, .9); c.lineTo(-.5, .45); c.bezierCurveTo(-.6, -.3, 0, -.85, .8, -1); },
  horn: (c) => { c.moveTo(-1, .1); c.bezierCurveTo(-.7, .9, .4, .9, .65, -.7); c.lineTo(1, -.8); c.lineTo(.2, -.95); c.bezierCurveTo(.1, .1, -.5, .3, -1, .1); },
  drone: (c) => { c.ellipse(0, .15, 1, .3, 0, 0, 6.2832); c.moveTo(.5, 0); c.arc(0, 0, .5, 0, 3.1416, true); },
  // только линии
  ring: (c) => c.arc(0, 0, 1, 0, 6.2832), arc: (c) => c.arc(0, 0, 1, -2.5, -.64), orbit: (c) => c.ellipse(0, 0, 1, .36, 0, 0, 6.2832),
  swirl: (c) => { for (let i = 0; i <= 46; i++) { const a = i * .24, r = i / 46; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } },
  galaxy: (c) => { for (let k = 0; k < 3; k++) for (let i = 0; i <= 14; i++) { const a = k * 2.094 + i * .16, r = .22 + i / 14 * .78; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } },
  wavy: (c) => { c.moveTo(-1, 0); c.bezierCurveTo(-.6, -.6, -.4, -.6, 0, 0); c.bezierCurveTo(.4, .6, .6, .6, 1, 0); },
  snow: (c) => { for (let i = 0; i < 6; i++) { const a = i * 1.0472, x = Math.cos(a), y = Math.sin(a); c.moveTo(0, 0); c.lineTo(x, y); for (const k of [-.55, .55]) { c.moveTo(x * .58, y * .58); c.lineTo(x * .58 + Math.cos(a + k) * .34, y * .58 + Math.sin(a + k) * .34); } } },
  twister: (c) => { [[-.85, 1], [-.4, .78], [.02, .55], [.42, .34], [.8, .16]].forEach(([y, w], i) => { const x = Math.sin(i * 1.5) * .12; c.moveTo(x + w, y); c.ellipse(x, y, w, .17, 0, 0, 6.2832); }); },
  wind: (c) => { c.moveTo(-1, -.35); c.lineTo(.3, -.35); c.arc(.3, -.65, .3, 1.57, -2.4, true); c.moveTo(-.7, .05); c.lineTo(.65, .05); c.moveTo(-1, .42); c.lineTo(.45, .42); c.arc(.45, .7, .28, -1.57, 2.4); },
  sonic: (c) => { for (const r of [.4, .7, 1]) { c.moveTo(Math.cos(-.75) * r, Math.sin(-.75) * r); c.arc(0, 0, r, -.75, .75); } },
  vine: (c) => { c.moveTo(-.2, 1); c.bezierCurveTo(-1.1, .3, .9, .1, .1, -.45); c.bezierCurveTo(-.3, -.75, -.4, -1, .3, -.95); c.moveTo(-.45, .35); c.lineTo(-.95, .1); c.moveTo(.3, .02); c.lineTo(.85, .25); c.moveTo(.18, -.35); c.lineTo(.7, -.5); },
  slash: (c) => { for (const k of [-.55, 0, .55]) { c.moveTo(k + .4, -.95); c.quadraticCurveTo(k + .1, .1, k - .4, .95); } },
  cross: (c) => { c.moveTo(0, -1); c.lineTo(0, 1); c.moveTo(-1, 0); c.lineTo(1, 0); }, plus: (c) => { c.moveTo(0, -1); c.lineTo(0, 1); c.moveTo(-1, 0); c.lineTo(1, 0); },
  clock: (c) => { c.arc(0, 0, 1, 0, 6.2832); c.moveTo(0, -.65); c.lineTo(0, 0); c.lineTo(.45, .25); },
  loop: (c) => { c.arc(0, 0, .85, -.9, 4.2); c.moveTo(-.75, -.95); c.lineTo(-.42, -.74); c.lineTo(-.72, -.42); },
  lines: (c) => { for (const [x, l] of [[-.8, .5], [-.3, 1], [.25, .7], [.75, .9]]) { c.moveTo(x, -l); c.lineTo(x, l); } },
  dots: (c) => { for (const [x, y, r] of [[-.75, -.3, .16], [-.2, -.75, .2], [.45, -.5, .14], [.8, .15, .18], [.2, .4, .2], [-.5, .5, .15]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832); } },
  magnet: (c) => { c.moveTo(-.7, .9); c.lineTo(-.7, -.1); c.arc(0, -.1, .7, 3.1416, 0); c.lineTo(.7, .9); }, quake: (c) => { c.moveTo(-1, 0); c.lineTo(-.6, 0); c.lineTo(-.4, -.7); c.lineTo(-.1, .8); c.lineTo(.2, -.95); c.lineTo(.45, .5); c.lineTo(.6, 0); c.lineTo(1, 0); },
  chain: (c) => { for (const [x, y] of [[-.55, .55], [0, 0], [.55, -.55]]) { c.moveTo(x + .4 * .7 + .14, y - .4 * .7 + .14); c.ellipse(x, y, .42, .24, -.785, .5, 6.78); } },
  gemcut: (c) => { c.moveTo(-.7, -.4); c.lineTo(0, -.1); c.lineTo(.7, -.4); c.moveTo(0, -.1); c.lineTo(0, 1); }, vein: (c) => { c.moveTo(0, 1); c.lineTo(0, -.6); for (const y of [.35, -.1]) { c.moveTo(-.32, y - .22); c.lineTo(0, y); c.lineTo(.32, y - .22); } },
};
const LINE_ONLY = new Set("ring arc orbit swirl galaxy wavy snow twister wind sonic vine slash cross plus clock loop lines magnet quake chain gemcut vein".split(" "));
function primPath(c, name, x, y, s, rot) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot * Math.PI / 180); c.scale(s, s); c.beginPath();
  const p = POLY[name];
  if (p) { for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); } else (CURVE[name] || CURVE.disc)(c);
  c.restore();
}
// Запись знака: "цвет примитив x y размер поворот; …" в сетке ±10. Цвет: a, b — стихии, w — белый, k — тёмный вырез; минус после цвета — только контур.
function drawGlyph(c, spec, A, B, lw = 1.1) {
  const cols = { a: A, b: B, w: [240, 250, 255], k: NEON.ink };
  c.lineJoin = c.lineCap = "round";
  for (const part of spec.split(";")) {
    const [cc, name, x = 0, y = 0, s = 8, rot = 0] = part.trim().split(/\s+/), col = cols[cc[0]] || A;
    primPath(c, name, +x, +y, +s, +rot);
    if (cc[1] === "-" || LINE_ONLY.has(name)) { c.strokeStyle = rgb(mixc(col, [255, 255, 255], .15)); c.lineWidth = lw * 1.35; c.stroke(); continue; }
    if (cc[0] === "k") { c.fillStyle = rgb(NEON.ink); c.fill(); continue; }
    const g = c.createLinearGradient(0, +y - s, 0, +y + +s);
    g.addColorStop(0, rgb(mixc(col, [255, 255, 255], .55))); g.addColorStop(.55, rgb(col)); g.addColorStop(1, rgb(shade(col, .55)));
    c.fillStyle = g; c.fill();
    c.strokeStyle = rgb(mixc(col, [255, 255, 255], .7), .85); c.lineWidth = lw * .5; c.stroke();
  }
}

// ---------------------------------------------------------------- знаки стихий
const ELEM_GLYPH = {
  F: "a flame 0 0 8.5;w flame 0.3 3.4 4", W: "a drop 0 0 8.5;w arc -0.3 2.6 3.6 -150", E: "a mount 0 0 9;w tri 2.7 -4.2 2.6", A: "a wind 0 0 8.5",
  L: "a bolt 0 0 9", D: "a moon 0 0 8;w star4 3.4 -1 2.6", C: "a gem 0 0 8.8;w gemcut 0 0 8.8", K: "a drop 0 0 8.8;k plus 0 2.6 2.4;w plus 0 2.6 2.6", N: "a leaf 0 0 9 35;w vein 0 0 7.4 35",
  S: "a note 0.4 0 8", O: "a sun 0 0 9;w disc 0 0 3.6", G: "a disc 0 0 4.6;w orbit 0 0 9.4 -24", V: "a mount 0 2.4 8.4;w crack 0 2.8 5;a dots 0 -6.5 4.4", Y: "a hour 0 0 8.4;w tri 0 5.4 2.6",
  M: "a gear 0 0 9;k disc 0 0 3.4;w ring 0 0 3.6", P: "a skull 0 0 8;k disc -3 -1 1.9;k disc 3 -1 1.9", I: "a snow 0 0 8.8;w kite 0 0 2.4", Q: "a quake 0 0 9;b ring 0 0 9", H: "a cloud 0 -2 7.6;a wavy 0 5 6.4;a wavy 0 8 4",
  T: "a clock 0 0 8.2", X: "k disc 0 0 5;a ring 0 0 5.4;a galaxy 0 0 9", U: "a flame 0 0 8.8;k disc -2 2.4 1.4;k disc 2.2 2.4 1.4",
};
// ---------------------------------------------------------------- знаки способностей (110 штук, ни одного повтора)
const SPELL_GLYPH = {
  spark: "a star4 0 -1 8;w star4 5 5 3;w star4 -5.5 5 2.4", droplet: "a drop 0 1 7;w disc -5.5 -5.5 1.6;w disc 5.6 -4 1.2", pebble: "a rock 0 0 7.6;w crack 0 0 4.6", gust: "a wind 0 0 8;w arrow 7 -6 3 60",
  fireball: "a disc 1.5 1.5 5;a flame -2.6 -2.6 6.5 -45;w disc 2 2 2.4", stream: "a wavy 0 -4.5 8;a wavy 0 0 8;a wavy 0 4.5 8;w disc 7.6 -4.5 1.5", spikes: "a spike 0 0 8;a spike -5.6 2.5 5.4 -14;a spike 5.6 2.5 5.4 14", blades: "a blade -3.6 0 7;w blade 2.6 0 7",
  steam: "a drop 0 5 3.8;b cloud 0 -3 7.6", geyser: "b arrow 0 0 8.6;a drop -6 -2 2.6;a drop 6 -2 2.6;a oval 0 8 7", hotrocks: "b rock -3 2.6 5.4;b rock 4.6 -3.4 4;a crack -3 2.6 3.6;a crack 4.6 -3.4 2.6", lightning: "b bolt -2.6 0 8.6;a wind 3 0 5.6",
  mire: "a oval 0 3 8.8;b oval 0 3 5.6;w ring -3 -4 2;w ring 3 -6 1.4", icicles: "b shard 0 0 8.6;a shard -5.4 1 6 -16;a shard 5.4 1 6 16", sandstorm: "a ring 0 0 8.4;b rock 0 -8 2.4;b rock 7 4 2.4;b rock -7 4 2.4;a swirl 0 0 4.8", meteor: "a rock 3 3.6 5;w crack 3 3.6 3;a flame -3.4 -3.4 6 -45",
  tsunami: "a tsun 0 0 9;w wavy -1 5 6", quake: "a mount 0 -2 7;w crack 0 2 7.6;a quake 0 7.6 8", tornado: "a twister 0 0 8.8", comet: "b disc 3 3.4 4.8;a flame -3 -3 7 -45;w star4 3 3.4 3",
  firefan: "a flame 0 -1 6.6;a flame -5.4 2 5 -38;a flame 5.4 2 5 38;b arc 0 8 8", boiling: "b wavy 0 5.5 8;a wavy 0 2 8;w ring -3.6 -3 2.2;w ring 2 -5.4 2.8;w ring 5.6 -1.8 1.4", volcano: "a mount 0 4 7.4;b flame 0.6 -4.6 5;w crack 1 4.4 3.8", golem: "a box 0 1.6 6.4;b box -2.6 -0.4 1.5;b box 2.6 -0.4 1.5;b crack 0 4.4 2.6;a hex 0 -7.4 2.4",
  blizzard: "a snow 0 0 6.4;b swirl 0 0 9.4", firestorm: "a twister 0 1.6 7.6;b flame 0 -4 5", spring: "a drop 0 0 8;w plus 0 2 3.4", hail: "b cloud 0 -4 7;a kite -5 5 2.6;a kite 0 7 2.6;a kite 5 5 2.6",
  storm: "a cloud 0 -4 7.6;b bolt 0 4 6;w drop -6 5 2;w drop 6 5 2", obsidian: "a shield 0 0 8.6;k shield 0 0 5.6;b shard 0 0 5", supernova: "a burst 0 0 9.4;w star4 0 0 7;b disc 0 0 2.6", maelstrom: "a swirl 0 0 9;w ring 0 0 9",
  fissure: "a rock -5 0 5;a rock 5 0 5;w crack 0 0 9.4", bladestorm: "a blade 0 -5.6 4.4 -90;a blade 5.6 0 4.4;a blade 0 5.6 4.4 90;a blade -5.6 0 4.4 180;w star4 0 0 3", avatar: "a hex 0 0 5;w star4 0 0 9.2;b star4 0 0 6.4 45", shadow_bolt: "a spear 0 0 9 45;w star4 5 -5 2.6",
  soul_eater: "a skull 0 0 6.6;k disc -2.6 -1 1.6;k disc 2.6 -1 1.6;b ring 0 0 9", black_hole: "a galaxy 0 0 9.2;k disc 0 0 4;w ring 0 0 4.2", black_flame: "a flame 0 0 9;k flame 0 2.6 5.4;b disc 0 5 1.6", cursed_tide: "b tsun 0 0 9;a eye 0.4 4.6 3.6;k disc 0.4 4.6 1.2",
  obsidian_spikes: "a shard 0 -0.6 8.4;b shard -5.4 2.6 5.6 -24;b shard 5.4 2.6 5.6 24;w oval 0 8.4 6", shadow_blades: "a blade 1.6 0 8 -35;b blade -1.6 0 8 145", crystal_shard: "a shard 0 0 9 45;w shard 0 0 4.6 45", crystal_dust: "a dots 0 0 8.6;w star4 1 1 4;a kite -4 4 2.4",
  prism: "a- tri 0 0.6 7.6;w wavy -7 1 2.6;w star4 0 1.6 3.8;b arrow 7.4 3 2.4 100", molten_glass: "b gem 0 0 7.6;a drop 0 2.4 3.8;w gemcut 0 0 7.6", ice_crystal: "a gem 0 0 5;b snow 0 0 9.2", geode: "a ring 0 0 8.8;b rock 0 0 6.4;k disc 0 0 3.6;w gem 0 0 3.2",
  star_storm: "a star5 0 -2.6 5.6;b star5 -5.6 4.6 3.4;b star5 5.6 4.6 3.4;w lines 0 7 2.4", thunder_spark: "a bolt 0 0 7.6;w star4 5.4 -4.6 2.8;w star4 -5.4 4.6 2.8", storm_lance: "a spear 0 0 9.4;w bolt -4.6 2 4;w bolt 4.6 2 4", thunder_god: "a crown 0 -5 4.6;w bolt 0 3 6.6;a bolt -5.8 3.4 4.6 14;a bolt 5.8 3.4 4.6 -14",
  plasma: "b disc 0 0 5;a ring 0 0 8.6;w bolt 0 0 4.2", shock_water: "b drop 0 0 8.6;a bolt 0 2 5.2", magnet_storm: "b magnet 0 1 7;a bolt -5 7.4 2.8;a bolt 5 7.4 2.8", ball_lightning: "a disc 0 0 4.2;a orbit 0 0 9 30;b orbit 0 0 9 -30;w star4 0 0 3.4",
  black_thunder: "a moon -1 0 8.4;b bolt 2.4 0 7", blood_needle: "a spear 0 -1 8.6 35;w drop -5.4 5.4 2.6", blood_whirl: "a swirl 0 0 8.4;w drop 0 -7 2.8", blood_moon: "a disc 0 0 7.4;b moon 0 0 9.2;k disc 2 -1 1.4;k disc 3.4 3 1", boiling_blood: "b oval 0 5 8;b drop 0 -1.6 5;a flame -5.8 -2 3.4;a flame 5.8 -2 3.4",
  crimson_tide: "a tsun 0 -1 8.6;b wavy 0 6.4 8;w fang 2 1.6 2.4", blood_thorns: "b spike 0 0 8.4;b spike -5.8 3 5 -28;b spike 5.8 3 5 28;a drop 0 -5 2.6;w drop -5.8 -3.4 1.8;w drop 5.8 -3.4 1.8", blood_scythe: "a scythe 0 0 8.8;b drop -4.4 4.6 2.4", vampire_lord: "b wing 2 1 7.4;b wing -2 1 7.4 -83;a fang 0 2.4 4.4",
  thorn_seed: "a leaf 0 0 6 0;w spike 0 -7.6 2.4;w spike 6.4 0 2.4 90;w spike -6.4 0 2.4 -90;w spike 0 7.6 2.4 180", vine_grasp: "a vine -2 0 8.8;b vine 3.4 0 8 18", ancient_bark: "a shield 0 0 8.8;k shield 0 0 6.4;w tree 0 0 5.4", wildfire: "b leaf -4 2.4 5.6 -28;a flame 2.4 0 8",
  bloom: "a leaf 0 -4.6 4.6;a leaf 4.6 0 4.6 90;a leaf 0 4.6 4.6;a leaf -4.6 0 4.6 90;b disc 0 0 2.8", treant_call: "b tree 0 0 8.8;k disc -2 -3 1.2;k disc 2 -3 1.2", pollen_storm: "b dots 0 0 8.8;a swirl 0 0 6", carnivore: "a fang 0 -3.4 6;a fang 0 4.4 6 180;b vine 0 0 3.4",
  sonic: "a sonic -5 0 11.6;w disc -5.4 0 2.2", roar: "a fang -4.6 0 4.4 -90;b flame 3.4 0 6.4 90;w sonic 0 0 9", echo: "a ring 0 0 3;a ring 0 0 6;b ring 0 0 9;w note 0 0 2.4", quakebell: "a bell 0 -1.6 7.4;b quake 0 7.6 8", banshee: "b skull -2.4 0 6.4;k disc -4.2 -1 1.5;k disc -0.4 -1 1.5;a sonic 1.4 1 8.4",
  thunderclap: "a bolt 0 0 7;b arc 0 0 9.4 -90;b arc 0 0 9.4 90;w arc 0 0 6.6 -90;w arc 0 0 6.6 90", ray: "a lines 0 0 7 45;w star4 5 -5 5", sunspear: "a sun 0 -4.6 5;b spear 0 1 8.8", rainbow: "a arc 0 5 9.4;w arc 0 5 7;b arc 0 5 4.6;a drop 0 5 2.4", prismguard: "a tri 0 -6.4 3.4;a tri 6 4 3.4 120;a tri -6 4 3.4 240;b shield 0 0 3.6",
  heavenray: "b cloud 0 -6 6;a lines 0 3.4 5.6;w oval 0 8.4 7", eclipse: "a sun 0 0 9.4;k disc 0 0 6;b ring 0 0 6.2;w star4 4.2 -4.2 2.6", well: "a- tri 0 1 8.6 180;a oval 0 -5 7;w arrow 0 2.6 4.6 180", meteorfall: "b rock -4 4.6 3.6;b rock 4.6 5.4 2.8;b rock 1.4 -1 4.2;a lines 1 -7 3",
  singularity: "b swirl 0 0 9.4;a kite 0 0 5;k disc 0 0 2", fallingstar: "a star5 3 3.2 5.8 20;b lines -4.4 -4.4 4.6 45", tidepull: "b tsun -1 1 8;a orbit 0 0 9.4 -30", lavaball: "a disc 0 0 7;k crack -1.6 0 5;w dots 0 0 5", eruption: "b mount 0 4.4 6.4;a arrow 0 -3.4 5.6;a rock -6 -4 2.2;a rock 6 -4 2.2",
  sandcoffin: "a coffin 0 0 8.8;k coffin 0 0 6.4;w eye 0 -2 3.6;a dots 0 5 2.6", sandstormY: "a twister 0 -1 7;b dots 0 5.4 7.4", steelfan: "a spear 0 -1 8.6;a spear -4 0 8 -28;a spear 4 0 8 28;w disc 0 6.8 1.8", magnetstorm: "a gear -4 3 4.4;a gear 4.4 -3 4.4;b bolt 0 0 7.4", venomfang: "a fang 0 -1.4 7;w drop -4 7.4 2;w drop 4 7.4 2",
  plaguecloud: "a cloud 0 -1 8.6;k disc -2.6 -1 1.5;k disc 2.6 -1 1.5;b drop -4 7 2;b drop 3.4 7 2", icespikes: "a shard -3.4 0.6 7.6 -10;a shard 3.6 2 6.2 12;w snow 5 -6 3", absolutezero: "a ring 0 0 9;b snow 0 0 8;k disc 0 0 3.4;w ring 0 0 2.4", groundshock: "a chev 0 -4 7;w chev 0 0.6 7;b chev 0 5.4 7", worldquake: "b disc 0 0 7.4;k crack 0 0 7.4;a quake 0 0 9.4",
  smokescreen: "a cloud 0 -4 6.6;a cloud -2 1.4 6.4;a cloud 2 6 5.4", smokedragon: "a cloud -1.4 4.6 6.4;b wolf 1 -3 6;k disc -1 -3.6 1;k disc 3 -3.6 1", timestop: "a ring 0 0 9;b snow 0 0 4;w clock 0 0 6.6", rewind: "a loop 0 0 9;b hour 0 0 4.6", voidorb: "a disc 0 0 6;k disc 0 0 4.4;w star4 0 0 3.2;a ring 0 0 9",
  blackstar: "b star5 0 0 9.4;k star5 0 0 6;a disc 0 0 1.8", spiritwolf: "a wolf 0 0 8.4;k disc -3 -1 1.3;k disc 3 -1 1.3", spiritshield: "b shield 0 0 9;k shield 0 0 6.6;a flame 0 0 5",
};
const ITEM_GLYPH = {   // знак, цвет a, цвет b
  tear: ["a drop 0 0 8;w star4 0 2 3", "#5cc4ff", "#ffffff"], heart: ["a heart 0 0 8.6;w quake 0 0 5", "#ff4468", "#ffffff"], boots: ["a boot -1 0 7;b wing 2 -1 5", "#5fe6c8", "#d8fff8"], lens: ["a ring -1.6 -1.6 6;w plus -1.6 -1.6 3;a lines 6 6 1.6 45", "#ffd060", "#ffffff"],
  hourglass: ["a hour 0 0 8.4;w tri 0 5 2.8", "#ffc46a", "#ffffff"], magnet: ["a magnet 0 0 7.4;w box -5.2 7 1.8;w box 5.2 7 1.8", "#ff5a6e", "#ffffff"], cat: ["a cat 0 0 8;w eye -3 -0.4 2;w eye 3 -0.4 2", "#8c6cff", "#ffffff"], arkshield: ["a shield 0 0 8.6;w hex 0 -0.6 3.6", "#58a6ff", "#ffffff"],
  horn: ["a horn 0 0 8.4;w sonic 4 -6 4 -45", "#ffb04a", "#ffffff"], fireheart: ["a heart 0 2 7.4;b flame 0 -1.6 6", "#ff4a3a", "#ffc05a"], icesoul: ["b kite 0 0 6;a snow 0 0 9", "#8fe6ff", "#4a90ff"], stormstone: ["b rock 0 0 8.4;a bolt 0 0 6", "#fff07a", "#6a74a8"],
  fang: ["b ring 0 0 8.6;a fang 0 0 5.4", "#ff4a6a", "#b0204a"], phoenix: ["a feather 0 0 8.6;b flame -3 4 3.4", "#ff9a3c", "#fff0a0"], compass: ["a ring 0 0 8.6;w kite 0 0 6.4 35;a disc 0 0 1.4", "#6af0d0", "#ffffff"], drone: ["a drone 0 0 8.6;w disc 0 2 1.6;b lines 0 6.4 2", "#7ce4ff", "#ffd060"],
  crown: ["a crown 0 0 8.6;w kite 0 3.4 2.4", "#ffd24a", "#ffffff"], star: ["a star5 0 0 9;w heart 0 0 3.6", "#ffe27a", "#ffffff"], clover: ["a heart 0 -4 3.8;a heart 4 0 3.8 90;a heart 0 4 3.8 180;a heart -4 0 3.8 270;w star4 0 0 2", "#5fe07a", "#ffffff"], eye: ["a eye 0 0 8.8;k disc 0 0 4;w bolt 0 0 3.4", "#b07cff", "#ffffff"],
  bomb: ["a bomb 0 0 8;w star4 6 -6 3.4", "#ff7a4a", "#ffffff"], mirror: ["a gem 0 0 8.6;b gem 0 0 6;w lines 0 0 3.4 30", "#a8c8ff", "#24427a"],
};
const PERK_GLYPH = { dmg: "a star4 0 0 9;w star4 0 0 5 45", hp: "a heart 0 0 8.6;w plus 0 -0.4 3.4", speed: "a boot -1 0 7;w lines -7 1 2.6 90", cdr: "a clock 0 0 8;w star4 5.6 -5.6 3", regen: "a drop 0 0 8.6;w plus 0 2.6 3", magnet: "a magnet 0 0 7.6;w kite 0 7 2", dash: "a chev 0 -4 6.4 90;w chev 0 0 6.4 90", armor: "a shield 0 0 8.8;w rock 0 0 4",
  count: "a arrow 0 -1 8;a arrow -5.6 1.6 5.6 -14;a arrow 5.6 1.6 5.6 14", rate: "a arrow 0 -3 5.6;w chev 0 3 5;a chev 0 7 5", adm: "a axe -1 0 8.4;w star4 5 5 3", xp: "a kite 0 0 8.4;w kite 0 0 4", reroll: "a loop 0 0 8.4;w kite 0 0 3", spell: "a star6 0 0 9;w disc 0 0 3" };
// знаки боссов — в полосе здоровья, в баннере и на карте
const BOSS_GLYPH = { treant: "a wolf 0 -1 8;b vine -6 3 5.4;b vine 6 3 5.4", colossus: "a rock 0 0 9;k tri 0 0 5;w tri 0 0.4 3", sporequeen: "a crown 0 -4.6 5.6;a skull 0 3.4 5.6;k disc -2 3 1.4;w disc 2 3 1.2", reaper: "a wing 1.6 0 8;a wing -1.6 0 8 -83;w spear 0 0 9.4",
  ashphoenix: "a flame 0 -2 8;w spear 0 1 8.8 180;b crown 0 7 3.4", frostwyrm: "a swirl 0 0 9;w fang 0 0 3.8;b star4 7 -6 2.6", lich: "a horn 4 -3 5.6;a horn -4 -3 5.6 -62;b skull 0 2.6 5.8;k disc -2 1.6 1.4;k disc 2 1.6 1.4", spiderqueen: "a wolf 0 0 8.4;w eye -3 -1 1.6;w eye 3 -1 1.6;b chain 0 7 4" };

// ---------------------------------------------------------------- рамки: форма подсказывает, как способность работает
function framePath(c, kind, R) {
  c.beginPath();
  const reg = (n, off) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + off; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); };
  if (kind === "strike") reg(8, .3927); else if (kind === "summon") reg(5, -1.5708); else if (kind === "chain" || kind === "wave") reg(6, 0);
  else if (kind === "shield") { c.save(); c.scale(R * 1.05, R * 1.05); CURVE.shield(c); c.restore(); }
  else if (kind === "zone" || kind === "orbit" || kind === "nova" || kind === "elem") c.arc(0, 0, R, 0, 6.2832);
  else if (kind === "item") { const k = R * .84, q = R * .42; [[-k, -k + q], [-k + q, -k], [k, -k], [k, k - q], [k - q, k], [-k, k]].forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); }
  else reg(6, -1.5708);
}
const _icons = new Map();
const ICON_PAD = 1.5;
function neonIcon(c2, key, spec, A, B, frame, x, y, r) {
  const q = Math.min(3, Math.max(1, SCALE * DPR * (GS.mode === "play" ? zoom() : 1))), px = Math.max(16, Math.ceil(r * ICON_PAD * 2 * q / 8) * 8), k = key + "|" + px;
  let s = _icons.get(k);
  if (!s) {
    s = document.createElement("canvas"); s.width = s.height = px;
    const c = s.getContext("2d"), R = px / 2 / ICON_PAD;
    c.translate(px / 2, px / 2);
    if (frame) {
      const g = c.createRadialGradient(0, -R * .3, R * .1, 0, 0, R);
      g.addColorStop(0, rgb(mixc(A, NEON.ink, .62))); g.addColorStop(1, rgb(mixc(B, [5, 7, 16], .88)));
      framePath(c, frame, R); c.fillStyle = g; c.shadowColor = rgb(A, .9); c.shadowBlur = R * .42; c.fill(); c.shadowBlur = R * .16;
      c.strokeStyle = rgb(mixc(A, [255, 255, 255], .25)); c.lineWidth = Math.max(1, R * .07);
      if (frame === "zone") c.setLineDash([R * .5, R * .16]);
      c.stroke(); c.setLineDash([]); c.shadowBlur = 0;
      c.fillStyle = rgb(mixc(B, [255, 255, 255], .35));
      if (frame === "orbit") for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.57; c.beginPath(); c.arc(Math.cos(a) * R, Math.sin(a) * R, R * .13, 0, 6.2832); c.fill(); }
      if (frame === "nova") for (let i = 0; i < 8; i++) { const a = i * .7854; c.beginPath(); c.moveTo(Math.cos(a - .1) * R, Math.sin(a - .1) * R); c.lineTo(Math.cos(a) * R * 1.2, Math.sin(a) * R * 1.2); c.lineTo(Math.cos(a + .1) * R, Math.sin(a + .1) * R); c.fill(); }
      if (frame === "strike") for (let i = 0; i < 4; i++) { const a = i * 1.5708; c.fillRect(Math.cos(a) * R - R * .06, Math.sin(a) * R - R * .06, R * .12, R * .12); }
    }
    const z = R * (frame ? .66 : .95) / 10; c.scale(z, z);
    c.shadowColor = rgb(A, .95); c.shadowBlur = R * .14;
    drawGlyph(c, spec, A, B);
    if (_icons.size > 500) _icons.clear();
    _icons.set(k, s);
  }
  c2.drawImage(s, x - r * ICON_PAD, y - r * ICON_PAD, r * ICON_PAD * 2, r * ICON_PAD * 2);
}
const elemCol = (e) => { const c = hexRGB(DATA.elements[e].color); return e === "X" ? [150, 90, 230] : c; };   // пустота почти чёрная — осветляем
function elemIcon(c2, e, x, y, r) {
  const E = DATA.elements[e]; if (!E) return;
  neonIcon(c2, "e" + e, ELEM_GLYPH[e] || "a kite 0 0 8", elemCol(e), hexRGB(E.light), "elem", x, y, r);
}
function spellIcon(c2, rec, x, y, r) {
  const es = [...recElems(rec)], a = es[0], b = es.find((q) => q !== a);
  neonIcon(c2, "s" + rec.id, SPELL_GLYPH[rec.id] || ELEM_GLYPH[a], elemCol(a), b ? elemCol(b) : hexRGB(DATA.elements[a].light), rec.b, x, y, r);
}
function itemIcon(c2, k, x, y, r, frame = "item") {
  const it = ITEM_GLYPH[k]; if (!it) return;
  neonIcon(c2, "i" + k + frame, it[0], hexRGB(it[1]), hexRGB(it[2]), frame, x, y, r);
}
function perkIcon(c2, k, x, y, r, col = NEON.cyan) { neonIcon(c2, "p" + k + col.join(), PERK_GLYPH[k] || PERK_GLYPH.dmg, col, [255, 255, 255], "summon", x, y, r); }
function bossIcon(c2, kind, x, y, r) { const c = MOB_COL[kind] || NEON.pink; neonIcon(c2, "b" + kind, BOSS_GLYPH[kind] || "a skull 0 0 8;k disc -3 -1 1.9;k disc 3 -1 1.9", c, mixc(c, [255, 255, 255], .5), "strike", x, y, r); }
