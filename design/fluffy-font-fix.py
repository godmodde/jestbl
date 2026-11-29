# Чистка пушистого шрифта заказчика (Fluffy Pink Caps, fluffy-fonts.zip): дырки в меху и рваные места по краю (заказчик 2026-11-29).
# Буквы шрифта — PNG внутри файла (sbix 440 и 160, CBDT, SVG). При вырезании фона из JPEG в мех попали прозрачные дырки
# (вверху «Д») и узкие щели у края (справа у «Д», «Б», «К», «С», «Ч»). Закрываем их, не трогая естественные просветы букв и кончики ворса:
#  1) дырка — замкнутое прозрачное пятно меньше 0,19 % площади буквы (самый маленький настоящий просвет — у «А», 0,26 %);
#  2) щель — прозрачный пиксель внутри сглаженного силуэта (размытие 1,8 % высоты, порог 0,62): узкие разрывы в силуэт входят, кромка ворса — нет;
#     у самой кромки щели добирает морфологическое замыкание (круг 1,2 % высоты) — только там, где силуэт плотнее 0,4;
#  3) полупрозрачные места в глубине буквы — непрозрачными;
#  4) кайма 2 px вокруг заплаток: в эти пиксели при вырезании подмешался тёмный фон — без них вокруг заплатки остаётся серое кольцо.
# Цвет заливки — средний цвет соседнего меха плюс рисунок ворса, взятый со сдвигом по вертикали, чтобы заплатка не была гладкой.
# Запуск: python3 design/fluffy-font-fix.py <исходный .ttf> <папка вывода> [папка для листа проверки]
import base64, io, re, sys
from pathlib import Path

import numpy as np
from PIL import Image
from fontTools.ttLib import TTFont
from scipy import ndimage as ndi

HOLE_MAX = 0.0019   # доля площади: меньше — дырка, больше — просвет буквы
SIGMA = 0.018       # размытие силуэта, доля высоты буквы
BODY = 0.62         # порог силуэта
CORE = 0.85         # глубина буквы: здесь мех всегда непрозрачный
CLOSE = 0.012       # радиус замыкания для щелей у кромки, доля высоты
SLIT_MIN = 0.0003   # щель у кромки — связный кусок не меньше этой доли площади


def fix(png: bytes, mark=None):
    img = Image.open(io.BytesIO(png)).convert("RGBA")
    px = np.asarray(img).astype(np.float32)
    rgb, a = px[..., :3], px[..., 3] / 255
    H, W = a.shape
    solid = a >= 0.5

    # 1) дырки: замкнутые прозрачные пятна (не касаются края картинки), маленькие
    lab, n = ndi.label(~solid)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    sizes = ndi.sum(np.ones_like(a), lab, index=np.arange(1, n + 1))
    holes = np.zeros_like(solid)
    counters = np.zeros_like(solid)
    for i, s in enumerate(sizes, start=1):
        if i in edge:
            continue
        (holes if s < HOLE_MAX * H * W else counters)[lab == i] = True

    # 2) щели: внутри сглаженного силуэта, но прозрачно; просветы букв защищены
    # за краем картинки — пусто (по умолчанию размытие отражает букву, и кромка у края заливалась прямой линией)
    blur = ndi.gaussian_filter(solid.astype(np.float32), SIGMA * H, mode="constant")
    r = max(1, round(CLOSE * H))
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    closed = ndi.binary_closing(np.pad(solid, r + 1), structure=(xx * xx + yy * yy) <= r * r)[r + 1:-r - 1, r + 1:-r - 1]
    # замыкание у кромки берём только связными кусками заметного размера — это щели; зазоры между волосками (1–3 px) не трогаем
    gaps = closed & (blur > 0.4) & ~solid & ~counters & ~holes
    glab, gn = ndi.label(gaps)
    if gn:
        gsz = ndi.sum(np.ones_like(a), glab, index=np.arange(1, gn + 1))
        gaps = np.isin(glab, np.flatnonzero(gsz >= SLIT_MIN * H * W) + 1)
    closed = gaps
    tears = ((blur > BODY) & ~solid & ~counters & ~holes) | gaps
    # 3) глубина буквы
    core = (blur > CORE) & ~counters

    fill = holes | tears | (core & (a < 1))
    if not fill.any():
        return png, 0

    # средний цвет соседнего меха, на двух масштабах — для больших дыр. Только плотный мех: полупрозрачные пиксели
    # у краёв дыр и щелей затемнены фоном и тянули заплатку в серое
    dense = (a >= 0.9).astype(np.float32)
    def est(sigma):
        w = ndi.gaussian_filter(dense, sigma, mode="constant")
        c = np.stack([ndi.gaussian_filter(rgb[..., k] * dense, sigma, mode="constant") for k in range(3)], -1)
        return c / np.maximum(w, 1e-4)[..., None], w
    e1, w1 = est(0.012 * H)
    e2, _ = est(0.04 * H)
    smooth = np.where((w1 > 0.15)[..., None], e1, e2)
    # рисунок ворса: отклонение пикселя от среднего, взятое у плотного соседа выше или ниже
    detail = (rgb - smooth) * (a >= 0.9)[..., None]
    dy = max(2, int(0.04 * H))
    up = np.roll(detail, dy, axis=0)
    down = np.roll(detail, -dy, axis=0)
    ok_up = np.roll(a >= 0.9, dy, axis=0)
    tex = np.where(ok_up[..., None], up, down) * 0.8
    patch = np.clip(smooth + tex, 0, 255)

    # щель внутри замкнутого силуэта — плотная; по сглаженному силуэту у кромки — мягкий переход
    target = np.where(tears, np.maximum(closed.astype(np.float32), np.clip((blur - 0.4) / 0.25, 0, 1)), 1.0)
    na = np.where(fill, np.maximum(a, target), a)
    k = np.where(fill, (na - a) / np.maximum(na, 1e-4), 0)
    k = np.where(holes | tears, 1.0, k)  # в дырах и щелях свой цвет пикселя — это фон, заменяем целиком
    # кайма: соседние с заплаткой плотные пиксели темнее соседнего меха — подмешиваем заплатку
    patched = (holes | tears) & (na > 0.3)
    # только внутри силуэта: там кайма становится плотной; у внешней кромки светлый полупрозрачный пиксель дал бы серую точку
    # кайма внутри силуэта становится плотной (иначе полупрозрачные пиксели бывшего края дыры просвечивают точками),
    # тёмные из них ещё и перекрашиваются; у внешней кромки кайму не трогаем — там это кончики ворса
    near = ndi.binary_dilation(holes & patched, iterations=2) | (ndi.binary_dilation(tears & patched, iterations=2) & (blur > 0.7))
    ring = near & ~patched & (a > 0.05) & (blur > 0.5)
    darker = (smooth.mean(-1) - rgb.mean(-1)) > 12
    na = np.where(ring, 1.0, na)
    k = np.where(ring & darker, np.maximum(k, 0.85), np.where(ring, np.maximum(k, (1 - a) * (a < 0.5)), k))[..., None]  # доля заплатки в цвете
    nrgb = rgb * (1 - k) + patch * k
    out = np.dstack([nrgb, na * 255]).round().clip(0, 255).astype(np.uint8)
    res = Image.fromarray(out, "RGBA")
    if mark is not None:
        m = np.asarray(res).copy()
        m[fill & (na - a > 0.3)] = [24, 192, 96, 255]
        mark.append(Image.fromarray(m, "RGBA"))
    buf = io.BytesIO()
    res.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(buf, "PNG", optimize=True)
    return buf.getvalue(), int((fill & (na - a > 0.3)).sum())


def main():
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    sheet = Path(sys.argv[3]) if len(sys.argv) > 3 else None
    f = TTFont(src)
    order = [f.getBestCmap().get(cp) for cp in [0x401, *range(0x410, 0x430)]]
    marks, report = [], {}
    for ppem, strike in f["sbix"].strikes.items():
        for name, g in strike.glyphs.items():
            if g.graphicType == "png " and g.imageData:
                m = [] if (sheet and ppem == max(f["sbix"].strikes) and name in order) else None
                g.imageData, n = fix(g.imageData, m)
                if m:
                    marks.append((order.index(name), m[0] if m else None))
                if ppem == max(f["sbix"].strikes):
                    report[name] = n
    for strike in f["CBDT"].strikeData:
        for name, g in strike.items():
            g.ensureDecompiled()
            g.imageData, _ = fix(g.imageData)
    for i, doc in enumerate(f["SVG "].docList):
        data = doc.data
        def sub(mo):
            return "data:image/png;base64," + base64.b64encode(fix(base64.b64decode(mo.group(1)))[0]).decode()
        doc.data = re.sub(r"data:image/png;base64,([A-Za-z0-9+/=]+)", sub, data)
    out.mkdir(parents=True, exist_ok=True)
    stem = src.stem
    f.save(out / f"{stem}.ttf")
    f.flavor = "woff2"
    f.save(out / f"{stem}.woff2")
    print("закрыто пикселей (sbix 440):", {k: v for k, v in report.items() if v})
    if sheet and marks:
        marks = [m for _, m in sorted(marks, key=lambda t: t[0]) if m is not None]
        cell = 240
        cols = 9
        rows = -(-len(marks) // cols)
        canvas = Image.new("RGBA", (cols * cell, rows * cell), (29, 28, 38, 255))
        for i, m in enumerate(marks):
            m.thumbnail((cell - 8, cell - 8))
            canvas.alpha_composite(m, ((i % cols) * cell + (cell - m.width) // 2, (i // cols) * cell + (cell - m.height) // 2))
        canvas.save(sheet / "fix-sheet.png")


if __name__ == "__main__":
    main()
