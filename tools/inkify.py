# Tranh màu → "mực chủ đạo, màu loang nhẹ" (người chơi chốt 2026-12-09: giữ 35% màu, gamma 1.2):
# vùng tối đậm thành mực, độ đậm màu còn `sat`, nền sáng ngả giấy ngà. Giữ kênh trong suốt nếu có.
# Dùng: python tools/inkify.py vao.(jpg|png|webp) ra.(jpg|png|webp) [sat=0.35] [gamma=1.2]   (cần Pillow + numpy)
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
sat = float(sys.argv[3]) if len(sys.argv) > 3 else 0.35
gamma = float(sys.argv[4]) if len(sys.argv) > 4 else 1.2
im = Image.open(src)
alpha = im.getchannel("A") if im.mode in ("RGBA", "LA") else None
a = np.asarray(im.convert("RGB")).astype(np.float32) / 255
lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
l2 = np.clip(lum, 0, 1) ** gamma
col = np.clip(a * (l2 / np.maximum(lum, 1e-3))[..., None], 0, 1)   # màu gốc theo độ sáng mới
paper, inkc = np.array([0.953, 0.925, 0.863], np.float32), np.array([0.11, 0.10, 0.09], np.float32)
gray = inkc + (paper - inkc) * l2[..., None]                        # mực trên giấy
res = Image.fromarray((np.clip(gray + (col - l2[..., None]) * sat, 0, 1) * 255).astype(np.uint8))
if alpha is not None: res.putalpha(alpha)
kw = {"quality": 86, "optimize": True, "progressive": True} if out.lower().endswith((".jpg", ".jpeg")) else {"quality": 88, "method": 6} if out.lower().endswith(".webp") else {}
res.save(out, **kw)
