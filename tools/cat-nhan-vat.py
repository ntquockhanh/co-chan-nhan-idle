"""
Cắt hình nhân vật ngoài trận từ bộ dáng sân đấu (src/assets/art/fight/), nhân vật chuẩn của cả game.
  - Chân dung vuông (đầu và cổ áo) của 10 nhân vật: char/mat-<vực>-<giới tính>.webp, cắt từ dáng đứng "thang".
  - Dáng đi nhìn từ sau lưng của hai nhân vật Nam Cương (lễ khai khiếu): char/di-<giới tính>-<1..8>.webp, dựng từ dáng "s-an".
  - Dáng ngồi xếp bằng của 10 nhân vật (tu luyện): fight/<vực>-<giới tính>/ngoi.webp, cắt từ hai tờ art-inbox/NV-NGOI-{NAM,NU}.png (không lên git; không có thì bỏ qua).
  - Mười hai dáng vẽ thêm cho khớp chiêu (nhìn nghiêng và nhìn từ sau lưng) của hai nhân vật Nam Cương: fight/nam-cuong-<giới tính>/{,s-}<dáng>.webp, cắt từ bốn tờ art-inbox/NV-THE-NC-{NAM,NU}-{1,2}.png (cũng không lên git).
  - Ba học viên cùng khóa ở sân đấu võ: arena/<người>/<thế>.webp và chân dung arena/<người>/mat.webp, cắt từ art-inbox/SDV-HV.png (cũng không lên git).
Đổi bộ dáng sân đấu thì chạy lại: python3 tools/cat-nhan-vat.py   (cần Pillow, numpy)
"""
from concurrent.futures import ProcessPoolExecutor
from math import pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ART = Path(__file__).resolve().parent.parent / "src/assets/art"
REGIONS = ["nam-cuong", "trung-chau", "bac-nguyen", "dong-hai", "tay-mac"]

# ── Chân dung: tâm ngang (tính từ trục thân) và cạnh ô vuông, đo trên ảnh "thang"; mép trên cách đỉnh khung FACE_TOP ──
FACE_TOP = 7
FACE = {
    "nam-cuong-nam": (-6, 106), "nam-cuong-nu": (-20, 112),
    "trung-chau-nam": (-12, 108), "trung-chau-nu": (-12, 104),
    "bac-nguyen-nam": (-6, 110), "bac-nguyen-nu": (-12, 108),
    "dong-hai-nam": (-8, 108), "dong-hai-nu": (-4, 104),
    "tay-mac-nam": (4, 108), "tay-mac-nu": (2, 110),
}

# ── Dáng đi: mỗi chu kỳ 2 bước, chia FRAMES khung ──
FRAMES, PAD = 8, 8
LIFT, STRIDE, SWAY = 17, 8, 3  # điểm ảnh: chân nhấc cao, chân đưa ra trước (xa hơn nên cao hơn trên hình), vạt áo và thân lắc
# hem: đường gấu áo / quần, dưới đường này là chân · belt: hàng thắt lưng · mid: cột chia hai chân · inward: kéo hai chân lại gần nhau · gap: khe trắng giữa hai ủng (cột từ, tới, hàng từ, tới) cần đục thủng
WALK = {
    "nam": dict(belt=150, mid=88.5, inward=0, gap=(85, 93, 350, 402), hem=[(0, 349), (178, 349)]),
    "nu": dict(belt=165, mid=101, inward=30, hem=[(0, 316), (18, 318), (28, 325), (34, 331), (50, 339), (62, 347), (74, 352), (101, 355), (128, 352), (140, 347), (152, 340), (168, 331), (176, 324), (186, 316), (202, 316)]),
}


def faces():
    for r in REGIONS:
        for g in ("nam", "nu"):
            im = Image.open(ART / f"fight/{r}-{g}/thang.webp").convert("RGBA")
            dx, side = FACE[f"{r}-{g}"]
            x = im.width // 2 + dx - side // 2
            im.crop((x, FACE_TOP, x + side, FACE_TOP + side)).save(ART / f"char/mat-{r}-{g}.webp", quality=92, method=6)


def unsticker(im, depth=7):
    """Bỏ viền trắng kiểu nhãn dán: ăn dần từ nền trong vào các điểm gần trắng, không sâu quá `depth` điểm. Nới khung PAD trước để hình sát mép cũng có nền bao quanh"""
    a = np.pad(np.array(im).astype(float), ((PAD, 0), (PAD, PAD), (0, 0)))
    grow = lambda m: m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    pale, gone = a[..., :3].min(-1) > 205, a[..., 3] < 128
    gone[-1] |= pale[-1]  # đế giày chạm đáy khung
    for _ in range(depth):
        gone |= grow(gone) & pale
    a[..., 3] = np.where(gone, 0, np.where(grow(gone), a[..., 3] * 0.55, a[..., 3]))  # mép mềm một điểm
    return a


def shift(a, dx, dy):
    """Dời ảnh theo phần lẻ điểm ảnh; dx có thể là một số cho mỗi hàng"""
    h, w = a.shape[:2]
    prem = a.copy()
    prem[..., :3] *= a[..., 3:] / 255
    out = np.zeros_like(prem)
    ys = np.arange(h) - dy
    y0 = np.floor(ys).astype(int)
    fy = (ys - y0)[:, None, None]
    pick = lambda yy: np.where(((yy >= 0) & (yy < h))[:, None, None], prem[np.clip(yy, 0, h - 1)], 0)
    rows = pick(y0) * (1 - fy) + pick(y0 + 1) * fy
    dx = np.broadcast_to(dx, (h,))
    xs = np.arange(w)[None, :] - dx[:, None]
    x0 = np.floor(xs).astype(int)
    fx = (xs - x0)[..., None]
    take = lambda xx: np.where(((xx >= 0) & (xx < w))[..., None], rows[np.arange(h)[:, None], np.clip(xx, 0, w - 1)], 0)
    out = take(x0) * (1 - fx) + take(x0 + 1) * fx
    return out  # đã nhân alpha


over = lambda top, under: top + under * (1 - top[..., 3:] / 255)


def foot(t):
    """Độ cao bàn chân (điểm ảnh, dương = lên) ở pha t: nửa đầu chống đất và lùi dần về phía người xem, nửa sau nhấc lên đưa ra trước"""
    t %= 1
    return STRIDE * (1 - 2 * t) if t < 0.5 else STRIDE * (2 * t - 1) + LIFT * sin(pi * (2 * t - 1))


def walk():
    for g, m in WALK.items():
        a = unsticker(Image.open(ART / f"fight/nam-cuong-{g}/s-an.webp").convert("RGBA"))
        if "gap" in m:
            x0, x1, y0, y1 = m["gap"]
            box = a[y0 + PAD:y1 + PAD, x0 + PAD:x1 + PAD]
            box[box[..., :3].min(-1) > 150] = 0
        h, w = a.shape[:2]
        hem = np.interp(np.arange(w) - PAD, *zip(*m["hem"])) + PAD
        below = np.arange(h)[:, None] > hem[None, :]
        left = np.arange(w)[None, :] < m["mid"] + PAD
        body, legL, legR = a.copy(), a.copy(), a.copy()
        body[below] = 0
        legL[~(below & left)] = 0
        legR[~(below & ~left)] = 0
        belt = m["belt"] + PAD
        hang = np.clip((np.arange(h) - belt) / (hem.max() - belt), 0, 1)  # vạt áo lắc tăng dần từ thắt lưng xuống gấu
        for i in range(FRAMES):
            t = i / FRAMES
            lean = sin(2 * pi * t) * SWAY
            fL, fR = foot(t), foot(t + 0.5)
            legs = over(shift(legL, m["inward"] + lean * 0.4, -fL), shift(legR, -m["inward"] + lean * 0.4, -fR))
            top = shift(body, lean * 0.4 + lean * hang, abs(sin(2 * pi * t)) * -1.5)
            f = over(top, legs)
            al = f[..., 3:]
            f[..., :3] = np.where(al > 0, f[..., :3] * 255 / np.maximum(al, 1), 0)
            Image.fromarray(np.clip(f, 0, 255).astype("uint8"), "RGBA").save(ART / f"char/di-{g}-{i + 1}.webp", quality=86, method=6)


# ── Dáng ngồi: tờ lưới 3×2, trục thân ở giữa ô. SIT_HANDS: hàng của khe giữa hai bàn tay trên tờ, đặt về cùng chỗ SIT_AT để không khiếu nằm đúng trong tay ở mọi bộ ──
SIT_SHEET = (2336, 1752)
SIT_SIZE, SIT_AT = (752, 840), (376, 570)  # khớp SIT_HANDS trong src/data/fightArt.ts
SIT_HANDS = {"nam": [596, 598, 603, 1471, 1474], "nu": [609, 598, 608, 1451, 1467]}
HOLE = 30  # vùng trắng khép kín to từ ngần này điểm có thể là khe nền: giữa tay và hông, giữa các lọn tóc
SPREAD = 1.1  # nới vùng ấy ra 6 điểm theo chỗ còn sáng: khe nền bị nét mực chặn lại ngay, chỗ bóng trên áo trắng thì lan tiếp (số điểm lan / chu vi)


def flood(mask):
    """Phần của `mask` thông ra mép trên ảnh: quét bốn chiều tới khi không lan thêm (nhanh hơn tô loang từng điểm của Pillow nhiều lần)"""
    out = np.zeros_like(mask)
    out[0] = mask[0]
    n = -1
    while n != (n := out.sum()):
        for ax, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            m, o = (np.moveaxis(v, ax, 0)[::step] for v in (mask, out))
            at = np.arange(len(m))[:, None]
            last = lambda v: np.maximum.accumulate(np.where(v, at, -1), 0)
            o |= m & (last(o) > last(~m))
    return out


grow = lambda m: np.array(Image.fromarray(m).filter(ImageFilter.MaxFilter(3)))


def cutout(im):
    """Tách nền trắng phẳng. Nền và khe khép kín bỏ hẳn; mép đi dọc theo chỗ tối dần tới nét mực rồi khử màu trắng lẫn trong nét, nên đặt lên nền tối không lộ viền"""
    a = np.array(im).astype(float)
    lum, white = a.mean(-1), a.min(-1) >= 244
    m = Image.fromarray(np.where(flood(white), 128, white * 255).astype("uint8")).copy()
    for y, x in np.argwhere(np.array(m) == 255):
        if m.getpixel((int(x), int(y))) != 255:
            continue
        ImageDraw.floodfill(m, (int(x), int(y)), 64)
        to = 0
        if m.histogram()[64] >= HOLE:
            part = np.array(m) == 64
            wide = part
            for _ in range(6):
                wide = grow(wide) & (part | (a.min(-1) >= 222))
            to = 128 if (wide & (np.array(m) == 128)).any() or (wide & ~part).sum() < SPREAD * (grow(part) & ~part).sum() else 0  # lan tới nền ngoài thì cũng là nền
        m = m.point([to if v == 64 else v for v in range(256)])
    bg = np.array(m) == 128
    soft = bg.copy()
    for _ in range(4):  # đốm sáng lấm tấm sát nền (nhiễu quanh trâm cài, sợi tóc) cũng là nền
        soft |= grow(soft) & (a.min(-1) >= 226)
    for _ in range(4):
        add = np.zeros_like(soft)
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            add |= np.roll(soft, d, ax) & (lum < np.roll(lum, d, ax) - 3)
        soft |= add
    core = np.where((soft & ~bg)[..., None], a, 255).astype("uint8")  # nét mực đậm nhất quanh đó là màu thật của mép
    ink = np.array(Image.fromarray(core).filter(ImageFilter.MinFilter(5))).astype(float)
    al = np.clip((255 - lum) / np.maximum(255 - ink.mean(-1), 1), 0, 1)
    al = np.where(bg, 0, np.where(soft, al, 1))[..., None]
    rgb = np.where(al > 0, (a - 255 * (1 - al)) / np.maximum(al, 0.02), 0)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al * 255]).astype("uint8"), "RGBA")


def sit_one(job):
    g, i = job
    src = ART.parent.parent.parent / f"art-inbox/NV-NGOI-{g.upper()}.png"
    if not src.exists():
        return print("thiếu", src.name, "→ giữ dáng ngồi đang có của", REGIONS[i])
    sheet = Image.open(src).convert("RGB")
    assert sheet.size == SIT_SHEET, sheet.size
    cw, ch = SIT_SHEET[0] // 3, SIT_SHEET[1] // 2
    cx, top = round((i % 3 + 0.5) * SIT_SHEET[0] / 3), i // 3 * ch
    out = Image.new("RGBA", SIT_SIZE)
    out.paste(cutout(sheet.crop((cx - cw // 2, top, cx + cw // 2, top + ch))), (SIT_AT[0] - cw // 2, SIT_AT[1] - (SIT_HANDS[g][i] - top)))
    out.save(ART / f"fight/{REGIONS[i]}-{g}/ngoi.webp", quality=88)


def sit():
    with ProcessPoolExecutor(5) as pool:
        list(pool.map(sit_one, [(g, i) for g in SIT_HANDS for i in range(5)]))


# ── Ba học viên ở sân đấu võ: lưới 6 thế × 3 người. AXIS: trục thân từng cột, FEET: hàng đế giày từng người (đo trên tờ 2720×1530) ──
RIVAL_SHEET = (2720, 1530)
RIVAL_POSES = ["thu", "dam", "do", "chieu", "trung", "troi"]
RIVAL_AXIS = [218, 685, 1127, 1595, 2067, 2502]
# cao: chiều cao thế thủ trên tờ → chiều cao muốn có, theo điểm ảnh của bộ chuẩn (người chuẩn cao 396). Nguyên tác: Mạc Bắc cao lớn nhất, Xích Thành thấp nhất lớp
RIVALS = {"mac-bac": dict(feet=494, tall=(381, 418)), "xich-thanh": dict(feet=1000, tall=(360, 346)), "phuong-chinh": dict(feet=1494, tall=(378, 388))}
RIVAL_SIZE = (440, 490)  # mọi thế cùng khung, trục thân ở giữa, đế giày chạm đáy
RIVAL_FACE = (3, 98)  # chân dung cắt từ thế thủ: tâm lệch trục thân, cạnh
OUTLINE = (250, 247, 238)  # viền sáng 3 điểm quanh người, như bộ chuẩn


def outlined(im, px=3):
    a = np.array(im)
    m = a[..., 3] > 110
    for _ in range(px):
        m = grow(m)
    rim = Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.6))
    under = Image.new("RGBA", im.size, OUTLINE + (0,))
    under.putalpha(rim)
    under.alpha_composite(im)
    return under


def rival_one(job):
    who, col = job
    src = ART.parent.parent.parent / "art-inbox/SDV-HV.png"
    if not src.exists():
        return print("thiếu", src.name, "→ giữ hình đang có của", who)
    sheet = Image.open(src).convert("RGB")
    assert sheet.size == RIVAL_SHEET, sheet.size
    m, cw, ch = RIVALS[who], RIVAL_SHEET[0] // 6, RIVAL_SHEET[1] // 3
    top = list(RIVALS).index(who) * ch
    x0 = round(col * RIVAL_SHEET[0] / 6)
    cell = cutout(sheet.crop((x0, top, x0 + cw, top + ch)))
    k = m["tall"][1] / m["tall"][0]
    cell = cell.resize((round(cw * k), round(ch * k)), Image.LANCZOS)
    out = Image.new("RGBA", RIVAL_SIZE)
    out.paste(cell, (round(RIVAL_SIZE[0] / 2 - (RIVAL_AXIS[col] - x0) * k), round(RIVAL_SIZE[1] - 3 - (m["feet"] - top) * k)))
    out = outlined(out)
    folder = ART / "arena" / who
    folder.mkdir(parents=True, exist_ok=True)
    out.save(folder / f"{RIVAL_POSES[col]}.webp", quality=88)
    if col == 0:
        dx, side = RIVAL_FACE
        x, y = RIVAL_SIZE[0] // 2 + dx - side // 2, out.getbbox()[1] + 2
        out.crop((x, y, x + side, y + side)).save(folder / "mat.webp", quality=92)


# ── Dáng vẽ thêm cho khớp chiêu: lưới 4×3. axis: trục thân từng dáng trên tờ (giữa thắt lưng, ngả về giữa hai chân), scale: kéo người trên tờ về cỡ bộ chuẩn (đứng thẳng cao 421),
# flip: dáng Gemini vẽ quay sang trái thì lật lại, vì bộ dáng nhìn từ sau lưng luôn đánh về phía trên bên phải ──
MOVES = ["lay", "rut", "bo", "om", "nang", "gam", "thoi", "keo", "giam", "huc", "cam", "niem"]
MOVE_SHEETS = {
    "nam-1": dict(scale=0.788, axis=[317, 876, 1451, 2048, 305, 881, 1443, 2011, 276, 873, 1444, 2043]),
    "nam-2": dict(scale=0.793, axis=[304, 891, 1477, 2041, 293, 877, 1447, 2073, 289, 896, 1471, 2033], flip=["rut", "bo", "keo", "huc"]),
    "nu-2": dict(scale=0.796, axis=[347, 888, 1433, 1997, 340, 889, 1436, 1967, 319, 907, 1469, 1991], flip=["rut"]),
    "nu-1": dict(scale=0.78, axis=[361, 904, 1440, 1996, 357, 909, 1439, 1967, 324, 900, 1435, 1991]),
}


# Tờ nhìn từ sau lưng của nữ có ba dáng quay nửa mặt mà Gemini để mặt trống: mượn mắt, mày của đúng dáng ấy ở tờ nhìn nghiêng. (khung mắt trên tờ nghiêng, giữa mắt trên tờ lưng, lật)
MOVE_EYES = {"nu-2": {"lay": ((337, 140, 360, 160), (336, 148), False), "rut": ((960, 194, 985, 214), (819, 183), True), "bo": ((1546, 201, 1567, 221), (1546, 219), False)}}


def lend_eyes(sheet, key):
    side = ART.parent.parent.parent / f"art-inbox/NV-THE-NC-{key.split('-')[0].upper()}-1.png"
    if key not in MOVE_EYES or not side.exists():
        return sheet
    other, a = Image.open(side).convert("RGB"), np.array(sheet).astype(float)
    for box, (x, y), flip in MOVE_EYES[key].values():
        eye = other.crop(box)
        e = np.array(eye.transpose(Image.FLIP_LEFT_RIGHT) if flip else eye).astype(float)
        h, w = e.shape[:2]
        line = np.clip(e / np.percentile(e.reshape(-1, 3), 75, 0), 0, 1)  # chỉ lấy nét tối, màu da vẫn của tờ lưng
        fade = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None], np.minimum(np.arange(h), np.arange(h)[::-1])[:, None])
        k = np.clip(fade / 2.5, 0, 1)[..., None]
        a[y - h // 2:y - h // 2 + h, x - w // 2:x - w // 2 + w] *= 1 - k * (1 - line)
    return Image.fromarray(a.clip(0, 255).astype("uint8"))


def rounded(im):
    """Viền sáng như outlined nhưng góc tròn; khe hẹp và lỗ nhỏ giữa hai mép viền thì lấp luôn, khỏi lộ một đốm nền"""
    soft = lambda m, t: np.array(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(2.4))) > t  # t = 24: nở ra chừng 3 điểm, t = 231: co lại chừng ấy
    m = soft(soft(soft(np.array(im)[..., 3] > 110, 24), 24), 231)
    hole = Image.fromarray(np.pad(np.where(m, 0, 255), 1, constant_values=255).astype("uint8")).copy()  # nới một điểm cho góc khung cũng thông ra ngoài
    ImageDraw.floodfill(hole, (0, 0), 128)
    for y, x in np.argwhere(np.array(hole) == 255):
        if hole.getpixel((int(x), int(y))) == 255:
            ImageDraw.floodfill(hole, (int(x), int(y)), 64)
            hole = hole.point([(0 if hole.histogram()[64] < 260 else 128) if v == 64 else v for v in range(256)])
    m |= np.array(hole)[1:-1, 1:-1] == 0
    under = Image.new("RGBA", im.size, OUTLINE + (0,))
    under.putalpha(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.6)))
    under.alpha_composite(im)
    return under


def move_one(job):
    key, i = job
    g, side = key.split("-")
    m = MOVE_SHEETS[key]
    src = ART.parent.parent.parent / f"art-inbox/NV-THE-NC-{g.upper()}-{side}.png"
    if not src.exists():
        return print("thiếu", src.name, "→ giữ dáng đang có")
    sheet = lend_eyes(Image.open(src).convert("RGB"), key)
    cw, ch = sheet.width // 4, sheet.height // 3
    x0, y0 = i % 4 * cw, i // 4 * ch
    cell = cutout(sheet.crop((x0, y0, x0 + cw, y0 + ch)))
    box, k = cell.getbbox(), m["scale"]
    ax = m["axis"][i] - x0
    half = max(ax - box[0], box[2] - ax)
    if MOVES[i] in m.get("flip", []):
        cell, ax = cell.transpose(Image.FLIP_LEFT_RIGHT), cw - ax
    fig = cell.crop((ax - half, box[1], ax + half, box[3])).resize((round(half * 2 * k), round((box[3] - box[1]) * k)), Image.LANCZOS)
    out = Image.new("RGBA", (fig.width + 12, fig.height + 9))  # chừa chỗ cho viền sáng; đế giày cách đáy khung 3 điểm như bộ chuẩn
    out.paste(fig, (6, 6))
    rounded(out).save(ART / f"fight/nam-cuong-{g}/{'s-' if side == '2' else ''}{MOVES[i]}.webp", quality=88, method=6)


def moves():
    with ProcessPoolExecutor(6) as pool:
        list(pool.map(move_one, [(k, i) for k in MOVE_SHEETS for i in range(12)]))


def rivals():
    with ProcessPoolExecutor(6) as pool:
        list(pool.map(rival_one, [(w, i) for w in RIVALS for i in range(6)]))


if __name__ == "__main__":
    faces()
    walk()
    sit()
    moves()
    rivals()
