"""Cây và đá của sân bàn cờ (src/assets/art/board/canh.webp + canh.json), mỗi loại sân một bộ hợp với tranh nền của nó.
Cắt thẳng từ sáu dải tranh nền (src/assets/art/strips/), tách nền bằng tools/tach-nen.swift (Vision của macOS); khóm trúc vẽ bằng code vì trúc trong tranh nhạt như sương.
Chạy: python3 tools/cat-canh.py <thư mục tạm>   (cần macOS 14 trở lên, Pillow, numpy)
canh.json: PU = số điểm ảnh cho một đơn vị sân; <sân>.<rung|nui> = các hình [x, y, rộng, cao], chân hình ở mép dưới, trục ở giữa."""
import json, math, os, random, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"
STRIP, OUT, PU, Z = ROOT + "src/assets/art/strips/vung-%s.webp", ROOT + "src/assets/art/board/", 2.6, 5
# tên: dải, vùng cắt (điểm ảnh gốc), độ cong sáng tối trước khi tách, vùng giữ lại (tính từ góc vùng cắt), cách tách riêng (xanh, tim: khoá màu trời lọt giữa cành · khoanh: chỉ theo vùng khoanh, vì Vision không nhận ra)
CUT = {
    "tung": ("vach-hau", (575, 70, 904, 276), 1, [(0, 0), (172, 0), (172, 62), (204, 118), (218, 132), (229, 142), (232, 168), (226, 190), (222, 206), (0, 206)], "xanh"),
    "reu-tung": ("lang-coc", (160, 104, 330, 290), 0.5, None, "tim"),
    "reu": ("lang-coc", (675, 182, 822, 290), 0.5, None, None),
    "cuoi": ("khe-da", (635, 228, 768, 292), 1, [(20, 0), (104, 0), (117, 42), (110, 55), (62, 57), (44, 60), (12, 58), (20, 40)], None),
    "tang": ("khe-da", (755, 205, 880, 292), 1, [(12, 46), (50, 36), (60, 0), (125, 0), (125, 62), (84, 76), (30, 78), (12, 70)], None),
    "cot": ("khe-da", (185, 66, 335, 274), 0.6, [(62, 10), (70, 5), (78, 8), (86, 20), (90, 40), (94, 62), (96, 85), (101, 110), (110, 128), (122, 150), (133, 172), (138, 198), (100, 204), (60, 204), (42, 196), (28, 186), (30, 165), (28, 140), (29, 105), (34, 88), (40, 72), (41, 46), (44, 27), (52, 19), (60, 17)], "khoanh"),
    "vach": ("vach-hau", (780, 110, 904, 276), 1, [(26, 0), (90, 0), (92, 100), (66, 106), (48, 104), (36, 110), (25, 106), (23, 52)], None),
    "to": ("dinh-nui", (620, 40, 880, 252), 1, [(0, 62), (112, 62), (121, 70), (119, 82), (101, 91), (102, 128), (109, 150), (117, 184), (0, 212)], None),
    "bui": ("dinh-nui", (5, 190, 125, 280), 1.2, [(0, 40), (34, 14), (52, 24), (125, 0), (125, 74), (0, 82)], None),
}


def crop(name):
    strip, box, bend, _, _ = CUT[name]; x = np.asarray(Image.open(STRIP % strip).convert("RGB").crop(box), float) / 255
    if bend == 1: return x
    lo, hi = np.percentile(x, 1), np.percentile(x, 99); return np.clip((x - lo) / (hi - lo), 0, 1) ** bend


def ramp(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def cut(name, tmp):
    """Hình đã tách nền, cỡ gốc phóng `Z` lần"""
    _, _, _, keep, key = CUT[name]; img = Image.open(f"{tmp}/{name}.png").convert("RGB"); mask = Image.new("L", img.size, 255) if key == "khoanh" else Image.open(f"{tmp}/{name}-m.png").convert("L").filter(ImageFilter.MinFilter(5))
    c, a = np.asarray(img, float) / 255, np.asarray(mask, float) / 255
    if keep: m = Image.new("L", img.size, 0); ImageDraw.Draw(m).polygon([(x * Z, y * Z) for x, y in keep], fill=255); a = a * np.asarray(m.filter(ImageFilter.GaussianBlur(3)), float) / 255
    r, g, b = c[..., 0], c[..., 1], c[..., 2]; light = c.max(-1)
    if key == "xanh": a = a * (1 - ramp(b - r, -0.005, 0.035) * ramp(light, 0.5, 0.62) * (np.arange(a.shape[0]) < 150 * Z)[:, None])  # mảng trời giữa tán, chừa phần gốc đá
    if key == "tim": a = a * (1 - ramp(light, 0.58, 0.72) * ramp(b - g, -0.02, 0.02) * (np.arange(a.shape[0]) < 100 * Z)[:, None])
    return np.dstack([c, a])


def pine(tmp):
    """Khóm tùng và cây lá vàng ở sân ven trại: nền là sương be nên tách theo độ lệch màu"""
    img = Image.open(STRIP % "ven-trai").convert("RGB").crop((72, 82, 220, 190)); img = img.resize((img.width * Z, img.height * Z), Image.LANCZOS); c = np.asarray(img, float) / 255
    mist = np.asarray(img.filter(ImageFilter.GaussianBlur(1)), float) / 255; bg = np.array([0.93, 0.85, 0.74]); far = np.abs(mist - bg).max(-1); h, w = far.shape
    a = ramp(far, 0.14, 0.3); body = np.asarray(Image.fromarray((a * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(9)), float) / 255; right = ramp(np.arange(w) / Z, 34, 44)[None, :]; a = np.maximum(a, ramp(body, 0.3, 0.46) * right); m = Image.new("L", img.size, 0); ImageDraw.Draw(m).polygon([(x * Z, y * Z) for x, y in [(18, 34), (36, 0), (64, 0), (92, 18), (120, 46), (144, 74), (146, 100), (60, 104), (22, 98), (10, 76)]], fill=255)
    a = a * np.asarray(m.filter(ImageFilter.GaussianBlur(12)), float) / 255; c = np.clip((c - 0.2) / 0.72, 0, 1) ** 1.7
    return np.dstack([c, a])


def bamboo(seed):
    """Một khóm trúc: thân đốt, lá rủ thành chùm, viền mực"""
    rnd, k = random.Random(seed), PU * 4; W, H = 96, 80; im = Image.new("RGBA", (round(W * k), round(H * k)), (150, 160, 110, 0)); d = ImageDraw.Draw(im); ink = (44, 52, 30, 255); sprays = []
    stems = sorted([(rnd.uniform(-24, 24), rnd.uniform(38, 58), rnd.uniform(-0.1, 0.1), rnd.uniform(1.5, 2.1), rnd.uniform(-3, 0)) for _ in range(6)], key=lambda s: s[4])
    for n, (x0, tall, lean, half, dy) in enumerate(stems):
        base = H - 1 + dy; pt = lambda t: (W / 2 + x0 + lean * tall * t * (0.6 + 0.4 * t), base - tall * t); dim = 0.78 + 0.22 * n / 5; green = tuple(round(v * dim) for v in (146, 156, 112)); shade = tuple(round(v * dim) for v in (100, 114, 78))
        knots = [0]
        while knots[-1] < 1: knots.append(min(1, knots[-1] + rnd.uniform(0.13, 0.17)))
        for a, b in zip(knots, knots[1:]):
            (x1, y1), (x2, y2) = pt(a), pt(b); w1, w2 = half * (1 - 0.45 * a), half * (1 - 0.45 * b); y1 -= 0.35; quad = [(x1 - w1, y1), (x1 + w1, y1), (x2 + w2, y2), (x2 - w2, y2)]
            d.polygon([(x * k, y * k) for x, y in quad], fill=green + (255,)); d.polygon([(x * k, y * k) for x, y in [(x1 + w1 * 0.1, y1), (x1 + w1, y1), (x2 + w2, y2), (x2 + w2 * 0.1, y2)]], fill=shade + (255,))
            for p, q in ((0, 3), (1, 2)): d.line([(quad[p][0] * k, quad[p][1] * k), (quad[q][0] * k, quad[q][1] * k)], fill=ink, width=round(0.45 * k))
            d.line([((x2 - w2 * 1.25) * k, y2 * k), ((x2 + w2 * 1.25) * k, y2 * k)], fill=ink, width=round(0.6 * k))
            if b > 0.42 and b < 1: sprays.append((x2, y2, rnd.choice((-1, 1)), dim))
        sprays.append((*pt(1), rnd.choice((-1, 1)), dim))
    for x, y, side, dim in sprays:
        tx, ty = x + side * rnd.uniform(4, 9), y - rnd.uniform(1, 5); d.line([(x * k, y * k), (tx * k, ty * k)], fill=ink, width=round(0.5 * k))
        for i in range(rnd.randint(4, 6)):
            ang = math.pi / 2 - side * rnd.uniform(-0.5, 1.35); l, w = rnd.uniform(7, 11.5), rnd.uniform(0.9, 1.4); ux, uy = math.cos(ang), math.sin(ang); mid = (tx + ux * l * 0.4, ty + uy * l * 0.4)
            leaf = [(tx, ty), (mid[0] - uy * w, mid[1] + ux * w), (tx + ux * l, ty + uy * l), (mid[0] + uy * w, mid[1] - ux * w)]; tone = rnd.choice(((112, 128, 82), (136, 148, 98), (88, 106, 68), (158, 162, 108)))
            d.polygon([(a * k, b * k) for a, b in leaf], fill=tuple(round(v * dim) for v in tone) + (255,)); d.line([(a * k, b * k) for a, b in leaf + leaf[:1]], fill=ink[:3] + (190,), width=round(0.28 * k))
    x = np.asarray(im, float) / 255; x[..., :3] *= 0.9 + 0.2 * np.linspace(1, 0, x.shape[0])[:, None, None]; return x  # ngọn sáng hơn gốc


def grade(p, bright=1.0, warm=0.0, sat=1.0, gamma=1.0, tint=None, much=0.0):
    c, a = p[..., :3] ** gamma, p[..., 3:]; grey = (c * [0.3, 0.59, 0.11]).sum(-1, keepdims=True); c = grey + (c - grey) * sat; c = c * bright * np.array([1 + warm, 1, 1 - warm])
    if tint: c = c * (1 - much) + grey ** 0.9 * np.array(tint) / 255 * 1.5 * much
    return np.dstack([np.clip(c, 0, 1), a])


def foot(y):
    """Chân tan dần vào đất, hai góc dưới bo tròn cho khỏi lộ vết cắt"""
    h, w = y.shape[:2]; n = max(2, round(h * 0.07)); y[-n:, :, 3] *= np.linspace(1, 0.12, n)[:, None]
    n = max(2, round(h * 0.24)); t = np.linspace(0, 1, n)[:, None]; u = np.abs(np.arange(w) - (w - 1) / 2)[None, :] / (w / 2); y[-n:, :, 3] *= 1 - ramp(u - (1.02 - 0.2 * t ** 2), -0.05, 0.05)


def fit(p, w, h, flip=False):
    """Cắt sát, thu về vừa khung w × h (đơn vị sân), chân tan dần vào đất"""
    im = Image.fromarray((np.clip(p, 0, 1) * 255).astype("uint8")); box = im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox(); im = im.crop(box); k = min(w * PU / im.width, h * PU / im.height)
    x = np.asarray(im, float) / 255; x[..., :3] *= x[..., 3:]; size = (max(1, round(im.width * k)), max(1, round(im.height * k))); y = np.dstack([np.asarray(Image.fromarray(x[..., i].astype("float32"), "F").resize(size, Image.LANCZOS)) for i in range(4)])
    y = np.clip(y, 0, 1); y[..., :3] = np.where(y[..., 3:] > 0.004, y[..., :3] / np.maximum(y[..., 3:], 0.004), 0); foot(y)
    return (y[:, ::-1] if flip else y), size


def stack(w, h, *parts):
    """Ghép nhiều hình đã `fit` vào một khung: (hình, lệch ngang, lệch lên) theo đơn vị sân, vẽ lần lượt"""
    W, H = round(w * PU), round(h * PU); o = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for (p, (pw, ph)), dx, dy in parts: s = Image.fromarray((np.clip(p, 0, 1) * 255).astype("uint8")); t = Image.new("RGBA", (W, H), (0, 0, 0, 0)); t.paste(s, (round(W / 2 + dx * PU - pw / 2), round(H - dy * PU - ph))); o = Image.alpha_composite(o, t)
    return np.asarray(o, float) / 255, (W, H)


def main(tmp):
    os.makedirs(tmp, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    for name in CUT: x = Image.fromarray((crop(name) * 255).astype("uint8")); x.resize((x.width * Z, x.height * Z), Image.LANCZOS).save(f"{tmp}/{name}.png")
    subprocess.run(["swift", ROOT + "tools/tach-nen.swift", *[f"{tmp}/{n}.png" for n, c in CUT.items() if c[4] != "khoanh"]], check=True)
    P = {n: cut(n, tmp) for n in CUT}; g = grade; day = g(P["reu-tung"], 1.02, 0.05, 1.5, 1.05, (132, 142, 92), 0.42); moss = g(P["reu"], 1.0, 0.04, 1.35, 1.0, (140, 146, 96), 0.4)
    cave = lambda b, w, h, flip=False: fit(g(P["cot"], b, 0.0, 0.8, 1.1), w, h, flip)
    grove = lambda near, far, side: stack(74, 60, (far, side * 17, 11), (near, -side * 5, 0))  # rừng: một cây trước, một cây nhỏ lùi phía sau
    tung = lambda b=1.0, sat=1.0, w=62, flip=False, gamma=1.0: fit(g(P["tung"], b, 0.0, sat, gamma), w, w * 0.84, flip); reu = lambda p, w=50, flip=False: fit(p, w, w * 1.08, flip); dusk = g(P["reu-tung"], 0.72, 0.0, 1.15, 1.1)
    SET = {
        "co": {"rung": [fit(pine(tmp), 70, 52), grove(tung(1.06, 1.25, 60), reu(day, 36, True), 1), grove(reu(day), tung(1.06, 1.25, 42), 1)], "nui": [fit(moss, 56, 34), fit(g(P["cuoi"], 0.9, 0.0, 0.9, 1.1, (150, 148, 110), 0.3), 58, 32)]},
        "truc": {"rung": [fit(bamboo(s), 68, 60) for s in (3, 8, 21)], "nui": [fit(g(P["cuoi"], 0.95, 0.03, 0.95, 1.1), 58, 32), fit(g(P["tang"], 1.15, 0.07, 0.9), 56, 32)]},
        "nui": {"rung": [grove(tung(1.04, 0.72), tung(0.96, 0.66, 40, True), 1), stack(74, 56, (tung(0.96, 0.66, 38), -16, 14), (tung(1.0, 0.7, 54, True), 6, 3), (fit(g(P["bui"], 1.05, 0.0, 0.85), 36, 21), -14, 0))], "nui": [stack(60, 50, (fit(g(P["to"], 0.95, 0.02, 0.9, 1.1), 46, 50), -4, 0), (fit(g(P["bui"], 1.0, 0.0, 0.8), 26, 15), 15, 0)), fit(g(P["cuoi"], 0.92, -0.02, 0.7, 1.1), 58, 32)]},
        "vach": {"rung": [grove(tung(), reu(day, 35), 1), grove(reu(day, 50, True), tung(0.94, 1.0, 42, True), -1), grove(tung(1.0, 1.0, 58, True), tung(0.92, 0.95, 38), -1)], "nui": [stack(60, 46, (fit(P["vach"], 42, 43), -7, 3), (fit(g(P["cuoi"], 0.86, 0.04, 0.95, 1.1), 44, 22), 7, 0)), fit(g(P["cuoi"], 0.9, 0.05, 0.95, 1.1), 58, 32)]},
        "hoang": {"rung": [grove(reu(dusk), tung(0.6, 0.85, 42, False, 1.1), 1), grove(tung(0.66, 0.85, 60, False, 1.1), reu(dusk, 35, True), 1), grove(reu(dusk, 48, True), reu(dusk, 34), -1)], "nui": [fit(g(P["reu"], 0.74, 0.0, 1.2, 1.1), 56, 34), fit(g(P["tang"], 0.82, 0.02, 0.8), 56, 32)]},
        "hang": {"rung": [stack(72, 60, (cave(0.74, 24, 44, True), 18, 9), (cave(0.7, 20, 36), -23, 8), (cave(0.92, 34, 58), -4, 1), (cave(1.0, 17, 27, True), 14, 0)), stack(72, 58, (cave(0.72, 25, 46), -17, 9), (cave(0.9, 32, 54, True), 6, 2), (cave(1.0, 19, 31), -12, 0), (cave(0.95, 14, 22, True), 25, 1))], "nui": [fit(P["tang"], 58, 34), fit(g(P["cuoi"], 0.78, -0.02, 0.6, 1.15), 58, 32)]},
    }
    flat = [(s, land, i, p, size) for s, lands in SET.items() for land, ps in lands.items() for i, (p, size) in enumerate(ps)]; meta = {"PU": PU, **{s: {l: [None] * len(v) for l, v in lands.items()} for s, lands in SET.items()}}
    W, x, y, tall = 1024, 0, 0, 0; spots = []
    for s, land, i, p, (w, h) in sorted(flat, key=lambda q: -q[4][1]):
        if x + w > W: x, y, tall = 0, y + tall + 2, 0
        spots.append((x, y, p)); meta[s][land][i] = [x, y, w, h]; x += w + 2; tall = max(tall, h)
    sheet = Image.new("RGBA", (W, y + tall), (0, 0, 0, 0))
    for x, y, p in spots: sheet.paste(Image.fromarray((np.clip(p, 0, 1) * 255).astype("uint8")), (x, y))
    sheet.save(OUT + "canh.webp", quality=86, alpha_quality=90, method=6); json.dump(meta, open(OUT + "canh.json", "w"), separators=(",", ":")); print("canh.webp", sheet.size, os.path.getsize(OUT + "canh.webp") // 1024, "KB,", len(flat), "hình")


if __name__ == "__main__": main(sys.argv[1])
