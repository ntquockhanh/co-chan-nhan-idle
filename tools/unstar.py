# Xoá dấu ngôi sao Gemini: lớp trắng bán trong suốt hình sao 4 cánh (astroid) → tính ngược màu gốc
import sys, numpy as np
from PIL import Image
src, out, cx, cy, r, a = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:7])
im = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
ys, xs = np.mgrid[0:im.shape[0], 0:im.shape[1]]
d = (np.abs(xs - cx) / r) ** (2 / 3) + (np.abs(ys - cy) / r) ** (2 / 3)
m = np.clip((1.0 - d) / 0.12 + 0.5, 0, 1) * a          # mép sao mềm ~1px
fixed = (im - m[..., None] * 255) / np.maximum(1 - m[..., None], 1e-3)
res = Image.fromarray(np.clip(fixed, 0, 255).astype(np.uint8))
if len(sys.argv) > 7: res.crop((int(cx - 70), int(cy - 50), int(cx + 70), int(cy + 50))).resize((560, 400)).save(sys.argv[7])
res.save(out)
