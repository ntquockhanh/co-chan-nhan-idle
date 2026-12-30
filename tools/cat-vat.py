"""Cắt các tờ vật rời HU-TO-10 (tay, vuốt), HU-TO-11 (binh khí, vật bay), HU-TO-14 (giáp, cánh): src/assets/art/fx/vat.webp + vat.json. Cần Pillow, numpy.
Mỗi mảnh: [x, y, rộng, cao, x1, y1, x2, y2]. Vật dài: (tâm, mũi). Tay: (cổ tay, đầu ngón). Tay hai khúc: (vai, khuỷu), (khuỷu, nắm đấm). Cánh: (khớp vai, đầu cánh). Vật tròn, giáp: (tâm)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
from importlib import import_module
T = import_module("cat-thu"); S = T.Sheet(.36)
def to(name, count, items, screen=(0, 1, 0), fix=None):
    """items: tên → (điểm nằm trong mảnh, các khớp, độ phóng)"""
    px = T.key(name, screen); px = fix(px) if fix else px; found = T.blobs(px, least=260); print(name, len(found[2])); assert len(found[2]) == count, [b for _, b in found[2]]
    for ten, (p, khop, *z) in items.items():
        hit = [j for j, (_, b) in enumerate(found[2]) if b[0] <= p[0] <= b[2] and b[1] <= p[1] <= b[3]]; assert hit, (ten, p); j = min(hit, key=lambda j: (found[2][j][1][2] - found[2][j][1][0]) * (found[2][j][1][3] - found[2][j][1][1])); S.put(ten, T.own(px, found, j), khop, zoom=z[0] if z else None)
def sao(*box):
    """Xoá dấu sao của Gemini: trong khung này lấy lại màu đã làm nhoè ở quanh đó, còn chỗ nền thì cho trong hẳn"""
    def run(px):
        x0, y0, x1, y1 = box; c = px[y0:y1, x0:x1]; im = Image.fromarray((c[..., :3] * 255).astype("uint8")).filter(ImageFilter.MedianFilter(31)); solid = c[..., 3] > .97; c[..., :3] = np.where(solid[..., None], np.asarray(im, float) / 255, c[..., :3]); c[..., 3] = np.where(solid, c[..., 3], 0); return px
    return run
def bo(*box):
    def run(px): x0, y0, x1, y1 = box; px[y0:y1, x0:x1, 3] = 0; return px
    return run

to("HU-TO-10", 13, {
    "dam": ((300, 280), ((70, 320), (520, 270))), "chuong": ((900, 300), ((660, 475), (960, 60))), "bap-tay": ((1450, 290), ((1275, 285), (1690, 300)), .3), "cang-tay": ((2000, 290), ((1805, 305), (2235, 280)), .3),
    "ma-mo": ((300, 880), ((60, 965), (590, 760))), "ma-nam": ((900, 900), ((715, 985), (1090, 820))), "vuot-lua-mo": ((1450, 850), ((1220, 985), (1730, 800))), "vuot-lua-nam": ((2050, 880), ((1850, 990), (2240, 850))),
    "trom-mo": ((250, 1450), ((90, 1570), (460, 1370)), .3), "trom-nam": ((750, 1430), ((560, 1560), (860, 1400)), .3), "ham-tren": ((1165, 1330), ((1165, 1290), (1165, 1480)), .7), "ham-duoi": ((1615, 1580), ((1615, 1620), (1615, 1440)), .7), "cuc-thit": ((2085, 1460), ((2085, 1458),), .34)}, fix=sao(2140, 1560, 2300, 1700))
to("HU-TO-11", 18, {
    "kiem": ((400, 148), ((385, 148), (733, 146)), .34), "dao": ((1200, 150), ((1160, 140), (1505, 100)), .34), "dao-bang": ((2000, 148), ((1935, 148), (2288, 146)), .34), "cot": ((400, 438), ((390, 438), (728, 438)), .34), "cot-xoan": ((1150, 438), ((1170, 438), (1518, 438)), .34), "kich": ((1700, 438), ((1950, 438), (2300, 438)), .32),
    "thuong": ((300, 728), ((395, 728), (742, 728)), .32), "cau": ((1300, 710), ((1180, 705), (1495, 720)), .32), "tru-bang": ((1900, 728), ((1950, 728), (2243, 728)), .34), "ten-bang": ((380, 1020), ((390, 1020), (703, 1020)), .32), "phi-tieu": ((1120, 990), ((1168, 1020),), .3), "vay-giap": ((1945, 1018), ((1945, 1018),), .24),
    "tuyet": ((390, 1313), ((390, 1313),), .3), "dung-nham": ((1168, 1313), ((1168, 1313),), .32), "khoai": ((1948, 1313), ((1948, 1313),), .3), "gai-cau": ((390, 1608), ((390, 1608),), .32), "chuong-vang": ((1168, 1610), ((1168, 1610),), .32), "khoan": ((1900, 1608), ((1950, 1608), (2220, 1606)), .4)}, fix=bo(2186, 1622, 2300, 1700))
to("HU-TO-14", 13, {
    "mu-su-tu": ((300, 300), ((313, 330),)), "nguc-dong": ((880, 340), ((880, 335),), .3), "vai-dong": ((1350, 330), ((1330, 260),), .26), "ong-tay": ((1720, 330), ((1720, 330),), .26), "ong-chan": ((2090, 330), ((2090, 330),), .26), "nguc-gai": ((310, 950), ((313, 960),), .3), "mu-gai": ((880, 950), ((880, 950),), .28), "nguc-sao": ((1475, 950), ((1475, 965),), .3), "mat-na": ((2030, 980), ((2030, 980),), .3),
    "canh-doi": ((400, 1500), ((90, 1440), (725, 1560)), .34), "canh-en": ((1000, 1500), ((820, 1440), (1435, 1400)), .34), "vong-may": ((1735, 1420), ((1735, 1508),), .34), "la": ((2150, 1500), ((2160, 1500),), .26)}, fix=bo(2180, 1605, 2300, 1720))
if __name__ == "__main__": S.save("vat")
