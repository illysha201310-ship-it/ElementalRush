# Сборки «Стихий» для игровых порталов: index.html в корне архива + рекламный SDK площадки.
# Запуск: python build_portals.py  → папка portals/ (zip под каждую площадку + распакованная копия для проверки).
import io, os, re, shutil, zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "portals")
SDK = {
    "yandex": '<script src="/sdk.js"></script>',
    "crazygames": '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>',
    "poki": '<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>',
    "gamedistribution": '<script>window.GD_OPTIONS = { gameId: "ВСТАВЬ_GAME_ID_ИЗ_КАБИНЕТА_GAMEDISTRIBUTION", onEvent: function (e) {} };</script>\n'
                        '<script src="https://html5.api.gamedistribution.com/main.min.js"></script>',
    "itch": "",   # itch.io: без рекламы (там доход — «плати сколько хочешь» и донаты)
}
FILES = ["icon.png", "icon-192.png", "icon-512.png"] + ["js/" + f for f in sorted(os.listdir(os.path.join(ROOT, "js"))) if f.endswith(".js")]

src = io.open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
# на порталах манифест PWA не нужен
base = re.sub(r'<link rel="manifest"[^>]*>\s*', "", src)
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT)
for p, tag in SDK.items():
    plat = "none" if p == "itch" else p
    html = base.replace("<title>", f'<script>window.__PLATFORM__ = "{plat}";</script>\n{tag}\n<title>' if tag else f'<script>window.__PLATFORM__ = "{plat}";</script>\n<title>', 1)
    d = os.path.join(OUT, p)
    os.makedirs(os.path.join(d, "js"))
    io.open(os.path.join(d, "index.html"), "w", encoding="utf-8", newline="\n").write(html)
    for f in FILES: shutil.copy(os.path.join(ROOT, f), os.path.join(d, f))
    zp = os.path.join(OUT, f"ElementalRush_{p}.zip")
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
        z.write(os.path.join(d, "index.html"), "index.html")
        for f in FILES: z.write(os.path.join(d, f), f)
    print(p, os.path.getsize(zp) // 1024, "KB")
