// ================================================================ реклама (один слой для всех площадок)
// Платформа задаётся сборкой: window.__PLATFORM__ = "yandex" | "crazygames" | "poki" | "gamedistribution" | "none".
// Для локальной проверки: index.html?ads=mock — показывает тестовую «рекламу» прямо на странице.
// Игра зовёт только Ads.*: interstitial() между забегами/этажами, rewarded() за бонус, gameplayStart/Stop.
// Если SDK не загрузился (нет сети, блокировщик, локальный файл) — игра работает без рекламы и ничего не ломается.
const Ads = (() => {
  const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(""); } })();
  const platform = qs.get("ads") || qs.get("platform") || (typeof window !== "undefined" && window.__PLATFORM__) || "none";
  const fast = qs.has("adtest");      // ?ads=mock&adtest — без пауз между роликами, для проверки
  const MIN_GAP = fast ? 0 : 90 * 1000;      // не чаще одного межуровневого ролика в 90 с (площадки ещё и сами ограничивают)
  const FIRST_DELAY = fast ? 0 : 45 * 1000;  // в первые 45 с после запуска — без рекламы
  const t0 = Date.now();
  let lastAd = 0, sdk = null, busy = false, playing = false, loadingSent = false, lang = null;
  const log = (...a) => { try { console.log("[ads:" + platform + "]", ...a); } catch (e) {} };
  const A = {
    platform, busy: false, onPause: null, onResume: null, stats: { inter: 0, reward: 0 },
    ready: null,
    hasRewarded() { return platform !== "none" && !!(sdk || platform === "mock"); },
    lang() { return lang; },
    muted: false, onMute: null,
    // Хранилище сохранений: на CrazyGames — их Data-модуль (облако для вошедших игроков), иначе localStorage.
    store() { return (platform === "crazygames" && sdk && sdk.data) ? sdk.data : localStorage; },
  };
  const pause = () => { busy = A.busy = true; if (A.onPause) try { A.onPause(); } catch (e) {} };
  const resume = () => { busy = A.busy = false; if (A.onResume) try { A.onResume(); } catch (e) {} };
  const waitFor = (name, ms) => new Promise((res) => {
    const end = Date.now() + ms;
    (function chk() { if (window[name]) return res(window[name]); if (Date.now() > end) return res(null); setTimeout(chk, 50); })();
  });

  // ---------------------------------------------------------------- инициализация
  A.ready = (async () => {
    try {
      if (platform === "yandex") {
        const Y = await waitFor("YaGames", 8000); if (!Y) return log("SDK не найден");
        sdk = await Y.init();
        try { lang = sdk.environment.i18n.lang; } catch (e) {}
        try { sdk.on("game_api_pause", () => { if (!busy) pause(); }); sdk.on("game_api_resume", () => { if (busy) resume(); }); } catch (e) {}
      } else if (platform === "crazygames") {
        const C = await waitFor("CrazyGames", 8000); if (!C) return log("SDK не найден");
        await C.SDK.init(); sdk = C.SDK;
        try { const l = sdk.user && sdk.user.systemInfo && sdk.user.systemInfo.locale; if (l) lang = String(l).slice(0, 2); } catch (e) {}
        // Портал может выключить звук (настройка muteAudio) — она главнее звука в самой игре.
        try {
          A.muted = !!(sdk.game.settings && sdk.game.settings.muteAudio);
          sdk.game.addSettingsChangeListener((st) => { A.muted = !!(st && st.muteAudio); if (A.onMute) try { A.onMute(A.muted); } catch (e) {} });
        } catch (e) {}
      } else if (platform === "poki") {
        const P = await waitFor("PokiSDK", 8000); if (!P) return log("SDK не найден");
        await P.init(); sdk = P;
      } else if (platform === "gamedistribution") {
        const g = await waitFor("gdsdk", 8000); if (!g) return log("SDK не найден");
        sdk = g; try { g.preloadAd && g.preloadAd("rewarded").catch(() => {}); } catch (e) {}
      } else if (platform === "mock") { sdk = { mock: true }; }
      log("готово");
    } catch (e) { sdk = null; log("ошибка инициализации", e); }
  })();

  // ---------------------------------------------------------------- события игры
  A.loadingDone = () => {
    if (loadingSent) return; loadingSent = true;
    A.ready.then(() => {
      if (!sdk) return;
      try {
        if (platform === "yandex") sdk.features.LoadingAPI && sdk.features.LoadingAPI.ready();
        if (platform === "crazygames") sdk.game.loadingStop();
        if (platform === "poki") sdk.gameLoadingFinished();
      } catch (e) {}
    });
  };
  A.gameplayStart = () => {
    if (playing) return; playing = true;
    A.ready.then(() => { if (!sdk || !playing) return; try {
      if (platform === "yandex") sdk.features.GameplayAPI && sdk.features.GameplayAPI.start();
      if (platform === "crazygames") sdk.game.gameplayStart();
      if (platform === "poki") sdk.gameplayStart();
    } catch (e) {} });
  };
  A.gameplayStop = () => {
    if (!playing) return; playing = false;
    A.ready.then(() => { if (!sdk || playing) return; try {
      if (platform === "yandex") sdk.features.GameplayAPI && sdk.features.GameplayAPI.stop();
      if (platform === "crazygames") sdk.game.gameplayStop();
      if (platform === "poki") sdk.gameplayStop();
    } catch (e) {} });
  };
  // Следит за состоянием игры и сам шлёт start/stop (isPlaying — функция игры).
  A.watchGameplay = (isPlaying, ms = 500) => {
    setInterval(() => { let p = false; try { p = !!isPlaying(); } catch (e) {} if (busy) return; p ? A.gameplayStart() : A.gameplayStop(); }, ms);
  };

  // ---------------------------------------------------------------- тестовая реклама (локальная проверка)
  function mockAd(kind) {
    return new Promise((res) => {
      const el = document.createElement("div");
      el.id = "mockAd";
      el.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(10,8,20,.92);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 20px system-ui,sans-serif;gap:16px;text-align:center";
      let left = kind === "rewarded" ? 4 : 2;
      el.innerHTML = `<div style="font-size:14px;opacity:.6">ТЕСТОВАЯ РЕКЛАМА · ${kind === "rewarded" ? "REWARDED" : "INTERSTITIAL"}</div><div id="mockAdT">${left}</div>
        <button id="mockAdSkip" style="font:inherit;font-size:15px;padding:10px 18px;border-radius:10px;border:0;cursor:pointer">${kind === "rewarded" ? "Закрыть без награды" : "Закрыть"}</button>`;
      document.body.appendChild(el);
      const done = (ok) => { clearInterval(iv); el.remove(); res(ok); };
      const iv = setInterval(() => { left--; const t = el.querySelector("#mockAdT"); if (t) t.textContent = left > 0 ? left : "✓"; if (left <= 0) done(true); }, 1000);
      el.querySelector("#mockAdSkip").onclick = (e) => { e.stopPropagation(); done(kind !== "rewarded"); };
    });
  }

  // ---------------------------------------------------------------- межуровневая реклама
  A.interstitial = async (place = "") => {
    const now = Date.now();
    if (platform === "none" || busy) return false;
    if (now - t0 < FIRST_DELAY || now - lastAd < MIN_GAP) return false;
    await A.ready; if (!sdk) return false;
    const wasPlaying = playing; if (wasPlaying) A.gameplayStop();
    lastAd = now; log("interstitial", place);
    let shown = false;
    try {
      if (platform === "mock") { pause(); shown = await mockAd("interstitial"); }
      else if (platform === "yandex") shown = await new Promise((res) => sdk.adv.showFullscreenAdv({ callbacks: {
        onOpen: () => pause(), onClose: (was) => res(!!was), onError: () => res(false), onOffline: () => res(false) } }));
      else if (platform === "crazygames") shown = await new Promise((res) => sdk.ad.requestAd("midgame", {
        adStarted: () => pause(), adFinished: () => res(true), adError: () => res(false) }));
      else if (platform === "poki") shown = await sdk.commercialBreak(() => pause()).then(() => true, () => false);
      else if (platform === "gamedistribution") { pause(); shown = await sdk.showAd().then(() => true, () => false); }
    } catch (e) { log("ошибка", e); shown = false; }
    if (busy) resume();
    if (shown) A.stats.inter++;
    return shown;
  };

  // ---------------------------------------------------------------- реклама за награду. true — награду выдать
  A.rewarded = async (place = "") => {
    if (platform === "none" || busy) return false;
    await A.ready; if (!sdk) return false;
    const wasPlaying = playing; if (wasPlaying) A.gameplayStop();
    log("rewarded", place);
    let ok = false;
    try {
      if (platform === "mock") { pause(); ok = await mockAd("rewarded"); }
      else if (platform === "yandex") ok = await new Promise((res) => { let got = false; sdk.adv.showRewardedVideo({ callbacks: {
        onOpen: () => pause(), onRewarded: () => { got = true; }, onClose: () => res(got), onError: () => res(false) } }); });
      else if (platform === "crazygames") ok = await new Promise((res) => sdk.ad.requestAd("rewarded", {
        adStarted: () => pause(), adFinished: () => res(true), adError: () => res(false) }));
      else if (platform === "poki") ok = await sdk.rewardedBreak(() => pause()).then((s) => !!s, () => false);
      else if (platform === "gamedistribution") { pause(); ok = await sdk.showAd("rewarded").then(() => true, () => false); }
    } catch (e) { log("ошибка", e); ok = false; }
    if (busy) resume();
    lastAd = Date.now();   // после ролика за награду не показываем межуровневый сразу же
    if (ok) A.stats.reward++;
    return ok;
  };
  return A;
})();
if (typeof window !== "undefined") window.Ads = Ads;
