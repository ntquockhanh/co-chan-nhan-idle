"""Cắt tờ mặt quỷ, bóng ma HU-TO-15 (art-inbox, nền đen): src/assets/art/fx/quy.webp + quy.json. Cần Pillow, numpy.
Nền đen nên độ sáng chính là độ đặc của khói: chỗ nào tối thì trong. Riêng trong lòng khuôn mặt thì để đặc, cho hốc mắt, miệng vẫn đen.
Mỗi mảnh: [x, y, rộng, cao, tâm mặt x, y, chỗ thứ hai x, y] (mặt: giữa miệng · bóng ma: đầu ngón tay)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
from importlib import import_module
T = import_module("cat-thu"); R = T.R; Z = 2336 / 1400  # số đo dưới đây lấy trên bản thu về 1400 × 1050
im = Image.open(R / "art-inbox/HU-TO-15.png").convert("RGB"); a = np.asarray(im, float) / 255; H, W = a.shape[:2]; L = a.max(2); step = lambda lo, hi, v: (lambda c: c * c * (3 - 2 * c))(np.clip((v - lo) / (hi - lo), 0, 1))
def vung(pts, blur=5): m = Image.new("L", (W, H)); ImageDraw.Draw(m).polygon([(x * Z, y * Z) for x, y in pts], fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(blur)), float) / 255
def tron(cx, cy, rx, ry, blur=9): m = Image.new("L", (W, H)); ImageDraw.Draw(m).ellipse([(cx - rx) * Z, (cy - ry) * Z, (cx + rx) * Z, (cy + ry) * Z], fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(blur)), float) / 255
sao = 1 - tron(1328, 977, 24, 24, 3)  # dấu sao của Gemini
khoi = step(.05, .62, L) ** .92 * sao; S = T.Sheet(.6)
def cat(ten, khung, mat, khop, zoom):
    """khung: đường bao phần của mảnh này · mat: các hình bầu dục để đặc (mặt, thân)"""
    al = khoi.copy()
    for m in mat: al = np.maximum(al, tron(*m))
    al *= vung(khung); al = np.where(al < .025, 0, al); rgb = np.clip(a / np.maximum(al, .06)[..., None], 0, 1); S.put(ten, np.dstack([rgb, al]), [(x * Z, y * Z) for x, y in khop], zoom=zoom)
o = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
M, B, G = .6, .5, .42
cat("quy-thet", o(25, 12, 350, 330), [(177, 192, 59, 112)], [(177, 190), (178, 250)], M)
cat("quy-khoc", o(385, 12, 690, 335), [(523, 192, 58, 98)], [(523, 190), (525, 245)], M)
cat("quy-han", o(735, 12, 1040, 330), [(877, 194, 60, 102)], [(877, 190), (878, 255)], M)
cat("quy-ba", o(1070, 12, 1385, 335), [(1227, 194, 60, 104)], [(1227, 190), (1228, 250)], M)
cat("bay-can", o(0, 375, 340, 680), [(272, 520, 34, 74), (300, 505, 17, 17), (256, 588, 22, 36)], [(270, 520), (270, 580)], B)
cat("bay-gao", o(350, 385, 693, 685), [(608, 520, 34, 78), (636, 502, 15, 15)], [(610, 520), (618, 568)], B)
cat("bay-ren", o(700, 385, 1032, 675), [(966, 517, 36, 74), (992, 512, 13, 13)], [(965, 520), (962, 572)], B)
cat("bay-gam", o(1030, 385, 1385, 690), [(1300, 530, 34, 72), (1333, 519, 13, 11)], [(1300, 530), (1306, 580)], B)
cat("ma-1", [(0, 720), (500, 720), (500, 935), (455, 935), (430, 1015), (0, 1015)], [(342, 793, 15, 32), (262, 870, 44, 34)], [(345, 795), (470, 850)], G)
cat("ma-2", [(500, 740), (940, 740), (940, 888), (905, 905), (905, 995), (560, 1020), (440, 1020), (440, 940), (490, 930)], [(809, 803, 15, 30), (722, 872, 44, 34)], [(812, 805), (900, 880)], G)
cat("ma-3", [(945, 735), (1390, 735), (1390, 990), (1000, 1020), (905, 1000), (905, 905), (945, 888)], [(1252, 798, 15, 30), (1160, 872, 44, 34)], [(1255, 800), (1345, 880)], G)
if __name__ == "__main__": S.save("quy", W=1200, quality=74, mo=72)
