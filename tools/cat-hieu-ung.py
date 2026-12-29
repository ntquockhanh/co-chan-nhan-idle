"""Cắt bốn tờ HU-TO-1..4 (art-inbox, nền đen) thành fx/spells2 và fx/light (.webp + .json trong src/assets/art).
Nền đen đổi thành trong suốt theo độ sáng; hình đặc (băng, xương, nắm đấm…) thì giữ kín phần tối trong lòng. Chém xoay cho bụng cong quay sang phải, đúng hướng đánh.
Cần Pillow, numpy, scipy.
Mỗi hình: [x, y, rộng, cao, neo x, neo y]; neo là điểm đặt vào đích (mũi nhọn, chân hình hoặc tâm)."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
R = Path(__file__).resolve().parents[1]; OUT = R / "src/assets/art/fx"
# tên, kiểu nền (sang: chỉ ánh sáng, dac: có lòng đặc), chỗ neo, độ xoay, bào mảnh (px)
CELLS = [("chem", "sang", "giua", 45, 0), ("cheo", "sang", "tam", 0, 5), ("nguyet", "sang", "mui", 0, 3), ("bangmoc", "dac", "chan", 0, 0), ("bangtien", "dac", "mui", 0, 0), ("baotuyet", "sang", "chan", 0, 0),
         ("setgiang", "sang", "chan", 0, 0), ("loithuong", "sang", "mui", 0, 0), ("songvan", "dac", "tam", 0, 0), ("vuot", "sang", "tam", 0, 0), ("locgio", "sang", "chan", 0, 0), ("song", "dac", "tam", 0, 0),
         ("docvu", "sang", "tam", 0, 0), ("cotthuong", "dac", "mui", 0, 0), ("muasao", "sang", "sao", 0, 0), ("quyen", "dac", "mui", 0, 0), ("quy", "dac", "tam", 0, 0), ("daygai", "dac", "chan", 0, 0),
         ("rong", "dac", "tam", 0, 0), ("hoacau", "sang", "mui", 22, 0), ("bienlua", "sang", "chan", 0, 0), ("ran", "dac", "tam", 0, 0), ("chim", "dac", "tam", 0, 0), ("datroi", "dac", "chan", 0, 0),
         ("songam", "sang", "goc", 0, 0), ("haccau", "dac", "tam", 0, 0), ("xich", "dac", "tam", 0, 0)]
SKIP = {"chem", "cheo", "nguyet", "vuot", "rong", "ran", "chim"}  # nay vẽ bằng nét trong skillEdge.ts cho sắc; con vật thì ghép từ bộ phận rời (tools/cat-xuong-thu.py)
FLOOR = 14 / 255  # nền "đen" của Gemini hơi xám
def cut(k):
    im = Image.open(R / f"art-inbox/HU-TO-{k // 9 + 1}.png").convert("RGB"); w = im.width / 3; i = k % 9; x, y = i % 3, i // 3
    return np.asarray(im.crop((round(x * w) + 1, round(y * w) + 1, round((x + 1) * w) - 1, round((y + 1) * w) - 1)), float) / 255
def unstar(a):  # dấu ✦ của Gemini nằm trong ô dây gai: xám nhạt, đắp lại bằng vùng đối xứng bên trái
    h, w, _ = a.shape; x0, x1, y0, y1 = int(w * .5), int(w * .76), int(h * .56), int(h * .8); box = a[y0:y1, x0:x1]; sat = box.max(2) - box.min(2)
    m = nd.binary_dilation(nd.binary_opening((sat < .13) & (box.max(2) > .3), iterations=1), iterations=5); m = nd.gaussian_filter(m.astype(float), 1.5)[..., None]; mir = a[y0:y1, ::-1][:, x0:x1]; a = a.copy(); a[y0:y1, x0:x1] = box * (1 - m) + mir * m; return a
sprites = []
for k, (name, kind, anchor, turn, thin) in enumerate(CELLS):
    if name in SKIP: continue
    a = cut(k); h, w, _ = a.shape
    if k % 9 == 8 and k > 9: a = unstar(a)
    if thin: # bào mảnh: ăn mòn rồi trả lại chút quầng sáng
        a = np.stack([nd.grey_erosion(a[..., c], size=(thin, thin)) for c in range(3)], 2) * .92 + a * .08
    lum = a.max(2); alpha = np.clip((lum - FLOOR) / (1 - FLOOR), 0, 1) ** .85
    rgb = np.where(alpha[..., None] > .004, np.clip((a - FLOOR * .6) / np.maximum(alpha, .02)[..., None], 0, 1), 0)
    if kind == "dac":
        thr = {"quyen": .24, "bangmoc": .3, "bangtien": .34, "cotthuong": .4, "xich": .26, "chim": .3, "rong": .24, "ran": .24, "datroi": .22}.get(name, .2); seen = nd.gaussian_filter(lum, 1) > thr
        m = nd.binary_closing(np.pad(seen, 12), iterations=3)
        if name in ("bangmoc", "bangtien", "quy", "quyen", "rong", "ran", "chim", "haccau"): m = nd.binary_fill_holes(m)
        m = m[12:-12, 12:-12] & (nd.gaussian_filter(lum, 2.5) > (.05 if name in ("quy", "songvan") else -1 if name == "haccau" else .13))  # khoảng nền đen kẹp giữa hình thì bỏ
        m = nd.binary_opening(m, iterations=2); lab, n = nd.label(m); big = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i, s in enumerate(big) if s > .012 * h * w]); m = nd.gaussian_filter(nd.binary_erosion(m, iterations=1).astype(float), 1.3) * .96
        full = np.clip(a * 1.08, 0, 1); na = np.maximum(alpha, m); rgb = np.where(na[..., None] > .004, (full * m[..., None] + rgb * alpha[..., None] * (1 - m[..., None])) / np.maximum(m + alpha * (1 - m), .01)[..., None], 0); alpha = m + alpha * (1 - m)
    edge = np.minimum.reduce([np.broadcast_to(np.arange(w), (h, w)), np.broadcast_to(np.arange(w)[::-1], (h, w)), np.broadcast_to(np.arange(h)[:, None], (h, w)), np.broadcast_to(np.arange(h)[::-1][:, None], (h, w))])
    soft = np.clip(edge / 26, 0, 1) if name != "setgiang" else np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / 26, 0, 1)[None, :]; alpha = alpha * soft  # đuôi bị ô cắt cụt thì cho mờ dần
    s = Image.fromarray((np.dstack([np.clip(rgb, 0, 1), alpha]) * 255).astype("uint8"), "RGBA")
    if turn: s = s.rotate(turn, Image.BICUBIC, expand=True)
    A = np.asarray(s)[..., 3].astype(float); on = A > 12; ys, xs = np.where(on); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; core = A > 150; cy, cx = nd.center_of_mass(core * A)
    if anchor == "mui": rows = np.where(core.any(0))[0]; ax = rows.max(); ay = np.where(core[:, max(0, ax - 6):ax + 1].any(1))[0].mean() if name != "nguyet" else cy
    elif anchor == "giua": c = np.where(core.any(1))[0]; ay = (c.min() + c.max()) / 2; ax = np.where(core[int(ay)])[0].mean()  # giữa lưỡi, đúng chỗ bụng cong
    elif anchor == "chan": ax = np.average(np.arange(A.shape[1]), weights=A[int(y1 - (y1 - y0) * .3):y1].sum(0)); ay = y0 + (y1 - y0) * (.93 if name != "setgiang" else .965)
    elif anchor == "goc": ax = x0 + 4; ay = np.average(np.arange(A.shape[0]), weights=A[:, x0:x0 + 30].sum(1))
    elif anchor == "sao": ax, ay = A.shape[1] * .735, A.shape[0] * .757  # ngôi sao lớn nhất
    else: ax, ay = (x0 + x1) / 2, (y0 + y1) / 2
    sprites.append((name, s.crop((x0, y0, x1, y1)), ax - x0, ay - y0))
def pack(items, name, W=1400):
    x = y = row = 0; meta, place = {}, []
    for n, s, ax, ay in sorted(items, key=lambda q: -q[1].height):
        if x + s.width > W: x = 0; y += row + 2; row = 0
        meta[n] = [x, y, s.width, s.height, round(ax), round(ay)]; place.append((s, x, y)); x += s.width + 2; row = max(row, s.height)
    sheet = Image.new("RGBA", (W, y + row)); [sheet.paste(s, (x, y)) for s, x, y in place]
    sheet.save(OUT / f"{name}.webp", quality=86, alpha_quality=92, method=6); (OUT / f"{name}.json").write_text(json.dumps(meta)); print(name, sheet.size, (OUT / f"{name}.webp").stat().st_size // 1024, "kB")
pack(sprites, "spells2")
# ── Tờ ánh sáng HU-TO-4: chỉ có sáng nên nền đen đổi thẳng thành trong suốt. Ba dải chảy (thacsang, haoquang, songsao) lấy trọn ô, xoay cho chảy sang phải, nối hai đầu cho lặp không thấy mép ──
LIGHT = [("caunang", "tam"), ("thacsang", "dai"), ("toesang", "chan"), ("luquang", "chan"), ("nuttroi", "tam"), ("giotsang", "tam"), ("haoquang", "dai"), ("songsao", "dai"), ("vongsang", "tam")]
if (R / "art-inbox/HU-TO-4.png").exists():
    items = []
    for k, (name, anchor) in enumerate(LIGHT):
        a = cut(27 + k); h, w, _ = a.shape
        if name == "vongsang":  # dấu ✦ của Gemini nằm giữa vòng: xám nhạt, thay bằng màu mặt vòng quanh đó
            y0, y1, x0, x1 = int(h * .5), int(h * .82), int(w * .3), int(w * .78); box = a[y0:y1, x0:x1]; m = nd.binary_dilation(nd.binary_opening((box.max(2) - box.min(2) < box.max(2) * .34) & (box.max(2) > .3) & (box.max(2) < .8), iterations=2), iterations=7); m = nd.gaussian_filter(m.astype(float), 1.5)[..., None]; a = a.copy(); a[y0:y1, x0:x1] = box * (1 - m) + np.array([.3, .21, .11]) * m
        lum = a.max(2); alpha = np.clip((lum - FLOOR) / (1 - FLOOR), 0, 1) ** .8; rgb = np.where(alpha[..., None] > .004, np.clip((a - FLOOR * .6) / np.maximum(alpha, .02)[..., None], 0, 1), 0); px = np.dstack([rgb, alpha])
        if anchor == "dai":
            if name == "thacsang": px = np.rot90(px, 1)  # đổ xuống thành chảy sang phải
            prof = px[..., 3].mean(1); on = np.where(prof > prof.max() * .06)[0]; m = 6; px = px[max(0, on.min() - m):on.max() + m, 8:-8]; L = px.shape[1]; o = L // 4; body = px[:, :L - o].copy(); u = np.linspace(0, 1, o)[None, :, None]; body[:, :o] = px[:, L - o:] * (1 - u) + px[:, :o] * u; px = body
            v = np.minimum(np.arange(len(px)), np.arange(len(px))[::-1]) / 10; px[..., 3] *= np.clip(v, 0, 1)[:, None]; items.append((name, Image.fromarray((np.clip(px, 0, 1) * 255).astype("uint8"), "RGBA"), 0, len(px) / 2)); continue
        e = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None, :], np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]); px[..., 3] *= np.clip(e / 22, 0, 1)
        if name == "luquang": X, Y = np.meshgrid(np.arange(w), np.arange(h)); wob = 14 * np.sin(X / 17) + 9 * np.sin(X / 7.3) + 12 * np.sin(Y / 13); px[..., 3] *= np.clip((np.minimum(X, w - X) + wob) / 70, 0, 1) * np.clip((h - Y - 14 + wob * .8) / 46, 0, 1)  # sóng bị ô cắt vuông: cho tan gợn ở hai bên và chân
        A = px[..., 3] * 255; ys, xs = np.where(A > 12); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        ax, ay = (np.average(np.arange(w), weights=A[int(y1 - (y1 - y0) * .25):y1].sum(0)), y0 + (y1 - y0) * .92) if anchor == "chan" else ((x0 + x1) / 2, (y0 + y1) / 2); items.append((name, Image.fromarray((np.clip(px, 0, 1) * 255).astype("uint8"), "RGBA").crop((x0, y0, x1, y1)), ax - x0, ay - y0))
    pack(items, "light")
