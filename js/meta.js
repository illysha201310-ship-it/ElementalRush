// Мета-прогресс: «Искры» за забег → постоянные улучшения между забегами (экран «Улучшения»).
"use strict";
// id: [иконка, имя ru, имя en, описание ru, описание en, цены по уровням]
const META_UPS = {
  hp:     ["♥", "Крепкое сердце", "Sturdy Heart", "+6 к здоровью", "+6 max health", [20, 35, 55, 80, 110]],
  dmg:    ["✦", "Искра силы", "Spark of Power", "+4% урона всему", "+4% damage to everything", [25, 45, 70, 100, 140]],
  speed:  ["➶", "Быстрый шаг", "Swift Step", "+3% скорости бега", "+3% move speed", [20, 40, 65, 95]],
  xp:     ["◆", "Жажда знаний", "Thirst for Lore", "+6% опыта", "+6% experience", [20, 35, 55, 80, 110]],
  reroll: ["↻", "Второй взгляд", "Second Look", "+1 переброс карточек за забег", "+1 card reroll per run", [40, 90]],
  spell:  ["★", "Дар стихий", "Gift of Elements", "старт со случайным простым заклинанием", "start with a random basic spell", [120]],
};
const META = {
  sparks() { return SAVE.get("sparks", 0); },
  levels() { return Object.assign({}, SAVE.get("meta", {})); },
  lvl(id) { return this.levels()[id] || 0; },
  cost(id) { const c = META_UPS[id][5], l = this.lvl(id); return l < c.length ? c[l] : null; },
  // бонусы для забега (снимок берётся в начале забега)
  bonus(lv = this.levels()) {
    return { hp: 6 * (lv.hp || 0), dmg: 1 + 0.04 * (lv.dmg || 0), speed: 1 + 0.03 * (lv.speed || 0), xp: 1 + 0.06 * (lv.xp || 0),
      rerolls: lv.reroll || 0, spell: (lv.spell || 0) > 0 };
  },
};
// Покупка улучшения. true — куплено.
function buyUpgrade(id) {
  const cost = META.cost(id), have = META.sparks();
  if (cost === null || have < cost) return false;
  const lv = META.levels(); lv[id] = (lv[id] || 0) + 1;
  SAVE.set("meta", lv); SAVE.set("sparks", have - cost);
  AUDIO.play("level");
  return true;
}
// Искры за забег: этаж, убийства, стражи, победа.
function runSparksTotal() {
  const f = (GS.floor ? GS.floor.fi : 0) + 1;
  return Math.floor((4 * f + Math.floor((GS.kills || 0) / 8) + 12 * (GS.bossKills || 0) + (GS.mode === "win" ? 30 : 0)) * curMode().sparks * (1 + (GS.heatPeak || 0) * 0.08));
}
// Начисляет только прирост с прошлого раза (после воскрешения и повторной смерти — доплата).
function awardSparks() {
  if (!GS.player) return 0;
  const total = runSparksTotal(), add = Math.max(0, total - (GS.sparksBase || 0));
  if (!add) return 0;
  GS.sparksBase = total;
  const gain = add * (GS.sparksDoubled ? 2 : 1);
  GS.runSparks = (GS.runSparks || 0) + gain;
  SAVE.set("sparks", META.sparks() + gain);
  return gain;
}
// Rewarded «x2 Искры»: один раз за забег.
function adDoubleSparks() {
  if (Ads.busy || GS.sparksDoubled || !GS.runSparks) return;
  Ads.rewarded("double_sparks").then((ok) => {
    if (!ok || GS.sparksDoubled) return;
    GS.sparksDoubled = true;
    SAVE.set("sparks", META.sparks() + GS.runSparks);
    GS.runSparks *= 2;
    AUDIO.play("level");
  });
}
function openUpgrades(back = "title") { GS.mode = "menu"; MENU.screen = "meta"; MENU.metaBack = back; }
function openElements() { GS.mode = "menu"; MENU.screen = "elements"; }
function drawUpgrades() {
  drawMenuBg();
  const cx = V.W / 2, portrait = V.H > V.W, ids = Object.keys(META_UPS);
  txt(L("Улучшения героя", "Hero Upgrades"), cx, 56, 42, "#7df0ff", "center", TITLE);
  txt(L("Искры: ", "Sparks: ") + META.sparks() + " ✦", cx, 100, 22, "#d6f4ff", "center");
  txt(L("Искры даются в конце каждого забега: за этаж, врагов и стражей", "Earn Sparks at the end of every run: floor, kills and guardians"), cx, 128, 14, "#9db2cf", "center");
  const cols = portrait ? 1 : 2, cw = portrait ? Math.min(V.W - 60, 560) : Math.min(520, (V.W - 100) / 2), ch = portrait ? 96 : 112, gap = 14;
  const x0 = cx - (cols * cw + (cols - 1) * gap) / 2, y0 = 150;
  const lv = META.levels(), have = META.sparks();
  ids.forEach((id, i) => {
    const U = META_UPS[id], l = lv[id] || 0, max = U[5].length, cost = l < max ? U[5][l] : null;
    const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap);
    panel(x, y, cw, ch, 0.86);
    perkIcon(ctx, id, x + 40, y + ch / 2, 25);
    txt(L(U[1], U[2]), x + 76, y + 26, 20, "#f4fbff", "left", TITLE);
    wrapText(L(U[3], U[4]), x + 76, y + 50, cw - 240, 14, "#bccde6", 1.25);
    for (let k = 0; k < max; k++) { ctx.fillStyle = k < l ? "#ffd060" : "rgba(255,255,255,0.18)"; ctx.beginPath(); ctx.arc(x + 82 + k * 18, y + ch - 22, 6, 0, 6.283); ctx.fill(); }
    if (cost === null) txt(L("МАКС.", "MAX"), x + cw - 80, y + ch / 2, 18, "#9fe0a0", "center");
    else button(x + cw - 150, y + ch / 2 - 26, 136, 52, cost + " ✦", () => buyUpgrade(id), { size: 20, col: have >= cost ? [0, 128, 176] : [36, 44, 66], tc: have >= cost ? "#f4fbff" : "#7f8dab" });
  });
  button(V.W - 270, V.H - 90, 240, 52, L("✦ Стихии", "✦ Elements"), () => openElements(), { size: 18, col: [112, 44, 150] });
  button(30, V.H - 90, 160, 52, L("Назад", "Back"), () => { MENU.screen = MENU.metaBack === "heroes" ? "heroes" : "title"; }, { size: 18 });
}
