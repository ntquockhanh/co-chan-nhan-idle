"""Cắt các tờ thú HU-TO-7, 8, 9 (art-inbox, nền xanh lá) thành thân, từng khúc chân, cánh, côn trùng: src/assets/art/fx/thu.webp + thu.json.
Game nối bằng bộ xương ở src/art/skillBeast.ts. Cần Pillow, numpy.
Thân:  [x, y, rộng, cao, tâm trục x, trục sống lưng y, hông x, hông y, vai x, vai y]
Khúc chân (t1, t2… trước; s1, s2… sau; đếm từ vai, hông xuống): [x, y, rộng, cao, khớp trên x, y, khớp dưới x, y]
Khúc cuối là bàn chân, móng: [x, y, rộng, cao, khớp cổ chân x, y, chỗ chạm đất x, y, xoay bao nhiêu radian thì đế nằm phẳng]
Còn lại: [x, y, rộng, cao, khớp x, y]. Mọi số đo khớp tính trong khung của mảnh."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = Path(__file__).resolve().parents[1]; OUT = R / "src/assets/art/fx"

def key(name, screen=(0, 1, 0)):
    """Tách nền phẳng: càng giống màu nền càng trong, rồi trả lại màu thật cho mép. `screen`: xanh lá hoặc tím hồng"""
    a = np.asarray(Image.open(R / f"art-inbox/{name}.png").convert("RGB"), float) / 255
    over = a[..., 1] - np.maximum(a[..., 0], a[..., 2]) if screen[1] else np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    al = np.clip((1 - np.clip(over / .97, 0, 1) - .06) / .88, 0, 1); rgb = np.clip((a - (1 - al[..., None]) * np.array(screen, float)) / np.maximum(al, .08)[..., None], 0, 1)
    if screen[1]: rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
    else: lim = np.maximum(rgb[..., 1], np.minimum(rgb[..., 0], rgb[..., 2])); m = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]; lo = al < .98; rgb[..., 0] = np.where(lo & (m > 0), rgb[..., 0] - m, rgb[..., 0]); rgb[..., 2] = np.where(lo & (m > 0), rgb[..., 2] - m, rgb[..., 2])
    return np.dstack([rgb, al])
def blobs(px, k=4, least=60):
    """Các mảng liền nhau trên tờ, xếp theo hàng rồi theo cột. Trả khung và mặt nạ riêng, để mảnh sát nhau không dính vào nhau"""
    m = px[..., 3] > .3; H, W = m.shape; s = m[:H // k * k, :W // k * k].reshape(H // k, k, W // k, k).any((1, 3)); lab = np.zeros(s.shape, int); n = 0; out = []
    for y, x in zip(*np.where(s)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n; box = [x, y, x, y]; many = 0
        while st:
            i, j = st.pop(); many += 1; box = [min(box[0], j), min(box[1], i), max(box[2], j), max(box[3], i)]
            for p in range(max(0, i - 1), min(s.shape[0], i + 2)):
                for q in range(max(0, j - 1), min(s.shape[1], j + 2)):
                    if s[p, q] and not lab[p, q]: lab[p, q] = n; st.append((p, q))
        if many > least: out.append((n, [box[0] * k, box[1] * k, (box[2] + 1) * k, (box[3] + 1) * k]))
    return lab, k, out
class Sheet:
    def __init__(self, zoom): self.parts, self.zoom = {}, zoom
    def put(self, name, px, joints, mask=None, zoom=None):
        """Cắt một mảnh, thu nhỏ, đổi các khớp về toạ độ trong mảnh"""
        z = zoom or self.zoom; c = px.copy() if mask is None else np.dstack([px[..., :3], px[..., 3] * mask]); on = c[..., 3] > .03; ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]; a, b, d, e = max(0, xs[0] - 2), xs[-1] + 3, max(0, ys[0] - 2), ys[-1] + 3; c = c[d:e, a:b]
        pre = c.copy(); pre[..., :3] *= pre[..., 3:]; size = (max(1, round(c.shape[1] * z)), max(1, round(c.shape[0] * z))); q = np.dstack([np.asarray(Image.fromarray(pre[..., i].astype("float32"), "F").resize(size, Image.LANCZOS)) for i in range(4)])
        q[..., :3] /= np.maximum(q[..., 3:], .01); self.parts[name] = (Image.fromarray((np.clip(q, 0, 1) * 255).round().astype("uint8"), "RGBA"), [round(v * z, 1) for x, y in joints for v in (x - a, y - d)])
    def save(self, file, W=1400, quality=86, mo=92):
        x = y = row = 0; meta, place = {}, []
        for n, (im, j) in sorted(self.parts.items(), key=lambda q: -q[1][0].height):
            if x + im.width > W: x = 0; y += row + 3; row = 0
            meta[n] = [x, y, im.width, im.height, *j]; place.append((im, x, y)); x += im.width + 3; row = max(row, im.height)
        s = Image.new("RGBA", (W, y + row)); [s.paste(im, (a, b)) for im, a, b in place]; s.save(OUT / f"{file}.webp", quality=quality, alpha_quality=mo, method=6); (OUT / f"{file}.json").write_text(json.dumps(meta)); print(file, s.size, (OUT / f"{file}.webp").stat().st_size // 1024, "kB", len(meta), "mảnh")
def own(px, found, i):
    """Chỉ giữ mảng thứ i của tờ"""
    lab, k, out = found; m = np.repeat(np.repeat(lab == out[i][0], k, 0), k, 1); full = np.zeros(px.shape[:2]); full[:m.shape[0], :m.shape[1]] = m; grow = np.asarray(Image.fromarray((full * 255).astype("uint8")).filter(ImageFilter.MaxFilter(5)), float) / 255; return np.dstack([px[..., :3], px[..., 3] * grow])
def vien_mem(px, top, R):
    """Mép trên của đùi, vai trong tranh không có nét mực: làm mờ dần để chìm vào thân, khỏi lộ một vành tròn"""
    lum = px[..., :3] @ np.array([.3, .59, .11]); solid = Image.fromarray((np.where(px[..., 3] > .5, lum, 1) * 255).astype("uint8")); ink = np.asarray(solid.filter(ImageFilter.MinFilter(13)), float) / 255 < .13; al = Image.fromarray((px[..., 3] * 255).astype("uint8")); deep = np.zeros(px.shape[:2]); cur = al
    for _ in range(11): cur = cur.filter(ImageFilter.MinFilter(5)); deep += (np.asarray(cur) > 127)
    Y, X = np.mgrid[0:px.shape[0], 0:px.shape[1]]; near = np.hypot(X - top[0], Y - top[1]) < R; k = np.clip(deep / 9, 0, 1); k = k * k * (3 - 2 * k); keep = np.asarray(Image.fromarray(((ink | ~near) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(4)), float) / 255; return np.dstack([px[..., :3], px[..., 3] * np.maximum(k, keep)])
def saw(al, line, keep, k=2):
    """Cưa đứt theo đường gấp khúc `line` rồi giữ phần có chứa điểm `keep`"""
    line = [np.array(v, float) for v in line]; inside = lambda t: 0 <= t[0] < al.shape[1] and 0 <= t[1] < al.shape[0] and al[int(t[1]), int(t[0])] > .05; im = Image.fromarray(((al > .3) * 255).astype("uint8"))
    if line:
        for e, f in ((0, 1), (-1, -2)):  # kéo hai đầu đường cưa ra khỏi mép cho đứt hẳn
            v = line[e] - line[f]; v /= np.hypot(*v)
            for _ in range(45): line[e] = line[e] + v * inside(line[e])
            line[e] = line[e] + v * 4
        ImageDraw.Draw(im).line([tuple(v) for v in line], fill=0, width=5)
    m = np.asarray(im) > 0; H, W = m.shape; s = m[:H // k * k, :W // k * k].reshape(H // k, k, W // k, k).all((1, 3)); out = np.zeros(s.shape, bool); st = [(int(keep[1] / k), int(keep[0] / k))]; assert s[st[0]], ("điểm giữ nằm ngoài", keep); out[st[0]] = True
    while st:
        i, j = st.pop()
        for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if 0 <= a < s.shape[0] and 0 <= b < s.shape[1] and s[a, b] and not out[a, b]: out[a, b] = True; st.append((a, b))
    full = np.zeros(m.shape); big = np.repeat(np.repeat(out, k, 0), k, 1); full[:big.shape[0], :big.shape[1]] = big; return np.asarray(Image.fromarray((full * 255).astype("uint8")).filter(ImageFilter.MaxFilter(7)), float) / 255
def line_mask(shape, pts): im = Image.new("L", shape[::-1]); ImageDraw.Draw(im).line([tuple(v) for v in pts], fill=255, width=3); return np.asarray(im) > 0
def limb(S, name, px, top, cuts, touch, flat=0.):
    """Cưa chân thành nhiều khúc. cuts: (khớp, các điểm của đường cưa) từ trên xuống. Hai khúc kề nhau đều giữ một miếng tròn quanh khớp để gập lại không hở"""
    x0, y0 = (max(0, int(v) - 8) for v in (np.where((px[..., 3] > .1).any(0))[0][0], np.where((px[..., 3] > .1).any(1))[0][0])); x1, y1 = np.where((px[..., 3] > .1).any(0))[0][-1] + 8, np.where((px[..., 3] > .1).any(1))[0][-1] + 8; c = px[y0:y1, x0:x1]; sh = lambda p: (p[0] - x0, p[1] - y0); al = c[..., 3]; Y, X = np.mgrid[0:c.shape[0], 0:c.shape[1]]; soft = vien_mem(c, sh(top), 1e9)
    joints = [top] + [q[0] for q in cuts] + [touch]; rest = np.ones(al.shape); disc = []
    for j in joints[1:-1]: J = sh(j); d = np.hypot(X - J[0], Y - J[1]); r = max(10., d[al < .5].min() - 3); disc.append(np.clip(r + .5 - d, 0, 1))
    near = lambda n: np.zeros(al.shape, bool) if n >= len(cuts) else np.asarray(Image.fromarray((line_mask(al.shape, [sh(q) for q in cuts[n][1:]]) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(71))) > 0
    def tia(m, n):
        """Gọt các mẩu nhọn còn sót hai bên đường cưa"""
        im = Image.fromarray(((m * al > .3) * 255).astype("uint8")); mo = np.asarray(im.filter(ImageFilter.MinFilter(21)).filter(ImageFilter.MaxFilter(27)), float) / 255; return np.where(near(n) | (near(n - 1) if n else False), np.minimum(m, mo), m)
    for n in range(len(joints) - 1):
        last = n == len(joints) - 2; at = tuple((a + b * 2) / 3 for a, b in zip(sh(joints[n + 1]), sh(joints[n]))) if n else sh(top); mine = rest * saw(al * rest, [] if last else [sh(q) for q in cuts[n][1:]], at); m = tia(mine, n)
        if n: m = np.maximum(np.maximum(m, disc[n - 1]), np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.MaxFilter(19)), float) / 255 * near(n - 1))  # khúc dưới lấn thêm lên qua đường cưa, nằm khuất dưới khúc trên, để gập lại không lộ khe
        if not last: m = np.maximum(m, disc[n]); rest = rest * (1 - np.clip(mine * 1.0, 0, 1))
        S.put(f"{name}{n + 1}", soft if n == 0 else c, (sh(joints[n]), sh(joints[n + 1])), m)
        if last: S.parts[f"{name}{n + 1}"][1].append(round(flat, 3))

if __name__ == "__main__":
    S = Sheet(.4); sheets = {n: key(f"HU-TO-{n}") for n in (7, 8, 9)}; found = {n: blobs(px, least=200 if n == 8 else 60) for n, px in sheets.items()}; assert [len(found[n][2]) for n in (7, 8, 9)] == [15, 15, 16]
    def lay(n, x, y): hit = [j for j, (_, b) in enumerate(found[n][2]) if b[0] <= x <= b[2] and b[1] <= y <= b[3]]; return own(sheets[n], found[n], min(hit, key=lambda j: (found[n][2][j][1][2] - found[n][2][j][1][0]) * (found[n][2][j][1][3] - found[n][2][j][1][1])))
    # loài: tờ · thân (trục, hông, vai) · chân trước, chân sau: (khớp vai / hông, các khớp kèm đường cưa, chỗ chạm đất, xoay cho đế phẳng). Toạ độ đo trên tranh gốc
    for ten, (n, than, truoc, sau) in {
        "gau": (7, ((640, 205), (452, 255), (715, 262)), ((1350, 135), [((1326, 230), (1258, 226), (1440, 206)), ((1442, 328), (1400, 352), (1482, 310))], (1464, 369)), ((1775, 150), [((1862, 214), (1780, 242), (1930, 194)), ((1842, 318), (1784, 334), (1908, 310))], (1864, 368))),
        "heo": (7, ((640, 580), (462, 610), (715, 622)), ((1358, 505), [((1342, 594), (1290, 598), (1424, 582)), ((1446, 676), (1414, 692), (1478, 658))], (1468, 722), -.52), ((1800, 505), [((1885, 572), (1950, 542), (1822, 610)), ((1850, 628), (1806, 630), (1904, 622)), ((1898, 686), (1872, 708), (1922, 664))], (1934, 730))),
        "trau": (7, ((640, 905), (452, 932), (745, 955)), ((1365, 855), [((1345, 916), (1308, 930), (1444, 896)), ((1456, 965), (1484, 944), (1430, 988)), ((1468, 1026), (1434, 1038), (1498, 1014))], (1468, 1074), -.58), ((1800, 855), [((1888, 905), (1940, 882), (1826, 944)), ((1856, 986), (1822, 988), (1906, 974)), ((1922, 1047), (1898, 1070), (1948, 1024))], (1952, 1085), -.05)),
        "ngua": (7, ((620, 1320), (470, 1318), (775, 1345)), ((1350, 1165), [((1345, 1232), (1306, 1244), (1424, 1210)), ((1466, 1282), (1496, 1262), (1436, 1312)), ((1458, 1364), (1424, 1372), (1492, 1350))], (1416, 1413), -1.45), ((1800, 1180), [((1885, 1230), (1924, 1200), (1834, 1290)), ((1872, 1330), (1834, 1332), (1920, 1320)), ((1967, 1396), (1940, 1424), (1992, 1370))], (1998, 1441), -.14)),
        "soi": (7, ((620, 1590), (455, 1614), (765, 1632)), ((1350, 1530), [((1336, 1594), (1286, 1594), (1402, 1588)), ((1450, 1662), (1424, 1688), (1474, 1634))], (1502, 1719)), ((1790, 1515), [((1882, 1552), (1930, 1530), (1832, 1596)), ((1856, 1655), (1826, 1650), (1898, 1650)), ((1915, 1706), (1896, 1728), (1934, 1686))], (1946, 1727))),
        "ho": (8, ((600, 205), (452, 256), (735, 268)), ((1352, 140), [((1312, 222), (1262, 224), (1410, 194)), ((1437, 314), (1404, 344), (1470, 284))], (1466, 372)), ((1785, 148), [((1868, 182), (1926, 166), (1804, 228)), ((1846, 290), (1800, 294), (1904, 280)), ((1887, 348), (1862, 374), (1908, 322))], (1926, 373))),
        "voi": (8, ((640, 575), (470, 618), (745, 620)), ((1350, 510), [((1336, 578), (1284, 588), (1420, 554)), ((1444, 656), (1400, 678), (1492, 638))], (1446, 736)), ((1800, 510), [((1872, 580), (1932, 570), (1812, 602)), ((1880, 686), (1832, 691), (1938, 681))], (1880, 735))),
        "rua": (8, ((640, 930), (470, 1015), (830, 1015)), ((1345, 880), [((1438, 908), (1496, 866), (1384, 960)), ((1444, 1030), (1386, 1037), (1510, 1023))], (1446, 1082)), ((1775, 880), [((1868, 905), (1918, 866), (1822, 958)), ((1880, 1020), (1822, 1025), (1948, 1015))], (1876, 1078))),
        "sau": (8, ((600, 1250), (500, 1268), (790, 1280)), ((1358, 1190), [((1336, 1256), (1294, 1252), (1400, 1238)), ((1420, 1312), (1394, 1338), (1448, 1284))], (1461, 1366)), ((1785, 1180), [((1880, 1222), (1928, 1196), (1822, 1272)), ((1868, 1318), (1816, 1329), (1922, 1307))], (1900, 1366), -.08)),
        "coc": (8, ((660, 1580), (440, 1640), (745, 1640)), ((1385, 1495), [((1324, 1598), (1284, 1600), (1382, 1588)), ((1424, 1678), (1398, 1712), (1444, 1646))], (1484, 1705)), ((1782, 1482), [((1922, 1540), (1813, 1566), (1830, 1553), (1860, 1541), (1905, 1543), (1966, 1546)), ((1784, 1626), (1836, 1630), (1812, 1635), (1790, 1637), (1756, 1622))], (1911, 1702))),
        "vuon": (9, ((560, 370), (290, 450), (620, 330)), ((1365, 135), [((1302, 312), (1226, 290), (1374, 308)), ((1378, 500), (1300, 526), (1452, 468))], (1395, 596)), ((1765, 195), [((1885, 300), (1964, 298), (1800, 332)), ((1830, 478), (1760, 481), (1908, 478))], (1865, 532))),
        "bao": (9, ((640, 790), (452, 845), (835, 865)), ((1455, 730), [((1424, 826), (1364, 828), (1496, 816)), ((1443, 986), (1404, 991), (1486, 980))], (1466, 1040)), ((1828, 735), [((1905, 822), (1972, 796), (1830, 874)), ((1842, 924), (1800, 922), (1904, 917)), ((1890, 1000), (1862, 1022), (1916, 978))], (1926, 1034)))}.items():
        S.put(f"{ten}-than", lay(n, *than[0]), than); limb(S, f"{ten}-t", lay(n, *truoc[0]), *truoc); limb(S, f"{ten}-s", lay(n, *sau[0]), *sau)
    B, fb = sheets[9], found[9]; at = lambda x, y: next(j for j, (_, b) in enumerate(fb[2]) if b[0] <= x <= b[2] and b[1] <= y <= b[3])
    S.put("doi-than", own(B, fb, at(300, 1250)), ((285, 1200),)); S.put("doi-canh", own(B, fb, at(900, 1250)), ((622, 1186),)); S.put("doi-canh2", own(B, fb, at(1600, 1250)), ((1406, 1200),)); S.put("sung", own(B, fb, at(2100, 1300)), ((2140, 1345),))
    for ten, x, khop in (("chuot-duoi", 250, (270, 1615)), ("chuot-co", 700, (730, 1615)), ("ong-len", 1110, (1100, 1590)), ("ong-xuong", 1430, (1430, 1590)), ("kien-len", 1760, (1770, 1610)), ("kien-xuong", 2120, (2130, 1610))): S.put(ten, own(B, fb, at(x, 1620)), (khop,), zoom=.34)
    S.save("thu")
