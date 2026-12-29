"""Cắt hai tờ HU-TO-5, HU-TO-6 (art-inbox, nền xanh lá) thành bộ phận rời của rồng, rắn, rết, hạc, chim: src/assets/art/fx/xuong.webp + xuong.json.
Game tự nối các bộ phận bằng bộ xương (src/art/skillSerpent.ts, skillBird.ts). Cần Pillow, numpy.
Mỗi bộ phận: [x, y, rộng, cao, khớp x, khớp y]; khớp là điểm nối vào mảnh cha (tính trong khung của bộ phận). Hàm, càng, râu, cẳng có thêm [dx, dy]: khớp đó lệch bao nhiêu so với khớp của mảnh cha."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = Path(__file__).resolve().parents[1]; OUT = R / "src/assets/art/fx"; ZOOM = 0.5
def key(name):
    """Tách nền xanh: điểm càng xanh lá thì càng trong, rồi trả lại màu thật cho phần mép"""
    a = np.asarray(Image.open(R / f"art-inbox/{name}.png").convert("RGB"), float) / 255
    al = 1 - np.clip((a[..., 1] - np.maximum(a[..., 0], a[..., 2])) / .97, 0, 1); al = np.clip((al - .06) / .88, 0, 1)
    rgb = np.clip((a - (1 - al[..., None]) * np.array([0, 1, 0])) / np.maximum(al, .08)[..., None], 0, 1); rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
    return np.dstack([rgb, al])
def poly(shape, pts, soft=0.0):
    m = Image.new("L", (shape[1], shape[0]), 0); ImageDraw.Draw(m).polygon([tuple(p) for p in pts], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(soft)) if soft else m, float) / 255
parts = {}
def put(name, px, box, joint, mask=None, off=None, zoom=ZOOM):
    x0, y0, x1, y1 = box; c = px[y0:y1, x0:x1].copy()
    if mask is not None: c[..., 3] *= mask[y0:y1, x0:x1]
    on = c[..., 3] > .03; ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]; a, b, d, e = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1; c = c[d:e, a:b]
    pre = c.copy(); pre[..., :3] *= pre[..., 3:]; im = [Image.fromarray(pre[..., i].astype("float32"), "F").resize((max(1, round((b - a) * zoom)), max(1, round((e - d) * zoom))), Image.LANCZOS) for i in range(4)]
    q = np.dstack([np.asarray(i) for i in im]); q[..., :3] /= np.maximum(q[..., 3:], .01); im = Image.fromarray((np.clip(q, 0, 1) * 255).round().astype("uint8"), "RGBA")
    parts[name] = (im, [round((joint[0] - x0 - a) * zoom, 1), round((joint[1] - y0 - d) * zoom, 1)] + ([round(v * zoom, 1) for v in off] if off else []))
def dai(px, ten, y, than, noi, dau, ham, khop, rem=()):
    """Con thân dài: `than` khung dải thân, `noi` chỗ cổ nối đầu, `dau` khung đầu, `ham` (vùng hàm dưới, phần hàm lấn vào dưới má) và khớp hàm"""
    H = px.shape[:2]; ramp = np.clip((np.arange(H[1]) - dau[0]) / (noi - dau[0]), 0, 1)[None, :] * np.ones(H); put(f"{ten}-than", px, than, (noi, y)); lo, wedge = ham
    core = poly(H, lo, 1.2); put(f"{ten}-dau", px, dau, (noi, y), ramp * (1 - core)); put(f"{ten}-ham", px, dau, khop, np.maximum(core, poly(H, wedge, 1.2)), (khop[0] - noi, khop[1] - y))
A = key("HU-TO-5"); g = lambda ox, oy, k, pts: [(ox + x / k, oy + y / k) for x, y in pts]
D = lambda *p: g(2140, 110, 2, p); S = lambda *p: g(2340, 690, 3, p); C = lambda *p: g(2260, 1070, 2.5, p)
dai(A, "rong", 392, (40, 200, 2196, 500), 2190, (2140, 120, 2700, 620), (D((588, 646), (650, 664), (706, 660), (762, 640), (800, 640), (850, 700), (966, 736), (980, 1010), (598, 1010), (598, 772), (560, 700)), D((588, 646), (735, 800), (600, 800), (470, 760), (480, 640))), D((600, 640))[0])
dai(A, "ran", 834, (40, 730, 2362, 940), 2350, (2296, 700, 2700, 1000), (S((216, 414), (310, 413), (440, 406), (520, 384), (566, 410), (640, 600), (800, 680), (800, 900), (580, 900), (236, 660), (150, 530), (150, 470)), S((216, 414), (150, 470), (150, 530), (240, 660), (60, 600), (0, 420), (60, 330))), S((222, 420))[0])
# rết nhìn từ trên xuống: càng và râu chỉ cắt bên trên, bên dưới game lật lại
HA = A.shape[:2]; cang = poly(HA, C((300, 262), (415, 200), (545, 200), (650, 300), (640, 318), (520, 320), (440, 345), (412, 372), (392, 340), (320, 300)), 1); rau = poly(HA, C((436, 384), (545, 362), (655, 332), (860, 212), (985, 84), (1020, 100), (900, 260), (560, 425), (452, 436)), 1)
lat = lambda m: m[np.clip(2 * 1263 - np.arange(HA[0]), 0, HA[0] - 1)]  # soi gương qua trục thân
lech = lambda p: (C(p)[0][0] - 2290, C(p)[0][1] - 1263)
put("ret-than", A, (40, 1095, 2300, 1435), (2290, 1263)); so = poly(HA, C((60, 300), (130, 285), (240, 262), (310, 284), (392, 322), (414, 366), (436, 384), (456, 430), (480, 436), (512, 470), (480, 487)), 0); put("ret-dau", A, (2282, 1160, 2480, 1370), (2290, 1263), np.maximum(so, lat(so)))
put("ret-cang", A, (2370, 1140, 2530, 1230), C((352, 304))[0], cang, lech((352, 304))); put("ret-rau", A, (2420, 1090, 2680, 1260), C((446, 408))[0], rau, lech((446, 408)))

# ── Tờ hai: hạc, chim, chân rồng (toạ độ đo trên hình rộng 1600) ──
B = key("HU-TO-6"); HB = B.shape[:2]; K = B.shape[1] / 1600; P = lambda *p: [(x * K, y * K) for x, y in p]; box = lambda *b: tuple(round(v * K) for v in b)
def xoa_canh(px, pts, r):
    """Cánh xếp vẽ sẵn trên mình chim: làm nhoè thành lông trơn, để lúc cánh thật dang ra không thành hai lớp"""
    m = poly(px.shape[:2], pts, 9)[..., None]; im = Image.fromarray((px[..., :3] * 255).astype("uint8")); soft = np.asarray(im.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(r)), float) / 255; fine = px[..., :3] - np.asarray(im.filter(ImageFilter.GaussianBlur(3)), float) / 255
    out = px.copy(); out[..., :3] = np.clip(px[..., :3] * (1 - m) + (soft + fine * .25) * m, 0, 1); return out
def duoi_thang(px, bx):
    """Cổ hạc hơi võng và loe ở gốc: dời từng cột cho trục cổ thành đường thẳng, bóp gốc cổ lại cho vừa vai"""
    x0, y0, x1, y1 = bx; c = px[y0:y1, x0:x1]; h, w = c.shape[:2]; rows = np.arange(h)[:, None]; al = c[..., 3]; mid = (al * rows).sum(0) / np.maximum(al.sum(0), 1e-6); co = np.polyfit(np.arange(w), mid, 5); mid = np.polyval(co, np.arange(w)); out = np.zeros_like(c); day = np.convolve((al > .5).sum(0), np.ones(15) / 15, "same"); day[:8] = day[8]; day[-8:] = day[-9]; vua = 92 + 74 * np.exp(-(np.arange(w) / 150) ** 2); bop = np.maximum(1, day / vua)
    for x in range(w):
        y = (np.arange(h) - h / 2) * bop[x] + mid[x]; a = np.clip(np.floor(y).astype(int), 0, h - 2); t = (y - a)[:, None]; out[:, x] = np.where((y < 0)[:, None] | (y > h - 1)[:, None], 0, c[a, x] * (1 - t) + c[a + 1, x] * t)
    return out, h / 2
put("hac-canh", B, box(80, 95, 852, 446), P((100, 170))[0], zoom=.42)
H = xoa_canh(B, P((1040, 215), (1150, 165), (1320, 158), (1375, 190), (1370, 250), (1310, 300), (1200, 326), (1060, 318), (1010, 300)), 13)
put("hac-minh", H, box(884, 116, 1526, 424), P((1300, 235))[0], zoom=.42)
co, cy = duoi_thang(B, box(138, 500, 530, 700)); cw = co.shape[1]; put("hac-co", co, (0, 0, cw, co.shape[0]), (cw - 24, cy), zoom=.42)
put("hac-dau", B, box(505, 530, 780, 645), P((519, 586))[0], np.clip((np.arange(HB[1]) / K - 505) / 14, 0, 1)[None, :] * np.ones(HB), zoom=.42)
put("hac-chan", B, box(864, 496, 1470, 612), P((1425, 545))[0], poly(HB, P((864, 496), (1470, 496), (1470, 610), (1400, 606), (1360, 588), (1308, 574), (1000, 596), (864, 592)), 1), zoom=.42)
put("chim-minh", xoa_canh(B, P((250, 960), (330, 905), (420, 885), (490, 900), (490, 960), (430, 1005), (300, 1030), (205, 1022)), 11), box(80, 792, 594, 1114), P((400, 940))[0], zoom=.36)
khop = lambda c, r: poly(HB, P(*[(c[0] + r * np.cos(t), c[1] + r * np.sin(t)) for t in np.linspace(0, 6.28, 24)]), 1)
for ten, bx, goc, goi, r, tren in (("truoc", (660, 768, 1042, 1160), (862, 828), (790, 948), 42, ((730, 760), (930, 760), (930, 900), (848, 938), (742, 940))), ("sau", (1122, 738, 1480, 1160), (1232, 806), (1334, 918), 46, ((1130, 735), (1330, 735), (1400, 900), (1376, 922), (1256, 917), (1130, 880)))):
    t = poly(HB, P(*tren), 1); j = khop(goi, r); put(f"{ten}-tren", B, box(*bx), P(goc)[0], np.maximum(t, j), zoom=.36); q = P(goi)[0]; o = P(goc)[0]; put(f"{ten}-duoi", B, box(*bx), q, np.maximum(1 - t, j), (q[0] - o[0], q[1] - o[1]), zoom=.36)

def xep(W=1180):
    """Xếp mọi bộ phận vào một tờ, chừa 3 điểm ảnh giữa hai hình"""
    x = y = row = 0; meta, place = {}, []
    for n, (im, j) in sorted(parts.items(), key=lambda q: -q[1][0].height):
        if x + im.width > W: x = 0; y += row + 3; row = 0
        meta[n] = [x, y, im.width, im.height, *map(float, j)]; place.append((im, x, y)); x += im.width + 3; row = max(row, im.height)
    sheet = Image.new("RGBA", (W, y + row)); [sheet.paste(im, (x, y)) for im, x, y in place]
    sheet.save(OUT / "xuong.webp", quality=88, alpha_quality=95, method=6); (OUT / "xuong.json").write_text(json.dumps(meta)); print(sheet.size, (OUT / "xuong.webp").stat().st_size // 1024, "kB", len(meta), "bộ phận")
if __name__ == "__main__": xep()
