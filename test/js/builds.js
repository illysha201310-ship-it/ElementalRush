// Сборка героя: пути развития, сделки с ценой, доработки способностей, реликвии и карты, которые смотрят на сборку.
"use strict";
// ================================================================ умения героя
// k: [имя, name, описание, desc, предел, вид, метки]. Виды: off — атака, def — защита, mob — движение, elem — стихии, res — ресурсы
const PERKS = {
  dmg: ["Сила стихий", "Elemental Power", "+15% урона всему", "+15% damage to everything", 5, "off", ""],
  crit: ["Острый глаз", "Keen Eye", "+6% шанса крита", "+6% crit chance", 4, "off", "crit"],
  critd: ["Казнь", "Execution", "криты бьют сильнее на 40%", "crits hit 40% harder", 3, "off", "crit"],
  pen: ["Пробой", "Penetration", "обходит 22% защиты: щиты, броню, стойкость к стихии", "ignores 22% of shields, armor and resistance", 3, "off", "elite"],
  dot: ["Тлен", "Smoulder", "огонь, яд и облака ранят на 25% сильнее", "fire, poison and clouds deal 25% more", 4, "off", "dot"],
  area: ["Размах", "Reach", "+12% области всех способностей", "+12% ability area", 4, "off", "area"],
  hp: ["Крепость", "Fortitude", "+25 к здоровью и лечение", "+25 health and a heal", 6, "def", ""],
  armor: ["Каменная кожа", "Stone Skin", "+6% брони", "+6% armor", 4, "def", ""],
  regen: ["Живая вода", "Living Water", "+0.5 здоровья в секунду", "+0.5 health per second", 4, "def", ""],
  ward: ["Барьер", "Barrier", "7 с без урона дают щит в 10% здоровья", "7 s without damage grants a shield of 10% health", 3, "def", "shield"],
  dodge: ["Уклонение", "Evasion", "+5% шанса, что удар пройдёт мимо", "+5% chance for a hit to miss", 4, "def", ""],
  last: ["Второе дыхание", "Second Wind", "ниже 35% здоровья получаешь на 25% меньше урона", "below 35% health take 25% less damage", 2, "def", ""],
  steady: ["Закалка", "Tempered", "огонь, яд и замедление держатся вдвое меньше", "fire, poison and slow last half as long", 1, "def", ""],
  speed: ["Лёгкие ноги", "Light Feet", "+10% скорости бега", "+10% move speed", 4, "mob", "move"],
  dash: ["Ещё рывок", "Extra Dash", "+1 заряд рывка", "+1 dash charge", 2, "mob", "dash"],
  dashcd: ["Лёгкий рывок", "Quick Recovery", "рывок восстанавливается на 14% быстрее", "dash recovers 14% faster", 3, "mob", "dash"],
  dashlen: ["Длинный рывок", "Long Dash", "рывок дальше на 18% и дольше бережёт от урона", "dash goes 18% farther and protects longer", 2, "mob", "dash"],
  moment: ["Разгон", "Momentum", "2 с после рывка: +20% урона", "+20% damage for 2 s after a dash", 3, "mob", "dash"],
  react: ["Катализ", "Catalysis", "реакции сильнее на 25%", "reactions are 25% stronger", 4, "elem", "react"],
  rrad: ["Цепная волна", "Wide Reaction", "реакции шире на 18% и держатся дольше", "reactions reach 18% farther and last longer", 3, "elem", "react"],
  mark: ["Стойкая метка", "Lasting Mark", "метка стихии живёт вдвое дольше, реакции чаще", "element marks last twice as long, reactions recur sooner", 1, "elem", "react"],
  cdr: ["Сосредоточенность", "Focus", "перезарядка способностей −10%", "ability cooldowns −10%", 5, "res", "cast"],
  energy: ["Жажда силы", "Hunger for Power", "выброс стихии копится на 25% быстрее", "elemental surge charges 25% faster", 3, "res", "ult"],
  reap: ["Жатва", "Reaping", "убийства сокращают перезарядки на 0.06 с", "kills cut cooldowns by 0.06 s", 3, "res", "kill"],
  magnet: ["Магнит", "Magnet", "опыт притягивается на 50% дальше", "experience is pulled 50% farther", 2, "res", ""],
};
const BASIC_UPS = { count: ["+1 снаряд к атаке", "+1 attack projectile", 3], dmg: ["+25% урона атаки", "+25% attack damage", 6], rate: ["+15% скорости атаки", "+15% attack speed", 5] };
// Сделки: сила в обмен на слабость. Берутся один раз, противоположные исключают друг друга.
const PACTS = {
  glass: ["Стеклянная пушка", "Glass Cannon", "+40% урона", "+40% damage", "−30% здоровья", "−30% max health", "bastion", "off", ""],
  bastion: ["Бастион", "Bastion", "−32% получаемого урона", "−32% damage taken", "−12% скорости, рывок дольше на 30%", "−12% speed, dash recovers 30% slower", "glass wind", "def", "shield"],
  hurry: ["Скороговорка", "Rapid Chant", "перезарядка −28%", "cooldowns −28%", "способности слабее на 15%", "abilities 15% weaker", "heavy", "res", "cast react"],
  heavy: ["Тяжёлая рука", "Heavy Hand", "способности сильнее на 45% и раскалывают лёд", "abilities 45% stronger and shatter ice", "перезарядка +28%", "cooldowns +28%", "hurry", "off", "heavy"],
  master: ["Путь оружия", "Way of the Weapon", "оружие сильнее на 60%", "weapon 60% stronger", "способности слабее на 25%", "abilities 25% weaker", "sage", "off", "weapon"],
  sage: ["Путь стихий", "Way of the Elements", "способности сильнее на 28%", "abilities 28% stronger", "оружие слабее на 50%", "weapon 50% weaker", "master", "elem", "cast"],
  alch: ["Алхимик", "Alchemist", "реакции сильнее на 80%", "reactions 80% stronger", "прямой урон −12%", "direct damage −12%", "", "elem", "react"],
  blood: ["Кровавый шаг", "Blood Step", "рывок даёт +40% урона на 2.5 с", "a dash grants +40% damage for 2.5 s", "каждый рывок стоит 4% здоровья", "every dash costs 4% health", "", "mob", "dash"],
  wind: ["Вечный бег", "Endless Run", "на бегу +20% урона и +10% скорости", "+20% damage and +10% speed while moving", "стоя на месте −20% урона", "−20% damage while standing", "bastion", "mob", "move"],
  convert: ["Заряженное оружие", "Charged Weapon", "оружие бьёт твоей второй стихией: реакции сами собой", "the weapon strikes with your second element: constant reactions", "оружие слабее на 15%", "weapon 15% weaker", "", "elem", "react weapon"],
};
const hasPerk = (k) => !!(GS.player && GS.player.perks && GS.player.perks[k]);
const pactsTaken = () => Object.keys(PACTS).filter(hasPerk);

// все числа сборки в одном месте; вызывается из recalc
function buildStats(p) {
  const n = (k) => p.perks[k] || 0, h = (k) => n(k) > 0;
  p.dmgMult *= (h("glass") ? 1.4 : 1) * (h("alch") ? 0.88 : 1); p.maxhp = Math.round(p.maxhp * (h("glass") ? 0.7 : 1));
  p.crit = Math.min(0.6, p.crit + 0.06 * n("crit")); p.critMul = 2 + 0.4 * n("critd"); p.pen = Math.min(0.66, 0.22 * n("pen")); p.dot = 1 + 0.25 * n("dot"); p.area = 1 + 0.12 * n("area");
  p.taken = h("bastion") ? 0.68 : 1; p.dodge = 0.05 * n("dodge"); p.speed *= (h("bastion") ? 0.88 : 1) * (h("wind") ? 1.1 : 1);
  p.dashRe = 1.6 * Math.pow(0.86, n("dashcd")) * (h("bastion") ? 1.3 : 1); p.dashLen = 1 + 0.18 * n("dashlen");
  p.cdr = Math.max(0.35, p.cdr * (h("hurry") ? 0.72 : 1) * (h("heavy") ? 1.28 : 1)); p.abMul = (h("hurry") ? 0.85 : 1) * (h("heavy") ? 1.45 : 1) * (h("master") ? 0.75 : 1) * (h("sage") ? 1.28 : 1);
  p.wepMul = (h("master") ? 1.6 : 1) * (h("sage") ? 0.5 : 1) * (h("convert") ? 0.85 : 1); p.rxPow = (1 + 0.25 * n("react")) * (h("alch") ? 2.05 : 1); p.rxRad = 1 + 0.18 * n("rrad"); p.ultGain = 1 + 0.25 * n("energy");
}
// множитель «здесь и сейчас»: разгон, бег, кровь
function momentMul() { const p = GS.player; let m = 1; if (p.momT > 0) m += 0.2 * (p.perks.moment || 0) + (hasPerk("blood") ? 0.4 : 0); if (hasPerk("wind")) m += p.moving || p.dashT > 0 ? 0.2 : -0.2; if (hasItem("bloodpact") && p.hp < p.maxhp * 0.5) m += 0.35; if (p.shield > 0 && GS.abilities.some((a) => hasMod(a, "surge"))) m += 0.2; return m; }
// стихия, которой бьёт заряженное оружие
function chargedEl() { if (!hasPerk("convert")) return null; const c = GS.player.counts, s = Object.keys(c).sort((a, b) => c[b] - c[a]), f = FAM[s[0]]; return s.find((e) => FAM[e] !== f) || s[0] || null; }

// ================================================================ доработки способностей: по две на каждую
// [вид способности, имя, name, описание, desc, метки]
const MODS = {
  split: ["bolt", "Раскол", "Fracture", "снаряд рассыпается на три осколка", "the projectile breaks into three shards", "area"],
  drill: ["bolt", "Сверло", "Drill", "пробивает ещё двоих и половину защиты", "pierces two more foes and half of their defense", "elite"],
  bulk: ["bolt", "Тяжёлый заряд", "Heavy Charge", "снаряд крупнее, +45% урона, но медленнее", "larger projectile, +45% damage, but slower", "heavy"],
  finale: ["bolt", "Последний взрыв", "Final Burst", "взрывается в конце пути", "explodes at the end of its path", "area heavy"],
  echo: ["nova", "Вторая волна", "Second Wave", "следом идёт вторая волна в 60% силы", "a second wave follows at 60% power", "area react"],
  icearmor: ["nova", "Панцирь", "Carapace", "каждый задетый враг даёт щит", "every foe hit grants shield", "shield"],
  brand: ["nova", "Клеймо", "Brand", "задетые получают +30% урона 3 с", "foes hit take +30% damage for 3 s", "elite"],
  shatter: ["nova", "Раздробить", "Shatter", "+70% урона скованным и замороженным", "+70% damage to stunned and frozen foes", "heavy freeze"],
  more: ["chain", "Ветвление", "Branching", "+3 цели", "+3 targets", "area"],
  conduct: ["chain", "Проводник", "Conductor", "+70% урона мокрым и замедленным", "+70% damage to wet and slowed foes", "freeze react"],
  battery: ["chain", "Батарея", "Battery", "каждый удар заряжает выброс", "every hit charges the surge", "ult"],
  railgun: ["chain", "Дальний разряд", "Long Arc", "дальше на 40%, первый удар всегда критует", "40% farther, the first hit always crits", "crit elite"],
  linger: ["zone", "Долгий след", "Lingering", "держится на 60% дольше", "lasts 60% longer", "dot"],
  vortex: ["zone", "Воронка", "Vortex", "затягивает врагов", "pulls foes in", "area"],
  collapse: ["zone", "Схлопывание", "Collapse", "в конце взрывается", "explodes when it ends", "heavy area"],
  prowl: ["zone", "Погоня", "Prowling", "ползёт за врагами", "crawls after foes", "dot"],
  extra: ["strike", "Залп", "Barrage", "+2 удара", "+2 strikes", "area"],
  after: ["strike", "Отзвук", "Aftershock", "каждый удар повторяется в полсилы", "every strike repeats at half power", "heavy react"],
  crater: ["strike", "Кратер", "Crater", "оставляет опасную землю", "leaves dangerous ground", "dot"],
  pinpoint: ["strike", "Точный удар", "Pinpoint", "+65% урона, область меньше на четверть", "+65% damage, a quarter less area", "elite heavy"],
  twin: ["wave", "Прибой", "Surf", "вторая волна следом", "a second wave follows", "area react"],
  crush: ["wave", "Таран", "Crush", "сильнее толкает и оглушает на 0.5 с", "pushes harder and stuns for 0.5 s", "heavy"],
  keen: ["wave", "Острый край", "Keen Edge", "+30% урона, режет половину защиты", "+30% damage, cuts half of the defense", "elite"],
  pack: ["summon", "Стая", "Pack", "+1 союзник", "+1 ally", "minion"],
  martyr: ["summon", "Жертва", "Martyr", "исчезая, взрывается", "explodes when it fades", "minion heavy"],
  bond: ["summon", "Связь", "Bond", "живёт вдвое дольше и бьёт быстрее", "lives twice as long and strikes faster", "minion"],
  thorns: ["shield", "Шипы", "Thorns", "поглощённый удар ранит всех вокруг", "an absorbed hit hurts everyone around", "shield"],
  thick: ["shield", "Толща", "Thick Hide", "щит больше на 50%", "50% larger shield", "shield"],
  surge: ["shield", "Прилив сил", "Inner Surge", "под щитом +20% урона", "+20% damage while shielded", "shield"],
  ringup: ["orbit", "Третий круг", "Extra Orbit", "+2 спутника", "+2 satellites", "area"],
  wide: ["orbit", "Широкий круг", "Wide Orbit", "круг шире на 35%, спутники крупнее", "35% wider orbit, larger satellites", "area"],
  fling: ["orbit", "Праща", "Sling", "спутники мечут осколки", "satellites fling shards", "react"],
};
const modsOf = (row) => (GS.player.mods && GS.player.mods[row]) || [];
const hasMod = (a, k) => !!(a && a.mods && a.mods.includes(k));
// числа доработки; вызывается из refreshAbility
function applyMods(a, P) {
  for (const k of a.mods || []) {
    if (k === "split") P.split = (P.split || 0) + 3; else if (k === "drill") P.pierce = (P.pierce || 1) + 2; else if (k === "bulk") { P.dmg *= 1.45; P.size = (P.size || 7) * 1.5; P.speed = (P.speed || 600) * 0.78; P.knock = Math.max(P.knock || 0, 170); } else if (k === "finale") P.explode = Math.max((P.explode || 0) * 1.25, 74);
    else if (k === "more") P.jumps = (P.jumps || 3) + 3; else if (k === "railgun") { P.range = (P.range || 560) * 1.4; P.jump_range = (P.jump_range || 200) * 1.4; } else if (k === "linger") P.dur = (P.dur || 3) * 1.6; else if (k === "vortex") P.pull = Math.max(P.pull || 0, 170); else if (k === "prowl") { P.move = "seek"; P.speed = 95; }
    else if (k === "extra") P.count = (P.count || 1) + 2; else if (k === "pinpoint") { P.dmg = (P.dmg || 30) * 1.65; P.radius = (P.radius || 70) * 0.75; } else if (k === "crater") P.zone = P.zone || { radius: (P.radius || 70) * 0.9, dur: 2.6, dps: (P.dmg || 30) * 0.4, visual: null }; else if (k === "crush") { P.knock = (P.knock || 140) * 1.7; P.stun = Math.max(P.stun || 0, 0.5); } else if (k === "keen") P.dmg = (P.dmg || 20) * 1.3;
    else if (k === "bond") { P.time = (P.time || P.life || 12) * 2; P.rate = (P.rate || 0.6) * 0.75; } else if (k === "thick") P.amount = (P.amount || 30) * 1.5; else if (k === "ringup") P.count = (P.count || 3) + 2; else if (k === "wide") { P.radius = (P.radius || 80) * 1.35; P.size = (P.size || 10) * 1.35; }
  }
}
// множитель удара от доработки и её побочный эффект
function modHit(a, e, o) {
  let m = 1; if (!a || !a.mods || !a.mods.length || o.proc) return m; const p = GS.player;
  if (hasMod(a, "shatter") && (e.frozen > GS.time || e.stun > 0)) m *= 1.7; if (hasMod(a, "conduct") && (e.slowT > 0 || (e.mk && e.mk.f === "water"))) m *= 1.7;
  if (hasMod(a, "brand")) e.curseUntil = Math.max(e.curseUntil, GS.time + 3); if (hasMod(a, "icearmor") && !o.zone) p.shield = Math.min(p.maxhp * 0.25, Math.max(p.shield || 0, 0) + 1.6); if (hasMod(a, "battery")) addUlt(0.35);
  return m;
}
// повторы и отзвуки после самой способности
function modCast(a) {
  const p = GS.player, P = a.p; if (!a.p) return;
  if (hasMod(a, "echo")) later(0.32, () => nova(p.x, p.y - 6, (P.radius || 140) * 1.12, a.fam, (P.dmg || 20) * 0.6, { slow: P.slow, burn: P.burn }));
  if (hasMod(a, "twin") && !GS.twin) { const c = a.cd; later(0.3, () => { GS.twin = true; const k = a.cd; a.cd = 0; abilityTick(a, 0); a.cd = k; GS.twin = false; }); a.cd = c; }
  if (hasItem("twinsoul") && !GS.twin && !["shield", "summon"].includes(a.b) && (GS.castN = (GS.castN || 0) + 1) % 4 === 0) later(0.18, () => { GS.twin = true; const k = a.cd; a.cd = 0; abilityTick(a, 0); a.cd = k; GS.twin = false; });
}

// ================================================================ реликвии: дают новую возможность, а не цифру
Object.assign(ITEMS, {
  forge: { leg: 1, ru: "Сердце горна", en: "Forge Heart", d_ru: "каждый 6-й огненный удар по врагу взрывается", d_en: "every 6th fire hit on a foe explodes", t: "fire area" },
  capacitor: { leg: 1, ru: "Грозовой конденсатор", en: "Storm Capacitor", d_ru: "реакции молнии заряжают выброс и сокращают перезарядки", d_en: "lightning reactions charge the surge and cut cooldowns", t: "volt react ult" },
  icebreaker: { leg: 1, ru: "Ледокол", en: "Icebreaker", d_ru: "тяжёлый удар раскалывает замороженных: осколки во все стороны", d_en: "heavy hits shatter frozen foes into flying shards", t: "cold heavy freeze" },
  quicksilver: { leg: 1, ru: "Ртуть", en: "Quicksilver", d_ru: "реакция ускоряет на 2 с и возвращает часть рывка", d_en: "a reaction speeds you up for 2 s and restores part of a dash", t: "react dash move" },
  trophy: { leg: 1, ru: "Щит охотника на элиту", en: "Elite Hunter's Shield", d_ru: "убийство элиты даёт щит в 35% здоровья", d_en: "killing an elite grants a shield of 35% health", t: "elite shield" },
  bloodpact: { leg: 1, ru: "Кровавый договор", en: "Blood Pact", d_ru: "ниже половины здоровья +35% урона, но родники лечат вдвое слабее", d_en: "below half health +35% damage, but springs heal half", t: "dark" },
  twinsoul: { leg: 1, ru: "Двойная душа", en: "Twin Soul", d_ru: "каждая 4-я способность срабатывает дважды", d_en: "every 4th ability fires twice", t: "cast" },
  prismcore: { leg: 1, ru: "Ядро призмы", en: "Prism Core", d_ru: "реакция оставляет метку третьей стихии: реакции идут цепочкой", d_en: "a reaction leaves a third element's mark: reactions chain", t: "react" },
  wintersole: { leg: 1, ru: "Шаг зимы", en: "Winter's Step", d_ru: "рывок замораживает всех, кого задел", d_en: "your dash freezes everyone it touches", t: "cold dash freeze" },
  gravwell: { leg: 1, ru: "Ядро притяжения", en: "Gravity Core", d_ru: "каждое 12-е убийство стягивает врагов в точку и бьёт", d_en: "every 12th kill pulls foes together and strikes", t: "kill area" },
  headsman: { leg: 1, ru: "Плаха", en: "Headsman", d_ru: "враги ниже 14% здоровья гибнут сразу, элита ниже 7%", d_en: "foes below 14% health die at once, elites below 7%", t: "elite kill" },
  aegis: { leg: 1, ru: "Зеркальная эгида", en: "Mirror Aegis", d_ru: "рывок сквозь вражеские снаряды отражает их", d_en: "dashing through enemy shots reflects them", t: "dash" },
  witchfire: { leg: 1, ru: "Ведьмин огонь", en: "Witchfire", d_ru: "горящие при смерти передают огонь троим соседям", d_en: "burning foes pass the fire to three neighbours on death", t: "fire dot" },
  thundercrown: { leg: 1, ru: "Громовая корона", en: "Thunder Crown", d_ru: "на бегу копится заряд и бьёт цепной молнией", d_en: "running builds a charge that releases chain lightning", t: "volt move" },
  mountain: { leg: 1, ru: "Горная стойка", en: "Mountain Stance", d_ru: "секунда без движения: урон по тебе вдвое меньше", d_en: "one second of standing still halves damage taken", t: "shield earth" },
});
Object.assign(ITEM_GLYPH, {
  forge: ["a mount 0 2 8;b flame 0 -3 6", "#ff6a2c", "#ffd060"], capacitor: ["a ring 0 0 8.6;w bolt 0 0 6.4", "#ffe85a", "#ffffff"], icebreaker: ["a gem 0 0 8.6;w quake 0 0 6", "#96e6ff", "#ffffff"], quicksilver: ["a drop 0 0 8;w wing 2 -1 5", "#c8d8f0", "#ffffff"], trophy: ["a shield 0 0 8.8;w skull 0 0 4.6", "#ffc850", "#ffffff"],
  bloodpact: ["a drop 0 0 8.6;w skull 0 2.4 3.6", "#e02a50", "#ffffff"], twinsoul: ["a flame -3 0 7;b flame 3 0 7", "#a078ff", "#78e6ff"], prismcore: ["a- tri 0 0.6 8;w star4 0 1.6 4", "#ff8ae0", "#8affea"], wintersole: ["a boot -1 0 7;w snow 4 -4 4", "#96e6ff", "#ffffff"], gravwell: ["a galaxy 0 0 9;w disc 0 0 2.4", "#a05af0", "#ffffff"],
  headsman: ["a axe -1 0 8.6;w slash 3 0 5", "#ff5a6e", "#ffffff"], aegis: ["a shield 0 0 8.8;w star4 0 0 5", "#78c8ff", "#ffffff"], witchfire: ["a skull 0 1 7;b flame 0 -5 5", "#78ff8c", "#c8ff78"], thundercrown: ["a crown 0 1 8.4;w bolt 0 -3 4.6", "#ffe85a", "#ffffff"], mountain: ["a mount 0 0 9;w shield 0 2 4", "#dcaa64", "#ffffff"],
});
Object.assign(PERK_GLYPH, {
  crit: "a eye 0 0 8.6;w star4 0 0 3", critd: "a axe -1 0 8.6;w slash 4 0 4.4", pen: "a arrow 0 -1 8.6;w shield 0 3 4", dot: "a flame 0 0 8.4;k disc 0 2.6 2.2", area: "a ring 0 0 8.8;w ring 0 0 5;a disc 0 0 2.4", ward: "a shield 0 0 8.8;w ring 0 0 4", dodge: "a wing 1 0 8.4;w lines -7 1 2.4 90", last: "a heart 0 0 8.6;w quake 0 0 5", steady: "a snow 0 0 8;w flame 0 1 4", dashcd: "a chev 0 -3 6.4 90;w clock 0 5 3.6", dashlen: "a arrow 0 0 9 90;w chev -5 0 4 90", moment: "a boot -1 0 7;w star4 5 -5 4",
  react: "a disc -3.4 0 5;b disc 3.4 0 5;w star4 0 0 4.6", rrad: "a sonic 0 0 9;w star4 0 0 4", mark: "a star6 0 0 8.6;w loop 0 0 4.4", energy: "a burst 0 0 9;w bolt 0 0 4.6", reap: "a scythe 0 0 9;w clock 4 5 3",
  glass: "a gem 0 0 8.8;w quake 0 0 6", bastion: "a shield 0 0 9;w box 0 0 3.6", hurry: "a clock 0 0 8.2;w lines 0 0 3.4", heavy: "a rock 0 0 8.4;w fang 0 0 4", master: "a blade -2 0 8;w blade 3 0 7", sage: "a star6 0 0 9;w flame 0 0 4", alch: "a drop -3.4 1 6;b drop 3.4 1 6;w star4 0 -5 3.4", blood: "a drop 0 -1 8;w chev 0 6 4 90", wind: "a wind 0 0 8.8", convert: "a blade 0 0 8.6;w bolt 3 0 5", mod: "a gear 0 0 9;w star4 0 0 4.4",
});
const LEGENDS = Object.keys(ITEMS).filter((k) => ITEMS[k].leg);
const freeLegends = () => LEGENDS.filter((k) => !GS.player.items.includes(k));
// три реликвии под сборку: две подходящие и одна неожиданная
function relicChoice(n = 3) { const T = buildTags(), L0 = freeLegends().map((k) => [ITEMS[k].t.split(" ").reduce((s, t) => s + (T[t] || 0), 0) + rnd(0, 2.4), k]).sort((a, b) => b[0] - a[0]).map((q) => q[1]); const out = L0.slice(0, n - 1), rest = L0.slice(n - 1); if (rest.length) out.push(pick(rest)); return out; }
const heavyHit = (e, dmg, o) => o.knock >= 160 || o.stun >= 0.5 || (hasPerk("heavy") && o.src && o.src.p && !o.zone) || dmg > e.maxhp * 0.22;

function relicHit(e, dmg, o) {
  const p = GS.player, f = hitFam(o); if (o.proc && !o.rx) return;
  // замороженного можно расколоть любым тяжёлым ударом; Ледокол добавляет осколки
  if (e.frozen > GS.time && !e.boss && !o.zone && heavyHit(e, dmg, o)) { e.frozen = 0; e.stun = 0; const d = (16 + p.lvl * 1.2) * p.dmgMult * (hasItem("icebreaker") ? 2.4 : 1.6); burst(e.x, e.y - e.r, [190, 236, 255], 18, 320); AUDIO.play("shatter"); text(e.x, e.y - e.r * 2.6, L("Раскол!", "Shattered!"), [190, 236, 255], true); GS.shCount = (GS.shCount || 0) + 1; const x = e.x, y = e.y; if (hasItem("icebreaker")) for (let i = 0; i < 8; i++) shoot(x, y - 10, i * 0.785, { dmg: d * 0.5, speed: 600, size: 6, col: FAM_COL.cold, shape: "shard", pierce: 2, life: 0.55, rx: true }); later(0.02, () => rxHit(e, d)); }
  if (o.proc || o.zone) return;
  if (f === "fire" && hasItem("forge") && (e.fg = (e.fg || 0) + 1) % 6 === 0) { const x = e.x, y = e.y; nova(x, y, 105, "fire", 0, { vis: true, t: 0.3 }); AUDIO.play("rxfire"); later(0.03, () => { for (const q of near({ x, y }, 105)) rxHit(q, dmg * 0.8 + 8 * p.dmgMult); }); }
  if (hasItem("headsman") && !e.boss && e.role !== "totem" && e.hp > 0 && e.hp < e.maxhp * (e.champ ? 0.07 : 0.14)) { e.hp = 0; text(e.x, e.y - e.r * 2, "✕", [255, 110, 120], true); }
}
function relicKill(e) {
  const p = GS.player; if (e.onDie) e.onDie(); if (e.role === "totem") return; eliteLoot(e);
  if (p.perks.reap) for (const a of GS.abilities) a.cd -= 0.06 * p.perks.reap; if (e.champ && hasItem("trophy")) { p.shield = Math.max(p.shield || 0, p.maxhp * 0.35); ring(p.x, p.y - 20, 60, [255, 200, 90], 0.5); }
  if (hasItem("witchfire") && e.burnT > 0) { let n = 0; for (const q of near(e, 170)) if (q !== e && n < 3) { n++; q.burnDps = Math.max(q.burnDps, e.burnDps); q.burnT = Math.max(q.burnT, 3); GS.beams.push({ x1: e.x, y1: e.y - 14, x2: q.x, y2: q.y - 14, col: [120, 255, 140], life: 0.25 }); } }
  if (hasItem("gravwell") && (p.gk = (p.gk || 0) + 1) % 12 === 0) rxPull({ x: e.x, y: e.y }, 260, (30 + p.lvl * 3) * p.dmgMult, "dark");
}
function relicReact(e, a, b) {
  const p = GS.player; if (hasItem("capacitor") && (a === "volt" || b === "volt")) { addUlt(3); for (const q of GS.abilities) q.cd -= 0.25; } if (hasItem("quicksilver")) { p.hasteT = 2; p.dashCd -= 0.5; }
  if (hasItem("prismcore")) { const own = [...new Set(GS.abilities.map((q) => q.fam).concat(ORDER.map((x) => FAM[x])))].filter((f) => f !== a && f !== b); if (own.length) e.mk = { f: pick(own), t: GS.time + 3 }; }
}
function relicDash() { const p = GS.player; p.ail = {}; p.momT = hasPerk("blood") ? 2.5 : hasPerk("moment") ? 2 : 0; if (hasPerk("blood")) p.hp = Math.max(1, p.hp - p.maxhp * 0.04); }
function buildTick(dt) {
  const p = GS.player; if (p.momT > 0) p.momT -= dt; if (p.hasteT > 0) p.hasteT -= dt; p.stillT = p.moving || p.dashT > 0 ? 0 : (p.stillT || 0) + dt; p.safeT = (p.safeT || 0) + dt; ailTick(dt);
  if (p.perks.ward && p.safeT > 7 && !p.warded) { p.warded = true; p.shield = Math.max(p.shield || 0, p.maxhp * 0.1 * p.perks.ward); ring(p.x, p.y - 20, 54, [150, 210, 255], 0.5); AUDIO.play("guard"); }
  if (p.dashT > 0) dashTouch(46); p.hurtEma = (p.hurtEma || 0) * Math.pow(0.985, dt);
  if (p.pull) { const q = p.pull, d = Math.sqrt(dist2(q.e, p)) || 1; q.t -= dt; if (d > 60) moveIn(p, p.x + (q.e.x - p.x) / d * 460 * dt, p.y + (q.e.y - p.y) / d * 460 * dt, p.r); if (q.t <= 0 || p.dashT > 0) p.pull = null; }
  if (hasItem("thundercrown") && p.moving) { p.run = (p.run || 0) + p.speed * dt; if (p.run > 420) { const e = nearestEnemy(p.x, p.y, 340); if (e) { p.run = 0; GS.beams.push({ x1: p.x, y1: p.y - 40, x2: e.x, y2: e.y - e.r, col: FAM_COL.volt, life: 0.3, fam: "volt" }); hitEnemy(e, (13 + p.lvl) * p.dmgMult, { el: "L" }); rxChain(e, 2, (9 + p.lvl * 0.7) * p.dmgMult, {}); AUDIO.play("zap"); } } }
  for (const a of GS.abilities) if (hasMod(a, "fling")) { a.fl = (a.fl || 0) - dt; const e = a.fl <= 0 && nearestEnemy(p.x, p.y, 420); if (e) { a.fl = 1.3; const n = Math.min(4, a.p.count || 3); for (let i = 0; i < n; i++) { const g = a.orbA + i / n * 6.283, x = p.x + Math.cos(g) * (a.p.radius || 80), y = p.y - 20 + Math.sin(g) * (a.p.radius || 80) * 0.8; shoot(x, y, Math.atan2(e.y - e.r * 0.5 - y, e.x - x), { dmg: (a.p.dmg || 12) * 0.6, speed: 640, size: 6, col: a.color, shape: "shard", life: 0.8, src: a }); } } }
}
const hasteMul = () => (GS.player.hasteT > 0 ? 1.3 : 1);
// сколько урона пройдёт: сделки, второе дыхание, горная стойка
function takenMul() { const p = GS.player; return (p.taken || 1) * (p.perks.last && p.hp < p.maxhp * 0.35 ? Math.pow(0.75, p.perks.last) : 1) * (hasItem("mountain") && p.stillT > 1 ? 0.5 : 1); }

// ================================================================ карты, которые смотрят на сборку
const REC_TAGS = { bolt: "shots", nova: "area", zone: "dot area", strike: "heavy area", chain: "area", wave: "area heavy", summon: "minion", orbit: "area", shield: "shield", avatar: "react area" };
function buildTags() {
  const T = {}, p = GS.player, add = (s, v) => { for (const t of s.split(" ")) if (t) T[t] = (T[t] || 0) + v; }; const fams = new Set();
  for (const a of GS.abilities) { add(REC_TAGS[a.b] || "", 1); fams.add(a.fam); T[a.fam] = (T[a.fam] || 0) + 1; T.cast = (T.cast || 0) + 0.5; if (a.p.burn) add("dot", 0.8); if (a.p.stun || a.p.slow) add("freeze", 0.7); if (a.p.stun >= 0.5 || a.p.knock >= 160) add("heavy", 0.7); for (const m of a.mods || []) add(MODS[m][5], 0.8); }
  const w = curWep(); if (w) { const W = WEAPONS[w.k], f = FAM[W.el]; fams.add(f); T[f] = (T[f] || 0) + 1; T.weapon = 1 + w.star * 0.4; if (W.burn) add("dot", 0.7); if (W.form === "slam" || W.knock > 150) add("heavy", 1); } T.react = (T.react || 0) + Math.max(0, fams.size - 1) * 0.9; if (p.cls === "archer") add("crit", 1.2);
  for (const k in p.perks) { const q = PERKS[k] ? PERKS[k][6] : PACTS[k] ? PACTS[k][8] : ""; add(q, 0.6 * p.perks[k]); } for (const k of p.items) if (ITEMS[k] && ITEMS[k].t) add(ITEMS[k].t, 1); return T;
}
// чего сборке не хватает прямо сейчас
function buildNeeds() {
  const p = GS.player, sum = (c) => Object.keys(PERKS).reduce((s, k) => s + (PERKS[k][5] === c ? p.perks[k] || 0 : 0), 0) + pactsTaken().filter((k) => PACTS[k][7] === c).length, l = p.lvl / 6;
  const hurt = (p.hurtEma || 0); return { off: Math.max(0, l - sum("off")) * 0.35, def: Math.max(0, l - sum("def")) * 0.4 + Math.min(1.8, hurt * 2.4) + (p.hp < p.maxhp * 0.4 ? 0.7 : 0), mob: Math.max(0, l * 0.7 - sum("mob")) * 0.4 + (["storm", "ice", "mirror", "reactor"].includes(GS.bid) ? 0.5 : 0), elem: Math.max(0, l * 0.7 - sum("elem")) * 0.3, res: Math.max(0, l * 0.6 - sum("res")) * 0.3 };
}
// сильна ли семья против следующего этажа: >0 — да
function vsFloor(f, fi) { const K = Object.keys(biomeAt(fi).kinds).concat(DATA.bossOf[biomeAt(fi).id] || []); let s = 0; for (const k of K) { const m = mobFam(k); s += WEAK[m].includes(f) ? 1 : m === f ? -1 : 0; } return s / K.length; }
const rxName = (a, b) => { const R = RX[[a, b].sort().join("+")]; return a !== b && R ? L(R[0], R[1]) : null; };
const CAT = { off: ["АТАКА", "OFFENSE", [255, 150, 90]], def: ["ЗАЩИТА", "DEFENSE", [120, 200, 255]], mob: ["ДВИЖЕНИЕ", "MOBILITY", [130, 255, 190]], elem: ["СТИХИИ", "ELEMENTS", [220, 150, 255]], res: ["РЕСУРС", "RESOURCE", [255, 220, 110]], mod: ["ДОРАБОТКА", "UPGRADE PATH", [255, 190, 90]], pact: ["СДЕЛКА", "PACT", [255, 90, 120]] };
// карта стихии: что она даст именно этой сборке
function judgeElem(c) {
  const f = FAM[c.e], own = GS.abilities.filter((a, i) => i !== c.row).map((a) => a.fam), w = curWep(); if (w) own.push(FAM[WEAPONS[w.k].el]); const rx = [...new Set(own.map((q) => rxName(q, f)).filter(Boolean))], n = GS.player.counts[c.e] || 0; let s = c.rar * 1.5 + rx.length * 0.6 + (GS.abilities.length < 3 && c.rar === 1 ? 1.2 : 0), why = [];
  if (n && [2, 5, 8].includes(n)) { s += 1.3; why.push(["+", L("включит резонанс", "unlocks resonance")]); } if (rx.length) why.push(["+", L("реакции: ", "reactions: ") + rx.slice(0, 2).join(", ")]); else if (own.length) why.push(["·", L("пока без реакций, усиливает стихию", "no reactions yet, deepens the element")]);
  const v = vsFloor(f, GS.floor.fi) * 0.5 + vsFloor(f, GS.floor.fi + 1); s += v * 1.4; if (v > 0.4) why.push(["+", L("сильна против ближайших этажей", "strong against the next floors")]); else if (v < -0.35) why.push(["−", L("здешние обитатели к ней стойки", "the locals resist it")]); c.cat = "ab"; c.s = s; c.why = why.slice(0, 2); return c;
}
function heroCards() {
  const p = GS.player, T = buildTags(), N = buildNeeds(), out = [], syn = (t) => t.split(" ").reduce((s, q) => s + (T[q] || 0), 0), NAME = { crit: ["криту", "crits"], dot: ["горению и облакам", "burning and clouds"], area: ["способностям по области", "area abilities"], shield: ["щитам", "shields"], dash: ["рывкам", "dashes"], react: ["реакциям", "reactions"], cast: ["частым способностям", "frequent abilities"], heavy: ["тяжёлым ударам", "heavy hits"], freeze: ["замедлению и льду", "slows and ice"], minion: ["союзникам", "allies"], weapon: ["трофейному оружию", "your weapon"], elite: ["бою с элитой", "elite hunting"], move: ["бегу", "running"], ult: ["выбросу", "the surge"], kill: ["толпам", "crowds"] };
  const why = (t, cat) => { const b = t.split(" ").filter((q) => T[q] > 0.7).sort((a, c) => T[c] - T[a])[0]; if (b && NAME[b]) return ["+", L("подходит твоим ", "fits your ") + L(...NAME[b])]; if (N[cat] > 1.1) return ["!", cat === "def" ? L("тебе не хватает защиты", "your defense is thin") : cat === "mob" ? L("тебе не хватает подвижности", "you lack mobility") : L("слабое место сборки", "a weak spot of your build")]; const q = t.split(" ").find((x) => NAME[x]); return q ? ["·", L("задел на будущее", "potential for later")] : null; };
  const push = (o) => { o.why = [o.w].filter(Boolean); out.push(o); };
  for (const k in PERKS) { const P = PERKS[k], n = p.perks[k] || 0; if (n >= P[4] || (k === "last" && p.lvl < 6)) continue; if (["react", "rrad", "mark"].includes(k) && !(T.react > 0)) continue; push({ type: "perk", k, rar: 0, cat: P[5], title: L(P[0], P[1]) + (n ? " " + (n + 1) : ""), tag: L(CAT[P[5]][0], CAT[P[5]][1]), desc: L(P[2], P[3]), s: Math.min(1.3, syn(P[6]) * 0.35) + N[P[5]] - n * 0.25 + (["dmg", "hp"].includes(k) ? 0.5 : 0), w: why(P[6], P[5]) }); }
  for (const k in BASIC_UPS) if ((p.basic[k] || 0) < BASIC_UPS[k][2]) push({ type: "basic", k, rar: 0, cat: "off", title: L(BASIC_UPS[k][0], BASIC_UPS[k][1]), tag: L("ОРУЖИЕ", "WEAPON"), desc: L("Улучшает основную атаку героя.", "Improves the hero's basic attack."), s: 0.4 + (T.weapon || 0) * 0.35 + N.off - (hasPerk("sage") ? 1.5 : 0), w: hasPerk("sage") ? ["−", L("спорит с Путём стихий", "conflicts with Way of the Elements")] : why("weapon", "off") });
  if (p.lvl >= 5 && pactsTaken().length < 3) for (const k in PACTS) { const P = PACTS[k]; if (hasPerk(k) || P[6].split(" ").some((q) => q && hasPerk(q)) || (k === "convert" && Object.keys(p.counts).length < 2)) continue; push({ type: "perk", k, rar: 2, cat: "pact", side: P[7], title: L(P[0], P[1]), tag: L(...CAT.pact), desc: L(P[2], P[3]), cost: L(P[4], P[5]), s: Math.min(2, syn(P[8]) * 0.4) + 0.2 + (N[P[7]] || 0) * 0.5 - (k === "glass" && N.def > 1.6 ? 1.2 : 0), w: why(P[8], P[7]) }); }
  if (p.lvl >= 3) GS.abilities.forEach((a, row) => { const own = modsOf(row); if (own.length >= 2) return; for (const k in MODS) { const M = MODS[k]; if (M[0] !== a.b || own.includes(k)) continue; push({ type: "mod", k, row, rec: a.rec, rar: 1, cat: "mod", title: L(M[1], M[2]), tag: nm(a.rec), desc: L(M[3], M[4]), s: 0.9 + Math.min(2, syn(M[5]) * 0.4) + a.lvl * 0.12, w: why(M[5], "off") }); } });
  return out;
}
function rollCards(kind) {
  const p = GS.player, max = hasItem("crown") ? 4 : 3; let out;
  if (kind === "start") return ORDER.slice().sort(() => Math.random() - 0.5).slice(0, 4).map((e) => elementCard(e)).filter(Boolean);
  if (kind === "unlock") { const left = DATA.extra.filter((e) => !GS.extra.includes(e)).map((e) => { const f = FAM[e], rx = [...new Set(GS.abilities.map((a) => rxName(a.fam, f)).filter(Boolean))], v = vsFloor(f, GS.floor.fi + 1); return { type: "unlock", e, rar: 3, s: rx.length * 0.6 + v + rnd(0, 2), title: nm(DATA.elements[e]), tag: L("НОВАЯ СТИХИЯ", "NEW ELEMENT"), desc: L(DATA.elements[e].passive_ru, DATA.elements[e].passive_en), why: [rx.length ? ["+", L("реакции: ", "reactions: ") + rx.slice(0, 2).join(", ")] : null, v > 0.2 ? ["+", L("сильна против следующего этажа", "strong against the next floor")] : null].filter(Boolean) }; }).sort((a, b) => b.s - a.s); out = []; for (const c of left) if (out.length < 3 && !out.some((q) => FAM[q.e] === FAM[c.e])) out.push(c); return out; }
  const ab = elemsAvail().map((e) => elementCard(e)).filter(Boolean).map(judgeElem).sort((a, b) => b.s + rnd(0, 2.6) - a.s - rnd(0, 2.6));
  if (kind === "chest") { out = []; for (const c of ab.sort((a, b) => b.rar - a.rar)) if (out.length < 2 && !out.some((q) => FAM[q.e] === FAM[c.e])) out.push(c); const m = heroCards().filter((c) => c.cat === "mod" || c.cat === "pact").sort((a, b) => b.s - a.s + rnd(-1, 1))[0]; if (m) out.push(m); else if (ab[2]) out.push(ab[2]); out.forEach((c) => (c.rar = Math.max(c.rar, 2))); }
  else {
    // три карты — три разных решения: способность, сила сборки и ответ на слабое место
    out = ab.slice(0, 1); const H = heroCards(), N = buildNeeds(), best = {}; for (const c of H) { c.s += rnd(0, 2.6); if (!best[c.cat] || c.s > best[c.cat].s) best[c.cat] = c; }
    const draw = (W) => { const L0 = W.filter(([k]) => best[k] && !out.includes(best[k])); let r = Math.random() * L0.reduce((q, w) => q + w[1], 0); for (const [k, w] of L0) if ((r -= w) <= 0) return out.push(best[k]); };
    const POW = [["mod", 1.5], ["off", 1 + N.off], ["elem", 0.8 + N.elem], ["res", 0.6 + N.res], ["pact", 0.55]]; draw(POW); draw([["def", 0.9 + N.def], ["mob", 0.6 + N.mob]]);
    const alt = ab.find((q) => out[0] && FAM[q.e] !== FAM[out[0].e]); if (alt && Math.random() < 0.3) out.length < max ? out.push(alt) : (out[Math.random() < 0.5 ? 1 : 2] = alt); while (out.length < max && Object.keys(best).some((k) => !out.includes(best[k]))) draw(Object.keys(best).map((k) => [k, 1]));
  }
  if (!out.length) out.push({ type: "perk", k: "heal", rar: 0, cat: "def", title: L("Передышка", "Breather"), tag: L("ГЕРОЙ", "HERO"), desc: L("Восстанавливает 40% здоровья", "Restores 40% health") });
  return out.slice(0, max);
}
function takeMod(c) { const p = GS.player; p.mods = p.mods || []; while (p.mods.length <= c.row) p.mods.push([]); p.mods[c.row] = (p.mods[c.row] || []).concat(c.k); recalc(); }

// ================================================================ экран сборки (пауза)
function drawBuild(x, y, w) {
  const p = GS.player, line = (a, b, col = "#dbe9fa") => { txt(a, x, y, 14, "#9db2cf", "left"); txt(b, x + w, y, 14, col, "right"); y += 21; }, pc = (v) => Math.round(v * 100) + "%";
  txt(L("Сборка", "Build"), x, y, 22, "#7df0ff", "left", TITLE); y += 28;
  line(L("Урон", "Damage"), "×" + (p.dmgMult * momentMul()).toFixed(2)); line(L("Крит", "Crit"), pc(p.crit) + " ×" + p.critMul.toFixed(1)); line(L("Способности / оружие", "Abilities / weapon"), "×" + p.abMul.toFixed(2) + " / ×" + p.wepMul.toFixed(2)); line(L("Реакции", "Reactions"), "×" + p.rxPow.toFixed(2)); line(L("Перезарядка", "Cooldowns"), pc(p.cdr)); line(L("Получаемый урон", "Damage taken"), pc((1 - p.armor) * takenMul())); if (p.dodge) line(L("Уклонение", "Evasion"), pc(p.dodge)); if (p.pen) line(L("Пробой", "Penetration"), pc(p.pen)); line(L("Рывок", "Dash"), p.dashMax + " × " + p.dashRe.toFixed(1) + L(" с", " s"));
  for (const k of pactsTaken()) { perkIcon(ctx, k, x + 10, y + 2, 9, CAT.pact[2]); txt(L(PACTS[k][0], PACTS[k][1]) + ": " + L(PACTS[k][4], PACTS[k][5]), x + 26, y + 2, 12, "#ff9ab0", "left"); y += 22; }
  const fams = [...new Set(GS.abilities.map((a) => a.fam))], rx = []; for (let i = 0; i < fams.length; i++) for (let j = i + 1; j < fams.length; j++) { const n = rxName(fams[i], fams[j]); if (n) rx.push([fams[i], fams[j], n]); }
  for (const r of rx.slice(0, 4)) { famIcon(r[0], x + 10, y + 4, 8); famIcon(r[1], x + 30, y + 4, 8); txt(r[2], x + 48, y + 4, 13, "#ffe6a8", "left"); y += 22; }
}
// касание рывком: заморозка и отражение снарядов
function dashTouch(R) {
  const p = GS.player; if (hasItem("wintersole")) for (const e of near(p, R)) if (!e.boss && !(e.frozen > GS.time) && e.role !== "totem") { e.frozen = GS.time + 1.3; e.stun = Math.max(e.stun, 1.3); }
  if (hasItem("aegis")) for (const q of GS.projs) if (!q.friendly && dist2(q, { x: p.x, y: p.y - 20 }) < (R + 16) ** 2) { q.friendly = true; q.vx *= -1.5; q.vy *= -1.5; q.dmg = (18 + p.lvl * 2) * p.dmgMult; q.col = [140, 210, 255]; q.life = 1.4; q.rx = true; q.hit = new Set(); addUlt(1); }
}
